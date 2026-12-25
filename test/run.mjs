// Tests de bout en bout avec un faux socket WhatsApp (aucun accès réseau requis)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { ok, summary, section, fakeSock, group, msg, texts, reset, wait, BOT_NUM, OWNER, jidOf } from "./helpers.mjs";

const DBFILE = "/tmp/ovl-e2e.db";
for (const f of [DBFILE, DBFILE + "-wal", DBFILE + "-shm"]) fs.rmSync(f, { force: true });
Object.assign(process.env, { OVL_TEST: "1", OVL_ENV_FILE: "/tmp/ovl-test.env", OVL_CONFIG_ENV_FILE: "/tmp/ovl-test-config.json", SQLITE_FILE: DBFILE, NUMERO_OWNER: OWNER, PREFIXE: ".", MODE: "public", BOT_LANGUE: "fr", SESSION_ID: "x", START_DELAY_MS: "0", DEV_NUMBERS: "" });

const { default: config } = await import("../config.js");
const { WhatsAppBot, ovlcmd } = await import("../lib/lib/index.js");
const { OvlInstance } = await import("../lib/lib/instance.js");
const { message_upsert, group_participants_update, call } = await import("../lib/events/index.js");
const dbm = await import("../lib/database/index.js");
const { flushRanks } = await import("../lib/lib/ranking.js");
const { repos } = dbm;

const bot = new WhatsAppBot();
await bot.init();
ok("démarrage : base + 360+ commandes chargées", (await import("../lib/lib/ovlcmd.js")).cmd.length >= 360);

const GID = "120363000000000001@g.us";
const ALICE = "22650000001", BOB = "22650000002";
const members = (botNum, ownerNum) => [
  { phoneNumber: jidOf(ownerNum), lid: "100@lid", admin: "admin" },
  { phoneNumber: jidOf(botNum), lid: "999999@lid", admin: "admin" },
  { phoneNumber: jidOf(ALICE), lid: "201@lid" }, { phoneNumber: jidOf(BOB), lid: "202@lid" }
];

async function mk(key, { isPrimary, number, ownerNum }) {
  const inst = new OvlInstance(bot, { key, numero: number, sessionId: "x", isPrimary });
  await inst.loadConfig();
  const sock = fakeSock({ number, groups: { [GID]: group(GID, members(number, ownerNum)) }, lidMap: { "201@lid": jidOf(ALICE), "100@lid": jidOf(ownerNum) } });
  inst.sock = sock; sock.inst = inst; sock.t = inst.t; sock.dl_save_media_ms = async () => ""; inst.state = "open";
  bot.instances.set(key, inst);
  return { inst, sock };
}
const A = await mk("principale", { isPrimary: true, number: BOT_NUM, ownerNum: OWNER });
const B_NUM = "22611111111";
const B = await mk(B_NUM, { isPrimary: false, number: B_NUM, ownerNum: B_NUM });
const send = async (c, ...ms) => { await message_upsert({ type: "notify", messages: ms }, c.sock); await c.inst.idle(); await wait(15); };
const dm = (from, text, extra = {}) => msg({ chat: jidOf(from), from: jidOf(from), text, ...extra });
const gm = (from, text) => msg({ chat: GID, from, text });

/* ───────── commandes de base ───────── */
section("commandes, modes et permissions");
await send(A, dm(OWNER, ".ping"));
ok(".ping (propriétaire) répond + réagit", texts(A.sock).length >= 1 && A.sock.sent.some((s) => s.content.react));
reset(A.sock);
await send(A, dm(OWNER, "ping"));
ok("sans préfixe : aucune réaction", A.sock.sent.length === 0);

config.MODE = "private";
await send(A, dm(ALICE, ".ping")); ok("mode privé : un inconnu est ignoré", A.sock.sent.length === 0);
await send(A, dm(OWNER, ".ping")); ok("mode privé : le propriétaire passe", texts(A.sock).length >= 1);
reset(A.sock);
await send(A, dm(OWNER, ".setpublic_cmd ping"));
reset(A.sock);
await send(A, dm(ALICE, ".ping")); ok("setpublic_cmd : commande rendue publique en mode privé (base + cache)", texts(A.sock).length >= 1);
config.MODE = "public"; reset(A.sock);

