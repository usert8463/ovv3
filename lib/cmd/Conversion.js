import { trd } from "../lib/langue.js";
import { ovlcmd } from "../lib/ovlcmd.js";
import fs from "fs";
import _wa_sticker_formatter from "wa-sticker-formatter";
import { execSync, exec, spawn, execFileSync } from "child_process";
import path from "path";
import config from "../../config.js";
import gTTS from "gtts";
import axios from "axios";
import FormData from "form-data";
import { readFileSync } from "fs";
import sharp from "sharp";
import { Ranks } from "../database/index.js";
import os from "os";
const {
  Sticker,
  StickerTypes
} = _wa_sticker_formatter;
let fusionCache = {};
async function uploadToCatbox(filePath) {
  try {
    const form = new FormData();
    form.append('reqtype', 'fileupload');
    form.append('fileToUpload', fs.createReadStream(filePath));
    const res = await axios.post('https://catbox.moe/user/api.php', form, {
      headers: form.getHeaders()
    });
    return res.data;
  } catch (error) {
    console.error("Erreur lors de l'upload sur Catbox:", error);
    throw new Error("Une erreur est survenue lors de l'upload du fichier.");
  }
}
const alea = ext => `${Math.floor(Math.random() * 10000)}${ext}`;

/** Vrai si le fichier (vidéo ou audio) contient au moins une piste audio exploitable. */
function hasAudioTrack(filePath) {
  try {
    const out = execFileSync("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", filePath]).toString();
    return out.trim().length > 0;
  } catch {
    return false;
  }
}
function ffmpegRun(args) {
  return new Promise((resolve, reject) => {
    const p = spawn("ffmpeg", args);
    let stderr = "";
    p.stderr.on("data", (d) => (stderr += d));
    p.on("error", reject);
    p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg (${code}) : ${stderr.slice(-300)}`))));
  });
}
/**
 * Prépare un fichier audio pour un sticker sonore WhatsApp (Ogg/Opus, 29s max, bien sous 1 Mo).
 * Renvoie le chemin du fichier généré, ou null si la source n'a pas de piste audio exploitable.
 */
async function extractStickerSound(filePath) {
  if (!hasAudioTrack(filePath)) return null;
  const out = path.join(os.tmpdir(), `ovl_snd_${Date.now()}_${Math.floor(Math.random() * 1e6)}.ogg`);
  await ffmpegRun(["-y", "-i", filePath, "-t", "29", "-vn", "-c:a", "libopus", "-b:a", "64k", "-ar", "48000", "-ac", "1", out]);
  return out;
}
/** Ajoute le son au payload d'un sticker si l'argument "aud" est demandé et que la source est une vidéo avec son. */
async function attachOptionalSound(payload, mediaPath, msg_cible, arg) {
  if (arg?.[0]?.toLowerCase() !== "aud" || !msg_cible.videoMessage) return null;
  const soundPath = await extractStickerSound(mediaPath).catch(() => null);
  if (soundPath) payload.sound = { url: soundPath };
  return soundPath;
}
const isSupportedFile = path => {
  const validExtensions = [".jpg", ".jpeg", ".png", ".webp", ".mp4", ".gif"];
  return validExtensions.some(ext => path.endsWith(ext));
};
ovlcmd({
  nom_cmd: "url",
  classe: "Conversion",
  react: "📤",
  desc: trd("url.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    msg_Repondu,
    ms
  } = cmd_options;
  const msg_cible = msg_Repondu || ms.message;
  if (!msg_cible) {
    return ovl.sendMessage(ms_org, {
      text: t("url.veuillez_mentionner_un_fichi")
    }, {
      quoted: ms
    });
  }
  const mediaMessage = msg_cible.imageMessage || msg_cible.videoMessage || msg_cible.documentMessage || msg_cible.audioMessage;
  if (!mediaMessage) {
    return ovl.sendMessage(ms_org, {
      text: t("url.type_de_fichier_non")
    }, {
      quoted: ms
    });
  }
  try {
    const media = await ovl.dl_save_media_ms(mediaMessage);
    const link = await uploadToCatbox(media);
    await ovl.sendMessage(ms_org, {
      text: link
    }, {
      quoted: ms
    });
  } catch (error) {
    console.error("Erreur lors de l'upload sur Catbox:", error);
    await ovl.sendMessage(ms_org, {
      text: t("url.erreur_lors_de_la")
    }, {
      quoted: ms
    });
  }
});
// Commande Sticker
ovlcmd({
  nom_cmd: "sticker",
  classe: "Conversion",
  react: "✍️",
  desc: trd("sticker.desc"),
  alias: ["s", "stick"]
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    cfg
  } = cmd_options;
  const {
    msg_Repondu,
    arg,
    ms
  } = cmd_options;
  const msg_cible = msg_Repondu || ms.message;
  if (!msg_cible) {
    return ovl.sendMessage(ms_org, {
      text: t("sticker.repondez_a_une_image")
    }, {
      quoted: ms
    });
  }
  let media;
  try {
    const mediaMessage = msg_cible.imageMessage || msg_cible.videoMessage;
    if (!mediaMessage) {
      return ovl.sendMessage(ms_org, {
        text: t("sticker.veuillez_repondre_a_une")
      }, {
        quoted: ms
      });
    }
    media = await ovl.dl_save_media_ms(mediaMessage);
    if (!media) {
      throw new Error("Impossible de télécharger le fichier.");
    }
    const buffer = fs.readFileSync(media);
    const sticker = new Sticker(buffer, {
      pack: cfg.STICKER_PACK_NAME,
      author: cfg.STICKER_AUTHOR_NAME,
      type: StickerTypes.FULL,
      quality: msg_cible.imageMessage ? 100 : 30
    });
    const stickerFileName = `${Math.floor(Math.random() * 10000)}.webp`;
    await sticker.toFile(stickerFileName);
    await ovl.sendMessage(ms_org, {
      sticker: fs.readFileSync(stickerFileName)
    }, {
      quoted: ms
    });
    fs.unlinkSync(media);
    fs.unlinkSync(stickerFileName);
  } catch (error) {
    console.error("Erreur lors de la création du sticker:", error);
    await ovl.sendMessage(ms_org, {
      text: t("commun.erreur_lors_de_la", {
        message: error.message
      })
    }, {
      quoted: ms
    });
  }
});

// Commande Crop
ovlcmd({
  nom_cmd: "crop",
  classe: "Conversion",
  react: "✂️",
  desc: trd("crop.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    cfg
  } = cmd_options;
  const {
    msg_Repondu,
    arg,
    ms
  } = cmd_options;
  const msg_cible = msg_Repondu || ms.message;
  if (!msg_cible) {
    return ovl.sendMessage(ms_org, {
      text: t("commun.repondez_a_une_image")
    }, {
      quoted: ms
    });
  }
  let media;
  try {
    const mediaMessage = msg_cible.imageMessage || msg_cible.videoMessage;
    if (!mediaMessage) {
      return ovl.sendMessage(ms_org, {
        text: t("commun.veuillez_repondre_a_une")
      }, {
        quoted: ms
      });
    }
    media = await ovl.dl_save_media_ms(mediaMessage);
    const buffer = fs.readFileSync(media);
    const sticker = new Sticker(buffer, {
      pack: cfg.STICKER_PACK_NAME,
      author: cfg.STICKER_AUTHOR_NAME,
      type: StickerTypes.CROPPED,
      quality: msg_cible.imageMessage ? 100 : 30
    });
    const stickerFileName = `${Math.floor(Math.random() * 10000)}.webp`;
    await sticker.toFile(stickerFileName);
    const payload = { sticker: fs.readFileSync(stickerFileName) };
    const soundPath = await attachOptionalSound(payload, media, msg_cible, arg);
    await ovl.sendMessage(ms_org, payload, {
      quoted: ms
    });
    fs.unlinkSync(media);
    fs.unlinkSync(stickerFileName);
    if (soundPath) fs.unlinkSync(soundPath);
  } catch (error) {
    console.error("Erreur lors de la création du sticker :", error);
    await ovl.sendMessage(ms_org, {
      text: t("commun.erreur_lors_de_la", {
        message: error.message
      })
    }, {
      quoted: ms
    });
  }
});

// Commande Circle
ovlcmd({
  nom_cmd: "circle",
  classe: "Conversion",
  react: "🔵",
  desc: trd("circle.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    cfg
  } = cmd_options;
  const {
    msg_Repondu,
    arg,
    ms
  } = cmd_options;
  const msg_cible = msg_Repondu || ms.message;
  if (!msg_cible) {
    return ovl.sendMessage(ms_org, {
      text: t("commun.repondez_a_une_image")
    }, {
      quoted: ms
    });
  }
  let media;
  try {
    const mediaMessage = msg_cible.imageMessage || msg_cible.videoMessage;
    if (!mediaMessage) {
      return ovl.sendMessage(ms_org, {
        text: t("commun.veuillez_repondre_a_une")
      }, {
        quoted: ms
      });
    }
    media = await ovl.dl_save_media_ms(mediaMessage);
    const buffer = fs.readFileSync(media);
    const sticker = new Sticker(buffer, {
      pack: cfg.STICKER_PACK_NAME,
      author: cfg.STICKER_AUTHOR_NAME,
      type: StickerTypes.CIRCLE,
      quality: msg_cible.imageMessage ? 100 : 30
    });
    const stickerFileName = `${Math.floor(Math.random() * 10000)}.webp`;
    await sticker.toFile(stickerFileName);
    const payload = { sticker: fs.readFileSync(stickerFileName) };
    const soundPath = await attachOptionalSound(payload, media, msg_cible, arg);
    await ovl.sendMessage(ms_org, payload, {
      quoted: ms
    });
    fs.unlinkSync(media);
    fs.unlinkSync(stickerFileName);
    if (soundPath) fs.unlinkSync(soundPath);
  } catch (error) {
    console.error("Erreur lors de la création du sticker :", error);
    await ovl.sendMessage(ms_org, {
      text: t("commun.erreur_lors_de_la", {
        message: error.message
      })
    }, {
      quoted: ms
    });
  }
});

// Commande Round
ovlcmd({
  nom_cmd: "round",
  classe: "Conversion",
  react: "🔲",
  desc: trd("round.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    cfg
  } = cmd_options;
  const {
    msg_Repondu,
    arg,
    ms
  } = cmd_options;
  const msg_cible = msg_Repondu || ms.message;
  if (!msg_cible) {
    return ovl.sendMessage(ms_org, {
      text: t("commun.repondez_a_une_image")
    }, {
      quoted: ms
    });
  }
  let media;
  try {
    const mediaMessage = msg_cible.imageMessage || msg_cible.videoMessage;
    if (!mediaMessage) {
      return ovl.sendMessage(ms_org, {
        text: t("commun.veuillez_repondre_a_une")
      }, {
        quoted: ms
      });
    }
    media = await ovl.dl_save_media_ms(mediaMessage);
    const buffer = fs.readFileSync(media);
    const sticker = new Sticker(buffer, {
      pack: cfg.STICKER_PACK_NAME,
      author: cfg.STICKER_AUTHOR_NAME,
      type: StickerTypes.ROUNDED,
      quality: msg_cible.imageMessage ? 100 : 30
    });
    const stickerFileName = `${Math.floor(Math.random() * 10000)}.webp`;
    await sticker.toFile(stickerFileName);
    const payload = { sticker: fs.readFileSync(stickerFileName) };
    const soundPath = await attachOptionalSound(payload, media, msg_cible, arg);
    await ovl.sendMessage(ms_org, payload, {
      quoted: ms
    });
    fs.unlinkSync(media);
    fs.unlinkSync(stickerFileName);
    if (soundPath) fs.unlinkSync(soundPath);
  } catch (error) {
    console.error("Erreur lors de la création du sticker :", error);
    await ovl.sendMessage(ms_org, {
      text: t("commun.erreur_lors_de_la", {
        message: error.message
      })
    }, {
      quoted: ms
    });
  }
});

// Commande Take
ovlcmd({
  nom_cmd: "take",
  classe: "Conversion",
  react: "✍️",
  desc: trd("take.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    msg_Repondu,
    arg,
    nom_Auteur_Message,
    ms
  } = cmd_options;
  if (!msg_Repondu || !msg_Repondu.stickerMessage) {
    return ovl.sendMessage(ms_org, {
      text: t("commun.repondez_a_un_sticker")
    }, {
      quoted: ms
    });
  }
  try {
    const stickerBuffer = await ovl.dl_save_media_ms(msg_Repondu.stickerMessage);
    const originalQuality = msg_Repondu.stickerMessage.quality || 40;
    const sticker = new Sticker(stickerBuffer, {
      pack: arg.join(' ') ? arg.join(' ') : nom_Auteur_Message,
      author: "",
      type: StickerTypes.FULL,
      quality: originalQuality
    });
    const stickerFileName = alea(".webp");
    await sticker.toFile(stickerFileName);
    const payload = { sticker: fs.readFileSync(stickerFileName) };
    // garde le son du sticker d'origine si le sticker cité en avait un (déjà conforme Ogg/Opus, pas besoin de reconvertir)
    let soundPath = null;
    if (msg_Repondu.stickerMessage.audioMessage) {
      soundPath = await ovl.dl_save_media_ms(msg_Repondu.stickerMessage.audioMessage).catch(() => null);
      if (soundPath) payload.sound = { url: soundPath };
    }
    await ovl.sendMessage(ms_org, payload, {
      quoted: ms
    });
    fs.unlinkSync(stickerFileName);
    if (soundPath) fs.unlinkSync(soundPath);
  } catch (error) {
    await ovl.sendMessage(ms_org, {
      text: t("take.erreur_lors_du_renommage", {
        message: error.message
      })
    }, {
      quoted: ms
    });
  }
});

// Commande As (sticker sonore) : soit une vidéo avec son d'un coup, soit sticker + audio en 2 envois (voir fusion)
let asCache = {};
ovlcmd({
  nom_cmd: "as",
  classe: "Conversion",
  react: "🔊",
  desc: trd("as.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    cfg,
    inst
  } = cmd_options;
  const {
    msg_Repondu,
    arg,
    auteur_Message,
    ms
  } = cmd_options;
  const key = `${inst.key}:${auteur_Message}`;
  asCache[key] = asCache[key] || {};

  if (msg_Repondu?.videoMessage) {
    let media;
    try {
      media = await ovl.dl_save_media_ms(msg_Repondu.videoMessage);
      const soundPath = await extractStickerSound(media);
      if (!soundPath) {
        return ovl.sendMessage(ms_org, { text: t("as.video_sans_son") }, { quoted: ms });
      }
      const sticker = new Sticker(fs.readFileSync(media), { pack: cfg.STICKER_PACK_NAME, author: cfg.STICKER_AUTHOR_NAME, type: StickerTypes.FULL, quality: 30 });
      const stickerFileName = alea(".webp");
      await sticker.toFile(stickerFileName);
      await ovl.sendMessage(ms_org, { sticker: fs.readFileSync(stickerFileName), sound: { url: soundPath } }, { quoted: ms });
      fs.unlinkSync(stickerFileName);
      fs.unlinkSync(soundPath);
    } catch (error) {
      await ovl.sendMessage(ms_org, { text: t("commun.erreur_lors_de_la", { message: error.message }) }, { quoted: ms });
    } finally {
      if (media) fs.unlinkSync(media);
    }
    return;
  }

  if (arg[0]?.toLowerCase() === "result") {
    const pending = asCache[key];
    if (!pending?.stickerPath || !pending?.audioPath) {
      return ovl.sendMessage(ms_org, { text: t("as.sticker_ou_audio_manquant") }, { quoted: ms });
    }
    try {
      await ovl.sendMessage(ms_org, { sticker: fs.readFileSync(pending.stickerPath), sound: { url: pending.audioPath } }, { quoted: ms });
    } catch (error) {
      await ovl.sendMessage(ms_org, { text: t("commun.erreur_lors_de_la", { message: error.message }) }, { quoted: ms });
    } finally {
      fs.unlinkSync(pending.stickerPath);
      fs.unlinkSync(pending.audioPath);
      delete asCache[key];
    }
    return;
  }

  if (msg_Repondu?.stickerMessage) {
    if (asCache[key].stickerPath) {
      return ovl.sendMessage(ms_org, { text: t("as.sticker_deja_enregistre") }, { quoted: ms });
    }
    asCache[key].stickerPath = await ovl.dl_save_media_ms(msg_Repondu.stickerMessage);
    return ovl.sendMessage(ms_org, { text: t(asCache[key].audioPath ? "as.sticker_ajoute_tapez_result" : "as.sticker_enregistre_repondez_audio") }, { quoted: ms });
  }

  if (msg_Repondu?.audioMessage) {
    if (asCache[key].audioPath) {
      return ovl.sendMessage(ms_org, { text: t("as.audio_deja_enregistre") }, { quoted: ms });
    }
    const rawAudio = await ovl.dl_save_media_ms(msg_Repondu.audioMessage);
    asCache[key].audioPath = (await extractStickerSound(rawAudio).catch(() => null)) || rawAudio;
    return ovl.sendMessage(ms_org, { text: t(asCache[key].stickerPath ? "as.audio_ajoute_tapez_result" : "as.audio_enregistre_repondez_sticker") }, { quoted: ms });
  }

  return ovl.sendMessage(ms_org, { text: t("as.usage") }, { quoted: ms });
});

// Commande ToImage

ovlcmd({
  nom_cmd: "toimage",
  classe: "Conversion",
  react: "✍️",
  desc: trd("toimage.desc"),
  alias: ["toimg", "photo"]
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    msg_Repondu,
    ms
  } = cmd_options;
  if (!msg_Repondu || !msg_Repondu.stickerMessage) {
    return ovl.sendMessage(ms_org, {
      text: t("commun.repondez_a_un_sticker")
    }, {
      quoted: ms
    });
  }
  try {
    const stickerBuffer = await ovl.dl_save_media_ms(msg_Repondu.stickerMessage);
    const imageBuffer = await sharp(stickerBuffer).png().toBuffer();
    await ovl.sendMessage(ms_org, {
      image: imageBuffer
    }, {
      quoted: ms
    });
  } catch (error) {
    await ovl.sendMessage(ms_org, {
      text: t("toimage.erreur_lors_de_la", {
        message: error.message
      })
    }, {
      quoted: ms
    });
  }
});

// Commande Write

ovlcmd({
  nom_cmd: "write",
  classe: "Conversion",
  react: "✍️",
  desc: trd("write.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    msg_Repondu,
    arg,
    ms
  } = cmd_options;
  if (!msg_Repondu || !arg[0]) {
    return ovl.sendMessage(ms_org, {
      text: t("write.veuillez_repondre_a_un")
    }, {
      quoted: ms
    });
  }
  const mediaMessage = msg_Repondu.imageMessage || msg_Repondu.videoMessage || msg_Repondu.stickerMessage;
  if (!mediaMessage) {
    return ovl.sendMessage(ms_org, {
      text: t("write.type_de_fichier_non")
    }, {
      quoted: ms
    });
  }
  try {
    const media = await ovl.dl_save_media_ms(mediaMessage);
    const image = sharp(media);
    const {
      width,
      height
    } = await image.metadata();
    const text = arg.join(" ").toUpperCase();
    let fontSize = Math.floor(width / 10);
    if (fontSize < 20) fontSize = 20;
    const lineHeight = fontSize * 1.2;
    const maxWidth = width * 0.8;
    function wrapText(text, maxWidth) {
      const words = text.split(" ");
      let lines = [];
      let line = "";
      words.forEach(word => {
        let testLine = line + word + " ";
        let testWidth = testLine.length * (fontSize * 0.6);
        if (testWidth > maxWidth && line !== "") {
          lines.push(line.trim());
          line = word + " ";
        } else {
          line = testLine;
        }
      });
      lines.push(line.trim());
      return lines;
    }
    const lines = wrapText(text, maxWidth);
    const svgText = lines.map((line, index) => `<text x="50%" y="${height - (lines.length - index) * lineHeight}" font-size="${fontSize}" font-family="Arial" fill="white" text-anchor="middle" stroke="black" stroke-width="${fontSize / 15}">${line}</text>`).join("");
    const svg = `<svg width="${width}" height="${height}">${svgText}</svg>`;
    const modifiedImage = await image.composite([{
      input: Buffer.from(svg),
      top: 0,
      left: 0
    }]).toBuffer();
    const fileName = `${Math.floor(Math.random() * 10000)}.webp`;
    await sharp(modifiedImage).webp().toFile(fileName);
    await ovl.sendMessage(ms_org, {
      sticker: fs.readFileSync(fileName)
    }, {
      quoted: ms
    }, {
      quoted: ms
    });
    fs.unlinkSync(fileName);
    fs.unlinkSync(media);
  } catch (error) {
    await ovl.sendMessage(ms_org, {
      text: t("write.une_erreur_est_survenue", {
        message: error.message
      })
    }, {
      quoted: ms
    });
  }
});
const remini = async (image, filterType) => {
  const availableFilters = ['enhance', 'recolor', 'dehaze'];
  const selectedFilter = availableFilters.includes(filterType) ? filterType : availableFilters[0];
  const apiUrl = `https://inferenceengine.vyro.ai/${selectedFilter}`;
  const form = new FormData();
  form.append('model_version', 1);
  const imageBuffer = Buffer.isBuffer(image) ? image : readFileSync(image);
  form.append('image', imageBuffer, {
    filename: 'enhance_image_body.jpg',
    contentType: 'image/jpeg'
  });
  const response = await axios.post(apiUrl, form, {
    headers: {
      ...form.getHeaders(),
      'User-Agent': 'okhttp/4.9.3',
      Connection: 'Keep-Alive',
      'Accept-Encoding': 'gzip'
    },
    responseType: 'arraybuffer'
  });
  return Buffer.from(response.data);
};
ovlcmd({
  nom_cmd: "remini",
  classe: "Conversion",
  react: "🖼️",
  desc: trd("remini.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    msg_Repondu,
    ms
  } = cmd_options;
  const msg_cible = msg_Repondu || ms.message;
  if (!msg_cible?.imageMessage) {
    return ovl.sendMessage(ms_org, {
      text: t("remini.veuillez_repondre_a_une")
    }, {
      quoted: ms
    });
  }
  try {
    const image = await ovl.dl_save_media_ms(msg_cible.imageMessage);
    if (!image) {
      return ovl.sendMessage(ms_org, {
        text: t("remini.impossible_de_telecharger_l")
      }, {
        quoted: ms
      });
    }
    try {
      const url = await uploadToCatbox(image);
      const rmImage = await axios.get(`https://www.itzky.xyz/api/remini?url=${url}`);
      await ovl.sendMessage(ms_org, {
        image: {
          url: rmImage.data.result
        },
        caption: t("commun.powered_by_ovl_md")
      }, {
        quoted: ms
      });
      return;
    } catch {}
    try {
      const enhancedImageBuffer = await remini(image, 'enhance');
      await ovl.sendMessage(ms_org, {
        image: enhancedImageBuffer,
        caption: t("commun.powered_by_ovl_md")
      }, {
        quoted: ms
      });
    } catch {
      await ovl.sendMessage(ms_org, {
        text: t("remini.une_erreur_est_survenue")
      }, {
        quoted: ms
      });
    }
  } catch {
    return ovl.sendMessage(ms_org, {
      text: t("remini.une_erreur_est_survenue_2")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "emix",
  classe: "Conversion",
  react: "🌟",
  desc: trd("emix.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    cfg
  } = cmd_options;
  const {
    arg,
    prefixe,
    ms
  } = cmd_options;
  if (!arg || arg.length < 1) return ovl.sendMessage(ms_org, {
    text: t("emix.example_emix", {
      prefixe
    })
  }, {
    quoted: ms
  });
  let [emoji1, emoji2] = arg[0].split(';');
  try {
    let response = await axios.get(`https://tenor.googleapis.com/v2/featured?key=AIzaSyAyimkuYQYF_FXVALexPuGQctUWRURdCYQ&contentfilter=high&media_filter=png_transparent&component=proactive&collection=emoji_kitchen_v5&q=${encodeURIComponent(emoji1)}_${encodeURIComponent(emoji2)}`);
    let data = response.data;
    if (!data.results || data.results.length === 0) {
      return ovl.sendMessage(ms_org, {
        text: t("emix.aucun_resultat_trouve_pour")
      }, {
        quoted: ms
      });
    }
    for (let res of data.results) {
      const imageBuffer = await axios.get(res.url, {
        responseType: 'arraybuffer'
      }).then(res => res.data);
      const sticker = new Sticker(imageBuffer, {
        pack: cfg.STICKER_PACK_NAME,
        author: cfg.STICKER_AUTHOR_NAME,
        type: StickerTypes.FULL,
        quality: 100
      });
      const stickerFileName = `${Math.floor(Math.random() * 10000)}.webp`;
      await sticker.toFile(stickerFileName);
      await ovl.sendMessage(ms_org, {
        sticker: fs.readFileSync(stickerFileName)
      }, {
        quoted: ms
      });
      fs.unlinkSync(stickerFileName);
    }
  } catch (error) {
    console.error('Erreur:', error);
    return ovl.sendMessage(ms_org, {
      text: t("emix.une_erreur_est_survenue")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "tts",
  classe: "Conversion",
  react: "🔊",
  desc: trd("tts.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    arg,
    prefixe,
    ms
  } = cmd_options;
  if (!arg[0]) {
    return ovl.sendMessage(ms_org, {
      text: t("tts.entrez_un_texte_a")
    }, {
      quoted: ms
    });
  }
  let lang = 'fr';
  let textToRead = arg.join(' ');
  if (arg[0].length === 2) {
    lang = arg[0];
    textToRead = arg.slice(1).join(' ');
  }
  try {
    const gtts = new gTTS(textToRead, lang);
    const audioPath = path.join(os.tmpdir(), `ovl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.mp3`);
    gtts.save(audioPath, function (err, result) {
      if (err) {
        return ovl.sendMessage(ms_org, {
          text: t("tts.une_erreur_est_survenue")
        }, {
          quoted: ms
        });
      }
      const audioBuffer = fs.readFileSync(audioPath);
      const message = {
        audio: audioBuffer,
        mimetype: "audio/mpeg",
        caption: `\`\`\`Powered By OVL-MD-V3\`\`\``
      };
      ovl.sendMessage(ms_org, message, {
        quoted: ms
      }).then(() => {
        fs.unlinkSync(audioPath);
      });
    });
  } catch (error) {
    return ovl.sendMessage(ms_org, {
      text: t("tts.une_erreur_est_survenue")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "attp",
  classe: "Conversion",
  react: "📥",
  desc: trd("attp.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    cfg
  } = cmd_options;
  const {
    arg,
    repondre,
    nom_Auteur_Message,
    ms
  } = cmd_options;
  if (!arg[0]) return repondre(t("commun.veuillez_fournir_du_texte"));
  const text = arg.join(' ');
  try {
    const response = await axios.get(`https://api-ovl.koyeb.app/attp?texte=${encodeURIComponent(text)}`, {
      responseType: 'arraybuffer'
    });
    const stickerBuffer = await new Sticker(response.data, {
      pack: cfg.STICKER_PACK_NAME,
      author: cfg.STICKER_AUTHOR_NAME,
      type: StickerTypes.FULL,
      quality: 90,
      background: "transparent"
    }).toBuffer();
    await ovl.sendMessage(ms_org, {
      sticker: stickerBuffer
    }, {
      quoted: ms
    });
  } catch (err) {
    console.error(err);
    repondre(t("attp.une_erreur_est_survenue"));
  }
});
ovlcmd({
  nom_cmd: "ttp",
  classe: "Conversion",
  react: "📥",
  desc: trd("ttp.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t,
    cfg
  } = cmd_options;
  const {
    arg,
    repondre,
    nom_Auteur_Message,
    ms
  } = cmd_options;
  if (!arg[0]) return repondre(t("commun.veuillez_fournir_du_texte"));
  const text = arg.join(' ');
  try {
    const response = await axios.get(`https://api-ovl.koyeb.app/ttp?texte=${encodeURIComponent(text)}`, {
      responseType: 'arraybuffer'
    });
    const stickerBuffer = await new Sticker(response.data, {
      pack: cfg.STICKER_PACK_NAME,
      author: cfg.STICKER_AUTHOR_NAME,
      type: StickerTypes.FULL,
      quality: 70,
      background: "transparent"
    }).toBuffer();
    await ovl.sendMessage(ms_org, {
      sticker: stickerBuffer
    }, {
      quoted: ms
    });
  } catch (err) {
    console.error(err);
    repondre(t("ttp.une_erreur_est_survenue"));
  }
});
async function convertWebpToMp4({
  file,
  filename,
  url
}) {
  try {
    if (!file && !url) throw new Error("Un fichier ou une URL est requis.");
    if (file && !filename) throw new Error("Le nom du fichier est requis pour les fichiers envoyés.");
    const form = new FormData();
    if (file) form.append("new-image", file, {
      filename
    });
    if (url) form.append("new-image-url", url);
    const uploadRes = await axios.post("https://ezgif.com/webp-to-mp4", form, {
      headers: form.getHeaders()
    });
    const redirOriginal = uploadRes?.request?.res?.responseUrl;
    if (!redirOriginal) throw new Error("Redirection introuvable.");
    const redirClean = redirOriginal.replace(/\.html$/, "");
    const id = redirClean.split("/").pop();
    const convRes = await axios.post(`${redirClean}?ajax=true`, new URLSearchParams({
      file: id,
      background: "#ffffff",
      backgroundc: "#ffffff",
      repeat: "1",
      ajax: "true"
    }), {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      }
    });
    const html = convRes.data.toString();
    const start = "\" controls><source src=\"";
    const end = "\" type=\"video/mp4\">Your browser";
    const mp4 = html.split(start)?.[1]?.split(end)?.[0];
    if (!mp4) throw new Error("Conversion échouée.");
    return "https:" + mp4.replace("https:", "");
  } catch (err) {
    throw new Error("Erreur conversion WebP → MP4 : " + err);
  }
}
ovlcmd({
  nom_cmd: "stickertovideo",
  classe: "Conversion",
  react: "🎞️",
  desc: trd("stickertovideo.desc"),
  alias: ["stovid"]
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    ms,
    repondre,
    msg_Repondu
  } = cmd_options;
  try {
    if (!msg_Repondu || !msg_Repondu.stickerMessage) {
      return ovl.sendMessage(ms_org, {
        text: t("commun.repondez_a_un_sticker")
      }, {
        quoted: ms
      });
    }
    const cheminFichier = await ovl.dl_save_media_ms(msg_Repondu.stickerMessage);
    const stream = fs.createReadStream(cheminFichier);
    const mp4Url = await convertWebpToMp4({
      file: stream,
      filename: "fichier.webp"
    });
    await ovl.sendMessage(ms_org, {
      video: {
        url: mp4Url
      },
      caption: t("commun.powered_by_ovl_md")
    }, {
      quoted: ms
    });
    fs.unlinkSync(cheminFichier);
  } catch (err) {
    console.error(err);
    repondre(t("stickertovideo.une_erreur_est_survenue"));
  }
});
ovlcmd({
  nom_cmd: "quotely",
  classe: "Conversion",
  react: "🖼️",
  desc: trd("quotely.desc"),
  alias: ["q"]
}, async (ms_org, ovl, {
  ms,
  msg_Repondu,
  repondre,
  auteur_Msg_Repondu,
  t,
  cfg
}) => {
  const text = msg_Repondu?.conversation || msg_Repondu?.extendedTextMessage?.text;
  if (!text) return repondre(t("quotely.veuillez_repondre_a_un"));
  let pfp;
  try {
    pfp = await ovl.profilePictureUrl(auteur_Msg_Repondu, "image");
  } catch (e) {
    pfp = "https://files.catbox.moe/8kvevz.jpg";
  }
  let tname;
  const user = await Ranks.findOne({
    where: {
      id: auteur_Msg_Repondu
    }
  });
  if (user.name) {
    tname = user.name;
  } else {
    tname = "OVL-MD-USER";
  }
  const couleurs = ["#FFFFFF", "#000000", "#1f1f1f", "#e3e3e3"];
  const backgroundColor = couleurs[Math.floor(Math.random() * couleurs.length)];
  const body = {
    type: "quote",
    format: "png",
    backgroundColor,
    width: 512,
    height: 512,
    scale: 3,
    messages: [{
      avatar: true,
      from: {
        first_name: tname,
        language_code: "fr",
        name: tname,
        photo: {
          url: pfp
        }
      },
      text,
      replyMessage: {}
    }]
  };
  try {
    const res = await axios.post("https://bot.lyo.su/quote/generate", body);
    const img = Buffer.from(res.data.result.image, "base64");
    const sticker = new Sticker(img, {
      pack: cfg.STICKER_PACK_NAME,
      author: cfg.STICKER_AUTHOR_NAME,
      type: StickerTypes.FULL,
      quality: 100
    });
    const stickerFileName = `/tmp/quotely_${Date.now()}.webp`;
    await sticker.toFile(stickerFileName);
    await ovl.sendMessage(ms_org, {
      sticker: fs.readFileSync(stickerFileName)
    }, {
      quoted: ms
    });
    fs.unlinkSync(stickerFileName);
  } catch (err) {
    console.error("Erreur Quotely :", err.message || err);
    return repondre(t("quotely.une_erreur_est_survenue"));
  }
});
ovlcmd({
  nom_cmd: "tovv",
  classe: "Outils",
  react: "👀",
  desc: trd("tovv.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    ms,
    msg_Repondu,
    repondre
  } = cmd_options;
  if (!msg_Repondu) {
    return repondre(t("tovv.veuillez_mentionner_un_messa"));
  }
  let viewOnceKey = Object.keys(msg_Repondu).find(key => key.startsWith("viewOnceMessage"));
  let vue_Unique_Message = msg_Repondu;
  if (viewOnceKey) {
    vue_Unique_Message = msg_Repondu[viewOnceKey].message;
  }
  if (vue_Unique_Message) {
    if (vue_Unique_Message.imageMessage && vue_Unique_Message.imageMessage.viewOnce == true || vue_Unique_Message.videoMessage && vue_Unique_Message.videoMessage.viewOnce == true || vue_Unique_Message.audioMessage && vue_Unique_Message.audioMessage.viewOnce == true) {
      return repondre(t("tovv.ce_message_est_un"));
    }
  }
  try {
    let media;
    let options = {
      quoted: ms
    };
    if (vue_Unique_Message.imageMessage) {
      media = await ovl.dl_save_media_ms(vue_Unique_Message.imageMessage);
      await ovl.sendMessage(ms_org, {
        image: {
          url: media
        },
        viewOnce: true,
        caption: vue_Unique_Message.imageMessage.caption || ""
      }, options);
    } else if (vue_Unique_Message.videoMessage) {
      media = await ovl.dl_save_media_ms(vue_Unique_Message.videoMessage);
      await ovl.sendMessage(ms_org, {
        video: {
          url: media
        },
        viewOnce: true,
        caption: vue_Unique_Message.videoMessage.caption || ""
      }, options);
    } else if (vue_Unique_Message.audioMessage) {
      media = await ovl.dl_save_media_ms(vue_Unique_Message.audioMessage);
      await ovl.sendMessage(ms_org, {
        audio: {
          url: media
        },
        viewOnce: true,
        mimetype: "audio/mp4",
        ptt: false
      }, options);
    } else {
      return repondre(t("commun.ce_type_de_message"));
    }
  } catch (_error) {
    console.error("Erreur lors de l'envoi du message en vue unique :", _error.message || _error);
    return repondre(t("commun.une_erreur_est_survenue"));
  }
});
ovlcmd({
  nom_cmd: "toaudio",
  classe: "Conversion",
  react: "🎧",
  desc: trd("toaudio.desc")
}, async (ms_org, ovl, {
  msg_Repondu,
  ms,
  t
}) => {
  if (!msg_Repondu || !msg_Repondu.videoMessage) {
    return ovl.sendMessage(ms_org, {
      text: t("toaudio.repondez_a_une_video")
    }, {
      quoted: ms
    });
  }
  try {
    const videoPath = await ovl.dl_save_media_ms(msg_Repondu.videoMessage);
    const output = path.join(os.tmpdir(), `aud_${Date.now()}.mp3`);
    await new Promise((resolve, reject) => {
      const ffmpeg = spawn('ffmpeg', ['-i', videoPath, '-vn', '-acodec', 'libmp3lame', '-q:a', '4', output]);
      ffmpeg.stderr.on('data', () => {});
      ffmpeg.on('close', code => {
        code === 0 ? resolve() : reject(new Error(`ffmpeg exited with code ${code}`));
      });
    });
    await ovl.sendMessage(ms_org, {
      audio: fs.readFileSync(output),
      mimetype: 'audio/mpeg'
    }, {
      quoted: ms
    });
    fs.unlinkSync(videoPath);
    fs.unlinkSync(output);
  } catch (err) {
    await ovl.sendMessage(ms_org, {
      text: t("toaudio.erreur_de_conversion", {
        message: err.message
      })
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "tovideo",
  classe: "Conversion",
  react: "🎬",
  desc: trd("tovideo.desc")
}, async (ms_org, ovl, {
  msg_Repondu,
  ms,
  t
}) => {
  if (!msg_Repondu || !msg_Repondu.audioMessage) {
    return ovl.sendMessage(ms_org, {
      text: t("tovideo.repondez_a_un_audio")
    }, {
      quoted: ms
    });
  }
  try {
    const audioPath = await ovl.dl_save_media_ms(msg_Repondu.audioMessage);
    const duration = parseFloat(execSync(`ffprobe -v error -show_entries format=duration -of default=nk=1:nw=1 "${audioPath}"`).toString().trim());
    const basename = path.basename(audioPath, path.extname(audioPath));
    const dir = path.dirname(audioPath);
    const output = path.join(dir, `${basename}.mp4`);
    await new Promise((resolve, reject) => {
      const ffmpeg = spawn('ffmpeg', ['-y', '-i', audioPath, '-f', 'lavfi', `-i`, `color=c=black:s=640x360:d=${duration}`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', output]);
      ffmpeg.stderr.on('data', () => {});
      ffmpeg.on('close', code => {
        code === 0 ? resolve() : reject(new Error(`ffmpeg exited with code ${code}`));
      });
    });
    await ovl.sendMessage(ms_org, {
      video: fs.readFileSync(output)
    }, {
      quoted: ms
    });
    fs.unlinkSync(audioPath);
    fs.unlinkSync(output);
  } catch (err) {
    await ovl.sendMessage(ms_org, {
      text: t("tovideo.erreur_de_conversion_en", {
        message: err.message
      })
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "fusion",
  classe: "Conversion",
  react: "🎬",
  desc: trd("fusion.desc")
}, async (ms_org, ovl, {
  msg_Repondu,
  ms,
  auteur_Message,
  arg,
  t
}) => {
  const userId = auteur_Message;
  fusionCache[userId] = fusionCache[userId] || {};
  if (arg[0]?.toLowerCase() === "result") {
    if (!fusionCache[userId].audioPath || !fusionCache[userId].videoPath) {
      return ovl.sendMessage(ms_org, {
        text: t("fusion.audio_ou_video_manquant")
      }, {
        quoted: ms
      });
    }
    const {
      audioPath,
      videoPath
    } = fusionCache[userId];
    const output = path.join(path.dirname(videoPath), `fusion_${Date.now()}.mp4`);
    try {
      await new Promise((resolve, reject) => {
        const ffmpeg = spawn("ffmpeg", ["-y", "-i", videoPath, "-i", audioPath, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", output]);
        ffmpeg.on("close", code => {
          code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}`));
        });
      });
      await ovl.sendMessage(ms_org, {
        video: fs.readFileSync(output)
      }, {
        quoted: ms
      });
      fs.unlinkSync(audioPath);
      fs.unlinkSync(videoPath);
      fs.unlinkSync(output);
      delete fusionCache[userId];
      return;
    } catch (e) {
      return ovl.sendMessage(ms_org, {
        text: t("fusion.erreur_lors_de_la")
      }, {
        quoted: ms
      });
    }
  }
  if (msg_Repondu?.audioMessage) {
    if (fusionCache[userId].audioPath) {
      return ovl.sendMessage(ms_org, {
        text: t("fusion.audio_deja_enregistre_envoye")
      }, {
        quoted: ms
      });
    }
    const audioPath = await ovl.dl_save_media_ms(msg_Repondu.audioMessage);
    fusionCache[userId].audioPath = audioPath;
    if (fusionCache[userId].videoPath) {
      return ovl.sendMessage(ms_org, {
        text: t("fusion.audio_ajoute_tapez_fusion")
      }, {
        quoted: ms
      });
    }
    return ovl.sendMessage(ms_org, {
      text: t("fusion.audio_enregistre_repondez_ma")
    }, {
      quoted: ms
    });
  }
  if (msg_Repondu?.videoMessage) {
    if (fusionCache[userId].videoPath) {
      return ovl.sendMessage(ms_org, {
        text: t("fusion.video_deja_enregistree_envoy")
      }, {
        quoted: ms
      });
    }
    const videoPath = await ovl.dl_save_media_ms(msg_Repondu.videoMessage);
    fusionCache[userId].videoPath = videoPath;
    if (fusionCache[userId].audioPath) {
      return ovl.sendMessage(ms_org, {
        text: t("fusion.video_ajoutee_tapez_fusion")
      }, {
        quoted: ms
      });
    }
    return ovl.sendMessage(ms_org, {
      text: t("fusion.video_enregistree_repondez_m")
    }, {
      quoted: ms
    });
  }
  return ovl.sendMessage(ms_org, {
    text: t("fusion.repondez_a_un_audio")
  }, {
    quoted: ms
  });
});
ovlcmd({
  nom_cmd: "tonotevideo",
  classe: "Conversion",
  react: "🎥",
  desc: trd("tonotevideo.desc"),
  alias: ["notevid", "nvid"]
}, async (ms_org, ovl, {
  msg_Repondu,
  ms,
  t
}) => {
  if (!msg_Repondu || !msg_Repondu.videoMessage) {
    return ovl.sendMessage(ms_org, {
      text: t("tonotevideo.repondez_a_une_video")
    }, {
      quoted: ms
    });
  }
  try {
    const videoPath = await ovl.dl_save_media_ms(msg_Repondu.videoMessage);
    await ovl.sendMessage(ms_org, {
      video: fs.readFileSync(videoPath),
      ptv: true
    }, {
      quoted: ms
    });
    fs.unlinkSync(videoPath);
  } catch (err) {
    await ovl.sendMessage(ms_org, {
      text: t("commun.erreur", {
        message: err.message
      })
    }, {
      quoted: ms
    });
  }
});
