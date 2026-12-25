import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { downloadContentFromMessage } from "@whiskeysockets/baileys";
import FileType from "file-type";
import { decodeJid } from "../utils/jid.js";

/** Compatibilité plugins : getJid(lid, ms_org, ovl) */
export const getJid = (lid, ms_org, ovl) => ovl.inst.jid(lid, ms_org);

/** Télécharge un média WhatsApp dans ./downloads (supprimé automatiquement après `ttlMs`, 5 min par défaut). */
export async function dl_save_media_ms(ovl, message, filename = "", attachExt = true, dir = "./downloads", ttlMs = 5 * 60 * 1000) {
  const quoted = message.msg || message;
  const mime = quoted.mimetype || "";
  const type = quoted.mtype ? quoted.mtype.replace(/Message/gi, "") : mime.split("/")[0];
  if (!mime) throw new Error("MIME type manquant");

  const stream = await downloadContentFromMessage(quoted, type);
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const buffer = Buffer.concat(chunks);

  const ft = await FileType.fromBuffer(buffer);
  if (!ft) throw new Error("Type de fichier inconnu");
  await fs.promises.mkdir(dir, { recursive: true });
  const base = filename ? path.basename(filename) : `media_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
  const filePath = path.join(dir, attachExt ? `${base}.${ft.ext}` : base);
  await fs.promises.writeFile(filePath, buffer);
  if (ttlMs > 0) setTimeout(() => fs.unlink(filePath, () => {}), ttlMs).unref();
  return filePath;
}

/** Attend le prochain message correspondant (auteur et/ou salon). Timeout par défaut : 30 s. */
export function recup_msg({ ovl, auteur, ms_org, temps = 30000 } = {}) {
  return new Promise(async (resolve, reject) => {
    if (auteur !== undefined && typeof auteur !== "string") return reject(new Error("L'auteur doit être une chaîne si défini."));
    if (ms_org !== undefined && typeof ms_org !== "string") return reject(new Error("Le ms_org doit être une chaîne si défini."));
    if (typeof temps !== "number") return reject(new Error("Le temps doit être un nombre."));
    const inst = ovl.inst;
    const auteur_jid = auteur && ms_org ? await inst.jid(auteur, ms_org) : auteur;
    let timer;
    const listener = async ({ type, messages }) => {
      if (type !== "notify") return;
      for (const msg of messages) {
        const k = msg.key;
        const raw = k.remoteJidAlt || k.remoteJid;
        const idSalon = raw === inst.lidBot ? inst.idBot : raw;
        const who = k.participantAlt || k.participant || k.senderPn;
        const expJid = k.fromMe ? inst.idBot : who ? await inst.jid(who, idSalon) : idSalon;
        const match = (!auteur_jid || expJid === auteur_jid) && (!ms_org || idSalon === ms_org);
        if (match) {
          ovl.ev.off("messages.upsert", listener);
          clearTimeout(timer);
          msg.key.participant = expJid;
          msg.key.remoteJid = idSalon;
          return resolve(msg);
        }
      }
    };
    ovl.ev.on("messages.upsert", listener);
    if (temps > 0) {
      timer = setTimeout(() => {
        ovl.ev.off("messages.upsert", listener);
        reject(new Error("Timeout"));
      }, temps);
    }
  });
}
