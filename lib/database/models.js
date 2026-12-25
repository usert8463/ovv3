import { DataTypes as T } from "sequelize";
import { sequelize } from "./db.js";

const S = (extra = {}) => ({ type: T.STRING, ...extra });
const pk = (extra = {}) => ({ type: T.STRING, primaryKey: true, ...extra });
const def = (name, attrs, table) => sequelize.define(name, attrs, { tableName: table, timestamps: false });
const modeType = (name) => def(name, { id: pk(), mode: S({ defaultValue: "non" }), type: { type: T.ENUM("supp", "warn", "kick"), defaultValue: "supp" } }, name.toLowerCase());
const warnTable = (name, table) => def(name, { groupId: S({ allowNull: false }), userId: S({ allowNull: false }), count: { type: T.INTEGER, defaultValue: 1 } }, table);

// Tables strictement identiques à l'ancienne version (une base existante reste utilisable)
export const Antibot = modeType("Antibot");
export const Antilink = modeType("Antilink");
export const Antimention = modeType("Antimention");
export const Antispam = modeType("Antispam");
export const Antitag = modeType("Antitag");
export const Antigroupstatus = modeType("Antigroupstatus"); // statut de GROUPE (natif WhatsApp), distinct d'antimentiongc
export const Antigroupcall = modeType("Antigroupcall"); // appels de GROUPE uniquement, distinct d'anticall
export const AntibotWarnings = warnTable("AntibotWarnings", "antibot_warnings");
export const Antilink_warnings = warnTable("Antilink_warnings", "antilink_warnings");
export const Antimention_warnings = warnTable("Antimention_warnings", "antimention_warnings");
export const AntispamWarnings = warnTable("AntispamWarnings", "antispam_warnings");
export const Antitag_warnings = warnTable("Antitag_warnings", "antitag_warnings");
export const Antigroupstatus_warnings = warnTable("Antigroupstatus_warnings", "antigroupstatus_warnings");

export const Bans = def("Bans", { id: pk(), type: { type: T.ENUM("user", "group"), allowNull: false } }, "bans");
export const OnlyAdmins = def("OnlyAdmins", { id: pk() }, "onlyadmins");
export const Sudo = def("Sudo", { id: pk() }, "sudo");
export const Plugin = def("Plugin", { name: pk(), url: S({ allowNull: false }) }, "plugin");
export const Connect = def("Connect", { numero: pk(), session_id: S({ allowNull: false }) }, "connect");

export const ChatbotConf = def("ChatbotConf", {
  id: pk(),
  chatbot_pm: { type: T.ENUM("oui", "non"), defaultValue: "non" },
  chatbot_gc: { type: T.ENUM("oui", "non"), defaultValue: "non" },
  enabled_ids: { type: T.TEXT, allowNull: false, defaultValue: "[]" }
}, "chatbot_config");

export const ECONOMIE = def("ECONOMIE", {
  id: pk(),
  pseudo: S({ defaultValue: "Utilisateur" }),
  portefeuille: { type: T.BIGINT, defaultValue: 0 },
  banque: { type: T.BIGINT, defaultValue: 0 },
  capacite_banque: { type: T.BIGINT, defaultValue: 10000 },
  last_bonus: { type: T.BIGINT, defaultValue: 0 }
}, "economie");

export const GroupSettings = def("GroupSettings", {
  id: pk(),
  welcome: S({ defaultValue: "non" }), goodbye: S({ defaultValue: "non" }),
  antipromote: S({ defaultValue: "non" }), antidemote: S({ defaultValue: "non" })
}, "group_settings");

export const Events2 = def("Events2", {
  id: pk(),
  welcome_msg: { type: T.TEXT, allowNull: true }, goodbye_msg: { type: T.TEXT, allowNull: true },
  promoteAlert: { type: T.TEXT, defaultValue: "non" }, demoteAlert: { type: T.TEXT, defaultValue: "non" }
}, "events2");

export const Mention = def("Mention", {
  id: { type: T.INTEGER, primaryKey: true, defaultValue: 1 },
  mode: S({ defaultValue: "non" }),
  url: { type: T.TEXT, defaultValue: "url" }, text: { type: T.TEXT, defaultValue: "text" },
  type: S({ defaultValue: "texte" })
}, "mention");

export const OvlCmd = def("OvlCmd", { nom_cmd: pk(), type: S({ allowNull: false }) }, "public_private_cmds");
export const StickCmds = def("StickCmds", { no_cmd: pk(), stick_hash: { type: T.TEXT, allowNull: false } }, "stickcmds");

export const Ranks = def("Ranks", {
  id: pk(), name: S({ allowNull: false }),
  level: { type: T.INTEGER, defaultValue: 0 }, exp: { type: T.INTEGER, defaultValue: 0 }, messages: { type: T.INTEGER, defaultValue: 0 }
}, "ranks");
export const Levelup = def("Levelup", {
  id: { type: T.INTEGER, autoIncrement: true, primaryKey: true },
  levelup: { type: T.TEXT, allowNull: false, defaultValue: "non" }
}, "levelup");

export const Warn = def("Warn", { userId: pk(), count: { type: T.INTEGER, defaultValue: 0, allowNull: false } }, "warn");
export const WarnConfig = def("WarnConfig", { limit: { type: T.INTEGER, defaultValue: 3, allowNull: false } }, "warn_config");

export const WA_CONF = def("WA_CONF", {
  id: pk(),
  presence: S({ defaultValue: "rien" }), lecture_status: S({ defaultValue: "non" }), like_status: S({ defaultValue: "non" }),
  dl_status: S({ defaultValue: "non" }), antivv: S({ defaultValue: "non" }), antidelete: S({ defaultValue: "non" }), mention: S({ defaultValue: "1" })
}, "wa_conf");
export const WA_CONF2 = def("WA_CONF2", {
  id: pk(), autoreact_msg: S({ defaultValue: "non" }), anticall: S({ defaultValue: "non" }), autoread_msg: S({ defaultValue: "non" })
}, "wa_conf2");

/** NOUVEAU : stockage clé/valeur JSON (config des instances, réglages des instances secondaires). */
export const Kv = def("Kv", { key: pk(), value: { type: T.TEXT, allowNull: false, defaultValue: "{}" } }, "ovl_kv");

/** Liste des gens à ne pas liker en statut (exclusion), même patron que Sudo/Bans/OnlyAdmins. */
export const NoLikeStatus = def("NoLikeStatus", { id: pk() }, "no_like_status");

export const ALL_MODELS = [
  Antibot, Antilink, Antimention, Antispam, Antitag, Antigroupstatus, Antigroupcall,
  AntibotWarnings, Antilink_warnings, Antimention_warnings, AntispamWarnings, Antitag_warnings, Antigroupstatus_warnings,
  Bans, OnlyAdmins, Sudo, NoLikeStatus, Plugin, Connect, ChatbotConf, ECONOMIE, GroupSettings, Events2, Mention, OvlCmd,
  StickCmds, Ranks, Levelup, Warn, WarnConfig, WA_CONF, WA_CONF2, Kv
];
