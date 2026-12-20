/**
 * Préfixe(s) des commandes. PREFIXE accepte :
 *  - un seul caractère : "."
 *  - plusieurs préfixes à la fois, séparés par une virgule ou une espace : ".,/,+" ou ". / +"
 *    → le bot répond au premier qui correspond, quel que soit celui utilisé par la personne.
 *  - une valeur vide, ou "none" : aucun préfixe n'est requis (le bot réagit aux commandes même sans préfixe).
 */
export function parsePrefixes(raw) {
  if (raw === undefined || raw === null) return ["."];
  const v = String(raw).trim();
  if (v === "" || v.toLowerCase() === "none") return [""];
  const list = [...new Set(v.split(/[,\s]+/).filter(Boolean))];
  return list.length ? list : ["."];
}

/** Trouve, parmi les préfixes configurés, celui qui correspond au début du texte (le plus long d'abord, le préfixe vide en dernier). */
export function matchPrefix(text, prefixes) {
  const sorted = [...prefixes].sort((a, b) => b.length - a.length);
  return sorted.find((p) => text.startsWith(p));
}
