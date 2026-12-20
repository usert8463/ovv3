import { ECONOMIE } from "./models.js";

export { ECONOMIE };
export const ajouterUtilisateur = (jid, pseudo = "Utilisateur") =>
  ECONOMIE.findOrCreate({ where: { id: jid }, defaults: { pseudo, portefeuille: 0, banque: 0, capacite_banque: 1000, last_bonus: 0 } });
export const supprimerUtilisateur = (jid) => ECONOMIE.destroy({ where: { id: jid } });
export async function getInfosUtilisateur(jid) {
  const u = await ECONOMIE.findByPk(jid, { raw: true });
  return u || null;
}

/** Mise à jour atomique (un seul UPDATE) : plus de course entre deux commandes simultanées. */
export async function modifierSolde(jid, type = "portefeuille", montant = 0) {
  if (!["portefeuille", "banque"].includes(type)) throw new Error("Type de solde invalide. Utilise 'portefeuille' ou 'banque'.");
  const u = await ECONOMIE.findByPk(jid);
  if (!u) return null;
  const delta = Number(montant);
  const nouveauSolde = Math.max(Number(u[type]) + delta, 0);
  await ECONOMIE.update({ [type]: nouveauSolde }, { where: { id: jid } });
  return { nouveauSolde };
}
export async function mettreAJourCapaciteBanque(jid, capacite) {
  const [n] = await ECONOMIE.update({ capacite_banque: capacite }, { where: { id: jid } });
  return n ? capacite : null;
}
export async function changerPseudo(jid, pseudo) {
  const [n] = await ECONOMIE.update({ pseudo }, { where: { id: jid } });
  return n ? pseudo : null;
}
export async function resetEconomie(jid, options = { wallet: false, banque: false, capacite: false }) {
  const u = await ECONOMIE.findByPk(jid);
  if (!u) return null;
  const patch = {};
  if (options.wallet) patch.portefeuille = 0;
  if (options.banque) patch.banque = 0;
  if (options.capacite) patch.capacite_banque = 10000;
  await u.update(patch);
  return u.dataValues;
}
export async function TopBanque() {
  try {
    const top = await ECONOMIE.findAll({ order: [["banque", "DESC"]], limit: 10, attributes: ["id", "portefeuille", "banque", "capacite_banque"], raw: true });
    return top.map((u) => ({ id: u.id, portefeuille: u.portefeuille, banque: u.banque, capacite: u.capacite_banque }));
  } catch (err) {
    console.error("Erreur top banque :", err.message);
    return [];
  }
}
