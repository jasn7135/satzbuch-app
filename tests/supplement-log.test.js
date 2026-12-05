import assert from "node:assert/strict";
import { describe, test } from "node:test";
import "./helpers/german.js";
import {
  dueIntakesOn,
  intakeCalendar,
  normalizeIntakes,
  overallStreak,
  stockStatus,
  stockUnitLabel,
  supplementStreak,
  toggleIntake,
  weeklyIntakeTrend,
  withoutSupplementHistory,
} from "../src/model/supplement-log.js";
import { normalizeSupplement, withScheduleHistory } from "../src/model/supplements.js";

const TODAY = "2026-12-01";

function supplement(overrides = {}) {
  return {
    id: "s1",
    name: "Magnesium",
    category: "mineral",
    brand: "",
    dose: { amount: 300, unit: "mg" },
    times: ["evening"],
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    note: "",
    stock: null,
    nutrient: "",
    createdOn: "2026-11-01",
    ...overrides,
  };
}

function novemberDays(first, last) {
  return Array.from({ length: last - first + 1 }, (_, offset) => `2026-11-${String(first + offset).padStart(2, "0")}`);
}

function takenOn(dates, id = "s1", times = ["evening"]) {
  return Object.fromEntries(dates.map((date) => [date, { [id]: times }]));
}

describe("ticking off intakes", () => {
  test("a tap marks the intake as taken and a second tap undoes it", () => {
    const items = [supplement()];
    const first = toggleIntake({ items, intakes: {} }, TODAY, "s1", "evening");
    assert.equal(first.isTaken, true);
    assert.deepEqual(first.intakes, { [TODAY]: { s1: ["evening"] } });
    const second = toggleIntake(first, TODAY, "s1", "evening");
    assert.equal(second.isTaken, false);
    assert.deepEqual(second.intakes, {});
  });

  test("an intake time that is not planned for the supplement is ignored", () => {
    const result = toggleIntake({ items: [supplement()], intakes: {} }, TODAY, "s1", "morning");
    assert.equal(result.isChanged, false);
  });

  test("countable doses reduce the stock by the dose, other units by one serving", () => {
    const capsules = supplement({ dose: { amount: 2, unit: "capsule" }, stock: { packageSize: 60, remaining: 10 } });
    assert.equal(toggleIntake({ items: [capsules], intakes: {} }, TODAY, "s1", "evening").items[0].stock.remaining, 8);
    const milligrams = supplement({ stock: { packageSize: 90, remaining: 10 } });
    assert.equal(toggleIntake({ items: [milligrams], intakes: {} }, TODAY, "s1", "evening").items[0].stock.remaining, 9);
    assert.equal(stockUnitLabel(capsules), "Kapseln");
    assert.equal(stockUnitLabel(milligrams), "Portionen");
  });

  test("undoing an intake gives the dose back, the stock never drops below zero", () => {
    const item = supplement({ dose: { amount: 5, unit: "g" }, stock: { packageSize: 500, remaining: 3 } });
    const taken = toggleIntake({ items: [item], intakes: {} }, TODAY, "s1", "evening");
    assert.equal(taken.items[0].stock.remaining, 0);
    assert.equal(toggleIntake(taken, TODAY, "s1", "evening").items[0].stock.remaining, 5);
  });

  test("due intakes are ordered by time of day", () => {
    const items = [supplement({ id: "a", name: "Zink", times: ["evening"] }), supplement({ id: "b", name: "Vitamin D", times: ["morning", "bedtime"] })];
    assert.deepEqual(dueIntakesOn(items, TODAY).map(({ item, time }) => `${item.id}:${time}`), ["b:morning", "a:evening", "b:bedtime"]);
  });

  test("supplements are not due before they were added or on unplanned weekdays", () => {
    assert.equal(dueIntakesOn([supplement({ createdOn: "2026-12-02" })], TODAY).length, 0);
    assert.equal(dueIntakesOn([supplement({ weekdays: [0] })], TODAY).length, 0, "1 Dec 2026 is a Tuesday");
  });
});

