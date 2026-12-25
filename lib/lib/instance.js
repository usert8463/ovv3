import fs from "node:fs";
import pino from "pino";
import {
  makeWASocket, makeCacheableSignalKeyStore, Browsers, DisconnectReason, useMultiFileAuthState
} from "@whiskeysockets/baileys";
import config from "../../config.js";
import { TTLCache } from "./cache.js";
import { MessageStore } from "./store.js";
import { makeT, hasLang, DEFAULT_LANG } from "./langue.js";
import { decodeJid, participantJid, isLid, isPnJid, sleep } from "../utils/jid.js";
import { parsePrefixes } from "../utils/prefix.js";
import { ScopedList } from "../database/repo.js";
import { scopedModel } from "../database/scoped.js";
import { makeFns } from "../database/fns.js";
import { repos } from "../database/repos.js";
import { Sudo, Bans, OnlyAdmins, OvlCmd, StickCmds, NoLikeStatus } from "../database/models.js";
import { get_session, restaureAuth, authDir } from "../database/session.js";
import { message_upsert, group_participants_update, connection_update, call, dl_save_media_ms, recup_msg } from "../events/index.js";

const logger = pino({ level: "silent" });
const CFG_FIELDS = ["PREFIXE", "NOM_OWNER", "NUMERO_OWNER", "MODE", "NOM_BOT", "STICKER_PACK_NAME", "STICKER_AUTHOR_NAME", "BOT_LANGUE"];

/**
 * Enrichit une fois pour toutes des métadonnées de groupe fraîchement récupérées : jid de chaque
 * participant, index lid→jid et ensemble des admins (Map/Set en O(1)), au lieu de refaire ce calcul
 * sur les 800 membres à CHAQUE message du groupe (c'était le principal point de lenteur des gros groupes).
 */
function enrichMeta(meta) {
  const lidIndex = new Map();
  const adminJids = new Set();
  for (const p of meta.participants) {
    const jid = participantJid(p);
    p.jid = jid;
    if (p.lid && jid) lidIndex.set(p.lid, jid);
    if (p.admin && jid) adminJids.add(jid);
  }
  meta.lidIndex = lidIndex;
  meta.adminJids = adminJids;
  return meta;
}

/** Cache simple compatible avec l'interface CacheStore de Baileys (get/set/del/flushAll). */
class RetryCache {
  constructor() { this.c = new TTLCache({ max: 2000, ttl: 5 * 60 * 1000 }); }
  get(k) { return this.c.get(k); }
  set(k, v) { this.c.set(k, v); }
  del(k) { this.c.delete(k); }
  flushAll() { this.c.clear(); }
}

/**
 * UNE instance = UN compte WhatsApp (le tien ou celui d'un proche).
 * Chaque instance a sa propre configuration, ses caches, sa liste de sudo/bans, ses réglages de groupes
 * et sa propre langue. Rien n'est partagé avec les autres instances, sauf l'économie et le classement.
 */
export class OvlInstance {
  constructor(manager, { key, numero, sessionId, isPrimary = false }) {
    this.manager = manager;
    this.key = key; // "principale" ou numéro
    this.numero = numero; // numéro WhatsApp (connu après connexion pour la principale)
    this.sessionId = sessionId;
    this.isPrimary = isPrimary;
    this.state = "idle"; // idle | starting | open | reconnecting | logged_out | replaced | stopped
    this.sock = null;
    this.stopped = false;
    this.attempts = 0;
    this.startedAt = null;
    this.openedOnce = false;
    this.override = {}; // surcharges de configuration (instances secondaires, stockées en base)

    this.store = new MessageStore();
    this.groupCache = new TTLCache({ max: 500, ttl: 5 * 60 * 1000 });
    this.jidCache = new TTLCache({ max: 5000, ttl: 6 * 60 * 60 * 1000 });
    this.misc = new TTLCache({ max: 200 });
    this.msgRetry = new RetryCache();
    this.rate = new TTLCache({ max: 2000, ttl: 60 * 1000 });
    this.spam = new Map();

    const scope = isPrimary ? null : key;
    this.sudoList = new ScopedList(Sudo, scope);
    this.bans = new ScopedList(Bans, scope);
    this.onlyAdmins = new ScopedList(OnlyAdmins, scope);
    this.cmdTypes = new ScopedList(OvlCmd, scope, "nom_cmd");
    this.stickList = new ScopedList(StickCmds, scope, "no_cmd");
    this.noLikeList = new ScopedList(NoLikeStatus, scope); // exclusions du like automatique de statut
    this.viewOnceCache = new TTLCache({ max: 500, ttl: 60 * 60 * 1000 }); // vues uniques déjà téléchargées, servies par vv/vv2 sans retélécharger
    this.fns = makeFns(this);
    this.inflight = new Set();
  }

