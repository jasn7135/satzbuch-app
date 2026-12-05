import "./helpers/browser-env.js";
import assert from "node:assert/strict";
import { test } from "node:test";

const { activateLanguage } = await import("../src/i18n/i18n.js");
activateLanguage("en");
const { nextPlannedDay, normalizePlan } = await import("../src/model/plan.js");

function planWith(day) {
  return { days: [day] };
}

test("library exercise names follow the language unless the user renamed them", () => {
  const plan = normalizePlan(planWith({ name: "", exercises: [
    { id: "a", name: "Bankdrücken", libraryId: "bench-press" },
    { id: "b", name: "Mein Bankdrücken", libraryId: "bench-press" },
    { id: "c", name: "Bankdrücken" },
  ] }));
  assert.deepEqual(plan.days[0].exercises.map((exercise) => exercise.name), ["Bench Press", "Mein Bankdrücken", "Bankdrücken"]);
});

test("sample plan day names follow the language, own day names stay", () => {
  assert.equal(normalizePlan(planWith({ name: "Beine", exercises: [] })).days[0].name, "Legs");
  assert.equal(normalizePlan(planWith({ name: "Benen", exercises: [] })).days[0].name, "Legs");
  assert.equal(normalizePlan(planWith({ name: "Beine & Po", exercises: [] })).days[0].name, "Beine & Po");
});

test("nextPlannedDay wraps around the week and ignores empty plans", () => {
  const plan = { days: Array.from({ length: 7 }, (_, index) => ({ name: "", exercises: index === 0 || index === 3 ? [{ id: "e", name: "Squat" }] : [] })) };
  assert.equal(nextPlannedDay(plan, 0), 3);
  assert.equal(nextPlannedDay(plan, 5), 0);
  assert.equal(nextPlannedDay(plan, 3), 0);
  assert.equal(nextPlannedDay({ days: plan.days.map((day) => ({ ...day, exercises: [] })) }, 2), null);
});
