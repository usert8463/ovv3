import { TTLCache } from "../lib/cache.js";
import { versionOf } from "./versions.js";

/**
 * Accès en lecture/écriture avec cache mémoire (écriture directe : le cache est toujours à jour).
 * Remplace les `findOne()` exécutés à CHAQUE message dans l'ancienne version.
 */
export class Repo {
  constructor(Model, { pk = "id", defaults = {}, ttl = 5 * 60_000, max = 5000 } = {}) {
    this.Model = Model;
    this.pk = pk;
    this.defaults = defaults;
    this.cache = new TTLCache({ max, ttl });
  }

  /** Ligne brute (copie) ou null. */
  async get(id) {
    let v = this.cache.get(id);
    if (v === undefined) {
      const row = await this.Model.findByPk(id, { raw: true });
      v = row || null;
      this.cache.set(id, v);
    }
    return v ? { ...v } : null;
  }

  /** Ligne ou valeurs par défaut (non enregistrées). */
  async read(id) {
    return { ...this.defaults, [this.pk]: id, ...((await this.get(id)) || {}) };
  }

  async update(id, patch) {
    const merged = { ...this.defaults, ...((await this.get(id)) || {}), ...patch, [this.pk]: id };
    await this.Model.upsert(merged);
    this.cache.set(id, merged);
    return { ...merged };
  }

  async remove(id) {
    this.cache.delete(id);
    return this.Model.destroy({ where: { [this.pk]: id } });
  }

  invalidate(id) {
    id === undefined ? this.cache.clear() : this.cache.delete(id);
  }
}

/**
 * Liste (sudo, bans, commandes publiques/privées...) chargée une fois en mémoire par instance,
 * isolée par préfixe `numero|` pour les instances secondaires (l'instance principale garde les ids d'origine).
 */
export class ScopedList {
  constructor(Model, scope, pk = "id") {
    this.Model = Model;
    this.pk = pk;
    this.prefix = scope ? `${scope}|` : "";
    this.map = new Map();
    this.loaded = null;
    this.ver = -1;
  }
  _k(id) { return this.prefix + id; }
  load() {
    if (this.ver !== versionOf(this.Model)) { this.loaded = null; this.map.clear(); this.ver = versionOf(this.Model); }
    this.loaded ??= this.Model.findAll({ raw: true }).then((rows) => {
      for (const r of rows) {
        const id = r[this.pk];
        if (this.prefix ? id.startsWith(this.prefix) : !id.includes("|")) {
          this.map.set(this.prefix ? id.slice(this.prefix.length) : id, r);
        }
      }
    });
    return this.loaded;
  }
  async has(id) { await this.load(); return this.map.has(id); }
  async get(id) { await this.load(); return this.map.get(id) || null; }
  async all() { await this.load(); return [...this.map.entries()].map(([id, r]) => ({ ...r, [this.pk]: id })); }
  async add(id, extra = {}) {
    await this.load();
    await this.Model.upsert({ ...extra, [this.pk]: this._k(id) });
    this.map.set(id, { ...extra, [this.pk]: this._k(id) });
  }
  async remove(id) {
    await this.load();
    this.map.delete(id);
    return this.Model.destroy({ where: { [this.pk]: this._k(id) } });
  }
}
