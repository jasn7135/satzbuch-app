import { currentLanguage } from "./i18n.js";
import { LIBRARY_EN } from "./library/en.js";
import { LIBRARY_NL } from "./library/nl.js";

const TRANSLATIONS = { en: LIBRARY_EN, nl: LIBRARY_NL };

/**
 * Name of a built-in library entry (exercise, food, muscle, …) in the active language.
 * German names live in the data files and are the fallback.
 */
export function libraryName(table, id, germanName) {
  return TRANSLATIONS[currentLanguage()]?.[table][id] ?? germanName;
}

/** The entry's names in every supported language, so search and name matching work across languages. */
export function libraryNamesInAllLanguages(table, id, germanName) {
  return [germanName, ...Object.values(TRANSLATIONS).map((library) => library[table][id]).filter(Boolean)];
}
