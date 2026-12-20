import { StickCmds } from "./models.js";
export async function set_stick_cmd(no_cmd, stick_hash) {
  if (!no_cmd || !stick_hash) throw new Error("Commande ou URL manquante");
  await StickCmds.upsert({ no_cmd, stick_hash });
  return true;
}
export async function del_stick_cmd(no_cmd) {
  if (!no_cmd) throw new Error("Commande manquante");
  return (await StickCmds.destroy({ where: { no_cmd } })) > 0;
}
export const get_stick_cmd = () => StickCmds.findAll({ raw: true }).then((a) => a.map(({ no_cmd, stick_hash }) => ({ no_cmd, stick_hash })));
