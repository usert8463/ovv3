// Cohérence des traductions : clés utilisées dans le code, parité des variables fr/en, couverture
import fs from "node:fs";
import path from "node:path";
import { ok, summary, section } from "./helpers.mjs";

const flat = (o, p = "", out = {}) => { for (const [k, v] of Object.entries(o)) typeof v === "object" ? flat(v, `${p}${k}.`, out) : (out[p + k] = v); return out; };
const fr = flat(JSON.parse(fs.readFileSync("lib/langue/fr.json", "utf8")));
const en = flat(JSON.parse(fs.readFileSync("lib/langue/en.json", "utf8")));
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith(".js") ? [path.join(d, e.name)] : []));
const used = new Set();
for (const f of walk("lib")) {
  const src = fs.readFileSync(f, "utf8");
  for (const m of src.matchAll(/(?:\b_?t|\btrd|inst\.t|\.t)\(\s*["'`]([a-zA-Z0-9_]+\.[a-zA-Z0-9_.]+)["'`]/g)) used.add(m[1]);
  for (const m of src.matchAll(/["'`](anti\.[a-z]+)\.\$\{|inst\.t\(`(anti\.\$\{name\})\./g)) {}
}
for (const n of ["link", "bot", "mention", "tag", "spam"]) for (const k of ["supp", "kick", "warn", "warnkick"]) used.add(`anti.${n}.${k}`);

section("clés de traduction");
const missing = [...used].filter((k) => fr[k] === undefined && !/\$\{/.test(k) && k !== "cmd.cle");
ok(`toutes les clés utilisées dans le code existent en français (${used.size} clés)`, missing.length === 0, missing.slice(0, 8).join(", "));
const orphanEn = Object.keys(en).filter((k) => fr[k] === undefined);
ok("aucune clé anglaise sans équivalent français", orphanEn.length === 0, orphanEn.slice(0, 8).join(", "));
const vars = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
const subset = (a, b) => a.split(",").filter(Boolean).every((x) => b.split(",").includes(x));
const bad = Object.keys(en).filter((k) => fr[k] !== undefined && !subset(vars(en[k]), vars(fr[k])));
ok("l'anglais n'utilise que des variables {x} existant en français", bad.length === 0, bad.slice(0, 8).join(", "));
const empty = Object.entries(en).filter(([, v]) => typeof v === "string" && !v.trim()).map(([k]) => k);
ok("aucune traduction vide", empty.length === 0, empty.slice(0, 5).join(", "));
const cov = Math.round((Object.keys(en).filter((k) => fr[k] !== undefined).length / Object.keys(fr).length) * 100);
console.log(`   couverture anglais : ${cov}% (${Object.keys(en).length}/${Object.keys(fr).length} clés) — les clés manquantes retombent sur le français`);
ok("couverture de l'anglais ≥ 95 %", cov >= 95, `${cov}%`);
process.exit(summary() ? 1 : 0);
