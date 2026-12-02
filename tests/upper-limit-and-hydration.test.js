import assert from "node:assert/strict";
import { describe, test } from "node:test";
import "./helpers/german.js";
import { normalizeHydration, parseWaterGoal, waterOn, withWaterAdded } from "../src/model/hydration.js";
import { upperLimitCheck } from "../src/model/upper-limit.js";

function item(nutrient, amount, unit, times = ["morning"]) {
  return { nutrient, dose: { amount, unit }, times };
}

describe("EFSA upper limit check", () => {
  test("vitamin D in IU is converted with 40 IU per µg", () => {
    assert.deepEqual(upperLimitCheck(item("vitaminD", 4000, "iu")), {
      nutrientLabel: "Vitamin D", limitAmount: 100, limitUnit: "ug", dailyAmount: 100, isAbove: false, appliesToSupplementsOnly: false,
    });
    assert.equal(upperLimitCheck(item("vitaminD", 5000, "iu")).isAbove, true);
  });

  test("several intakes per day are added up", () => {
    assert.equal(upperLimitCheck(item("zinc", 15, "mg", ["morning", "evening"])).isAbove, true);
  });

  test("the magnesium limit is flagged as applying to supplements only", () => {
    const check = upperLimitCheck(item("magnesium", 0.3, "g"));
    assert.equal(check, null, "grams are not converted to avoid guessing");
    assert.equal(upperLimitCheck(item("magnesium", 300, "mg")).appliesToSupplementsOnly, true);
  });

  test("no check without a nutrient, without a UL, or for countable units", () => {
    assert.equal(upperLimitCheck(item("", 1000, "mg")), null);
    assert.equal(upperLimitCheck(item("vitaminC", 1000, "mg")), null);
    assert.equal(upperLimitCheck(item("vitaminD", 1, "capsule")), null);
  });
});

describe("water", () => {
  const empty = { goalMl: null, days: {} };

  test("adding and removing water is clamped between 0 and 10 litres", () => {
    const one = withWaterAdded(empty, "2026-12-01", 250);
    assert.equal(waterOn(one, "2026-12-01"), 250);
    assert.deepEqual(withWaterAdded(one, "2026-12-01", -500).days, {});
    assert.equal(waterOn(withWaterAdded(one, "2026-12-01", 20000), "2026-12-01"), 10000);
  });

  test("goal input accepts plain or grouped numbers in range", () => {
    assert.deepEqual(parseWaterGoal("2.500"), { value: 2500 });
    assert.deepEqual(parseWaterGoal(""), { value: null });
    assert.ok(parseWaterGoal("300").error);
    assert.ok(parseWaterGoal("2,5 l").error);
  });

  test("stored water data is cleaned", () => {
    const hydration = normalizeHydration({ goalMl: 99999, days: { "2026-11-30": 750, "2026-11-31": 100, "2026-12-01": -5, "2026-11-29": 1.5 } }, "2026-12-01");
    assert.deepEqual(hydration, { goalMl: null, days: { "2026-11-30": 750 } });
  });
});
