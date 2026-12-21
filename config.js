import dotenv from "dotenv";
// override:true = le .env (écrit par la commande setvar) prime, comme dans l'ancienne version
dotenv.config({ override: true, quiet: true, path: process.env.OVL_ENV_FILE || ".env" });

import { parsePrefixes } from "./lib/utils/prefix.js";

const env = process.env;
const list = (v) => (v || "").split(/[,\s]+/).map((s) => s.replace(/\D/g, "")).filter(Boolean);

/** Configuration globale : valeurs par défaut de la PREMIÈRE instance et modèle des instances secondaires. */
const config = {
  // Chaîne brute : "." (un seul préfixe), ".,/,+" (plusieurs à la fois), ou "" / "none" (aucun requis).
  // cfg.PREFIXES (dérivé automatiquement, voir lib/utils/prefix.js) est la liste interprétée.
  PREFIXE: env.PREFIXE === undefined ? "." : env.PREFIXE,
  NOM_OWNER: env.NOM_OWNER || "Ainz",
  NUMERO_OWNER: (env.NUMERO_OWNER || "22651463203").replace(/\D/g, ""),
  MODE: env.MODE || "public",
  SESSION_ID: env.SESSION_ID || "ovl",
  STICKER_PACK_NAME: env.STICKER_PACK_NAME || "ᴀɪɴᴢ🔅✨",
  STICKER_AUTHOR_NAME: env.STICKER_AUTHOR_NAME || "ᴏᴠʟ-ᴍᴅ-ᴠ𝟹",
  DATABASE: env.DATABASE,
  NOM_BOT: env.NOM_BOT || "🤖 OVL-MD BOT V3",
  BOT_LANGUE: (env.BOT_LANGUE || "fr").toLowerCase(),

  // --- nouveautés ---
  MAX_SESSIONS: parseInt(env.MAX_SESSIONS, 10) || 30,
  // Numéros ayant accès aux commandes développeur ($ shell et > eval), sur CHAQUE bot utilisant ce code
  // (y compris ceux de tes proches). Ce n'est pas une variable d'environnement : ne la mets pas dans .env.
  DEV_NUMBERS: ["22651463203", "22605463559"],
  // Tableau de bord recevant l'état du bot. Mets TELEMETRY_URL=off dans .env pour le désactiver.
  TELEMETRY_URL: /^(off|none|false)$/i.test(env.TELEMETRY_URL || "") ? "" : env.TELEMETRY_URL || "https://dsh-u1dn.onrender.com/ping",
  PORT: parseInt(env.PORT, 10) || 3000,
  // attente avant la connexion (évite le conflit 440 pendant un déploiement « rolling » Koyeb/Render/Heroku)
  START_DELAY_MS: env.START_DELAY_MS !== undefined ? parseInt(env.START_DELAY_MS, 10) : (env.KOYEB_PUBLIC_DOMAIN || env.RENDER_EXTERNAL_URL || env.DYNO ? 45000 : 3000),
  UPDATE_REPO: env.UPDATE_REPO || "https://github.com/Ainz-devs/ovl.git",
  MAX_CONCURRENT_CMDS: parseInt(env.MAX_CONCURRENT_CMDS, 10) || 16,
  // Logs optionnels (silencieux par défaut) :
  LOG_PING: /^(1|true|oui|on)$/i.test(env.LOG_PING || ""),       // affiche une ligne à chaque ping (30s)
  LOG_MESSAGES: /^(1|true|oui|on)$/i.test(env.LOG_MESSAGES || "") // affiche un résumé de chaque message reçu
};

// Liste interprétée des préfixes (toujours dérivée de config.PREFIXE, y compris après un setvar).
config.PREFIXES = parsePrefixes(config.PREFIXE);

export default config;
