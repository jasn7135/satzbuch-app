// @ts-check
import { ADULT_UPPER_LIMITS } from "../data/upper-limits.js";
import { currentLocale, t } from "../i18n/i18n.js";
import { addDays, isIsoDate, parseIsoDate, toIsoDate } from "../utils/dates.js";
import { isSafeKey } from "../utils/ids.js";
import { parseLocaleDecimal as parseDecimal } from "../utils/numbers.js";
import { sanitizeName } from "../utils/text.js";

export const SUPPLEMENT_NAME_MAX_LENGTH = 40;
export const SUPPLEMENT_BRAND_MAX_LENGTH = 40;
export const SUPPLEMENT_NOTE_MAX_LENGTH = 200;
export const MAX_SUPPLEMENTS = 60;
export const MAX_STOCK_AMOUNT = 100000;
export const ALL_WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];
const MAX_PAST_SCHEDULES = 30;

export const SUPPLEMENT_CATEGORIES = [
  { value: "vitamin", label: t("supplementCategory.vitamin") },
  { value: "mineral", label: t("supplementCategory.mineral") },
  { value: "protein", label: t("supplementCategory.protein") },
  { value: "creatine", label: t("supplementCategory.creatine") },
  { value: "omega3", label: t("supplementCategory.omega3") },
  { value: "electrolytes", label: t("supplementCategory.electrolytes") },
  { value: "stimulant", label: t("supplementCategory.stimulant") },
  { value: "other", label: t("supplementCategory.other") },
];

export const DOSE_UNITS = [
  { value: "mg", label: "mg", max: 20000, isCountable: false },
  { value: "ug", label: "µg", max: 100000, isCountable: false },
  { value: "iu", label: t("doseUnit.iu"), max: 100000, isCountable: false },
  { value: "g", label: "g", max: 200, isCountable: true },
  { value: "ml", label: "ml", max: 1000, isCountable: true },
  { value: "capsule", label: t("doseUnit.capsule"), singular: t("doseUnit.capsule.one"), max: 20, isCountable: true },
  { value: "tablet", label: t("doseUnit.tablet"), singular: t("doseUnit.tablet.one"), max: 20, isCountable: true },
  { value: "scoop", label: t("doseUnit.scoop"), max: 10, isCountable: true },
];

export const INTAKE_TIMES = [
  { value: "morning", label: t("intakeTime.morning") },
  { value: "noon", label: t("intakeTime.noon") },
  { value: "evening", label: t("intakeTime.evening") },
  { value: "preWorkout", label: t("intakeTime.preWorkout") },
  { value: "postWorkout", label: t("intakeTime.postWorkout") },
  { value: "bedtime", label: t("intakeTime.bedtime") },
];

const DOSE_DECIMALS = 1000;

export function doseUnit(value) {
  return DOSE_UNITS.find((unit) => unit.value === value) ?? null;
}

function isOneOf(options, value) {
  return options.some((option) => option.value === value);
}

/** @returns {IntakeTime[]} */
function orderedTimes(times) {
  return /** @type {IntakeTime[]} */ (INTAKE_TIMES.map((time) => time.value).filter((value) => times.includes(value)));
}

export function isValidDose(amount, unitValue) {
  const unit = doseUnit(unitValue);
  return unit !== null && Number.isFinite(amount) && amount > 0 && amount <= unit.max;
}

function roundDose(amount) {
  return Math.round(amount * DOSE_DECIMALS) / DOSE_DECIMALS;
}

