import { jidDecode } from "@whiskeysockets/baileys";

/** "123:4@s.whatsapp.net" -> "123@s.whatsapp.net" */
export const decodeJid = (jid) => {
  if (!jid || typeof jid !== "string") return jid;
  if (/:\d+@/.test(jid)) {
    const d = jidDecode(jid) || {};
    return (d.user && d.server && `${d.user}@${d.server}`) || jid;
  }
  return jid;
};

export const isPnJid = (jid) => typeof jid === "string" && jid.endsWith("@s.whatsapp.net");
export const isLid = (jid) => typeof jid === "string" && jid.endsWith("@lid");
export const numberOf = (jid) => (jid ? String(jid).split("@")[0].split(":")[0] : "");
export const toJid = (num) => `${String(num).replace(/\D/g, "")}@s.whatsapp.net`;

/** Participant Baileys 7 -> JID téléphone (fonctionne en groupes LID ET en groupes classiques). */
export const participantJid = (p) => p?.phoneNumber || (isPnJid(p?.id) ? p.id : p?.jid || null);

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
