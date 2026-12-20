import { freshRanks } from "../lib/ranking.js";
import { trd } from "../lib/langue.js";
import { ovlcmd } from "../lib/ovlcmd.js";
import fancy from "../lib/style.js";
import config from "../../config.js";
import fs from "fs";
import axios from "axios";
import { levels } from "../database/index.js";
import { Ranks } from "../database/index.js";
ovlcmd({
  nom_cmd: "fliptext",
  classe: "Fun",
  desc: trd("fliptext.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  const {
    arg,
    ms
  } = cmd_options;
  const text = arg.join(" ");
  if (!text) {
    return await ovl.sendMessage(ms_org, {
      text: _t("fliptext.veuillez_fournir_un_texte")
    }, {
      quoted: ms
    });
  }
  const flipped = text.split("").reverse().join("");
  await ovl.sendMessage(ms_org, {
    text: flipped
  }, {
    quoted: ms
  });
});
ovlcmd({
  nom_cmd: "readmore",
  classe: "Fun",
  desc: trd("readmore.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  const {
    arg,
    ms
  } = cmd_options;
  const text = arg.join(" ");
  if (!text) {
    return await ovl.sendMessage(ms_org, {
      text: _t("readmore.veuillez_fournir_un_texte")
    }, {
      quoted: ms
    });
  }
  const hiddenText = `${text.split(" ").join(" ")}${String.fromCharCode(8206).repeat(4001)}`;
  await ovl.sendMessage(ms_org, {
    text: hiddenText
  }, {
    quoted: ms
  });
});
ovlcmd({
  nom_cmd: "ship",
  classe: "Fun",
  desc: trd("ship.desc"),
  alias: ["match"]
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  const {
    auteur_Msg_Repondu,
    auteur_Message,
    arg,
    ms,
    getJid
  } = cmd_options;
  let user1;
  let user2;
  if (arg.length >= 2 && arg[0].includes("@") && arg[1].includes("@")) {
    user1 = `${arg[0].replace("@", "")}@lid`;
    user2 = `${arg[1].replace("@", "")}@lid`;
  } else if (arg.length >= 1 && arg[0].includes("@") && auteur_Msg_Repondu) {
    user1 = `${arg[0].replace("@", "")}@lid`;
    user2 = auteur_Msg_Repondu;
  } else if (auteur_Msg_Repondu) {
    user1 = auteur_Message;
    user2 = auteur_Msg_Repondu;
  } else {
    return await ovl.sendMessage(ms_org, {
      text: _t("ship.mentionne_deux_personnes")
    }, {
      quoted: ms
    });
  }
  const tag1 = await getJid(user1, ms_org, ovl);
  const tag2 = await getJid(user2, ms_org, ovl);
  const randomPercentage = Math.floor(Math.random() * 101);
  let comment;
  if (randomPercentage <= 30) {
    comment = "💔 Pas vraiment compatibles... 😢";
  } else if (randomPercentage <= 70) {
    comment = "🤔 Il y a du potentiel, mais cela demande du travail !";
  } else {
    comment = "💖 Vous êtes faits l'un pour l'autre ! 🌹";
  }
  await ovl.sendMessage(ms_org, {
    text: _t("ship.ship_compatibilite", {
      v1: tag1.split("@")[0],
      v2: tag2.split("@")[0],
      comment,
      randomPercentage
    }),
    mentions: [tag1, tag2]
  }, {
    quoted: ms
  });
});
ovlcmd({
  nom_cmd: "couplepp",
  classe: "Fun",
  desc: trd("couplepp.desc"),
  alias: ["cpp"]
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  try {
    const {
      data
    } = await axios.get("https://raw.githubusercontent.com/iamriz7/kopel_/main/kopel.json");
    const randomPicture = data[Math.floor(Math.random() * data.length)];
    await ovl.sendMessage(ms_org, {
      image: {
        url: randomPicture.female
      },
      caption: _t("couplepp.pour_madame")
    }, {
      quoted: cmd_options.ms
    });
    await ovl.sendMessage(ms_org, {
      image: {
        url: randomPicture.male
      },
      caption: _t("couplepp.pour_monsieur")
    }, {
      quoted: cmd_options.ms
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des données :", error);
    await ovl.sendMessage(ms_org, {
      text: _t("couplepp.impossible_de_recuperer_les")
    }, {
      quoted: cmd_options.ms
    });
  }
});
ovlcmd({
  nom_cmd: "fancy",
  classe: "Fun",
  react: "✍️",
  desc: trd("fancy.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    cfg,
    t: _t
  } = cmd_options;
  const {
    arg,
    repondre
  } = cmd_options;
  const prefixe = cfg.PREFIXE;
  if (arg.length === 0) {
    return await repondre(_t("fancy.utilisation_fancy_id_texte", {
      prefixe,
      prefixe2: prefixe,
      prefixe3: prefixe,
      prefixe4: prefixe
    }));
  }
  if (arg[0].toLowerCase() === 'list') {
    const filterName = arg[1] || 'OVL-MD-V3';
    return await repondre(fancy.list(filterName, fancy));
  }
  const id = parseInt(arg[0], 10);
  const text = arg.slice(1).join(" ");
  if (isNaN(id) || !text) {
    return await repondre(_t("fancy.arguments_invalides_utilisat", {
      prefixe,
      prefixe2: prefixe
    }));
  }
  try {
    const keys = Object.keys(fancy).filter(k => k.length < 3);
    const styleKey = keys[id - 1];
    if (!styleKey) return await repondre(_t("fancy.style_introuvable_pour_l", {
      id
    }));
    const selectedStyle = fancy[styleKey];
    return await repondre(fancy.apply(selectedStyle, text));
  } catch {
    return await repondre(_t("fancy.une_erreur_s_est"));
  }
});
ovlcmd({
  nom_cmd: "blague",
  classe: "Fun",
  react: "😂",
  desc: trd("blague.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  try {
    let apiUrl = `https://v2.jokeapi.dev/joke/Any?lang=fr`;
    let response = await axios.get(apiUrl);
    let data = response.data;
    if (data.type === 'single') {
      ovl.sendMessage(ms_org, {
        text: _t("blague.blague_du_jour", {
          joke: data.joke
        })
      }, {
        quoted: cmd_options.ms
      });
    } else if (data.type === 'twopart') {
      ovl.sendMessage(ms_org, {
        text: _t("blague.blague_du_jour_reponse", {
          setup: data.setup,
          delivery: data.delivery
        })
      }, {
        quoted: cmd_options.ms
      });
    } else {
      ovl.sendMessage(ms_org, {
        text: _t("blague.desole_je_n_ai")
      }, {
        quoted: cmd_options.ms
      });
    }
  } catch (error) {
    ovl.sendMessage(ms_org, {
      text: _t("blague.une_erreur_s_est")
    }, {
      quoted: cmd_options.ms
    });
  }
});
ovlcmd({
  nom_cmd: "citation",
  classe: "Fun",
  react: "💬",
  desc: trd("citation.desc")
}, async (ms_org, ovl, {
  t: _t
}) => {
  try {
    const apiUrl = "https://kaamelott.chaudie.re/api/random";
    const response = await axios.get(apiUrl);
    const data = response.data;
    if (data.status === 1 && data.citation) {
      const citation = data.citation.citation;
      const auteur = data.citation.infos.auteur || "Inconnu";
      const personnage = data.citation.infos.personnage || "Personnage inconnu";
      const saison = data.citation.infos.saison || "Saison inconnue";
      const episode = data.citation.infos.episode || "Épisode inconnu";
      const message = _t("citation.citation_du_jour_auteur", {
        citation,
        auteur,
        personnage,
        saison,
        episode
      });
      ovl.sendMessage(ms_org, {
        text: message
      });
    } else {
      ovl.sendMessage(ms_org, {
        text: _t("citation.desole_je_n_ai")
      });
    }
  } catch (error) {
    ovl.sendMessage(ms_org, {
      text: _t("citation.une_erreur_s_est")
    });
  }
});
ovlcmd({
  nom_cmd: "rank",
  classe: "Fun",
  react: "🏆",
  desc: trd("rank.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  const {
    arg,
    auteur_Message,
    getJid,
    auteur_Msg_Repondu,
    ms
  } = cmd_options;
  const userIdl = arg[0]?.includes("@") && `${arg[0].replace("@", "")}@lid` || auteur_Msg_Repondu || auteur_Message;
  const userId = await getJid(userIdl, ms_org, ovl);
  let pp;
  try {
    pp = await ovl.profilePictureUrl(userId, 'image');
  } catch {
    pp = 'https://files.catbox.moe/ulwqtr.jpg';
  }
  const allUsers = await (await freshRanks()).findAll({
    order: [['messages', 'DESC']]
  });
  const user = await (await freshRanks()).findOne({
    where: {
      id: userId
    }
  });
  if (!user) {
    return ovl.sendMessage(ms_org, {
      text: _t("rank.vous_n_avez_pas")
    }, {
      quoted: ms
    });
  }
  const {
    name,
    level,
    exp,
    messages
  } = user;
  const nextLevelExp = levels[level] ? levels[level + 1].expRequired : "Max";
  const rankPosition = allUsers.findIndex(u => u.id === userId) + 1;
  const totalUsers = allUsers.length;
  const message = _t("rank.ovl_rank_nom_classement", {
    v1: name || _t("commun.inconnu"),
    rankPosition,
    totalUsers,
    level,
    v5: levels[level - 1]?.name || _t("commun.ovl_god_level"),
    exp,
    v7: nextLevelExp || _t("rank.max"),
    messages
  });
  await ovl.sendMessage(ms_org, {
    image: {
      url: pp
    },
    caption: message
  }, {
    quoted: ms
  });
});
ovlcmd({
  nom_cmd: "toprank",
  classe: "Fun",
  react: "🥇",
  desc: trd("toprank.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  const topUsers = await (await freshRanks()).findAll({
    order: [['messages', 'DESC']],
    limit: 10
  });
  if (topUsers.length === 0) {
    return ovl.sendMessage(ms_org, {
      text: _t("toprank.aucune_donnee_disponible_pou")
    }, {
      quoted: cmd_options.ms
    });
  }
  let rankMessage = `🏆 *TOP 10 UTILISATEURS* 🏆\n\n`;
  topUsers.forEach((user, index) => {
    const medals = ["🥇", "🥈", "🥉"];
    const badge = medals[index] || "🔹";
    rankMessage += `${badge} *#${index + 1}* — ${user.name || "Inconnu"}\n`;
    rankMessage += _t("toprank.messages", {
      messages: user.messages
    });
    rankMessage += _t("toprank.niveau", {
      level: user.level,
      v2: levels[user.level - 1]?.name || _t("commun.ovl_god_level")
    });
  });
  rankMessage += _t("toprank.continuez_a_discuter_pour");
  await ovl.sendMessage(ms_org, {
    text: rankMessage
  }, {
    quoted: cmd_options.ms
  });
});
ovlcmd({
  nom_cmd: "profile",
  classe: "Fun",
  react: "👤",
  desc: trd("profile.desc")
}, async (ms_org, ovl, {
  msg_Repondu,
  ms,
  auteur_Message,
  arg,
  getJid,
  auteur_Msg_Repondu
}) => {
  const userIdl = arg[0]?.includes("@") && `${arg[0].replace("@", "")}@s.whatsapp.net` || auteur_Msg_Repondu || auteur_Message;
  const userId = await getJid(userIdl, ms_org, ovl);
  let pp;
  try {
    pp = await ovl.profilePictureUrl(userId, 'image');
  } catch {
    pp = 'https://files.catbox.moe/ulwqtr.jpg';
  }
  const user = await (await freshRanks()).findOne({
    where: {
      id: userId
    }
  });
  const name = user?.name || "Inconnu";
  const number = userId.split('@')[0];
  let bio = "Pas de bio";
  try {
    const statusArray = await ovl.fetchStatus(userId);
    if (statusArray.length > 0 && statusArray[0].status) {
      bio = typeof statusArray[0].status === 'string' ? statusArray[0].status : statusArray[0].status.status || "Pas de bio";
    }
  } catch {}
  const infoText = `👤 Nom: ${name}\n📱 Numéro: ${number}\n💬 Bio: ${bio}`;
  await ovl.sendMessage(ms_org, {
    image: {
      url: pp
    },
    caption: infoText
  }, {
    quoted: ms
  });
});
ovlcmd({
  nom_cmd: "fake",
  classe: "Fun",
  react: "📝",
  desc: trd("fake.desc")
}, async (ms_org, ovl, {
  ms,
  arg,
  getJid,
  t: _t
}) => {
  if (!arg[0] || !arg.join(" ").includes("/")) {
    return ovl.sendMessage(ms_org, {
      text: _t("fake.usage_fake_user_fake")
    }, {
      quoted: ms
    });
  }
  const targetIdl = `${arg[0].replace("@", "")}@lid`;
  const userId = await getJid(targetIdl, ms_org, ovl);
  const fullText = arg.slice(1).join(" ");
  const [fakeMsgText, realMsgText] = fullText.split("/").map(t => t.trim());
  const fakeQuoted = {
    key: {
      fromMe: false,
      participant: userId,
      remoteJid: userId
    },
    message: {
      extendedTextMessage: {
        text: fakeMsgText,
        contextInfo: {
          mentionedJid: []
        }
      }
    }
  };
  await ovl.sendMessage(ms_org, {
    text: realMsgText
  }, {
    quoted: fakeQuoted
  });
});
