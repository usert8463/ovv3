import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

const ENV_FILE = process.env.OVL_ENV_FILE || path.join(process.cwd(), ".env");
const CONFIG_ENV_FILE = process.env.OVL_CONFIG_ENV_FILE || path.join(process.cwd(), "config_env.json");
const keysToSync = ["PREFIXE", "NOM_OWNER", "NUMERO_OWNER", "MODE", "SESSION_ID", "STICKER_PACK_NAME", "STICKER_AUTHOR_NAME", "DATABASE", "NOM_BOT", "BOT_LANGUE"];

/** Écrit/supprime `KEY=valeur` dans un fichier .env (valeur sur une seule ligne : pas d'injection de variables). */
export function updateEnvFile(filePath, key, value) {
  if (!/^[A-Z0-9_]+$/.test(key)) throw new Error("Nom de variable invalide");
  if (value !== null && /[\r\n]/.test(String(value))) throw new Error("Valeur invalide");
  let content = fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
  const regex = new RegExp(`^${key}=.*$`, "m");
  if (value === null) {
    if (regex.test(content)) content = content.replace(regex, "").replace(/\n{2,}/g, "\n").trim() + "\n";
  } else if (regex.test(content)) {
    content = content.replace(regex, () => `${key}=${value || ""}`);
  } else {
    if (content.length > 0 && !content.endsWith("\n")) content += "\n";
    content += `${key}=${value || ""}\n`;
  }
  fs.writeFileSync(filePath, content, "utf8");
}

/** Synchronise les variables de l'hébergeur avec .env / config_env.json (une seule fois au démarrage). */
export function manage_env() {
  const serv = {};
  for (const k of keysToSync) serv[k] = process.env[k] || "";
  dotenv.config({ override: true, quiet: true, path: ENV_FILE });
  if (!fs.existsSync(CONFIG_ENV_FILE)) fs.writeFileSync(CONFIG_ENV_FILE, JSON.stringify(serv, null, 2), "utf8");
  // on n'écrit JAMAIS de valeur vide : une ligne `PREFIXE=` écraserait la valeur par défaut au prochain démarrage
  if (!fs.existsSync(ENV_FILE)) fs.writeFileSync(ENV_FILE, keysToSync.filter((k) => serv[k]).map((k) => `${k}=${serv[k]}`).join("\n") + "\n", "utf8");
  let conf = {};
  try { conf = JSON.parse(fs.readFileSync(CONFIG_ENV_FILE, "utf8")); } catch {}
  let changed = false;
  for (const k of keysToSync) {
    if (conf[k] !== serv[k]) { changed = true; conf[k] = serv[k]; if (serv[k]) updateEnvFile(ENV_FILE, k, serv[k]); }
  }
  if (changed) fs.writeFileSync(CONFIG_ENV_FILE, JSON.stringify(conf, null, 2), "utf8");
}
export { ENV_FILE, CONFIG_ENV_FILE };
