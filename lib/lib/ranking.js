import { Ranks, ECONOMIE, Levelup } from "../database/models.js";
import { calculateLevel } from "../database/levels.js";
import { TTLCache } from "./cache.js";

/**
 * Rang/XP : tout se passe en mémoire à chaque message (0 requête), et les lignes modifiées sont
 * écrites par lots toutes les ~20 s (l'ancienne version faisait 3 à 5 requêtes SQL PAR message).
 */
const rows = new TTLCache({ max: 20000, ttl: 30 * 60 * 1000 });
const dirty = new Map();
const knownEco = new Set();

async function loadRow(id, name) {
  let r = rows.get(id);
  if (r) return r;
  const db = await Ranks.findByPk(id, { raw: true });
  r = db ? { ...db } : { id, name, level: 0, exp: 0, messages: 0, isNew: true };
  rows.set(id, r);
  return r;
}

/** Ajoute un message ; renvoie le nouveau niveau si l'utilisateur vient de monter de niveau, sinon null. */
export async function trackMessage(userId, name = "ovl-user") {
  const r = await loadRow(userId, name);
  r.name = name;
  r.messages += 1;
  r.exp += 10;
  const lvl = calculateLevel(r.exp);
  const up = lvl > r.level ? lvl : null;
  r.level = lvl;
  dirty.set(userId, r);
  if (!knownEco.has(userId)) {
    knownEco.add(userId);
    ECONOMIE.findOrCreate({ where: { id: userId }, defaults: { pseudo: name, portefeuille: 0, banque: 0, capacite_banque: 1000, last_bonus: 0 } })
      .then(([eco, created]) => { if (!created && eco.pseudo !== name) eco.update({ pseudo: name }); })
      .catch(() => {});
  }
  return up;
}

export async function flushRanks() {
  if (!dirty.size) return 0;
  const batch = [...dirty.values()];
  dirty.clear();
  for (const r of batch) {
    try { await Ranks.upsert({ id: r.id, name: r.name, level: r.level, exp: r.exp, messages: r.messages }); }
    catch (e) { dirty.set(r.id, r); console.error("flushRanks:", e.message); }
  }
  return batch.length;
}

export const rankOf = async (id) => {
  await flushRanks();
  return Ranks.findByPk(id, { raw: true });
};
export async function levelupEnabled(inst) {
  if (inst.isPrimary) {
    const r = await Levelup.findByPk(1, { raw: true });
    return r?.levelup === "oui";
  }
  return (await inst.kvGet("levelup", {})).on === true;
}

/** Modèle Ranks avec le tampon écrit (rank/toprank toujours exacts). */
export const freshRanks = async () => { await flushRanks(); return Ranks; };
