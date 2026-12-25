import { EventEmitter } from "node:events";
import crypto from "node:crypto";

let passN = 0, failN = 0;
export const ok = (name, cond, info = "") => { cond ? passN++ : failN++; console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  → " + info}`); };
export const summary = () => { console.log(`\n${passN} réussis, ${failN} échoués`); return failN; };
export const section = (t) => console.log(`\n── ${t}`);

export const BOT_NUM = "22600000000";
export const OWNER = "22670000001";
export const jidOf = (n) => `${n}@s.whatsapp.net`;

/** Faux socket Baileys : enregistre tout ce qui est envoyé. */
export function fakeSock({ number = BOT_NUM, lid = "999999@lid", groups = {}, lidMap = {} } = {}) {
  const sent = [], calls = [];
  const sock = {
    user: { id: `${number}:7@s.whatsapp.net`, lid: `${lid.split("@")[0]}:7@lid` },
    ev: new EventEmitter(),
    sent, calls, groups, // `groups` exposé tel quel : un test peut y ajouter un groupe après coup
    signalRepository: { lidMapping: { getPNForLID: async (l) => lidMap[l] || null } },
    sendMessage: async (jid, content, opts) => { sent.push({ jid, content, opts }); return { key: { id: crypto.randomUUID() } }; },
    groupMetadata: async (jid) => { calls.push(["groupMetadata", jid]); if (!groups[jid]) throw new Error("not found"); return structuredClone(groups[jid]); },
    groupParticipantsUpdate: async (...a) => { calls.push(["groupParticipantsUpdate", ...a]); return []; },
    sendPresenceUpdate: async () => {}, readMessages: async (k) => { calls.push(["readMessages", k]); },
    profilePictureUrl: async () => "https://example.com/pp.jpg", rejectCall: async (...a) => { calls.push(["rejectCall", ...a]); },
    newsletterMetadata: async (type, code) => { calls.push(["newsletterMetadata", type, code]); return code === "BADCODE" ? null : { id: `${code}@newsletter`, name: `Chaine ${code}` }; },
    newsletterFollow: async (jid) => { calls.push(["newsletterFollow", jid]); },
    newsletterUnfollow: async (jid) => { calls.push(["newsletterUnfollow", jid]); },
    end() {}
  };
  return sock;
}

export const group = (jid, members) => ({
  id: jid, subject: "Groupe test", owner: members[0].phoneNumber, desc: "desc",
  participants: members.map((m) => ({ id: m.lid || m.phoneNumber, lid: m.lid, phoneNumber: m.phoneNumber, admin: m.admin || null }))
});

let n = 0;
export const msg = ({ chat, from, text, fromMe = false, pushName = "Tester", extra = {}, id }) => ({
  key: { remoteJid: chat, fromMe, id: id || `T${++n}${crypto.randomBytes(3).toString("hex")}`, participant: chat.endsWith("@g.us") ? from : undefined },
  message: { conversation: text, ...extra }, pushName, messageTimestamp: Math.floor(Date.now() / 1000)
});
export const texts = (sock) => sock.sent.filter((s) => s.content.text !== undefined).map((s) => s.content.text);
export const reset = (...socks) => socks.forEach((s) => { s.sent.length = 0; s.calls.length = 0; });
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
