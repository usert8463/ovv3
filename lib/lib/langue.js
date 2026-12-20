import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import config from "../../config.js";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "langue");
const dicts = {};
export const FALLBACK = "fr"; // langue 1 ; l'anglais est la langue 2
export const DEFAULT_LANG = dicts[config.BOT_LANGUE] ? config.BOT_LANGUE : FALLBACK;

export function loadAllLangs() {
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith(".json")) continue;
    dicts[file.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
  }
  return Object.keys(dicts);
}
loadAllLangs();

export const availableLangs = () => Object.keys(dicts);
export const hasLang = (l) => !!dicts[l];

const lookup = (dict, key) => {
  let o = dict;
  for (const p of key.split(".")) {
    if (o == null) return undefined;
    o = o[p];
  }
  return o;
};

/**
 * trd("cmd.cle", {var: 1}, "en") — cherche dans la langue demandée, puis en français,
 * puis renvoie la clé elle-même (jamais d'exception, jamais de texte vide).
 */
export function trd(key, vars = {}, lang = config.BOT_LANGUE) {
  let text = lookup(dicts[lang] || {}, key);
  if (text === undefined) text = lookup(dicts[FALLBACK] || {}, key);
  if (text === undefined) return key;
  if (typeof text !== "string") return text; // objets/tableaux (ex: listes d'options)
  if (vars) for (const k in vars) text = text.split(`{${k}}`).join(String(vars[k] ?? ""));
  return text;
}

/** Fonction t() liée à une langue : t("cle", vars) */
export const makeT = (lang) => (key, vars) => trd(key, vars, lang);
