import util from "node:util";
import { exec } from "node:child_process";
import axios from "axios";
import { repos } from "../../database/repos.js";
import { getMention } from "../../database/mention.js";

/* ───────── anti-delete ───────── */
export async function antidelete(inst, ovl, { ms, mtype, auteur_Message, ms_org, id_Bot }) {
  if (mtype !== "protocolMessage") return;
  const proto = ms.message.protocolMessage;
  if (!proto?.key?.id || (proto.type !== 0 && proto.type !== "REVOKE")) return; // uniquement les suppressions (pas les modifications)
  const mode = (await repos.conf.read(inst.confId)).antidelete || "non";
  if (!/^(pm|gc|status|all)/.test(mode)) return;
  const deleted = inst.store.get(proto.key.id);
  if (!deleted || deleted.key.fromMe) return;

  const realJid = deleted.key.remoteJid;
  const altJid = deleted.key.remoteJidAlt || "";
  const jid = altJid || realJid;
  const isStatus = realJid === "status@broadcast";
  const isGc = realJid.endsWith("@g.us");
  const isPm = !isStatus && !isGc;
  const has = (m) => mode.includes(m);
  if (!(has("all") || (has("gc") && isGc) || (has("pm") && isPm) || (has("status") && isStatus))) return;

  const sender = isGc ? deleted.key.participant || deleted.participant : jid;
  const provenance = isGc
    ? inst.t("antidelete.groupe", { nom: (await inst.groupMeta(realJid).catch(() => ({}))).subject || "?" })
    : isStatus ? inst.t("antidelete.statut") : inst.t("antidelete.chat", { user: jid.split("@")[0] });
  const header = inst.t("antidelete.entete", {
    sender: sender.split("@")[0], deleter: auteur_Message.split("@")[0],
    heure: new Date().toISOString().substring(11, 19), provenance
  });
  const mentions = [sender, auteur_Message];
  const target = has("-org") ? ms_org : id_Bot;
  await ovl.sendMessage(target, { text: header, mentions }, { quoted: deleted });
  const content = deleted.message;
  const type = Object.keys(content || {})[0];
  if (type === "conversation" || type === "extendedTextMessage") {
    await ovl.sendMessage(target, { text: content.conversation || content.extendedTextMessage?.text || inst.t("antidelete.vide") }, { quoted: deleted });
  } else {
    await ovl.sendMessage(target, { forward: deleted }, { quoted: deleted });
  }
}

/* ───────── chatbot ───────── */
export async function chatbot(inst, ovl, { ms_org, verif_Groupe, texte, repondre, mention_JID, id_Bot, auteur_Msg_Repondu, auteur_Message, ms }) {
  if (!texte || ms.key.fromMe) return;
  if (verif_Groupe && !mention_JID.includes(id_Bot) && auteur_Msg_Repondu !== id_Bot) return;
  const conf = await repos.chatbot.read(inst.confId);
  let ids = [];
  try { ids = JSON.parse(conf.enabled_ids || "[]"); } catch {}
  const actif = ids.includes(ms_org) || (verif_Groupe ? conf.chatbot_gc === "oui" : conf.chatbot_pm === "oui");
  if (!actif) return;
  try {
    const r = await axios.get("https://uta-f1kg.onrender.com/chatbot", { params: { user_id: `${ms_org.split("@")[0]}_${auteur_Message.split("@")[0]}`, text: texte }, timeout: 20000 });
    if (r.data?.text) await repondre(r.data.text);
  } catch (err) {
    console.error("chatbot:", err.message);
  }
}

