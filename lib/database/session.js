import fs from "node:fs";
import path from "node:path";
import axios from "axios";
import { fileURLToPath } from "node:url";

const SESSION_API = process.env.SESSION_API || "https://ost-dig3.onrender.com/getsession";
export const AUTH_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "auth");
const SESSION_RE = /^Ovl-MD_[A-Za-z0-9]{8,64}_SESSION-ID$/;

/** Récupère {creds, keys} depuis le serveur de sessions. Renvoie null si l'ID n'existe pas (404). */
export async function get_session(id, { retries = 3 } = {}) {
  if (!id) throw new Error("ID requis");
  if (!SESSION_RE.test(id)) throw new Error("Format de SESSION_ID invalide");
  let lastErr;
  for (let i = 0; i < retries; i++) {
    try {
      const r = await axios.get(SESSION_API, { params: { id }, timeout: 20000 });
      if (!r.data?.creds) return null;
      return { creds: r.data.creds, keys: r.data.keys };
    } catch (err) {
      if (err.response?.status === 404) return null;
      lastErr = err;
      if (err.response?.status === 429) await new Promise((r) => setTimeout(r, 5000 * (i + 1)));
      else await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
  throw new Error(`Erreur API session: ${lastErr?.message}`);
}

const safeName = (n) => path.basename(String(n)).replace(/[^\w.-]/g, "_");

/**
 * Écrit creds/keys dans auth/<instance>. Si le dossier contient déjà cette même session
 * (mêmes identifiants), on ne l'écrase pas : on garde l'état local le plus récent.
 */
export async function restaureAuth(instanceId, creds, keys, sessionId = "") {
  const dir = path.join(AUTH_ROOT, safeName(instanceId));
  await fs.promises.mkdir(dir, { recursive: true });
  const marker = path.join(dir, ".sid");
  const same = fs.existsSync(path.join(dir, "creds.json")) && fs.existsSync(marker) && fs.readFileSync(marker, "utf8") === sessionId;
  if (same) return { restored: false, dir };

  await fs.promises.rm(dir, { recursive: true, force: true });
  await fs.promises.mkdir(dir, { recursive: true });
  await fs.promises.writeFile(path.join(dir, "creds.json"), JSON.stringify(creds));
  for (const [name, val] of Object.entries(keys || {})) {
    await fs.promises.writeFile(path.join(dir, `${safeName(name)}.json`), JSON.stringify(val));
  }
  await fs.promises.writeFile(marker, sessionId);
  return { restored: true, dir };
}

export const authDir = (instanceId) => path.join(AUTH_ROOT, safeName(instanceId));
