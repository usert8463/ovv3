import { repos } from "../database/repos.js";
import { decodeJid, participantJid } from "../utils/jid.js";

const FALLBACK_IMG = "https://files.catbox.moe/82g8ey.jpg";

async function pp(ovl, jid) {
  try { return await ovl.profilePictureUrl(jid, "image"); } catch { return FALLBACK_IMG; }
}

async function envoyerWelcomeGoodbye(inst, ovl, jid, participant, type, ev, meta) {
  const name = meta.subject || "Groupe";
  const desc = meta.desc || inst.t("evenements.aucune_description");
  const userMention = `@${participant.split("@")[0]}`;
  const raw = (type === "welcome" ? ev.welcome_msg : ev.goodbye_msg) ||
    (type === "welcome" ? inst.t("evenements.welcome_defaut", { desc }) : inst.t("evenements.goodbye_defaut"));

  const audio = raw.match(/#audio=(\S+)/i);
  const urlM = raw.match(/#url=(\S+)/i);
  const msg = raw.replace(/#audio=\S+/i, "").replace(/#url=\S+/i, "").replace(/#g?pp/gi, "")
    .replace(/@user/gi, userMention).replace(/#groupe/gi, name).replace(/#membre/gi, meta.participants.length).replace(/#desc/gi, desc).trim();

  let mediaType = null, mediaUrl = null;
  if (urlM) {
    mediaUrl = urlM[1];
    const ext = mediaUrl.split(/[?#]/)[0].split(".").pop().toLowerCase();
    mediaType = ["mp4", "mov", "webm"].includes(ext) ? "video" : ["jpg", "jpeg", "png", "webp"].includes(ext) ? "image" : "document";
  } else if (/#gpp/i.test(raw)) { mediaUrl = await pp(ovl, jid); mediaType = "image"; }
  else if (/#pp/i.test(raw)) { mediaUrl = await pp(ovl, participant); mediaType = "image"; }

  const mentions = [participant];
  if (mediaUrl) {
    const m = { [mediaType]: { url: mediaUrl }, caption: msg || undefined, mentions, contextInfo: { mentionedJid: mentions } };
    if (mediaType === "video") m.video.gifPlayback = true;
    await ovl.sendMessage(jid, m);
  } else if (msg) {
    await ovl.sendMessage(jid, { text: msg, mentions, contextInfo: { mentionedJid: mentions } });
  }
  if (audio) await ovl.sendMessage(jid, { audio: { url: audio[1] }, mimetype: "audio/mpeg" });
}

export default async function group_participants_update(data, ovl) {
  const inst = ovl.inst;
  try {
    inst.groupCache.delete(data.id); // la composition du groupe a changé : on invalide le cache
    const sid = inst.sid(data.id);
    const [settings, ev] = await Promise.all([repos.groupSettings.get(sid), repos.events2.get(sid)]);
    if (!settings) return;
    const { welcome, goodbye, antipromote, antidemote } = settings;
    const needMeta = (data.action === "add" && welcome === "oui") || (data.action === "remove" && goodbye === "oui") ||
      ((data.action === "promote" || data.action === "demote") && (antipromote === "oui" || antidemote === "oui" || ev?.promoteAlert === "oui" || ev?.demoteAlert === "oui"));
    if (!needMeta) return;
    const meta = await inst.groupMeta(data.id, true);
    const actor = data.author;
    const actorMention = actor ? `@${actor.split("@")[0]}` : inst.t("evenements.quelquun");

    for (const part of data.participants) {
      const participant = participantJid(typeof part === "string" ? { id: part } : part) || (typeof part === "string" ? part : part.id);
      if (!participant) continue;
      const userMention = `@${participant.split("@")[0]}`;
      const mentions = actor ? [participant, actor] : [participant];
      const contextInfo = { mentionedJid: mentions };

      if (data.action === "add" && welcome === "oui" && ev) await envoyerWelcomeGoodbye(inst, ovl, data.id, participant, "welcome", ev, meta);
      if (data.action === "remove" && goodbye === "oui" && ev) await envoyerWelcomeGoodbye(inst, ovl, data.id, participant, "goodbye", ev, meta);

      if (data.action === "promote" || data.action === "demote") {
        const authorJid = await inst.jid(actor, data.id);
        const exempt = new Set([await inst.jid(meta.owner, data.id), inst.idBot, decodeJid(`${inst.cfg.NUMERO_OWNER}@s.whatsapp.net`), participant, ...(await inst.sudoList.all()).map((s) => `${s.id.replace(/@.*/, "")}@s.whatsapp.net`)]);
        const exempted = authorJid && exempt.has(authorJid);
        const isPromote = data.action === "promote";
        const guard = isPromote ? antipromote : antidemote;
        const alert = isPromote ? ev?.promoteAlert : ev?.demoteAlert;
        if (guard === "oui" && exempted) continue;
        if (guard === "oui") {
          await ovl.groupParticipantsUpdate(data.id, [participant], isPromote ? "demote" : "promote");
          await ovl.sendMessage(data.id, { text: inst.t(isPromote ? "evenements.promotion_refusee" : "evenements.retrogradation_refusee", { actor: actorMention, user: userMention }), mentions, contextInfo });
        } else if (alert === "oui") {
          await ovl.sendMessage(data.id, { image: { url: await pp(ovl, participant) }, caption: inst.t(isPromote ? "evenements.promu" : "evenements.retrograde", { actor: actorMention, user: userMention }), mentions, contextInfo });
        }
      }
    }
  } catch (err) {
    console.error("❌ group_participants_update :", err.message);
  }
}