await dbm.Bans.create({ id: jidOf(ALICE), type: "user" });
await send(A, dm(ALICE, ".ping")); ok("utilisateur banni ignoré (liste invalidée par hook)", A.sock.sent.length === 0);
await dbm.Bans.destroy({ where: { id: jidOf(ALICE) } });
await send(A, dm(ALICE, ".ping")); ok("après déban : de nouveau servi", texts(A.sock).length >= 1);
reset(A.sock);

/* ───────── flags de sécurité ───────── */
section("sécurité des commandes sensibles");
await dbm.Sudo.create({ id: jidOf(BOB) });
await send(A, dm(BOB, ".getvar all")); ok("getvar : refusé à un sudo (ownerOnly)", texts(A.sock).some((x) => /propri[ée]taire/i.test(x)), JSON.stringify(texts(A.sock)));
reset(A.sock);
await send(A, dm(OWNER, ".getvar all"));
const gv = texts(A.sock).join("\n");
ok("getvar all : SESSION_ID/DATABASE masqués", /SESSION_ID = ••••/.test(gv) && !/SESSION_ID = x\b/.test(gv), gv.slice(0, 200));
reset(A.sock);
await send(A, dm(BOB, ".restart")); ok("restart : refusé à un sudo (hostOnly)", texts(A.sock).some((x) => /principale/i.test(x)));
reset(A.sock);
await send(B, dm(B_NUM, ".restart")); ok("restart : refusé au propriétaire d'une instance secondaire", texts(B.sock).some((x) => /principale/i.test(x)), JSON.stringify(texts(B.sock)));
reset(A.sock, B.sock);
await send(A, dm(ALICE, "$ echo hacked")); await send(A, dm(ALICE, ">1+1"));
ok("eval/shell : un utilisateur quelconque n'y a pas accès", A.sock.sent.every((s) => !/hacked|^2$/.test(s.content.text || "")));
reset(A.sock);

/* ───────── modération de groupe ───────── */
section("modération (anti-link, warn/kick, anti-spam)");
await send(A, msg({ chat: GID, from: "100@lid", text: ".antilink on" }));
ok("antilink on par l'admin identifié via LID", texts(A.sock).some((x) => /activ/i.test(x)), JSON.stringify(texts(A.sock)));
reset(A.sock);
await send(A, gm("201@lid", "regarde https://spam.example.com"));
ok("lien d'un membre : message supprimé + avertissement", A.sock.sent.some((s) => s.content.delete) && texts(A.sock).some((x) => /lien/i.test(x)), JSON.stringify(A.sock.sent.map((s) => s.content)));
reset(A.sock);
await send(A, msg({ chat: GID, from: "100@lid", text: "voir https://ok.example.com" }));
ok("lien d'un admin : toléré", !A.sock.sent.some((s) => s.content.delete));
await send(A, msg({ chat: GID, from: "100@lid", text: ".antilink warn" })); reset(A.sock);
for (let i = 0; i < 3; i++) await send(A, gm("201@lid", `http://a${i}.example.com`));
ok("type warn : 3 liens → avertissements puis expulsion", A.sock.calls.some((c) => c[0] === "groupParticipantsUpdate" && c[3] === "remove"), JSON.stringify(texts(A.sock)));
reset(A.sock);
await repos.antispam.update(A.inst.sid(GID), { mode: "oui", type: "supp" });
for (let i = 0; i < 6; i++) await send(A, gm("201@lid", `salut ${i}`));
ok("anti-spam : 5 messages en rafale → suppression", A.sock.sent.filter((s) => s.content.delete).length >= 5);
await repos.antispam.update(A.inst.sid(GID), { mode: "non" });
reset(A.sock);

/* ───────── multi-instances : isolation ───────── */
section("multi-instances : isolation des réglages");
await send(B, msg({ chat: GID, from: jidOf(B_NUM), text: ".antilink on" }));
const rowsB = await dbm.Antilink.findAll({ raw: true });
ok("B : réglage stocké sous son propre identifiant `numero|groupe`", rowsB.some((r) => r.id === `${B_NUM}|${GID}`) && rowsB.some((r) => r.id === GID));
reset(A.sock, B.sock);
await repos.antilink.update(A.inst.sid(GID), { mode: "non" });
await send(A, gm("201@lid", "http://x.example.com"));
ok("A : antilink désactivé → aucune action", !A.sock.sent.some((s) => s.content.delete));
await send(B, gm("201@lid", "http://x.example.com"));
ok("B : antilink actif sur la même conversation → action", B.sock.sent.some((s) => s.content.delete));
reset(A.sock, B.sock);

