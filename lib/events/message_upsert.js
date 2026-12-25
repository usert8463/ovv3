import { getContentType, normalizeMessageContent } from "@whiskeysockets/baileys";
import { findCmd, func } from "../lib/ovlcmd.js";
import { decodeJid, isLid } from "../utils/jid.js";
import { matchPrefix } from "../utils/prefix.js";
import { getJid } from "./fonctions.js";
import {
  rankAndLevelUp, lecture_status, like_status, comment_status, presence, dl_status, antidelete, antitag, antilink, antibot,
  autoread_msg, mention, eval_exec, antimention, chatbot, antispam, autoreact_msg, antivv, antigroupstatus
} from "./Message_upsert_events/index.js";
import config from "../../config.js";

const TEXT_OF = {
  conversation: (m) => m.conversation,
  imageMessage: (m) => m.imageMessage?.caption,
  videoMessage: (m) => m.videoMessage?.caption,
  documentMessage: (m) => m.documentMessage?.caption,
  extendedTextMessage: (m) => m.extendedTextMessage?.text,
  buttonsResponseMessage: (m) => m.buttonsResponseMessage?.selectedButtonId,
  listResponseMessage: (m) => m.listResponseMessage?.singleSelectReply?.selectedRowId,
  templateButtonReplyMessage: (m) => m.templateButtonReplyMessage?.selectedId
};

/** Construit le contexte d'un message (mêmes clés que l'ancienne version, + t, cfg, inst, scope). */
export async function buildContext(inst, ovl, ms) {
  const message = normalizeMessageContent(ms.message) || ms.message; // messages éphémères / vue unique
  const msx = message === ms.message ? ms : { ...ms, message };
  const mtype = getContentType(message);
  const texte = (TEXT_OF[mtype]?.(message) ?? (mtype === "messageContextInfo" ? ms.text : "")) || "";

  const k = ms.key;
  const raw = k.remoteJidAlt || k.remoteJid;
  let ms_org = raw === inst.lidBot ? inst.idBot : raw;
  if (isLid(ms_org)) ms_org = (await inst.jid(ms_org)) || ms_org;

  const verif_Groupe = ms_org.endsWith("@g.us");
  const id_Bot = inst.idBot;
  const id_Bot_N = id_Bot.split("@")[0];

  let infos_Groupe = {}, mbre_membre = [], adminJids = null, verif_Ovl_Admin = false;
  if (verif_Groupe) {
    // meta.participants et meta.adminJids sont déjà enrichis (jid, admins) une seule fois lors du
    // chargement du groupe, pas recalculés à chaque message : essentiel pour rester rapide dans les
    // groupes de plusieurs centaines de membres très actifs.
    const meta = await inst.groupMeta(ms_org);
    mbre_membre = meta.participants;
    infos_Groupe = meta;
    adminJids = meta.adminJids;
    verif_Ovl_Admin = adminJids.has(id_Bot);
  }

  const auteur_Message = verif_Groupe
    ? await inst.jid(k.participantAlt || k.participant, ms_org)
    : k.fromMe ? id_Bot : (await inst.jid(k.remoteJidAlt || k.participantAlt || k.participant || k.senderPn || k.remoteJid)) ;

  const quote = message?.[mtype]?.contextInfo;
  // Baileys déballe désormais correctement les messages en vue unique (viewOnceMessage/V2/V2Extension) :
  // on applique la même normalisation qu'au message courant, pour que msg_Repondu.imageMessage etc.
  // soit toujours directement accessible, vue unique ou non (vv, vv2, antivv, tovv...).
  const msg_Repondu = quote?.quotedMessage && (normalizeMessageContent(quote.quotedMessage) || quote.quotedMessage);
  const quotedAuthor = quote?.participant;
  const auteur_Msg_Repondu = !quotedAuthor ? null : decodeJid(quotedAuthor) === inst.lidBot ? id_Bot : await inst.jid(quotedAuthor, ms_org);
  const mention_JID = await Promise.all((quote?.mentionedJid || []).map((j) => (decodeJid(j) === inst.lidBot ? id_Bot : inst.jid(j, ms_org))));

  const cfg = inst.cfg;
  const trimmed = texte.trimStart();
  const matched = matchPrefix(trimmed, cfg.PREFIXES); // multi-préfixe : "." "/" "+" ... ou aucun préfixe requis
  const isCmd = matched !== undefined;
  const prefixe = matched ?? "";
  const parts = isCmd ? trimmed.slice(prefixe.length).trimStart().split(/ +/) : [];
  const cmdName = isCmd ? (parts[0] || "").toLowerCase() : "";
  const arg = parts.slice(1);

  const num = (auteur_Message || "").split("@")[0];
  const sudos = await inst.sudoList.all();
  const premium = new Set([id_Bot_N, cfg.NUMERO_OWNER, ...config.DEV_NUMBERS, ...sudos.map((s) => s.id.replace(/@.*/, ""))]);
  const prenium_id = !!num && premium.has(num);
  const dev_id = !!num && (config.DEV_NUMBERS.includes(num) || (inst.isPrimary && num === config.NUMERO_OWNER));
  const owner_id = dev_id || (!!num && (num === cfg.NUMERO_OWNER || num === id_Bot_N));
  const verif_Admin = verif_Groupe && ((adminJids?.has(auteur_Message)) || prenium_id);

  const repondre = (msg, jid) => ovl.sendMessage(jid || ms_org, { text: msg }, { quoted: msx });

  return {
    ms: msx, rawMs: ms, ms_org, mtype, texte, isCmd, cmdName, arg, prefixe, cfg, inst,
    t: inst.t, scope: inst.sid, db: inst.db, fns: inst.fns, owner_id,
    verif_Groupe, mbre_membre, membre_Groupe: auteur_Message, verif_Admin, infos_Groupe,
    nom_Groupe: infos_Groupe.subject || "", auteur_Message, nom_Auteur_Message: ms.pushName,
    id_Bot, id_Bot_N, prenium_id, dev_id, dev_num: config.DEV_NUMBERS.map((n) => `${n}@s.whatsapp.net`),
    verif_Ovl_Admin, repondre, groupe_Admin: () => (adminJids ? [...adminJids] : []),
    msg_Repondu, auteur_Msg_Repondu, mention_JID, quote, getJid
  };
}

