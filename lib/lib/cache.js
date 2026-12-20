/** Cache Map avec expiration (TTL) et taille bornée (éviction du plus ancien). */
export class TTLCache {
  constructor({ max = 1000, ttl = 0 } = {}) {
    this.max = max;
    this.ttl = ttl;
    this.map = new Map();
  }
  get(key) {
    const e = this.map.get(key);
    if (!e) return undefined;
    if (e.exp && e.exp < Date.now()) {
      this.map.delete(key);
      return undefined;
    }
    // LRU : on remet l'entrée en fin de Map
    this.map.delete(key);
    this.map.set(key, e);
    return e.v;
  }
  has(key) {
    return this.get(key) !== undefined;
  }
  set(key, value, ttl = this.ttl) {
    if (this.map.has(key)) this.map.delete(key);
    else if (this.map.size >= this.max) this.map.delete(this.map.keys().next().value);
    this.map.set(key, { v: value, exp: ttl ? Date.now() + ttl : 0 });
    return value;
  }
  delete(key) {
    return this.map.delete(key);
  }
  clear() {
    this.map.clear();
  }
  get size() {
    return this.map.size;
  }
  /** Supprime les entrées expirées (appelé périodiquement). */
  prune() {
    const now = Date.now();
    for (const [k, e] of this.map) if (e.exp && e.exp < now) this.map.delete(k);
  }
}

/** Limiteur de concurrence : au plus `max` tâches en parallèle, les autres attendent leur tour. */
export class Semaphore {
  constructor(max) {
    this.max = max;
    this.running = 0;
    this.queue = [];
  }
  async run(fn) {
    if (this.running >= this.max) await new Promise((r) => this.queue.push(r));
    this.running++;
    try {
      return await fn();
    } finally {
      this.running--;
      this.queue.shift()?.();
    }
  }
}