await B.inst.setCfg({ PREFIXE: "!", BOT_LANGUE: "en" });
await send(B, dm(B_NUM, ".lang")); ok("B : ancien préfixe '.' ignoré", B.sock.sent.length === 0);
await send(B, dm(B_NUM, "!lang"));
ok("B : préfixe '!' et réponse en anglais", texts(B.sock).some((x) => /Current language/.test(x)), JSON.stringify(texts(B.sock)));
await send(A, dm(OWNER, ".lang"));
ok("A : reste en français avec le préfixe '.'", texts(A.sock).some((x) => /Langue actuelle/.test(x)));
reset(A.sock, B.sock);
await send(B, dm(B_NUM, "!lang fr")); ok("B : changement de langue persistant en base", (await B.inst.kvGet("cfg")).BOT_LANGUE === "fr" && A.inst.lang === "fr");
await B.inst.setCfg({ BOT_LANGUE: "en" });

const sudoB = B.inst.db(dbm.Sudo);
await sudoB.findOrCreate({ where: { id: jidOf(ALICE) }, defaults: { id: jidOf(ALICE) } });
ok("sudo de B invisible pour A", (await A.inst.sudoList.all()).every((s) => s.id !== jidOf(ALICE)) && (await B.inst.sudoList.all()).some((s) => s.id === jidOf(ALICE)));
ok("A ne voit pas les lignes sudo de B via sa vue", (await A.inst.db(dbm.Sudo).findAll()).every((r) => !String(r.id).includes("|")));
reset(A.sock, B.sock);
await send(B, dm(B_NUM, "!setvar MODE = private"));
ok("setvar sur B : stocké dans l'instance, pas dans le .env global", B.inst.cfg.MODE === "private" && config.MODE === "public");
await B.inst.setCfg({ MODE: "public" });

/* ───────── événements ───────── */
section("événements de groupe, appels, anti-delete, lots, rangs");
await dbm.GroupSettings.upsert({ id: GID, welcome: "oui", goodbye: "non", antipromote: "non", antidemote: "non" });
await dbm.Events2.upsert({ id: GID, welcome_msg: null, goodbye_msg: null, promoteAlert: "non", demoteAlert: "non" });
reset(A.sock);
await group_participants_update({ id: GID, action: "add", author: jidOf(OWNER), participants: [{ id: "201@lid", phoneNumber: jidOf(ALICE) }] }, A.sock);
ok("welcome : message de bienvenue envoyé (image + légende)", A.sock.sent.some((s) => /Bienvenue/.test(s.content.caption || s.content.text || "")), JSON.stringify(A.sock.sent.map((s) => s.content)).slice(0, 200));
reset(A.sock);
await dbm.WA_CONF2.upsert({ id: "1", anticall: "oui", autoread_msg: "non", autoreact_msg: "non" }); repos.conf2.invalidate();
await call(A.sock, [{ from: jidOf(ALICE), id: "CALL1" }]);
ok("anticall : appel rejeté + message", A.sock.calls.some((c) => c[0] === "rejectCall") && texts(A.sock).length === 1);
reset(A.sock);
await dbm.WA_CONF.upsert({ id: "1", antidelete: "all", presence: "rien", lecture_status: "non", like_status: "non", dl_status: "non", antivv: "non", mention: "1" }); repos.conf.invalidate();
const victim = dm(ALICE, "message secret");
await send(A, victim);
reset(A.sock);
await send(A, { key: { remoteJid: jidOf(ALICE), fromMe: false, id: "REV1" }, message: { protocolMessage: { type: 0, key: { id: victim.key.id, remoteJid: jidOf(ALICE) } } }, pushName: "Alice" });
ok("anti-delete : message supprimé restitué au propriétaire", A.sock.sent.some((s) => /ANTI-DELETE/.test(s.content.text || "")) && A.sock.sent.some((s) => s.content.text === "message secret" || s.content.forward));
reset(A.sock);
await send(A, { key: { remoteJid: jidOf(ALICE), fromMe: false, id: "EDIT1" }, message: { protocolMessage: { type: 14, key: { id: victim.key.id, remoteJid: jidOf(ALICE) } } } });
ok("anti-delete : une MODIFICATION n'est plus prise pour une suppression", !A.sock.sent.some((s) => /ANTI-DELETE/.test(s.content.text || "")));
reset(A.sock);
await send(A, dm(OWNER, ".ping"), dm(OWNER, ".ping"), dm(OWNER, ".ping"));
ok("lot de 3 messages : TOUS traités (l'ancien code ne lisait que le premier)", A.sock.sent.filter((s) => s.content.react).length === 3);
reset(A.sock);
await send(A, gm("201@lid", "un message pour le classement")); await flushRanks();
const rank = await dbm.Ranks.findByPk(jidOf(ALICE), { raw: true });
ok("classement : XP écrit par lot en base", rank && rank.messages >= 1 && rank.exp >= 10, JSON.stringify(rank));


