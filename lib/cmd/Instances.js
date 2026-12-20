import { ovlcmd } from "../lib/ovlcmd.js";
import { trd, availableLangs, makeT } from "../lib/langue.js";
import config from "../../config.js";
import { updateEnvFile, ENV_FILE } from "../lib/manage_env.js";

ovlcmd({ nom_cmd: "lang", classe: "Système", react: "🌐", ownerOnly: true, desc: trd("lang.desc"), alias: ["langue", "language"] },
  async (ms_org, ovl, { repondre, arg, t, inst }) => {
    const l = arg[0]?.toLowerCase();
    const dispo = availableLangs().join(", ");
    if (!l) return repondre(t("lang.usage", { courante: inst.lang, dispo }));
    if (!availableLangs().includes(l)) return repondre(t("lang.inconnue", { dispo }));
    if (inst.isPrimary) {
      updateEnvFile(ENV_FILE, "BOT_LANGUE", l);
      config.BOT_LANGUE = l;
      process.env.BOT_LANGUE = l;
    } else {
      await inst.setCfg({ BOT_LANGUE: l });
    }
    return repondre(makeT(l)("lang.ok", { lang: l }));
  });

const ICONS = { open: "🟢", starting: "🟡", reconnecting: "🟠", idle: "⚪", logged_out: "🔴", replaced: "🔴", stopped: "⚫" };
const dur = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 3600)}h${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}`; };

ovlcmd({ nom_cmd: "instances", classe: "Système", react: "🤖", hostOnly: true, desc: trd("instances.desc"), alias: ["sessions_actives", "botlist"] },
  async (ms_org, ovl, { repondre, t, inst }) => {
    const { list, status } = { list: inst.manager.list(), status: inst.manager.status() };
    const lignes = list.map((i) => t("instances.ligne", { icone: ICONS[i.state] || "⚪", nom: i.isPrimary ? `${t("connexion.principale")} (${i.numero || "?"})` : i.key, etat: i.state, duree: dur(i.info().uptime) }));
    await repondre(t("instances.entete", { n: list.filter((i) => !i.isPrimary).length, max: config.MAX_SESSIONS, mem: status.rssMB }) + "\n" + lignes.join("\n"));
  });
