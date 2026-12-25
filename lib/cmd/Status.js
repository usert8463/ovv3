import { trd } from "../lib/langue.js";
import { ovlcmd } from "../lib/ovlcmd.js";
import fs from "node:fs";
import crypto from "node:crypto";
import { WA_CONF } from "../database/index.js";
import { DEFAULT_COMMENTS } from "../events/Message_upsert_events/statuts.js";
import config from "../../config.js";
ovlcmd({
  nom_cmd: "save",
  classe: "Status",
  react: "💾",
  desc: trd("save.desc")
}, async (ms_org, ovl, _cmd_options) => {
  const {
    t
  } = _cmd_options;
  const {
    ms,
    msg_Repondu,
    repondre,
    quote,
    id_Bot
  } = _cmd_options;
  try {
    if (!msg_Repondu || !quote?.remoteJid || quote.remoteJid !== "status@broadcast") {
      return repondre(t("save.merci_de_repondre_a"));
    }
    let media,
      options = {
        quoted: ms
      };
    if (msg_Repondu.extendedTextMessage) {
      await ovl.sendMessage(id_Bot, {
        text: msg_Repondu.extendedTextMessage.text
      }, options);
    } else if (msg_Repondu.imageMessage) {
      media = await ovl.dl_save_media_ms(msg_Repondu.imageMessage);
      await ovl.sendMessage(id_Bot, {
        image: {
          url: media
        },
        caption: msg_Repondu.imageMessage.caption
      }, options);
    } else if (msg_Repondu.videoMessage) {
      media = await ovl.dl_save_media_ms(msg_Repondu.videoMessage);
      await ovl.sendMessage(id_Bot, {
        video: {
          url: media
        },
        caption: msg_Repondu.videoMessage.caption
      }, options);
    } else if (msg_Repondu.audioMessage) {
      media = await ovl.dl_save_media_ms(msg_Repondu.audioMessage);
      await ovl.sendMessage(id_Bot, {
        audio: {
          url: media
        },
        mimetype: "audio/mp4",
        ptt: false
      }, options);
    } else {
      return repondre(t("save.ce_type_de_statut"));
    }
  } catch (_error) {
    console.error("Erreur lors du téléchargement du statut :", _error);
  }
});
ovlcmd({
  nom_cmd: "sendme",
  classe: "Status",
  react: "📤",
  desc: trd("sendme.desc")
}, async (ms_org, ovl, _cmd_options) => {
  const {
    t
  } = _cmd_options;
  const {
    ms,
    msg_Repondu,
    repondre,
    quote
  } = _cmd_options;
  try {
    if (!msg_Repondu || !quote?.remoteJid || quote.remoteJid !== "status@broadcast") {
      return repondre(t("sendme.reponds_a_un_statut"));
    }
    let media;
    const options = {
      quoted: ms
    };
    if (msg_Repondu.extendedTextMessage) {
      const texte = msg_Repondu.extendedTextMessage.text;
      await ovl.sendMessage(ms_org, {
        text: texte
      }, options);
    } else if (msg_Repondu.imageMessage) {
      media = await ovl.dl_save_media_ms(msg_Repondu.imageMessage);
      await ovl.sendMessage(ms_org, {
        image: {
          url: media
        },
        caption: msg_Repondu.imageMessage.caption || ""
      }, options);
    } else if (msg_Repondu.videoMessage) {
      media = await ovl.dl_save_media_ms(msg_Repondu.videoMessage);
      await ovl.sendMessage(ms_org, {
        video: {
          url: media
        },
        caption: msg_Repondu.videoMessage.caption || ""
      }, options);
    } else if (msg_Repondu.audioMessage) {
      media = await ovl.dl_save_media_ms(msg_Repondu.audioMessage);
      await ovl.sendMessage(ms_org, {
        audio: {
          url: media
        },
        mimetype: "audio/mp4",
        ptt: false
      }, options);
    } else {
      return repondre(t("sendme.ce_type_de_statut"));
    }
  } catch (err) {
    console.error("Erreur lors du renvoi du statut :", err.message || err);
    return repondre(t("sendme.une_erreur_est_survenue"));
  }
});
ovlcmd({
  nom_cmd: "lecture_status",
  classe: "Status",
  react: "📖",
  desc: trd("lecture_status.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    ms,
    repondre,
    arg,
    prenium_id
  } = cmd_options;
  try {
    if (!prenium_id) {
      return repondre(t("commun.seuls_les_utilisateurs_preni"));
    }
    const sousCommande = arg[0]?.toLowerCase();
    const [settings] = await db(WA_CONF).findOrCreate({
      where: {
        id: '1'
      },
      defaults: {
        id: '1',
        lecture_status: 'non'
      }
    });
    if (sousCommande === 'off') {
      settings.lecture_status = 'non';
      await settings.save();
      return repondre(t("lecture_status.la_lecture_du_statut"));
    }
    if (sousCommande === 'on') {
      settings.lecture_status = 'oui';
      await settings.save();
      return repondre(t("lecture_status.la_lecture_du_statut_2"));
    }
    return repondre(t("lecture_status.utilisation_lecture_status_o"));
  } catch (error) {
    console.error("Erreur lors de la configuration de lecture_status :", error);
    repondre(t("commun.une_erreur_s_est"));
  }
});
ovlcmd({
  nom_cmd: "antivv",
  classe: "Status",
  react: "👁️",
  desc: trd("antivv.desc"),
  alias: ["antiviewonce"]
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    repondre,
    arg,
    prenium_id
  } = cmd_options;
  try {
    if (!prenium_id) {
      return repondre(t("commun.seuls_les_utilisateurs_preni"));
    }
    const sousCommande = arg[0]?.toLowerCase();
    const [settings] = await db(WA_CONF).findOrCreate({
      where: {
        id: '1'
      },
      defaults: {
        id: '1',
        antivv: 'non'
      }
    });
    if (sousCommande === 'off') {
      settings.antivv = 'non';
      await settings.save();
      return repondre(t("antivv.desactive"));
    }
    if (sousCommande === 'on') {
      settings.antivv = 'oui';
      await settings.save();
      return repondre(t("antivv.active"));
    }
    return repondre(t("antivv.utilisation"));
  } catch (error) {
    console.error("Erreur lors de la configuration de antivv :", error);
    repondre(t("commun.une_erreur_s_est"));
  }
});
ovlcmd({
  nom_cmd: "dl_status",
  classe: "Status",
  react: "📥",
  desc: trd("dl_status.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    ms,
    repondre,
    arg,
    prenium_id
  } = cmd_options;
  try {
    if (!prenium_id) {
      return repondre(t("commun.seuls_les_utilisateurs_preni"));
    }
    const sousCommande = arg[0]?.toLowerCase();
    const [settings] = await db(WA_CONF).findOrCreate({
      where: {
        id: '1'
      },
      defaults: {
        id: '1',
        dl_status: 'non'
      }
    });
    if (sousCommande === 'off') {
      settings.dl_status = 'non';
      await settings.save();
      return repondre(t("dl_status.le_telechargement_du_statut"));
    }
    if (sousCommande === 'on') {
      settings.dl_status = 'oui';
      await settings.save();
      return repondre(t("dl_status.le_telechargement_du_statut_2"));
    }
    return repondre(t("dl_status.utilisation_dl_status_on"));
  } catch (error) {
    console.error("Erreur lors de la configuration de dl_status :", error);
    repondre(t("commun.une_erreur_s_est"));
  }
});
ovlcmd({
  nom_cmd: "likestatus",
  classe: "Status",
  react: "👍",
  desc: trd("likestatus.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    db,
    cfg
  } = cmd_options;
  const {
    ms,
    repondre,
    arg,
    prenium_id
  } = cmd_options;
  try {
    if (!prenium_id) {
      return repondre(t("likestatus.seuls_les_utilisateurs_premi"));
    }
    const sousCommande = arg[0]?.toLowerCase();
    const [settings] = await db(WA_CONF).findOrCreate({
      where: {
        id: '1'
      },
      defaults: {
        id: '1',
        like_status: 'non'
      }
    });
    const afficherAide = () => {
      return repondre(t("likestatus.parametres_des_likes_auto", {
        PREFIXE: cfg.PREFIXE,
        PREFIXE2: cfg.PREFIXE,
        PREFIXE3: cfg.PREFIXE,
        v4: settings.like_status === 'non' ? t("likestatus.desactive") : `Activé (${settings.like_status})`
      }));
    };
    if (!sousCommande || sousCommande === '') {
      return afficherAide();
    }
    if (sousCommande === 'off') {
      settings.like_status = 'non';
      await settings.save();
      return repondre(t("likestatus.les_likes_automatiques_ont"));
    }
    const emojiRegex = /^(?:\p{Emoji}(?:\p{Emoji_Modifier}?|\uFE0F)?(?:\u200D\p{Emoji})*)$/u;
    if (!emojiRegex.test(sousCommande)) {
      return afficherAide();
    }
    settings.like_status = sousCommande;
    await settings.save();
    return repondre(t("likestatus.les_likes_automatiques_sont", {
      sousCommande
    }));
  } catch (error) {
    console.error("❌ Erreur dans likestatus :", error);
    return repondre(t("likestatus.une_erreur_s_est"));
  }
});

