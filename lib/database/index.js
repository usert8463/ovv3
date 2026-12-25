import { sequelize, isSqlite } from "./db.js";
import { registerHooks } from "./hooks.js";
import { ALL_MODELS, Antibot, AntibotWarnings, Antilink, Antilink_warnings, Antimention, Antimention_warnings, Antispam, AntispamWarnings, Antitag, Antitag_warnings, Antigroupstatus, Antigroupstatus_warnings, Antigroupcall, Bans, OnlyAdmins, NoLikeStatus, ChatbotConf, GroupSettings, Events2, Plugin, Ranks, Levelup, Sudo, WA_CONF, WA_CONF2, Kv, Connect, OvlCmd, StickCmds } from "./models.js";
export { sequelize, ALL_MODELS, Antibot, AntibotWarnings, Antilink, Antilink_warnings, Antimention, Antimention_warnings, Antispam, AntispamWarnings, Antitag, Antitag_warnings, Antigroupstatus, Antigroupstatus_warnings, Antigroupcall, Bans, OnlyAdmins, NoLikeStatus, ChatbotConf, GroupSettings, Events2, Plugin, Ranks, Levelup, Sudo, WA_CONF, WA_CONF2, Kv, Connect, OvlCmd, StickCmds };
export { Antitag_warnings as AntitagWarnings };
export { saveSecondSession, getSecondSession, getSecondAllSessions, deleteSecondSession } from "./connect.js";
export { TopBanque, ECONOMIE, ajouterUtilisateur, supprimerUtilisateur, getInfosUtilisateur, modifierSolde, mettreAJourCapaciteBanque, changerPseudo, resetEconomie } from "./economie.js";
export { levels, calculateLevel } from "./levels.js";
export { setMention, delMention, getMention } from "./mention.js";
export { set_cmd, del_cmd, list_cmd, get_cmd } from "./public_private_cmd.js";
export { get_session, restaureAuth, authDir, AUTH_ROOT } from "./session.js";
export { set_stick_cmd, del_stick_cmd, get_stick_cmd } from "./stick_cmd.js";
export { delWarn, setWarn, getLimit, setLimit } from "./warn.js";
export { addWarning } from "./warnings.js";
export { Repo, ScopedList } from "./repo.js";
export { scopedModel } from "./scoped.js";
export { registerHooks } from "./hooks.js";

let ready;
/** Crée les tables (une seule fois, en attendant réellement la fin — l'ancien code ne l'attendait pas). */
export function initDatabase() {
  ready ??= (async () => {
    if (isSqlite) {
      await sequelize.query("PRAGMA journal_mode=WAL");
      await sequelize.query("PRAGMA synchronous=NORMAL");
    }
    registerHooks();
    await sequelize.authenticate();
    for (const m of ALL_MODELS) await m.sync();
    // migration : colonne `type` de la table mention (anciennes bases)
    const qi = sequelize.getQueryInterface();
    const d = await qi.describeTable("mention");
    if (!d.type) await qi.addColumn("mention", "type", { type: "VARCHAR(255)", defaultValue: "texte" });
    await sequelize.models.WA_CONF.update({ mention: "1" }, { where: { mention: "non" } });
  })();
  return ready;
}
export { repos } from './repos.js';