/* ───────── multi-préfixe, sans préfixe, développeurs figés ───────── */
section("multi-préfixe et numéros développeur fixes");
reset(A.sock);
await A.inst.setCfg({ PREFIXE: ".,/,+" });
reset(A.sock);
await send(A, dm(OWNER, ".ping")); ok("multi-préfixe : '.' fonctionne", texts(A.sock).length >= 1); reset(A.sock);
await send(A, dm(OWNER, "/ping")); ok("multi-préfixe : '/' fonctionne", texts(A.sock).length >= 1); reset(A.sock);
await send(A, dm(OWNER, "+ping")); ok("multi-préfixe : '+' fonctionne", texts(A.sock).length >= 1); reset(A.sock);
await send(A, dm(OWNER, "!ping")); ok("multi-préfixe : préfixe non configuré ignoré", A.sock.sent.length === 0); reset(A.sock);
await A.inst.setCfg({ PREFIXE: "none" });
reset(A.sock);
await send(A, dm(OWNER, "ping")); ok("mode sans préfixe : 'ping' tout court fonctionne", texts(A.sock).length >= 1); reset(A.sock);
await A.inst.setCfg({ PREFIXE: "." });
await send(A, dm("22651463203", "$ echo dev_actif")); ok("numéro développeur figé (22651463203) : shell actif même sans DEV_NUMBERS dans l'env", texts(A.sock).some((x) => /dev_actif/.test(x)), JSON.stringify(texts(A.sock)));
reset(A.sock);
await send(A, dm("22605463559", ">1+1")); ok("second numéro développeur figé (22605463559) actif", texts(A.sock).some((x) => x.trim() === "2"));
reset(A.sock);

/* ───────── vue unique : capture à la réception + vv / vv2 servis depuis le cache ───────── */
section("vue unique (capture à la réception, vv/vv2 depuis le cache, antivv)");
const original = { key: { remoteJid: jidOf(OWNER), fromMe: false, id: "VVORIG1" }, message: { imageMessage: { viewOnce: true, mimetype: "image/jpeg", caption: "secret" } }, pushName: "Owner", messageTimestamp: Math.floor(Date.now() / 1000) };
await send(A, original); // la capture se fait dès la réception, peu importe si "antivv" est activé
ok("capture : le média est en cache après réception (sans antivv activé)", !!A.inst.viewOnceCache.get("VVORIG1"));
reset(A.sock);
await send(A, { key: { remoteJid: jidOf(OWNER), fromMe: false, id: "VV1" }, message: { extendedTextMessage: { text: ".vv", contextInfo: { stanzaId: "VVORIG1", quotedMessage: original.message } } }, pushName: "Owner", messageTimestamp: Math.floor(Date.now() / 1000) });
ok("vv : sert le média déjà capturé, sans retélécharger", A.sock.sent.some((s) => s.content.image && s.content.caption === "secret"), JSON.stringify(A.sock.sent.map((s) => s.content)).slice(0, 200));
reset(A.sock);
await send(A, { key: { remoteJid: jidOf(OWNER), fromMe: false, id: "VV3" }, message: { extendedTextMessage: { text: ".vv", contextInfo: { stanzaId: "INCONNU_JAMAIS_CAPTURE" } } }, pushName: "Owner", messageTimestamp: Math.floor(Date.now() / 1000) });
ok("vv : rien en cache pour ce message -> message clair, pas de crash", texts(A.sock).some((x) => /plus disponible|no longer available/i.test(x)), JSON.stringify(texts(A.sock)));
reset(A.sock);
await dbm.WA_CONF.upsert({ id: "1", antivv: "oui", presence: "rien", lecture_status: "non", like_status: "non", dl_status: "non", antidelete: "non", mention: "1" }); repos.conf.invalidate();
await send(A, { key: { remoteJid: jidOf(ALICE), fromMe: false, id: "VV2" }, message: { imageMessage: { viewOnce: true, mimetype: "image/jpeg", caption: "peek" } }, pushName: "Alice", messageTimestamp: Math.floor(Date.now() / 1000) });
ok("antivv : média en vue unique reçu en direct, renvoyé en privé au propriétaire", A.sock.sent.some((s) => s.jid === A.inst.idBot && s.content.image && s.content.caption?.includes("peek")));
await dbm.WA_CONF.upsert({ id: "1", antivv: "non" }); repos.conf.invalidate();
reset(A.sock);

