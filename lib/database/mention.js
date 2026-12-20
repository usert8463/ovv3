import { Mention } from "./models.js";
export async function setMention({ url = "url", text = "text", mode = "non", type = "texte" }) {
  await Mention.upsert({ id: 1, url, text, mode, type });
}
export async function delMention() {
  await Mention.update({ mode: "non" }, { where: { id: 1 } });
}
export const getMention = () => Mention.findByPk(1, { raw: true });
