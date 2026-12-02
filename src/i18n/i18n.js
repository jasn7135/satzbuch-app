import { MESSAGES_DE } from "./messages/de.js";
import { MESSAGES_EN } from "./messages/en.js";
import { MESSAGES_NL } from "./messages/nl.js";

const LANGUAGE_STORAGE_KEY = "formline-language";
const FALLBACK_LANGUAGE = "en";
const PLACEHOLDER_PATTERN = /\{(\w+)\}/g;

export const LANGUAGES = [
  { code: "en", nativeName: "English", locale: "en-GB" },
  { code: "de", nativeName: "Deutsch", locale: "de-DE" },
  { code: "nl", nativeName: "Nederlands", locale: "nl-NL" },
];

const CATALOGS = { en: MESSAGES_EN, de: MESSAGES_DE, nl: MESSAGES_NL };

function isLanguageCode(value) {
  return LANGUAGES.some((language) => language.code === value);
}

/** Picks the stored choice if valid, else the first supported browser language, else English. */
export function resolveLanguage(storedChoice, browserLanguages = []) {
  if (isLanguageCode(storedChoice)) return storedChoice;
  const browserMatch = browserLanguages
    .map((tag) => String(tag).toLowerCase().split("-")[0])
    .find(isLanguageCode);
  return browserMatch ?? FALLBACK_LANGUAGE;
}

function storedLanguage() {
  try {
    return globalThis.localStorage?.getItem(LANGUAGE_STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}

let activeLanguage = resolveLanguage(storedLanguage(), globalThis.navigator?.languages ?? []);

export function currentLanguage() {
  return activeLanguage;
}

export function currentLocale() {
  return LANGUAGES.find((language) => language.code === activeLanguage).locale;
}

/** Switches the language for this page only, without storing it (used by tests). */
export function activateLanguage(code) {
  if (!isLanguageCode(code)) throw new Error(`Unsupported language: ${code}`);
  activeLanguage = code;
}

/** Stores the language choice. Returns false if the browser blocks storage. Takes effect after a reload. */
export function storeLanguage(code) {
  if (!isLanguageCode(code)) return false;
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
    return true;
  } catch {
    return false;
  }
}

function pluralVariant(message, count) {
  if (typeof message === "string") return message;
  const category = new Intl.PluralRules(currentLocale()).select(count);
  return message[category] ?? message.other;
}

function formatValue(value) {
  return typeof value === "number" ? new Intl.NumberFormat(currentLocale(), { maximumFractionDigits: 2 }).format(value) : String(value);
}

/**
 * Returns the text for `key` in the active language, with `{name}` placeholders
 * filled from `values`. Plural texts pick their form from `values.count`.
 * Missing keys fall back to English and then to the key itself.
 */
export function t(key, values = {}) {
  const message = CATALOGS[activeLanguage][key] ?? CATALOGS[FALLBACK_LANGUAGE][key];
  if (message === undefined) return key;
  return pluralVariant(message, values.count).replace(PLACEHOLDER_PATTERN, (match, name) => (name in values ? formatValue(values[name]) : match));
}

/** All keys of one language, for the completeness test. */
export function catalogOf(code) {
  return CATALOGS[code];
}