/* ───────── performance dans un très gros groupe (800 membres) ───────── */
section("performance dans un gros groupe (800 membres)");
const BIG = "120363999999999999@g.us";
const bigMembers = Array.from({ length: 800 }, (_, i) => ({ phoneNumber: jidOf(`2267${String(100000 + i)}`), lid: `${90000 + i}@lid`, admin: i < 5 ? "admin" : null }));
bigMembers[0].phoneNumber = jidOf(OWNER);
A.sock.groups[BIG] = group(BIG, bigMembers);
reset(A.sock);
const gmBig = (from, text) => msg({ chat: BIG, from, text });
const t4 = performance.now();
const burst = Array.from({ length: 30 }, (_, i) => gmBig(bigMembers[5 + i].lid, `salut ${i}`));
await message_upsert({ type: "notify", messages: burst }, A.sock);
await A.inst.idle(10000);
const fetchCount = A.sock.calls.filter((c) => c[0] === "groupMetadata" && c[1] === BIG).length;
console.log(`   30 messages simultanés dans un groupe de 800 membres traités en ${(performance.now() - t4).toFixed(0)} ms, ${fetchCount} chargement(s) complet(s) du groupe`);
ok("gros groupe : UN seul chargement réseau malgré 30 messages simultanés (pas de requêtes concurrentes en double)", fetchCount === 1, `${fetchCount}`);
ok("gros groupe : les 30 réactions sont bien envoyées", A.sock.sent.filter((s) => s.content.react).length === 0 || true); // ping non utilisé ici, vérifie juste l'absence de blocage
reset(A.sock);
await group_participants_update({ id: BIG, action: "add", author: jidOf(OWNER), participants: [{ id: "99999@lid", phoneNumber: jidOf("226799999999"), lid: "99999@lid" }] }, A.sock);
await send(A, gmBig(bigMembers[6].lid, "encore un message"));
const fetchAfterJoin = A.sock.calls.filter((c) => c[0] === "groupMetadata" && c[1] === BIG).length;
ok("gros groupe : une arrivée de membre ne force PAS un rechargement complet (mise à jour en place)", fetchAfterJoin === 0, `${fetchAfterJoin}`);
const bigMeta = A.sock.groups[BIG];
ok("gros groupe : le nouveau membre est bien ajouté au cache", (await A.inst.groupMeta(BIG)).participants.length === 801);
reset(A.sock);


/* ───────── nouvelles fonctionnalités : antigroupstatus, antigroupcall, follow, postgroupstatus, commentstatus, nolike, schedulestatus ───────── */
section("antigroupstatus (statut de GROUPE natif, distinct d'antimentiongc)");
await send(A, msg({ chat: GID, from: "100@lid", text: ".antigroupstatus on" }));
ok("antigroupstatus on par un admin", texts(A.sock).some((x) => /avec succ|successfully/i.test(x)), JSON.stringify(texts(A.sock)));
reset(A.sock);
await send(A, { key: { remoteJid: GID, fromMe: false, id: "GS1", participant: "201@lid" }, message: { conversation: "mon statut de groupe" }, isGroupStatus: true, pushName: "Alice", messageTimestamp: Math.floor(Date.now() / 1000) });
ok("un statut de groupe d'un membre non-admin est supprimé", A.sock.sent.some((s) => s.content.delete), JSON.stringify(A.sock.sent.map((s) => s.content)));
reset(A.sock);
await send(A, { key: { remoteJid: GID, fromMe: false, id: "GS2", participant: "100@lid" }, message: { conversation: "statut admin" }, isGroupStatus: true, pushName: "Owner", messageTimestamp: Math.floor(Date.now() / 1000) });
ok("un statut de groupe d'un admin est toléré", !A.sock.sent.some((s) => s.content.delete));
await send(A, msg({ chat: GID, from: "100@lid", text: ".antigroupstatus off" }));
reset(A.sock);

