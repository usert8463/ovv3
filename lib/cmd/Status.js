import { trd } from "../lib/langue.js";
import { ovlcmd } from "../lib/ovlcmd.js";
import { WA_CONF } from "../database/index.js";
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
