/**
 * Minimal browser globals so app modules that touch `document`, `window` or
 * `localStorage` at import time can be loaded in Node's test runner.
 * Import this module before any app module.
 */
class MemoryStorage {
  #items = new Map();

  getItem(key) {
    return this.#items.has(key) ? this.#items.get(key) : null;
  }

  setItem(key, value) {
    this.#items.set(key, String(value));
  }

  removeItem(key) {
    this.#items.delete(key);
  }

  clear() {
    this.#items.clear();
  }
}

const inertMediaQuery = { matches: false, addEventListener() {}, removeEventListener() {} };

globalThis.localStorage ??= new MemoryStorage();
globalThis.window ??= { matchMedia: () => inertMediaQuery, addEventListener() {} };
globalThis.document ??= {
  documentElement: { dataset: {} },
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener() {},
};
