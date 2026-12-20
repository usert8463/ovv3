import { trd } from "../lib/langue.js";
import { ovlcmd } from "../lib/ovlcmd.js";
import { modifierSolde, getInfosUtilisateur, resetEconomie, mettreAJourCapaciteBanque, ECONOMIE, TopBanque } from "../database/index.js";
import crypto from "crypto";
function generateUserId(jid) {
  const hash = crypto.createHash('md5').update(jid).digest("hex");
  return `User-${hash.slice(0, 6)}`;
}
function generateTransactionId() {
  return crypto.randomBytes(4).toString("hex").toUpperCase();
}
ovlcmd({
  nom_cmd: "myecon",
  desc: trd("myecon.desc"),
  react: "💰",
  classe: "OVL-ECON--y"
}, async (ms_org, ovl, {
  ms,
  getJid,
  arg,
  auteur_Message,
  auteur_Msg_Repondu,
  repondre,
  t
}) => {
  try {
    const userIdl = arg[0]?.includes("@") && `${arg[0].replace("@", "")}@lid` || auteur_Msg_Repondu || auteur_Message;
    const userId = await getJid(userIdl, ms_org, ovl);
    if (!userId) return await repondre(t("myecon.impossible_de_trouver_l"));
    let pp = 'https://wallpapercave.com/uwp/uwp4820694.jpeg';
    try {
      pp = await ovl.profilePictureUrl(userId, 'image');
    } catch {}
    const data = await getInfosUtilisateur(userId);
    if (!data) return await repondre(t("myecon.aucune_information_trouvee_p"));
    const pseudo = data.pseudo || "Inconnu";
    const wallet = data.portefeuille ?? 0;
    const banque = data.banque ?? 0;
    const capacite = data.capacite_banque ?? 10000;
    const identifiantStable = generateUserId(userId);
    const message = t("myecon.ovl_econ_y_pseudo", {
      pseudo,
      identifiantStable,
      wallet,
      banque,
      capacite
    });
    await ovl.sendMessage(ms_org, {
      image: {
        url: pp
      },
      caption: message
    }, {
      quoted: ms
    });
  } catch (err) {
    console.error("Erreur dans myovl_econ:", err);
    await repondre(t("myecon.une_erreur_est_survenue"));
  }
});
ovlcmd({
  nom_cmd: "transfer",
  desc: trd("transfer.desc"),
  react: "💸",
  classe: "OVL-ECON--y"
}, async (ms_org, ovl, cmd) => {
  const {
    t
  } = cmd;
  const {
    ms,
    arg,
    auteur_Message,
    repondre,
    getJid
  } = cmd;
  if (arg.length < 2) {
    return repondre(t("transfer.usage_transfer_utilisateur_m"));
  }
  const destinataireIdl = arg[0].includes("@") ? `${arg[0].replace("@", "")}@lid` : null;
  const destinataireId = await getJid(destinataireIdl, ms_org, ovl);
  if (!destinataireId) {
    return repondre(t("transfer.merci_de_mentionner_un"));
  }
  if (destinataireId === auteur_Message) {
    return repondre(t("transfer.vous_ne_pouvez_pas"));
  }
  const montant = parseInt(arg[1]);
  if (isNaN(montant) || montant <= 0) {
    return repondre(t("transfer.le_montant_doit_etre"));
  }
  try {
    const expediteur = await getInfosUtilisateur(auteur_Message);
    const destinataire = await getInfosUtilisateur(destinataireId);
    if (!expediteur) return repondre(t("transfer.profil_de_l_expediteur"));
    if (!destinataire) return repondre(t("transfer.profil_du_destinataire_intro"));
    if (expediteur.banque < montant) {
      return repondre(t("transfer.fonds_insuffisants_dans_votr"));
    }
    const montantRecu = Math.floor(montant * 0.99); // 1% de frais
    if (destinataire.banque + montantRecu > destinataire.capacite_banque) {
      return repondre(t("transfer.ce_transfert_depasserait_la", {
        capacite_banque: destinataire.capacite_banque
      }));
    }
    await modifierSolde(auteur_Message, "banque", -montant);
    await modifierSolde(destinataireId, "banque", montantRecu);
    const transactionId = generateTransactionId();
    const recu = `╭── 💸 *REÇU DE TRANSFERT* 💸 ──╮
┃ 🔁 *Transfert de banque à banque*
┃ 🆔 *Transaction ID :* ${transactionId}
┃ 👤 *Expéditeur :* ${expediteur.pseudo || "Inconnu"}
┃ 👥 *Destinataire :* ${destinataire.pseudo || "Inconnu"}
┃ 💰 *Montant envoyé :* ${montant} 🪙
┃ 📉 *Frais (1%) :* ${montant - montantRecu} 🪙
┃ 📥 *Montant reçu :* ${montantRecu} 🪙
┃ 📅 *Date :* ${new Date().toLocaleString()}
╰─────────────────────────╯`;
    return repondre(recu);
  } catch (error) {
    console.error("Erreur lors du transfert :", error);
    return repondre(t("transfer.une_erreur_est_survenue"));
  }
});
ovlcmd({
  nom_cmd: "resetaccount",
  classe: 'OVL-ECON--y',
  react: "♻️",
  desc: trd("resetaccount.desc")
}, async (ms_org, ovl, {
  arg,
  repondre,
  prenium_id,
  getJid,
  auteur_Msg_Repondu,
  t
}) => {
  if (!prenium_id) {
    return repondre(t("resetaccount.vous_n_avez_pas"));
  }
  const cbl = arg[0]?.includes("@") && `${arg[0].replace("@", "")}@lid` || auteur_Msg_Repondu;
  const cible = await getJid(cbl, ms_org, ovl);
  if (!cible) {
    repondre(t("resetaccount.veuillez_mentionner_un_utili"));
  }
  const utilisateur = await resetEconomie(cible, {
    wallet: true,
    banque: true,
    capacite: true
  });
  if (!utilisateur) {
    return repondre(t("resetaccount.utilisateur_introuvable_dans"));
  }
  const identifiantStable = generateUserId(cible);
  const message = t("resetaccount.le_compte_economie_de", {
    v1: utilisateur.pseudo || t("commun.inconnu"),
    identifiantStable,
    portefeuille: utilisateur.portefeuille,
    banque: utilisateur.banque,
    capacite_banque: utilisateur.capacite_banque
  });
  await repondre(message);
});
const prixCapacite = {
  1: {
    montant: 10000,
    capacite: 100000
  },
  2: {
    montant: 100000,
    capacite: 1000000
  },
  3: {
    montant: 1000000,
    capacite: 10000000
  },
  4: {
    montant: 10000000,
    capacite: 100000000
  },
  5: {
    montant: 100000000,
    capacite: 1000000000
  }
};
ovlcmd({
  nom_cmd: "capacite",
  classe: "OVL-ECON--y",
  react: "📦",
  desc: trd("capacite.desc")
}, async (ms_org, ovl, {
  arg,
  auteur_Message,
  repondre,
  t
}) => {
  const niveau = parseInt(arg[0]);
  if (!niveau || !prixCapacite[niveau]) {
    let messageErreur = "❌ *Niveau invalide.*\n\n📦 *Niveaux disponibles (Ex: capacite 1):*\n";
    for (const [niveau, {
      montant,
      capacite
    }] of Object.entries(prixCapacite)) {
      messageErreur += t("capacite.niveau_capacite", {
        niveau,
        montant,
        capacite
      });
    }
    return repondre(messageErreur);
  }
  const utilisateur = await getInfosUtilisateur(auteur_Message);
  const {
    portefeuille
  } = utilisateur;
  const {
    montant,
    capacite
  } = prixCapacite[niveau];
  if (portefeuille < montant) {
    return repondre(t("capacite.fonds_insuffisants_il_faut", {
      montant
    }));
  }
  await modifierSolde(auteur_Message, "portefeuille", -montant);
  await mettreAJourCapaciteBanque(auteur_Message, capacite);
  repondre(t("capacite.capacite_amelioree_au_niveau", {
    niveau,
    capacite,
    montant
  }));
});
ovlcmd({
  nom_cmd: "depot",
  classe: "OVL-ECON--y",
  react: "🏦",
  desc: trd("depot.desc")
}, async (ms_org, ovl, {
  arg,
  auteur_Message,
  repondre,
  t
}) => {
  const montant = parseInt(arg[0]);
  if (!montant || montant <= 0) {
    return repondre(t("depot.veuillez_entrer_un_montant"));
  }
  const utilisateur = await getInfosUtilisateur(auteur_Message);
  const {
    portefeuille,
    banque,
    capacite_banque
  } = utilisateur;
  if (portefeuille < montant) {
    return repondre(t("depot.fonds_insuffisants_dans_le"));
  }
  if (banque + montant > capacite_banque) {
    return repondre(t("depot.ce_depot_depasserait_la", {
      capacite_banque
    }));
  }
  await modifierSolde(auteur_Message, "portefeuille", -montant);
  await modifierSolde(auteur_Message, "banque", montant);
  repondre(t("depot.depot_effectue_avec_succes", {
    montant,
    v2: banque + montant,
    capacite_banque
  }));
});
ovlcmd({
  nom_cmd: "retrait",
  classe: "OVL-ECON--y",
  react: "💼",
  desc: trd("retrait.desc")
}, async (ms_org, ovl, {
  arg,
  auteur_Message,
  repondre,
  t
}) => {
  const montant = parseInt(arg[0]);
  if (!montant || montant <= 0) {
    return repondre(t("retrait.veuillez_entrer_un_montant"));
  }
  const utilisateur = await getInfosUtilisateur(auteur_Message);
  const {
    portefeuille,
    banque
  } = utilisateur;
  if (banque < montant) {
    return repondre(t("retrait.fonds_insuffisants_dans_la"));
  }
  const montantFinal = Math.floor(montant * 0.99);
  const frais = montant - montantFinal;
  await modifierSolde(auteur_Message, "banque", -montant);
  await modifierSolde(auteur_Message, "portefeuille", montantFinal);
  repondre(t("retrait.retrait_effectue_avec_succes", {
    montant,
    frais,
    montantFinal,
    v4: portefeuille + montantFinal
  }));
});
ovlcmd({
  nom_cmd: "vol",
  desc: trd("vol.desc"),
  react: "🕶️",
  classe: "OVL-ECON--y"
}, async (ms_org, ovl, {
  repondre,
  auteur_Msg_Repondu,
  getJid,
  auteur_Message,
  arg,
  ms,
  t
}) => {
  let victimeId = null;
  if (auteur_Msg_Repondu) {
    victimeId = auteur_Msg_Repondu;
  } else if (arg[0]?.includes("@")) {
    const victimeIdl = `${arg[0].replace("@", "")}@lid`;
    victimeId = await getJid(victimeIdl, ms_org, ovl);
  }
  if (!victimeId) return repondre(t("vol.mentionne_un_utilisateur_val"));
  if (victimeId === auteur_Message) return repondre(t("vol.tu_ne_peux_pas"));
  const voleur = await getInfosUtilisateur(auteur_Message);
  const victime = await getInfosUtilisateur(victimeId);
  if (!voleur || !victime) return repondre(t("vol.impossible_de_trouver_les"));
  if (voleur.portefeuille < 1000) return repondre(t("vol.tu_dois_avoir_au"));
  if (victime.portefeuille < 1000) return repondre(t("vol.ta_victime_est_trop"));
  const scenarios = ["echoue", "reussi", "attrape"];
  const resultat = scenarios[Math.floor(Math.random() * scenarios.length)];
  switch (resultat) {
    case "echoue":
      return repondre(t("vol.ta_victime_s_est"));
    case "reussi":
      {
        const montantVole = Math.floor(Math.random() * 1000) + 100;
        await modifierSolde(victimeId, "portefeuille", -montantVole);
        await modifierSolde(auteur_Message, "portefeuille", montantVole);
        return repondre(t("vol.vol_reussi_tu_as", {
          montantVole
        }));
      }
    case "attrape":
      {
        const amende = Math.floor(Math.random() * 1000) + 100;
        await modifierSolde(auteur_Message, "portefeuille", -amende);
        return repondre(t("vol.oups_tu_t_es", {
          amende
        }));
      }
    default:
      return repondre(t("vol.une_erreur_est_survenue"));
  }
});
ovlcmd({
  nom_cmd: "pari",
  desc: trd("pari.desc"),
  react: "🎲",
  classe: "OVL-ECON--y"
}, async (ms_org, ovl, {
  repondre,
  auteur_Message,
  arg,
  ms,
  t
}) => {
  const montant = parseInt(arg[0]);
  const direction = arg[1]?.toLowerCase();
  const directionsFr = ["haut", "bas", "gauche", "droite"];
  if (!montant || montant < 50) {
    return repondre(t("pari.tu_dois_miser_au"));
  }
  if (!direction || !directionsFr.includes(direction)) {
    return repondre(t("pari.choisis_une_direction_valide"));
  }
  const joueur = await getInfosUtilisateur(auteur_Message);
  if (joueur.portefeuille < montant) {
    return repondre(t("pari.fonds_insuffisants_dans_ton"));
  }
  const directionAleatoireFr = directionsFr[Math.floor(Math.random() * directionsFr.length)];
  const directionAleatoire = directionAleatoireFr;
  const imagesDirection = {
    haut: "https://files.catbox.moe/j0wmsd.jpg",
    bas: "https://files.catbox.moe/qizuxk.jpg",
    gauche: "https://files.catbox.moe/lj7xmc.jpg",
    droite: "https://files.catbox.moe/dsfbhl.jpg"
  };
  await ovl.sendMessage(ms_org, {
    image: {
      url: imagesDirection[directionAleatoire]
    },
    caption: ''
  }, {
    quoted: ms
  });
  if (direction === directionAleatoireFr) {
    const gain = montant * 2;
    await modifierSolde(auteur_Message, "portefeuille", gain);
    return repondre(t("pari.bravo_la_direction_etait", {
      directionAleatoireFr,
      gain
    }));
  } else {
    await modifierSolde(auteur_Message, "portefeuille", -montant);
    return repondre(t("pari.rate_la_direction_correcte", {
      directionAleatoireFr,
      montant
    }));
  }
});
ovlcmd({
  nom_cmd: "slot",
  desc: trd("slot.desc"),
  react: "🎰",
  classe: "OVL-ECON--y"
}, async (ms_org, ovl, {
  auteur_Message,
  repondre,
  t
}) => {
  const {
    portefeuille
  } = await getInfosUtilisateur(auteur_Message);
  if (portefeuille < 100) return repondre(t("slot.tu_as_besoin_d"));
  const emojis = ["🔴", "🔵", "🟣", "🟢", "🟡", "⚪️", "⚫️"];
  const lignes = Array.from({
    length: 3
  }, () => Array.from({
    length: 3
  }, () => Math.floor(Math.random() * emojis.length)));
  const grille = lignes.map(l => l.map(i => emojis[i]));
  const afficher = grille.map(l => l.join("   ")).join("\n");
  const match = (a, b, c) => a === b && b === c;
  const gagne = match(grille[0][0], grille[0][1], grille[0][2]) || match(grille[1][0], grille[1][1], grille[1][2]) || match(grille[2][0], grille[2][1], grille[2][2]) || match(grille[0][0], grille[1][0], grille[2][0]) || match(grille[0][1], grille[1][1], grille[2][1]) || match(grille[0][2], grille[1][2], grille[2][2]) || match(grille[0][0], grille[1][1], grille[2][2]) || match(grille[0][2], grille[1][1], grille[2][0]);
  if (gagne) {
    const gain = Math.floor(Math.random() * 5000);
    await modifierSolde(auteur_Message, "portefeuille", gain * 2);
    return repondre(t("slot.resultat_jackpot_tu_gagnes", {
      afficher,
      v2: gain * 2
    }));
  } else {
    const perte = Math.floor(Math.random() * 300);
    await modifierSolde(auteur_Message, "portefeuille", -perte);
    return repondre(t("slot.resultat_tu_perds", {
      afficher,
      perte
    }));
  }
});
ovlcmd({
  nom_cmd: "bonus",
  classe: "OVL-ECON--y",
  react: "🎁",
  desc: trd("bonus.desc")
}, async (ms_org, ovl, {
  auteur_Message,
  repondre,
  t
}) => {
  const uti = await ECONOMIE.findOne({
    where: {
      id: auteur_Message
    }
  });
  const utilisateur = await getInfosUtilisateur(auteur_Message);
  const maintenant = Date.now();
  const deuxHeures = 2 * 60 * 60 * 1000;
  if (!utilisateur.last_bonus) {
    utilisateur.last_bonus = 0;
  }
  const tempsEcoule = maintenant - utilisateur.last_bonus;
  if (tempsEcoule < deuxHeures) {
    const tempsRestant = deuxHeures - tempsEcoule;
    const heures = Math.floor(tempsRestant / 3600000);
    const minutes = Math.floor(tempsRestant % 3600000 / 60000);
    const secondes = Math.floor(tempsRestant % 60000 / 1000);
    let message = t("bonus.tu_dois_attendre_encore");
    if (heures > 0) message += `${heures} h `;
    if (minutes > 0) message += t("bonus.min", {
      minutes
    });
    if (secondes > 0 || heures === 0 && minutes === 0) message += t("bonus.sec", {
      secondes
    });
    return repondre(t("bonus.avant_de_reclamer_ton", {
      v1: message.trim()
    }));
  }
  await modifierSolde(auteur_Message, "portefeuille", 1000);
  uti.last_bonus = maintenant;
  await uti.save();
  repondre(t("bonus.tu_as_recu_1000"));
});
ovlcmd({
  nom_cmd: "don",
  classe: "OVL-ECON--y",
  react: "🤝",
  desc: trd("don.desc")
}, async (ms_org, ovl, {
  arg,
  auteur_Message,
  getJid,
  auteur_Msg_Repondu,
  ms,
  repondre,
  prenium_id,
  dev_id,
  t
}) => {
  const utilisateur = await getInfosUtilisateur(auteur_Message);
  if (!prenium_id) return repondre(t("don.cette_commande_est_reservee"));
  let destinataire = null;
  if (auteur_Msg_Repondu) {
    destinataire = auteur_Msg_Repondu;
  } else if (arg[0]?.includes("@")) {
    const destinatairl = `${arg[0].replace("@", "")}@lid`;
    destinataire = await getJid(destinatairl, ms_org, ovl);
  }
  if (!destinataire) {
    return repondre(t("don.mentionne_un_utilisateur_ou"));
  }
  const montant = parseInt(auteur_Msg_Repondu ? arg[0] : arg[1]);
  if (!montant || montant <= 0) return repondre(t("don.montant_invalide"));
  const limite = 50000;
  if (montant > limite && !dev_id) {
    return repondre(t("don.tu_ne_peux_pas", {
      limite
    }));
  }
  const destinataireExiste = await ECONOMIE.findOne({
    where: {
      id: destinataire
    }
  });
  if (!destinataireExiste) {
    return repondre(t("don.l_utilisateur_mentionne_n"));
  }
  await modifierSolde(destinataire, "portefeuille", montant);
  await ovl.sendMessage(ms_org, {
    text: t("don.tu_as_donne_pieces", {
      montant,
      v2: destinataire.split("@")[0]
    }),
    mentions: [destinataire]
  }, {
    quoted: ms
  });
});

/*ovlcmd(
  {
    nom_cmd: "topecon",
    classe: "OVL-ECON--y",
    react: "🏦",
    desc: "Affiche les 10 utilisateurs avec la plus grande banque."
  },
  async (ms_org, ovl, { repondre }) => {
    try {
      const top = TopBanque();
      if (!top.length) {
        return repondre("Aucun utilisateur trouvé dans la base.");
      }

      let message = "🏆 *Top 10 des plus grosses Banques* 🏆\n\n";

      top.forEach((u, i) => {
        message += `*${i + 1}.* 👤 ${u.id}\n`;
        message += ` 💰 Portefeuille : ${u.portefeuille}\n`;
        message += ` 🏦 Banque      : ${u.bank}\n`;
        message += ` 📦 Capacité   : ${u.capacite}\n\n`;
      });

      await repondre(message);

    } catch (err) {
      console.error("Erreur topecon :", err);
      repondre("Une erreur est survenue lors de la récupération des données.");
    }
  }
);*/