  /** Suit les traitements en cours (arrêt propre + tests). */
  track(p) { this.inflight.add(p); p.finally(() => this.inflight.delete(p)); return p; }
  async idle(timeout = 5000) {
    const end = Date.now() + timeout;
    while (this.inflight.size && Date.now() < end) await Promise.allSettled([...this.inflight]);
  }

  /** Vue d'un modèle Sequelize limitée à cette instance (même API que le modèle). */
  db = (Model) => scopedModel(Model, this);

  /* ───────── configuration propre à l'instance ───────── */
  get cfg() {
    const base = {};
    for (const f of CFG_FIELDS) base[f] = config[f];
    if (!this.isPrimary) base.NUMERO_OWNER = this.numero || this.key;
    Object.assign(base, this.override);
    base.SESSION_ID = this.sessionId;
    base.PREFIXES = parsePrefixes(base.PREFIXE); // recalculé : gère aussi bien "." que ".,/,+" ou "" (aucun préfixe)
    return base;
  }
  get lang() {
    const l = this.cfg.BOT_LANGUE;
    return hasLang(l) ? l : DEFAULT_LANG;
  }
  t = (key, vars) => makeT(this.lang)(key, vars);
  get prefixe() { return this.cfg.PREFIXE ?? ""; }
  get name() { return this.isPrimary ? "principale" : this.key; }

  async loadConfig() {
    this.override = await this.kvGet("cfg", {});
    if (!this.isPrimary) delete this.override.NUMERO_OWNER; // le propriétaire d'une instance est toujours son numéro
  }
  async setCfg(patch) {
    for (const k of Object.keys(patch)) if (!CFG_FIELDS.includes(k)) throw new Error(`Champ inconnu : ${k}`);
    this.override = { ...this.override, ...patch };
    await this.kvSet("cfg", this.override);
  }

  /** Identifiant « scopé » : tel quel pour l'instance principale (compatibilité base existante). */
  sid = (id) => (this.isPrimary ? id : `${this.key}|${id}`);
  get confId() { return this.sid("1"); }
  get locale() { return this.lang === "en" ? "en-GB" : "fr-FR"; }
  async unsetCfg(k) { delete this.override[k]; await this.kvSet("cfg", this.override); }

  async kvGet(name, def = {}) {
    const row = await repos.kv.get(`${this.key}:${name}`);
    if (!row) return def;
    try { return JSON.parse(row.value); } catch { return def; }
  }
  kvSet(name, value) { return repos.kv.update(`${this.key}:${name}`, { value: JSON.stringify(value) }); }

  /** Mémoïsation courte (évite de relire la base à chaque message). */
  async cached(name, ttl, fn) {
    let v = this.misc.get(name);
    if (v === undefined) v = this.misc.set(name, await fn(), ttl);
    return v;
  }
  forget(name) { this.misc.delete(name); }

  /* ───────── identités ───────── */
  get idBot() { return this.sock?.user?.id ? decodeJid(this.sock.user.id) : null; }
  get lidBot() { return this.sock?.user?.lid ? decodeJid(this.sock.user.lid) : null; }

  /** LID -> numéro. Ordre : cache mémoire, table LID de Baileys, métadonnées du groupe. */
  async jid(id, groupJid) {
    if (!id || typeof id !== "string") return null;
    id = decodeJid(id);
    if (isPnJid(id) || !isLid(id)) return id;
    if (id === this.lidBot) return this.idBot;
    const hit = this.jidCache.get(id);
    if (hit) return hit;
    try {
      const pn = await this.sock?.signalRepository?.lidMapping?.getPNForLID?.(id);
      if (pn) return this.jidCache.set(id, decodeJid(pn));
    } catch {}
    if (groupJid?.endsWith("@g.us")) {
      try {
        const meta = await this.groupMeta(groupJid);
        const pn = meta.lidIndex.get(id); // index précalculé (O(1)), au lieu de parcourir les participants
        if (pn) return this.jidCache.set(id, decodeJid(pn));
      } catch {}
    }
    return null;
  }

  /**
   * Métadonnées de groupe en cache (5 min), invalidées/rafraîchies en place par les événements de groupe
   * (voir group_participants_update.js). Les appels concurrents pour le MÊME groupe (plusieurs messages
   * qui arrivent en même temps dans un gros groupe) partagent une seule requête réseau au lieu d'en
   * déclencher une par message : c'était la cause principale de la lenteur dans les groupes de 800+ membres.
   */
  async groupMeta(jid, force = false) {
    if (!force) {
      const c = this.groupCache.get(jid);
      if (c) return c;
    }
    this.groupMetaInflight ??= new Map();
    const already = this.groupMetaInflight.get(jid);
    if (already) return already;
    const p = this.sock.groupMetadata(jid)
      .then((meta) => { enrichMeta(meta); this.groupCache.set(jid, meta); this.groupMetaInflight.delete(jid); return meta; })
      .catch((e) => { this.groupMetaInflight.delete(jid); throw e; });
    this.groupMetaInflight.set(jid, p);
    return p;
  }

