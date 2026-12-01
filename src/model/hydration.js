import { addDays, isIsoDate, parseIsoDate, toIsoDate } from "../utils/dates.js";

export const WATER_GOAL_MIN_ML = 500;
export const WATER_GOAL_MAX_ML = 6000;
export const WATER_DAY_MAX_ML = 10000;
export const WATER_STEPS_ML = [250, 500];
const WATER_HISTORY_DAYS = 400;
const FUTURE_TOLERANCE_DAYS = 2;

export function isValidWaterGoal(ml) {
  return Number.isInteger(ml) && ml >= WATER_GOAL_MIN_ML && ml <= WATER_GOAL_MAX_ML;
}

function isValidDayAmount(ml) {
  return Number.isInteger(ml) && ml > 0 && ml <= WATER_DAY_MAX_ML;
}

export function createEmptyHydration() {
  return { goalMl: null, days: {} };
}

export function normalizeHydration(raw, todayIso) {
  const today = parseIsoDate(todayIso);
  const earliest = toIsoDate(addDays(today, -WATER_HISTORY_DAYS));
  const latest = toIsoDate(addDays(today, FUTURE_TOLERANCE_DAYS));
  const days = {};
  const rawDays = raw?.days && typeof raw.days === "object" ? raw.days : {};
  for (const [date, ml] of Object.entries(rawDays)) {
    if (isIsoDate(date) && date >= earliest && date <= latest && isValidDayAmount(ml)) days[date] = ml;
  }
  return { goalMl: isValidWaterGoal(raw?.goalMl) ? raw.goalMl : null, days };
}

export function waterOn(hydration, isoDate) {
  return hydration.days[isoDate] ?? 0;
}

/** Adds (or with a negative amount removes) water for a day, clamped to 0…10 l. */
export function withWaterAdded(hydration, isoDate, ml) {
  const next = Math.min(WATER_DAY_MAX_ML, Math.max(0, waterOn(hydration, isoDate) + ml));
  const days = { ...hydration.days };
  if (next > 0) days[isoDate] = next;
  else delete days[isoDate];
  return { ...hydration, days };
}

export function parseWaterGoal(text) {
  const trimmed = String(text ?? "").trim().replace(/\s|\./g, "");
  if (trimmed === "") return { value: null };
  const ml = /^\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN;
  if (!isValidWaterGoal(ml)) return { error: `Gib ein Tagesziel zwischen ${WATER_GOAL_MIN_ML} und ${WATER_GOAL_MAX_ML.toLocaleString("de-DE")} ml ein.` };
  return { value: ml };
}
