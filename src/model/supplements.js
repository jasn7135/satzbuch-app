import { ADULT_UPPER_LIMITS } from "../data/upper-limits.js";
import { isIsoDate } from "../utils/dates.js";
import { SAFE_ID_PATTERN } from "../utils/ids.js";
import { sanitizeName } from "../utils/text.js";

export const SUPPLEMENT_NAME_MAX_LENGTH = 40;
export const SUPPLEMENT_BRAND_MAX_LENGTH = 40;
export const SUPPLEMENT_NOTE_MAX_LENGTH = 200;
export const MAX_SUPPLEMENTS = 60;
export const MAX_STOCK_AMOUNT = 100000;
export const ALL_WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

export const SUPPLEMENT_CATEGORIES = [
  { value: "vitamin", label: "Vitamin" },
  { value: "mineral", label: "Mineralstoff" },
  { value: "protein", label: "Protein" },
  { value: "creatine", label: "Kreatin" },
  { value: "omega3", label: "Omega-3" },
  { value: "electrolytes", label: "Elektrolyte" },
  { value: "stimulant", label: "Koffein/Pre-Workout" },
  { value: "other", label: "Sonstiges" },
];

export const DOSE_UNITS = [
  { value: "mg", label: "mg", max: 20000, isCountable: false },
  { value: "ug", label: "µg", max: 100000, isCountable: false },
  { value: "iu", label: "IE", max: 100000, isCountable: false },
  { value: "g", label: "g", max: 200, isCountable: true },
  { value: "ml", label: "ml", max: 1000, isCountable: true },
  { value: "capsule", label: "Kapseln", singular: "Kapsel", max: 20, isCountable: true },
  { value: "tablet", label: "Tabletten", singular: "Tablette", max: 20, isCountable: true },
  { value: "scoop", label: "Messlöffel", max: 10, isCountable: true },
];

export const INTAKE_TIMES = [
  { value: "morning", label: "Morgens" },
  { value: "noon", label: "Mittags" },
  { value: "evening", label: "Abends" },
  { value: "preWorkout", label: "Vor dem Training" },
  { value: "postWorkout", label: "Nach dem Training" },
  { value: "bedtime", label: "Vor dem Schlafen" },
];

const DOSE_DECIMALS = 1000;

export function doseUnit(value) {
  return DOSE_UNITS.find((unit) => unit.value === value) ?? null;
}

function isOneOf(options, value) {
  return options.some((option) => option.value === value);
}

function orderedTimes(times) {
  return INTAKE_TIMES.map((time) => time.value).filter((value) => times.includes(value));
}

export function isValidDose(amount, unitValue) {
  const unit = doseUnit(unitValue);
  return Boolean(unit) && Number.isFinite(amount) && amount > 0 && amount <= unit.max;
}

function roundDose(amount) {
  return Math.round(amount * DOSE_DECIMALS) / DOSE_DECIMALS;
}

export function isValidStockAmount(amount) {
  return Number.isFinite(amount) && amount >= 0 && amount <= MAX_STOCK_AMOUNT;
}

function normalizeStock(rawStock) {
  if (!rawStock) return null;
  const { packageSize, remaining } = rawStock;
  if (!isValidStockAmount(packageSize) || packageSize === 0 || !isValidStockAmount(remaining)) return null;
  return { packageSize: roundDose(packageSize), remaining: roundDose(remaining) };
}

function normalizeTimes(rawTimes) {
  if (!Array.isArray(rawTimes)) return [];
  return orderedTimes(rawTimes.filter((time) => isOneOf(INTAKE_TIMES, time)));
}

function normalizeWeekdays(rawWeekdays) {
  if (!Array.isArray(rawWeekdays)) return [];
  return ALL_WEEKDAYS.filter((day) => rawWeekdays.includes(day));
}

function optionalText(value, maxLength) {
  return typeof value === "string" ? sanitizeName(value, maxLength) : "";
}

/** Returns a clean supplement or null if a required field is missing or invalid. */
export function normalizeSupplement(raw) {
  const name = optionalText(raw?.name, SUPPLEMENT_NAME_MAX_LENGTH);
  const times = normalizeTimes(raw?.times);
  const weekdays = normalizeWeekdays(raw?.weekdays);
  const amount = raw?.dose?.amount;
  const unit = raw?.dose?.unit;
  if (!SAFE_ID_PATTERN.test(raw?.id) || !name || !isOneOf(SUPPLEMENT_CATEGORIES, raw.category)) return null;
  if (!isValidDose(amount, unit) || times.length === 0 || weekdays.length === 0 || !isIsoDate(raw.createdOn)) return null;
  return {
    id: raw.id,
    name,
    category: raw.category,
    brand: optionalText(raw.brand, SUPPLEMENT_BRAND_MAX_LENGTH),
    dose: { amount: roundDose(amount), unit },
    times,
    weekdays,
    note: typeof raw.note === "string" ? raw.note.trim().slice(0, SUPPLEMENT_NOTE_MAX_LENGTH) : "",
    stock: normalizeStock(raw.stock),
    nutrient: Object.hasOwn(ADULT_UPPER_LIMITS, raw.nutrient) ? raw.nutrient : "",
    createdOn: raw.createdOn,
  };
}

