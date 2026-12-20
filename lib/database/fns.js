import { OvlCmd, StickCmds, Warn, WarnConfig, Mention, Plugin } from "./models.js";
import { scopedModel } from "./scoped.js";

/** Fonctions utilitaires historiques (set_cmd, setMention, setWarn...) rattachées à UNE instance. */
export function makeFns(inst) {
  const cmds = scopedModel(OvlCmd, inst);
  const sticks = scopedModel(StickCmds, inst);
  const warn = scopedModel(Warn, inst);
  const mentionGet = async () => (inst.isPrimary ? Mention.findByPk(1, { raw: true }) : inst.kvGet("mention", null));
  return {
    set_cmd: async (nom_cmd, type = "public") => { if (!nom_cmd || !type) throw new Error("Données manquantes"); await cmds.upsert({ nom_cmd, type }); },
    del_cmd: (nom_cmd, type) => cmds.destroy({ where: { nom_cmd, type } }),
    list_cmd: async (type) => (await cmds.findAll({ where: { type }, raw: false })).map((r) => ({ nom_cmd: r.nom_cmd, type: r.type })),
    get_cmd: async (nom_cmd) => { const r = await cmds.findByPk(nom_cmd); return r ? { nom_cmd: r.nom_cmd, type: r.type } : null; },

    set_stick_cmd: async (no_cmd, stick_hash) => { if (!no_cmd || !stick_hash) throw new Error("Commande ou URL manquante"); await sticks.upsert({ no_cmd, stick_hash }); return true; },
    del_stick_cmd: async (no_cmd) => { if (!no_cmd) throw new Error("Commande manquante"); return (await sticks.destroy({ where: { no_cmd } })) > 0; },
    get_stick_cmd: async () => (await sticks.findAll()).map((r) => ({ no_cmd: r.no_cmd, stick_hash: r.stick_hash })),

    setMention: async ({ url = "url", text = "text", mode = "non", type = "texte" }) => {
      if (inst.isPrimary) await Mention.upsert({ id: 1, url, text, mode, type });
      else await inst.kvSet("mention", { url, text, mode, type });
    },
    getMention: mentionGet,
    delMention: async () => {
      if (inst.isPrimary) await Mention.update({ mode: "non" }, { where: { id: 1 } });
      else { const m = await inst.kvGet("mention", null); if (m) await inst.kvSet("mention", { ...m, mode: "non" }); }
    },

    delWarn: (userId) => warn.destroy({ where: { userId } }),
    setWarn: async (userId) => {
      const [w, created] = await warn.findOrCreate({ where: { userId }, defaults: { count: 1 } });
      if (!created) await w.increment("count");
      return w.reload();
    },
    getLimit: async () => (inst.isPrimary ? ((await WarnConfig.findOne({ raw: true }))?.limit ?? 3) : (await inst.kvGet("warnlimit", { limit: 3 })).limit),
    setLimit: async (limit) => {
      if (!inst.isPrimary) return inst.kvSet("warnlimit", { limit });
      const c = await WarnConfig.findOne();
      if (c) await c.update({ limit }); else await WarnConfig.create({ limit });
    },

    // Levelup : singleton (table historique) pour l'instance principale, clé/valeur pour les autres
    getLevelup: async () => (inst.isPrimary ? (await (await import("./models.js")).Levelup.findByPk(1, { raw: true }))?.levelup || "non" : (await inst.kvGet("levelup", {})).on ? "oui" : "non"),
    setLevelup: async (v) => {
      inst.forget("levelup");
      if (!inst.isPrimary) return inst.kvSet("levelup", { on: v === "oui" });
      const { Levelup } = await import("./models.js");
      await Levelup.upsert({ id: 1, levelup: v });
    },
    pluginModel: Plugin
  };
}
