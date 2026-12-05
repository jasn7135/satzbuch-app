import "./helpers/browser-env.js";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

const { state } = await import("../src/app/state.js");
const { dailyNutritionTotalsBetween } = await import("../src/model/nutrition-log.js");
const { compactNutritionEntries, normalizeNutrition } = await import("../src/model/nutrition.js");

function entry(id, date, kcal, protein = 0) {
  return { id, date, time: "12:00", name: "Test", grams: null, kcal, protein, carbs: 0, fat: 0 };
}

test("daily totals add up all entries of a day and keep empty days", () => {
  state.nutrition = {
    goals: { kcal: null, protein: null },
    entries: [entry("a", "2026-11-01", 500, 20), entry("b", "2026-11-01", 300, 10.5), entry("c", "2026-11-03", 700)],
  };
  const days = dailyNutritionTotalsBetween("2026-11-01", "2026-11-03");
  assert.deepEqual(days.map((day) => [day.date, day.hasEntries, day.kcal, day.protein]), [
    ["2026-11-01", true, 800, 30.5],
    ["2026-11-02", false, 0, 0],
    ["2026-11-03", true, 700, 0],
  ]);
});

test("entries outside the range are ignored", () => {
  state.nutrition = { goals: { kcal: null, protein: null }, entries: [entry("a", "2026-10-31", 999), entry("b", "2026-11-02", 100)] };
  const days = dailyNutritionTotalsBetween("2026-11-01", "2026-11-02");
  assert.deepEqual(days.map((day) => day.kcal), [0, 100]);
});

describe("compactNutritionEntries", () => {
  const food = (date, time, kcal, protein = 10) => ({ id: `e-${date}-${time.replace(":", "")}`, date, time, name: "Quark", grams: 100, kcal, protein, carbs: 5, fat: 1 });

  test("folds the oldest days into daily totals instead of dropping them", () => {
    const entries = [food("2026-01-01", "08:00", 300), food("2026-01-01", "12:00", 3000), food("2026-01-01", "19:00", 2500), food("2026-01-02", "08:00", 400), food("2026-01-03", "08:00", 500), food("2026-01-03", "09:00", 100)];
    const compacted = compactNutritionEntries(entries, 4);
    assert.equal(compacted.length, 4);
    assert.deepEqual(compacted[0], { id: "total-2026-01-01", date: "2026-01-01", time: "12:00", name: "", grams: null, kcal: 5800, protein: 30, carbs: 15, fat: 3, isDayTotal: true });
    assert.deepEqual(compacted.slice(1), entries.slice(3));
  });

  test("daily totals above the single-entry limit survive normalizing", () => {
    const compacted = compactNutritionEntries([food("2026-01-01", "08:00", 4000), food("2026-01-01", "12:00", 4000), food("2026-01-02", "08:00", 1)], 2);
    const normalized = normalizeNutrition({ entries: compacted }).entries;
    assert.deepEqual(normalized, compacted);
    assert.equal(normalizeNutrition({ entries: [{ ...compacted[0], kcal: 10 ** 9 }] }).entries.length, 0);
  });

  test("leaves short logs untouched", () => {
    const entries = [food("2026-01-01", "08:00", 300)];
    assert.equal(compactNutritionEntries(entries, 10), entries);
  });
});

test("entries without a string id are dropped instead of getting the id 'undefined'", () => {
  const valid = { id: "a1", date: "2026-01-01", time: "08:00", name: "Quark", grams: 100, kcal: 100, protein: 10, carbs: 5, fat: 1 };
  const withoutId = { ...valid, id: undefined };
  assert.deepEqual(normalizeNutrition({ entries: [withoutId, { ...valid, id: 12345 }, valid] }).entries.map((entry) => entry.id), ["a1"]);
  assert.equal("planItemId" in normalizeNutrition({ entries: [valid] }).entries[0], false);
});
