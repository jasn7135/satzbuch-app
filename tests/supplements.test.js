import assert from "node:assert/strict";
import { describe, test } from "node:test";
import "./helpers/german.js";
import { normalizeSupplement, normalizeSupplements, validateSupplementDraft } from "../src/model/supplements.js";

const validDraft = {
  name: "  Vitamin   D3 ",
  category: "vitamin",
  brand: "",
  amount: "1000",
  unit: "iu",
  times: ["morning"],
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  note: "",
  tracksStock: false,
  nutrient: "vitaminD",
};

describe("validating the supplement form", () => {
  test("a complete form becomes a clean supplement with trimmed name", () => {
    const result = validateSupplementDraft(validDraft);
    assert.deepEqual(result.value, {
      name: "Vitamin D3",
      category: "vitamin",
      brand: "",
      dose: { amount: 1000, unit: "iu" },
      times: ["morning"],
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      note: "",
      stock: null,
      nutrient: "vitaminD",
    });
  });

  test("German decimal commas are accepted", () => {
    assert.equal(validateSupplementDraft({ ...validDraft, amount: "2,5", unit: "g" }).value.dose.amount, 2.5);
  });

  test("German thousands separators are read as grouping, not as decimals", () => {
    assert.equal(validateSupplementDraft({ ...validDraft, amount: "1.000" }).value.dose.amount, 1000);
    assert.equal(validateSupplementDraft({ ...validDraft, amount: "20.000" }).value.dose.amount, 20000);
    assert.equal(validateSupplementDraft({ ...validDraft, amount: "1.5", unit: "g" }).value.dose.amount, 1.5);
  });

  test("each missing or invalid field gets its own message", () => {
    const { errors } = validateSupplementDraft({ ...validDraft, name: "   ", category: "candy", amount: "", times: [], weekdays: [] });
    assert.deepEqual(Object.keys(errors).sort(), ["amount", "category", "name", "times", "weekdays"]);
  });

  for (const amount of ["0", "-5", "abc", "1e3", "5 mg"]) {
    test(`dose "${amount}" is rejected as not a positive number`, () => {
      assert.ok(validateSupplementDraft({ ...validDraft, amount }).errors.amount);
    });
  }

  test("an implausibly high dose for the unit is rejected", () => {
    assert.match(validateSupplementDraft({ ...validDraft, amount: "25", unit: "capsule" }).errors.amount, /höchstens 20 Kapseln/);
    assert.equal(validateSupplementDraft({ ...validDraft, amount: "20", unit: "capsule" }).errors, undefined);
  });

  test("a unit outside the list is rejected", () => {
    assert.match(validateSupplementDraft({ ...validDraft, unit: "drops" }).errors.amount, /Einheit/);
  });

  test("names are cut to 40 characters and notes over 200 characters are refused", () => {
    assert.equal(validateSupplementDraft({ ...validDraft, name: "x".repeat(80) }).value.name.length, 40);
    assert.ok(validateSupplementDraft({ ...validDraft, note: "y".repeat(201) }).errors.note);
  });

  test("intake times and weekdays outside the lists are dropped", () => {
    const { value } = validateSupplementDraft({ ...validDraft, times: ["evening", "midnight", "morning"], weekdays: [9, 2, 0] });
    assert.deepEqual(value.times, ["morning", "evening"]);
    assert.deepEqual(value.weekdays, [0, 2]);
  });

  test("stock: remaining defaults to the package size, invalid sizes get a field error", () => {
    assert.deepEqual(validateSupplementDraft({ ...validDraft, tracksStock: true, packageSize: "120", remaining: "" }).value.stock, { packageSize: 120, remaining: 120 });
    assert.ok(validateSupplementDraft({ ...validDraft, tracksStock: true, packageSize: "0", remaining: "" }).errors.packageSize);
    assert.ok(validateSupplementDraft({ ...validDraft, tracksStock: true, packageSize: "60", remaining: "-1" }).errors.remaining);
  });
});

describe("normalizing stored supplements", () => {
  const stored = { ...validateSupplementDraft(validDraft).value, id: "s1", createdOn: "2026-11-01", pastSchedules: [{ until: "2026-11-15", times: ["morning"], weekdays: [0, 2] }] };

  test("a valid stored supplement survives unchanged", () => {
    assert.deepEqual(normalizeSupplement(stored), stored);
  });

  test("tampered entries are dropped instead of crashing", () => {
    assert.equal(normalizeSupplement({ ...stored, id: "<img src=x>" }), null);
    assert.equal(normalizeSupplement({ ...stored, dose: { amount: Infinity, unit: "mg" } }), null);
    assert.equal(normalizeSupplement({ ...stored, createdOn: "2026-02-31" }), null);
    assert.equal(normalizeSupplement({ ...stored, id: "__proto__" }), null);
    assert.deepEqual(normalizeSupplements("not a list"), []);
  });

  test("markup in names stays plain text; escaping happens when rendering", () => {
    assert.equal(normalizeSupplement({ ...stored, name: "<b>Zink</b>" }).name, "<b>Zink</b>");
  });

  test("duplicate ids keep the last entry", () => {
    const items = normalizeSupplements([stored, { ...stored, name: "Neu" }]);
    assert.equal(items.length, 1);
    assert.equal(items[0].name, "Neu");
  });
});