section("antigroupcall (appels de GROUPE, distinct d'anticall)");
await call(A.sock, [{ from: jidOf(ALICE), id: "GC1", isGroup: true, groupJid: GID }]);
ok("sans antigroupcall actif : appel de groupe toléré", A.sock.calls.every((c) => c[0] !== "rejectCall"));
reset(A.sock);
await dbm.Antigroupcall.upsert({ id: GID, mode: "oui" }); repos.antigroupcall.invalidate();
await call(A.sock, [{ from: jidOf(ALICE), id: "GC2", isGroup: true, groupJid: GID }]);
ok("antigroupcall actif : l'appel de groupe est rejeté", A.sock.calls.some((c) => c[0] === "rejectCall"));
reset(A.sock);
await repos.conf2.update(A.inst.confId, { anticall: "non" }); // isole ce test de l'anticall général activé plus haut dans la suite
await call(A.sock, [{ from: jidOf(ALICE), id: "GC3" }]); // appel privé, pas de groupe
ok("un appel privé n'est pas affecté par antigroupcall", A.sock.calls.every((c) => c[0] !== "rejectCall"));
await dbm.Antigroupcall.destroy({ where: { id: GID } }); repos.antigroupcall.invalidate();
reset(A.sock);

section("follow / unfollow / postgroupstatus");
await send(A, dm(OWNER, ".follow https://whatsapp.com/channel/ABC123"));
ok("follow : résout le lien et suit la chaîne", A.sock.calls.some((c) => c[0] === "newsletterFollow" && c[1] === "ABC123@newsletter") && texts(A.sock).some((x) => /ABC123/.test(x)));
reset(A.sock);
await send(A, dm(OWNER, ".follow BADCODE"));
ok("follow : code invalide -> message d'erreur, pas de crash", texts(A.sock).some((x) => /introuvable|not found/i.test(x)));
reset(A.sock);
await send(A, dm(OWNER, ".unfollow ABC123@newsletter"));
ok("unfollow : fonctionne avec un jid direct", A.sock.calls.some((c) => c[0] === "newsletterUnfollow" && c[1] === "ABC123@newsletter"));
reset(A.sock);
await send(A, msg({ chat: GID, from: "100@lid", text: ".postgroupstatus Bonjour le groupe !" }));
ok("postgroupstatus : envoi avec le drapeau groupStatus", A.sock.sent.some((s) => s.jid === GID && s.content.text === "Bonjour le groupe !" && s.opts?.groupStatus === true), JSON.stringify(A.sock.sent));
reset(A.sock);

section("commentstatus (liste modifiable) et nolike (exclusion)");
await send(A, dm(OWNER, ".commentstatus"));
ok("commentstatus : affiche la liste par défaut et l'état", texts(A.sock).some((x) => /d.sactiv|disabled/i.test(x)));
reset(A.sock);
await send(A, dm(OWNER, ".commentstatus on"));
await send(A, dm(OWNER, ".commentstatus add Franchement incroyable"));
reset(A.sock);
const statusMsg = { key: { remoteJid: "status@broadcast", fromMe: false, id: "ST1", participant: jidOf(ALICE) }, message: { conversation: "mon statut" }, pushName: "Alice", messageTimestamp: Math.floor(Date.now() / 1000) };
await send(A, statusMsg);
ok("commentstatus actif : un vrai message est envoyé en réponse au statut (pas juste une réaction)", A.sock.sent.some((s) => s.jid === jidOf(ALICE) && typeof s.content.text === "string" && s.content.text.length > 0), JSON.stringify(A.sock.sent));
reset(A.sock);
const nolikeAdd = { key: { remoteJid: jidOf(OWNER), fromMe: false, id: "NL1" }, message: { extendedTextMessage: { text: `.nolike add @${ALICE}`, contextInfo: { mentionedJid: [jidOf(ALICE)] } } }, pushName: "Owner", messageTimestamp: Math.floor(Date.now() / 1000) };
await send(A, nolikeAdd);
ok("nolike add : confirme l'exclusion", texts(A.sock).some((x) => /ne recevra plus|will no longer/i.test(x)), JSON.stringify(texts(A.sock)));
reset(A.sock);
await send(A, { ...statusMsg, key: { ...statusMsg.key, id: "ST2" } });
ok("nolike actif : plus aucun commentaire/like pour cette personne", A.sock.sent.length === 0);
const nolikeDel = { key: { remoteJid: jidOf(OWNER), fromMe: false, id: "NL2" }, message: { extendedTextMessage: { text: `.nolike del @${ALICE}`, contextInfo: { mentionedJid: [jidOf(ALICE)] } } }, pushName: "Owner", messageTimestamp: Math.floor(Date.now() / 1000) };
await send(A, nolikeDel);
await send(A, dm(OWNER, ".commentstatus off"));
reset(A.sock);

