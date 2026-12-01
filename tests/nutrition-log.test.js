import "./helpers/browser-env.js";
import assert from "node:assert/strict";
import { test } from "node:test";

const { state } = await import("../src/app/state.js");
const { dailyNutritionTotalsBetween } = await import("../src/model/nutrition-log.js");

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
