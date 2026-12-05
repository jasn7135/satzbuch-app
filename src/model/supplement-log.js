// @ts-check
import { currentLocale, t } from "../i18n/i18n.js";
import { doseUnit, INTAKE_TIMES, MAX_STOCK_AMOUNT } from "./supplements.js";
import { addDays, isIsoDate, parseIsoDate, toIsoDate, weekdayIndex } from "../utils/dates.js";
import { isSafeKey } from "../utils/ids.js";

const INTAKE_HISTORY_DAYS = 400;
const FUTURE_TOLERANCE_DAYS = 2;
const LOW_STOCK_DAYS = 7;
const STOCK_DECIMALS = 1000;

function shiftIso(isoDate, days) {
  return toIsoDate(addDays(parseIsoDate(isoDate), days));
}

function timeRank(time) {
  return INTAKE_TIMES.findIndex((option) => option.value === time);
}

function isIntakeTime(value) {
  return timeRank(value) !== -1;
}

/**
 * Keeps only well-formed entries for known supplements within the history window.
 * @param {unknown} rawIntakes
 * @param {Supplement[]} items
 * @param {IsoDate} todayIso
 * @returns {SupplementIntakes}
 */
export function normalizeIntakes(rawIntakes, items, todayIso) {
  if (!rawIntakes || typeof rawIntakes !== "object" || Array.isArray(rawIntakes)) return {};
  const knownIds = new Set(items.map((item) => item.id));
  const earliest = shiftIso(todayIso, -INTAKE_HISTORY_DAYS);
  const latest = shiftIso(todayIso, FUTURE_TOLERANCE_DAYS);
  const intakes = {};
  for (const [date, byId] of Object.entries(rawIntakes)) {
    if (!isIsoDate(date) || date < earliest || date > latest || !byId || typeof byId !== "object") continue;
    const day = {};
    for (const [id, times] of Object.entries(byId)) {
      if (!isSafeKey(id) || !knownIds.has(id) || !Array.isArray(times)) continue;
      const valid = [...new Set(times.filter(isIntakeTime))].sort((first, second) => timeRank(first) - timeRank(second));
      if (valid.length) day[id] = valid;
    }
    if (Object.keys(day).length) intakes[date] = day;
  }
  return intakes;
}

/**
 * The times and weekdays that applied on a day: an earlier schedule, or the current one.
 * @param {Supplement} item
 * @param {IsoDate} isoDate
 * @returns {SupplementSchedule}
 */
function scheduleOn(item, isoDate) {
  return item.pastSchedules?.find((schedule) => isoDate <= schedule.until) ?? item;
}

/**
 * @param {Supplement} item
 * @param {IsoDate} isoDate
 * @returns {IntakeTime[]}
 */
function timesDueOn(item, isoDate) {
  if (isoDate < item.createdOn) return [];
  const schedule = scheduleOn(item, isoDate);
  return schedule.weekdays.includes(weekdayIndex(parseIsoDate(isoDate))) ? schedule.times : [];
}

function isScheduledOn(item, isoDate) {
  return timesDueOn(item, isoDate).length > 0;
}

function takenTimes(intakes, isoDate, supplementId) {
  return intakes[isoDate]?.[supplementId] ?? [];
}

export function isIntakeTaken(intakes, isoDate, supplementId, time) {
  return takenTimes(intakes, isoDate, supplementId).includes(time);
}

/**
 * All intakes due on a day, ordered by time of day and then by name.
 * @param {Supplement[]} items
 * @param {IsoDate} isoDate
 * @returns {{ item: Supplement, time: IntakeTime }[]}
 */
export function dueIntakesOn(items, isoDate) {
  return items
    .flatMap((item) => timesDueOn(item, isoDate).map((time) => ({ item, time })))
    .sort((first, second) => timeRank(first.time) - timeRank(second.time) || first.item.name.localeCompare(second.item.name, currentLocale()));
}

