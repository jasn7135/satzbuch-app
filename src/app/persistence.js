import { LOCAL_STORAGE_KEY } from "../config/limits.js";
import { normalizeAppData } from "../model/app-data.js";
import { migrateAppData } from "../model/migrations.js";

const UNREADABLE_STORAGE_KEY = "satzbuch-v1-unreadable";
const NEWER_VERSION_STORAGE_KEY = "satzbuch-v1-newer-version";

export let storageProblem = "";

function preserveCopy(key, rawText) {
  try {
    localStorage.setItem(key, rawText);
    return true;
  } catch {
    return false;
  }
}

function readStoredData() {
  let rawText;
  try {
    rawText = localStorage.getItem(LOCAL_STORAGE_KEY);
  } catch {
    storageProblem = "Dieser Browser blockiert das Speichern. Einträge gehen beim Schließen verloren.";
    return {};
  }
  if (!rawText) return {};
  try {
    const parsed = JSON.parse(rawText);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    storageProblem = preserveCopy(UNREADABLE_STORAGE_KEY, rawText)
      ? "Gespeicherte Daten waren beschädigt und wurden beiseitegelegt. Stell bei Bedarf eine Sicherung wieder her."
      : "Gespeicherte Daten waren beschädigt. Stell bei Bedarf eine Sicherung wieder her.";
    return {};
  }
}

/** Removes every set-aside copy of earlier data, as part of deleting all data. */
export function forgetUnreadableData() {
  try {
    localStorage.removeItem(UNREADABLE_STORAGE_KEY);
    localStorage.removeItem(NEWER_VERSION_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function loadAppData() {
  const raw = readStoredData();
  const migration = migrateAppData(raw);
  if (migration.isFromNewerVersion) {
    storageProblem = preserveCopy(NEWER_VERSION_STORAGE_KEY, JSON.stringify(raw))
      ? "Deine Daten stammen aus einer neueren Formline-Version. Eine Kopie wurde beiseitegelegt. Lade die App neu, um die aktuelle Version zu bekommen."
      : "Deine Daten stammen aus einer neueren Formline-Version. Lade die App neu, bevor du etwas änderst.";
  }
  return normalizeAppData(migration.data);
}

export function requestPersistentStorage() {
  if (navigator.storage?.persist) navigator.storage.persist();
}