describe("streaks", () => {
  test("consecutive taken days count, and an unfinished today does not break the streak", () => {
    const intakes = takenOn(["2026-11-28", "2026-11-29", "2026-11-30"]);
    assert.deepEqual(supplementStreak(supplement(), intakes, TODAY), { current: 3, best: 3 });
  });

  test("taking today's dose increases the streak", () => {
    const intakes = takenOn(["2026-11-29", "2026-11-30", TODAY]);
    assert.equal(supplementStreak(supplement(), intakes, TODAY).current, 3);
  });

  test("a missed scheduled day resets the current streak but keeps the best", () => {
    const intakes = takenOn([...novemberDays(10, 16), ...novemberDays(28, 30)]);
    assert.deepEqual(supplementStreak(supplement({ createdOn: "2026-11-10" }), intakes, TODAY), { current: 3, best: 7 });
  });

  test("days on which the supplement is not planned are skipped, not counted as missed", () => {
    const mondaysAndFridays = supplement({ weekdays: [0, 4] });
    const intakes = takenOn(["2026-11-20", "2026-11-23", "2026-11-27", "2026-11-30"]);
    assert.equal(supplementStreak(mondaysAndFridays, intakes, TODAY).current, 4);
  });

  test("a day with several intake times only counts when all of them were taken", () => {
    const twice = supplement({ times: ["morning", "evening"] });
    const intakes = { "2026-11-29": { s1: ["morning", "evening"] }, "2026-11-30": { s1: ["morning"] } };
    assert.equal(supplementStreak(twice, intakes, TODAY).current, 0);
  });

  test("the overall streak needs every due supplement of a day", () => {
    const items = [supplement({ id: "a" }), supplement({ id: "b" })];
    const intakes = {
      "2026-11-29": { a: ["evening"], b: ["evening"] },
      "2026-11-30": { a: ["evening"], b: ["evening"] },
      "2026-11-28": { a: ["evening"] },
    };
    assert.equal(overallStreak(items, intakes, TODAY).current, 2);
    assert.deepEqual(overallStreak([], {}, TODAY), { current: 0, best: 0 });
  });
});

describe("stock warnings", () => {
  test("no tracking, plenty, low and empty are told apart", () => {
    assert.equal(stockStatus(supplement()).status, "none");
    assert.deepEqual(stockStatus(supplement({ stock: { packageSize: 90, remaining: 30 } })), { status: "ok", daysLeft: 30 });
    assert.deepEqual(stockStatus(supplement({ stock: { packageSize: 90, remaining: 7 } })), { status: "low", daysLeft: 7 });
    assert.deepEqual(stockStatus(supplement({ dose: { amount: 2, unit: "capsule" }, stock: { packageSize: 60, remaining: 1 } })), { status: "empty", daysLeft: 0 });
  });

  test("days left account for several intakes per day and fewer weekdays", () => {
    const twiceDaily = supplement({ times: ["morning", "evening"], stock: { packageSize: 60, remaining: 20 } });
    assert.equal(stockStatus(twiceDaily).daysLeft, 10);
    const weekdaysOnly = supplement({ weekdays: [0, 1, 2, 3, 4], stock: { packageSize: 60, remaining: 20 } });
    assert.equal(stockStatus(weekdaysOnly).daysLeft, 28);
  });
});

describe("history", () => {
  test("the calendar spans full weeks, marks the future and levels by completion", () => {
    const items = [supplement({ times: ["morning", "evening"], createdOn: "2026-11-30" })];
    const cells = intakeCalendar(items, { "2026-11-30": { s1: ["morning", "evening"] }, [TODAY]: { s1: ["morning"] } }, TODAY, 2);
    assert.equal(cells.length, 14);
    assert.equal(cells[0].date, "2026-11-23");
    const byDate = Object.fromEntries(cells.map((cell) => [cell.date, cell]));
    assert.equal(byDate["2026-11-29"].kind, "off");
    assert.equal(byDate["2026-11-30"].level, 4);
    assert.equal(byDate[TODAY].level, 2);
    assert.equal(byDate["2026-12-02"].kind, "future");
  });

  test("stored intake history is cleaned: unknown supplements, bad dates and old days are dropped", () => {
    const items = [supplement()];
    const intakes = normalizeIntakes({
      "2026-11-30": { s1: ["evening", "evening", "dinner"], ghost: ["evening"] },
      "2024-01-01": { s1: ["evening"] },
      "2026-13-01": { s1: ["evening"] },
      "2026-12-24": { s1: ["evening"] },
    }, items, TODAY);
    assert.deepEqual(intakes, { "2026-11-30": { s1: ["evening"] } });
  });

  test("check-offs a day or two ahead survive a clock or time zone change", () => {
    const intakes = normalizeIntakes({ "2026-12-02": { s1: ["evening"] } }, [supplement()], TODAY);
    assert.deepEqual(intakes, { "2026-12-02": { s1: ["evening"] } });
  });

  test("deleting a supplement removes its whole history and nothing else", () => {
    const intakes = { "2026-11-30": { a: ["evening"], b: ["evening"] }, "2026-11-29": { a: ["evening"] } };
    assert.deepEqual(withoutSupplementHistory(intakes, "a"), { "2026-11-30": { b: ["evening"] } });
  });
});

