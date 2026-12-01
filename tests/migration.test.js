import "./helpers/browser-env.js";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

await import("../src/app/state.js");
const { migrateAppData, SCHEMA_VERSION } = await import("../src/model/migrations.js");
const { normalizeAppData } = await import("../src/model/app-data.js");

const VERSION_1_DATA = {
  plan: { days: [{ name: "Push", exercises: [{ id: "e1", name: "Bankdrücken", libraryId: "bench-press" }] }, {}, {}, {}, {}, {}, {}] },
  customExercises: [],
  profile: { name: "Alex", birthDate: "1995-05-05", weightLog: [{ date: "2026-11-20", kg: 80.5 }] },
  sessions: [{ id: "2026-11-30_0", date: "2026-11-30", day: 0, exercises: { e1: { name: "Bankdrücken", sets: [{ kg: 80, reps: 8 }] } } }],
  nutrition: { goals: { kcal: 2400, protein: 150 }, entries: [{ id: "n1", date: "2026-11-30", time: "12:00", name: "Reis", kcal: 600 }] },
  mealPlan: { days: [] },
  customFoods: [],
};

describe("migrating stored data", () => {
  test("version 1 data (without a version field) gains empty supplements and water", () => {
    const { data, isFromNewerVersion } = migrateAppData(VERSION_1_DATA);
    assert.equal(isFromNewerVersion, false);
    assert.equal(data.schemaVersion, SCHEMA_VERSION);
    assert.deepEqual(data.supplements, { items: [], intakes: {} });
    assert.deepEqual(data.hydration, { goalMl: null, days: {} });
  });

  test("no existing training, nutrition or profile data is lost on the way", () => {
    const normalized = normalizeAppData(migrateAppData(VERSION_1_DATA).data, "2026-12-01");
    assert.equal(normalized.plan.days[0].name, "Push");
    assert.equal(normalized.sessions.length, 1);
    assert.deepEqual(normalized.sessions[0].exercises.e1.sets, [{ kg: 80, reps: 8 }]);
    assert.equal(normalized.nutrition.entries[0].kcal, 600);
    assert.equal(normalized.nutrition.goals.kcal, 2400);
    assert.equal(normalized.profile.name, "Alex");
    assert.equal(normalized.profile.bodyWeight, 80.5);
  });

  test("current data passes through without being reset", () => {
    const current = {
      ...VERSION_1_DATA,
      schemaVersion: SCHEMA_VERSION,
      supplements: {
        items: [{ id: "s1", name: "Zink", category: "mineral", brand: "", dose: { amount: 10, unit: "mg" }, times: ["evening"], weekdays: [0, 1, 2, 3, 4, 5, 6], note: "", stock: null, nutrient: "zinc", createdOn: "2026-11-01" }],
        intakes: { "2026-11-30": { s1: ["evening"] } },
      },
      hydration: { goalMl: 2500, days: { "2026-11-30": 1500 } },
    };
    const normalized = normalizeAppData(migrateAppData(current).data, "2026-12-01");
    assert.equal(normalized.supplements.items[0].name, "Zink");
    assert.deepEqual(normalized.supplements.intakes, { "2026-11-30": { s1: ["evening"] } });
    assert.equal(normalized.hydration.goalMl, 2500);
  });

  test("data from a newer app version is flagged and left untouched", () => {
    const newer = { ...VERSION_1_DATA, schemaVersion: SCHEMA_VERSION + 1, somethingNew: [1, 2, 3] };
    const result = migrateAppData(newer);
    assert.equal(result.isFromNewerVersion, true);
    assert.equal(result.data, newer);
  });

  test("garbage in storage still yields a usable empty data set", () => {
    const normalized = normalizeAppData(migrateAppData({ supplements: "nope", hydration: 5 }).data, "2026-12-01");
    assert.deepEqual(normalized.supplements, { items: [], intakes: {} });
    assert.deepEqual(normalized.hydration, { goalMl: null, days: {} });
  });
});
