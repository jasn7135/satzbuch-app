import { addDays, parseIsoDate, todayIso, toIsoDate, weekdayIndex, WEEKDAYS } from "./dates.js";
import { roundToStep } from "./numbers.js";
import { currentLocale, t } from "../i18n/i18n.js";

const shortDateFormat = new Intl.DateTimeFormat(currentLocale(), { weekday: "short", day: "numeric", month: "short" });
export const chartDateFormat = new Intl.DateTimeFormat(currentLocale(), { day: "numeric", month: "short" });
export const longDateFormat = new Intl.DateTimeFormat(currentLocale(), { weekday: "long", day: "numeric", month: "long" });
export const fullDateFormat = new Intl.DateTimeFormat(currentLocale(), { day: "numeric", month: "long", year: "numeric" });
export const csvDateFormat = new Intl.DateTimeFormat(currentLocale(), { day: "2-digit", month: "2-digit", year: "numeric" });
const numberFormat = new Intl.NumberFormat(currentLocale(), { maximumFractionDigits: 2 });

export function formatShortDate(isoDate) {
  return shortDateFormat.format(parseIsoDate(isoDate));
}

export function formatNumber(value) {
  return numberFormat.format(value);
}

export function formatInteger(value) {
  return numberFormat.format(Math.round(value));
}

export function formatKilograms(value) {
  return `${formatNumber(roundToStep(value, 0.5))} kg`;
}

export function formatTonnes(kg) {
  return kg >= 1000 ? `${formatNumber(Math.round(kg / 100) / 10)} t` : `${formatInteger(kg)} kg`;
}

export function formatSigned(value, unit) {
  const sign = value > 0 ? "+" : "−";
  return `${sign}${formatNumber(Math.abs(value))} ${unit}`;
}

export function formatOneDecimal(value) {
  return formatNumber(Math.round(value * 10) / 10);
}

export function formatBodyWeight(kg) {
  return `${formatOneDecimal(kg)} kg`;
}

export function formatSignedNumber(value) {
  const rounded = Math.round(value * 10) / 10;
  if (rounded === 0) return "±0";
  return `${rounded > 0 ? "+" : "−"}${formatNumber(Math.abs(rounded))}`;
}

export function formatWeeklyChange(kg) {
  const rounded = Math.round(kg * 100) / 100;
  const change = Math.abs(rounded) < 0.01 ? "±0 kg" : formatSigned(rounded, "kg");
  return t("format.perWeek", { change });
}

export function describeRelativeDay(isoDate) {
  if (isoDate === todayIso()) return t("format.today");
  if (isoDate === toIsoDate(addDays(new Date(), -1))) return t("format.yesterday");
  return WEEKDAYS[weekdayIndex(parseIsoDate(isoDate))];
}

/** A number for an input field: the active language's decimal mark, no thousands separators. */
export function formatDecimalInput(value) {
  return new Intl.NumberFormat(currentLocale(), { maximumFractionDigits: 3, useGrouping: false }).format(value);
}

export function formatOptionalGrams(grams) {
  return typeof grams === "number" && grams > 0 ? formatNumber(grams) : "";
}

export function describeDaysAgo(days) {
  if (days === 0) return t("format.todayLower");
  if (days === 1) return t("format.yesterdayLower");
  return t("format.daysAgo", { count: days });
}