/**
 * @param {Supplement[]} items
 * @param {SupplementIntakes} intakes
 * @param {IsoDate} isoDate
 * @returns {{ due: number, taken: number }}
 */
export function dayProgress(items, intakes, isoDate) {
  const due = dueIntakesOn(items, isoDate);
  const taken = due.filter(({ item, time }) => isIntakeTaken(intakes, isoDate, item.id, time)).length;
  return { due: due.length, taken };
}

function consumptionPerIntake(item) {
  return doseUnit(item.dose.unit)?.isCountable ? item.dose.amount : 1;
}

/** The unit the stock is counted in: the dose unit for countable doses, otherwise servings. */
export function stockUnitLabel(item) {
  const unit = doseUnit(item.dose.unit);
  return unit?.isCountable ? unit.label : t("supplement.servings");
}

function adjustedStock(stock, change) {
  if (!stock) return null;
  const remaining = Math.min(MAX_STOCK_AMOUNT, Math.max(0, stock.remaining + change));
  return { ...stock, remaining: Math.round(remaining * STOCK_DECIMALS) / STOCK_DECIMALS };
}

function withTimes(intakes, isoDate, supplementId, times) {
  const day = { ...(intakes[isoDate] ?? {}) };
  if (times.length) day[supplementId] = times;
  else delete day[supplementId];
  const next = { ...intakes };
  if (Object.keys(day).length) next[isoDate] = day;
  else delete next[isoDate];
  return next;
}

/**
 * Marks one intake as taken or not taken and moves the stock by one dose.
 * Returns the new `{ items, intakes }` and whether the intake is now taken.
 * @param {{ items: Supplement[], intakes: SupplementIntakes }} log
 * @param {IsoDate} isoDate
 * @param {string} supplementId
 * @param {IntakeTime} time
 */
export function toggleIntake({ items, intakes }, isoDate, supplementId, time) {
  const item = items.find((candidate) => candidate.id === supplementId);
  if (!item || !timesDueOn(item, isoDate).includes(time)) return { items, intakes, isTaken: false, isChanged: false };
  const current = takenTimes(intakes, isoDate, supplementId);
  const isTaken = !current.includes(time);
  const times = isTaken ? [...current, time].sort((first, second) => timeRank(first) - timeRank(second)) : current.filter((value) => value !== time);
  const change = (isTaken ? -1 : 1) * consumptionPerIntake(item);
  const nextItems = items.map((candidate) => (candidate.id === supplementId ? { ...candidate, stock: adjustedStock(candidate.stock, change) } : candidate));
  return { items: nextItems, intakes: withTimes(intakes, isoDate, supplementId, times), isTaken, isChanged: true };
}

function averageDailyUse(item) {
  return (consumptionPerIntake(item) * item.times.length * item.weekdays.length) / 7;
}

/**
 * `none` without stock tracking, `empty` if not even one dose is left, `low` for at most a week left.
 * @param {Supplement} item
 */
export function stockStatus(item) {
  if (!item.stock) return { status: "none", daysLeft: null };
  if (item.stock.remaining < consumptionPerIntake(item)) return { status: "empty", daysLeft: 0 };
  const daysLeft = Math.floor(item.stock.remaining / averageDailyUse(item));
  return { status: daysLeft <= LOW_STOCK_DAYS ? "low" : "ok", daysLeft };
}

function isDayComplete(item, intakes, isoDate) {
  const taken = takenTimes(intakes, isoDate, item.id);
  return timesDueOn(item, isoDate).every((time) => taken.includes(time));
}

function firstCountedDay(earliestIso, todayIso) {
  const limit = shiftIso(todayIso, -INTAKE_HISTORY_DAYS);
  return earliestIso > limit ? earliestIso : limit;
}

function streakOverDays(startIso, todayIso, isDue, isComplete) {
  let current = 0;
  let best = 0;
  for (let date = startIso; date <= todayIso; date = shiftIso(date, 1)) {
    if (!isDue(date)) continue;
    if (isComplete(date)) {
      current += 1;
      best = Math.max(best, current);
    } else if (date !== todayIso) {
      current = 0;
    }
  }
  return { current, best };
}

