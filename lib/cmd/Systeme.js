import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { exec } from "node:child_process";
import { simpleGit } from "simple-git";
import { ovlcmd } from "../lib/ovlcmd.js";
import { trd, availableLangs } from "../lib/langue.js";
import config from "../../config.js";
import { updateEnvFile, ENV_FILE, CONFIG_ENV_FILE } from "../lib/manage_env.js";

const run = promisify(exec);
const KEY_RE = /^[A-Z][A-Z0-9_]{0,40}$/;
const PROTECTED = /^(NODE_.*|PATH|LD_.*|DYLD_.*|HOME|SHELL|NPM_.*)$/; // jamais modifiables depuis WhatsApp
const SECRET = /(SESSION_ID|DATABASE|TOKEN|SECRET|PASS|KEY)/i;
const INSTANCE_KEYS = ["PREFIXE", "MODE", "NOM_BOT", "NOM_OWNER", "STICKER_PACK_NAME", "STICKER_AUTHOR_NAME", "BOT_LANGUE"];

const readEnvJson = () => (fs.existsSync(CONFIG_ENV_FILE) ? JSON.parse(fs.readFileSync(CONFIG_ENV_FILE, "utf8")) : {});

/** Contrôle des valeurs qui casseraient le bot si elles étaient mal saisies. */
function validValue(key, value) {
  if (key === "MODE") return ["public", "private"].includes(value);
  if (key === "BOT_LANGUE") return availableLangs().includes(value);
  if (key === "PREFIXE") return value.length <= 20; // ex. ".,/,+" pour un mode multi-préfixe
  return true;
}

ovlcmd({ nom_cmd: "setvar", classe: "Système", react: "⚙️", ownerOnly: true, desc: trd("setvar.desc") },
  async (ms_org, ovl, { repondre, arg, t, inst }) => {
    try {
      let [key, ...valArr] = arg;
      key = key?.toUpperCase();
      if (!key || valArr.length === 0 || valArr[0] !== "=") return repondre(t("setvar.usage"));
      const value = valArr.slice(1).join(" ");
      if (!KEY_RE.test(key) || PROTECTED.test(key)) return repondre(t("setvar.protegee", { key }));
      if (!validValue(key, value)) return repondre(t("setvar.valeur_invalide", { key }));
      if (!inst.isPrimary) {
        if (!INSTANCE_KEYS.includes(key)) return repondre(t("setvar.non_modifiable"));
        await inst.setCfg({ [key]: value });
      } else {
        updateEnvFile(ENV_FILE, key, value);
        const env = readEnvJson();
        env[key] = value;
        fs.writeFileSync(CONFIG_ENV_FILE, JSON.stringify(env, null, 2), "utf8");
        config[key] = value;
        process.env[key] = value;
      }
      repondre(t("setvar.ok", { key, value: SECRET.test(key) ? "••••••••" : value }));
    } catch (e) {
      console.error(e);
      repondre(t("setvar.erreur"));
    }
  });

ovlcmd({ nom_cmd: "delvar", classe: "Système", react: "🗑️", ownerOnly: true, desc: trd("delvar.desc") },
  async (ms_org, ovl, { repondre, arg, t, inst }) => {
    try {
      const key = arg[0]?.toUpperCase();
      if (!key) return repondre(t("delvar.usage"));
      if (!KEY_RE.test(key) || PROTECTED.test(key)) return repondre(t("setvar.protegee", { key }));
      if (!inst.isPrimary) {
        if (!INSTANCE_KEYS.includes(key)) return repondre(t("setvar.non_modifiable"));
        await inst.unsetCfg(key);
      } else {
        updateEnvFile(ENV_FILE, key, null);
        const env = readEnvJson();
        delete env[key];
        fs.writeFileSync(CONFIG_ENV_FILE, JSON.stringify(env, null, 2), "utf8");
        delete config[key];
        delete process.env[key];
      }
      repondre(t("delvar.ok", { key }));
    } catch (e) {
      console.error(e);
      repondre(t("delvar.erreur"));
    }
  });

ovlcmd({ nom_cmd: "getvar", classe: "Système", react: "📄", ownerOnly: true, desc: trd("getvar.desc") },
  async (ms_org, ovl, { repondre, arg, t, inst }) => {
    try {
      const target = arg[0]?.toUpperCase();
      if (!target) return repondre(t("getvar.usage"));
      const source = inst.isPrimary ? config : inst.cfg;
      const show = (k, v) => (SECRET.test(k) ? "••••••••" : Array.isArray(v) ? v.join(",") : v);
      if (target === "ALL") {
        const defined = Object.entries(source).filter(([, v]) => v !== undefined);
        if (!defined.length) return repondre(t("getvar.aucune"));
        return repondre(t("getvar.liste", { liste: defined.map(([k, v]) => `• ${k} = ${show(k, v)}`).join("\n") }));
      }
      if (source[target] === undefined) return repondre(t("getvar.inexistante", { key: target }));
      return repondre(`${target} = ${show(target, source[target])}`);
    } catch (e) {
      repondre(t("getvar.erreur"));
    }
  });

const git = () => simpleGit(process.cwd());
const hasGit = () => fs.existsSync(path.join(process.cwd(), ".git"));

async function ensureRemote(g) {
  const remotes = await g.getRemotes();
  if (!remotes.some((r) => r.name === "origin")) await g.addRemote("origin", config.UPDATE_REPO);
  await g.fetch();
  const branches = await g.branch(["-r"]);
  return branches.all.includes("origin/main");
}

ovlcmd({ nom_cmd: "checkupdate", classe: "Système", react: "🔍", hostOnly: true, desc: trd("checkupdate.desc") },
  async (ms_org, ovl, { repondre, t, inst }) => {
    try {
      if (!hasGit()) return repondre(t("checkupdate.pas_git"));
      const g = git();
      if (!(await ensureRemote(g))) return repondre(t("checkupdate.branche"));
      const logs = await g.log({ from: "HEAD", to: "origin/main" });
      if (!logs.total) return repondre(t("checkupdate.a_jour"));
      const loc = inst.locale;
      const changelog = logs.all.map((l) => `🔹 ${l.message} — _${new Date(l.date).toLocaleString(loc, { timeZone: "UTC", dateStyle: "long", timeStyle: "short" })} GMT_`).join("\n");
      return repondre(t("checkupdate.dispo", { changelog, prefixe: inst.cfg.PREFIXE }));
    } catch (e) {
      console.error(e);
      return repondre(t("checkupdate.erreur"));
    }
  });

ovlcmd({ nom_cmd: "update", classe: "Système", react: "♻️", hostOnly: true, desc: trd("update.desc"), alias: ["maj"] },
  async (ms_org, ovl, { repondre, t }) => {
    try {
      if (!hasGit()) return repondre(t("checkupdate.pas_git"));
      const g = git();
      if (!(await ensureRemote(g))) return repondre(t("checkupdate.branche"));
      const status = await g.status();
      if (!status.behind) return repondre(t("checkupdate.a_jour"));
      await repondre(t("update.telechargement"));
      await g.reset(["--hard"]);
      await g.pull("origin", "main");
      await run("npm install --omit=dev --no-audit --no-fund", { timeout: 240000 }).catch(() => {});
      await repondre(t("update.ok"));
      setTimeout(() => ovl.inst.manager.shutdown().finally(() => process.exit(0)), 1000);
    } catch (err) {
      console.error("❌ Erreur de mise à jour :", err);
      await repondre(t("update.erreur"));
    }
  });
