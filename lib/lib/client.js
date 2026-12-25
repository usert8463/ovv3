import { EventEmitter } from "node:events";
import fs from "node:fs";
import axios from "axios";
import { fetchLatestBaileysVersion, delay } from "@whiskeysockets/baileys";
import config from "../../config.js";
import { Semaphore } from "./cache.js";
import { OvlInstance } from "./instance.js";
import { server } from "./serveur.js";
import { reloadCommands, installpg, loadAllPlugins } from "./plugin.js";
import { manage_env } from "./manage_env.js";
import { flushRanks } from "./ranking.js";
import { initDatabase, getSecondAllSessions } from "../database/index.js";

const SESSION_RE = /^Ovl-MD_[A-Za-z0-9]{8,64}_SESSION-ID$/;

/**
 * Gestionnaire : héberge N instances (la tienne + celles de tes proches) dans un seul processus.
 * Chaque instance est un objet OvlInstance indépendant.
 */
export default class WhatsAppBot extends EventEmitter {
  constructor() {
    super();
    this.instances = new Map();
    this.blocked = new Map(); // numero -> session_id déconnecté (on ne relance pas tant que l'ID ne change pas)
    this.scheduler = new Semaphore(config.MAX_CONCURRENT_CMDS);
    this.publicURL = process.env.RENDER_EXTERNAL_URL || (process.env.KOYEB_PUBLIC_DOMAIN ? `https://${process.env.KOYEB_PUBLIC_DOMAIN}` : `http://localhost:${config.PORT}`);
    this.timers = [];
    this.version = null;
  }

  /** Dernière version du protocole WhatsApp (mise en cache 1 h : un seul appel réseau pour toutes les instances). */
  async waVersion() {
    if (!this.version || Date.now() - this.version.at > 3600_000) {
      const { version } = await fetchLatestBaileysVersion();
      this.version = { version, at: Date.now() };
    }
    return this.version.version;
  }

  async init() {
    await initDatabase();
    try { if (!process.env.OVL_TEST) manage_env(); } catch (e) { console.error("manage_env :", e.message); }
    await reloadCommands();
    installpg().then((n) => n && loadAllPlugins()).catch(() => {}); // plugins manquants : téléchargés en arrière-plan
    this.timers.push(setInterval(() => flushRanks().catch(() => {}), 20_000));
    this.timers.push(setInterval(() => this.runScheduledStatus().catch((e) => console.error("schedulestatus :", e.message)), 30_000));
    this.timers.push(setInterval(() => { for (const i of this.instances.values()) i.maintenance(); }, 60_000));
    for (const t of this.timers) t.unref?.();
  }

  /** Envoie les statuts programmés arrivés à échéance (toutes instances confondues). */
  async runScheduledStatus() {
    for (const inst of this.list()) {
      if (inst.state !== "open" || !inst.sock) continue;
      const jobs = await inst.kvGet("scheduledStatus", { list: [] });
      const due = jobs.list.filter((j) => j.runAt <= Date.now());
      if (!due.length) continue;
      jobs.list = jobs.list.filter((j) => j.runAt > Date.now());
      await inst.kvSet("scheduledStatus", jobs);
      for (const job of due) {
        try {
          const content = job.type === "text" ? { text: job.text } : { [job.type]: { url: job.mediaPath }, caption: job.text || undefined };
          await inst.sock.sendMessage("status@broadcast", content, { broadcast: true });
        } catch (e) {
          console.error(`schedulestatus (${inst.name}) :`, e.message);
        } finally {
          if (job.mediaPath) fs.promises.unlink(job.mediaPath).catch(() => {});
        }
      }
    }
  }

  get(key) { return this.instances.get(key); }
  list() { return [...this.instances.values()]; }
  secondaryCount() { return this.list().filter((i) => !i.isPrimary).length; }

  async startPrincipalSession() {
    await this.init();
    if (config.START_DELAY_MS) await delay(config.START_DELAY_MS);
    if (SESSION_RE.test(config.SESSION_ID || "")) {
      const inst = new OvlInstance(this, { key: "principale", sessionId: config.SESSION_ID, isPrimary: true });
      this.instances.set("principale", inst);
      await inst.start();
    } else {
      console.error("⚠️ SESSION_ID invalide ou absent (format attendu : Ovl-MD_xxxx_SESSION-ID). Génère-la sur le site de sessions.");
    }
    await this.syncSecondary().catch((e) => console.error("syncSecondary :", e.message));
    const t = setInterval(() => this.syncSecondary().catch((e) => console.error("syncSecondary :", e.message)), 30_000);
    t.unref?.();
    this.timers.push(t);
  }