  /* ───────── cycle de vie ───────── */
  async start() {
    if (this.stopped || ["starting", "open"].includes(this.state)) return;
    this.state = "starting";
    try {
      await this.loadConfig();
      await Promise.all([this.sudoList.load(), this.bans.load(), this.onlyAdmins.load(), this.cmdTypes.load(), this.stickList.load(), this.noLikeList.load()]);

      if (this.forceRestore) {
        fs.rmSync(authDir(this.key), { recursive: true, force: true });
        this.forceRestore = false;
      }
      const data = await get_session(this.sessionId);
      if (!data) throw new Error("SESSION_ID introuvable sur le serveur de sessions");
      await restaureAuth(this.key, data.creds, data.keys, this.sessionId);
      if (!this.numero && data.creds?.me?.id) this.numero = data.creds.me.id.split(":")[0].split("@")[0];

      const { state, saveCreds } = await useMultiFileAuthState(authDir(this.key));
      const version = await this.manager.waVersion();
      const sock = makeWASocket({
        version,
        auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, logger) },
        logger,
        browser: Browsers.macOS("Safari"),
        printQRInTerminal: false,
        keepAliveIntervalMs: 20000,
        markOnlineOnConnect: false,
        generateHighQualityLinkPreview: false,
        shouldSyncHistoryMessage: () => false,
        syncFullHistory: false,
        msgRetryCounterCache: this.msgRetry,
        cachedGroupMetadata: async (jid) => this.groupCache.get(jid),
        getMessage: async (key) => this.store.get(key.id)?.message || undefined
      });
      this.sock = sock;
      sock.inst = this;
      sock.t = this.t;
      sock.dl_save_media_ms = (msg, filename = "", attachExt = true, dir = "./downloads", ttlMs) => dl_save_media_ms(sock, msg, filename, attachExt, dir, ttlMs);
      sock.recup_msg = (params = {}) => recup_msg({ ovl: sock, ...params });

      sock.ev.on("creds.update", saveCreds);
      sock.ev.on("messages.upsert", (m) => message_upsert(m, sock));
      sock.ev.on("group-participants.update", (d) => group_participants_update(d, sock));
      sock.ev.on("groups.update", (list) => { for (const g of list) if (g.id) this.groupCache.delete(g.id); });
      sock.ev.on("connection.update", (u) => connection_update(u, sock, this));
      sock.ev.on("call", (c) => call(sock, c));
      this.startedAt ??= Date.now();
      console.log(`🚀 Instance ${this.name} démarrée`);
    } catch (err) {
      console.error(`❌ Échec instance ${this.name} :`, err.message);
      this.state = "idle";
      this.scheduleRestart();
    }
  }

  /** Reconnexion avec attente progressive (2 s, 4 s ... 60 s). Plus d'abandon définitif comme avant. */
  scheduleRestart(minDelay = 0) {
    if (this.stopped || this.restartTimer) return;
    this.attempts++;
    const wait = Math.max(minDelay, Math.min(60000, 2000 * 2 ** Math.min(this.attempts - 1, 5)));
    this.state = "reconnecting";
    this.restartTimer = setTimeout(() => {
      this.restartTimer = null;
      this.closeSocket();
      this.state = "idle";
      this.start();
    }, wait);
  }

  closeSocket() {
    const s = this.sock;
    this.sock = null;
    if (!s) return;
    try { s.ev.removeAllListeners(); } catch {}
    try { s.end(undefined); } catch {}
  }

  async stop({ purge = false } = {}) {
    this.stopped = true;
    await this.idle(3000);
    clearTimeout(this.restartTimer);
    this.restartTimer = null;
    this.closeSocket();
    this.state = "stopped";
    if (purge) await fs.promises.rm(authDir(this.key), { recursive: true, force: true }).catch(() => {});
  }

  maintenance() {
    this.store.prune();
    this.groupCache.prune();
    this.jidCache.prune();
    this.misc.prune();
    this.viewOnceCache.prune();
    const now = Date.now();
    for (const [g, users] of this.spam) {
      for (const [u, st] of users) if (now - (st.last || 0) > 60000) users.delete(u);
      if (!users.size) this.spam.delete(g);
    }
  }

  info() {
    return { key: this.key, numero: this.numero, state: this.state, primary: this.isPrimary, lang: this.lang, uptime: this.startedAt ? Date.now() - this.startedAt : 0 };
  }
}
