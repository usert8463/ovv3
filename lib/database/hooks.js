import { ALL_MODELS } from "./models.js";
import { repos } from "./repos.js";

import { bumpVersion } from "./versions.js";

const modelOfRepo = new Map(Object.values(repos).map((r) => [r.Model, r]));

function bump(Model) {
  bumpVersion(Model); // les listes en mémoire (sudo, bans...) se rechargent
  modelOfRepo.get(Model)?.invalidate(); // toute écriture directe (commandes) invalide le cache du modèle
}

let done = false;
/** Branché une seule fois : toute écriture sur un modèle (save/destroy/upsert/bulk) rafraîchit les caches. */
export function registerHooks() {
  if (done) return;
  done = true;
  for (const M of ALL_MODELS) {
    for (const h of ["afterSave", "afterDestroy", "afterUpsert", "afterBulkCreate", "afterBulkUpdate", "afterBulkDestroy"]) {
      M.addHook(h, () => bump(M));
    }
  }
}
