import { LOCAL_STORAGE_KEY } from "../config/limits.js";
import { t } from "../i18n/i18n.js";
import { normalizeAppData } from "../model/app-data.js";
import { migrateAppData } from "../model/migrations.js";

const UNREADABLE_STORAGE_KEY = "satzbuch-v1-unreadable";
const NEWER_VERSION_STORAGE_KEY = "satzbuch-v1-newer-version";

export let storageProblem = "";

export let isNewerVersionData = false;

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
    storageProblem = t("storage.blocked");
    return {};
  }
  if (!rawText) return {};
  try {
    const parsed = JSON.parse(rawText);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    storageProblem = preserveCopy(UNREADABLE_STORAGE_KEY, rawText)
      ? t("storage.corruptPreserved")
      : t("storage.corrupt");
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
    isNewerVersionData = true;
    preserveCopy(NEWER_VERSION_STORAGE_KEY, JSON.stringify(raw));
    storageProblem = t("storage.newerVersion");
  }
  return normalizeAppData(migration.data);
}

export function requestPersistentStorage() {
  if (navigator.storage?.persist) navigator.storage.persist();
}
