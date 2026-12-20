import { Connect } from "./models.js";
import { get_session } from "./session.js";

/** Enregistre une session secondaire (ami) à partir de son SESSION_ID. */
export async function saveSecondSession(session_id) {
  let sess;
  try {
    sess = await get_session(session_id);
  } catch (e) {
    console.error("❌ Session injoignable :", e.message);
    return false;
  }
  if (!sess?.creds) return false;
  let creds = sess.creds;
  try { if (typeof creds === "string") creds = JSON.parse(creds); } catch { return false; }
  if (!creds?.me?.id) return false;
  const numero = creds.me.id.split(":")[0].split("@")[0];
  await Connect.upsert({ numero, session_id });
  return numero;
}

export async function getSecondSession(numero) {
  const s = await Connect.findByPk(numero);
  return s ? get_session(s.session_id) : null;
}
export async function getSecondAllSessions() {
  const rows = await Connect.findAll({ attributes: ["numero", "session_id"], raw: true });
  return rows.map((s) => ({ numero: s.numero, session_id: s.session_id }));
}
export const deleteSecondSession = (numero) => Connect.destroy({ where: { numero } });