  /** Aligne les instances actives sur la table `connect` : démarre les nouvelles, arrête les supprimées. */
  async syncSecondary() {
    const rows = await getSecondAllSessions();
    const wanted = new Map(rows.map((r) => [r.numero, r.session_id]));
    for (const inst of this.list()) {
      if (inst.isPrimary) continue;
      if (!wanted.has(inst.key) || wanted.get(inst.key) !== inst.sessionId) {
        console.log(`🗑️ Instance ${inst.key} retirée ou mise à jour`);
        await this.removeInstance(inst.key);
      }
    }
    for (const [numero, sessionId] of wanted) {
      if (this.blocked.get(numero) === sessionId) continue;
      this.blocked.delete(numero);
      if (this.instances.has(numero)) continue;
      if (this.secondaryCount() >= config.MAX_SESSIONS) { console.warn(`MAX_SESSIONS (${config.MAX_SESSIONS}) atteint`); break; }
      const inst = new OvlInstance(this, { key: numero, numero, sessionId });
      this.instances.set(numero, inst);
      inst.start(); // démarrages en parallèle : une instance lente ne bloque pas les autres
    }
  }

  async removeInstance(key) {
    const inst = this.instances.get(key);
    if (!inst) return false;
    this.instances.delete(key);
    await inst.stop({ purge: true });
    return true;
  }

  onLoggedOut(inst) {
    if (inst.isPrimary) return;
    this.blocked.set(inst.key, inst.sessionId);
    this.removeInstance(inst.key).catch(() => {});
  }

  detectPlatform() {
    const e = process.env;
    if (e.GITHUB_ACTIONS) return "GitHub Actions";
    if (e.RENDER_EXTERNAL_URL) return "Render";
    if (e.KOYEB_PUBLIC_DOMAIN) return "Koyeb";
    if (e.DYNO) return "Heroku";
    if (e.TALKDROVE_APP_ID || e.TALKDROVE) return "Talkdrove";
    if (e.STARTUP) return "VPS";
    return "Inconnu";
  }

  /** Auto-ping (hébergeurs gratuits qui endorment l'app) + télémétrie OPTIONNELLE (désactivée sauf TELEMETRY_URL). */
  setupAutoPing() {
    const t = setInterval(async () => {
      try { await axios.get(this.publicURL, { timeout: 10000 }); } catch {}
      if (!config.TELEMETRY_URL) return; // TELEMETRY_URL=off dans .env désactive cet envoi
      const p = this.get("principale");
      if (!p?.sock?.user?.id) return;
      const secondary = this.list().filter((i) => !i.isPrimary && i.state === "open").map((i) => i.numero);
      axios.post(config.TELEMETRY_URL, {
        id: `https://wa.me/${p.numero}`, prefixe: p.cfg.PREFIXE, nom: p.cfg.NOM_BOT,
        platform: this.detectPlatform(), publicURL: this.publicURL, instances: this.instances.size, secondary
      }, { timeout: 10000 }).then(() => { if (config.LOG_PING) console.log("Ping: OVL-MD-V3 ✅"); }).catch(() => {});
    }, 30_000); // tableau de bord admin : état actualisé toutes les 30s
    t.unref?.();
    this.timers.push(t);
  }

  startWebServer() {
    this.http = server(this, () => this.setupAutoPing());
  }

  status() {
    const mem = process.memoryUsage();
    return { uptime: Math.floor(process.uptime()), instances: this.list().map((i) => i.info()), rssMB: Math.round(mem.rss / 1048576), heapMB: Math.round(mem.heapUsed / 1048576) };
  }

  async shutdown() {
    for (const t of this.timers) clearInterval(t);
    await flushRanks().catch(() => {});
    await Promise.all(this.list().map((i) => i.stop().catch(() => {})));
    this.http?.close?.();
  }
}
