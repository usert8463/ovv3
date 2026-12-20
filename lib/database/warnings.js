/**
 * Compteur d'avertissements des modérations automatiques (3 avertissements = expulsion).
 * Renvoie le nouveau total ; remet à zéro (supprime) quand la limite est atteinte.
 */
export async function addWarning(Model, groupId, userId, limit = 3) {
  const [row] = await Model.findOrCreate({ where: { groupId, userId }, defaults: { groupId, userId, count: 0 } });
  const count = row.count + 1;
  if (count >= limit) {
    await row.destroy();
    return { count, kicked: true };
  }
  await row.update({ count });
  return { count, kicked: false };
}
