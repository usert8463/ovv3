import { trd } from "../lib/langue.js";
import { exec } from "child_process";
import { ovlcmd } from "../lib/ovlcmd.js";
import { Bans, OnlyAdmins } from "../database/index.js";
import { Sudo } from "../database/index.js";
import config from "../../config.js";
import axios from "axios";
import _wa_sticker_formatter from "wa-sticker-formatter";
import * as cheerio from "cheerio";
import { WA_CONF, WA_CONF2 } from "../database/index.js";
import { ChatbotConf } from "../database/index.js";
import path from "path";
import fs from "fs";
import { saveSecondSession, getSecondAllSessions, deleteSecondSession } from "../database/index.js";
import { setMention, delMention, getMention } from "../database/index.js";
import { set_stick_cmd, del_stick_cmd, get_stick_cmd } from "../database/index.js";
import { set_cmd, del_cmd, list_cmd } from "../database/index.js";
import { Plugin } from "../database/index.js";
import { extractNpmModules, installModules, loadPlugin, unloadPlugin, downloadPlugin } from "../lib/plugin.js";
const {
  Sticker,
  StickerTypes
} = _wa_sticker_formatter;
ovlcmd({
  nom_cmd: "delete",
  classe: "Owner",
  react: "🗑️",
  desc: trd("delete.desc"),
  alias: ["del", "dlt"]
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    msg_Repondu,
    ms,
    auteur_Msg_Repondu,
    mtype,
    verif_Admin,
    verif_Ovl_Admin,
    verif_Groupe,
    dev_num,
    dev_id,
    repondre,
    id_Bot,
    prenium_id
  } = cmd_options;
  if (!msg_Repondu) return repondre(t("delete.veuillez_repondre_a_un"));
  if (dev_num.includes(auteur_Msg_Repondu) && !dev_id) return repondre(t("delete.vous_ne_pouvez_pas"));
  if (verif_Groupe) {
    if (!verif_Admin) return repondre(t("delete.vous_devez_etre_administrate"));
    if (!verif_Ovl_Admin) return repondre(t("commun.je_dois_etre_administrateur"));
  } else {
    if (!prenium_id) return repondre(t("delete.seuls_les_utilisateurs_premi"));
  }
  try {
    const key = {
      remoteJid: ms_org,
      fromMe: auteur_Msg_Repondu == id_Bot,
      id: ms.message?.[mtype]?.contextInfo?.stanzaId,
      ...(verif_Groupe && {
        participant: auteur_Msg_Repondu
      })
    };
    if (!key.id) return repondre(t("delete.impossible_de_trouver_l"));
    await ovl.sendMessage(ms_org, {
      delete: key
    });
  } catch (error) {
    repondre(t("delete.erreur", {
      message: error.message
    }));
  }
});
ovlcmd({
  nom_cmd: "clear",
  classe: "Owner",
  react: "🧹",
  desc: trd("clear.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    repondre,
    ms,
    prenium_id
  } = cmd_options;
  try {
    if (!prenium_id) {
      return repondre(t("clear.vous_n_avez_pas"));
    }
    await ovl.chatModify({
      delete: true,
      lastMessages: [{
        key: ms.key,
        messageTimestamp: ms.messageTimestamp
      }]
    }, ms_org);
    await repondre(t("clear.tous_les_messages_ont"));
  } catch (e) {
    console.error("Erreur lors de la suppression :", e);
    repondre(t("clear.erreur_lors_de_la"));
  }
});
ovlcmd({
  nom_cmd: "block",
  classe: "Owner",
  react: "⛔",
  desc: trd("block.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    repondre,
    verif_Groupe,
    prenium_id
  } = cmd_options;
  if (verif_Groupe) {
    return repondre(t("commun.veuillez_vous_diriger_dans"));
  }
  if (!prenium_id) {
    return repondre(t("commun.vous_n_avez_pas"));
  }
  try {
    await ovl.updateBlockStatus(ms_org, "block");
    repondre(t("block.utilisateur_bloque_avec_succ"));
  } catch (error) {
    console.error("Erreur block:", error);
    repondre(t("block.impossible_de_bloquer_l"));
  }
});
ovlcmd({
  nom_cmd: "deblock",
  classe: "Owner",
  react: "✅",
  desc: trd("deblock.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    verif_Groupe,
    repondre,
    prenium_id
  } = cmd_options;
  if (verif_Groupe) {
    return repondre(t("commun.veuillez_vous_diriger_dans"));
  }
  if (!prenium_id) {
    return repondre(t("commun.vous_n_avez_pas"));
  }
  try {
    await ovl.updateBlockStatus(ms_org, "unblock");
    repondre(t("deblock.utilisateur_debloque_avec_su"));
  } catch (error) {
    console.error("Erreur deblock:", error);
    repondre(t("deblock.impossible_de_debloquer_l"));
  }
});
ovlcmd({
  nom_cmd: "ban",
  classe: "Owner",
  react: "🚫",
  desc: trd("ban.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    repondre,
    ms,
    arg,
    getJid,
    auteur_Msg_Repondu,
    prenium_id,
    dev_num
  } = cmd_options;
  try {
    if (!prenium_id) {
      return ovl.sendMessage(jid, {
        text: t("commun.vous_n_avez_pas")
      }, {
        quoted: ms
      });
    }
    const cbl = auteur_Msg_Repondu || arg[0]?.includes("@") && `${arg[0].replace("@", "")}@lid`;
    const cible = await getJid(cbl, jid, ovl);
    if (!cible) return repondre(t("ban.mentionnez_un_utilisateur_va"));
    if (dev_num.includes(cible)) {
      return ovl.sendMessage(jid, {
        text: t("ban.vous_ne_pouvez_pas")
      }, {
        quoted: ms
      });
    }
    const [ban] = await db(Bans).findOrCreate({
      where: {
        id: cible
      },
      defaults: {
        id: cible,
        type: "user"
      }
    });
    if (!ban._options.isNewRecord) return repondre(t("ban.cet_utilisateur_est_deja"));
    return ovl.sendMessage(jid, {
      text: t("ban.utilisateur_banni_avec_succe", {
        v1: cible.split('@')[0]
      }),
      mentions: [cible]
    }, {
      quoted: ms
    });
  } catch (error) {
    console.error("Erreur lors de l'exécution de la commande ban :", error);
    return repondre(t("commun.une_erreur_s_est_3"));
  }
});
ovlcmd({
  nom_cmd: "levelup",
  classe: "Owner",
  react: "⚙️",
  desc: trd("levelup.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    repondre,
    ms,
    arg
  } = cmd_options;
  try {
    if (!arg[0]) return repondre(t("levelup.veuillez_preciser_on_ou"));
    const choix = arg[0].toLowerCase();
    if (choix !== 'on' && choix !== 'off') {
      return repondre(t("levelup.argument_invalide_utilisez_o"));
    }
    const niveau = choix === 'on' ? 'oui' : 'non';
    await ovl.inst.fns.setLevelup(niveau);
    return ovl.sendMessage(jid, {
      text: t("levelup.le_message_de_level", {
        v1: niveau === 'oui' ? t("commun.active") : t("commun.desactive")
      })
    }, {
      quoted: ms
    });
  } catch (error) {
    console.error("Erreur commande levelup :", error);
    return repondre(t("commun.une_erreur_est_survenue_4"));
  }
});
ovlcmd({
  nom_cmd: "anticall",
  classe: "Owner",
  react: "📵",
  desc: trd("anticall.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    repondre,
    ms,
    arg,
    prenium_id
  } = cmd_options;
  if (!prenium_id) {
    return ovl.sendMessage(jid, {
      text: t("commun.vous_n_avez_pas")
    }, {
      quoted: ms
    });
  }
  const config = await db(WA_CONF2).findOne({
    where: {
      id: "1"
    }
  });
  if (!arg[0]) {
    const status = config && config.anticall === "oui" ? "activé" : "désactivé";
    return ovl.sendMessage(jid, {
      text: t("anticall.etat_actuel_de_anticall", {
        status
      })
    }, {
      quoted: ms
    });
  }
  const val = arg[0].toLowerCase();
  if (val !== "on" && val !== "off") {
    return repondre(t("anticall.merci_d_utiliser_anticall"));
  }
  if (!config) {
    await db(WA_CONF2).create({
      id: "1",
      anticall: val === "on" ? "oui" : "non"
    });
    return ovl.sendMessage(jid, {
      text: t("anticall.anticall_est_maintenant", {
        v1: val === "on" ? t("commun.active") : t("commun.desactive")
      })
    }, {
      quoted: ms
    });
  }
  if (val === "on" && config.anticall === "oui" || val === "off" && config.anticall === "non") {
    return ovl.sendMessage(jid, {
      text: t("anticall.anticall_est_deja", {
        v1: val === "on" ? t("commun.active") : t("commun.desactive")
      })
    }, {
      quoted: ms
    });
  }
  config.anticall = val === "on" ? "oui" : "non";
  await config.save();
  return ovl.sendMessage(jid, {
    text: t("anticall.anticall_est_maintenant", {
      v1: val === "on" ? t("commun.active") : t("commun.desactive")
    })
  }, {
    quoted: ms
  });
});
ovlcmd({
  nom_cmd: "lecture_msg",
  classe: "Owner",
  react: "📖",
  desc: trd("lecture_msg.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    repondre,
    ms,
    arg,
    prenium_id
  } = cmd_options;
  if (!prenium_id) {
    return ovl.sendMessage(jid, {
      text: t("commun.vous_n_avez_pas")
    }, {
      quoted: ms
    });
  }
  const config = await db(WA_CONF2).findOne({
    where: {
      id: "1"
    }
  });
  if (!arg[0]) {
    const status = config && config.autoread_msg === "oui" ? "activé" : "désactivé";
    return ovl.sendMessage(jid, {
      text: t("lecture_msg.etat_actuel_de_lecture", {
        status
      })
    }, {
      quoted: ms
    });
  }
  const val = arg[0].toLowerCase();
  if (val !== "on" && val !== "off") {
    return repondre(t("lecture_msg.merci_d_utiliser_lecture"));
  }
  if (!config) {
    await db(WA_CONF2).create({
      id: "1",
      autoread_msg: val === "on" ? "oui" : "non"
    });
    return ovl.sendMessage(jid, {
      text: t("lecture_msg.lecture_msg_est_maintenant", {
        v1: val === "on" ? t("commun.active") : t("commun.desactive")
      })
    }, {
      quoted: ms
    });
  }
  if (val === "on" && config.autoread_msg === "oui" || val === "off" && config.autoread_msg === "non") {
    return ovl.sendMessage(jid, {
      text: t("lecture_msg.lecture_msg_est_deja", {
        v1: val === "on" ? t("commun.active") : t("commun.desactive")
      })
    }, {
      quoted: ms
    });
  }
  config.autoread_msg = val === "on" ? "oui" : "non";
  await config.save();
  return ovl.sendMessage(jid, {
    text: t("lecture_msg.lecture_msg_est_maintenant", {
      v1: val === "on" ? t("commun.active") : t("commun.desactive")
    })
  }, {
    quoted: ms
  });
});
ovlcmd({
  nom_cmd: "react_msg",
  classe: "Owner",
  react: "🤖",
  desc: trd("react_msg.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    repondre,
    ms,
    arg,
    prenium_id
  } = cmd_options;
  if (!prenium_id) {
    return ovl.sendMessage(jid, {
      text: t("commun.vous_n_avez_pas")
    }, {
      quoted: ms
    });
  }
  const config = await db(WA_CONF2).findOne({
    where: {
      id: "1"
    }
  });
  if (!arg[0]) {
    const status = config && config.autoreact_msg === "oui" ? "activé" : "désactivé";
    return ovl.sendMessage(jid, {
      text: t("react_msg.etat_actuel_de_react", {
        status
      })
    }, {
      quoted: ms
    });
  }
  const val = arg[0].toLowerCase();
  if (val !== "on" && val !== "off") {
    return repondre(t("react_msg.merci_d_utiliser_react"));
  }
  if (!config) {
    await db(WA_CONF2).create({
      id: "1",
      autoreact_msg: val === "on" ? "oui" : "non"
    });
    return ovl.sendMessage(jid, {
      text: t("react_msg.react_msg_est_maintenant", {
        v1: val === "on" ? t("commun.active") : t("commun.desactive")
      })
    }, {
      quoted: ms
    });
  }
  if (val === "on" && config.autoreact_msg === "oui" || val === "off" && config.autoreact_msg === "non") {
    return ovl.sendMessage(jid, {
      text: t("react_msg.react_msg_est_deja", {
        v1: val === "on" ? t("commun.active") : t("commun.desactive")
      })
    }, {
      quoted: ms
    });
  }
  config.autoreact_msg = val === "on" ? "oui" : "non";
  await config.save();
  return ovl.sendMessage(jid, {
    text: t("react_msg.react_msg_est_maintenant", {
      v1: val === "on" ? t("commun.active") : t("commun.desactive")
    })
  }, {
    quoted: ms
  });
});
ovlcmd({
  nom_cmd: "deban",
  classe: "Owner",
  react: "🚫",
  desc: trd("deban.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    repondre,
    arg,
    getJid,
    auteur_Msg_Repondu,
    prenium_id,
    ms
  } = cmd_options;
  try {
    if (!prenium_id) {
      return ovl.sendMessage(jid, {
        text: t("commun.vous_n_avez_pas")
      }, {
        quoted: ms
      });
    }
    const cbl = auteur_Msg_Repondu || arg[0]?.includes("@") && `${arg[0].replace("@", "")}@lid`;
    const cible = await getJid(cbl, jid, ovl);
    if (!cible) return repondre(t("deban.mentionnez_un_utilisateur_va"));
    const suppression = await db(Bans).destroy({
      where: {
        id: cible,
        type: "user"
      }
    });
    if (suppression === 0) return repondre(t("deban.cet_utilisateur_n_est"));
    return ovl.sendMessage(jid, {
      text: t("deban.utilisateur_debanni_avec_suc", {
        v1: cible.split('@')[0]
      }),
      mentions: [cible]
    }, {
      quoted: ms
    });
  } catch (error) {
    console.error("Erreur lors de l'exécution de la commande debannir :", error);
    return repondre(t("commun.une_erreur_s_est_3"));
  }
});
ovlcmd({
  nom_cmd: "bangroup",
  classe: "Owner",
  react: "🚫",
  desc: trd("bangroup.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    repondre,
    arg,
    verif_Groupe,
    prenium_id,
    ms
  } = cmd_options;
  try {
    if (!prenium_id) {
      return ovl.sendMessage(jid, {
        text: t("commun.vous_n_avez_pas")
      }, {
        quoted: ms
      });
    }
    if (!verif_Groupe) return repondre(t("commun.cette_commande_fonctionne_un_2"));
    const cible = jid;
    if (!cible) return repondre(t("commun.impossible_de_recuperer_l"));
    const [ban] = await db(Bans).findOrCreate({
      where: {
        id: cible
      },
      defaults: {
        id: cible,
        type: "group"
      }
    });
    if (!ban._options.isNewRecord) return repondre(t("bangroup.ce_groupe_est_deja"));
    return repondre(t("bangroup.groupe_banni_avec_succes"));
  } catch (error) {
    console.error("Erreur lors de l'exécution de la commande bangroup :", error);
    return repondre(t("commun.une_erreur_s_est_3"));
  }
});
ovlcmd({
  nom_cmd: "debangroup",
  classe: "Owner",
  react: "🚫",
  desc: trd("debangroup.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    repondre,
    arg,
    verif_Groupe,
    prenium_id,
    ms
  } = cmd_options;
  try {
    if (!prenium_id) {
      return ovl.sendMessage(jid, {
        text: t("commun.vous_n_avez_pas")
      }, {
        quoted: ms
      });
    }
    if (!verif_Groupe) return repondre(t("commun.cette_commande_fonctionne_un_2"));
    const cible = jid;
    if (!cible) return repondre(t("commun.impossible_de_recuperer_l"));
    const suppression = await db(Bans).destroy({
      where: {
        id: cible,
        type: "group"
      }
    });
    if (suppression === 0) return repondre(t("debangroup.ce_groupe_n_est"));
    return repondre(t("debangroup.groupe_debanni_avec_succes"));
  } catch (error) {
    console.error("Erreur lors de l'exécution de la commande debangroup :", error);
    return repondre(t("commun.une_erreur_s_est_3"));
  }
});
ovlcmd({
  nom_cmd: "onlyadmins",
  react: "🛡️",
  desc: trd("onlyadmins.desc"),
  classe: "Owner"
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    repondre,
    arg,
    verif_Groupe,
    ms,
    prenium_id
  } = cmd_options;
  try {
    if (!verif_Groupe) return repondre(t("onlyadmins.cette_commande_ne_fonctionne"));
    if (!prenium_id) {
      return ovl.sendMessage(ms_org, {
        text: t("onlyadmins.vous_n_avez_pas")
      }, {
        quoted: ms
      });
    }
    const mode = arg[0]?.toLowerCase();
    if (!["add", "del"].includes(mode)) {
      return repondre(t("onlyadmins.utilisation_onlyadmins_add_p"));
    }
    const groupId = ms_org;
    const existing = await db(OnlyAdmins).findOne({
      where: {
        id: groupId
      }
    });
    if (mode === "add") {
      if (existing) {
        return repondre(t("onlyadmins.le_mode_only_admin"));
      }
      await db(OnlyAdmins).create({
        id: groupId
      });
      return repondre(t("onlyadmins.mode_only_admin_active"));
    }
    if (mode === "del") {
      if (!existing) {
        return repondre(t("onlyadmins.ce_groupe_n_etait"));
      }
      await db(OnlyAdmins).destroy({
        where: {
          id: groupId
        }
      });
      return repondre(t("onlyadmins.mode_only_admin_desactive"));
    }
  } catch (err) {
    console.error("Erreur onlyadmins:", err);
    return repondre(t("onlyadmins.une_erreur_s_est"));
  }
});
ovlcmd({
  nom_cmd: "setsudo",
  classe: "Owner",
  react: "🔒",
  desc: trd("setsudo.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    repondre,
    arg,
    getJid,
    auteur_Msg_Repondu,
    prenium_id,
    ms
  } = cmd_options;
  if (!prenium_id) {
    return ovl.sendMessage(ms_org, {
      text: t("commun.vous_n_avez_pas")
    }, {
      quoted: ms
    });
  }
  const cbl = auteur_Msg_Repondu || arg[0]?.includes("@") && `${arg[0].replace("@", "")}@lid`;
  const cible = await getJid(cbl, ms_org, ovl);
  if (!cible) {
    return repondre(t("setsudo.veuillez_mentionner_un_utili"));
  }
  try {
    const [user] = await db(Sudo).findOrCreate({
      where: {
        id: cible
      },
      defaults: {
        id: cible
      }
    });
    if (!user._options.isNewRecord) {
      return ovl.sendMessage(ms_org, {
        text: t("setsudo.l_utilisateur_est_deja", {
          v1: cible.split('@')[0]
        }),
        mentions: [cible]
      }, {
        quoted: ms
      });
    }
    return ovl.sendMessage(ms_org, {
      text: t("setsudo.utilisateur_ajoute_avec_succ", {
        v1: cible.split('@')[0]
      }),
      mentions: [cible]
    }, {
      quoted: ms
    });
  } catch (error) {
    console.error("Erreur lors de l'exécution de la commande setsudo :", error);
    return repondre(t("setsudo.une_erreur_est_survenue"));
  }
});
ovlcmd({
  nom_cmd: "sudolist",
  classe: "Owner",
  react: "📋",
  desc: trd("sudolist.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    repondre,
    prenium_id,
    ms
  } = cmd_options;
  if (!prenium_id) {
    return ovl.sendMessage(ms_org, {
      text: t("sudolist.vous_n_avez_pas")
    }, {
      quoted: ms
    });
  }
  try {
    const sudoUsers = await db(Sudo).findAll();
    if (!sudoUsers.length) {
      return repondre(t("sudolist.aucun_utilisateur_premium_n"));
    }
    const userList = sudoUsers.map((user, index) => `🔹 *${index + 1}.* @${user.id.split('@')[0]}`).join("\n");
    const message = t("sudolist.liste_des_utilisateurs_premi", {
      length: sudoUsers.length,
      userList
    });
    return ovl.sendMessage(ms_org, {
      text: message,
      mentions: sudoUsers.map(user => user.id)
    }, {
      quoted: ms
    });
  } catch (error) {
    console.error("Erreur lors de l'exécution de la commande sudolist :", error);
    return repondre(t("sudolist.une_erreur_est_survenue"));
  }
});
ovlcmd({
  nom_cmd: "delsudo",
  classe: "Owner",
  react: "❌",
  desc: trd("delsudo.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    repondre,
    getJid,
    arg,
    auteur_Msg_Repondu,
    prenium_id,
    ms
  } = cmd_options;
  if (!prenium_id) {
    return ovl.sendMessage(ms_org, {
      text: t("commun.vous_n_avez_pas")
    }, {
      quoted: ms
    });
  }
  const cbl = auteur_Msg_Repondu || arg[0]?.includes("@") && `${arg[0].replace("@", "")}@lid`;
  const cible = await getJid(cbl, ms_org, ovl);
  if (!cible) {
    return repondre(t("delsudo.veuillez_mentionner_un_utili"));
  }
  try {
    const deletion = await db(Sudo).destroy({
      where: {
        id: cible
      }
    });
    if (deletion === 0) {
      return ovl.sendMessage(ms_org, {
        text: t("delsudo.l_utilisateur_n_est", {
          v1: cible.split('@')[0]
        }),
        mentions: [cible]
      }, {
        quoted: ms
      });
    }
    return ovl.sendMessage(ms_org, {
      text: t("delsudo.utilisateur_supprime_avec_su", {
        v1: cible.split('@')[0]
      }),
      mentions: [cible]
    }, {
      quoted: ms
    });
  } catch (error) {
    console.error("Erreur lors de l'exécution de la commande delsudo :", error);
    return repondre(t("delsudo.une_erreur_est_survenue"));
  }
});
ovlcmd({
  nom_cmd: "tgs",
  classe: "Owner",
  react: "🔍",
  desc: trd("tgs.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    cfg
  } = cmd_options;
  const {
    repondre,
    arg,
    prenium_id,
    ms
  } = cmd_options;
  if (!prenium_id) {
    return ovl.sendMessage(ms_org, {
      text: t("tgs.vous_n_avez_pas")
    });
  }
  if (!arg[0]) {
    return repondre(t("tgs.merci_de_fournir_un"));
  }
  const lien = arg[0];
  const nomStickers = lien.split("/addstickers/")[1];
  if (!nomStickers) {
    return repondre(t("tgs.lien_incorrect"));
  }
  const TELEGRAM_TOKEN = "9043954219:AAF5xlXy8TKX pJGRV8Xe6tpeS3OERjRqoVM";
  const urlAPI = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/getStickerSet?name=${nomStickers}`;
  try {
    const {
      data
    } = await axios.get(urlAPI);
    const stickers = data.result.stickers;
    if (!stickers || stickers.length === 0) {
      return repondre(t("tgs.aucun_sticker_trouve_dans"));
    }
    repondre(t("tgs.nom_du_pack_type", {
      name: data.result.name,
      v2: data.result.is_animated ? t("tgs.animes") : t("tgs.statiques"),
      length: stickers.length
    }));
    for (const stickerData of stickers) {
      const fileInfo = await axios.get(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/getFile?file_id=${stickerData.file_id}`);
      const stickerBuffer = await axios({
        method: "get",
        url: `https://api.telegram.org/file/bot${TELEGRAM_TOKEN}/${fileInfo.data.result.file_path}`,
        responseType: "arraybuffer"
      });
      const sticker = new Sticker(stickerBuffer.data, {
        pack: cfg.STICKER_PACK_NAME,
        author: cfg.STICKER_AUTHOR_NAME,
        type: StickerTypes.FULL,
        quality: 10
      });
      await ovl.sendMessage(ms_org, {
        sticker: await sticker.toBuffer()
      }, {
        quoted: ms
      });
    }
    repondre(t("tgs.tous_les_stickers_ont"));
  } catch (error) {
    console.error(error);
    repondre(t("tgs.une_erreur_s_est"));
  }
});
ovlcmd({
  nom_cmd: "fetch_sc",
  hostOnly: true,
  classe: "Owner",
  react: "💻",
  desc: trd("fetch_sc.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    arg,
    prenium_id,
    ms
  } = cmd_options;
  const lien = arg[0];
  if (!prenium_id) {
    return ovl.sendMessage(ms_org, {
      text: t("commun.vous_n_avez_pas")
    }, {
      quoted: ms
    });
  }
  if (!lien) {
    return ovl.sendMessage(ms_org, {
      text: t("fetch_sc.veuillez_fournir_un_lien")
    }, {
      quoted: ms
    });
  }
  if (!/^https?:\/\//i.test(lien)) {
    return ovl.sendMessage(ms_org, {
      text: t("fetch_sc.veuillez_fournir_une_url")
    }, {
      quoted: ms
    });
  }
  try {
    const response = await axios.get(lien);
    const html = response.data;
    const $ = cheerio.load(html);
    const fichiersMedia = [];
    $('img[src], video[src], audio[src]').each((i, element) => {
      let src = $(element).attr('src');
      if (src) fichiersMedia.push(src);
    });
    const fichiersCSS = [];
    $('link[rel="stylesheet"]').each((i, element) => {
      let href = $(element).attr('href');
      if (href) fichiersCSS.push(href);
    });
    const fichiersJS = [];
    $('script[src]').each((i, element) => {
      let src = $(element).attr('src');
      if (src) fichiersJS.push(src);
    });
    await ovl.sendMessage(ms_org, {
      text: t("fetch_sc.contenu_html", {
        html
      })
    }, {
      quoted: ms
    });
    if (fichiersCSS.length > 0) {
      for (const fichierCSS of fichiersCSS) {
        const cssResponse = await axios.get(new URL(fichierCSS, lien));
        const cssContent = cssResponse.data;
        await ovl.sendMessage(ms_org, {
          text: t("fetch_sc.contenu_du_fichier_css", {
            cssContent
          })
        }, {
          quoted: ms
        });
      }
    } else {
      await ovl.sendMessage(ms_org, {
        text: t("fetch_sc.aucun_fichier_css_externe")
      }, {
        quoted: ms
      });
    }
    if (fichiersJS.length > 0) {
      for (const fichierJS of fichiersJS) {
        const jsResponse = await axios.get(new URL(fichierJS, lien));
        const jsContent = jsResponse.data;
        await ovl.sendMessage(ms_org, {
          text: t("fetch_sc.contenu_du_fichier_javascrip", {
            jsContent
          })
        }, {
          quoted: ms
        });
      }
    } else {
      await ovl.sendMessage(ms_org, {
        text: t("fetch_sc.aucun_fichier_javascript_ext")
      }, {
        quoted: ms
      });
    }
    if (fichiersMedia.length > 0) {
      await ovl.sendMessage(ms_org, {
        text: t("fetch_sc.fichiers_medias_trouves", {
          v1: fichiersMedia.join('\n')
        })
      }, {
        quoted: ms
      });
    } else {
      await ovl.sendMessage(ms_org, {
        text: t("fetch_sc.aucun_fichier_media_images")
      }, {
        quoted: ms
      });
    }
  } catch (error) {
    console.error(error);
    return ovl.sendMessage(ms_org, {
      text: t("fetch_sc.une_erreur_est_survenue")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "antidelete",
  classe: "Owner",
  react: "🔗",
  desc: trd("antidelete.desc")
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
    if (!prenium_id) return repondre(t("antidelete.cette_commande_est_reservee"));
    const sousCommande = arg[0]?.toLowerCase();
    const mode = arg[1]?.toLowerCase();
    const validTypes = {
      1: 'pm',
      2: 'gc',
      3: 'status',
      4: 'all',
      5: 'pm/gc',
      6: 'pm/status',
      7: 'gc/status'
    };
    const [settings] = await db(WA_CONF).findOrCreate({
      where: {
        id: '1'
      },
      defaults: {
        id: '1',
        antidelete: 'non'
      }
    });
    if (sousCommande === 'off') {
      if (settings.antidelete === 'non') return repondre(t("antidelete.l_antidelete_est_deja"));
      settings.antidelete = 'non';
      await settings.save();
      return repondre(t("antidelete.antidelete_desactive_avec_su"));
    }
    if (['pv', 'org'].includes(sousCommande)) {
      return repondre(t("antidelete.usage_invalide_utilisez_anti"));
    }
    const typeSelection = parseInt(sousCommande);
    if (!validTypes[typeSelection]) {
      return repondre(t("antidelete.utilisation_de_la_commande"));
    }
    if (mode && !['pv', 'org'].includes(mode)) {
      return repondre(t("antidelete.mode_invalide_utilisez_soit"));
    }
    let finalSetting = validTypes[typeSelection];
    if (mode) finalSetting += `-${mode}`;else finalSetting += t("antidelete.pv");
    if (settings.antidelete === finalSetting) {
      return repondre(t("antidelete.l_antidelete_est_deja_2", {
        finalSetting
      }));
    }
    settings.antidelete = finalSetting;
    await settings.save();
    return repondre(t("antidelete.antidelete_configure_sur", {
      finalSetting
    }));
  } catch (error) {
    console.error("Erreur antidelete :", error);
    repondre(t("antidelete.une_erreur_s_est"));
  }
});
ovlcmd({
  nom_cmd: "jid",
  classe: "Owner",
  react: "🆔",
  desc: trd("jid.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    repondre,
    auteur_Msg_Repondu,
    prenium_id,
    msg_Repondu,
    arg,
    getJid
  } = cmd_options;
  if (!prenium_id) {
    return repondre(t("commun.seuls_les_utilisateurs_preni"));
  }
  let cbl = auteur_Msg_Repondu || arg[0]?.includes("@") && `${arg[0].replace("@", "")}@lid`;
  let jid;
  if (cbl) {
    jid = await getJid(cbl, ms_org, ovl);
  } else {
    jid = ms_org;
  }
  repondre(jid);
});
ovlcmd({
  nom_cmd: "restart",
  hostOnly: true,
  classe: "Owner",
  desc: trd("restart.desc")
}, async (ms_org, ovl, opt) => {
  const {
    t
  } = opt;
  const {
    ms,
    prenium_id
  } = opt;
  if (!prenium_id) {
    return ovl.sendMessage(ms_org, {
      text: t("commun.vous_n_avez_pas_2")
    }, {
      quoted: ms
    });
  }
  await ovl.sendMessage(ms_org, {
    text: t("restart.redemarrage_du_bot_en")
  }, {
    quoted: ms
  });
  setTimeout(() => ovl.inst.manager.shutdown().finally(() => process.exit(0)), 1000);
});
ovlcmd({
  nom_cmd: "connect",
  hostOnly: true,
  classe: "Owner",
  desc: trd("connect.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  try {
    const {
      arg,
      ms,
      prenium_id,
      repondre,
      auteur_Message
    } = cmd_options;
    if (!prenium_id) {
      return ovl.sendMessage(ms_org, {
        text: t("connect.vous_n_avez_pas")
      }, {
        quoted: ms
      });
    }
    if (!arg || !arg[0]) {
      return ovl.sendMessage(ms_org, {
        text: t("connect.exemple_connect_session_id")
      }, {
        quoted: ms
      });
    }
    const session_id = arg[0].trim();
    console.log(`🌀 Tentative de connexion par ${auteur_Message} pour session_id: ${session_id}`);
    const result = await saveSecondSession(session_id);
    if (!result) {
      return repondre(t("connect.la_session_est_invalide"));
    }
    await ovl.inst.manager.syncSecondary().catch(() => {});
    return ovl.sendMessage(ms_org, {
      text: t("connect.tentative_de_connexion_enreg", {
        session_id
      })
    }, {
      quoted: ms
    });
  } catch (err) {
    return ovl.sendMessage(ms_org, {
      text: t("commun.erreur", {
        message: err.message
      })
    });
  }
});
ovlcmd({
  nom_cmd: "connect_session",
  hostOnly: true,
  classe: "Owner",
  desc: trd("connect_session.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  try {
    const {
      ms,
      prenium_id
    } = cmd_options;
    if (!prenium_id) {
      return ovl.sendMessage(ms_org, {
        text: t("commun.vous_n_avez_pas")
      }, {
        quoted: ms
      });
    }
    const sessions = await getSecondAllSessions();
    if (!sessions || sessions.length === 0) {
      return ovl.sendMessage(ms_org, {
        text: t("connect_session.aucune_session_secondaire_ac")
      }, {
        quoted: ms
      });
    }
    const jids = sessions.map(s => `${s.numero}@s.whatsapp.net`);
    const texte = jids.map(jid => `@${jid.split("@")[0]}`).join("\n");
    await ovl.sendMessage(ms_org, {
      text: t("connect_session.sessions_secondaires_connect", {
        length: sessions.length,
        texte
      }),
      mentions: jids
    }, {
      quoted: ms
    });
  } catch (err) {
    return ovl.sendMessage(ms_org, {
      text: t("commun.erreur", {
        message: err.message
      })
    });
  }
});
ovlcmd({
  nom_cmd: "disconnect",
  hostOnly: true,
  classe: "Owner",
  desc: trd("disconnect.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  try {
    const {
      arg,
      ms,
      prenium_id
    } = cmd_options;
    if (!prenium_id) {
      return ovl.sendMessage(ms_org, {
        text: t("commun.vous_n_avez_pas")
      }, {
        quoted: ms
      });
    }
    if (!arg || !arg[0]) {
      return ovl.sendMessage(ms_org, {
        text: t("disconnect.usage_disconnect_numero_sans")
      }, {
        quoted: ms
      });
    }
    const number = arg.join(" ");
    const numero = number.replace(/[^0-9]/g, '');
    const result = await deleteSecondSession(numero);
    await ovl.inst.manager.syncSecondary().catch(() => {});
    if (result === 0) {
      return ovl.sendMessage(ms_org, {
        text: t("disconnect.aucune_session_trouvee_pour", {
          numero
        })
      }, {
        quoted: ms
      });
    }
    await ovl.sendMessage(ms_org, {
      text: t("disconnect.session_pour_le_numero", {
        numero
      })
    }, {
      quoted: ms
    });
  } catch (err) {
    return ovl.sendMessage(ms_org, {
      text: t("commun.erreur", {
        message: err.message
      })
    });
  }
});
ovlcmd({
  nom_cmd: "setmention",
  classe: "Owner",
  react: "✅",
  desc: trd("setmention.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    fns
  } = cmd_options;
  const {
    ms,
    repondre,
    arg,
    prenium_id
  } = cmd_options;
  if (!prenium_id) return repondre(t("setmention.seuls_les_utilisateurs_premi"));
  try {
    const joined = arg.join(" ");
    if (!joined) {
      return repondre(t("setmention.utilisation_de_la_commande"));
    }
    let url = "";
    let text = "";
    let type = "";
    const regex = /(type|url|text)=(.*?)(?=\s(?:type=|url=|text=)|$)/gis;
    let match;
    while ((match = regex.exec(joined)) !== null) {
      const key = match[1].toLowerCase();
      const value = match[2].trim();
      if (key === "type") type = value.toLowerCase();else if (key === "url") url = value;else if (key === "text") text = value.replace(/_/g, " ");
    }
    if (!type) return repondre(t("setmention.vous_devez_preciser_le"));
    await fns.setMention({
      url,
      text,
      type,
      mode: "oui"
    });
    const msg = t("setmention.mention_de_type_enregistree", {
      type
    });
    return repondre(msg);
  } catch (e) {
    console.error("Erreur dans setmention:", e);
    repondre(t("setmention.une_erreur_s_est"));
  }
});
ovlcmd({
  nom_cmd: "delmention",
  classe: "Owner",
  react: "🚫",
  desc: trd("delmention.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    fns
  } = cmd_options;
  const {
    repondre,
    prenium_id
  } = cmd_options;
  if (!prenium_id) return repondre(t("commun.seuls_les_utilisateurs_premi"));
  try {
    await fns.delMention();
    return repondre(t("delmention.mention_desactive"));
  } catch (e) {
    console.error("Erreur dans delmention:", e);
    repondre(t("commun.une_erreur_s_est_3"));
  }
});
ovlcmd({
  nom_cmd: "getmention",
  classe: "Owner",
  react: "📄",
  desc: trd("getmention.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    fns
  } = cmd_options;
  const {
    repondre,
    prenium_id
  } = cmd_options;
  try {
    if (!prenium_id) return repondre(t("commun.seuls_les_utilisateurs_premi"));
    const data = await fns.getMention();
    if (!data || data.mode === "non") {
      return repondre(t("getmention.antimention_desactive_ou_non"));
    }
    const {
      mode,
      url,
      text,
      type
    } = data;
    if ((!url || url === "") && (!text || text === "")) {
      return repondre(t("getmention.antimention_active_mais_aucu"));
    }
    switch (type) {
      case "audio":
        if (!url) return repondre(text || "Aucun contenu audio défini.");
        return await ovl.sendMessage(jid, {
          audio: {
            url
          },
          mimetype: 'audio/mp4',
          ptt: true
        }, {
          quoted: null
        });
      case "image":
        if (!url) return repondre(text || "Aucun contenu image défini.");
        return await ovl.sendMessage(jid, {
          image: {
            url
          },
          caption: text || undefined
        }, {
          quoted: null
        });
      case "video":
        if (!url) return repondre(text || "Aucun contenu vidéo défini.");
        return await ovl.sendMessage(jid, {
          video: {
            url
          },
          caption: text || undefined
        }, {
          quoted: null
        });
      case "texte":
        return repondre(text || "Aucun message texte défini.");
      default:
        return repondre(t("getmention.le_type_de_media"));
    }
  } catch (e) {
    console.error("Erreur dans getmention:", e);
    repondre(t("getmention.impossible_d_afficher_la"));
  }
});
ovlcmd({
  nom_cmd: "addstickcmd",
  classe: "Owner",
  react: "✨",
  alias: ["setstickcmd", "addcmd", "setcmd"],
  desc: trd("addstickcmd.desc")
}, async (ms_org, ovl, {
  repondre,
  msg_Repondu,
  arg,
  prenium_id,
  t,
  fns
}) => {
  if (!prenium_id) return repondre(t("commun.pas_autorise"));
  const name = arg[0];
  if (!name) return repondre(t("addstickcmd.tu_dois_donner_un"));
  if (!msg_Repondu || !msg_Repondu.stickerMessage || !msg_Repondu.stickerMessage.url) return repondre(t("addstickcmd.tu_dois_repondre_a"));
  const stick_hash = msg_Repondu.stickerMessage.fileSha256?.toString('base64');
  try {
    await fns.set_stick_cmd(name.toLowerCase(), stick_hash);
    repondre(t("addstickcmd.le_sticker_a_ete", {
      name
    }));
  } catch (e) {
    console.error(e);
    repondre(t("addstickcmd.erreur_lors_de_l"));
  }
});
ovlcmd({
  nom_cmd: "delstickcmd",
  classe: "Owner",
  react: "🗑️",
  alias: ["delcmd"],
  desc: trd("delstickcmd.desc")
}, async (ms_org, ovl, {
  repondre,
  arg,
  prenium_id,
  t,
  fns
}) => {
  if (!prenium_id) return repondre(t("commun.pas_autorise"));
  const name = arg[0];
  if (!name) return repondre(t("delstickcmd.exemple_delstickcmd_test"));
  const ok = await fns.del_stick_cmd(name.toLowerCase());
  repondre(ok ? `🗑️ La commande *${name}* a été supprimée.` : `Aucune commande nommée *${name}* trouvée.`);
});
ovlcmd({
  nom_cmd: "getstickcmd",
  classe: "Owner",
  react: "📋",
  alias: ["getcmd"],
  desc: trd("getstickcmd.desc")
}, async (ms_org, ovl, {
  repondre,
  prenium_id,
  t,
  fns
}) => {
  if (!prenium_id) return repondre(t("commun.pas_autorise"));
  const list = await fns.get_stick_cmd();
  if (!list.length) return repondre(t("getstickcmd.aucune_commande_sticker_trou"));
  let msg = t("getstickcmd.liste_des_commandes_stickers");
  for (const {
    no_cmd,
    stick_hash
  } of list) {
    msg += `• *${no_cmd}*\n`;
  }
  repondre(msg);
});
ovlcmd({
  nom_cmd: "setpublic_cmd",
  classe: "Owner",
  react: "✅",
  desc: trd("setpublic_cmd.desc")
}, async (ms_org, ovl, {
  arg,
  repondre,
  prenium_id,
  t,
  fns
}) => {
  if (!prenium_id) return repondre(t("commun.vous_n_avez_pas_3"));
  const nom_cmd = arg[0];
  if (!nom_cmd) return repondre(t("setpublic_cmd.utilisation_setpublic_cmd_no"));
  try {
    await fns.set_cmd(nom_cmd, "public");
    repondre(t("setpublic_cmd.commande_publique_enregistre", {
      nom_cmd
    }));
  } catch {
    repondre(t("commun.erreur_lors_de_l"));
  }
});
ovlcmd({
  nom_cmd: "delpublic_cmd",
  classe: "Owner",
  react: "🗑️",
  desc: trd("delpublic_cmd.desc")
}, async (ms_org, ovl, {
  arg,
  repondre,
  prenium_id,
  t,
  fns
}) => {
  if (!prenium_id) return repondre(t("commun.vous_n_avez_pas_3"));
  const nom_cmd = arg[0];
  if (!nom_cmd) return repondre(t("delpublic_cmd.utilisation_delpublic_cmd_no"));
  try {
    const deleted = await fns.del_cmd(nom_cmd, "public");
    repondre(deleted ? `✅ Commande '${nom_cmd}' supprimée.` : `❌ Commande '${nom_cmd}' introuvable.`);
  } catch {
    repondre(t("commun.erreur_lors_de_la_2"));
  }
});
ovlcmd({
  nom_cmd: "listpublic_cmd",
  classe: "Owner",
  react: "📜",
  desc: trd("listpublic_cmd.desc")
}, async (ms_org, ovl, {
  repondre,
  prenium_id,
  t,
  fns
}) => {
  if (!prenium_id) return repondre(t("commun.vous_n_avez_pas_3"));
  const all = await fns.list_cmd("public");
  if (!all.length) return repondre(t("listpublic_cmd.aucune_commande_publique_enr"));
  const msg = all.map((c, i) => `🔹 *${i + 1}.* ${c.nom_cmd}`).join("\n");
  repondre(t("listpublic_cmd.commandes_publiques_enregist", {
    msg
  }));
});
ovlcmd({
  nom_cmd: "setprivate_cmd",
  classe: "Owner",
  react: "🔒",
  desc: trd("setprivate_cmd.desc")
}, async (ms_org, ovl, {
  arg,
  repondre,
  prenium_id,
  t,
  fns
}) => {
  if (!prenium_id) return repondre(t("commun.vous_n_avez_pas_3"));
  const nom_cmd = arg[0];
  if (!nom_cmd) return repondre(t("setprivate_cmd.utilisation_setprivate_cmd_n"));
  try {
    await fns.set_cmd(nom_cmd, "private");
    repondre(t("setprivate_cmd.commande_privee_enregistree", {
      nom_cmd
    }));
  } catch {
    repondre(t("commun.erreur_lors_de_l"));
  }
});
ovlcmd({
  nom_cmd: "delprivate_cmd",
  classe: "Owner",
  react: "🗑️",
  desc: trd("delprivate_cmd.desc")
}, async (ms_org, ovl, {
  arg,
  repondre,
  prenium_id,
  t,
  fns
}) => {
  if (!prenium_id) return repondre(t("commun.vous_n_avez_pas_3"));
  const nom_cmd = arg[0];
  if (!nom_cmd) return repondre(t("delprivate_cmd.utilisation_delprivate_cmd_n"));
  try {
    const deleted = await fns.del_cmd(nom_cmd, "private");
    repondre(deleted ? `✅ Commande '${nom_cmd}' supprimée.` : `❌ Commande '${nom_cmd}' introuvable.`);
  } catch {
    repondre(t("commun.erreur_lors_de_la_2"));
  }
});
ovlcmd({
  nom_cmd: "listprivate_cmd",
  classe: "Owner",
  react: "📃",
  desc: trd("listprivate_cmd.desc")
}, async (ms_org, ovl, {
  repondre,
  prenium_id,
  t,
  fns
}) => {
  if (!prenium_id) return repondre(t("commun.vous_n_avez_pas_3"));
  const all = await fns.list_cmd("private");
  if (!all.length) return repondre(t("listprivate_cmd.aucune_commande_privee_enreg"));
  const msg = all.map((c, i) => `🔹 *${i + 1}.* ${c.nom_cmd}`).join("\n");
  repondre(t("listprivate_cmd.commandes_privees_enregistre", {
    msg
  }));
});
ovlcmd({
  nom_cmd: "chatbot",
  classe: "Owner",
  react: "🤖",
  desc: trd("chatbot.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    ms,
    repondre,
    arg,
    verif_Groupe,
    prenium_id
  } = cmd_options;
  const sousCommande = arg[0]?.toLowerCase();
  if (!prenium_id) {
    repondre(t("chatbot.pas_autorise"));
    return;
  }
  try {
    const [config] = await db(ChatbotConf).findOrCreate({
      where: {
        id: '1'
      },
      defaults: {
        chatbot_pm: 'non',
        chatbot_gc: 'non',
        enabled_ids: JSON.stringify([])
      }
    });
    let ids = [];
    try {
      ids = JSON.parse(config.enabled_ids || '[]');
    } catch {
      ids = [];
    }
    if (sousCommande === 'on') {
      if (ids.includes(jid)) {
        repondre(t("chatbot.le_chatbot_est_deja"));
      } else {
        ids.push(jid);
        config.enabled_ids = JSON.stringify([...new Set(ids)]);
        config.chatbot_pm = 'non';
        config.chatbot_gc = 'non';
        await config.save();
        repondre(t("chatbot.le_chatbot_est_maintenant"));
      }
    } else if (sousCommande === 'off') {
      config.chatbot_pm = 'non';
      config.chatbot_gc = 'non';
      config.enabled_ids = JSON.stringify([]);
      await config.save();
      repondre(t("chatbot.le_chatbot_est_maintenant_2"));
    } else if (['pm', 'gc', 'all'].includes(sousCommande)) {
      config.chatbot_pm = sousCommande === 'pm' || sousCommande === 'all' ? 'oui' : 'non';
      config.chatbot_gc = sousCommande === 'gc' || sousCommande === 'all' ? 'oui' : 'non';
      config.enabled_ids = JSON.stringify([]);
      await config.save();
      const messages = {
        pm: "✅ Le chatbot est maintenant activé *dans tous les chats privés*.",
        gc: "✅ Le chatbot est maintenant activé *dans tous les groupes*.",
        all: "✅ Le chatbot est maintenant activé *partout*."
      };
      repondre(messages[sousCommande]);
    } else {
      repondre(t("chatbot.gestion_du_chatbot_chatbot"));
    }
  } catch (err) {
    console.error("❌ Erreur dans la commande chatbot :", err);
    repondre(t("commun.une_erreur_est_survenue_4"));
  }
});
ovlcmd({
  nom_cmd: "pglist",
  classe: "Owner",
  react: "🧩",
  desc: trd("pglist.desc"),
  alias: ["pgl", "plist"]
}, async (ms, ovl, {
  repondre,
  t
}) => {
  try {
    const {
      data: plugins
    } = await axios.get('https://pastebin.com/raw/5UA0CYYR');
    const installs = await Plugin.findAll();
    const installedNames = installs.map(p => p.name.toLowerCase());
    let lignes = [];
    if (Array.isArray(plugins)) {
      lignes = plugins.map((plugin, index) => {
        const estInstalle = installedNames.includes(plugin.name.toLowerCase());
        const icone = estInstalle ? "✅" : "❌";
        return `*${icone} Plugin #${index + 1}*
🧩 *Nom:* ${plugin.name}
👤 *Auteur:* ${plugin.author}
📦 *Installé:* ${estInstalle ? "Oui ✅" : "Non ❌"}
🔗 *Lien:* ${plugin.url}
📝 *Description:* ${plugin.description || "Aucune description"}`;
      });
    }
    const pluginsPersonnalises = installs.filter(p => {
      return !plugins?.some(pl => pl.name.toLowerCase() === p.name.toLowerCase());
    });
    pluginsPersonnalises.forEach(plugin => {
      lignes.push(`*✅ Plugin personnalisé*\n🧩 *Nom:* ${plugin.name}\n`);
    });
    const message = lignes.length > 0 ? "📦 *Plugins disponibles :*\n\n" + lignes.join("\n\n") : "❌ Aucun plugin disponible.";
    await repondre(message);
  } catch (e) {
    console.error("Erreur pluginlist :", e);
    await repondre(t("pglist.une_erreur_est_survenue"));
  }
});
ovlcmd({
  nom_cmd: "pgremove",
  hostOnly: true,
  classe: "Owner",
  react: "🗑️",
  desc: trd("pgremove.desc"),
  alias: ["pgr"]
}, async (ms, ovl, {
  arg,
  repondre,
  t
}) => {
  const input = arg[0];
  if (!input) return repondre(t("pgremove.utilise_remove_nom_plugin"));
  if (input === "all") {
    const plugins = await Plugin.findAll();
    for (const p of plugins) {
      unloadPlugin(p.name);
      await Plugin.destroy({
        where: {
          name: p.name
        }
      });
    }
    
    return repondre(t("pgremove.tous_les_plugins_ont"));
  }
  const plugin = await Plugin.findOne({
    where: {
      name: input
    }
  });
  if (!plugin) return repondre(t("pgremove.plugin_non_trouve_dans"));
  unloadPlugin(plugin.name);
  await Plugin.destroy({
    where: {
      name: input
    }
  });
  
  return repondre(t("pgremove.plugin_supprime", {
    input
  }));
});
ovlcmd({
  nom_cmd: "pginstall",
  hostOnly: true,
  classe: "Owner",
  react: "📥",
  desc: trd("pginstall.desc"),
  alias: ["pgi"]
}, async (ms, ovl, {
  arg,
  repondre,
  t
}) => {
  const input = arg[0];
  if (!input) return repondre(t("pginstall.donne_un_lien_direct"));
  const installOne = async (url, name) => {
    try {
      const exist = await Plugin.findOne({
        where: {
          name
        }
      });
      if (exist) {
        await repondre(t("pginstall.plugin_deja_installe_ignore", {
          name
        }));
        return;
      }
      const code = await downloadPlugin(name, url);
      const modules = extractNpmModules(code);
      if (modules.length > 0) {
        await repondre(t("pginstall.installation_des_dependances", {
          v1: modules.join(", ")
        }));
        await installModules(modules);
      }
      await Plugin.findOrCreate({
        where: {
          name
        },
        defaults: {
          url
        }
      });
      await repondre(t("pginstall.plugin_installe_avec_succes", {
        name
      }));
      await loadPlugin(name);
    } catch (e) {
      await repondre(t("pginstall.erreur_installation", {
        name,
        message: e.message
      }));
    }
  };
  if (input === "all") {
    try {
      const {
        data: plugins
      } = await axios.get("https://pastebin.com/raw/5UA0CYYR");
      const installed = await Plugin.findAll();
      const installedNames = installed.map(p => p.name.toLowerCase());
      const pluginsToInstall = plugins.filter(p => !installedNames.includes(p.name.toLowerCase()));
      if (pluginsToInstall.length === 0) {
        return await repondre(t("pginstall.tous_les_plugins_sont"));
      }
      for (const p of pluginsToInstall) {
        await installOne(p.url, p.name);
      }
      await repondre(t("pginstall.installation_terminee_pour_t"));
    } catch (e) {
      await repondre(t("pginstall.erreur_de_recuperation_des", {
        message: e.message
      }));
    }
  } else {
    const url = input;
    const name = path.basename(url).replace(".js", "");
    await installOne(url, name);
  }
});
