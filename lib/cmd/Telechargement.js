import { trd } from "../lib/langue.js";
import { ovlcmd } from "../lib/ovlcmd.js";
import { fbdl, ttdl, igdl, twitterdl, ytdl, apkdl } from "../lib/dl.js";
import axios from "axios";
import fs from "fs";
import path from "path";
ovlcmd({
  nom_cmd: "song",
  classe: "Telechargement",
  react: "🎵",
  desc: trd("song.desc"),
  alias: ["play"]
}, async (ms_org, ovl, {
  arg,
  ms,
  repondre,
  msg_Repondu,
  t
}) => {
  let finalArg = arg;
  if (!finalArg.length && msg_Repondu) {
    const repTexte = msg_Repondu.conversation || msg_Repondu.extendedTextMessage?.text || "";
    if (typeof repTexte === "string") {
      const mots = repTexte.split(/ +/);
      const lien = mots.find(mot => mot.startsWith("https"));
      if (lien) finalArg = [lien];
    }
  }
  if (!finalArg.length) return repondre(t("commun.veuillez_specifier_un_titre"));
  try {
    const query = finalArg.join(" ");
    const info = await ytdl(query, "audio");
    const audio = info.yts[0];
    const caption = t("song.audio_titre_duree_vues", {
      title: audio.title,
      duration: audio.duration,
      views: audio.views,
      url: audio.url
    });
    await ovl.sendMessage(ms_org, {
      image: {
        url: audio.thumbnail
      },
      caption
    }, {
      quoted: ms
    });
    const response = await axios.get(`https://you-tube-dl-psi.vercel.app/youtube/download?url=${encodeURIComponent(info.ytdl.download)}`, {
      responseType: "arraybuffer"
    });
    const audioBuffer = Buffer.from(response.data);
    await ovl.sendMessage(ms_org, {
      audio: audioBuffer,
      mimetype: "audio/mpeg",
      caption: t("commun.powered_by_ovl_md_2")
    }, {
      quoted: ms
    });
  } catch (e) {
    console.error(e);
    repondre(t("song.erreur_lors_du_telechargemen"));
  }
});
ovlcmd({
  nom_cmd: "video",
  classe: "Telechargement",
  react: "🎥",
  desc: trd("video.desc")
}, async (ms_org, ovl, {
  arg,
  ms,
  repondre,
  msg_Repondu,
  t
}) => {
  let finalArg = arg;
  if (!finalArg.length && msg_Repondu) {
    const repTexte = msg_Repondu.conversation || msg_Repondu.extendedTextMessage?.text || "";
    if (typeof repTexte === "string") {
      const mots = repTexte.split(/ +/);
      const lien = mots.find(mot => mot.startsWith("https"));
      if (lien) finalArg = [lien];
    }
  }
  if (!finalArg.length) return repondre(t("commun.veuillez_specifier_un_titre"));
  try {
    const query = finalArg.join(" ");
    const info = await ytdl(query, "video");
    const video = info.yts[0];
    const caption = t("video.video_titre_duree_vues", {
      title: video.title,
      duration: video.duration,
      views: video.views,
      url: video.url
    });
    await ovl.sendMessage(ms_org, {
      image: {
        url: video.thumbnail
      },
      caption
    }, {
      quoted: ms
    });
    const response = await axios.get(`https://you-tube-dl-psi.vercel.app/youtube/download?url=${encodeURIComponent(info.ytdl.download)}`, {
      responseType: "arraybuffer"
    });
    const videoBuffer = Buffer.from(response.data);
    await ovl.sendMessage(ms_org, {
      video: videoBuffer,
      mimetype: "video/mp4",
      caption: t("commun.powered_by_ovl_md_2")
    }, {
      quoted: ms
    });
  } catch (e) {
    console.error(e);
    repondre(t("video.erreur_lors_du_telechargemen"));
  }
});
ovlcmd({
  nom_cmd: "yta",
  classe: "Telechargement",
  react: "🎧",
  desc: trd("yta.desc"),
  alias: ["ytmp3"]
}, async (ms_org, ovl, {
  arg,
  ms,
  repondre,
  msg_Repondu,
  t
}) => {
  let finalArg = arg;
  if (!finalArg.length && msg_Repondu) {
    const repTexte = msg_Repondu.conversation || msg_Repondu.extendedTextMessage?.text || "";
    if (typeof repTexte === "string") {
      const mots = repTexte.split(/ +/);
      const lien = mots.find(mot => mot.startsWith("https"));
      if (lien) finalArg = [lien];
    }
  }
  const link = finalArg.join(" ");
  if (!link.startsWith("https://")) return repondre(t("yta.exemple_yta_https_youtube"));
  try {
    const info = await ytdl(link, "audio");
    const response = await axios.get(`https://you-tube-dl-psi.vercel.app/youtube/download?url=${encodeURIComponent(info.ytdl.download)}`, {
      responseType: "arraybuffer"
    });
    const audioBuffer = Buffer.from(response.data);
    await ovl.sendMessage(ms_org, {
      audio: audioBuffer,
      mimetype: "audio/mpeg",
      caption: t("commun.powered_by_ovl_md_2")
    }, {
      quoted: ms
    });
  } catch (e) {
    console.error(e);
    repondre(t("yta.impossible_de_telecharger_l"));
  }
});
ovlcmd({
  nom_cmd: "ytv",
  classe: "Telechargement",
  react: "🎬",
  desc: trd("ytv.desc"),
  alias: ["ytmp4"]
}, async (ms_org, ovl, {
  arg,
  ms,
  repondre,
  msg_Repondu,
  t
}) => {
  let finalArg = arg;
  if (!finalArg.length && msg_Repondu) {
    const repTexte = msg_Repondu.conversation || msg_Repondu.extendedTextMessage?.text || "";
    if (typeof repTexte === "string") {
      const mots = repTexte.split(/ +/);
      const lien = mots.find(mot => mot.startsWith("https"));
      if (lien) finalArg = [lien];
    }
  }
  const link = finalArg.join(" ");
  if (!link.startsWith("https://")) return repondre(t("ytv.exemple_ytv_https_youtube"));
  try {
    const info = await ytdl(link, "video");
    const response = await axios.get(`https://you-tube-dl-psi.vercel.app/youtube/download?url=${encodeURIComponent(info.ytdl.download)}`, {
      responseType: "arraybuffer"
    });
    const videoBuffer = Buffer.from(response.data);
    await ovl.sendMessage(ms_org, {
      video: videoBuffer,
      mimetype: "video/mp4",
      caption: t("commun.powered_by_ovl_md_2")
    }, {
      quoted: ms
    });
  } catch (e) {
    console.error(e);
    repondre(t("ytv.impossible_de_telecharger_la"));
  }
});
ovlcmd({
  nom_cmd: "fbdl",
  classe: "Telechargement",
  react: "📥",
  alias: ["facebook", "facebockdl"],
  desc: trd("fbdl.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  let {
    arg,
    ms,
    msg_Repondu
  } = cmd_options;
  let finalArg = arg;
  if (!finalArg.length && msg_Repondu) {
    const repTexte = msg_Repondu.conversation || msg_Repondu.extendedTextMessage?.text || "";
    if (typeof repTexte === "string") {
      const mots = repTexte.split(/ +/);
      const lien = mots.find(mot => mot.startsWith("https"));
      if (lien) finalArg = [lien];
    }
  }
  const videoLink = finalArg.join(" ");
  if (!videoLink) {
    return ovl.sendMessage(ms_org, {
      text: t("fbdl.veuillez_fournir_un_lien")
    }, {
      quoted: ms
    });
  }
  try {
    const videoDownloadLink = await fbdl(videoLink);
    const response = await axios.get(videoDownloadLink, {
      responseType: "arraybuffer",
      headers: {
        "Accept": "application/octet-stream",
        "Content-Type": "application/octet-stream",
        "User-Agent": "GoogleBot"
      }
    });
    const videoBuffer = Buffer.from(response.data);
    return ovl.sendMessage(ms_org, {
      video: videoBuffer,
      caption: t("commun.powered_by_ovl_md")
    }, {
      quoted: ms
    });
  } catch (error) {
    ovl.sendMessage(ms_org, {
      text: t("commun.erreur_2", {
        message: error.message
      })
    }, {
      quoted: ms
    });
    console.error('Error:', error);
    return ovl.sendMessage(ms_org, {
      text: t("commun.erreur_2", {
        message: error.message
      })
    }, {
      quoted: ms
    });
  }
});
async function extractLink(arg, msg_Repondu) {
  let finalArg = arg;
  if (!finalArg.length && msg_Repondu) {
    const repTexte = msg_Repondu.conversation || msg_Repondu.extendedTextMessage?.text || "";
    if (typeof repTexte === "string") {
      const mots = repTexte.split(/ +/);
      const lien = mots.find(mot => mot.startsWith("https"));
      if (lien) finalArg = [lien];
    }
  }
  return finalArg.join(" ");
}
ovlcmd({
  nom_cmd: "tiktok",
  classe: "Telechargement",
  react: "📥",
  alias: ["ttdl", "tiktokdl", "ttvideo", "tiktokvideo"],
  desc: trd("tiktok.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  let {
    arg,
    ms,
    msg_Repondu
  } = cmd_options;
  const videoLink = await extractLink(arg, msg_Repondu);
  if (!videoLink) return ovl.sendMessage(ms_org, {
    text: t("commun.lien_tiktok_requis")
  }, {
    quoted: ms
  });
  try {
    const links = await ttdl(videoLink);
    if (!links.noWatermark) return ovl.sendMessage(ms_org, {
      text: t("tiktok.video_non_disponible")
    }, {
      quoted: ms
    });
    const file = await axios.get(links.noWatermark, {
      responseType: "arraybuffer",
      headers: {
        "User-Agent": "GoogleBot"
      }
    });
    await ovl.sendMessage(ms_org, {
      video: Buffer.from(file.data),
      caption: t("commun.powered_by_ovl_md")
    }, {
      quoted: ms
    });
  } catch (e) {
    ovl.sendMessage(ms_org, {
      text: t("commun.erreur_2", {
        message: e.message
      })
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "tiktokaudio",
  classe: "Telechargement",
  react: "🎵",
  alias: ["ttaudio", "ttmp3"],
  desc: trd("tiktokaudio.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  let {
    arg,
    ms,
    msg_Repondu
  } = cmd_options;
  const videoLink = await extractLink(arg, msg_Repondu);
  if (!videoLink) return ovl.sendMessage(ms_org, {
    text: t("commun.lien_tiktok_requis")
  }, {
    quoted: ms
  });
  try {
    const links = await ttdl(videoLink);
    if (!links.mp3) return ovl.sendMessage(ms_org, {
      text: t("tiktokaudio.audio_non_disponible")
    }, {
      quoted: ms
    });
    const file = await axios.get(links.mp3, {
      responseType: "arraybuffer",
      headers: {
        "User-Agent": "GoogleBot"
      }
    });
    await ovl.sendMessage(ms_org, {
      audio: Buffer.from(file.data),
      mimetype: "audio/mp4"
    }, {
      quoted: ms
    });
  } catch (e) {
    ovl.sendMessage(ms_org, {
      text: t("commun.erreur_2", {
        message: e.message
      })
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "tiktokimage",
  classe: "Telechargement",
  react: "🖼️",
  alias: ["ttimg", "ttslides"],
  desc: trd("tiktokimage.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  let {
    arg,
    ms,
    msg_Repondu
  } = cmd_options;
  const videoLink = await extractLink(arg, msg_Repondu);
  if (!videoLink) return ovl.sendMessage(ms_org, {
    text: t("commun.lien_tiktok_requis")
  }, {
    quoted: ms
  });
  try {
    const links = await ttdl(videoLink);
    if (!links.slides || links.slides.length === 0) {
      return ovl.sendMessage(ms_org, {
        text: t("commun.aucune_image_trouvee")
      }, {
        quoted: ms
      });
    }
    for (const imgUrl of links.slides) {
      const file = await axios.get(imgUrl, {
        responseType: "arraybuffer",
        headers: {
          "User-Agent": "GoogleBot"
        }
      });
      await ovl.sendMessage(ms_org, {
        image: Buffer.from(file.data)
      }, {
        quoted: ms
      });
    }
  } catch (e) {
    ovl.sendMessage(ms_org, {
      text: t("commun.erreur_2", {
        message: e.message
      })
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "igdl",
  classe: "Telechargement",
  react: "📥",
  alias: ["insta", "instadl", "instagram", "instagramdl"],
  desc: trd("igdl.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  let {
    arg,
    ms,
    msg_Repondu
  } = cmd_options;
  let finalArg = arg;
  if (!finalArg.length && msg_Repondu) {
    const repTexte = msg_Repondu.conversation || msg_Repondu.extendedTextMessage?.text || "";
    if (typeof repTexte === "string") {
      const mots = repTexte.split(/ +/);
      const lien = mots.find(mot => mot.startsWith("https"));
      if (lien) finalArg = [lien];
    }
  }
  const videoLink = finalArg.join(" ");
  if (!videoLink) {
    return ovl.sendMessage(ms_org, {
      text: t("igdl.veuillez_fournir_un_lien")
    }, {
      quoted: ms
    });
  }
  try {
    const downloadLinks = await igdl(videoLink);
    const video = await axios.get(downloadLinks.result.video, {
      responseType: "arraybuffer",
      headers: {
        "Accept": "application/octet-stream",
        "Content-Type": "application/octet-stream",
        "User-Agent": "GoogleBot"
      }
    });
    return ovl.sendMessage(ms_org, {
      video: Buffer.from(video.data),
      caption: t("commun.powered_by_ovl_md")
    }, {
      quoted: ms
    });
  } catch (error) {
    ovl.sendMessage(ms_org, {
      text: t("commun.erreur_2", {
        message: error.message
      })
    }, {
      quoted: ms
    });
    console.error("Error:", error);
  }
});
ovlcmd({
  nom_cmd: "twitterdl",
  classe: "Telechargement",
  react: "📥",
  alias: ["twitter", "twitdl"],
  desc: trd("twitterdl.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  let {
    arg,
    ms,
    msg_Repondu
  } = cmd_options;
  let finalArg = arg;
  if (!finalArg.length && msg_Repondu) {
    const repTexte = msg_Repondu.conversation || msg_Repondu.extendedTextMessage?.text || "";
    if (typeof repTexte === "string") {
      const mots = repTexte.split(/ +/);
      const lien = mots.find(mot => mot.startsWith("https"));
      if (lien) finalArg = [lien];
    }
  }
  const videoLink = finalArg.join(" ");
  if (!videoLink) {
    return ovl.sendMessage(ms_org, {
      text: t("twitterdl.veuillez_fournir_un_lien")
    }, {
      quoted: ms
    });
  }
  try {
    const downloadLinks = await twitterdl(videoLink);
    const video = await axios.get(downloadLinks.result.video, {
      responseType: "arraybuffer",
      headers: {
        "Accept": "application/octet-stream",
        "Content-Type": "application/octet-stream",
        "User-Agent": "GoogleBot"
      }
    });
    return ovl.sendMessage(ms_org, {
      video: Buffer.from(video.data),
      caption: t("commun.powered_by_ovl_md")
    }, {
      quoted: ms
    });
  } catch (error) {
    ovl.sendMessage(ms_org, {
      text: t("commun.erreur_2", {
        message: error.message
      })
    }, {
      quoted: ms
    });
    console.error("Error:", error);
  }
});
ovlcmd({
  nom_cmd: "app",
  classe: "Telechargement",
  react: "📥",
  desc: trd("app.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    repondre,
    arg,
    ms
  } = cmd_options;
  try {
    const appName = arg.join(" ");
    if (!appName) {
      return repondre(t("app.entrer_le_nom_de"));
    }
    const searchResults = await apkdl(appName, 1);
    if (searchResults.length === 0) {
      return repondre(t("app.application_non_existante_ve"));
    }
    const appData = searchResults[0];
    const fileSize = parseFloat(appData.size);
    if (isNaN(fileSize)) {
      return repondre(t("app.erreur_dans_la_taille"));
    }
    if (fileSize > 300) {
      return repondre(t("app.le_fichier_depasse_300"));
    }
    const downloadLink = appData.dllink;
    const captionText = "『 *ᴏᴠʟ-ᴍᴅ-ᴠ𝟹 ᴀᴘᴋ-ᴅʟ* 』\n\n" + "*📱ɴᴏᴍ :* " + appData.name + "\n*🆔ɪᴅ :* " + appData.package + "\n*📅ᴍɪsᴇ ᴀ̀ ᴊᴏᴜʀ:* " + appData.lastup + "\n*📦ᴛᴀɪʟʟᴇ :* " + appData.size + " MB\n";
    const apkFileName = (appData?.name || "Downloader") + ".apk";
    const filePath = apkFileName;
    const response = await axios.get(downloadLink, {
      responseType: "stream"
    });
    const fileWriter = fs.createWriteStream(filePath);
    response.data.pipe(fileWriter);
    await new Promise((resolve, reject) => {
      fileWriter.on("finish", resolve);
      fileWriter.on("error", reject);
    });
    const documentMessage = {
      document: fs.readFileSync(filePath),
      mimetype: "application/vnd.android.package-archive",
      fileName: apkFileName
    };
    await ovl.sendMessage(ms_org, {
      image: {
        url: appData.icon
      },
      caption: captionText
    }, {
      quoted: ms
    });
    await ovl.sendMessage(ms_org, documentMessage, {
      quoted: ms
    });
    fs.unlinkSync(filePath);
  } catch (error) {
    console.error("Erreur lors du traitement de la commande apk:", error);
    repondre(t("app.erreur_lors_du_traitement"));
  }
});