export function normalizeSupplements(rawItems) {
  if (!Array.isArray(rawItems)) return [];
  const byId = new Map();
  for (const raw of rawItems) {
    const item = normalizeSupplement(raw);
    if (item) byId.set(item.id, item);
  }
  return [...byId.values()].slice(0, MAX_SUPPLEMENTS);
}

function parseDecimal(text) {
  const trimmed = String(text ?? "").trim().replace(",", ".");
  if (trimmed === "" || !/^\d+(\.\d+)?$/.test(trimmed)) return trimmed === "" ? null : Number.NaN;
  return Number(trimmed);
}

function formatLimit(value) {
  return new Intl.NumberFormat("de-DE", { maximumFractionDigits: 3 }).format(value);
}

function validateDoseInput(amountText, unitValue) {
  const unit = doseUnit(unitValue);
  if (!unit) return { error: "Wähle eine Einheit aus der Liste." };
  const amount = parseDecimal(amountText);
  if (amount === null) return { error: "Trag die Dosis ein, die du pro Einnahme nimmst." };
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Die Dosis muss eine Zahl größer als 0 sein, zum Beispiel 2,5." };
  if (amount > unit.max) return { error: `Das wirkt zu hoch. Erlaubt sind höchstens ${formatLimit(unit.max)} ${unit.label} pro Einnahme.` };
  return { value: { amount: roundDose(amount), unit: unitValue } };
}

function validateStockInput(draft) {
  if (!draft.tracksStock) return { value: null };
  const packageSize = parseDecimal(draft.packageSize);
  const remainingText = String(draft.remaining ?? "").trim();
  const remaining = remainingText === "" ? packageSize : parseDecimal(remainingText);
  const errors = {};
  if (!Number.isFinite(packageSize) || packageSize <= 0 || packageSize > MAX_STOCK_AMOUNT) {
    errors.packageSize = `Gib die Packungsgröße als Zahl zwischen 0 und ${formatLimit(MAX_STOCK_AMOUNT)} an.`;
  }
  if (remainingText !== "" && (!Number.isFinite(remaining) || remaining < 0 || remaining > MAX_STOCK_AMOUNT)) {
    errors.remaining = "Der Restbestand muss eine Zahl ab 0 sein.";
  }
  if (Object.keys(errors).length) return { errors };
  return { value: { packageSize: roundDose(packageSize), remaining: roundDose(remaining) } };
}

/**
 * Validates the raw text of the supplement form. Returns `{ value }` with a clean
 * supplement (without id and createdOn) or `{ errors }` keyed by field name.
 */
export function validateSupplementDraft(draft) {
  const errors = {};
  const name = sanitizeName(String(draft.name ?? ""), SUPPLEMENT_NAME_MAX_LENGTH);
  if (!name) errors.name = "Gib dem Supplement einen Namen.";
  if (!isOneOf(SUPPLEMENT_CATEGORIES, draft.category)) errors.category = "Wähle eine Kategorie aus der Liste.";
  const dose = validateDoseInput(draft.amount, draft.unit);
  if (dose.error) errors.amount = dose.error;
  const times = normalizeTimes(draft.times);
  if (times.length === 0) errors.times = "Wähle mindestens einen Einnahmezeitpunkt.";
  const weekdays = normalizeWeekdays(draft.weekdays);
  if (weekdays.length === 0) errors.weekdays = "Wähle mindestens einen Wochentag.";
  const note = String(draft.note ?? "").trim();
  if (note.length > SUPPLEMENT_NOTE_MAX_LENGTH) errors.note = `Die Notiz darf höchstens ${SUPPLEMENT_NOTE_MAX_LENGTH} Zeichen lang sein.`;
  const stock = validateStockInput(draft);
  Object.assign(errors, stock.errors);
  if (Object.keys(errors).length) return { errors };
  return {
    value: {
      name,
      category: draft.category,
      brand: sanitizeName(String(draft.brand ?? ""), SUPPLEMENT_BRAND_MAX_LENGTH),
      dose: dose.value,
      times,
      weekdays,
      note,
      stock: stock.value,
      nutrient: Object.hasOwn(ADULT_UPPER_LIMITS, draft.nutrient) ? draft.nutrient : "",
    },
  };
}

export function isEveryDay(weekdays) {
  return weekdays.length === ALL_WEEKDAYS.length;
}