/** Contrôle d'accès commun aux commandes (mode public/privé, bannis, onlyadmins) — 100 % en mémoire. */
async function accessAllowed(inst, cd, ctx) {
  const { ms_org, prenium_id, verif_Groupe, verif_Admin, auteur_Message, cfg } = ctx;
  if (ms_org.endsWith("@newsletter")) return true;
  const type = (await inst.cmdTypes.get(cd.nom_cmd))?.type ?? cd.alias.map((a) => inst.cmdTypes.map.get(a)?.type).find(Boolean);
  if (cfg.MODE !== "public" && !prenium_id && type !== "public") return false;
  if (cfg.MODE === "public" && !prenium_id && type === "private") return false;
  if (!prenium_id && (await inst.bans.get(auteur_Message))?.type === "user") return false;
  if (!prenium_id && verif_Groupe && (await inst.bans.get(ms_org))?.type === "group") return false;
  if (!verif_Admin && verif_Groupe && (await inst.onlyAdmins.has(ms_org))) return false;
  return true;
}

async function runCommand(inst, ovl, ctx, cd, isSticker = false) {
  if (!(await accessAllowed(inst, cd, ctx))) return;
  // drapeaux de sécurité : hostOnly = propriétaire de l'instance PRINCIPALE (affecte tout le serveur) ; ownerOnly = propriétaire (pas les sudo)
  if (cd.hostOnly && !(inst.isPrimary && ctx.owner_id)) return ctx.repondre(inst.t("commun.reserve_hote"));
  if (cd.ownerOnly && !ctx.owner_id) return ctx.repondre(inst.t("commun.reserve_proprietaire"));
  // anti-flood par utilisateur (les premium en sont exemptés)
  if (!ctx.prenium_id) {
    const n = (inst.rate.get(ctx.auteur_Message) || 0) + 1;
    inst.rate.set(ctx.auteur_Message, n, 10000);
    if (n > 8) return;
  }
  if (!isSticker) ovl.sendMessage(ctx.ms_org, { react: { text: cd.react || "🪄", key: ctx.ms.key } }).catch(() => {});
  await inst.manager.scheduler.run(async () => {
    try {
      await cd.fonction(ctx.ms_org, ovl, ctx);
    } catch (err) {
      console.error(`❌ Commande ${cd.nom_cmd} (${inst.name}) :`, err);
      await ctx.repondre(inst.t("commun.erreur_interne")).catch(() => {});
    }
  });
}

