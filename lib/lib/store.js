import { TTLCache } from "./cache.js";

/** Stockage des messages récents EN MÉMOIRE (LRU). L'ancien code relisait/réécrivait un fichier JSON de 5 Mo à chaque message. */
export class MessageStore {
  constructor({ max = parseInt(process.env.STORE_MAX, 10) || 800, ttl = 2 * 60 * 60 * 1000 } = {}) {
    this.cache = new TTLCache({ max, ttl });
  }
  add(id, msg) { if (id) this.cache.set(id, msg); }
  get(id) { return this.cache.get(id) || null; }
  prune() { this.cache.prune(); }
}

// Magasin global conservé pour la compatibilité des plugins historiques (lib/store: getMessage/addMessage).
const globalStore = new MessageStore({ max: 300 });
export const addMessage = (id, msg) => globalStore.add(id, msg);
export const getMessage = (id) => globalStore.get(id);
