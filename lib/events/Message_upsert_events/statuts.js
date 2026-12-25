import { repos } from "../../database/repos.js";
import { trackMessage, levelupEnabled } from "../../lib/ranking.js";

const EMOJIS = ["🎐","👍","❤️","😂","😮","😢","😡","🎉","🔥","🙏","💯","✨","🎈","🤖","👀","🌟","😎","🤩","💥","🎶","😄","😆","😉","😊","😋","😜","🤗","🤔","😳","😱","😭","🙌","👏","🤝","👌","💪","🧠","💀","👻","👽"];
const rnd = () => EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
const isStatus = (ms) => ms.key.remoteJid === "status@broadcast";

export async function rankAndLevelUp(inst, ovl, { texte, auteur_Message, nom_Auteur_Message, ms_org }) {
  if (!texte || !auteur_Message) return;
  const lvl = await trackMessage(auteur_Message, nom_Auteur_Message || "ovl-user");
  if (lvl && (await inst.cached("levelup", 60000, () => levelupEnabled(inst)))) {
    await ovl.sendMessage(ms_org, { text: inst.t("rang.levelup", { user: `@${auteur_Message.split("@")[0]}`, niveau: lvl }), mentions: [auteur_Message] });
  }
}

export async function presence(inst, ovl, { ms_org }) {
  const { presence: p } = await repos.conf.read(inst.confId);
  const map = { enligne: "available", ecrit: "composing", enregistre: "recording" };
  if (map[p]) await ovl.sendPresenceUpdate(map[p], ms_org);
}

export async function lecture_status(inst, ovl, { ms }) {
  if (!isStatus(ms)) return;
  if ((await repos.conf.read(inst.confId)).lecture_status === "oui") await ovl.readMessages([ms.key]);
}

export async function like_status(inst, ovl, { ms, id_Bot, auteur_Message }) {
  if (!isStatus(ms)) return;
  const emoji = (await repos.conf.read(inst.confId)).like_status;
  if (!emoji || emoji === "non") return;
  if (await inst.noLikeList.has(auteur_Message)) return; // personne exclue du like automatique
  await ovl.sendMessage("status@broadcast", { react: { key: ms.key, text: emoji } }, { statusJidList: [auteur_Message, id_Bot].filter(Boolean), broadcast: true });
}

/**
 * Commente les statuts avec un vrai message (comme la réponse native "répondre au statut"),
 * pas juste une réaction. Choisit une phrase au hasard dans une liste modifiable par l'utilisateur
 * (kvGet/kvSet "statusComments" : {enabled, list}). Envoyée en réponse directe au statut (comme
 * le ferait un humain qui répond à un statut WhatsApp), visible seulement par l'auteur du statut.
 */
export async function comment_status(inst, ovl, { ms, auteur_Message }) {
  if (!isStatus(ms)) return;
  const { enabled, list } = await inst.cached("statusComments", 60000, () => inst.kvGet("statusComments", { enabled: false, list: DEFAULT_COMMENTS }));
  if (!enabled || !list?.length) return;
  if (await inst.noLikeList.has(auteur_Message)) return; // même liste d'exclusion que le like
  const texte = list[Math.floor(Math.random() * list.length)];
  await ovl.sendMessage(auteur_Message, { text: texte }, { quoted: ms, statusJidList: [auteur_Message] }).catch(() => {});
}
export const DEFAULT_COMMENTS = ["Cool 😎", "Super ! 🔥", "J'aime bien ✨", "Trop stylé 👌", "C'est quoi ça ? 😂", "Pas mal du tout !"];

export async function dl_status(inst, ovl, { ms, id_Bot }) {
  if (!isStatus(ms)) return;
  if ((await repos.conf.read(inst.confId)).dl_status !== "oui") return;
  const m = ms.message;
  if (m.extendedTextMessage) await ovl.sendMessage(id_Bot, { text: m.extendedTextMessage.text }, { quoted: ms });
  else if (m.imageMessage) await ovl.sendMessage(id_Bot, { image: { url: await ovl.dl_save_media_ms(m.imageMessage) }, caption: m.imageMessage.caption }, { quoted: ms });
  else if (m.videoMessage) await ovl.sendMessage(id_Bot, { video: { url: await ovl.dl_save_media_ms(m.videoMessage) }, caption: m.videoMessage.caption }, { quoted: ms });
}

export async function autoread_msg(inst, ovl, { ms }) {
  if ((await repos.conf2.read(inst.confId)).autoread_msg === "oui") await ovl.readMessages([ms.key]);
}
export async function autoreact_msg(inst, ovl, { ms, ms_org }) {
  if ((await repos.conf2.read(inst.confId)).autoreact_msg !== "oui") return;
  await ovl.sendMessage(ms.key.remoteJid, { react: { text: rnd(), key: ms.key } });
}