ovlcmd({
  nom_cmd: "commentstatus",
  classe: "Status",
  react: "💬",
  desc: trd("commentstatus.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    inst
  } = cmd_options;
  const {
    repondre,
    arg,
    prenium_id
  } = cmd_options;
  try {
    if (!prenium_id) {
      return repondre(t("likestatus.seuls_les_utilisateurs_premi"));
    }
    const data = await inst.kvGet("statusComments", { enabled: false, list: [...DEFAULT_COMMENTS] });
    const sousCommande = arg[0]?.toLowerCase();
    const save = async (patch) => {
      Object.assign(data, patch);
      inst.forget("statusComments");
      await inst.kvSet("statusComments", data);
    };
    if (sousCommande === "on") {
      await save({ enabled: true });
      return repondre(t("commentstatus.active"));
    }
    if (sousCommande === "off") {
      await save({ enabled: false });
      return repondre(t("commentstatus.desactive"));
    }
    if (sousCommande === "add") {
      const texte = arg.slice(1).join(" ").trim();
      if (!texte) return repondre(t("commentstatus.usage_add"));
      data.list.push(texte);
      await save({ list: data.list });
      return repondre(t("commentstatus.ajoute", { texte }));
    }
    if (sousCommande === "del") {
      const n = parseInt(arg[1], 10);
      if (!n || n < 1 || n > data.list.length) return repondre(t("commentstatus.usage_del"));
      const [removed] = data.list.splice(n - 1, 1);
      await save({ list: data.list });
      return repondre(t("commentstatus.supprime", { texte: removed }));
    }
    if (sousCommande === "reset") {
      await save({ list: [...DEFAULT_COMMENTS] });
      return repondre(t("commentstatus.reinitialise"));
    }
    return repondre(t("commentstatus.liste", {
      etat: data.enabled ? t("commun.active") : t("commun.desactive"),
      liste: data.list.map((x, i) => `${i + 1}. ${x}`).join("\n")
    }));
  } catch (error) {
    console.error("Erreur commentstatus :", error);
    repondre(t("commun.une_erreur_s_est"));
  }
});

