import { Warn, WarnConfig } from "./models.js";
export const delWarn = (userId) => Warn.destroy({ where: { userId } });
export async function getLimit() {
  const c = await WarnConfig.findOne({ raw: true });
  return c ? c.limit : 3;
}
export async function setLimit(limit) {
  const c = await WarnConfig.findOne();
  if (c) await c.update({ limit });
  else await WarnConfig.create({ limit });
}
export async function setWarn(userId) {
  const [warn, created] = await Warn.findOrCreate({ where: { userId }, defaults: { count: 1 } });
  if (!created) await warn.increment("count");
  return warn.reload();
}
