import { trd } from "../lib/langue.js";
import { ovlcmd } from "../lib/ovlcmd.js";
import { WA_CONF } from "../database/index.js";
ovlcmd({
  nom_cmd: "presence",
  classe: "confidentialité",
  react: "👤",
  desc: trd("presence.desc")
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
    const validtypes = ['off', 'enligne', 'enregistre', 'ecrit'];
    const types = {
      '1': 'enligne',
      '2': 'enregistre',
      '3': 'ecrit'
    };
    const [settings] = await db(WA_CONF).findOrCreate({
      where: {
        id: '1'
      },
      defaults: {
        id: '1',
        presence: 'non'
      }
    });
    if (sousCommande === 'off') {
      settings.presence = 'non';
      await settings.save();
      return repondre(t("presence.la_presence_est_maintenant"));
    }
    if (types[sousCommande]) {
      if (settings.presence === types[sousCommande]) {
        return repondre(t("presence.la_presence_est_deja", {
          v1: types[sousCommande]
        }));
      }
      settings.presence = types[sousCommande];
      await settings.save();
      return repondre(t("presence.la_presence_est_maintenant_2", {
        v1: types[sousCommande]
      }));
    }
    return repondre(t("presence.utilisation_presence_1_confi"));
  } catch (error) {
    console.error("Erreur lors de la configuration de presence :", error);
    repondre(t("commun.une_erreur_s_est"));
  }
});
ovlcmd({
  nom_cmd: "getprivacy",
  classe: "confidentialité",
  react: "📋",
  desc: trd("getprivacy.desc")
}, async (ms_org, ovl, {
  repondre,
  prenium_id,
  ms,
  t
}) => {
  if (!prenium_id) return repondre(t("commun.vous_n_avez_pas"));
  try {
    const {
      readreceipts,
      profile,
      status,
      online,
      last,
      groupadd,
      calladd
    } = await ovl.fetchPrivacySettings(true);
    const msg = t("getprivacy.mes_parametres_de_confidenti", {
      pushName: ms.pushName,
      online,
      profile,
      last,
      readreceipts,
      status,
      groupadd,
      calladd
    });
    let img;
    try {
      img = await ovl.profilePictureUrl(ms_org, "image");
    } catch {
      img = "https://files.catbox.moe/ulwqtr.jpg";
    }
    await ovl.sendMessage(ms_org, {
      image: {
        url: img
      },
      caption: msg
    }, {
      quoted: ms
    });
  } catch (e) {
    console.error(e);
    await repondre(t("getprivacy.erreur_lors_de_la"));
  }
});
ovlcmd({
  nom_cmd: "setbio",
  classe: "confidentialité",
  react: "✍️",
  desc: trd("setbio.desc")
}, async (ms_org, ovl, {
  repondre,
  prenium_id,
  arg,
  t
}) => {
  if (!prenium_id) return repondre(t("commun.vous_n_avez_pas"));
  let text = arg.join(" ");
  if (!text) return repondre(t("setbio.entrez_la_bio_exemple"));
  try {
    await ovl.updateProfileStatus(text);
    await repondre(t("setbio.statut_de_profil_mis"));
  } catch (e) {
    console.error(e);
    await repondre(t("setbio.erreur_lors_de_la"));
  }
});
const privacyValues = {
  lastseen: [{
    key: "all",
    desc: "Tout le monde"
  }, {
    key: "contacts",
    desc: "Seulement vos contacts"
  }, {
    key: "contact_blacklist",
    desc: "Tous sauf certains"
  }, {
    key: "none",
    desc: "Personne"
  }],
  online: [{
    key: "all",
    desc: "Visible pour tout le monde"
  }, {
    key: "match_last_seen",
    desc: "Même que votre visibilité de dernière vue"
  }],
  profile: [{
    key: "all",
    desc: "Tout le monde"
  }, {
    key: "contacts",
    desc: "Seulement vos contacts"
  }, {
    key: "contact_blacklist",
    desc: "Tous sauf certains"
  }, {
    key: "none",
    desc: "Personne"
  }],
  status: [{
    key: "all",
    desc: "Tout le monde"
  }, {
    key: "contacts",
    desc: "Seulement vos contacts"
  }, {
    key: "contact_blacklist",
    desc: "Tous sauf certains"
  }, {
    key: "none",
    desc: "Personne"
  }],
  read: [{
    key: "all",
    desc: "Activé (vous voyez qui a lu, et eux aussi)"
  }, {
    key: "none",
    desc: "Désactivé (vous ne verrez rien, eux non plus)"
  }],
  groupadd: [{
    key: "all",
    desc: "Tout le monde peut vous ajouter"
  }, {
    key: "contacts",
    desc: "Seuls vos contacts peuvent vous ajouter"
  }, {
    key: "contact_blacklist",
    desc: "Tous sauf certains"
  }, {
    key: "none",
    desc: "Personne ne peut vous ajouter"
  }]
};
async function handlePrivacyCommand({
  type,
  ovl,
  repondre,
  arg,
  prenium_id,
  updateFunction,
  label
}) {
  if (!prenium_id) return repondre("Vous n'avez pas le droit d'exécuter cette commande.");
  const values = privacyValues[type];
  let input = arg[0];
  if (!input || !isNaN(input) && !values[Number(input) - 1]) {
    const msg = [`🔐 *Options pour ${label}* :`];
    values.forEach((v, i) => {
      msg.push(`*${i + 1}.* ${v.key} - _${v.desc}_`);
    });
    msg.push(`\n*Exemple :* ${type} 1`);
    return repondre(msg.join("\n"));
  }
  let selected;
  if (!isNaN(input)) {
    const index = Number(input) - 1;
    selected = values[index]?.key;
  } else {
    selected = values.find(v => v.key === input)?.key;
  }
  if (!selected) return repondre("Option invalide. Veuillez choisir un numéro ou une valeur valide.");
  try {
    await updateFunction(selected);
    return repondre(`✅ Confidentialité *${label}* mise à jour en *${selected}*`);
  } catch (e) {
    console.error(e);
    return repondre(`Erreur lors de la mise à jour de *${label}*`);
  }
}
ovlcmd({
  nom_cmd: "lastseen",
  classe: "confidentialité",
  react: "⏳",
  desc: trd("lastseen.desc")
}, async (ms_org, ovl, opt) => {
  await handlePrivacyCommand({
    type: "lastseen",
    ovl,
    repondre: opt.repondre,
    arg: opt.arg,
    prenium_id: opt.prenium_id,
    updateFunction: ovl.updateLastSeenPrivacy,
    label: "dernière vue"
  });
});
ovlcmd({
  nom_cmd: "online",
  classe: "confidentialité",
  react: "🟢",
  desc: trd("online.desc")
}, async (ms_org, ovl, opt) => {
  await handlePrivacyCommand({
    type: "online",
    ovl,
    repondre: opt.repondre,
    arg: opt.arg,
    prenium_id: opt.prenium_id,
    updateFunction: ovl.updateOnlinePrivacy,
    label: "en ligne"
  });
});
ovlcmd({
  nom_cmd: "mypp",
  classe: "confidentialité",
  react: "🖼️",
  desc: trd("mypp.desc")
}, async (ms_org, ovl, opt) => {
  await handlePrivacyCommand({
    type: "profile",
    ovl,
    repondre: opt.repondre,
    arg: opt.arg,
    prenium_id: opt.prenium_id,
    updateFunction: ovl.updateProfilePicturePrivacy,
    label: "photo de profil"
  });
});
ovlcmd({
  nom_cmd: "mystatus",
  classe: "confidentialité",
  react: "📃",
  desc: trd("mystatus.desc")
}, async (ms_org, ovl, opt) => {
  await handlePrivacyCommand({
    type: "status",
    ovl,
    repondre: opt.repondre,
    arg: opt.arg,
    prenium_id: opt.prenium_id,
    updateFunction: ovl.updateStatusPrivacy,
    label: "statut"
  });
});
ovlcmd({
  nom_cmd: "read",
  classe: "confidentialité",
  react: "📖",
  desc: trd("read.desc")
}, async (ms_org, ovl, opt) => {
  await handlePrivacyCommand({
    type: "read",
    ovl,
    repondre: opt.repondre,
    arg: opt.arg,
    prenium_id: opt.prenium_id,
    updateFunction: ovl.updateReadReceiptsPrivacy,
    label: "confirmation de lecture"
  });
});
ovlcmd({
  nom_cmd: "groupadd",
  classe: "confidentialité",
  react: "➕",
  desc: trd("groupadd.desc")
}, async (ms_org, ovl, opt) => {
  await handlePrivacyCommand({
    type: "groupadd",
    ovl,
    repondre: opt.repondre,
    arg: opt.arg,
    prenium_id: opt.prenium_id,
    updateFunction: ovl.updateGroupsAddPrivacy,
    label: "ajout en groupe"
  });
});
