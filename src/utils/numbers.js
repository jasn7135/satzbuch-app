import { currentLocale } from "../i18n/i18n.js";

function numberSeparators() {
  const parts = new Intl.NumberFormat(currentLocale()).formatToParts(10000.5);
  const valueOf = (type) => parts.find((part) => part.type === type).value;
  return { group: valueOf("group"), decimal: valueOf("decimal") };
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Removes thousands separators of the active language ("1.000" in German, "1,000" in English),
 * then accepts either "," or "." as the decimal mark.
 */
function normalizeDecimalText(compact) {
  const { group, decimal } = numberSeparators();
  const grouped = new RegExp(`^\\d{1,3}(${escapeRegExp(group)}\\d{3})+(${escapeRegExp(decimal)}\\d+)?$`);
  const ungrouped = grouped.test(compact) ? compact.split(group).join("") : compact;
  return ungrouped.replace(",", ".");
}

export function parseNumber(text) {
  const value = Number.parseFloat(normalizeDecimalText(String(text).replace(/\s/g, "")));
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function roundToHundredths(value) {
  return Math.round(value * 100) / 100;
}

export function sum(values) {
  return values.reduce((total, value) => total + value, 0);
}

export function roundToStep(value, step) {
  return Math.round(value / step) * step;
}

/**
 * Reads a positive decimal as people type it in the active language: "2,5", "2.5" and
 * grouped numbers such as "1.000,5" (German) or "1,000.5" (English).
 * Returns null for an empty field and NaN for anything else.
 */
export function parseLocaleDecimal(text) {
  const compact = String(text ?? "").replace(/\s/g, "");
  if (compact === "") return null;
  const normalized = normalizeDecimalText(compact);
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : Number.NaN;
}

export function parseWholeNumber(text) {
  const value = parseNumber(text);
  return value === null ? Number.NaN : Math.round(value);
}