async function handleOne(inst, ovl, ms) {
  console.log(ms.message?.audioStickerMessage)
  inst.store.add(ms.key.id, ms);
  const ctx = await buildContext(inst, ovl, ms);
  const { ms: msx } = ctx;

  if (config.LOG_MESSAGES) {
    const provenance = ctx.verif_Groupe
      ? `Groupe: ${ctx.nom_Groupe || "?"}`
      : ctx.ms_org === "status@broadcast" ? "Statut" : "Message privé";
    console.log(
      `\n━━━━━━━[ OVL-LOG-MSG ]━━━━━━\n` +
      `👤 Auteur  : ${ctx.nom_Auteur_Message} (${ctx.auteur_Message})\n` +
      `🏷️ Source  : ${provenance}\n` +
      `📩 Type    : ${ctx.mtype}\n` +
      (ctx.texte && ctx.texte.trim() !== "" ? `📝 Texte   : ${ctx.texte}\n` : "") +
      `━━━━━━━━━━━━━━━━━━━━━━━\n`
    );
  }

  if (ctx.isCmd && ctx.cmdName) {
    const cd = findCmd(ctx.cmdName);
    if (cd) await runCommand(inst, ovl, ctx, cd);
  }

  if (ms.message?.stickerMessage || msx.message?.stickerMessage) {
    const hash = (msx.message.stickerMessage.fileSha256 || ms.message.stickerMessage?.fileSha256)?.toString("base64");
    if (hash) {
      const entry = (await inst.stickList.all()).find((e) => e.stick_hash === hash);
      const cd = entry && findCmd(entry.no_cmd);
      if (cd) await runCommand(inst, ovl, ctx, cd, true);
    }
  }

  // traitements passifs, exécutés en parallèle et isolés : une erreur n'arrête jamais les autres
  const passives = [
    rankAndLevelUp, presence, lecture_status, like_status, comment_status, dl_status, eval_exec, chatbot, antidelete,
    antimention, antitag, mention, antilink, antibot, antispam, autoread_msg, autoreact_msg, antivv, antigroupstatus
  ].map((h) => h(inst, ovl, ctx).catch((e) => console.error(`❌ ${h.name} (${inst.name}) :`, e.message)));
  for (const f of func) passives.push((async () => f.fonction(ctx.ms_org, ovl, ctx))().catch((e) => console.error(`❌ fonction '${f.nom_cmd}' :`, e.message)));
  await Promise.all(passives);
}

export default async function message_upsert(m, ovl) {
  if (m.type !== "notify") return;
  const inst = ovl.inst;
  // l'ancienne version ne traitait que messages[0] : les messages groupés étaient perdus
  for (const ms of m.messages || []) {
    if (!ms?.message || !ms.key?.id) continue;
    inst.track(handleOne(inst, ovl, ms).catch((e) => console.error(`❌ message.upsert (${inst.name}) :`, e.message)));
  }
}