ovlcmd({
  nom_cmd: "nolike",
  classe: "Status",
  react: "🚫",
  desc: trd("nolike.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    inst
  } = cmd_options;
  const {
    repondre,
    arg,
    prenium_id,
    auteur_Msg_Repondu,
    mention_JID
  } = cmd_options;
  try {
    if (!prenium_id) {
      return repondre(t("likestatus.seuls_les_utilisateurs_premi"));
    }
    const sousCommande = arg[0]?.toLowerCase();
    if (sousCommande === "list") {
      const all = await inst.noLikeList.all();
      if (!all.length) return repondre(t("nolike.liste_vide"));
      return repondre(t("nolike.liste", { liste: all.map((u) => `@${u.id.split("@")[0]}`).join("\n") }));
    }
    const target = mention_JID[0] || auteur_Msg_Repondu;
    if (!["add", "del"].includes(sousCommande) || !target) {
      return repondre(t("nolike.usage"));
    }
    if (sousCommande === "add") {
      if (await inst.noLikeList.has(target)) return repondre(t("nolike.deja_exclu"));
      await inst.noLikeList.add(target);
      return repondre(t("nolike.ajoute", { user: `@${target.split("@")[0]}` }));
    }
    if (!(await inst.noLikeList.has(target))) return repondre(t("nolike.pas_exclu"));
    await inst.noLikeList.remove(target);
    return repondre(t("nolike.retire", { user: `@${target.split("@")[0]}` }));
  } catch (error) {
    console.error("Erreur nolike :", error);
    repondre(t("commun.une_erreur_s_est"));
  }
});

