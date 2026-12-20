import { trd } from "../lib/langue.js";
import { ovlcmd, cmd } from "../lib/ovlcmd.js";
import { readFileSync as _readFileSync } from "node:fs";
const THEMES_RAW = _readFileSync(new URL("../data/theme.json", import.meta.url), "utf8");
import config from "../../config.js";
import __vitalets_google_translate_api from "@vitalets/google-translate-api";
import axios from "axios";
import fs from "fs";
import path from "path";
import { WA_CONF } from "../database/index.js";
import _tempmail_lol from "tempmail.lol";
import JavaScriptObfuscator from "javascript-obfuscator";
import { exec } from "child_process";
import AdmZip from "adm-zip";
import os from "os";
import { createRequire } from "node:module";
const {
  translate
} = __vitalets_google_translate_api;
const {
  TempMail
} = _tempmail_lol;
const pkg = createRequire(import.meta.url)("../../package.json");
const prefixe = config.PREFIXE;
function stylize(text) {
  const normal = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const small = 'ᴀʙᴄᴅᴇғɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ' + 'ᴀʙᴄᴅᴇғɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ' + '0123456789';
  return text.split('').map(c => {
    const i = normal.indexOf(c);
    return i !== -1 ? small[i] : c;
  }).join('');
}
const contextInfo = {
  forwardingScore: 1,
  isForwarded: true,
  forwardedNewsletterMessageInfo: {
    newsletterJid: '120363371282577847@newsletter',
    newsletterName: 'ᴏᴠʟ-ᴍᴅ-ᴠ𝟹'
  }
};
ovlcmd({
  nom_cmd: "test",
  classe: "Outils",
  react: "🌟",
  desc: trd("test.desc")
}, async (ms_org, ovl, {
  ms,
  repondre,
  arg,
  db,
  t: _t,
  cfg
}) => {
  try {
    const themePath = './lib/data/theme.json';
    const rawData = THEMES_RAW;
    const themes = JSON.parse(rawData);
    const [settings] = await db(WA_CONF).findOrCreate({
      where: {
        id: '1'
      },
      defaults: {
        id: '1',
        mention: '1'
      }
    });
    const menu = _t("test.bienvenue_sur_ovl_md", {
      PREFIXE: cfg.PREFIXE
    });
    let lien;
    if (settings.mention.startsWith("[")) {
      const list = JSON.parse(settings.mention);
      lien = list[Math.floor(Math.random() * list.length)];
    } else if (settings.mention.startsWith("http://") || settings.mention.startsWith("https://")) {
      const list = JSON.parse(settings.mention);
      lien = list[Math.floor(Math.random() * list.length)];
    } else {
      const selectedTheme = themes.find(t => t.id === settings.mention);
      if (!selectedTheme) throw new Error("Thème introuvable");
      lien = selectedTheme.theme[Math.floor(Math.random() * selectedTheme.theme.length)];
    }
    if (lien.endsWith(".mp4")) {
      await ovl.sendMessage(ms_org, {
        video: {
          url: lien
        },
        caption: stylize(menu),
        gifPlayback: true
      }, {
        quoted: ms
      });
    } else {
      await ovl.sendMessage(ms_org, {
        image: {
          url: lien
        },
        caption: stylize(menu)
      }, {
        quoted: ms
      });
    }
  } catch (e) {
    console.error("Erreur dans test:", e);
    const fallback = `🌐 Bienvenue sur *OVL-MD-V3*, votre bot WhatsApp multi-device.\n🔍 Tapez *${cfg.PREFIXE}menu* pour voir toutes les commandes disponibles.\n> ©2025 OVL-MD-V3 By *AINZ*`;
    await ovl.sendMessage(ms_org, {
      text: stylize(fallback)
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "description",
  classe: "Outils",
  desc: trd("description.desc"),
  alias: ["desc", "help"]
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  try {
    const {
      arg,
      ms
    } = cmd_options;
    const commandes = cmd;
    if (arg.length) {
      const recherche = arg[0].toLowerCase();
      if (recherche === "all") {
        let message = _t("description.toutes_les_commandes_disponi");
        commandes.forEach(c => {
          message += _t("description.alias_classe", {
            nom_cmd: c.nom_cmd,
            desc: c.desc,
            v3: c.alias.join(", "),
            classe: c.classe
          });
        });
        return await ovl.sendMessage(ms_org, {
          text: message
        }, {
          quoted: ms
        });
      }
      if (recherche === "cat") {
        const classes = [...new Set(commandes.map(c => c.classe))];
        let message = _t("description.categories_disponibles");
        classes.forEach(classe => {
          const cmds = commandes.filter(c => c.classe === classe);
          message += `📁 *${classe}* (${cmds.length})\n`;
          cmds.forEach(c => {
            message += ` ┗ 🧩 *${c.nom_cmd}* — _${c.desc}_\n`;
          });
          message += "\n";
        });
        return await ovl.sendMessage(ms_org, {
          text: message
        }, {
          quoted: ms
        });
      }
      if (recherche.startsWith("cat=")) {
        const classeDemandee = recherche.split("cat=")[1].toLowerCase();
        const classesExistantes = [...new Set(commandes.map(c => c.classe.toLowerCase()))];
        if (!classesExistantes.includes(classeDemandee)) {
          return await ovl.sendMessage(ms_org, {
            text: _t("description.categorie_introuvable_utilis", {
              classeDemandee
            })
          }, {
            quoted: ms
          });
        }
        const commandesClasse = commandes.filter(c => c.classe.toLowerCase() === classeDemandee);
        let message = _t("description.commandes_de_la_categorie", {
          classeDemandee,
          length: commandesClasse.length
        });
        commandesClasse.forEach(c => {
          message += _t("description.alias", {
            nom_cmd: c.nom_cmd,
            desc: c.desc,
            v3: c.alias.join(", ")
          });
        });
        return await ovl.sendMessage(ms_org, {
          text: message
        }, {
          quoted: ms
        });
      }
      const commandeTrouvee = commandes.find(c => c.nom_cmd.toLowerCase() === recherche || c.alias.map(a => a.toLowerCase()).includes(recherche));
      if (commandeTrouvee) {
        const detail = `🧩 *Détails de la commande :*\n\n` + `🔹 *Nom* : ${commandeTrouvee.nom_cmd}\n` + `📚 *Alias* : [${commandeTrouvee.alias.join(", ")}]\n` + `🗂️ *Classe* : ${commandeTrouvee.classe}\n` + `📝 *Description* : ${commandeTrouvee.desc}`;
        return await ovl.sendMessage(ms_org, {
          text: detail
        }, {
          quoted: ms
        });
      } else {
        return await ovl.sendMessage(ms_org, {
          text: _t("description.commande_ou_alias_introuvabl", {
            recherche
          })
        }, {
          quoted: ms
        });
      }
    }
    const menu = _t("description.menu_d_aide_des");
    await ovl.sendMessage(ms_org, {
      text: menu
    }, {
      quoted: ms
    });
  } catch (error) {
    console.error("Erreur dans description :", error);
    await ovl.sendMessage(ms_org, {
      text: _t("description.une_erreur_s_est")
    }, {
      quoted: cmd_options.ms
    });
  }
});
ovlcmd({
  nom_cmd: "theme",
  classe: "Outils",
  react: "🎨",
  desc: trd("theme.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t,
    db,
    cfg
  } = cmd_options;
  const {
    arg,
    ms,
    repondre,
    prenium_id
  } = cmd_options;
  try {
    if (!prenium_id) {
      return repondre(_t("commun.vous_n_avez_pas"));
    }
    const themePath = './lib/data/theme.json';
    const rawData = THEMES_RAW;
    const themesData = JSON.parse(rawData);
    const [settings] = await db(WA_CONF).findOrCreate({
      where: {
        id: '1'
      },
      defaults: {
        id: '1',
        mention: '1'
      }
    });
    const afficherAide = () => {
      const exemple = `${cfg.PREFIXE}theme 2`;
      const exempleUrl = `${cfg.PREFIXE}theme https://exemple.com/theme1.jpg;https://exemple.com/theme2.png`;
      return ovl.sendMessage(ms_org, {
        text: _t("theme.utilisation_de_la_commande", {
          PREFIXE: cfg.PREFIXE,
          PREFIXE2: cfg.PREFIXE,
          PREFIXE3: cfg.PREFIXE,
          exemple,
          exempleUrl
        })
      }, {
        quoted: ms
      });
    };
    if (arg.length === 0) return afficherAide();
    const sousCmd = arg.join(" ").toLowerCase();
    if (sousCmd === "list") {
      let msg = _t("theme.liste_des_themes_disponibles");
      themesData.forEach((theme, i) => {
        msg += `${i + 1}. ${theme.nom}\n`;
      });
      return ovl.sendMessage(ms_org, {
        image: {
          url: 'https://files.catbox.moe/6xlk10.jpg'
        },
        caption: msg
      }, {
        quoted: ms
      });
    }
    if (sousCmd.startsWith("http://") || sousCmd.startsWith("https://")) {
      const urls = arg.join(" ").split(";").map(u => u.trim()).filter(u => u.length > 0);
      const urlRegex = /^https?:\/\/.+/i;
      for (const u of urls) {
        if (!urlRegex.test(u)) return repondre(_t("theme.url_invalide", {
          u
        }));
      }
      settings.mention = JSON.stringify(urls);
      await settings.save();
      return ovl.sendMessage(ms_org, {
        text: _t("theme.theme_s_personnalise_s", {
          length: urls.length
        })
      }, {
        quoted: ms
      });
    }
    const numero = parseInt(sousCmd, 10);
    if (isNaN(numero) || numero < 1 || numero > themesData.length) {
      return ovl.sendMessage(ms_org, {
        text: _t("theme.numero_invalide_utilise_them", {
          PREFIXE: cfg.PREFIXE
        })
      }, {
        quoted: ms
      });
    }
    const selectedTheme = themesData[numero - 1];
    const themeId = selectedTheme.id;
    settings.mention = themeId;
    await settings.save();
    return ovl.sendMessage(ms_org, {
      text: _t("theme.theme_selectionne_avec_succe", {
        nom: selectedTheme.nom
      })
    }, {
      quoted: ms
    });
  } catch (err) {
    console.error("Erreur dans la commande theme :", err);
    return ovl.sendMessage(ms_org, {
      text: _t("theme.une_erreur_est_survenue")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "menu",
  classe: "Outils",
  react: "🔅",
  desc: trd("menu.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t,
    cfg,
    db
  } = cmd_options;
  const {
    ms,
    arg
  } = cmd_options;
  try {
    const seconds = process.uptime();
    const j = Math.floor(seconds / 86400);
    const h = Math.floor(seconds / 3600 % 24);
    const m = Math.floor(seconds % 3600 / 60);
    const s = Math.floor(seconds % 60);
    let uptime = "";
    if (j > 0) uptime += `${j}J `;
    if (h > 0) uptime += `${h}H `;
    if (m > 0) uptime += `${m}M `;
    if (s > 0) uptime += `${s}S`;
    const dateObj = new Date();
    const dateStr = dateObj.toLocaleDateString(ovl.inst.locale);
    const heureStr = dateObj.toLocaleTimeString(ovl.inst.locale);
    const platform = process.platform;
    const commandes = cmd;
    const cmd_classe = {};
    commandes.forEach(c => {
      if (!cmd_classe[c.classe]) cmd_classe[c.classe] = [];
      cmd_classe[c.classe].push(c);
    });
    const classesSorted = Object.keys(cmd_classe).sort((a, b) => a.localeCompare(b, undefined, {
      sensitivity: "base"
    }));
    classesSorted.forEach(classe => {
      cmd_classe[classe].sort((a, b) => a.nom_cmd.localeCompare(b.nom_cmd, undefined, {
        numeric: true
      }));
    });
    let menu = "";
    if (arg.length === 0) {
      menu += _t("menu.prefixe_owner_commandes_upti", {
        NOM_BOT: cfg.NOM_BOT,
        PREFIXE: cfg.PREFIXE,
        NOM_OWNER: cfg.NOM_OWNER,
        length: commandes.length,
        v5: uptime.trim(),
        dateStr,
        heureStr,
        platform,
        version: pkg.version
      });
      menu += _t("menu.categories");
      classesSorted.forEach((classe, i) => {
        menu += `├ ߷ ${i + 1} • ${classe}\n`;
      });
      menu += "╰───────────────────╯\n";
      menu += _t("menu.tape_menu_numero_ou", {
        PREFIXE: cfg.PREFIXE,
        PREFIXE2: cfg.PREFIXE,
        PREFIXE3: cfg.PREFIXE,
        PREFIXE4: cfg.PREFIXE,
        PREFIXE5: cfg.PREFIXE
      });
    } else if (arg[0].toLowerCase() === "allmenu") {
      menu += _t("menu.toutes_les_commandes");
      commandes.forEach(c => {
        menu += `├ ߷ [${c.classe}] ${c.nom_cmd}\n`;
      });
      menu += "╰───────────────────────────╯\n";
    } else {
      const inputRaw = arg.join(" ").toLowerCase();
      let classeSelectionnee = null;
      const inputNumber = parseInt(inputRaw, 10);
      if (!isNaN(inputNumber)) {
        if (inputNumber < 1 || inputNumber > classesSorted.length) {
          return ovl.sendMessage(ms_org, {
            text: _t("menu.categorie_introuvable", {
              v1: arg[0]
            })
          }, {
            quoted: ms
          });
        }
        classeSelectionnee = classesSorted[inputNumber - 1];
      } else {
        classeSelectionnee = classesSorted.find(c => c.toLowerCase() === inputRaw);
        if (!classeSelectionnee) {
          return ovl.sendMessage(ms_org, {
            text: _t("menu.categorie_introuvable", {
              v1: arg.join(" ")
            })
          }, {
            quoted: ms
          });
        }
      }
      menu += `╭────⟪ ${classeSelectionnee.toUpperCase()} ⟫────╮\n`;
      cmd_classe[classeSelectionnee].forEach(c => {
        menu += `├ ߷ ${c.nom_cmd}\n`;
      });
      menu += _t("menu.tape_menu_pour_revenir", {
        PREFIXE: cfg.PREFIXE
      });
    }
    const [settings] = await db(WA_CONF).findOrCreate({
      where: {
        id: "1"
      },
      defaults: {
        id: "1",
        mention: "1"
      }
    });
    const themePath = "./lib/data/theme.json";
    const rawData = THEMES_RAW;
    const themes = JSON.parse(rawData);
    let lien;
    if (settings.mention.startsWith("[")) {
      const list = JSON.parse(settings.mention);
      lien = list[Math.floor(Math.random() * list.length)];
    } else if (settings.mention.startsWith("http")) {
      const list = JSON.parse(settings.mention);
      lien = list[Math.floor(Math.random() * list.length)];
    } else {
      const selectedTheme = themes.find(t => t.id === settings.mention);
      if (!selectedTheme) throw new Error();
      lien = selectedTheme.theme[Math.floor(Math.random() * selectedTheme.theme.length)];
    }
    try {
      if (lien && lien.endsWith(".mp4")) {
        await ovl.sendMessage(ms_org, {
          video: {
            url: lien
          },
          caption: stylize(menu),
          gifPlayback: true
        }, {
          quoted: ms
        });
      } else if (lien) {
        await ovl.sendMessage(ms_org, {
          image: {
            url: lien
          },
          caption: stylize(menu)
        }, {
          quoted: ms
        });
      } else {
        throw new Error();
      }
    } catch {
      await ovl.sendMessage(ms_org, {
        text: stylize(menu)
      }, {
        quoted: ms
      });
    }
  } catch {
    await ovl.sendMessage(ms_org, {
      text: _t("menu.une_erreur_est_survenue")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "allmenu",
  classe: "Outils",
  react: "📜",
  desc: trd("allmenu.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t,
    cfg,
    db
  } = cmd_options;
  const {
    ms
  } = cmd_options;
  try {
    const seconds = process.uptime();
    const j = Math.floor(seconds / 86400);
    const h = Math.floor(seconds / 3600 % 24);
    const m = Math.floor(seconds % 3600 / 60);
    const s = Math.floor(seconds % 60);
    let uptime = "";
    if (j > 0) uptime += `${j}J `;
    if (h > 0) uptime += `${h}H `;
    if (m > 0) uptime += `${m}M `;
    if (s > 0) uptime += `${s}S`;
    const dateObj = new Date();
    const dateStr = dateObj.toLocaleDateString(ovl.inst.locale);
    const heureStr = dateObj.toLocaleTimeString(ovl.inst.locale);
    const platform = process.platform;
    const commandes = cmd;
    const cmd_classe = {};
    commandes.forEach(cmd => {
      if (!cmd_classe[cmd.classe]) cmd_classe[cmd.classe] = [];
      cmd_classe[cmd.classe].push(cmd);
    });
    const classesSorted = Object.keys(cmd_classe).sort((a, b) => a.localeCompare(b));
    for (const classe of classesSorted) {
      cmd_classe[classe].sort((a, b) => a.nom_cmd.localeCompare(b.nom_cmd, undefined, {
        numeric: true
      }));
    }
    let menu = _t("allmenu.prefixe_owner_commandes_upti", {
      NOM_BOT: cfg.NOM_BOT,
      PREFIXE: cfg.PREFIXE,
      NOM_OWNER: cfg.NOM_OWNER,
      length: commandes.length,
      v5: uptime.trim(),
      dateStr,
      heureStr,
      platform,
      version: pkg.version
    });
    for (const classe of classesSorted) {
      menu += `╭──⟪ ${classe.toUpperCase()} ⟫──╮\n`;
      cmd_classe[classe].forEach(cmd => {
        menu += `├ ߷ ${cmd.nom_cmd}\n`;
      });
      menu += `╰──────────────────╯\n\n`;
    }
    menu += _t("allmenu.2025_ovl_md_v2");
    const [settings] = await db(WA_CONF).findOrCreate({
      where: {
        id: '1'
      },
      defaults: {
        id: '1',
        mention: '1'
      }
    });
    const themeId = settings.mention;
    const themePath = './lib/data/theme.json';
    const rawData = THEMES_RAW;
    const themes = JSON.parse(rawData);
    let lien;
    if (settings.mention.startsWith("[")) {
      const list = JSON.parse(settings.mention);
      lien = list[Math.floor(Math.random() * list.length)];
    } else if (settings.mention.startsWith("http://") || settings.mention.startsWith("https://")) {
      const list = JSON.parse(settings.mention);
      lien = list[Math.floor(Math.random() * list.length)];
    } else {
      const selectedTheme = themes.find(t => t.id === settings.mention);
      if (!selectedTheme) throw new Error("Thème introuvable");
      lien = selectedTheme.theme[Math.floor(Math.random() * selectedTheme.theme.length)];
    }
    try {
      if (lien && lien.endsWith(".mp4")) {
        await ovl.sendMessage(ms_org, {
          video: {
            url: lien
          },
          caption: stylize(menu),
          gifPlayback: true
        }, {
          quoted: ms
        });
      } else if (lien) {
        await ovl.sendMessage(ms_org, {
          image: {
            url: lien
          },
          caption: stylize(menu)
        }, {
          quoted: ms
        });
      } else {
        throw new Error("Aucun thème trouvé");
      }
    } catch (e) {
      await ovl.sendMessage(ms_org, {
        text: stylize(menu)
      }, {
        quoted: ms
      });
    }
  } catch (error) {
    await ovl.sendMessage(ms_org, {
      text: _t("allmenu.une_erreur_est_survenue")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "vv",
  classe: "Outils",
  react: "👀",
  desc: trd("vv.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  const {
    ms,
    msg_Repondu,
    repondre
  } = cmd_options;
  if (!msg_Repondu) {
    return repondre(_t("commun.veuillez_mentionner_un_messa"));
  }
  let viewOnceKey = Object.keys(msg_Repondu).find(key => key.startsWith("viewOnceMessage"));
  let vue_Unique_Message = msg_Repondu;
  if (viewOnceKey) {
    vue_Unique_Message = msg_Repondu[viewOnceKey].message;
  }
  if (vue_Unique_Message) {
    if (vue_Unique_Message.imageMessage && vue_Unique_Message.imageMessage.viewOnce !== true || vue_Unique_Message.videoMessage && vue_Unique_Message.videoMessage.viewOnce !== true || vue_Unique_Message.audioMessage && vue_Unique_Message.audioMessage.viewOnce !== true) {
      return repondre(_t("vv.ce_message_n_est"));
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
        caption: vue_Unique_Message.imageMessage.caption || ""
      }, options);
    } else if (vue_Unique_Message.videoMessage) {
      media = await ovl.dl_save_media_ms(vue_Unique_Message.videoMessage);
      await ovl.sendMessage(ms_org, {
        video: {
          url: media
        },
        caption: vue_Unique_Message.videoMessage.caption || ""
      }, options);
    } else if (vue_Unique_Message.audioMessage) {
      media = await ovl.dl_save_media_ms(vue_Unique_Message.audioMessage);
      await ovl.sendMessage(ms_org, {
        audio: {
          url: media
        },
        mimetype: "audio/mp4",
        ptt: false
      }, options);
    } else {
      return repondre(_t("commun.ce_type_de_message"));
    }
  } catch (error) {
    console.error("❌ Erreur lors de l'envoi du message en vue unique :", error);
    return repondre(_t("commun.une_erreur_est_survenue"));
  }
});
ovlcmd({
  nom_cmd: "vv2",
  classe: "Outils",
  react: "👀",
  desc: trd("vv2.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  const {
    ms,
    id_Bot,
    msg_Repondu,
    repondre
  } = cmd_options;
  if (!msg_Repondu) {
    return repondre(_t("commun.veuillez_mentionner_un_messa"));
  }
  let viewOnceKey = Object.keys(msg_Repondu).find(key => key.startsWith("viewOnceMessage"));
  let vue_Unique_Message = msg_Repondu;
  if (viewOnceKey) {
    vue_Unique_Message = msg_Repondu[viewOnceKey].message;
  }
  if (vue_Unique_Message) {
    if (vue_Unique_Message.imageMessage && vue_Unique_Message.imageMessage.viewOnce !== true || vue_Unique_Message.videoMessage && vue_Unique_Message.videoMessage.viewOnce !== true || vue_Unique_Message.audioMessage && vue_Unique_Message.audioMessage.viewOnce !== true) {
      return; // repondre("Ce message n'est pas un message en vue unique.");
    }
  }
  try {
    let media;
    let options = {
      quoted: ms
    };
    if (vue_Unique_Message.imageMessage) {
      media = await ovl.dl_save_media_ms(vue_Unique_Message.imageMessage);
      await ovl.sendMessage(id_Bot, {
        image: {
          url: media
        },
        caption: vue_Unique_Message.imageMessage.caption || ""
      }, options);
    } else if (vue_Unique_Message.videoMessage) {
      media = await ovl.dl_save_media_ms(vue_Unique_Message.videoMessage);
      await ovl.sendMessage(id_Bot, {
        video: {
          url: media
        },
        caption: vue_Unique_Message.videoMessage.caption || ""
      }, options);
    } else if (vue_Unique_Message.audioMessage) {
      media = await ovl.dl_save_media_ms(vue_Unique_Message.audioMessage);
      await ovl.sendMessage(id_Bot, {
        audio: {
          url: media
        },
        mimetype: "audio/mp4",
        ptt: false
      }, options);
    } else {
      return; //repondre("Ce type de message en vue unique n'est pas pris en charge.");
    }
  } catch (_error) {
    console.error("❌ Erreur lors de l'envoi du message en vue unique :", _error.message || _error);
    return; // repondre("Une erreur est survenue lors du traitement du message.");
  }
});
ovlcmd({
  nom_cmd: "ping",
  classe: "Outils",
  react: "🏓",
  desc: trd("ping.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  const start = Date.now();
  const msg_envoye = await ovl.sendMessage(ms_org, {
    text: _t("ping.ovl_md_v2_ping")
  }, {
    quoted: cmd_options.ms
  });
  const end = Date.now();
  const latency = end - start;
  await ovl.sendMessage(ms_org, {
    edit: msg_envoye.key,
    text: _t("ping.pong_latence_ms", {
      latency
    })
  });
});
ovlcmd({
  nom_cmd: "uptime",
  classe: "Outils",
  react: "⏱️",
  desc: trd("uptime.desc"),
  alias: ["upt"]
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  const seconds = process.uptime();
  const j = Math.floor(seconds / 86400);
  const h = Math.floor(seconds / 3600 % 24);
  const m = Math.floor(seconds % 3600 / 60);
  const s = Math.floor(seconds % 60);
  let uptime = '';
  if (j > 0) uptime += `${j}J `;
  if (h > 0) uptime += `${h}H `;
  if (m > 0) uptime += `${m}M `;
  if (s > 0) uptime += `${s}S`;
  await ovl.sendMessage(ms_org, {
    text: _t("uptime.temps_de_fonctionnement", {
      uptime
    })
  }, {
    quoted: cmd_options.ms
  });
});
ovlcmd({
  nom_cmd: "translate",
  classe: "Outils",
  react: "🌍",
  desc: trd("translate.desc"),
  alias: ["trt"]
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  const {
    arg,
    ms,
    msg_Repondu
  } = cmd_options;
  let lang, text;
  if (msg_Repondu && arg.length === 1) {
    lang = arg[0];
    text = msg_Repondu.conversation || msg_Repondu.extendedTextMessage?.text;
  } else if (arg.length >= 2) {
    lang = arg[0];
    text = arg.slice(1).join(" ");
  } else {
    return await ovl.sendMessage(ms_org, {
      text: _t("translate.utilisation_translate_langue", {
        prefixe,
        prefixe2: prefixe
      })
    }, {
      quoted: ms
    });
  }
  try {
    const result = await translate(text, {
      to: lang
    });
    await ovl.sendMessage(ms_org, {
      text: _t("translate.traduction", {
        lang,
        text: result.text
      })
    }, {
      quoted: ms
    });
  } catch (error) {
    console.error("Erreur lors de la traduction:", error);
    await ovl.sendMessage(ms_org, {
      text: _t("translate.erreur_lors_de_la")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "capture",
  classe: "Outils",
  react: "📸",
  desc: trd("capture.desc")
}, async (ms_org, ovl, {
  arg,
  ms,
  t: _t
}) => {
  if (!arg[0]) {
    return ovl.sendMessage(ms_org, {
      text: _t("capture.entrez_un_lien")
    }, {
      quoted: ms
    });
  }
  const url = arg[0];
  try {
    const screenshot = await axios.get(`https://eliteprotech-apis.zone.id/ssweb?url=${encodeURIComponent(url)}`, {
      responseType: 'arraybuffer'
    });
    await ovl.sendMessage(ms_org, {
      image: screenshot.data,
      caption: _t("capture.voici_la_capture_d", {
        url
      })
    }, {
      quoted: ms
    });
  } catch (error) {
    console.error('Erreur lors de la capture de l\'écran:', error.message);
    await ovl.sendMessage(ms_org, {
      text: _t("capture.une_erreur_est_survenue")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "system_status",
  classe: "Outils",
  react: "🖥️",
  desc: trd("system_status.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  const platform = os.platform();
  const arch = os.arch();
  const cpus = os.cpus();
  const totalMemory = (os.totalmem() / (1024 * 1024 * 1024)).toFixed(2);
  const freeMemory = (os.freemem() / (1024 * 1024 * 1024)).toFixed(2);
  const hostname = os.hostname();
  const loadAverage = os.loadavg();
  const uptimeSeconds = os.uptime();
  const j = Math.floor(uptimeSeconds / 86400);
  const h = Math.floor(uptimeSeconds / 3600 % 24);
  const m = Math.floor(uptimeSeconds % 3600 / 60);
  const s = Math.floor(uptimeSeconds % 60);
  let uptime = '';
  if (j > 0) uptime += `${j}J `;
  if (h > 0) uptime += `${h}H `;
  if (m > 0) uptime += `${m}M `;
  if (s > 0) uptime += `${s}S`;
  const cpuUsage = cpus.map(cpu => {
    let total = 0;
    for (const type in cpu.times) {
      total += cpu.times[type];
    }
    const usage = (100 - cpu.times.idle / total * 100).toFixed(2);
    return usage + "%";
  }).join(", ");
  const serverSpeed = (100 - loadAverage[0] * 100 / cpus.length).toFixed(2);
  await ovl.sendMessage(ms_org, {
    text: _t("system_status.etat_du_systeme_vitesse", {
      serverSpeed,
      v2: loadAverage.map(l => l.toFixed(2)).join(", "),
      v3: uptime.trim(),
      platform,
      arch,
      length: cpus.length,
      cpuUsage,
      totalMemory,
      freeMemory,
      hostname,
      version: pkg.version
    })
  }, {
    quoted: cmd_options.ms
  });
});
ovlcmd({
  nom_cmd: "tempmail",
  classe: "Outils",
  react: "📧",
  desc: trd("tempmail.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  const {
    ms
  } = cmd_options;
  try {
    const tempmail = new TempMail();
    const inbox = await tempmail.createInbox();
    const emailMessage = `Voici votre adresse email temporaire : ${inbox.address}\n\nVotre token est : ${inbox.token}\n\nPour récupérer vos messages, utilisez <tempinbox votre-token>.`;
    await ovl.sendMessage(ms_org, {
      text: emailMessage
    }, {
      quoted: ms
    });
  } catch (error) {
    console.error(error);
    return ovl.sendMessage(ms_org, {
      text: _t("tempmail.une_erreur_s_est")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "tempinbox",
  classe: "Outils",
  react: "📩",
  desc: trd("tempinbox.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  const {
    arg,
    ms
  } = cmd_options;
  if (!arg[0]) return ovl.sendMessage(ms_org, {
    text: _t("tempinbox.pour_recuperer_les_messages")
  });
  try {
    const tempmail = new TempMail();
    const emails = await tempmail.checkInbox(arg[0]);
    if (!emails || emails.length === 0) {
      return ovl.sendMessage(ms_org, {
        text: _t("tempinbox.aucun_message_trouve_pour")
      }, {
        quoted: ms
      });
    }
    for (let i = 0; i < emails.length; i++) {
      const email = emails[i];
      const sender = email.sender;
      const subject = email.subject;
      const date = new Date(email.date).toLocaleString();
      const messageBody = email.body;
      const mailMessage = `👥 Expéditeur : ${sender}\n📝 Sujet : ${subject}\n🕜 Date : ${date}\n📩 Message : ${messageBody}`;
      await ovl.sendMessage(ms_org, {
        text: mailMessage
      }, {
        quoted: ms
      });
    }
  } catch (error) {
    console.error(error);
    return ovl.sendMessage(ms_org, {
      text: _t("tempinbox.une_erreur_est_survenue")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "obfuscate",
  classe: "Outils",
  react: "📥",
  desc: trd("obfuscate.desc"),
  alias: ['obf']
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  const {
    arg,
    repondre,
    ms
  } = cmd_options;
  if (!arg || arg.length === 0) return repondre(_t("obfuscate.veuillez_fournir_le_code"));
  const codeToObfuscate = arg.join(" ");
  try {
    repondre(_t("obfuscate.obfucation_en_cours"));
    const obfuscatedCode = JavaScriptObfuscator.obfuscate(codeToObfuscate, {
      compact: true,
      controlFlowFlattening: true
    }).getObfuscatedCode();
    const tempFilePath = path.join(os.tmpdir(), `ovl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.js`);
    fs.writeFileSync(tempFilePath, obfuscatedCode);
    await ovl.sendMessage(ms_org, {
      document: {
        url: tempFilePath
      },
      mimetype: 'application/javascript',
      fileName: 'obfuscate.js'
    }, {
      quoted: ms
    });
    fs.unlinkSync(tempFilePath);
  } catch (error) {
    console.error(error);
    repondre(_t("obfuscate.une_erreur_est_survenue"));
  }
});
ovlcmd({
  nom_cmd: "qr",
  classe: "Outils",
  desc: trd("qr.desc")
}, async (ms_org, ovl, {
  ms,
  t: _t
}) => {
  try {
    const response = await axios.get(`https://ovl-web.koyeb.app/qr`);
    const qrImageBase64 = response.data.qr;
    const filePath = path.join(os.tmpdir(), `ovl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.png`);
    fs.writeFile(filePath, qrImageBase64, 'base64', async err => {
      if (err) {
        await ovl.sendMessage(ms_org, {
          text: _t("qr.une_erreur_est_survenue")
        }, {
          quoted: ms
        });
      } else {
        const sent = await ovl.sendMessage(ms_org, {
          image: {
            url: filePath
          }
        });
        await ovl.sendMessage(ms_org, {
          text: _t("qr.scannez_ce_qr_code")
        }, {
          quoted: sent
        });
      }
    });
  } catch (error) {
    await ovl.sendMessage(ms_org, {
      text: _t("qr.une_erreur_est_survenue")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "pair",
  classe: "Outils",
  desc: trd("pair.desc")
}, async (ms_org, ovl, {
  arg,
  ms,
  t: _t
}) => {
  if (!arg.length) {
    return await ovl.sendMessage(ms_org, {
      text: _t("pair.veuillez_entrer_un_numero")
    }, {
      quoted: ms
    });
  }
  const number = arg.join(" ");
  try {
    const response = await axios.get(`https://ovl-web.koyeb.app/code?number=${number}`);
    const code = response.data.code || "indisponible";
    const sent = await ovl.sendMessage(ms_org, {
      text: code
    });
    await ovl.sendMessage(ms_org, {
      text: _t("pair.entrez_ce_code_dans")
    }, {
      quoted: sent
    });
  } catch (error) {
    await ovl.sendMessage(ms_org, {
      text: _t("pair.une_erreur_est_survenue")
    }, {
      quoted: ms
    });
  }
});
ovlcmd({
  nom_cmd: "gitclone",
  classe: "Outils",
  react: "📥",
  desc: trd("gitclone.desc"),
  alias: ['gcl']
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  const {
    arg,
    repondre,
    ms
  } = cmd_options;
  if (!arg || arg.length < 1) return repondre(_t("gitclone.veuillez_fournir_l_url"));
  const dp = arg[0];
  const repoUrl = dp + '.git';
  const destination = arg[1] ? arg[1] : path.basename(repoUrl, '.git');
  const tempZipPath = `${destination}.zip`;
  const gitUrlPattern = /^(https?:\/\/|git@)([\w.@:\/-]+)(\.git)(\/?)$/;
  if (!gitUrlPattern.test(repoUrl)) return repondre(_t("gitclone.url_de_depot_git"));
  try {
    repondre(_t("gitclone.clonage_du_depot_en"));
    exec(`git clone ${repoUrl} ${destination}`, (error, stdout, stderr) => {
      if (error) return repondre(_t("gitclone.erreur_lors_du_clonage", {
        message: error.message
      }));
      try {
        const zip = new AdmZip();
        zip.addLocalFolder(destination);
        zip.writeZip(tempZipPath);
        const documentMessage = {
          document: fs.readFileSync(tempZipPath),
          mimetype: 'application/zip',
          fileName: `${destination}.zip`
        };
        ovl.sendMessage(ms_org, documentMessage, {
          quoted: ms
        });
        fs.rmSync(destination, {
          recursive: true,
          force: true
        });
        fs.unlinkSync(tempZipPath);
      } catch (zipError) {
        repondre(_t("gitclone.erreur_lors_de_la", {
          message: zipError.message
        }));
      }
    });
  } catch (error) {
    console.error(error);
    repondre(_t("gitclone.une_erreur_est_survenue"));
  }
});
ovlcmd({
  nom_cmd: "owner",
  classe: "Outils",
  react: "🔅",
  desc: trd("owner.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    cfg
  } = cmd_options;
  const vcard = 'BEGIN:VCARD\n' + 'VERSION:3.0\n' + 'FN:' + cfg.NOM_OWNER + '\n' + 'ORG:undefined;\n' + 'TEL;type=CELL;type=VOICE;waid=' + cfg.NUMERO_OWNER + ':+' + cfg.NUMERO_OWNER + '\n' + 'END:VCARD';
  ovl.sendMessage(ms_org, {
    contacts: {
      displayName: cfg.NOM_OWNER,
      contacts: [{
        vcard
      }]
    }
  }, {
    quoted: cmd_options.ms
  });
});
ovlcmd({
  nom_cmd: "developpeur",
  classe: "Outils",
  react: "🔅",
  desc: trd("developpeur.desc"),
  alias: ['dev']
}, async (ms_org, ovl, cmd_options) => {
  const devNum = '22651463203';
  const devNom = 'Ainz';
  const vcard = 'BEGIN:VCARD\n' + 'VERSION:3.0\n' + 'FN:' + devNom + '\n' + 'ORG:undefined;\n' + 'TEL;type=CELL;type=VOICE;waid=' + devNum + ':+' + devNum + '\n' + 'END:VCARD';
  ovl.sendMessage(ms_org, {
    contacts: {
      displayName: devNom,
      contacts: [{
        vcard
      }]
    }
  }, {
    quoted: cmd_options.ms
  });
});
ovlcmd({
  nom_cmd: "support",
  classe: "Outils",
  react: "📩",
  desc: trd("support.desc")
}, async (ms_org, ovl, cmd_options) => {
  const {
    t: _t
  } = cmd_options;
  const {
    verif_Groupe,
    repondre,
    auteur_Message,
    ms
  } = cmd_options;
  const inviteLinks = ['https://chat.whatsapp.com/HzhikAmOuYhFXGLmcyMo62', 'https://chat.whatsapp.com/BP1oOMh0QvR7H3vvO9bRYK'];
  const message = _t("support.ovl_md_support_voici", {
    v1: inviteLinks.map(link => `🔗 ${link}`).join('\n\n')
  });
  if (verif_Groupe) {
    await repondre(_t("support.les_liens_d_invitation"));
    await ovl.sendMessage(auteur_Message, {
      text: message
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
});
ovlcmd({
  nom_cmd: "repo",
  alias: ["sc", "script", "code_source", "repository"],
  classe: "Outils",
  react: "📦",
  desc: trd("repo.desc")
}, async (ms_org, ovl, {
  ms,
  repondre
}) => {
  const repoUrl = "https://github.com/Ainz-devs/OVL-MD-V3";
  let caption;
  try {
    const {
      data
    } = await axios.get("https://api.github.com/repos/Ainz-devs/OVL-MD-V3");
    caption = `
╭───⟪ 📦 OVL-MD-V3 ⟫───╮
│ ⇨ ⭐ Stars       : ${data.stargazers_count}
│ ⇨ 🍴 Forks       : ${data.forks_count}
│ ⇨ 🔄 Dernière MAJ : ${new Date(data.pushed_at).toLocaleDateString(ovl.inst.locale)}
│ ⇨ 🔗 Repo        : ${data.html_url}
╰───────────────────╯
> ©2025 ᴏᴠʟ-ᴍᴅ-ᴠ2 ʙʏ *ᴀɪɴᴢ*`;
  } catch (e) {
    console.error("Erreur récupération API :", e);
    caption = `
╭───⟪ 📦 OVL-MD-V3 ⟫───╮
│ 🔗 Repo : ${repoUrl}
╰───────────────────╯
> ©2025 ᴏᴠʟ-ᴍᴅ-ᴠ2 ʙʏ *ᴀɪɴᴢ*`;
  }
  try {
    await ovl.sendMessage(ms_org, {
      image: {
        url: "https://files.catbox.moe/lojrxz.jpg"
      },
      caption,
      contextInfo
    }, {
      quoted: ms
    });
  } catch (e) {
    console.error("Erreur envoi avec image :", e);
    await ovl.sendMessage(ms_org, {
      text: caption,
      contextInfo
    }, {
      quoted: ms
    });
  }
});
