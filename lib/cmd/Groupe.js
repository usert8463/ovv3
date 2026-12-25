import { freshRanks } from "../lib/ranking.js";
import { trd } from "../lib/langue.js";
import { ovlcmd } from "../lib/ovlcmd.js";
import _wa_sticker_formatter from "wa-sticker-formatter";
import { Antilink } from "../database/index.js";
import { Antitag } from "../database/index.js";
import { Antibot } from "../database/index.js";
import { GroupSettings, Events2 } from "../database/index.js";
import fs from "fs";
import { setWarn, delWarn, getLimit, setLimit } from "../database/index.js";
import { Antimention } from "../database/index.js";
import { Ranks } from "../database/index.js";
import { Antispam } from "../database/index.js";
import { Antigroupstatus, Antigroupcall } from "../database/index.js";
const {
  Sticker,
  StickerTypes
} = _wa_sticker_formatter;
ovlcmd({
  nom_cmd: "tagall",
  classe: "Groupe",
  react: "💬",
  desc: trd("tagall.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  try {
    const {
      ms,
      repondre,
      arg,
      mbre_membre,
      verif_Groupe,
      infos_Groupe,
      nom_Auteur_Message,
      verif_Admin
    } = cmd_options;
    if (!verif_Groupe) {
      return repondre(t("commun.cette_commande_ne_fonctionne"));
    }
    const messageTexte = arg && arg.length > 0 ? arg.join(' ') : '';
    let tagMessage = `╭───〔  TAG ALL 〕───⬣\n`;
    tagMessage += t("commun.auteur", {
      nom_Auteur_Message
    });
    tagMessage += t("commun.message", {
      messageTexte
    });
    mbre_membre.forEach(membre => {
      tagMessage += `│◦❒ @${membre.id.split("@")[0]}\n`;
    });
    tagMessage += `╰═══════════════⬣\n`;
    if (verif_Admin) {
      await ovl.sendMessage(ms_org, {
        text: tagMessage,
        mentions: mbre_membre.map(m => m.id)
      }, {
        quoted: ms
      });
    } else {
      repondre(t("commun.seuls_les_administrateurs_pe"));
    }
  } catch (error) {
    console.error("Erreur lors de l'envoi du message avec tagall :", error);
  }
});
ovlcmd({
  nom_cmd: "tagadmin",
  classe: "Groupe",
  react: "💬",
  desc: trd("tagadmin.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  try {
    const {
      ms,
      repondre,
      arg,
      verif_Groupe,
      mbre_membre,
      infos_Groupe,
      nom_Auteur_Message,
      verif_Admin
    } = cmd_options;
    if (!verif_Groupe) {
      return repondre(t("commun.cette_commande_ne_fonctionne"));
    }
    const messageTexte = arg && arg.length > 0 ? arg.join(' ') : '';
    const adminsGroupe = mbre_membre.filter(membre => membre.admin).map(membre => membre.id);
    if (adminsGroupe.length === 0) {
      return repondre(t("tagadmin.aucun_administrateur_trouve_"));
    }
    let tagMessage = `╭───〔  TAG ADMINS 〕───⬣\n`;
    tagMessage += t("commun.auteur", {
      nom_Auteur_Message
    });
    tagMessage += t("commun.message", {
      messageTexte
    });
    mbre_membre.forEach(membre => {
      if (membre.admin) {
        tagMessage += `│◦❒ @${membre.id.split("@")[0]}\n`;
      }
    });
    tagMessage += `╰═══════════════⬣\n`;
    if (verif_Admin) {
      await ovl.sendMessage(ms_org, {
        text: tagMessage,
        mentions: adminsGroupe
      }, {
        quoted: ms
      });
    } else {
      repondre(t("commun.seuls_les_administrateurs_pe"));
    }
  } catch (error) {
    console.error("Erreur lors de l'envoi du message avec tagadmins :", error);
  }
});
ovlcmd({
  nom_cmd: "tag",
  classe: "Groupe",
  react: "💬",
  alias: ["htag", "hidetag"],
  desc: trd("tag.desc")
}, async (dest, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    repondre,
    msg_Repondu,
    verif_Groupe,
    infos_Groupe,
    arg,
    verif_Admin,
    ms
  } = cmd_options;
  if (!verif_Groupe) {
    repondre(t("commun.cette_commande_ne_fonctionne"));
    return;
  }
  if (verif_Admin) {
    let metadata_groupe = infos_Groupe;
    let membres_Groupe = metadata_groupe.participants.map(participant => participant.id);
    let contenu_msg;
    if (msg_Repondu) {
      if (msg_Repondu.imageMessage) {
        let media_image = await ovl.dl_save_media_ms(msg_Repondu.imageMessage);
        contenu_msg = {
          image: {
            url: media_image
          },
          caption: msg_Repondu.imageMessage.caption,
          mentions: membres_Groupe
        };
      } else if (msg_Repondu.videoMessage) {
        let media_video = await ovl.dl_save_media_ms(msg_Repondu.videoMessage);
        contenu_msg = {
          video: {
            url: media_video
          },
          caption: msg_Repondu.videoMessage.caption,
          mentions: membres_Groupe
        };
      } else if (msg_Repondu.audioMessage) {
        let media_audio = await ovl.dl_save_media_ms(msg_Repondu.audioMessage);
        contenu_msg = {
          audio: {
            url: media_audio
          },
          mimetype: 'audio/mp4',
          mentions: membres_Groupe
        };
      } else if (msg_Repondu.stickerMessage) {
        let media_sticker = await ovl.dl_save_media_ms(msg_Repondu.stickerMessage);
        let sticker_msg = new Sticker(media_sticker, {
          pack: 'OVL-MD Hidtag',
          type: StickerTypes.FULL,
          quality: 80,
          background: "transparent"
        });
        const sticker_buffer = await sticker_msg.toBuffer();
        contenu_msg = {
          sticker: sticker_buffer,
          mentions: membres_Groupe
        };
      } else {
        contenu_msg = {
          text: msg_Repondu.conversation || msg_Repondu.extendedTextMessage?.text,
          mentions: membres_Groupe
        };
      }
      ovl.sendMessage(dest, contenu_msg, {
        quoted: ms
      });
    } else {
      if (!arg || !arg[0]) {
        repondre(t("tag.veuillez_inclure_ou_mentionn"));
        return;
      }
      ovl.sendMessage(dest, {
        text: arg.join(' '),
        mentions: membres_Groupe
      }, {
        quoted: ms
      });
    }
  } else {
    repondre(t("tag.cette_commande_est_reservee"));
  }
});
ovlcmd({
  nom_cmd: "poll",
  classe: "Groupe",
  react: "📊",
  desc: trd("poll.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  try {
    const {
      ms,
      repondre,
      arg,
      verif_Groupe,
      infos_Groupe,
      nom_Auteur_Message,
      verif_Admin
    } = cmd_options;
    if (!verif_Groupe) {
      return repondre(t("commun.cette_commande_ne_fonctionne_2"));
    }
    let [pollName, pollOptions] = arg.join(' ').split(';');
    if (!pollOptions) {
      return repondre(t("commun.veuillez_fournir_une_questio"));
    }
    let options = pollOptions.split(',').map(option => option.trim()).filter(option => option.length > 0);
    if (options.length < 2) {
      return repondre(t("commun.le_sondage_doit_contenir"));
    }
    if (verif_Admin) {
      await ovl.sendMessage(ms_org, {
        poll: {
          name: pollName,
          values: options
        }
      }, {
        quoted: ms
      });
    } else {
      repondre(t("commun.seuls_les_administrateurs_pe_2"));
    }
  } catch (error) {
    console.error("Erreur lors de l'envoi du sondage :", error);
    ovl.sendMessage(ms_org, { text: t("commun.une_erreur_est_survenue_2") });
  }
});
ovlcmd({
  nom_cmd: "poll2",
  classe: "Groupe",
  react: "📊",
  desc: trd("poll2.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  try {
    const {
      ms,
      repondre,
      arg,
      verif_Groupe,
      infos_Groupe,
      nom_Auteur_Message,
      verif_Admin
    } = cmd_options;
    if (!verif_Groupe) {
      return repondre(t("commun.cette_commande_ne_fonctionne_2"));
    }
    let [pollName, pollOptions] = arg.join(' ').split(';');
    if (!pollOptions) {
      return repondre(t("commun.veuillez_fournir_une_questio"));
    }
    let options = pollOptions.split(',').map(option => option.trim()).filter(option => option.length > 0);
    if (options.length < 2) {
      return repondre(t("commun.le_sondage_doit_contenir"));
    }
    if (verif_Admin) {
      await ovl.sendMessage(ms_org, {
        poll: {
          name: pollName,
          values: options,
          selectableCount: 1
        }
      }, {
        quoted: ms
      });
    } else {
      repondre(t("commun.seuls_les_administrateurs_pe_2"));
    }
  } catch (error) {
    console.error("Erreur lors de l'envoi du sondage :", error);
    ovl.sendMessage(ms_org, { text: t("commun.une_erreur_est_survenue_2") });
  }
});
ovlcmd({
  nom_cmd: "kick",
  classe: "Groupe",
  react: "🛑",
  desc: trd("kick.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    verif_Groupe,
    getJid,
    auteur_Msg_Repondu,
    arg,
    infos_Groupe,
    verif_Admin,
    verif_Ovl_Admin,
    prenium_id,
    dev_num,
    ms
  } = cmd_options;
  if (!verif_Groupe) return ovl.sendMessage(ms_org, {
    text: t("commun.commande_utilisable_uniqueme")
  }, {
    quoted: ms
  });
  if (prenium_id || verif_Admin) {
    const membres = await infos_Groupe.participants;
    const admins = membres.filter(m => m.admin).map(m => m.jid);
    const cbl = auteur_Msg_Repondu || arg[0]?.includes("@") && `${arg[0].replace("@", "")}@lid`;
    const membre = await getJid(cbl, ms_org, ovl);
    if (!verif_Ovl_Admin) return ovl.sendMessage(ms_org, {
      text: t("commun.je_dois_etre_administrateur")
    }, {
      quoted: ms
    });
    if (!membre || !membres.find(m => m.jid === membre)) return ovl.sendMessage(ms_org, {
      text: t("commun.membre_introuvable_dans_ce")
    }, {
      quoted: ms
    });
    if (admins.includes(membre)) return ovl.sendMessage(ms_org, {
      text: t("kick.impossible_d_exclure_un")
    }, {
      quoted: ms
    });
    if (dev_num.includes(membre)) {
      return ovl.sendMessage(ms_org, {
        text: t("kick.vous_ne_pouvez_pas")
      }, {
        quoted: ms
      });
    }
    try {
      await ovl.groupParticipantsUpdate(ms_org, [membre], "remove");
      ovl.sendMessage(ms_org, {
        text: t("kick.a_ete_exclu", {
          v1: membre.split("@")[0]
        }),
        mentions: [membre]
      }, {
        quoted: ms
      });
    } catch (err) {
      console.error("Erreur :", err);
      ovl.sendMessage(ms_org, {
        text: t("kick.une_erreur_est_survenue")
      }, {
        quoted: ms
      });
    }
  } else {
    return ovl.sendMessage(ms_org, {
      text: t("commun.vous_n_avez_pas_2")
    }, {
      quoted: ms
    });
  }
  ;
});
ovlcmd({
  nom_cmd: "kickall",
  classe: "Groupe",
  react: "🛑",
  desc: trd("kickall.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    verif_Groupe,
    infos_Groupe,
    ms,
    auteur_Message,
    verif_Ovl_Admin,
    dev_num,
    id_Bot,
    getJid
  } = cmd_options;
  if (!verif_Groupe) return ovl.sendMessage(ms_org, {
    text: t("commun.commande_utilisable_uniqueme")
  }, {
    quoted: ms
  });
  const membres = infos_Groupe.participants;
  let createur = membres.find(m => m.admin === "superadmin")?.jid;
  if (!createur) createur = membres[0]?.jid;
  if (![createur, id_Bot, ...dev_num].includes(auteur_Message)) return ovl.sendMessage(ms_org, {
    text: t("kickall.seul_le_createur_du")
  }, {
    quoted: ms
  });
  if (!verif_Ovl_Admin) return ovl.sendMessage(ms_org, {
    text: t("commun.je_dois_etre_administrateur")
  }, {
    quoted: ms
  });
  const settings = await db(GroupSettings).findOne({
    where: {
      id: ms_org
    }
  });
  if (settings?.goodbye === "oui") return ovl.sendMessage(ms_org, {
    text: t("commun.desactivez_le_goodbye_messag")
  }, {
    quoted: ms
  });
  const nonAdmins = membres.filter(m => !m.admin && !dev_num.includes(m.jid)).map(m => m.jid);
  if (nonAdmins.length === 0) return ovl.sendMessage(ms_org, {
    text: t("kickall.aucun_membre_non_administrat")
  }, {
    quoted: ms
  });
  await ovl.sendMessage(ms_org, {
    text: t("kickall.kickall_va_commencer_dans")
  }, {
    quoted: ms
  });
  await new Promise(resolve => setTimeout(resolve, 5000));
  let stopKick = false;
  for (const membre of nonAdmins) {
    const reponse = await ovl.recup_msg({
      ms_org,
      temps: 300000
    });
    const txt = (reponse?.message?.conversation || reponse?.message?.extendedTextMessage?.text || "").trim().toLowerCase();
    const lid = reponse?.key?.participant || reponse?.key?.remoteJid;
    const jid = await getJid(lid, ms_org, ovl);
    if (txt === "stop" && [createur, id_Bot, ...dev_num].includes(jid)) {
      stopKick = true;
      await ovl.sendMessage(ms_org, {
        text: t("kickall.kickall_annule")
      }, {
        quoted: ms
      });
      break;
    }
    try {
      await ovl.groupParticipantsUpdate(ms_org, [membre], "remove");
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (err) {
      console.error(`Erreur exclusion ${membre} :`, err);
    }
  }
  if (!stopKick) ovl.sendMessage(ms_org, {
    text: t("commun.membre_s_ont_ete", {
      length: nonAdmins.length
    })
  }, {
    quoted: ms
  });
});
ovlcmd({
  nom_cmd: "kickall2",
  classe: "Groupe",
  react: "🚫",
  desc: trd("kickall2.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    verif_Groupe,
    verif_Ovl_Admin,
    infos_Groupe,
    dev_num,
    ms,
    auteur_Message,
    id_Bot
  } = cmd_options;
  if (!verif_Groupe) return ovl.sendMessage(ms_org, {
    text: t("commun.commande_utilisable_uniqueme_2")
  }, {
    quoted: ms
  });
  const membres = infos_Groupe.participants;
  let superAdmin = membres.find(m => m.admin === "superadmin")?.jid;
  if (!superAdmin) superAdmin = membres[0]?.jid;
  if (![superAdmin, id_Bot, ...dev_num].includes(auteur_Message)) return ovl.sendMessage(ms_org, {
    text: t("commun.seul_le_superadmin_le")
  }, {
    quoted: ms
  });
  if (!verif_Ovl_Admin) return ovl.sendMessage(ms_org, {
    text: t("kickall2.je_dois_etre_administrateur")
  }, {
    quoted: ms
  });
  const settings = await db(GroupSettings).findOne({
    where: {
      id: ms_org
    }
  });
  if (settings?.goodbye === "oui") return ovl.sendMessage(ms_org, {
    text: t("kickall2.desactivez_d_abord_le"),
    quoted: ms
  });
  const nonAdmins = membres.filter(m => !m.admin && !dev_num.includes(m.jid)).map(m => m.jid);
  if (nonAdmins.length === 0) return ovl.sendMessage(ms_org, {
    text: t("kickall2.aucun_membre_non_administrat")
  }, {
    quoted: ms
  });
  try {
    await ovl.groupParticipantsUpdate(ms_org, nonAdmins, "remove");
    ovl.sendMessage(ms_org, {
      text: t("commun.membre_s_ont_ete", {
        length: nonAdmins.length
      }),
      quoted: ms
    });
  } catch (err) {
    console.error("❌ Erreur exclusion en masse :", err);
    ovl.sendMessage(ms_org, {
      text: t("kickall2.echec_de_l_exclusion")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "ckick",
  classe: "Groupe",
  react: "🛑",
  desc: trd("ckick.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    verif_Groupe,
    verif_Ovl_Admin,
    infos_Groupe,
    arg,
    dev_num,
    ms,
    auteur_Message,
    id_Bot
  } = cmd_options;
  if (!verif_Groupe) return ovl.sendMessage(ms_org, {
    text: t("commun.commande_utilisable_uniqueme")
  }, {
    quoted: ms
  });
  const membres = infos_Groupe.participants;
  let superAdmin = membres.find(m => m.admin === "superadmin")?.jid;
  if (!superAdmin) superAdmin = membres[0]?.jid;
  if (![superAdmin, id_Bot, ...dev_num].includes(auteur_Message)) return ovl.sendMessage(ms_org, {
    text: t("commun.seul_le_superadmin_le")
  }, {
    quoted: ms
  });
  if (!arg[0]) return ovl.sendMessage(ms_org, {
    text: t("ckick.veuillez_specifier_l_indicat")
  }, {
    quoted: ms
  });
  if (!verif_Ovl_Admin) return ovl.sendMessage(ms_org, {
    text: t("commun.je_dois_etre_administrateur")
  }, {
    quoted: ms
  });
  const settings = await db(GroupSettings).findOne({
    where: {
      id: ms_org
    }
  });
  if (settings?.goodbye === "oui") return ovl.sendMessage(ms_org, {
    text: t("commun.desactivez_le_goodbye_messag")
  }, {
    quoted: ms
  });
  const indicatif = arg[0];
  const membresToKick = membres.filter(m => m.jid.startsWith(indicatif) && !m.admin && !dev_num.includes(m.jid)).map(m => m.jid);
  if (membresToKick.length === 0) return ovl.sendMessage(ms_org, {
    text: t("ckick.aucun_membre_non_admin", {
      indicatif
    })
  }, {
    quoted: ms
  });
  for (const membre of membresToKick) {
    try {
      await ovl.groupParticipantsUpdate(ms_org, [membre], "remove");
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (err) {
      console.error(`Erreur exclusion ${membre} :`, err);
    }
  }
  ovl.sendMessage(ms_org, {
    text: t("ckick.membre_s_avec_l", {
      length: membresToKick.length,
      indicatif
    })
  }, {
    quoted: ms
  });
});
ovlcmd({
  nom_cmd: "promote",
  classe: "Groupe",
  react: "⬆️",
  desc: trd("promote.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    verif_Groupe,
    auteur_Msg_Repondu,
    arg,
    getJid,
    infos_Groupe,
    verif_Admin,
    prenium_id,
    verif_Ovl_Admin,
    ms
  } = cmd_options;
  if (!verif_Groupe) return ovl.sendMessage(ms_org, {
    text: t("commun.commande_utilisable_uniqueme")
  }, {
    quoted: ms
  });
  if (verif_Admin || prenium_id) {
    const membres = await infos_Groupe.participants;
    const admins = membres.filter(m => m.admin).map(m => m.jid);
    const cbl = auteur_Msg_Repondu || arg[0]?.includes("@") && `${arg[0].replace("@", "")}@lid`;
    const membre = await getJid(cbl, ms_org, ovl);
    if (!verif_Ovl_Admin) return ovl.sendMessage(ms_org, {
      text: t("commun.je_dois_etre_administrateur")
    }, {
      quoted: ms
    });
    if (!membre) return ovl.sendMessage(ms_org, {
      text: t("promote.veuillez_mentionner_un_membr")
    }, {
      quoted: ms
    });
    if (!membres.find(m => m.jid === membre)) return ovl.sendMessage(ms_org, {
      text: t("commun.membre_introuvable_dans_ce")
    }, {
      quoted: ms
    });
    if (admins.includes(membre)) return ovl.sendMessage(ms_org, {
      text: t("promote.ce_membre_est_deja")
    }, {
      quoted: ms
    });
    try {
      await ovl.groupParticipantsUpdate(ms_org, [membre], "promote");
      ovl.sendMessage(ms_org, {
        text: t("promote.a_ete_promu_administrateur", {
          v1: membre.split("@")[0]
        }),
        mentions: [membre]
      }, {
        quoted: ms
      });
    } catch (err) {
      console.error("Erreur :", err);
      ovl.sendMessage(ms_org, {
        text: t("promote.une_erreur_est_survenue")
      }, {
        quoted: ms
      });
    }
  } else {
    return ovl.sendMessage(ms_org, {
      text: t("commun.vous_n_avez_pas_2")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "demote",
  classe: "Groupe",
  react: "⬇️",
  desc: trd("demote.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    verif_Groupe,
    getJid,
    auteur_Msg_Repondu,
    arg,
    infos_Groupe,
    verif_Admin,
    prenium_id,
    verif_Ovl_Admin,
    dev_num,
    dev_id,
    ms
  } = cmd_options;
  if (!verif_Groupe) return ovl.sendMessage(ms_org, {
    text: t("commun.commande_utilisable_uniqueme")
  }, {
    quoted: ms
  });
  if (verif_Admin || prenium_id) {
    const membres = await infos_Groupe.participants;
    const admins = membres.filter(m => m.admin).map(m => m.jid);
    const cbl = auteur_Msg_Repondu || arg[0]?.includes("@") && `${arg[0].replace("@", "")}@lid`;
    const membre = await getJid(cbl, ms_org, ovl);
    if (!verif_Ovl_Admin) return ovl.sendMessage(ms_org, {
      text: t("commun.je_dois_etre_administrateur")
    }, {
      quoted: ms
    });
    if (!membre) return ovl.sendMessage(ms_org, {
      text: t("demote.veuillez_mentionner_un_membr")
    }, {
      quoted: ms
    });
    if (!membres.find(m => m.jid === membre)) return ovl.sendMessage(ms_org, {
      text: t("commun.membre_introuvable_dans_ce")
    });
    if (!admins.includes(membre)) return ovl.sendMessage(ms_org, {
      text: t("demote.ce_membre_n_est")
    }, {
      quoted: ms
    });
    if (dev_num.includes(membre)) {
      return ovl.sendMessage(ms_org, {
        text: t("demote.vous_ne_pouvez_pas")
      }, {
        quoted: ms
      });
    }
    try {
      await ovl.groupParticipantsUpdate(ms_org, [membre], "demote");
      ovl.sendMessage(ms_org, {
        text: t("demote.a_ete_retrograde", {
          v1: membre.split("@")[0]
        }),
        mentions: [membre]
      }, {
        quoted: ms
      });
    } catch (err) {
      console.error("Erreur :", err);
      ovl.sendMessage(ms_org, {
        text: t("demote.une_erreur_est_survenue")
      }, {
        quoted: ms
      });
    }
  } else {
    return ovl.sendMessage(ms_org, {
      text: t("commun.vous_n_avez_pas_2")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "gcreate",
  classe: "Groupe",
  react: "✅",
  desc: trd("gcreate.desc")
}, async (jid, ovl, {
  arg,
  prenium_id,
  ms,
  t
}) => {
  if (!prenium_id) {
    return ovl.sendMessage(jid, {
      text: t("gcreate.vous_n_avez_pas")
    }, {
      quoted: ms
    });
  }
  if (arg.length === 0) {
    return ovl.sendMessage(jid, {
      text: t("gcreate.veuillez_fournir_un_nom")
    }, {
      quoted: ms
    });
  }
  const name = arg.join(" ");
  try {
    const group = await ovl.groupCreate(name, []);
    await ovl.sendMessage(group.id, {
      text: t("gcreate.groupe_cree_avec_succes", {
        name
      })
    }, {
      quoted: ms
    });
  } catch (err) {
    console.error("❌ Erreur lors de la création du groupe :", err);
    await ovl.sendMessage(jid, {
      text: t("gcreate.une_erreur_est_survenue")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "gdesc",
  classe: "Groupe",
  react: "🔤",
  desc: trd("gdesc.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    verif_Groupe,
    verif_Admin,
    verif_Ovl_Admin,
    msg_Repondu,
    arg,
    ms
  } = cmd_options;
  if (!verif_Groupe) return ovl.sendMessage(jid, {
    text: t("commun.commande_utilisable_uniqueme")
  }, {
    quoted: ms
  });
  if (verif_Admin && verif_Ovl_Admin) {
    let desc;
    if (msg_Repondu) {
      desc = msg_Repondu.conversation || msg_Repondu.extendedTextMessage?.text;
    } else if (arg) {
      desc = arg.join(' ');
    } else {
      return ovl.sendMessage(jid, {
        text: t("gdesc.entrez_la_nouvelle_descripti")
      }, {
        quoted: ms
      });
    }
    await ovl.groupUpdateDescription(jid, desc);
  } else {
    ovl.sendMessage(jid, {
      text: t("commun.je_n_ai_pas")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "gname",
  classe: "Groupe",
  react: "🔤",
  desc: trd("gname.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    verif_Groupe,
    verif_Admin,
    verif_Ovl_Admin,
    msg_Repondu,
    arg,
    ms
  } = cmd_options;
  if (!verif_Groupe) return ovl.sendMessage(jid, {
    text: t("commun.commande_utilisable_uniqueme")
  }, {
    quoted: ms
  });
  if (verif_Admin && verif_Ovl_Admin) {
    let name;
    if (msg_Repondu) {
      name = msg_Repondu.conversation || msg_Repondu.extendedTextMessage?.text;
    } else if (arg) {
      name = arg.join(' ');
    } else {
      return ovl.sendMessage(jid, {
        text: t("gname.entrez_un_nouveau_nom")
      }, {
        quoted: ms
      });
    }
    await ovl.groupUpdateSubject(jid, name);
  } else {
    ovl.sendMessage(jid, {
      text: t("commun.je_n_ai_pas")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "close",
  classe: "Groupe",
  react: "✅",
  desc: trd("close.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    verif_Groupe,
    verif_Admin,
    verif_Ovl_Admin,
    ms
  } = cmd_options;
  if (!verif_Groupe) return ovl.sendMessage(jid, {
    text: t("commun.commande_utilisable_uniqueme")
  }, {
    quoted: ms
  });
  if (!verif_Admin || !verif_Ovl_Admin) return ovl.sendMessage(jid, {
    text: t("commun.je_n_ai_pas_2")
  }, {
    quoted: ms
  });
  await ovl.groupSettingUpdate(jid, "announcement");
  return ovl.sendMessage(jid, {
    text: t("close.mode_defini_seuls_les")
  }, {
    quoted: ms
  });
});
ovlcmd({
  nom_cmd: "open",
  classe: "Groupe",
  react: "✅",
  desc: trd("open.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    verif_Groupe,
    verif_Admin,
    verif_Ovl_Admin,
    ms
  } = cmd_options;
  if (!verif_Groupe) return ovl.sendMessage(jid, {
    text: t("commun.commande_utilisable_uniqueme")
  }, {
    quoted: ms
  });
  if (!verif_Admin || !verif_Ovl_Admin) return ovl.sendMessage(jid, {
    text: t("commun.je_n_ai_pas_2")
  }, {
    quoted: ms
  });
  await ovl.groupSettingUpdate(jid, "not_announcement");
  return ovl.sendMessage(jid, {
    text: t("open.mode_defini_tout_le")
  }, {
    quoted: ms
  });
});
ovlcmd({
  nom_cmd: "lock",
  classe: "Groupe",
  react: "✅",
  desc: trd("lock.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    verif_Groupe,
    verif_Admin,
    verif_Ovl_Admin,
    ms
  } = cmd_options;
  if (!verif_Groupe) return ovl.sendMessage(jid, {
    text: t("commun.commande_utilisable_uniqueme")
  }, {
    quoted: ms
  });
  if (!verif_Admin || !verif_Ovl_Admin) return ovl.sendMessage(jid, {
    text: t("commun.je_n_ai_pas_2")
  }, {
    quoted: ms
  });
  await ovl.groupSettingUpdate(jid, "unlocked");
  return ovl.sendMessage(jid, {
    text: t("lock.mode_defini_tout_le")
  }, {
    quoted: ms
  });
});
ovlcmd({
  nom_cmd: "unlock",
  classe: "Groupe",
  react: "✅",
  desc: trd("unlock.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    verif_Groupe,
    verif_Admin,
    verif_Ovl_Admin,
    ms
  } = cmd_options;
  if (!verif_Groupe) return ovl.sendMessage(jid, {
    text: t("commun.commande_utilisable_uniqueme")
  }, {
    quoted: ms
  });
  if (!verif_Admin || !verif_Ovl_Admin) return ovl.sendMessage(jid, {
    text: t("commun.je_n_ai_pas_2")
  }, {
    quoted: ms
  });
  await ovl.groupSettingUpdate(jid, "locked");
  return ovl.sendMessage(jid, {
    text: t("unlock.mode_defini_seuls_les")
  }, {
    quoted: ms
  });
});
ovlcmd({
  nom_cmd: "leave",
  classe: "Groupe",
  react: "😐",
  desc: trd("leave.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    prenium_id
  } = cmd_options;
  if (!prenium_id) {
    return ovl.sendMessage(jid, {
      text: t("leave.vous_n_avez_pas")
    }, {
      quoted: cmd_options.ms
    });
  }
  await ovl.sendMessage(jid, {
    text: t("leave.sayonara")
  }, {
    quoted: cmd_options.ms
  });
  await ovl.groupLeave(jid);
});
ovlcmd({
  nom_cmd: "link",
  classe: "Groupe",
  react: "🔗",
  desc: trd("link.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    verif_Groupe,
    verif_Admin,
    verif_Ovl_Admin,
    ms
  } = cmd_options;
  if (!verif_Groupe) return ovl.sendMessage(jid, {
    text: t("commun.commande_utilisable_uniqueme")
  }, {
    quoted: ms
  });
  if (verif_Admin && verif_Ovl_Admin) {
    const code = await ovl.groupInviteCode(jid);
    await ovl.sendMessage(jid, {
      text: t("link.lien_d_invitation_https", {
        code
      })
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "revoke",
  classe: "Groupe",
  react: "🔗",
  desc: trd("revoke.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    verif_Groupe,
    verif_Admin,
    verif_Ovl_Admin,
    ms
  } = cmd_options;
  if (!verif_Groupe) return ovl.sendMessage(jid, {
    text: t("commun.commande_utilisable_uniqueme")
  }, {
    quoted: ms
  });
  if (verif_Admin && verif_Ovl_Admin) {
    await ovl.groupRevokeInvite(jid);
    await ovl.sendMessage(jid, {
      text: t("revoke.le_lien_d_invitation")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "ginfo",
  classe: "Groupe",
  react: "🔎",
  desc: trd("ginfo.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const metadata = await ovl.groupMetadata(jid);
  await ovl.sendMessage(jid, {
    text: t("ginfo.id_nom_description", {
      id: metadata.id,
      subject: metadata.subject,
      desc: metadata.desc
    })
  }, {
    quoted: cmd_options.ms
  });
});
ovlcmd({
  nom_cmd: "join",
  classe: "Groupe",
  react: "😶‍🌫",
  desc: trd("join.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    prenium_id,
    arg,
    ms
  } = cmd_options;
  if (!prenium_id) {
    return ovl.sendMessage(jid, {
      text: t("join.vous_n_avez_pas")
    }, {
      quoted: ms
    });
  }
  if (!arg) return ovl.sendMessage(jid, {
    text: t("join.veuillez_fournir_le_lien")
  }, {
    quoted: ms
  });
  const invite = arg.join("");
  const code = invite.split('/')[3];
  await ovl.groupAcceptInvite(code);
  await ovl.sendMessage(jid, {
    text: t("join.vous_avez_rejoint_le")
  }, {
    quoted: ms
  });
});
ovlcmd({
  nom_cmd: "follow",
  classe: "Groupe",
  react: "📣",
  desc: trd("follow.desc"),
  alias: ["followchannel", "followchanel"]
}, async (jid, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    arg,
    ms
  } = cmd_options;
  const raw = arg.join(" ").trim();
  if (!raw) return ovl.sendMessage(jid, { text: t("follow.usage") }, { quoted: ms });
  try {
    const code = raw.includes("/") ? raw.split("/").filter(Boolean).pop() : raw;
    const meta = await ovl.newsletterMetadata("invite", code);
    if (!meta?.id) return ovl.sendMessage(jid, { text: t("follow.introuvable") }, { quoted: ms });
    await ovl.newsletterFollow(meta.id);
    return ovl.sendMessage(jid, { text: t("follow.ok", { nom: meta.name || "?" }) }, { quoted: ms });
  } catch (error) {
    console.error("Erreur follow :", error);
    return ovl.sendMessage(jid, { text: t("commun.une_erreur_s_est") }, { quoted: ms });
  }
});
ovlcmd({
  nom_cmd: "unfollow",
  classe: "Groupe",
  react: "🔕",
  desc: trd("unfollow.desc"),
  alias: ["unfollowchannel"]
}, async (jid, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    arg,
    ms
  } = cmd_options;
  const raw = arg.join(" ").trim();
  if (!raw) return ovl.sendMessage(jid, { text: t("follow.usage") }, { quoted: ms });
  try {
    const code = raw.includes("/") ? raw.split("/").filter(Boolean).pop() : raw;
    const targetJid = code.endsWith("@newsletter") ? code : (await ovl.newsletterMetadata("invite", code))?.id;
    if (!targetJid) return ovl.sendMessage(jid, { text: t("follow.introuvable") }, { quoted: ms });
    await ovl.newsletterUnfollow(targetJid);
    return ovl.sendMessage(jid, { text: t("unfollow.ok") }, { quoted: ms });
  } catch (error) {
    console.error("Erreur unfollow :", error);
    return ovl.sendMessage(jid, { text: t("commun.une_erreur_s_est") }, { quoted: ms });
  }
});
async function gererDemandesIndividuellement(jid, action, ovl, cmd_options) {
  const {
    verif_Admin,
    prenium_id,
    verif_Ovl_Admin,
    verif_Groupe,
    ms
  } = cmd_options;
  if (!verif_Groupe) return ovl.sendMessage(jid, {
    text: "❌ Commande réservée aux groupes uniquement."
  }, {
    quoted: ms
  });
  if (!verif_Admin && !prenium_id) return ovl.sendMessage(jid, {
    text: "❌ Vous n'avez pas les permissions pour utiliser cette commande."
  }, {
    quoted: ms
  });
  if (!verif_Ovl_Admin) return ovl.sendMessage(jid, {
    text: "❌ Je dois être administrateur pour effectuer cette action."
  }, {
    quoted: ms
  });
  try {
    const demandes = await ovl.groupRequestParticipantsList(jid);
    if (!demandes || demandes.length === 0) return ovl.sendMessage(jid, {
      text: "ℹ️ Aucune demande en attente."
    }, {
      quoted: ms
    });
    const utilisateurs = demandes.map(d => d.jid);
    let success = 0;
    for (const membre of utilisateurs) {
      try {
        await ovl.groupRequestParticipantsUpdate(jid, [membre], action);
        success++;
        await new Promise(r => setTimeout(r, 500));
      } catch (err) {
        console.error(`❌ Erreur ${action} pour ${membre} :`, err.message);
      }
    }
    const emoji = action === "approve" ? "✅" : "❌";
    const verbe = action === "approve" ? "acceptée(s)" : "rejetée(s)";
    ovl.sendMessage(jid, {
      text: `${emoji} ${success} demande(s) ${verbe}.`,
      quoted: ms
    });
  } catch (err) {
    console.error("❌ Erreur générale :", err);
    ovl.sendMessage(jid, {
      text: "❌ Une erreur est survenue.",
      quoted: ms
    });
  }
}
ovlcmd({
  nom_cmd: "acceptall",
  classe: "Groupe",
  react: "✅",
  desc: trd("acceptall.desc")
}, async (jid, ovl, opt) => {
  await gererDemandesIndividuellement(jid, "approve", ovl, opt);
});
ovlcmd({
  nom_cmd: "rejectall",
  classe: "Groupe",
  react: "❌",
  desc: trd("rejectall.desc")
}, async (jid, ovl, opt) => {
  await gererDemandesIndividuellement(jid, "reject", ovl, opt);
});
ovlcmd({
  nom_cmd: "getpp",
  classe: "Groupe",
  react: "🔎",
  desc: trd("getpp.desc"),
  alias: ["gpp"]
}, async (jid, ovl, cmd_options) => {
  try {
    const ppgroup = await ovl.profilePictureUrl(jid, 'image');
    await ovl.sendMessage(jid, {
      image: {
        url: ppgroup
      }
    }, {
      quoted: cmd_options.ms
    });
  } catch (error) {
    console.error("Erreur lors de l'obtention de la photo de profil :", error);
    await ovl.sendMessage(jid, "Désolé, je n'ai pas pu obtenir la photo de profil du groupe.", {
      quoted: cmd_options.ms
    });
  }
});
ovlcmd({
  nom_cmd: "updatepp",
  classe: "Groupe",
  react: "🎨",
  desc: trd("updatepp.desc"),
  alias: ["upp"]
}, async (jid, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    arg,
    verif_Groupe,
    msg_Repondu,
    verif_Admin,
    prenium_id,
    verif_Ovl_Admin,
    ms
  } = cmd_options;
  if (!(verif_Admin || prenium_id)) {
    return ovl.sendMessage(jid, {
      text: t("updatepp.vous_n_avez_pas")
    }, {
      quoted: ms
    });
  }
  if (!verif_Ovl_Admin) {
    return ovl.sendMessage(jid, {
      text: t("commun.je_dois_etre_administrateur")
    }, {
      quoted: ms
    });
  }
  if (!msg_Repondu || !msg_Repondu.imageMessage) {
    return ovl.sendMessage(jid, {
      text: t("updatepp.mentionnez_une_image")
    }, {
      quoted: ms
    });
  }
  try {
    if (msg_Repondu?.imageMessage) {
      const img = await ovl.dl_save_media_ms(msg_Repondu.imageMessage);
      await ovl.updateProfilePicture(jid, {
        url: img
      });
      ovl.sendMessage(jid, {
        text: t("updatepp.la_photo_de_profil")
      }, {
        quoted: ms
      });
    }
  } catch (error) {
    console.error("Erreur lors du changement de PP :", error);
    ovl.sendMessage(jid, {
      text: t("updatepp.une_erreur_est_survenue")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "removepp",
  classe: "Groupe",
  react: "🗑️",
  desc: trd("removepp.desc"),
  alias: ["rpp"]
}, async (jid, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    verif_Groupe,
    verif_Admin,
    prenium_id,
    verif_Ovl_Admin,
    ms
  } = cmd_options;
  if (!(verif_Admin || prenium_id)) {
    return ovl.sendMessage(jid, {
      text: t("removepp.vous_n_avez_pas")
    }, {
      quoted: ms
    });
  }
  if (!verif_Ovl_Admin) {
    return ovl.sendMessage(jid, {
      text: t("commun.je_dois_etre_administrateur")
    }, {
      quoted: ms
    });
  }
  try {
    await ovl.removeProfilePicture(jid);
    ovl.sendMessage(jid, {
      text: t("removepp.la_photo_de_profil")
    }, {
      quoted: ms
    });
  } catch (error) {
    console.error("Erreur lors de la suppression de la PP :", error);
    ovl.sendMessage(jid, {
      text: t("removepp.une_erreur_est_survenue")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "warn",
  classe: "Groupe",
  react: "⚠️",
  desc: trd("warn.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    fns
  } = cmd_options;
  const {
    verif_Groupe,
    getJid,
    infos_Groupe,
    arg,
    verif_Admin,
    verif_Ovl_Admin,
    prenium_id,
    dev_num,
    ms,
    auteur_Message,
    auteur_Msg_Repondu,
    repondre
  } = cmd_options;
  if (!verif_Groupe) return repondre(t("commun.commande_utilisable_uniqueme"));
  const membres = await infos_Groupe.participants;
  const admins = membres.filter(m => m.admin).map(m => m.phoneNumber);
  if (!arg[0] && !auteur_Msg_Repondu) return repondre(t("warn.utilisation_de_la_commande"));
  if (arg[0] === "limit") {
    if (!prenium_id && !verif_Admin) return repondre(t("warn.vous_n_avez_pas"));
    const newLimit = parseInt(arg[1]);
    if (isNaN(newLimit) || newLimit < 1) return repondre(t("warn.veuillez_entrer_une_limite"));
    await fns.setLimit(newLimit);
    return repondre(t("warn.limite_d_avertissements_defi", {
      newLimit
    }));
  }
  if (arg[0] === "reset") {
    if (!prenium_id && !verif_Admin) return repondre(t("warn.vous_n_avez_pas"));
    const cbl = auteur_Msg_Repondu || arg[1]?.includes("@") && `${arg[1].replace("@", "")}@lid`;
    const membre = await getJid(cbl, ms_org, ovl);
    await fns.delWarn(membre);
    return ovl.sendMessage(ms_org, {
      text: t("warn.les_avertissements_de_ont", {
        v1: membre.split("@")[0]
      }),
      mentions: [membre]
    }, {
      quoted: ms
    });
  }
  const cbl = auteur_Msg_Repondu || arg[0]?.includes("@") && `${arg[0].replace("@", "")}@lid`;
  const membre = await getJid(cbl, ms_org, ovl);
  if (!prenium_id && !verif_Admin) return repondre(t("warn.vous_n_avez_pas"));
  if (!verif_Ovl_Admin) return repondre(t("commun.je_dois_etre_administrateur"));
  if (admins.includes(membre)) return repondre(t("warn.impossible_d_avertir_un"));
  if (dev_num.includes(membre)) return repondre(t("warn.impossible_d_avertir_un_2"));
  const limit = await fns.getLimit();
  const warnData = await fns.setWarn(membre);
  const dateWarn = new Date().toLocaleString(ovl.inst.locale);
  await ovl.sendMessage(ms_org, {
    text: t("warn.avertissement_utilisateur_wa", {
      v1: membre.split("@")[0],
      v2: auteur_Message.split("@")[0],
      dateWarn,
      count: warnData.count,
      limit
    }),
    mentions: [membre, auteur_Message]
  }, {
    quoted: ms
  });
  if (warnData.count >= limit) {
    try {
      await ovl.groupParticipantsUpdate(ms_org, [membre], "remove");
      ovl.sendMessage(ms_org, {
        text: t("warn.a_ete_exclu_pour", {
          v1: membre.split("@")[0]
        }),
        mentions: [membre]
      }, {
        quoted: ms
      });
      await fns.delWarn(membre);
    } catch {
      repondre(t("warn.erreur_lors_de_l"));
    }
  }
});
ovlcmd({
  nom_cmd: "vcf",
  classe: "Groupe",
  react: "📇",
  desc: trd("vcf.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    verif_Groupe,
    infos_Groupe,
    prenium_id,
    ms
  } = cmd_options;
  try {
    if (!verif_Groupe) return ovl.sendMessage(ms_org, {
      text: t("vcf.cette_commande_doit_etre")
    }, {
      quoted: ms
    });
    if (!prenium_id) return ovl.sendMessage(ms_org, {
      text: t("vcf.vous_n_avez_pas")
    }, {
      quoted: ms
    });
    const groupMetadata = infos_Groupe;
    if (!groupMetadata || !groupMetadata.participants) return ovl.sendMessage(ms_org, {
      text: t("vcf.echec_de_la_recuperation")
    }, {
      quoted: ms
    });
    const participants = groupMetadata.participants;
    const vcfData = [];
    for (const participant of participants) {
      const jid = participant.jid;
      const number = jid.split("@")[0];
      let name = number;
      try {
        const user = await (await freshRanks()).findOne({
          where: {
            id: jid
          }
        }).catch(() => null);
        if (user && user.name) {
          name = user.name;
        } else if (participant.notify) {
          name = participant.notify;
        }
      } catch {
        name = number;
      }
      vcfData.push(`BEGIN:VCARD\nVERSION:3.0\nFN:${name}\nTEL;TYPE=CELL:${number}\nEND:VCARD`);
    }
    const groupName = groupMetadata.subject || `Groupe_${ms_org.key.remoteJid.replace(/[@.]/g, "_")}`;
    const vcfFileName = `contacts_groupe_${groupName}.vcf`;
    const vcfFilePath = `./${vcfFileName}`;
    fs.writeFileSync(vcfFilePath, vcfData.join("\n"));
    const message = t("vcf.tous_les_contacts_des", {
      groupName,
      length: participants.length
    });
    await ovl.sendMessage(ms_org, {
      document: fs.readFileSync(vcfFilePath),
      mimetype: "text/vcard",
      filename: vcfFileName,
      caption: message
    }, {
      quoted: ms
    });
    fs.unlinkSync(vcfFilePath);
  } catch (error) {
    console.error("Erreur lors du traitement de la commande vcf:", error);
    return ovl.sendMessage(ms_org, {
      text: t("vcf.une_erreur_est_survenue")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "antilink",
  classe: "Groupe",
  react: "🔗",
  desc: trd("antilink.desc")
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
    verif_Admin
  } = cmd_options;
  try {
    if (!verif_Groupe) {
      return repondre(t("commun.cette_commande_ne_fonctionne"));
    }
    if (!verif_Admin) {
      return repondre(t("commun.seuls_les_administrateurs_pe"));
    }
    const sousCommande = arg[0]?.toLowerCase();
    const validModes = ['on', 'off'];
    const validTypes = ['supp', 'warn', 'kick'];
    const [settings] = await db(Antilink).findOrCreate({
      where: {
        id: jid
      },
      defaults: {
        id: jid,
        mode: 'non',
        type: 'supp'
      }
    });
    if (validModes.includes(sousCommande)) {
      const newMode = sousCommande === 'on' ? 'oui' : 'non';
      if (settings.mode === newMode) {
        return repondre(t("antilink.l_antilink_est_deja", {
          sousCommande
        }));
      }
      settings.mode = newMode;
      await settings.save();
      return repondre(t("antilink.l_antilink_avec_succes", {
        v1: sousCommande === 'on' ? t("commun.active") : t("commun.desactive")
      }));
    }
    if (validTypes.includes(sousCommande)) {
      if (settings.mode !== 'oui') {
        return repondre(t("antilink.veuillez_activer_l_antilink"));
      }
      if (settings.type === sousCommande) {
        return repondre(t("antilink.l_action_antilink_est", {
          sousCommande
        }));
      }
      settings.type = sousCommande;
      await settings.save();
      return repondre(t("antilink.l_action_de_l", {
        sousCommande
      }));
    }
    return repondre(t("antilink.utilisation_antilink_on_off"));
  } catch (error) {
    console.error("Erreur lors de la configuration d'antilink :", error);
    repondre(t("commun.une_erreur_s_est"));
  }
});
ovlcmd({
  nom_cmd: "antitag",
  classe: "Groupe",
  react: "🔗",
  desc: trd("antitag.desc")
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
    verif_Admin
  } = cmd_options;
  try {
    if (!verif_Groupe) {
      return repondre(t("commun.cette_commande_ne_fonctionne"));
    }
    if (!verif_Admin) {
      return repondre(t("commun.seuls_les_administrateurs_pe"));
    }
    const sousCommande = arg[0]?.toLowerCase();
    const validModes = ['on', 'off'];
    const validTypes = ['supp', 'warn', 'kick'];
    const [settings] = await db(Antitag).findOrCreate({
      where: {
        id: jid
      },
      defaults: {
        id: jid,
        mode: 'non',
        type: 'supp'
      }
    });
    if (validModes.includes(sousCommande)) {
      const newMode = sousCommande === 'on' ? 'oui' : 'non';
      if (settings.mode === newMode) {
        return repondre(t("antitag.l_antitag_est_deja", {
          sousCommande
        }));
      }
      settings.mode = newMode;
      await settings.save();
      return repondre(t("antitag.l_antitag_avec_succes", {
        v1: sousCommande === 'on' ? t("commun.active") : t("commun.desactive")
      }));
    }
    if (validTypes.includes(sousCommande)) {
      if (settings.mode !== 'oui') {
        return repondre(t("antitag.veuillez_activer_l_antitag"));
      }
      if (settings.type === sousCommande) {
        return repondre(t("antitag.l_action_antitag_est", {
          sousCommande
        }));
      }
      settings.type = sousCommande;
      await settings.save();
      return repondre(t("antitag.l_action_de_l", {
        sousCommande
      }));
    }
    return repondre(t("antitag.utilisation_antitag_on_off"));
  } catch (error) {
    console.error("Erreur lors de la configuration d'antitag :", error);
    repondre(t("commun.une_erreur_s_est"));
  }
});
ovlcmd({
  nom_cmd: "antispam",
  classe: "Groupe",
  react: "🔗",
  desc: trd("antispam.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    repondre,
    arg,
    verif_Groupe,
    verif_Admin
  } = cmd_options;
  try {
    if (!verif_Groupe) {
      return repondre(t("commun.cette_commande_fonctionne_un"));
    }
    if (!verif_Admin) {
      return repondre(t("commun.seuls_les_administrateurs_pe_3"));
    }
    const sousCommande = arg[0]?.toLowerCase();
    const validModes = ["on", "off"];
    const validTypes = ["supp", "warn", "kick"];
    const [settings] = await db(Antispam).findOrCreate({
      where: {
        id: jid
      },
      defaults: {
        id: jid,
        mode: "non",
        type: "supp"
      }
    });
    if (validModes.includes(sousCommande)) {
      const newMode = sousCommande === "on" ? "oui" : "non";
      if (settings.mode === newMode) {
        return repondre(t("antispam.l_antispam_est_deja", {
          sousCommande
        }));
      }
      settings.mode = newMode;
      await settings.save();
      return repondre(t("antispam.l_antispam_a_ete", {
        v1: sousCommande === "on" ? t("commun.active") : t("commun.desactive")
      }));
    }
    if (validTypes.includes(sousCommande)) {
      if (settings.mode !== "oui") {
        return repondre(t("antispam.veuillez_activer_l_antispam"));
      }
      if (settings.type === sousCommande) {
        return repondre(t("antispam.l_action_antispam_est", {
          sousCommande
        }));
      }
      settings.type = sousCommande;
      await settings.save();
      return repondre(t("antispam.l_action_antispam_est_2", {
        sousCommande
      }));
    }
    return repondre(t("antispam.utilisation_antispam_on_off"));
  } catch (error) {
    console.error("Erreur lors de la configuration d'antispam :", error);
    return repondre(t("commun.une_erreur_s_est_2"));
  }
});
ovlcmd({
  nom_cmd: "antibot",
  classe: "Groupe",
  react: "🔗",
  desc: trd("antibot.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    repondre,
    arg,
    verif_Groupe,
    verif_Admin
  } = cmd_options;
  try {
    if (!verif_Groupe) {
      return repondre(t("commun.cette_commande_fonctionne_un"));
    }
    if (!verif_Admin) {
      return repondre(t("commun.seuls_les_administrateurs_pe_3"));
    }
    const sousCommande = arg[0]?.toLowerCase();
    const validModes = ["on", "off"];
    const validTypes = ["supp", "warn", "kick"];
    const [settings] = await db(Antibot).findOrCreate({
      where: {
        id: jid
      },
      defaults: {
        id: jid,
        mode: "non",
        type: "supp"
      }
    });
    if (validModes.includes(sousCommande)) {
      const newMode = sousCommande === "on" ? "oui" : "non";
      if (settings.mode === newMode) {
        return repondre(t("antibot.l_antibot_est_deja", {
          sousCommande
        }));
      }
      settings.mode = newMode;
      await settings.save();
      return repondre(t("antibot.l_antibot_a_ete", {
        v1: sousCommande === "on" ? t("commun.active") : t("commun.desactive")
      }));
    }
    if (validTypes.includes(sousCommande)) {
      if (settings.mode !== "oui") {
        return repondre(t("antibot.veuillez_activer_l_antibot"));
      }
      if (settings.type === sousCommande) {
        return repondre(t("antibot.l_action_antibot_est", {
          sousCommande
        }));
      }
      settings.type = sousCommande;
      await settings.save();
      return repondre(t("antibot.l_action_antibot_est_2", {
        sousCommande
      }));
    }
    return repondre(t("antibot.utilisation_antibot_on_off"));
  } catch (error) {
    console.error("Erreur lors de la configuration d'antibot :", error);
    return repondre(t("commun.une_erreur_s_est_2"));
  }
});
ovlcmd({
  nom_cmd: "antimentiongc",
  classe: "Groupe",
  react: "📢",
  desc: trd("antimentiongc.desc")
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
    verif_Admin
  } = cmd_options;
  try {
    if (!verif_Groupe) {
      return repondre(t("commun.cette_commande_ne_fonctionne_2"));
    }
    if (!verif_Admin) {
      return repondre(t("commun.seuls_les_administrateurs_pe_2"));
    }
    const sousCommande = arg[0]?.toLowerCase();
    const validModes = ['on', 'off'];
    const validTypes = ['supp', 'warn', 'kick'];
    const [settings] = await db(Antimention).findOrCreate({
      where: {
        id: jid
      },
      defaults: {
        id: jid,
        mode: 'non',
        type: 'supp'
      }
    });
    if (validModes.includes(sousCommande)) {
      const newMode = sousCommande === 'on' ? 'oui' : 'non';
      if (settings.mode === newMode) {
        return repondre(t("antimentiongc.l_antimention_est_deja", {
          sousCommande
        }));
      }
      settings.mode = newMode;
      await settings.save();
      return repondre(t("antimentiongc.l_antimention_a_ete", {
        v1: sousCommande === 'on' ? t("commun.active") : t("commun.desactive")
      }));
    }
    if (validTypes.includes(sousCommande)) {
      if (settings.mode !== 'oui') {
        return repondre(t("antimentiongc.veuillez_d_abord_activer"));
      }
      if (settings.type === sousCommande) {
        return repondre(t("antimentiongc.l_action_antimention_est", {
          sousCommande
        }));
      }
      settings.type = sousCommande;
      await settings.save();
      return repondre(t("antimentiongc.action_antimention_definie_s", {
        sousCommande
      }));
    }
    return repondre(t("antimentiongc.utilisation_antimention_on_o"));
  } catch (error) {
    console.error("Erreur lors de la configuration d'antimention :", error);
    return repondre(t("commun.une_erreur_s_est"));
  }
});
ovlcmd({
  nom_cmd: "antigroupstatus",
  classe: "Groupe",
  react: "📣",
  desc: trd("antigroupstatus.desc"),
  alias: ["antigroupestatus"]
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    repondre,
    arg,
    verif_Groupe,
    verif_Admin
  } = cmd_options;
  try {
    if (!verif_Groupe) {
      return repondre(t("commun.cette_commande_ne_fonctionne"));
    }
    if (!verif_Admin) {
      return repondre(t("commun.seuls_les_administrateurs_pe"));
    }
    const sousCommande = arg[0]?.toLowerCase();
    const validModes = ['on', 'off'];
    const validTypes = ['supp', 'warn', 'kick'];
    const [settings] = await db(Antigroupstatus).findOrCreate({
      where: {
        id: jid
      },
      defaults: {
        id: jid,
        mode: 'non',
        type: 'supp'
      }
    });
    if (validModes.includes(sousCommande)) {
      const newMode = sousCommande === 'on' ? 'oui' : 'non';
      if (settings.mode === newMode) {
        return repondre(t("antigroupstatus.deja", {
          sousCommande
        }));
      }
      settings.mode = newMode;
      await settings.save();
      return repondre(t("antigroupstatus.avec_succes", {
        v1: sousCommande === 'on' ? t("commun.active") : t("commun.desactive")
      }));
    }
    if (validTypes.includes(sousCommande)) {
      if (settings.mode !== 'oui') {
        return repondre(t("antigroupstatus.veuillez_activer"));
      }
      if (settings.type === sousCommande) {
        return repondre(t("antigroupstatus.action_est", {
          sousCommande
        }));
      }
      settings.type = sousCommande;
      await settings.save();
      return repondre(t("antigroupstatus.action_definie", {
        sousCommande
      }));
    }
    return repondre(t("antigroupstatus.utilisation"));
  } catch (error) {
    console.error("Erreur lors de la configuration d'antigroupstatus :", error);
    repondre(t("commun.une_erreur_s_est"));
  }
});
ovlcmd({
  nom_cmd: "antigroupcall",
  classe: "Groupe",
  react: "📵",
  desc: trd("antigroupcall.desc")
}, async (jid, ovl, cmd_options) => {
  const {
    t,
    db
  } = cmd_options;
  const {
    repondre,
    arg,
    verif_Groupe,
    verif_Admin
  } = cmd_options;
  try {
    if (!verif_Groupe) {
      return repondre(t("commun.cette_commande_ne_fonctionne"));
    }
    if (!verif_Admin) {
      return repondre(t("commun.seuls_les_administrateurs_pe"));
    }
    const sousCommande = arg[0]?.toLowerCase();
    if (!['on', 'off'].includes(sousCommande)) {
      return repondre(t("antigroupcall.utilisation"));
    }
    const newMode = sousCommande === 'on' ? 'oui' : 'non';
    const [settings] = await db(Antigroupcall).findOrCreate({
      where: {
        id: jid
      },
      defaults: {
        id: jid,
        mode: 'non'
      }
    });
    if (settings.mode === newMode) {
      return repondre(t("antigroupcall.deja", {
        sousCommande
      }));
    }
    settings.mode = newMode;
    await settings.save();
    return repondre(t("antigroupcall.avec_succes", {
      v1: sousCommande === 'on' ? t("commun.active") : t("commun.desactive")
    }));
  } catch (error) {
    console.error("Erreur lors de la configuration d'antigroupcall :", error);
    repondre(t("commun.une_erreur_s_est"));
  }
});
const welcomeGoodbyeCmd = type => {
  const isWelcome = type === "welcome";
  ovlcmd({
    nom_cmd: type,
    classe: "Groupe",
    react: "👋",
    desc: isWelcome ? "Configurer ou activer les messages de bienvenue" : "Configurer ou activer les messages d’adieu"
  }, async (ms_org, ovl, {
    repondre,
    arg,
    verif_Admin,
    verif_Groupe,
    auteur_Message,
    t,
    db
  }) => {
    try {
      if (!verif_Groupe) return repondre(t("commun.commande_utilisable_uniqueme_2"));
      if (!verif_Admin) return repondre(t("commun.seuls_les_administrateurs_pe_3"));
      const sub = arg[0]?.toLowerCase();
      const [settings] = await db(GroupSettings).findOrCreate({
        where: {
          id: ms_org
        },
        defaults: {
          id: ms_org,
          [type]: "non"
        }
      });
      const [eventData] = await db(Events2).findOrCreate({
        where: {
          id: ms_org
        },
        defaults: {
          id: ms_org
        }
      });
      const fieldName = isWelcome ? "welcome_msg" : "goodbye_msg";
      const msgValue = eventData[fieldName];
      if (!arg.length) {
        return repondre(t("groupe.utilisation_de_la_commande", {
          type,
          type2: type,
          v3: isWelcome ? t("groupe.bienvenue") : t("groupe.d_adieu"),
          type3: type,
          v5: isWelcome ? t("groupe.de_bienvenue") : t("groupe.d_adieu"),
          type4: type,
          type5: type,
          v8: isWelcome ? t("groupe.de_bienvenue") : t("groupe.d_adieu")
        }));
      }
      if (["on", "off"].includes(sub)) {
        const mode = sub === "on" ? "oui" : "non";
        if (settings[type] === mode) {
          return repondre(t("groupe.le_message_est_deja", {
            v1: isWelcome ? t("groupe.de_bienvenue") : t("groupe.d_adieu"),
            v2: sub === "on" ? t("commun.active") : t("commun.desactive")
          }));
        }
        settings[type] = mode;
        await settings.save();
        return repondre(t("groupe.message_avec_succes", {
          v1: isWelcome ? t("groupe.de_bienvenue") : t("groupe.d_adieu"),
          v2: sub === "on" ? t("commun.active") : t("commun.desactive")
        }));
      }
      if (sub === "get") {
        if (!msgValue || !msgValue.trim()) {
          return repondre(t("groupe.aucun_message_personnalise_c", {
            v1: isWelcome ? t("groupe.de_bienvenue") : t("groupe.d_adieu")
          }));
        }
        const groupInfo = await ovl.groupMetadata(ms_org);
        const groupName = groupInfo.subject || "Groupe";
        const totalMembers = groupInfo.participants.length;
        const groupDesc = groupInfo.desc || "Aucune description";
        const userMention = `@${auteur_Message.split("@")[0]}`;
        let msg = msgValue;
        const mediaMatch = msg.match(/#url=(\S+)/i);
        const audioMatch = msg.match(/#audio=(\S+)/i);
        const usePP = msg.includes("#pp");
        const useGPP = msg.includes("#gpp");
        msg = msg.replace(/#url=\S+/i, "").replace(/#audio=\S+/i, "").replace(/#pp/gi, "").replace(/#gpp/gi, "").replace(/@user/gi, userMention).replace(/#groupe/gi, groupName).replace(/#membre/gi, totalMembers).replace(/#desc/gi, groupDesc);
        let sent = false;
        if (mediaMatch) {
          const url = mediaMatch[1];
          const ext = url.split(".").pop().toLowerCase();
          let media = null;
          if (["mp4", "mov", "webm"].includes(ext)) media = {
            video: {
              url
            },
            caption: msg.trim(),
            gifPlayback: true,
            mentions: [auteur_Message]
          };else if (["jpg", "jpeg", "png", "webp"].includes(ext)) media = {
            image: {
              url
            },
            caption: msg.trim(),
            mentions: [auteur_Message]
          };
          if (media) {
            await ovl.sendMessage(ms_org, media);
            sent = true;
          }
        } else if (usePP) {
          try {
            const profileUrl = await ovl.profilePictureUrl(auteur_Message, "image");
            await ovl.sendMessage(ms_org, {
              image: {
                url: profileUrl
              },
              caption: msg.trim(),
              mentions: [auteur_Message]
            });
            sent = true;
          } catch {}
        } else if (useGPP) {
          try {
            const gpp = await ovl.profilePictureUrl(ms_org, "image");
            await ovl.sendMessage(ms_org, {
              image: {
                url: gpp
              },
              caption: msg.trim(),
              mentions: [auteur_Message]
            });
            sent = true;
          } catch {}
        }
        if (audioMatch) {
          const audioUrl = audioMatch[1];
          await ovl.sendMessage(ms_org, {
            audio: {
              url: audioUrl
            },
            mimetype: "audio/mpeg"
          });
          sent = true;
        }
        if (!sent && msg.trim()) {
          await ovl.sendMessage(ms_org, {
            text: msg.trim(),
            mentions: [auteur_Message]
          });
        }
        return;
      }
      if (sub === "défaut" || sub === "default") {
        if (!msgValue) return repondre(t("groupe.aucun_message_n_est", {
          v1: isWelcome ? t("groupe.de_bienvenue") : t("groupe.d_adieu")
        }));
        eventData[fieldName] = null;
        await eventData.save();
        return repondre(t("groupe.message_reinitialise_aux_par", {
          v1: isWelcome ? t("groupe.de_bienvenue") : t("groupe.d_adieu")
        }));
      }
      const newMsg = arg.join(" ").trim();
      if (!newMsg) return repondre(t("groupe.le_message_ne_peut"));
      eventData[fieldName] = newMsg;
      await eventData.save();
      return repondre(t("groupe.nouveau_message_enregistre_a", {
        v1: isWelcome ? t("groupe.de_bienvenue") : t("groupe.d_adieu")
      }));
    } catch (e) {
      console.error(`❌ Erreur ${type} :`, e);
      repondre(t("groupe.une_erreur_s_est"));
    }
  });
};
welcomeGoodbyeCmd("welcome");
welcomeGoodbyeCmd("goodbye");
const commands = [{
  nom_cmd: "antipromote",
  colonne: "antipromote",
  react: "🛑",
  desc: "Active ou désactive l'antipromotion",
  table: GroupSettings
}, {
  nom_cmd: "antidemote",
  colonne: "antidemote",
  react: "🛑",
  desc: "Active ou désactive l'antidémotion",
  table: GroupSettings
}, {
  nom_cmd: "promotealert",
  colonne: "promoteAlert",
  react: "⚠️",
  desc: "Active ou désactive l'alerte de promotion",
  table: Events2
}, {
  nom_cmd: "demotealert",
  colonne: "demoteAlert",
  react: "⚠️",
  desc: "Active ou désactive l'alerte de rétrogradation",
  table: Events2
}];
commands.forEach(({
  nom_cmd,
  colonne,
  react,
  desc,
  table
}) => {
  ovlcmd({
    nom_cmd,
    classe: "Groupe",
    react,
    desc
  }, async (jid, ovl, {
    repondre,
    arg,
    verif_Groupe,
    verif_Admin,
    t
  }) => {
    try {
      if (!verif_Groupe) return repondre(t("commun.cette_commande_fonctionne_un"));
      if (!verif_Admin) return repondre(t("commun.seuls_les_administrateurs_pe_3"));
      const sousCommande = arg[0]?.toLowerCase();
      const validModes = ["on", "off"];
      const [settings] = await table.findOrCreate({
        where: {
          id: jid
        },
        defaults: {
          id: jid,
          [colonne]: "non"
        }
      });
      if (validModes.includes(sousCommande)) {
        const newMode = sousCommande === "on" ? "oui" : "non";
        if (settings[colonne] === newMode) {
          return repondre(t("groupe.est_deja", {
            nom_cmd,
            sousCommande
          }));
        }
        settings[colonne] = newMode;
        await settings.save();
        return repondre(t("groupe.avec_succes", {
          nom_cmd,
          v2: sousCommande === "on" ? t("commun.active") : t("commun.desactive")
        }));
      }
      return repondre(t("groupe.utilisation_on_off", {
        nom_cmd,
        v2: desc.toLowerCase()
      }));
    } catch (error) {
      console.error(`Erreur lors de la configuration de ${nom_cmd} :`, error);
      return repondre(t("commun.une_erreur_s_est_2"));
    }
  });
});