ovlcmd({
  nom_cmd: "postgroupstatus",
  classe: "Status",
  react: "📣",
  desc: trd("postgroupstatus.desc"),
  alias: ["gstatus", "statusgroupe"]
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    ms,
    msg_Repondu,
    arg,
    verif_Groupe,
    verif_Admin,
    prenium_id
  } = cmd_options;
  try {
    if (!verif_Groupe) {
      return ovl.sendMessage(ms_org, { text: t("commun.cette_commande_ne_fonctionne") }, { quoted: ms });
    }
    if (!verif_Admin && !prenium_id) {
      return ovl.sendMessage(ms_org, { text: t("commun.seuls_les_administrateurs_pe") }, { quoted: ms });
    }
    const texte = arg.join(" ").trim();
    const media = msg_Repondu?.imageMessage || msg_Repondu?.videoMessage;
    let content;
    if (media) {
      const file = await ovl.dl_save_media_ms(media);
      content = msg_Repondu.imageMessage
        ? { image: { url: file }, caption: texte || media.caption || undefined }
        : { video: { url: file }, caption: texte || media.caption || undefined };
    } else if (texte) {
      content = { text: texte };
    } else {
      return ovl.sendMessage(ms_org, { text: t("postgroupstatus.usage") }, { quoted: ms });
    }
    await ovl.sendMessage(ms_org, content, { groupStatus: true });
    return ovl.sendMessage(ms_org, { text: t("postgroupstatus.ok") }, { quoted: ms });
  } catch (error) {
    console.error("Erreur postgroupstatus :", error);
    return ovl.sendMessage(ms_org, { text: t("commun.une_erreur_s_est") }, { quoted: ms });
  }
});

function parseWhen(raw) {
  if (!raw) return null;
  if (/^\d+$/.test(raw)) return Date.now() + parseInt(raw, 10) * 60000;
  const m = raw.match(/^(\d{1,2}):(\d{2})$/);
  if (m) {
    const d = new Date();
    d.setSeconds(0, 0);
    d.setHours(+m[1], +m[2]);
    if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
    return d.getTime();
  }
  return null;
}

ovlcmd({
  nom_cmd: "schedulestatus",
  classe: "Status",
  react: "⏰",
  desc: trd("schedulestatus.desc"),
  alias: ["programmerstatus"]
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    inst
  } = cmd_options;
  const {
    arg,
    msg_Repondu,
    repondre,
    prenium_id
  } = cmd_options;
  try {
    if (!prenium_id) {
      return repondre(t("likestatus.seuls_les_utilisateurs_premi"));
    }
    const sub = arg[0]?.toLowerCase();
    const jobs = await inst.kvGet("scheduledStatus", { list: [] });

    if (sub === "list") {
      if (!jobs.list.length) return repondre(t("schedulestatus.liste_vide"));
      const liste = jobs.list.map((j) => `#${j.id} — ${new Date(j.runAt).toLocaleString(inst.locale)} — ${j.type}`).join("\n");
      return repondre(t("schedulestatus.liste", { liste }));
    }
    if (sub === "cancel") {
      const id = arg[1];
      const idx = jobs.list.findIndex((j) => j.id === id);
      if (idx === -1) return repondre(t("schedulestatus.introuvable"));
      const [job] = jobs.list.splice(idx, 1);
      if (job.mediaPath) fs.promises.unlink(job.mediaPath).catch(() => {});
      await inst.kvSet("scheduledStatus", jobs);
      return repondre(t("schedulestatus.annule", { id }));
    }

    const when = parseWhen(sub);
    if (!when) return repondre(t("schedulestatus.usage"));
    const texte = arg.slice(1).join(" ").trim();
    const media = msg_Repondu?.imageMessage || msg_Repondu?.videoMessage;
    if (!media && !texte) return repondre(t("schedulestatus.usage"));

    const job = { id: crypto.randomUUID().slice(0, 8), runAt: when, text: texte || "" };
    if (media) {
      job.mediaPath = await ovl.dl_save_media_ms(media, "", true, "./downloads", 0); // 0 = pas de suppression automatique : le statut peut être dans longtemps
      job.type = msg_Repondu.imageMessage ? "image" : "video";
    } else {
      job.type = "text";
    }
    jobs.list.push(job);
    await inst.kvSet("scheduledStatus", jobs);
    return repondre(t("schedulestatus.ok", { quand: new Date(when).toLocaleString(inst.locale), id: job.id }));
  } catch (error) {
    console.error("Erreur schedulestatus :", error);
    repondre(t("commun.une_erreur_s_est"));
  }
});
