import { ovlcmd } from "../lib/ovlcmd.js";
import axios from "axios";
import fs from "fs";
import child_process from "child_process";
const reactions = {
  embrasser: {
    endpoint: "kiss",
    caption: "embrasse"
  },
  caliner: {
    endpoint: "cuddle",
    caption: "fait un câlin à"
  },
  tapoter: {
    endpoint: "pat",
    caption: "tapote"
  },
  gifler: {
    endpoint: "slap",
    caption: "gifle"
  },
  punch: {
    endpoint: "punch",
    caption: "donne un coup de poing à"
  },
  mordre: {
    endpoint: "bite",
    caption: "mord"
  },
  pousser: {
    endpoint: "kick",
    caption: "donne un coup de pied à"
  },
  lappillow: {
    endpoint: "lappillow",
    caption: "utilise comme oreiller"
  },
  tenir_main: {
    endpoint: "handhold",
    caption: "tient la main de"
  },
  bisou: {
    endpoint: "peck",
    caption: "fait un bisou à"
  },
  baiser: {
    endpoint: "blowkiss",
    caption: "envoie un baiser à"
  },
  lecher: {
    endpoint: "lick",
    caption: "lèche"
  },
  chatouiller: {
    endpoint: "tickle",
    caption: "chatouille"
  },
  nya: {
    endpoint: "nya",
    caption: "fait nya nya avec"
  },
  rougir: {
    endpoint: "blush",
    caption: "rougit devant"
  },
  sourire: {
    endpoint: "smile",
    caption: "sourit à"
  },
  rire: {
    endpoint: "laugh",
    caption: "rit avec"
  },
  heureux: {
    endpoint: "happy",
    caption: "est heureux avec"
  },
  pleurer: {
    endpoint: "cry",
    caption: "pleure avec"
  },
  dormir: {
    endpoint: "sleep",
    caption: "dort avec"
  },
  penser: {
    endpoint: "think",
    caption: "réfléchit à"
  },
  confus: {
    endpoint: "confused",
    caption: "est confus à propos de"
  },
  choque: {
    endpoint: "shocked",
    caption: "est choqué par"
  },
  ennuyer: {
    endpoint: "bored",
    caption: "s'ennuie avec"
  },
  bouder: {
    endpoint: "pout",
    caption: "boude contre"
  },
  facher: {
    endpoint: "angry",
    caption: "se fâche contre"
  },
  refuser: {
    endpoint: "nope",
    caption: "refuse catégoriquement"
  },
  hausser_epaules: {
    endpoint: "shrug",
    caption: "hausse les épaules devant"
  },
  saluer: {
    endpoint: "wave",
    caption: "salue"
  },
  applaudir: {
    endpoint: "clap",
    caption: "applaudit"
  },
  highfive: {
    endpoint: "highfive",
    caption: "fait un high-five à"
  },
  handshake: {
    endpoint: "handshake",
    caption: "serre la main de"
  },
  salute: {
    endpoint: "salute",
    caption: "fait un salut militaire à"
  },
  hocher_tete: {
    endpoint: "nod",
    caption: "hoche la tête devant"
  },
  secouer: {
    endpoint: "shake",
    caption: "secoue"
  },
  danser: {
    endpoint: "dance",
    caption: "danse avec"
  },
  tourner: {
    endpoint: "spin",
    caption: "tourne autour de"
  },
  courir: {
    endpoint: "run",
    caption: "court avec"
  },
  remuer_queue: {
    endpoint: "wag",
    caption: "remue la queue devant"
  },
  clin_oeil: {
    endpoint: "wink",
    caption: "fait un clin d'œil à"
  },
  bailler: {
    endpoint: "yawn",
    caption: "baille devant"
  },
  regarder: {
    endpoint: "stare",
    caption: "fixe"
  },
  smug: {
    endpoint: "smug",
    caption: "regarde avec arrogance"
  },
  facepalm: {
    endpoint: "facepalm",
    caption: "fait un facepalm à cause de"
  },
  tableflip: {
    endpoint: "tableflip",
    caption: "retourne la table à cause de"
  },
  shoot: {
    endpoint: "shoot",
    caption: "fait une animation de tir avec"
  },
  yeet: {
    endpoint: "yeet",
    caption: "lance"
  },
  bonk: {
    endpoint: "bonk",
    caption: "donne un bonk à"
  },
  nourrir: {
    endpoint: "feed",
    caption: "nourrit"
  },
  porter: {
    endpoint: "carry",
    caption: "porte"
  },
  kabedon: {
    endpoint: "kabedon",
    caption: "fait un kabedon devant"
  },
  poke: {
    endpoint: "poke",
    caption: "pique"
  },
  calin: {
    endpoint: "hug",
    caption: "fait un gros câlin à"
  },
  tirer_langue: {
    endpoint: "bleh",
    caption: "tire la langue à"
  },
  thumbsup: {
    endpoint: "thumbsup",
    caption: "fait un pouce levé à"
  },
  lurk: {
    endpoint: "lurk",
    caption: "observe discrètement"
  },
  teehee: {
    endpoint: "teehee",
    caption: "rigole discrètement avec"
  }
};
const headers = {
  "User-Agent": "OVL-MD-V3/1.0"
};
function isGroupJid(jid) {
  return typeof jid === "string" && jid.endsWith("@g.us");
}
function generateCaption(action, auteur, cible) {
  return `@${auteur.split("@")[0]} ${action} @${cible.split("@")[0]}`;
}
function generateGroupCaption(action, auteur) {
  return `@${auteur.split("@")[0]} ${action} tout le monde`;
}
function getTargetJid(auteur_Message, getJid, auteur_Msg_Repondu) {
  if (auteur_Msg_Repondu) {
    return auteur_Msg_Repondu;
  }
  const mention = auteur_Message.match(/@(\d+)/);
  if (mention) {
    return getJid(`${mention[1]}`);
  }
  return "quelqu'un@";
}
function convertGifToVideo(gifBuffer, outputPath) {
  return new Promise((resolve, reject) => {
    const inputPath = `${outputPath}.gif`;
    try {
      fs.writeFileSync(inputPath, gifBuffer);
    } catch (error) {
      reject(error);
      return;
    }
    child_process.execFile("ffmpeg", ["-y", "-i", inputPath, "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-movflags", "+faststart", outputPath], error => {
      fs.unlink(inputPath, () => {});
      if (error) {
        reject(error);
        return;
      }
      resolve(outputPath);
    });
  });
}
async function getReactionMedia(endpoint) {
  const apiUrl = `https://nekos.best/api/v2/${endpoint}`;
  const response = await axios.get(apiUrl, {
    headers,
    timeout: 15000
  });
  const gifUrl = response.data?.results?.[0]?.url;
  if (!gifUrl) {
    throw new Error("Aucune animation trouvée");
  }
  const gifResponse = await axios.get(gifUrl, {
    responseType: "arraybuffer",
    headers,
    timeout: 30000
  });
  return Buffer.from(gifResponse.data);
}
async function addReactionCommand(commandName, endpoint, captionText) {
  ovlcmd({
    nom_cmd: commandName,
    classe: "reactions",
    react: "🎭"
  }, async (ms_org, ovl, {
    ms,
    repondre,
    auteur_Message,
    getJid,
    auteur_Msg_Repondu,
    t
  }) => {
    let outputPath = null;
    try {
      const auteur = ms.key.participant || ms.key.remoteJid;
      const cible = getTargetJid(auteur_Message || "", getJid, auteur_Msg_Repondu);
      if (!cible && isGroupJid(ms_org)) {
        const gifBuffer = await getReactionMedia(endpoint);
        outputPath = `/tmp/ovl_${Date.now()}_${Math.random().toString(36).slice(2)}.mp4`;
        await convertGifToVideo(gifBuffer, outputPath);
        const metadata = await ovl.groupMetadata(ms_org);
        const mentions = metadata.participants.map(participant => participant.id).filter(Boolean);
        const caption = generateGroupCaption(captionText, auteur);
        await ovl.sendMessage(ms_org, {
          video: fs.readFileSync(outputPath),
          gifPlayback: true,
          caption,
          mentions
        }, {
          quoted: ms
        });
        return;
      }
      if (!cible) {
        return repondre(t("reaction.mentionne_quelqu_un_ou", {
          commandName
        }));
      }
      const gifBuffer = await getReactionMedia(endpoint);
      outputPath = `/tmp/ovl_${Date.now()}_${Math.random().toString(36).slice(2)}.mp4`;
      await convertGifToVideo(gifBuffer, outputPath);
      const caption = generateCaption(captionText, auteur, cible);
      await ovl.sendMessage(ms_org, {
        video: fs.readFileSync(outputPath),
        gifPlayback: true,
        caption,
        mentions: [auteur, cible]
      }, {
        quoted: ms
      });
    } catch (error) {
      console.error(`Erreur réaction ${commandName}:`, error.message);
      await repondre(t("reaction.une_erreur_est_survenue"));
    } finally {
      if (outputPath && fs.existsSync(outputPath)) {
        fs.unlink(outputPath, () => {});
      }
    }
  });
}
(async () => {
  for (const [commandName, reaction] of Object.entries(reactions)) {
    await addReactionCommand(commandName, reaction.endpoint, reaction.caption);
  }
})();