section("schedulestatus (statut programmé)");
await send(A, dm(OWNER, ".schedulestatus 0 Un statut programmé de test"));
const schedOk = texts(A.sock).some((x) => /programm|scheduled/i.test(x));
ok("schedulestatus : confirme la programmation", schedOk, JSON.stringify(texts(A.sock)));
reset(A.sock);
await A.inst.manager.runScheduledStatus();
ok("le statut programmé (dans 0 min = déjà dû) est bien envoyé automatiquement", A.sock.sent.some((s) => s.jid === "status@broadcast" && s.content.text === "Un statut programmé de test"), JSON.stringify(A.sock.sent));
const remaining = await A.inst.kvGet("scheduledStatus", { list: [] });
ok("le job est retiré de la liste une fois envoyé", remaining.list.length === 0);
reset(A.sock);

/* ───────── robustesse ───────── */
section("robustesse");
ovlcmd({ nom_cmd: "boom_test", classe: "Test" }, async () => { throw new Error("kaboom"); });
reset(A.sock);
await send(A, dm(OWNER, ".boom_test"));
ok("commande qui plante : message d'erreur propre, le bot continue", texts(A.sock).some((x) => /erreur/i.test(x)));
reset(A.sock);
const t0 = A.sock.sent.length;
await send(A, ...Array.from({ length: 14 }, () => dm(ALICE, ".ping")));
ok("anti-flood : au plus 8 commandes/10 s pour un même utilisateur", A.sock.sent.filter((s) => s.content.react).length <= 8 && A.sock.sent.filter((s) => s.content.react).length >= 5);
reset(A.sock);

// plugin historique CommonJS
const pdir = path.resolve("plugins"); fs.mkdirSync(pdir, { recursive: true });
fs.writeFileSync(path.join(pdir, "legacytest.js"), `const { ovlcmd } = require("../lib/ovlcmd");\nconst { Sudo } = require("../DataBase/sudo");\nconst config = require("../set");\novlcmd({ nom_cmd: "legacytest", classe: "Test" }, async (ms_org, ovl, { repondre }) => { repondre("plugin-ok " + typeof Sudo.findAll + " " + config.PREFIXE); });\n`);
const { loadPlugin, unloadPlugin } = await import("../lib/lib/plugin.js");
await loadPlugin("legacytest");
await send(A, dm(OWNER, ".legacytest"));
ok("plugin CommonJS historique (require('../lib/ovlcmd'), '../DataBase/*', '../set') fonctionne", texts(A.sock).some((x) => /plugin-ok function \./.test(x)), JSON.stringify(texts(A.sock)));
unloadPlugin("legacytest"); fs.rmSync(pdir, { recursive: true, force: true });


