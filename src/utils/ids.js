const SAFE_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/** A short string id of letters, digits, `-` and `_`. Rejects non-strings, which a regex test would silently stringify. */
export function isSafeId(value) {
  return typeof value === "string" && SAFE_ID_PATTERN.test(value);
}

const RESERVED_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/** A safe id that can also be used as an object key without touching the prototype. */
export function isSafeKey(id) {
  return isSafeId(id) && !RESERVED_KEYS.has(id);
}

export function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
