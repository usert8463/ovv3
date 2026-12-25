import { trd } from "../lib/langue.js";
import { ovlcmd, cmd } from "../lib/ovlcmd.js";
import axios from "axios";
import wiki from "wikipedia";
import _wa_sticker_formatter from "wa-sticker-formatter";
import config from "../../config.js";
import __vitalets_google_translate_api from "@vitalets/google-translate-api";
import FormData from "form-data";
import { ytdl } from "../lib/dl.js";
import acrcloud from "acrcloud";
import fs from "fs";
const {
  Sticker,
  StickerTypes
} = _wa_sticker_formatter;
const {
  translate
} = __vitalets_google_translate_api;
async function searchImages(query) {
  try {
    const res = await axios.get("https://duckduckgo.com/", {
      params: {
        q: query
      },
      headers: {
        "user-agent": "Mozilla/5.0"
      }
    });
    const html = res.data;
    let token;
    const patterns = [/vqd="(.*?)"/, /vqd='(.*?)'/, /"vqd":"(.*?)"/, /vqd=([\d-]+)\&/];
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match) {
        token = match[1];
        break;
      }
    }
    if (!token) {
      throw new Error("Impossible de récupérer le token");
    }
    const imgRes = await axios.get("https://duckduckgo.com/i.js", {
      params: {
        q: query,
        vqd: token,
        o: "json",
        l: "fr-fr",
        p: "1"
      },
      headers: {
        referer: "https://duckduckgo.com/",
        "user-agent": "Mozilla/5.0",
        "x-requested-with": "XMLHttpRequest"
      }
    });
    return imgRes.data.results || [];
  } catch (e) {
    console.error(e);
    return [];
  }
}
ovlcmd({
  nom_cmd: "img",
  classe: "Search",
  react: "🔍",
  desc: trd("img.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    arg,
    ms
  } = cmd_options;
  const searchTerm = arg.join(" ");
  if (!searchTerm) {
    return ovl.sendMessage(ms_org, {
      text: t("img.exemple_img_luffy")
    }, {
      quoted: ms
    });
  }
  try {
    const results = await searchImages(searchTerm);
    if (!results || results.length === 0) {
      return ovl.sendMessage(ms_org, {
        text: t("commun.aucune_image_trouvee")
      }, {
        quoted: ms
      });
    }
    let sent = 0;
    let i = 0;
    while (sent < 5 && i < results.length) {
      const imgUrl = results[i].image;
      i++;
      if (!imgUrl) continue;
      try {
        await ovl.sendMessage(ms_org, {
          image: {
            url: imgUrl
          },
          caption: t("img.powered_by_ovl_md")
        }, {
          quoted: ms
        });
        sent++;
      } catch (e) {
        // on ignore silencieusement et on continue
        continue;
      }
    }
    if (sent === 0) {
      await ovl.sendMessage(ms_org, {
        text: t("img.impossible_d_envoyer_les")
      }, {
        quoted: ms
      });
    }
  } catch (err) {
    await ovl.sendMessage(ms_org, {
      text: t("img.erreur_lors_de_la")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "google",
  classe: "Search",
  desc: trd("google.desc"),
  alias: ["search"]
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    arg,
    ms
  } = cmd_options;
  if (!arg[0]) {
    return await ovl.sendMessage(ms_org, {
      text: t("google.entrez_un_terme_a")
    }, {
      quoted: ms
    });
  }
  const searchTerm = arg.join(" ");
  try {
    const response = await axios.get(`https://www.googleapis.com/customsearch/v1`, {
      params: {
        q: searchTerm,
        key: "AIzaSyDMbI3nvmQUrfjoCJYLS69Lej1hSXQjnWI",
        cx: "baf9bdb0c631236e5"
      }
    });
    if (!response.data.items || response.data.items.length === 0) {
      return await ovl.sendMessage(ms_org, {
        text: t("google.aucun_resultat_trouve_pour")
      }, {
        quoted: ms
      });
    }
    const results = response.data.items.slice(0, 3); // Limiter à 3 résultats

    let searchResultsMsg = `*🔍 Résultats de recherche pour : ${searchTerm}*\n\n`;
    results.forEach((result, index) => {
      searchResultsMsg += t("google.titre_description_lien", {
        v1: index + 1,
        title: result.title,
        snippet: result.snippet,
        link: result.link
      });
    });
    await ovl.sendMessage(ms_org, {
      text: searchResultsMsg
    }, {
      quoted: ms
    });
  } catch (error) {
    console.error("Erreur dans la recherche Google :", error);
    await ovl.sendMessage(ms_org, {
      text: t("google.une_erreur_est_survenue")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "wiki",
  classe: "Search",
  react: "📖",
  desc: trd("wiki.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    arg,
    ms
  } = cmd_options;
  if (!arg[0]) {
    return await ovl.sendMessage(ms_org, {
      text: t("wiki.entrez_un_terme_a")
    }, {
      quoted: ms
    });
  }
  const searchTerm = arg.join(" ");
  try {
    const con = await wiki.summary(searchTerm);
    const mess = `*📖Wikipédia :*\n\n*📌Titre:* ${con.title}\n\n*📃Description:* ${con.description}\n\n*📄Résumé:* ${con.extract}\n\n*🌐Lien:* ${con.content_urls.mobile.page}`;
    await ovl.sendMessage(ms_org, {
      text: mess
    }, {
      quoted: ms
    });
  } catch (error) {
    console.error("Erreur dans la recherche Wikipédia :", error);
    await ovl.sendMessage(ms_org, {
      text: t("wiki.une_erreur_est_survenue")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "github",
  classe: "Search",
  react: "🔍",
  desc: trd("github.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    arg,
    ms
  } = cmd_options;
  const username = arg.join(" ");
  if (!username) {
    return ovl.sendMessage(ms_org, {
      text: t("github.veuillez_fournir_un_nom")
    }, {
      quoted: ms
    });
  }
  try {
    const response = await axios.get(`https://api.github.com/users/${encodeURIComponent(username)}`);
    const data = response.data;
    const message = t("github.nom_d_utilisateur_nom", {
      login: data.login,
      v2: data.name || t("github.non_specifie"),
      v3: data.bio || t("github.aucune_bio"),
      v4: data.company || t("github.non_specifiee"),
      v5: data.location || t("github.non_specifiee"),
      html_url: data.html_url,
      followers: data.followers,
      following: data.following,
      public_repos: data.public_repos,
      v10: data.created_at.split("T")[0]
    });
    if (data.avatar_url) {
      await ovl.sendMessage(ms_org, {
        image: {
          url: data.avatar_url
        },
        caption: message
      }, {
        quoted: ms
      });
    } else {
      await ovl.sendMessage(ms_org, {
        text: message
      }, {
        quoted: ms
      });
    }
  } catch (error) {
    console.error("Erreur lors de la récupération des données GitHub :", error.message);
    ovl.sendMessage(ms_org, {
      text: t("github.impossible_de_recuperer_les", {
        message: error.message
      })
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "imdb",
  classe: "Search",
  react: "🎬",
  desc: trd("imdb.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    arg,
    ms
  } = cmd_options;
  const movieName = arg.join(" ");
  if (!movieName) {
    return ovl.sendMessage(ms_org, {
      text: t("imdb.veuillez_fournir_un_nom")
    }, {
      quoted: ms
    });
  }
  try {
    const response = await axios.get(`http://www.omdbapi.com/?apikey=742b2d09&t=${encodeURIComponent(movieName)}&plot=full&lang=fr`);
    const data = response.data;
    if (data.Response === "False") {
      return ovl.sendMessage(ms_org, {
        text: t("imdb.impossible_de_trouver_ce")
      }, {
        quoted: ms
      });
    }
    const trt_synopsis = await translate(data.Plot, {
      to: ovl.inst.lang
    }).then(res => res.text).catch(() => data.Plot);
    const trt_langue = await translate(data.Language, {
      to: ovl.inst.lang
    }).then(res => res.text).catch(() => data.Language);
    const trt_pays = await translate(data.Country, {
      to: ovl.inst.lang
    }).then(res => res.text).catch(() => data.Country);
    const trt_rec = await translate(data.Awards, {
      to: ovl.inst.lang
    }).then(res => res.text).catch(() => data.Awards);
    const imdbInfo = `⚍⚎⚎⚎⚎⚎⚎⚎⚎⚎⚎⚎⚎⚎⚎⚍\n` + `🎬 *IMDB MOVIE SEARCH*\n` + `⚎⚎⚎⚎⚎⚎⚎⚎⚎⚎⚎⚎⚎⚎⚎⚎\n` + `*🎞️ Titre :* ${data.Title}\n` + `*📅 Année :* ${data.Year}\n` + `*⭐ Classement :* ${data.Rated}\n` + `*📆 Sortie :* ${data.Released}\n` + `*⏳ Durée :* ${data.Runtime}\n` + `*🌀 Genre :* ${data.Genre}\n` + `*👨🏻‍💻 Réalisateur :* ${data.Director}\n` + `*✍ Scénariste :* ${data.Writer}\n` + `*👨 Acteurs :* ${data.Actors}\n` + `*📃 Synopsis :* ${trt_synopsis}\n` + `*🌐 Langue :* ${trt_langue}\n` + `*🌍 Pays :* ${trt_pays}\n` + `*🎖️ Récompenses :* ${trt_rec || "Aucune"}\n` + `*📦 Box-office :* ${data.BoxOffice || "Non disponible"}\n` + `*🏙️ Production :* ${data.Production || "Non spécifiée"}\n` + `*🌟 Note IMDb :* ${data.imdbRating} ⭐\n` + `*❎ Votes IMDb :* ${data.imdbVotes}`;
    if (data.Poster && data.Poster !== "N/A") {
      await ovl.sendMessage(ms_org, {
        image: {
          url: data.Poster
        },
        caption: imdbInfo
      }, {
        quoted: ms
      });
    } else {
      await ovl.sendMessage(ms_org, {
        text: imdbInfo
      }, {
        quoted: ms
      });
    }
  } catch (error) {
    console.error("Erreur lors de la récupération des données IMDB :", error.message);
    ovl.sendMessage(ms_org, {
      text: t("imdb.une_erreur_s_est", {
        message: error.message
      })
    }, {
      quoted: ms
    });
  }
});

ovlcmd({
  nom_cmd: "stickersearch",
  classe: "Search",
  react: "🖼️",
  desc: trd("stickersearch.desc"),
  alias: ["sstick"]
}, async (ms_org, ovl, cmd_options) => {
  const { t, cfg, arg, ms } = cmd_options;

  if (!arg.length) {
    return ovl.sendMessage(ms_org, {
      text: t("stickersearch.veuillez_fournir_un_terme")
    }, {
      quoted: ms
    });
  }

  const giphyApiKey = naoxb5ylKveBEE0K1DrOVGR8r06ldptm;

  if (!giphyApiKey) {
    return ovl.sendMessage(ms_org, {
      text: t("stickersearch.une_erreur_s_est")
    }, {
      quoted: ms
    });
  }

  try {
    const response = await axios.get(
      "https://api.giphy.com/v1/stickers/search",
      {
        params: {
          api_key: giphyApiKey,
          q: arg.join(" "),
          limit: 8,
          rating: "g"
        }
      }
    );

    const stickers = response.data.data || [];

    if (!stickers.length) {
      return ovl.sendMessage(ms_org, {
        text: t("stickersearch.aucun_sticker_trouve_pour")
      }, {
        quoted: ms
      });
    }

    for (const item of stickers) {
      const gifUrl =
        item.images?.original?.url ||
        item.images?.fixed_height?.url;

      if (!gifUrl) continue;

      const sticker = new Sticker(gifUrl, {
        pack: cfg.STICKER_PACK_NAME,
        author: cfg.STICKER_AUTHOR_NAME,
        type: StickerTypes.FULL,
        categories: ["🤩", "🎉"],
        id: item.id,
        quality: 60,
        background: "transparent"
      });

      const stickerBuffer = await sticker.toBuffer();

      await ovl.sendMessage(ms_org, {
        sticker: stickerBuffer
      }, {
        quoted: ms
      });
    }

  } catch (error) {
    console.error("STICKERSEARCH GIPHY:", error);

    await ovl.sendMessage(ms_org, {
      text: t("stickersearch.une_erreur_s_est")
    }, {
      quoted: ms
    });
  }
});

ovlcmd({
  nom_cmd: "meteo",
  classe: "Search",
  react: "🌦️",
  desc: trd("meteo.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const {
    arg,
    ms
  } = cmd_options;
  const cityName = arg.join(" ");
  if (!cityName) {
    return ovl.sendMessage(ms_org, {
      text: t("meteo.veuillez_fournir_un_nom")
    }, {
      quoted: ms
    });
  }
  try {
    const apiKey = "1ad47ec6172f19dfaf89eb3307f74785";
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cityName)}&units=metric&appid=${apiKey}`;
    const response = await axios.get(url);
    const data = response.data;
    const city = data.name;
    const country = data.sys.country;
    const temperature = data.main.temp;
    const feelsLike = data.main.feels_like;
    const minTemperature = data.main.temp_min;
    const maxTemperature = data.main.temp_max;
    const description = data.weather[0].description;
    const humidity = data.main.humidity;
    const windSpeed = data.wind.speed;
    const rainVolume = data.rain ? data.rain["1h"] || 0 : 0;
    const cloudiness = data.clouds.all;
    const sunrise = new Date(data.sys.sunrise * 1000);
    const sunset = new Date(data.sys.sunset * 1000);

    // Formatage des heures de lever et coucher du soleil (juste h:min:s)
    const formatTime = date => {
      const hours = date.getUTCHours().toString().padStart(2, '0');
      const minutes = date.getUTCMinutes().toString().padStart(2, '0');
      const seconds = date.getUTCSeconds().toString().padStart(2, '0');
      return `${hours}:${minutes}:${seconds}`;
    };
    const formattedSunrise = formatTime(sunrise);
    const formattedSunset = formatTime(sunset);
    const weatherMessage = `🌍 *Météo à ${city}, ${country}*  

🌡️ *Température :* ${temperature}°C  
🌡️ *Ressenti :* ${feelsLike}°C  
📉 *Température min :* ${minTemperature}°C  
📈 *Température max :* ${maxTemperature}°C  
📝 *Description :* ${description.charAt(0).toUpperCase() + description.slice(1)}  
💧 *Humidité :* ${humidity}%  
💨 *Vent :* ${windSpeed} m/s  
🌧️ *Précipitations (1h) :* ${rainVolume} mm  
☁️ *Nébulosité :* ${cloudiness}%  
🌄 *Lever du soleil (GMT) :* ${formattedSunrise}  
🌅 *Coucher du soleil (GMT) :* ${formattedSunset}`;
    await ovl.sendMessage(ms_org, {
      text: weatherMessage
    }, {
      quoted: ms
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des données météo :", error.message);
    await ovl.sendMessage(ms_org, {
      text: t("meteo.impossible_de_trouver_cette")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "anime",
  classe: "Search",
  react: "📺",
  desc: trd("anime.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t
  } = cmd_options;
  const link = "https://api.jikan.moe/v4/random/anime";
  try {
    const response = await axios.get(link);
    const data = response.data.data;
    const title = data.title;
    let synopsis = data.synopsis;
    const imageUrl = data.images.jpg.image_url;
    const episodes = data.episodes;
    const status = data.status;
    const trts = await translate(synopsis, {
      to: ovl.inst.lang
    }).then(res => res.text).catch(() => synopsis);
    const trt_status = await translate(status, {
      to: ovl.inst.lang
    }).then(res => res.text).catch(() => status);
    const message = t("anime.anime_aleatoire_titre_episod", {
      title,
      episodes,
      trt_status,
      url: data.url,
      trts
    });
    await ovl.sendMessage(ms_org, {
      image: {
        url: imageUrl
      },
      caption: message
    }, {
      quoted: cmd_options.ms
    });
  } catch (error) {
    console.error(error);
    ovl.sendMessage(ms_org, {
      text: t("anime.une_erreur_est_survenue")
    }, {
      quoted: cmd_options.ms
    });
  }
});
ovlcmd({
  nom_cmd: "lyrics",
  classe: "Search",
  react: "🎵",
  desc: trd("lyrics.desc")
}, async (ms_org, ovl, {
  arg,
  ms,
  repondre,
  t
}) => {
  const songName = arg.join(" ");
  if (!songName) return repondre(t("lyrics.veuillez_fournir_un_nom"));
  try {
    const apiUrl = `https://api.delirius.store/search/lyrics?query=${encodeURIComponent(songName)}`;
    const {
      data
    } = await axios.get(apiUrl);
    if (!data.status || !data.data?.lyrics) {
      return repondre(t("lyrics.paroles_introuvables_pour_ce"));
    }
    const {
      title,
      artists,
      album,
      duration,
      lyrics
    } = data.data;
    const caption = t("lyrics.ovl_md_lyrics_titre", {
      title,
      artists,
      v3: album || "N/A",
      v4: duration || "N/A",
      lyrics
    });
    await ovl.sendMessage(ms_org, {
      text: caption
    }, {
      quoted: ms
    });
  } catch (e) {
    console.error("Erreur API Lyrics :", e.message);
    repondre(t("lyrics.une_erreur_s_est"));
  }
});
const acr = new acrcloud({
  host: "identify-eu-west-1.acrcloud.com",
  access_key: "12e1a7cd0396b0c7419792fe23161175",
  access_secret: "IFXo3K5j6dwpFXMRR7FFitF1LWqx9jqj8KE6Cztj"
});
ovlcmd({
  nom_cmd: "shazam",
  classe: "Search",
  react: "🎵",
  desc: trd("shazam.desc"),
  alias: []
}, async (ms_org, ovl, {
  msg_Repondu,
  ms,
  repondre,
  t
}) => {
  let mediaMessage = null;
  if (msg_Repondu?.audioMessage) mediaMessage = msg_Repondu.audioMessage;else if (msg_Repondu?.videoMessage) mediaMessage = msg_Repondu.videoMessage;else if (ms.message?.videoMessage) mediaMessage = ms.message.videoMessage;
  if (!mediaMessage) {
    return repondre(t("shazam.repondez_a_un_audio"));
  }
  try {
    const media = await ovl.dl_save_media_ms(mediaMessage);
    let buffer = fs.readFileSync(media);
    const maxi = 1 * 1024 * 1024;
    if (buffer.length > maxi) buffer = buffer.slice(0, maxi);
    const result = await acr.identify(buffer);
    if (result.status.code !== 0 || !result.metadata?.music?.length) {
      return repondre(t("shazam.impossible_d_identifier_la"));
    }
    const song = result.metadata.music[0];
    const title = song.title || "Inconnu";
    const artist = song.artists?.map(a => a.name).join(", ") || "Inconnu";
    const album = song.album?.name || "Inconnu";
    const genre = song.genres?.map(g => g.name).join(", ") || "N/A";
    const release = song.release_date || "N/A";
    const info = await ytdl(`${title} ${artist}`, "audio");
    const ytUrl = info.yts[0].url || "Aucun lien trouvé";
    const caption = t("shazam.ovl_shazam_titre_artiste", {
      title,
      artist,
      album,
      genre,
      release,
      ytUrl
    });
    await ovl.sendMessage(ms_org, {
      text: caption
    }, {
      quoted: ms
    });
  } catch (err) {
    console.error("Erreur Shazam :", err);
    repondre(t("shazam.echec_de_la_reconnaissance"));
  }
});