/* ───────── mention du bot ───────── */
export async function mention(inst, ovl, { ms_org, ms, verif_Groupe, id_Bot, repondre, mention_JID }) {
  if (!verif_Groupe || !mention_JID.includes(id_Bot)) return;
  const data = inst.isPrimary ? await getMention() : await inst.kvGet("mention", null);
  if (!data || data.mode !== "oui") return;
  const { url, text, type } = data;
  if (!url && !text) return repondre(inst.t("mention.vide"));
  const q = { quoted: ms };
  switch (type) {
    case "audio": return url ? ovl.sendMessage(ms_org, { audio: { url }, mimetype: "audio/mpeg" }, q) : repondre(text || inst.t("mention.aucun_audio"));
    case "image": return url ? ovl.sendMessage(ms_org, { image: { url }, caption: text || undefined }, q) : repondre(text || inst.t("mention.aucune_image"));
    case "video": return url ? ovl.sendMessage(ms_org, { video: { url }, caption: text || undefined }, q) : repondre(text || inst.t("mention.aucune_video"));
    case "texte": return repondre(text || inst.t("mention.aucun_texte"));
    default: return repondre(inst.t("mention.type_inconnu"));
  }
}

/* ───────── eval / shell (développeurs uniquement) ───────── */
export async function eval_exec(inst, ovl, ctx) {
  const { dev_id, texte, repondre, id_Bot } = ctx;
  if (!dev_id || !texte) return;
  if (texte.startsWith("$")) {
    const cmd = texte.slice(1).trim();
    if (!cmd) return repondre(inst.t("dev.commande_vide"));
    await new Promise((resolve) =>
      exec(cmd, { timeout: 60000, maxBuffer: 2 * 1024 * 1024 }, (error, stdout, stderr) => {
        const out = error ? `${inst.t("dev.erreur_exec")}\n${error.message}` : stderr ? `${inst.t("dev.erreur")}\n${stderr}` : stdout || inst.t("dev.sans_sortie");
        repondre(out, error ? id_Bot : undefined).then(resolve, resolve);
      })
    );
  } else if (texte.startsWith(">")) {
    const code = texte.slice(1).trim();
    if (!code) return repondre(inst.t("dev.code_vide"));
    const scope = { ...ctx, ovl, inst };
    const names = Object.keys(scope);
    const run = (src) => new (Object.getPrototypeOf(async function () {}).constructor)(...names, src)(...names.map((n) => scope[n]));
    try {
      let result;
      try { result = await run(`return (${code})`); } catch (e) { if (!(e instanceof SyntaxError)) throw e; result = await run(code); }
      if (result === undefined) return repondre("undefined");
      await repondre(typeof result === "object" ? util.inspect(result, { depth: 1 }) : String(result));
    } catch (error) {
      await repondre(`${inst.t("dev.erreur_js")}\n${util.inspect(error, { depth: 1 })}`, id_Bot);
    }
  }
}

/**
 * Capture TOUJOURS les vues uniques dès leur réception (le contenu peut expirer côté serveur
 * WhatsApp peu après, donc on ne peut pas compter sur un téléchargement plus tard via vv/vv2).
 * Le résultat est gardé 1h dans inst.viewOnceCache, que l'option antivv (renvoi automatique en
 * privé au propriétaire) soit activée ou non — elle ne décide que de l'envoi immédiat, pas de la capture.
 */
const VIEWONCE_TTL_MS = 60 * 60 * 1000;
export async function antivv(inst, ovl, { ms, mtype, auteur_Message, id_Bot, t }) {
  const inner = ms.message?.[mtype];
  if (!inner?.viewOnce) return; // normalisé dans buildContext : le flag survit même si le message était emballé
  const kind = mtype.replace("Message", "").toLowerCase(); // "image" | "video" | "audio"
  let media;
  try {
    media = await ovl.dl_save_media_ms(inner, "", true, "./downloads", VIEWONCE_TTL_MS);
  } catch (e) {
    console.error("capture vue unique :", e.message);
    return;
  }
  inst.viewOnceCache.set(ms.key.id, { media, kind, caption: inner.caption || "" }, VIEWONCE_TTL_MS);

  if ((await repos.conf.read(inst.confId)).antivv !== "oui") return;
  const mention = `@${auteur_Message.split("@")[0]}`;
  const caption = t("antivv.entete", { user: mention }) + (inner.caption ? `\n\n${inner.caption}` : "");
  const payload = kind === "audio" ? { audio: { url: media }, mimetype: "audio/mp4", ptt: false } : { [kind]: { url: media }, caption };
  await ovl.sendMessage(id_Bot, payload, { mentions: [auteur_Message] }).catch((e) => console.error("antivv (envoi) :", e.message));
}
