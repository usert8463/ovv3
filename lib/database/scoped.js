import { Op } from "sequelize";
import { Antibot, Antilink, Antimention, Antispam, Antitag, Antigroupstatus, Antigroupcall, AntibotWarnings, Antilink_warnings, Antimention_warnings, AntispamWarnings, Antitag_warnings, Antigroupstatus_warnings,
  Bans, OnlyAdmins, Sudo, NoLikeStatus, ChatbotConf, GroupSettings, Events2, OvlCmd, StickCmds, WA_CONF, WA_CONF2, Warn } from "./models.js";

/** Modèles propres à chaque instance et leur colonne d'identifiant. Les autres (économie, rangs, plugins...) sont partagés. */
const FIELD = new Map([
  ...[Antibot, Antilink, Antimention, Antispam, Antitag, Antigroupstatus, Antigroupcall, Bans, OnlyAdmins, Sudo, NoLikeStatus, ChatbotConf, GroupSettings, Events2, WA_CONF, WA_CONF2].map((m) => [m, "id"]),
  ...[AntibotWarnings, Antilink_warnings, Antimention_warnings, AntispamWarnings, Antitag_warnings, Antigroupstatus_warnings].map((m) => [m, "groupId"]),
  [OvlCmd, "nom_cmd"], [StickCmds, "no_cmd"], [Warn, "userId"]
]);

/**
 * Vue d'un modèle Sequelize limitée à UNE instance, avec la même API que le modèle (findOne, findOrCreate,
 * findAll, create, destroy, update, upsert, findByPk, count). Les commandes écrites pour l'ancien bot
 * fonctionnent sans changement : l'instance principale garde les identifiants d'origine,
 * les instances secondaires voient leurs lignes préfixées par `numero|` (invisible pour elles).
 */
export function scopedModel(Model, inst) {
  const field = FIELD.get(Model);
  if (!field) return Model;
  const prefix = inst.isPrimary ? "" : `${inst.key}|`;
  const cond = inst.isPrimary ? { [Op.notLike]: "%|%" } : { [Op.like]: `${prefix}%` };
  const pre = (v) => (typeof v === "string" ? prefix + v : v);
  const strip = (row) => {
    if (row && prefix && typeof row[field] === "string" && row[field].startsWith(prefix)) {
      const clean = row[field].slice(prefix.length);
      Object.defineProperty(row, field, { get: () => clean, configurable: true }); // lecture « propre », l'écriture (save) reste intacte
    }
    return row;
  };
  const stripAll = (r) => (Array.isArray(r) ? r.map(strip) : strip(r));
  const where = (w = {}) => {
    const o = { ...w };
    if (o[field] === undefined) o[field] = cond;
    else if (Array.isArray(o[field])) o[field] = o[field].map(pre);
    else o[field] = pre(o[field]);
    return o;
  };
  const vals = (v = {}) => (v[field] !== undefined ? { ...v, [field]: pre(v[field]) } : v);

  return new Proxy(Model, {
    get(t, p) {
      switch (p) {
        case "findOne": return async (o = {}) => strip(await t.findOne({ ...o, where: where(o.where) }));
        case "findAll": return async (o = {}) => stripAll(await t.findAll({ ...o, where: where(o.where) }));
        case "count": return (o = {}) => t.count({ ...o, where: where(o.where) });
        case "destroy": return (o = {}) => t.destroy({ ...o, where: where(o.where) });
        case "update": return (v, o = {}) => t.update(v, { ...o, where: where(o.where) });
        case "findByPk": return async (id, o) => strip(await t.findByPk(pre(id), o));
        case "create": return async (v, o) => strip(await t.create(vals(v), o));
        case "upsert": return (v, o) => t.upsert(vals(v), o);
        case "findOrCreate": return async (o = {}) => {
          const [row, created] = await t.findOrCreate({ ...o, where: where(o.where), defaults: vals({ ...(o.defaults || {}), ...(o.where || {}) }) });
          return [strip(row), created];
        };
        default: { const v = t[p]; return typeof v === "function" ? v.bind(t) : v; }
      }
    }
  });
}