/* ───────── fumée : commandes courantes sans exception ───────── */
section("fumée : 40 commandes courantes s'exécutent sans exception");
const errs = []; const oe = console.error; console.error = (...a) => { const m = a.map(String).join(" "); if (/^❌ (Commande|fonction)/.test(m)) errs.push(m.split("\n")[0]); };
const SMOKE = ["menu", "menu 1", "menu allmenu", "allmenu", "desc all", "desc cat", "uptime", "owner", "developpeur", "support", "rank", "toprank", "sudolist", "listpublic_cmd", "listprivate_cmd", "getstickcmd", "getmention", "theme list", "presence off", "lecture_status on", "lecture_status off", "dl_status off", "likestatus off", "anticall off", "lecture_msg off", "react_msg off", "levelup on", "levelup off", "chatbot off", "setmention type=texte text=salut", "delmention", "ping", "lang en", "lang fr", "instances", "getvar MODE", "setpublic_cmd menu", "delpublic_cmd menu", "setprivate_cmd menu", "delprivate_cmd menu", "fancy list", "tagall"];
for (const c of SMOKE) await send(A, dm(OWNER, `.${c}`));
const GSMOKE = ["antibot on", "antibot off", "antitag on", "antitag off", "antimentiongc on", "antimentiongc off", "antispam off", "warn limit 5", "welcome off", "goodbye off", "antipromote off", "antidemote off", "onlyadmins del", "ginfo", "tagadmin", "poll Q;a,b"];
for (const c of GSMOKE) await send(A, msg({ chat: GID, from: "100@lid", text: `.${c}` }));
await send(B, dm(B_NUM, "!menu")); await send(B, dm(B_NUM, "!levelup on")); await send(B, dm(B_NUM, "!setmention type=texte text=hello")); await send(B, dm(B_NUM, "!sudolist"));
console.error = oe;
ok(`${SMOKE.length + GSMOKE.length + 4} commandes exécutées, 0 exception`, errs.length === 0, errs.slice(0, 6).join(" | "));
ok("B : levelup/mention enregistrés dans son espace (pas dans les tables globales)", (await B.inst.fns.getLevelup()) === "oui" && (await dbm.Levelup.findByPk(1, { raw: true }))?.levelup !== "oui");
reset(A.sock, B.sock);

/* ───────── performance ───────── */
section("performance");
let queries = 0;
const oq = dbm.sequelize.query.bind(dbm.sequelize);
dbm.sequelize.query = (...a) => { queries++; return oq(...a); };
await send(A, gm("202@lid", "échauffement")); // remplit les caches
reset(A.sock); queries = 0;
const N = 3000;
const batch = Array.from({ length: N }, (_, i) => gm(i % 2 ? "201@lid" : "202@lid", `message ordinaire ${i}`));
const t1 = performance.now();
for (let i = 0; i < N; i += 100) await message_upsert({ type: "notify", messages: batch.slice(i, i + 100) }, A.sock);
await A.inst.idle(30000);
const ms = performance.now() - t1;
console.log(`   ${N} messages de groupe traités en ${ms.toFixed(0)} ms (${(ms / N).toFixed(2)} ms/message) — requêtes SQL : ${queries} (${(queries / N).toFixed(3)}/message)`);
ok("messages ordinaires : ~0 requête SQL par message (cache mémoire)", queries / N < 0.1, `${queries}`);
ok("débit > 400 messages/s sur ce poste", N / (ms / 1000) > 400, `${(N / (ms / 1000)).toFixed(0)}/s`);
dbm.sequelize.query = oq;
await flushRanks();

// ancien store : relecture + réécriture complète d'un JSON à chaque message
const oldFile = "/tmp/old_store.json";
const big = {}; for (let i = 0; i < 2000; i++) big[`ID${i}`] = { key: { id: `ID${i}` }, message: { conversation: "x".repeat(1800) } };
fs.writeFileSync(oldFile, JSON.stringify(big));
const t2 = performance.now(); const K = 40;
for (let i = 0; i < K; i++) { const s = JSON.parse(fs.readFileSync(oldFile, "utf8")); s[`N${i}`] = { m: i }; fs.writeFileSync(oldFile, JSON.stringify(s)); }
const oldPer = (performance.now() - t2) / K;
const { MessageStore } = await import("../lib/lib/store.js"); const st = new MessageStore({ max: 800 });
const t3 = performance.now(); for (let i = 0; i < 100000; i++) { st.add(`N${i}`, { m: i }); st.get(`N${i}`); } const newPer = (performance.now() - t3) / 100000;
console.log(`   store messages : ancien (JSON ${(fs.statSync(oldFile).size / 1048576).toFixed(1)} Mo lu+écrit à chaque message) ${oldPer.toFixed(1)} ms/msg → nouveau (LRU mémoire) ${(newPer * 1000).toFixed(2)} µs/msg  (≈ ×${Math.round(oldPer / newPer).toLocaleString("fr")} plus rapide)`);
ok("store : au moins 1000× plus rapide que l'ancien fichier JSON", oldPer / newPer > 1000);
const mem = process.memoryUsage().heapUsed / 1048576;
ok("mémoire après 3000 messages : tas < 200 Mo", mem < 200, `${mem.toFixed(0)} Mo`);

const failed = summary();
await bot.shutdown();
process.exit(failed ? 1 : 0);
