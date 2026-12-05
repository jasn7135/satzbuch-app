// @ts-check
export const SCHEMA_VERSION = 2;

function storedVersion(raw) {
  return Number.isInteger(raw?.schemaVersion) && raw.schemaVersion >= 1 ? raw.schemaVersion : 1;
}

const MIGRATIONS = {
  1: (data) => ({ ...data, supplements: { items: [], intakes: {} }, hydration: { goalMl: null, days: {} } }),
};

/**
 * Lifts stored data of any older schema version to the current one, step by step.
 * Data written by a newer app version is returned untouched and flagged, so the
 * caller can keep a copy before anything overwrites it.
 */
export function migrateAppData(raw) {
  const version = storedVersion(raw);
  if (version > SCHEMA_VERSION) return { data: raw, isFromNewerVersion: true };
  let data = { ...raw };
  for (let step = version; step < SCHEMA_VERSION; step += 1) data = MIGRATIONS[step](data);
  return { data: { ...data, schemaVersion: SCHEMA_VERSION }, isFromNewerVersion: false };
}
