import fs from "node:fs";
import path from "node:path";
import axios from "axios";
import { exec } from "node:child_process";
import { promisify } from "node:util";
import { createRequire } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";
import { setSource, removeBySource, cmd } from "./ovlcmd.js";
import { Plugin } from "../database/models.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const CMD_DIR = path.join(ROOT, "lib", "cmd");
const PLUGIN_DIR = path.join(ROOT, "plugins");
const rootRequire = createRequire(path.join(ROOT, "package.json"));
const run = promisify(exec);
const NAME_RE = /^[\w-]{1,40}$/;
const NPM_RE = /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;

export function extractNpmModules(code) {
  const mods = new Set();
  for (const m of code.matchAll(/require\s*\(\s*['"]([^./'"][^'"]*)['"]\s*\)/g)) mods.add(m[1]);
  for (const m of code.matchAll(/from\s+['"]([^./'"][^'"]*)['"]/g)) mods.add(m[1]);
  let pkg = {};
  try { pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")); } catch {}
  const have = { ...pkg.dependencies, ...pkg.devDependencies };
  return [...mods].filter((m) => !m.startsWith("node:") && !have[m.startsWith("@") ? m.split("/").slice(0, 2).join("/") : m.split("/")[0]] && !isBuiltin(m));
}
const isBuiltin = (m) => { try { return rootRequire.resolve(m) === m; } catch { return false; } };

/** Installe les modules npm manquants (noms validés : plus d'injection de commande possible). */
export async function installModules(modules) {
  const safe = modules.filter((m) => NPM_RE.test(m.startsWith("@") ? m.split("/").slice(0, 2).join("/") : m.split("/")[0])).map((m) => (m.startsWith("@") ? m.split("/").slice(0, 2).join("/") : m.split("/")[0]));
  if (!safe.length) return;
  await run(`npm install --no-audit --no-fund ${[...new Set(safe)].join(" ")}`, { cwd: ROOT, timeout: 240000 });
}

async function downloadPlugin(name, url) {
  if (!NAME_RE.test(name)) throw new Error("Nom de plugin invalide");
  if (!/^https:\/\//i.test(url)) throw new Error("URL de plugin invalide (https requis)");
  await fs.promises.mkdir(PLUGIN_DIR, { recursive: true });
  const { data } = await axios.get(url, { responseType: "text", timeout: 30000, maxContentLength: 2 * 1024 * 1024, transformResponse: (d) => d });
  await fs.promises.writeFile(path.join(PLUGIN_DIR, `${name}.js`), data);
  const missing = extractNpmModules(data);
  if (missing.length) await installModules(missing);
  return data;
}

/** Télécharge les plugins enregistrés en base qui manquent sur le disque. Renvoie le nombre téléchargé. */
export async function installpg() {
  await fs.promises.mkdir(PLUGIN_DIR, { recursive: true });
  let n = 0;
  for (const { name, url } of await Plugin.findAll({ raw: true })) {
    if (fs.existsSync(path.join(PLUGIN_DIR, `${name}.js`))) continue;
    try { await downloadPlugin(name, url); n++; } catch (e) { console.error(`Plugin ${name} :`, e.message); }
  }
  return n;
}
export { downloadPlugin };

/* ───────── compatibilité : anciens plugins CommonJS (require("../lib/ovlcmd"), require("../DataBase/...")) ───────── */
let legacyMods;
async function getLegacy() {
  if (legacyMods) return legacyMods;
  const lib = await import("./index.js");
  const db = await import("../database/index.js");
  const { default: config } = await import("../../config.js");
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const ev = await import("../events/index.js");
  legacyMods = { lib: { ...lib, ...ev }, db, config, pkg };
  return legacyMods;
}
function makeRequire(L) {
  return (id) => {
    if (id.startsWith(".")) {
      const n = id.replace(/\.js$/, "");
      if (/DataBase\//i.test(n)) return L.db;
      if (/\/set$/.test(n)) return L.config;
      if (/\/package$/.test(n)) return L.pkg;
      if (/(\/lib\/|Ovl_events)/.test(n)) return L.lib;
      throw new Error(`Module relatif non supporté dans un plugin : ${id}`);
    }
    return rootRequire(id);
  };
}

async function loadPluginFile(file) {
  const name = path.basename(file, ".js");
  const code = await fs.promises.readFile(file, "utf8");
  setSource(`plugin:${name}`);
  try {
    if (/^\s*(import\s.+from|export\s)/m.test(code)) {
      const mjs = path.join(PLUGIN_DIR, `${name}.mjs`);
      await fs.promises.writeFile(mjs, code);
      await import(`${pathToFileURL(mjs).href}?v=${Date.now()}`);
    } else {
      const L = await getLegacy();
      const module = { exports: {} };
      new Function("require", "module", "exports", "__dirname", "__filename", "process", "console", "Buffer", "setTimeout", "setInterval", code)(
        makeRequire(L), module, module.exports, PLUGIN_DIR, file, process, console, Buffer, setTimeout, setInterval
      );
    }
  } finally {
    setSource(null);
  }
}

/** (Re)charge une commande de plugin sans redémarrer le bot. */
export async function loadPlugin(name) {
  removeBySource(`plugin:${name}`);
  await loadPluginFile(path.join(PLUGIN_DIR, `${name}.js`));
}
export function unloadPlugin(name) {
  removeBySource(`plugin:${name}`);
  fs.rmSync(path.join(PLUGIN_DIR, `${name}.js`), { force: true });
  fs.rmSync(path.join(PLUGIN_DIR, `${name}.mjs`), { force: true });
}

let loading = false;
/** Charge toutes les commandes intégrées (lib/cmd) puis les plugins. Une erreur dans un fichier n'arrête pas les autres. */
export async function reloadCommands() {
  if (loading) return;
  loading = true;
  const report = { ok: [], ko: [] };
  try {
    for (const file of fs.readdirSync(CMD_DIR).filter((f) => f.endsWith(".js")).sort()) {
      setSource(`core:${file}`);
      try {
        await import(`${pathToFileURL(path.join(CMD_DIR, file)).href}?v=${Date.now()}`);
        report.ok.push(file);
      } catch (e) {
        report.ko.push(`${file}: ${e.message}`);
        console.error(`  ✗ ${file} — ${e.message}`);
      } finally { setSource(null); }
    }
    await loadAllPlugins(report);
  } finally { loading = false; }
  console.log(`📦 ${cmd.length} commandes chargées (${report.ok.length} fichiers OK, ${report.ko.length} en erreur)`);
  return report;
}

/** (Re)charge uniquement les plugins (sans retoucher aux commandes intégrées). */
export async function loadAllPlugins(report = { ok: [], ko: [] }) {
  if (!fs.existsSync(PLUGIN_DIR)) return report;
  for (const file of fs.readdirSync(PLUGIN_DIR).filter((f) => f.endsWith(".js"))) {
    removeBySource(`plugin:${path.basename(file, ".js")}`);
    try { await loadPluginFile(path.join(PLUGIN_DIR, file)); report.ok.push(`plugin:${file}`); }
    catch (e) { report.ko.push(`plugin:${file}: ${e.message}`); console.error(`  ✗ plugin ${file} — ${e.message}`); }
  }
  return report;
}
