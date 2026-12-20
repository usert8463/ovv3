import { repos } from "../database/repos.js";

export default async function call(ovl, events) {
  try {
    const c = events[0];
    if (!c?.from || !c?.id) return;
    const inst = ovl.inst;
    if ((await repos.conf2.read(inst.confId)).anticall !== "oui") return;
    await ovl.sendMessage(c.from, { text: inst.t("anticall.refuse") });
    await ovl.rejectCall(c.id, c.from);
  } catch (e) {
    console.error("Erreur appel :", e.message);
  }
}