describe("weekly trend", () => {
  test("compares the last seven full days with the seven days before", () => {
    const item = supplement({ createdOn: "2026-11-01" });
    const lastWeek = ["2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30"];
    const weekBefore = ["2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20"];
    const trend = weeklyIntakeTrend([item], takenOn([...lastWeek, ...weekBefore, TODAY]), TODAY);
    assert.equal(trend.current, 1);
    assert.equal(trend.previous, 4 / 7);
    assert.equal(trend.change, 1 - 4 / 7);
  });

  test("there is no trend without anything due, and no change without a previous week", () => {
    assert.equal(weeklyIntakeTrend([supplement({ createdOn: TODAY })], {}, TODAY), null);
    const trend = weeklyIntakeTrend([supplement({ createdOn: "2026-11-28" })], takenOn(["2026-11-28"]), TODAY);
    assert.equal(trend.current, 1 / 3);
    assert.equal(trend.previous, null);
    assert.equal(trend.change, null);
  });
});

describe("schedule changes", () => {
  test("adding a time does not break the streak of days before the change", () => {
    const before = supplement();
    const after = withScheduleHistory(before, { ...before, times: ["morning", "evening"] }, TODAY);
    assert.deepEqual(after.pastSchedules, [{ until: "2026-11-30", times: ["evening"], weekdays: [0, 1, 2, 3, 4, 5, 6] }]);
    const intakes = takenOn(novemberDays(1, 30));
    assert.equal(supplementStreak(before, intakes, TODAY).current, 30);
    assert.equal(supplementStreak(after, intakes, TODAY).current, 30);
    assert.deepEqual(dueIntakesOn([after], "2026-11-30").map(({ time }) => time), ["evening"]);
    assert.deepEqual(dueIntakesOn([after], TODAY).map(({ time }) => time), ["morning", "evening"]);
  });

  test("a second edit on the same day keeps the schedule from before the first", () => {
    const original = supplement();
    const first = withScheduleHistory(original, { ...original, times: ["morning"] }, TODAY);
    const second = withScheduleHistory(first, { ...first, times: ["noon"] }, TODAY);
    assert.deepEqual(second.pastSchedules.map(({ times }) => times), [["evening"]]);
  });

  test("other edits and supplements created today need no history", () => {
    const original = supplement();
    assert.deepEqual(withScheduleHistory(original, { ...original, name: "Zink" }, TODAY).pastSchedules, []);
    const fresh = supplement({ createdOn: TODAY });
    assert.deepEqual(withScheduleHistory(fresh, { ...fresh, times: ["morning"] }, TODAY).pastSchedules, []);
  });

  test("intakes of a past day can only be toggled for the times due back then", () => {
    const after = withScheduleHistory(supplement(), { ...supplement(), times: ["morning"] }, TODAY);
    assert.equal(toggleIntake({ items: [after], intakes: {} }, "2026-11-20", "s1", "morning").isChanged, false);
    assert.equal(toggleIntake({ items: [after], intakes: {} }, "2026-11-20", "s1", "evening").isChanged, true);
  });
});

describe("normalizeSupplement past schedules", () => {
  test("keeps valid entries in date order and drops broken ones", () => {
    const item = normalizeSupplement({ ...supplement(), pastSchedules: [
      { until: "2026-11-20", times: ["noon"], weekdays: [1] },
      { until: "kaputt", times: ["noon"], weekdays: [1] },
      { until: "2026-11-10", times: ["morning", "unknown"], weekdays: [0, 9] },
      { until: "2026-11-15", times: [], weekdays: [1] },
    ] });
    assert.deepEqual(item.pastSchedules, [{ until: "2026-11-10", times: ["morning"], weekdays: [0] }, { until: "2026-11-20", times: ["noon"], weekdays: [1] }]);
    assert.deepEqual(normalizeSupplement(supplement()).pastSchedules, []);
  });
});