/**
 * @param {Supplement} item
 * @param {SupplementIntakes} intakes
 * @param {IsoDate} todayIso
 * @returns {{ current: number, best: number }}
 */
export function supplementStreak(item, intakes, todayIso) {
  return streakOverDays(
    firstCountedDay(item.createdOn, todayIso),
    todayIso,
    (date) => isScheduledOn(item, date),
    (date) => isDayComplete(item, intakes, date),
  );
}

/**
 * Days in a row on which every due intake was taken. Days without anything due are skipped.
 * @param {Supplement[]} items
 * @param {SupplementIntakes} intakes
 * @param {IsoDate} todayIso
 * @returns {{ current: number, best: number }}
 */
export function overallStreak(items, intakes, todayIso) {
  if (items.length === 0) return { current: 0, best: 0 };
  const earliest = items.reduce((first, item) => (item.createdOn < first ? item.createdOn : first), todayIso);
  return streakOverDays(
    firstCountedDay(earliest, todayIso),
    todayIso,
    (date) => dueIntakesOn(items, date).length > 0,
    (date) => {
      const progress = dayProgress(items, intakes, date);
      return progress.taken === progress.due;
    },
  );
}

function completionLevel(taken, due) {
  if (taken === 0) return 0;
  if (taken === due) return 4;
  const share = taken / due;
  return share < 1 / 3 ? 1 : share < 2 / 3 ? 2 : 3;
}

/**
 * Calendar cells for the last `weeks` weeks (Monday to Sunday, column by column).
 * `kind` is `future`, `off` (nothing due) or `day` with a completion `level` from 0 to 4.
 * Pass `item` for a single supplement, leave it out for all of them.
 */
export function intakeCalendar(items, intakes, todayIso, weeks, item = null) {
  const today = parseIsoDate(todayIso);
  const start = addDays(today, -weekdayIndex(today) - (weeks - 1) * 7);
  const tracked = item ? [item] : items;
  return Array.from({ length: weeks * 7 }, (_, offset) => {
    const date = toIsoDate(addDays(start, offset));
    if (date > todayIso) return { date, kind: "future", level: 0, due: 0, taken: 0 };
    const { due, taken } = dayProgress(tracked, intakes, date);
    if (due === 0) return { date, kind: "off", level: 0, due, taken };
    return { date, kind: "day", level: completionLevel(taken, due), due, taken };
  });
}

function completionBetween(items, intakes, firstIso, lastIso) {
  let due = 0;
  let taken = 0;
  for (let date = firstIso; date <= lastIso; date = shiftIso(date, 1)) {
    const progress = dayProgress(items, intakes, date);
    due += progress.due;
    taken += progress.taken;
  }
  return due === 0 ? null : taken / due;
}

/**
 * Share of due intakes taken in the last seven full days and the seven days before,
 * like a weekly trend. Today is left out because it is not over yet.
 */
export function weeklyIntakeTrend(items, intakes, todayIso) {
  const current = completionBetween(items, intakes, shiftIso(todayIso, -7), shiftIso(todayIso, -1));
  const previous = completionBetween(items, intakes, shiftIso(todayIso, -14), shiftIso(todayIso, -8));
  if (current === null) return null;
  return { current, previous, change: previous === null ? null : current - previous };
}

/**
 * Drops all history of one supplement, used when it is deleted.
 * @param {SupplementIntakes} intakes
 * @param {string} supplementId
 * @returns {SupplementIntakes}
 */
export function withoutSupplementHistory(intakes, supplementId) {
  const next = {};
  for (const [date, byId] of Object.entries(intakes)) {
    const rest = { ...byId };
    delete rest[supplementId];
    if (Object.keys(rest).length) next[date] = rest;
  }
  return next;
}