function isValidStockAmount(amount) {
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

function normalizePastSchedules(rawSchedules) {
  if (!Array.isArray(rawSchedules)) return [];
  const schedules = rawSchedules
    .map((raw) => ({ until: raw?.until, times: normalizeTimes(raw?.times), weekdays: normalizeWeekdays(raw?.weekdays) }))
    .filter((schedule) => isIsoDate(schedule.until) && schedule.times.length && schedule.weekdays.length)
    .sort((first, second) => (first.until < second.until ? -1 : 1));
  return schedules.filter((schedule, index) => schedule.until !== schedules[index + 1]?.until).slice(-MAX_PAST_SCHEDULES);
}

function hasSameSchedule(first, second) {
  return first.times.join() === second.times.join() && first.weekdays.join() === second.weekdays.join();
}

/**
 * Keeps the schedule an edited supplement had until yesterday, so streaks and the calendar
 * judge past days by the times and weekdays that applied back then.
 * @param {Supplement} previous
 * @param {Supplement} next
 * @param {IsoDate} todayIso
 * @returns {Supplement}
 */
export function withScheduleHistory(previous, next, todayIso) {
  const pastSchedules = previous.pastSchedules ?? [];
  const yesterday = toIsoDate(addDays(parseIsoDate(todayIso), -1));
  const isAlreadyRecorded = yesterday < previous.createdOn || (pastSchedules.at(-1)?.until ?? "") >= yesterday;
  if (hasSameSchedule(previous, next) || isAlreadyRecorded) return { ...next, pastSchedules };
  return { ...next, pastSchedules: [...pastSchedules, { until: yesterday, times: previous.times, weekdays: previous.weekdays }].slice(-MAX_PAST_SCHEDULES) };
}

function optionalText(value, maxLength) {
  return typeof value === "string" ? sanitizeName(value, maxLength) : "";
}

/**
 * Returns a clean supplement or null if a required field is missing or invalid.
 * @param {any} raw
 * @returns {Supplement | null}
 */
export function normalizeSupplement(raw) {
  const name = optionalText(raw?.name, SUPPLEMENT_NAME_MAX_LENGTH);
  const times = normalizeTimes(raw?.times);
  const weekdays = normalizeWeekdays(raw?.weekdays);
  const amount = raw?.dose?.amount;
  const unit = raw?.dose?.unit;
  if (!isSafeKey(raw?.id) || !name || !isOneOf(SUPPLEMENT_CATEGORIES, raw.category)) return null;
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
    pastSchedules: normalizePastSchedules(raw.pastSchedules),
  };
}

/**
 * @param {unknown} rawItems
 * @returns {Supplement[]}
 */
export function normalizeSupplements(rawItems) {
  if (!Array.isArray(rawItems)) return [];
  const byId = new Map();
  for (const raw of rawItems) {
    const item = normalizeSupplement(raw);
    if (item) byId.set(item.id, item);
  }
  return [...byId.values()].slice(0, MAX_SUPPLEMENTS);
}

function formatLimit(value) {
  return new Intl.NumberFormat(currentLocale(), { maximumFractionDigits: 3 }).format(value);
}

function validateDoseInput(amountText, unitValue) {
  const unit = doseUnit(unitValue);
  if (!unit) return { error: t("supplementForm.error.unit") };
  const amount = parseDecimal(amountText);
  if (amount === null) return { error: t("supplementForm.error.doseEmpty") };
  if (!Number.isFinite(amount) || amount <= 0) return { error: t("supplementForm.error.doseInvalid") };
  if (amount > unit.max) return { error: t("supplementForm.error.doseTooHigh", { max: formatLimit(unit.max), unit: unit.label }) };
  return { value: { amount: roundDose(amount), unit: unitValue } };
}

function validateStockInput(draft) {
  if (!draft.tracksStock) return { value: null };
  const packageSize = parseDecimal(draft.packageSize);
  const remainingText = String(draft.remaining ?? "").trim();
  const remaining = remainingText === "" ? packageSize : parseDecimal(remainingText);
  const errors = {};
  if (packageSize === null || !Number.isFinite(packageSize) || packageSize <= 0 || packageSize > MAX_STOCK_AMOUNT) {
    errors.packageSize = t("supplementForm.error.packageSize", { max: formatLimit(MAX_STOCK_AMOUNT) });
  }
  if (remainingText !== "" && (remaining === null || !Number.isFinite(remaining) || remaining < 0 || remaining > MAX_STOCK_AMOUNT)) {
    errors.remaining = t("supplementForm.error.remaining");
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
  if (!name) errors.name = t("supplementForm.error.name");
  if (!isOneOf(SUPPLEMENT_CATEGORIES, draft.category)) errors.category = t("supplementForm.error.category");
  const dose = validateDoseInput(draft.amount, draft.unit);
  if (dose.error) errors.amount = dose.error;
  const times = normalizeTimes(draft.times);
  if (times.length === 0) errors.times = t("supplementForm.error.times");
  const weekdays = normalizeWeekdays(draft.weekdays);
  if (weekdays.length === 0) errors.weekdays = t("supplementForm.error.weekdays");
  const note = String(draft.note ?? "").trim();
  if (note.length > SUPPLEMENT_NOTE_MAX_LENGTH) errors.note = t("supplementForm.error.note", { max: SUPPLEMENT_NOTE_MAX_LENGTH });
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
