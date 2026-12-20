/**
 * Registre des commandes. Les commandes (cmd) sont indexées par nom ET alias :
 * la recherche passe de O(n) à O(1).
 */
export const cmd = [];
export const func = [];
const index = new Map();
let currentSource = null;
/** Marque l'origine (fichier/plugin) des commandes enregistrées ensuite. */
export const setSource = (s) => { currentSource = s; };

export function ovlcmd(obj, fonction) {
  const info = obj;
  info.classe ||= "Autres";
  info.react ||= "🎐";
  info.desc ||= "Aucune description";
  info.alias ||= [];
  info.isfunc ??= false;
  info.fonction = fonction;
  info.source ??= currentSource;

  if (info.isfunc) {
    func.push(info);
  } else {
    // une commande rechargée (plugin) remplace l'ancienne du même nom
    const i = cmd.findIndex((c) => c.nom_cmd === info.nom_cmd);
    if (i !== -1) cmd.splice(i, 1);
    cmd.push(info);
    rebuildIndex();
  }
  return info;
}

export function rebuildIndex() {
  index.clear();
  for (const c of cmd) {
    index.set(c.nom_cmd.toLowerCase(), c);
    for (const a of c.alias) if (!index.has(a.toLowerCase())) index.set(a.toLowerCase(), c);
  }
}

export const findCmd = (name) => index.get(name);

/** Retire toutes les commandes dont `source` correspond (utilisé pour recharger les plugins). */
export function removeBySource(source) {
  for (const list of [cmd, func]) {
    for (let i = list.length - 1; i >= 0; i--) if (list[i].source === source) list.splice(i, 1);
  }
  rebuildIndex();
}

export const Module = ovlcmd;
export default { ovlcmd, Module, cmd, func, findCmd };
