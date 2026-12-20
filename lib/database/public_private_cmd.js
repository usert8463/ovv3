import { OvlCmd } from "./models.js";
export async function set_cmd(nom_cmd, type = "public") {
  if (!nom_cmd || !type) throw new Error("Données manquantes");
  await OvlCmd.upsert({ nom_cmd, type });
}
export const del_cmd = (nom_cmd, type) => OvlCmd.destroy({ where: { nom_cmd, type } });
export const list_cmd = (type) => OvlCmd.findAll({ where: { type }, raw: true });
export const get_cmd = (nom_cmd) => OvlCmd.findByPk(nom_cmd, { raw: true });
