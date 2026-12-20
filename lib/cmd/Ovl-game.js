import { trd } from "../lib/langue.js";
import { ovlcmd } from "../lib/ovlcmd.js";
import axios from "axios";
import { delay } from "@whiskeysockets/baileys";
import config from "../../config.js";
import fs from "fs";
let activeGames = {};
ovlcmd({
  nom_cmd: "tictactoe",
  classe: "OVL-GAMES",
  react: "🎮",
  desc: trd("tictactoe.desc"),
  alias: ["ttt"]
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t,
    cfg
  } = cmd_options;
  const {
    arg,
    ms,
    msg_Repondu,
    auteur_Msg_Repondu,
    auteur_Message,
    getJid
  } = cmd_options;
  let joueur1Nom = auteur_Message.split('@')[0];
  let joueur2Nom, joueur2ID;
  if (msg_Repondu) {
    joueur2Nom = auteur_Msg_Repondu.split('@')[0];
    joueur2ID = auteur_Msg_Repondu;
  } else if (arg.length > 0 && arg[0].includes('@')) {
    joueur2ID = await getJid(`${arg[0].replace("@", "")}@lid`, ms_org, ovl);
    joueur2Nom = joueur2ID.split("@")[0];
  } else {
    return ovl.sendMessage(ms_org, {
      text: _t("tictactoe.veuillez_mentionner_ou_repon")
    }, {
      quoted: ms
    });
  }
  if (auteur_Message === joueur2ID) {
    return ovl.sendMessage(ms_org, {
      text: _t("tictactoe.vous_ne_pouvez_pas")
    }, {
      quoted: ms
    });
  }
  if (activeGames[auteur_Message] || activeGames[joueur2ID]) {
    delete activeGames[auteur_Message];
    delete activeGames[joueur2ID];
  }
  const gameID = `${Date.now()}-${auteur_Message}-${joueur2ID}`;
  activeGames[auteur_Message] = {
    opponent: joueur2ID,
    gameID
  };
  activeGames[joueur2ID] = {
    opponent: auteur_Message,
    gameID
  };
  await ovl.sendMessage(ms_org, {
    text: _t("tictactoe.tic_tac_toe_defi", {
      joueur1Nom,
      joueur2Nom
    }),
    mentions: [auteur_Message, joueur2ID]
  }, {
    quoted: ms
  });
  try {
    const rep = await ovl.recup_msg({
      auteur: joueur2ID,
      ms_org,
      temps: 60000
    });
    const reponse = rep?.message?.conversation || rep?.message?.extendedTextMessage?.text || "";
    if (reponse.toLowerCase() === 'oui') {
      let grid = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣'];
      let currentPlayer = 0;
      let symbols = ['❌', '⭕'];
      let players = [auteur_Message, joueur2ID];
      activeGames[auteur_Message] = {
        opponent: joueur2ID,
        grid,
        currentPlayer,
        gameID
      };
      activeGames[joueur2ID] = {
        opponent: auteur_Message,
        grid,
        currentPlayer,
        gameID
      };
      const displayGrid = (endGame = false) => {
        let grille = `
╔═══╦═══╦═══╗
║ ${grid[0]}    ${grid[1]}    ${grid[2]}
╠═══╬═══╬═══╣
║ ${grid[3]}    ${grid[4]}    ${grid[5]}
╠═══╬═══╬═══╣
║ ${grid[6]}    ${grid[7]}    ${grid[8]}
╚═══╩═══╩═══╝

❌ : @${joueur1Nom}
⭕ : @${joueur2Nom}`;
        if (!endGame) {
          grille += _t("tictactoe.c_est_au_tour", {
            v1: players[currentPlayer].split('@')[0]
          });
        }
        return grille;
      };
      const checkWin = symbol => {
        const winningCombos = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
        return winningCombos.some(combo => combo.every(index => grid[index] === symbol));
      };
      for (let turn = 0; turn < 9; turn++) {
        let symbol = symbols[currentPlayer];
        await ovl.sendMessage(ms_org, {
          text: displayGrid(),
          mentions: [auteur_Message, joueur2ID]
        }, {
          quoted: ms
        });
        let position,
          valide = false;
        while (!valide) {
          const rep = await ovl.recup_msg({
            auteur: players[currentPlayer],
            ms_org,
            temps: 60000
          });
          let response = rep?.message?.conversation || rep?.message?.extendedTextMessage?.text || "";
          if (!isNaN(response)) {
            position = parseInt(response);
            if (grid[position - 1] !== '❌' && grid[position - 1] !== '⭕' && position >= 1 && position <= 9) {
              grid[position - 1] = symbol;
              valide = true;
            } else {
              await ovl.sendMessage(ms_org, {
                text: _t("tictactoe.position_invalide_choisis_un"),
                mentions: players
              }, {
                quoted: ms
              });
            }
          } else if (response.toLowerCase().startsWith(cfg.PREFIXE + "ttt")) {
            // Ignorer relancement du jeu pendant la partie
          } else {
            await ovl.sendMessage(ms_org, {
              text: _t("tictactoe.entree_invalide_reponds_avec"),
              mentions: players
            }, {
              quoted: ms
            });
          }
        }
        if (checkWin(symbol)) {
          await ovl.sendMessage(ms_org, {
            text: _t("tictactoe.victoire_a_gagne_la", {
              v1: players[currentPlayer].split('@')[0],
              v2: displayGrid(true)
            }),
            mentions: players
          }, {
            quoted: ms
          });
          delete activeGames[auteur_Message];
          delete activeGames[joueur2ID];
          return;
        }
        currentPlayer = 1 - currentPlayer;
        activeGames[auteur_Message].currentPlayer = currentPlayer;
        activeGames[joueur2ID].currentPlayer = currentPlayer;
      }
      await ovl.sendMessage(ms_org, {
        text: _t("tictactoe.match_nul_aucun_gagnant", {
          v1: displayGrid(true)
        }),
        mentions: players
      }, {
        quoted: ms
      });
      delete activeGames[auteur_Message];
      delete activeGames[joueur2ID];
    } else {
      return ovl.sendMessage(ms_org, {
        text: _t("tictactoe.invitation_refusee_par_le")
      }, {
        quoted: ms
      });
    }
  } catch (error) {
    if (error.message === 'Timeout') {
      await ovl.sendMessage(ms_org, {
        text: _t("tictactoe.a_mis_trop_de", {
          joueur2Nom
        }),
        mentions: [auteur_Message, joueur2ID]
      }, {
        quoted: ms
      });
    } else {
      console.error(error);
    }
    delete activeGames[auteur_Message];
    delete activeGames[joueur2ID];
  }
});
ovlcmd({
  nom_cmd: "anime-quizz",
  classe: "OVL-GAMES",
  react: "📺",
  desc: trd("anime_quizz.desc"),
  alias: ["a-quizz"]
}, async (ms_org, ovl, {
  repondre,
  auteur_Message,
  verif_Groupe,
  prenium_id,
  getJid,
  t: _t
}) => {
  if (!verif_Groupe) return repondre(_t("commun.cette_commande_fonctionne_un"));
  const createur = auteur_Message || prenium_id;
  const choixMsg = "🎯 *Anime Quiz*\n\n" + "Choisis le nombre de questions :\n" + "1️⃣ 10 questions\n" + "2️⃣ 20 questions\n" + "3️⃣ 30 questions\n\n" + "✋ Envoie *stop* à tout moment pour annuler (créateur uniquement).";
  await ovl.sendMessage(ms_org, {
    text: choixMsg
  });
  let totalQuestions = 10;
  try {
    const rep = await ovl.recup_msg({
      ms_org,
      auteur: createur,
      temps: 30000
    });
    const txt = (rep?.message?.conversation || rep?.message?.extendedTextMessage?.text || "").trim().toLowerCase();
    if (txt === "stop") return repondre(_t("anime_quizz.quiz_annule"));
    if (txt === "1") totalQuestions = 10;else if (txt === "2") totalQuestions = 20;else if (txt === "3") totalQuestions = 30;else return repondre(_t("anime_quizz.choix_invalide_reponds_par"));
  } catch {
    return repondre(_t("anime_quizz.temps_ecoule_relance_la"));
  }
  let questions;
  try {
    const rawData = fs.readFileSync('./lib/data/aquizz.json', 'utf8');
    questions = JSON.parse(rawData).sort(() => 0.5 - Math.random()).slice(0, totalQuestions);
  } catch {
    return repondre(_t("anime_quizz.impossible_de_recuperer_les"));
  }
  const numbersToLetters = {
    "1": "a",
    "2": "b",
    "3": "c",
    "4": "d"
  };
  const scores = {};
  for (let i = 0; i < totalQuestions; i++) {
    const {
      question,
      options,
      answer
    } = questions[i];
    const correctAnswerLetter = answer.toLowerCase();
    const correctAnswerText = options[correctAnswerLetter];
    const optionList = Object.values(options).map((text, i) => `${i + 1}. ${text}`).join("\n");
    const questionMsg = `📺 *Question ${i + 1}/${totalQuestions}*\n\n` + `${question}\n\n` + `${optionList}\n\n` + "⏳ *15 secondes* — Réponds avec 1, 2, 3 ou 4\n" + "🛑 Le créateur peut envoyer *stop* pour annuler.";
    await ovl.sendMessage(ms_org, {
      text: questionMsg
    });
    const debut = Date.now();
    let bonneRéponse = false;
    while (Date.now() - debut < 15000 && !bonneRéponse) {
      try {
        const reponse = await ovl.recup_msg({
          ms_org,
          temps: 15000 - (Date.now() - debut)
        });
        const txt = (reponse?.message?.conversation || reponse?.message?.extendedTextMessage?.text || "").trim().toLowerCase();
        const lid = reponse.key.participant || reponse.key.remoteJid;
        const jid = await getJid(lid, ms_org, ovl);
        if (txt === "stop" && jid === createur) {
          return ovl.sendMessage(ms_org, {
            text: _t("anime_quizz.quiz_annule_par_le", {
              v1: jid.split("@")[0]
            }),
            mentions: [jid]
          });
        }
        if (!["1", "2", "3", "4"].includes(txt)) continue;
        const lettre = numbersToLetters[txt];
        if (lettre === correctAnswerLetter) {
          scores[jid] = (scores[jid] || 0) + 1;
          await ovl.sendMessage(ms_org, {
            text: _t("anime_quizz.bonne_reponse_c_etait", {
              v1: jid.split("@")[0],
              correctAnswerText
            }),
            quoted: reponse,
            mentions: [jid]
          });
          bonneRéponse = true;
        }
      } catch {
        break;
      }
    }
    if (!bonneRéponse) {
      await ovl.sendMessage(ms_org, {
        text: _t("anime_quizz.temps_ecoule_la_bonne", {
          correctAnswerText
        })
      });
    }
    await delay(1000);
  }
  if (!Object.keys(scores).length) {
    return ovl.sendMessage(ms_org, {
      text: _t("anime_quizz.personne_n_a_marque")
    });
  }
  const classement = Object.entries(scores).sort(([, a], [, b]) => b - a).map(([jid, score], i) => `${i + 1}. @${jid.split("@")[0]} — *${score}* point${score > 1 ? "s" : ""}`).join("\n");
  const finalMsg = `🏁 *Fin du Quiz Anime !*\n\n📊 *Classement final :*\n\n${classement}`;
  await ovl.sendMessage(ms_org, {
    text: finalMsg,
    mentions: Object.keys(scores)
  });
});
ovlcmd({
  nom_cmd: "dmots",
  classe: "OVL-GAMES",
  react: "🪹",
  desc: trd("dmots.desc")
}, async (ms_org, ovl, {
  repondre,
  auteur_Message,
  prenium_id,
  getJid,
  t: _t
}) => {
  const joueurs = new Map();
  const debutInscription = Date.now();
  let mots = [];
  const motsUtilises = new Set();
  try {
    const rawData = fs.readFileSync('./lib/data/mots.json', 'utf8');
    mots = JSON.parse(rawData);
    mots = mots.sort(() => Math.random() - 0.5);
  } catch (e) {
    return repondre(_t("dmots.impossible_de_recuperer_les"));
  }
  function normaliserTexte(texte) {
    return texte.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "").trim();
  }
  const melangerMot = mot => {
    let melange;
    let essais = 0;
    const motNormalise = mot.toLowerCase();
    do {
      const arr = mot.split("");
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      melange = arr.join("");
      essais++;
    } while (essais < 20 && (melange.toLowerCase() === motNormalise || melange === mot.split("").reverse().join("") || melange.toLowerCase() === mot.split("").reverse().join("").toLowerCase()));
    return melange;
  };
  const choisirMotUnique = motsDispo => {
    const motsDisponibles = motsDispo.filter(m => !motsUtilises.has(normaliserTexte(m)));
    if (motsDisponibles.length === 0) {
      motsUtilises.clear();
      return motsDispo[Math.floor(Math.random() * motsDispo.length)];
    }
    const motChoisi = motsDisponibles[Math.floor(Math.random() * motsDisponibles.length)];
    motsUtilises.add(normaliserTexte(motChoisi));
    return motChoisi;
  };
  joueurs.set(auteur_Message, {
    id: auteur_Message,
    score: 0
  });
  const createur = auteur_Message || prenium_id;
  await ovl.sendMessage(ms_org, {
    text: _t("dmots.jeu_du_mot_melange")
  });
  const rappelTemps = [45000, 30000, 15000];
  const rappelEnvoyes = new Set();
  let partieCommencee = false;
  let partieAnnulee = false;
  const timerInterval = setInterval(async () => {
    const restant = 60000 - (Date.now() - debutInscription);
    if (restant <= 0 || partieCommencee || partieAnnulee) return clearInterval(timerInterval);
    const secondesRestantes = Math.floor(restant / 1000);
    for (let t of rappelTemps) {
      if (secondesRestantes === t / 1000 && !rappelEnvoyes.has(t)) {
        rappelEnvoyes.add(t);
        await ovl.sendMessage(ms_org, {
          text: _t("dmots.temps_restant_s_tapez", {
            v1: t / 1000
          })
        });
      }
    }
  }, 1000);
  while (Date.now() - debutInscription < 60000 && !partieCommencee && !partieAnnulee) {
    try {
      const rep = await ovl.recup_msg({
        ms_org,
        temps: 60000 - (Date.now() - debutInscription)
      });
      const msg = (rep?.message?.conversation || rep?.message?.extendedTextMessage?.text || "").trim().toLowerCase();
      const auteurLid = rep?.key?.participant || rep?.key?.remoteJid || rep?.message?.senderKey;
      const auteur = await getJid(auteurLid, ms_org, ovl);
      if (msg === "join" && auteur && !joueurs.has(auteur)) {
        joueurs.set(auteur, {
          id: auteur,
          score: 0
        });
        await ovl.sendMessage(ms_org, {
          text: _t("dmots.a_rejoint_la_partie", {
            v1: auteur.split("@")[0],
            size: joueurs.size,
            v3: joueurs.size > 1 ? 's' : ''
          }),
          mentions: [auteur]
        });
      } else if (msg === "start" && auteur === createur) {
        if (joueurs.size < 2) {
          await ovl.sendMessage(ms_org, {
            text: _t("dmots.il_faut_au_moins", {
              size: joueurs.size
            }),
            mentions: [auteur]
          });
        } else {
          partieCommencee = true;
          clearInterval(timerInterval);
          break;
        }
      } else if (msg === "stop" && auteur === createur) {
        partieAnnulee = true;
        clearInterval(timerInterval);
        await ovl.sendMessage(ms_org, {
          text: _t("commun.partie_annulee_par", {
            v1: auteur.split("@")[0]
          }),
          mentions: [auteur]
        });
        return;
      }
    } catch {}
  }
  if (partieAnnulee) return;
  if (!partieCommencee) {
    if (joueurs.size < 2) {
      await repondre(_t("dmots.pas_assez_de_joueurs"));
      return;
    }
    partieCommencee = true;
    clearInterval(timerInterval);
  }
  await ovl.sendMessage(ms_org, {
    text: _t("dmots.debut_de_la_partie", {
      size: joueurs.size,
      v2: [...joueurs.values()].map(j => `@${j.id.split("@")[0]}`).join(", ")
    }),
    mentions: [...joueurs.keys()]
  });
  let tour = 1;
  let joueursActifs = [...joueurs.values()];
  const motsParTour = t => {
    if (t === 1) return mots.filter(m => m.length >= 4 && m.length <= 5);
    if (t === 2) return mots.filter(m => m.length >= 6 && m.length <= 7);
    if (t === 3) return mots.filter(m => m.length >= 8 && m.length <= 9);
    return mots.filter(m => m.length >= 10);
  };
  while (joueursActifs.length > 1 && !partieAnnulee) {
    const joueursCeTour = [...joueursActifs];
    let reussitesCeTour = 0;
    await ovl.sendMessage(ms_org, {
      text: _t("dmots.tour_joueur_en_lice", {
        tour,
        length: joueursActifs.length,
        v3: joueursActifs.length > 1 ? 's' : ''
      })
    });
    for (const joueur of joueursCeTour) {
      const motsDispo = motsParTour(tour);
      if (!motsDispo.length) {
        await ovl.sendMessage(ms_org, {
          text: _t("dmots.plus_de_mots_disponibles")
        });
        break;
      }
      const mot = choisirMotUnique(motsDispo);
      const motMelange = melangerMot(mot);
      await ovl.sendMessage(ms_org, {
        text: _t("dmots.tour_de_mot_melange", {
          v1: joueur.id.split("@")[0],
          motMelange,
          length: mot.length,
          v4: mot[0].toUpperCase()
        }),
        mentions: [joueur.id]
      });
      let correct = false;
      const debutReponse = Date.now();
      try {
        const rep = await ovl.recup_msg({
          ms_org,
          auteur: joueur.id,
          temps: 20000
        });
        const txt = (rep?.message?.conversation || rep?.message?.extendedTextMessage?.text || "").trim();
        const auteurRep = await getJid(rep?.key?.participant || rep?.key?.remoteJid || rep?.message?.senderKey, ms_org, ovl);
        if (auteurRep !== joueur.id) {
          throw new Error("Mauvais joueur");
        }
        if (txt.toLowerCase() === "stop" && auteurRep === createur) {
          partieAnnulee = true;
          await ovl.sendMessage(ms_org, {
            text: _t("dmots.partie_arretee_par", {
              v1: createur.split("@")[0]
            }),
            mentions: [createur]
          });
          return;
        }
        if (normaliserTexte(txt) === normaliserTexte(mot)) {
          joueur.score++;
          correct = true;
          reussitesCeTour++;
          await ovl.sendMessage(ms_org, {
            text: _t("dmots.excellent_le_mot_etait", {
              v1: joueur.id.split("@")[0],
              mot
            }),
            mentions: [joueur.id]
          });
        } else {
          await ovl.sendMessage(ms_org, {
            text: _t("dmots.dommage_vous_avez_dit", {
              v1: joueur.id.split("@")[0],
              txt,
              mot
            }),
            mentions: [joueur.id]
          });
        }
      } catch (error) {
        await ovl.sendMessage(ms_org, {
          text: _t("dmots.temps_ecoule_est_elimine", {
            v1: joueur.id.split("@")[0],
            mot
          }),
          mentions: [joueur.id]
        });
      }
      if (!correct) joueur.elimine = true;
      await new Promise(resolve => setTimeout(resolve, 1500));
    }
    joueursActifs = joueursActifs.filter(j => !j.elimine);
    if (partieAnnulee) return;
    if (reussitesCeTour === 0) {
      await ovl.sendMessage(ms_org, {
        text: _t("dmots.aucun_joueur_n_a", {
          tour
        })
      });
      break;
    }
    if (joueursActifs.length > 1) {
      tour++;
      await ovl.sendMessage(ms_org, {
        text: _t("dmots.fin_du_tour_survivants", {
          v1: tour - 1,
          v2: joueursActifs.map(j => `@${j.id.split("@")[0]}`).join(", "),
          tour
        }),
        mentions: joueursActifs.map(j => j.id)
      });
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }
  let final = "";
  if (joueursActifs.length === 1) {
    final = `🏆 *VICTOIRE !*\n\n` + `👑 Vainqueur : @${joueursActifs[0].id.split("@")[0]}\n` + `🎯 Score final : ${joueursActifs[0].score} point(s)\n` + `📈 Tours complétés : ${tour}\n\n`;
  } else if (joueursActifs.length === 0) {
    final = `💥 *Fin de Partie - Aucun survivant !*\n\n`;
  } else {
    final = `🏁 *Fin de Partie*\n\n`;
  }
  final += _t("dmots.classement_final");
  const scoresTries = [...joueurs.values()].sort((a, b) => b.score - a.score);
  scoresTries.forEach((j, index) => {
    const medaille = index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : "  ";
    final += _t("dmots.point_s", {
      medaille,
      v2: j.id.split("@")[0],
      score: j.score
    });
  });
  final += _t("dmots.merci_d_avoir_joue");
  await ovl.sendMessage(ms_org, {
    text: final,
    mentions: [...joueurs.keys()]
  });
});
ovlcmd({
  nom_cmd: "wcg",
  classe: "OVL-GAMES",
  react: "🎯",
  desc: trd("wcg.desc")
}, async (ms_org, ovl, {
  repondre,
  auteur_Message,
  prenium_id,
  getJid,
  t: _t
}) => {
  const joueurs = new Map();
  const debutInscription = Date.now();
  const motsUtilises = new Set();
  function normaliserTexte(texte) {
    return texte.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "").trim();
  }
  async function verifierMotExiste(mot) {
    try {
      const motNormalise = normaliserTexte(mot);
      const url = `https://fr.wiktionary.org/wiki/${encodeURIComponent(motNormalise)}`;
      const response = await fetch(url);
      if (!response.ok) return false;
      const html = await response.text();
      if (html.includes("Pas de résultat pour")) {
        return false;
      }
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  }
  joueurs.set(auteur_Message, {
    id: auteur_Message,
    score: 0
  });
  const createur = auteur_Message || prenium_id;
  await ovl.sendMessage(ms_org, {
    text: _t("wcg.word_chain_game_trouvez")
  });
  const rappelTemps = [45000, 30000, 15000];
  const rappelEnvoyes = new Set();
  let partieCommencee = false;
  let partieAnnulee = false;
  const timerInterval = setInterval(async () => {
    const restant = 60000 - (Date.now() - debutInscription);
    if (restant <= 0 || partieCommencee || partieAnnulee) return clearInterval(timerInterval);
    const secondesRestantes = Math.floor(restant / 1000);
    for (let t of rappelTemps) {
      if (secondesRestantes === t / 1000 && !rappelEnvoyes.has(t)) {
        rappelEnvoyes.add(t);
        await ovl.sendMessage(ms_org, {
          text: _t("wcg.plus_que_s_pour", {
            v1: t / 1000
          })
        });
      }
    }
  }, 1000);
  while (Date.now() - debutInscription < 60000 && !partieCommencee && !partieAnnulee) {
    try {
      const rep = await ovl.recup_msg({
        ms_org,
        temps: 60000 - (Date.now() - debutInscription)
      });
      const msg = (rep?.message?.conversation || rep?.message?.extendedTextMessage?.text || "").trim().toLowerCase();
      const auteurLid = rep?.key?.participant || rep?.key?.remoteJid || rep?.message?.senderKey;
      const auteur = await getJid(auteurLid, ms_org, ovl);
      if (msg === "join" && auteur && !joueurs.has(auteur)) {
        joueurs.set(auteur, {
          id: auteur,
          score: 0
        });
        await ovl.sendMessage(ms_org, {
          text: _t("wcg.a_rejoint_la_partie", {
            v1: auteur.split("@")[0],
            size: joueurs.size,
            v3: joueurs.size > 1 ? 's' : ''
          }),
          mentions: [auteur]
        });
      } else if (msg === "start" && auteur === createur) {
        if (joueurs.size < 2) {
          await ovl.sendMessage(ms_org, {
            text: _t("wcg.minimum_2_joueurs_requis", {
              size: joueurs.size
            })
          });
        } else {
          partieCommencee = true;
          clearInterval(timerInterval);
          break;
        }
      } else if (msg === "stop" && auteur === createur) {
        partieAnnulee = true;
        clearInterval(timerInterval);
        await ovl.sendMessage(ms_org, {
          text: _t("commun.partie_annulee_par", {
            v1: auteur.split("@")[0]
          }),
          mentions: [auteur]
        });
        return;
      }
    } catch {}
  }
  if (partieAnnulee) return;
  if (!partieCommencee) {
    if (joueurs.size < 2) {
      await repondre(_t("wcg.pas_assez_de_joueurs"));
      return;
    }
    partieCommencee = true;
    clearInterval(timerInterval);
  }
  await ovl.sendMessage(ms_org, {
    text: _t("wcg.debut_du_jeu_joueurs", {
      size: joueurs.size,
      v2: [...joueurs.values()].map(j => `  • @${j.id.split("@")[0]}`).join('\n')
    }),
    mentions: [...joueurs.keys()]
  });
  await new Promise(resolve => setTimeout(resolve, 2000));
  let tour = 1;
  let joueursActifs = [...joueurs.values()];
  let victoire25Lettres = false;
  const getLongueursParTour = t => {
    if (t === 1) return [3, 4];
    if (t === 2) return [4, 5, 6];
    if (t === 3) return [5, 6, 7];
    if (t === 4) return [6, 7, 8];
    if (t === 5) return [7, 8, 9];
    if (t === 6) return [8, 9, 10];
    if (t === 7) return [9, 10, 11];
    if (t === 8) return [10, 11, 12];
    if (t === 9) return [11, 12, 13];
    if (t === 10) return [12, 13, 14];
    if (t === 11) return [13, 14, 15];
    if (t === 12) return [14, 15, 16];
    if (t === 13) return [15, 16, 17];
    if (t === 14) return [16, 17, 18];
    if (t === 15) return [18, 19, 20];
    if (t === 16) return [20, 21, 22];
    if (t === 17) return [22, 23, 24];
    return [25];
  };
  const getTempsParTour = t => {
    if (t <= 4) return 10000;
    if (t <= 6) return 15000;
    if (t <= 8) return 18000;
    if (t <= 10) return 20000;
    if (t <= 14) return 25000;
    return 30000;
  };
  while (joueursActifs.length > 1 && !partieAnnulee && !victoire25Lettres) {
    const joueursCeTour = [...joueursActifs];
    let reussitesCeTour = 0;
    const tempsReponse = getTempsParTour(tour);
    const secondes = Math.floor(tempsReponse / 1000);
    await ovl.sendMessage(ms_org, {
      text: _t("wcg.tour_survivant_s_par", {
        tour,
        length: joueursActifs.length,
        v3: joueursActifs.length > 1 ? 's' : '',
        secondes
      })
    });
    await new Promise(resolve => setTimeout(resolve, 1500));
    for (const joueur of joueursCeTour) {
      const longueursDisponibles = getLongueursParTour(tour);
      const longueurDemandee = longueursDisponibles[Math.floor(Math.random() * longueursDisponibles.length)];
      await ovl.sendMessage(ms_org, {
        text: _t("wcg.tour_longueur_lettres_second", {
          v1: joueur.id.split("@")[0],
          longueurDemandee,
          secondes
        }),
        mentions: [joueur.id]
      });
      let correct = false;
      let tentativesRestantes = 3; // Permettre jusqu'à 3 messages non-textuels

      while (tentativesRestantes > 0 && !correct) {
        try {
          const rep = await ovl.recup_msg({
            ms_org,
            auteur: joueur.id,
            temps: tempsReponse
          });
          const txt = (rep?.message?.conversation || rep?.message?.extendedTextMessage?.text || "").trim();
          const auteurRep = await getJid(rep?.key?.participant || rep?.key?.remoteJid || rep?.message?.senderKey, ms_org, ovl);
          if (auteurRep !== joueur.id) {
            throw new Error("Mauvais joueur");
          }

          // Vérifier si c'est un message texte valide
          if (!txt || txt === "") {
            tentativesRestantes--;
            if (tentativesRestantes > 0) {
              await ovl.sendMessage(ms_org, {
                text: _t("wcg.envoyez_un_message_texte", {
                  v1: joueur.id.split("@")[0],
                  tentativesRestantes,
                  v3: tentativesRestantes > 1 ? 's' : '',
                  v4: tentativesRestantes > 1 ? 's' : ''
                }),
                mentions: [joueur.id]
              });
              continue;
            } else {
              await ovl.sendMessage(ms_org, {
                text: _t("wcg.elimine_raison_aucun_message", {
                  v1: joueur.id.split("@")[0]
                }),
                mentions: [joueur.id]
              });
              break;
            }
          }
          if (txt.toLowerCase() === "stop" && auteurRep === createur) {
            partieAnnulee = true;
            await ovl.sendMessage(ms_org, {
              text: _t("wcg.partie_interrompue")
            });
            return;
          }
          const motPropose = txt;
          if (motPropose.length < longueurDemandee) {
            await ovl.sendMessage(ms_org, {
              text: _t("wcg.elimine_raison_longueur_inco", {
                v1: joueur.id.split("@")[0],
                length: motPropose.length,
                longueurDemandee
              }),
              mentions: [joueur.id]
            });
            break;
          } else if (motsUtilises.has(motPropose.toLowerCase())) {
            await ovl.sendMessage(ms_org, {
              text: _t("wcg.elimine_raison_mot_deja", {
                v1: joueur.id.split("@")[0]
              }),
              mentions: [joueur.id]
            });
            break;
          } else {
            const existe = await verifierMotExiste(motPropose);
            if (existe) {
              motsUtilises.add(motPropose.toLowerCase());
              joueur.score++;
              correct = true;
              reussitesCeTour++;
              if (longueurDemandee === 25) {
                victoire25Lettres = true;
                await ovl.sendMessage(ms_org, {
                  text: _t("wcg.exploit_a_trouve_un", {
                    v1: joueur.id.split("@")[0],
                    v2: txt.toUpperCase()
                  }),
                  mentions: [joueur.id]
                });
                break;
              } else {
                await ovl.sendMessage(ms_org, {
                  text: _t("wcg.valide", {
                    v1: txt.toUpperCase()
                  })
                });
              }
              break;
            } else {
              await ovl.sendMessage(ms_org, {
                text: _t("wcg.elimine_raison_mot_inexistan", {
                  v1: joueur.id.split("@")[0]
                }),
                mentions: [joueur.id]
              });
              break;
            }
          }
        } catch (err) {
          console.error(err);
          await ovl.sendMessage(ms_org, {
            text: _t("wcg.temps_ecoule_elimine", {
              v1: joueur.id.split("@")[0]
            }),
            mentions: [joueur.id]
          });
          break;
        }
      }
      if (!correct) joueur.elimine = true;
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    if (victoire25Lettres) break;
    joueursActifs = joueursActifs.filter(j => !j.elimine);
    if (partieAnnulee) return;
    if (reussitesCeTour === 0) {
      await ovl.sendMessage(ms_org, {
        text: _t("wcg.aucun_survivant_au_tour", {
          tour
        })
      });
      break;
    }
    if (joueursActifs.length > 1) {
      tour++;
      await ovl.sendMessage(ms_org, {
        text: _t("wcg.survivants_passage_au_tour", {
          v1: joueursActifs.map(j => `  • @${j.id.split("@")[0]}`).join('\n'),
          tour
        }),
        mentions: joueursActifs.map(j => j.id)
      });
      await new Promise(resolve => setTimeout(resolve, 2500));
    }
  }
  let final = "";
  if (victoire25Lettres) {
    const vainqueurs = joueursActifs.filter(j => !j.elimine);
    if (vainqueurs.length === 1) {
      final = `\n╔══════════════════╗\n` + `   🏆 VICTOIRE TOTALE 🏆\n` + `╚══════════════════╝\n\n` + `👑 Champion ultime : @${vainqueurs[0].id.split("@")[0]}\n` + `🎯 Score : ${vainqueurs[0].score} point${vainqueurs[0].score > 1 ? 's' : ''}\n` + `📈 Tours : ${tour}\n` + `🏅 Exploit : Mot de 25 lettres !\n\n`;
    } else {
      final = `\n╔══════════════════╗\n` + `   🏆 VICTOIRE TOTALE 🏆\n` + `╚══════════════════╝\n\n` + `👑 Champions : ${vainqueurs.map(v => `@${v.id.split("@")[0]}`).join(', ')}\n` + `📈 Tours : ${tour}\n` + `🏅 Exploit : Mots de 25 lettres !\n\n`;
    }
  } else if (joueursActifs.length === 1) {
    final = `\n╔══════════════════╗\n` + `     👑 VICTOIRE ! 👑\n` + `╚══════════════════╝\n\n` + `🏆 Vainqueur : @${joueursActifs[0].id.split("@")[0]}\n` + `🎯 Score : ${joueursActifs[0].score} point${joueursActifs[0].score > 1 ? 's' : ''}\n` + `📈 Tours complétés : ${tour}\n\n`;
  } else {
    final = `\n💥 Fin de partie - Aucun survivant\n\n`;
  }
  const scoresTries = [...joueurs.values()].sort((a, b) => b.score - a.score);
  final += _t("wcg.classement_final");
  scoresTries.forEach((j, index) => {
    const medaille = index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : `${index + 1}.`;
    final += _t("wcg.point", {
      medaille,
      v2: j.id.split("@")[0],
      score: j.score,
      v4: j.score > 1 ? 's' : ''
    });
  });
  final += _t("wcg.tapez_wcg_pour_rejouer");
  await ovl.sendMessage(ms_org, {
    text: final,
    mentions: [...joueurs.keys()]
  });
});
