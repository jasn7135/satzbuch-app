import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { EQUIPMENT, EXERCISES, MUSCLE_GROUPS, MUSCLES } from "../src/data/exercises.js";
import { FOODS } from "../src/data/foods.js";
import { activateLanguage, catalogOf, LANGUAGES, resolveLanguage, t } from "../src/i18n/i18n.js";
import { LIBRARY_EN } from "../src/i18n/library/en.js";
import { LIBRARY_NL } from "../src/i18n/library/nl.js";
import { parseLocaleDecimal, parseWholeNumber } from "../src/utils/numbers.js";

const PLACEHOLDER = /\{(\w+)\}/g;

function placeholdersOf(message) {
  const texts = typeof message === "string" ? [message] : Object.values(message);
  return [...new Set(texts.flatMap((text) => [...text.matchAll(PLACEHOLDER)].map((match) => match[1])))].sort();
}

function sourceFiles(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : path.endsWith(".js") ? [path] : [];
  });
}

function inLanguage(code, run) {
  activateLanguage(code);
  try {
    return run();
  } finally {
    activateLanguage("en");
  }
}

describe("language picker", () => {
  test("lists each language by its native name", () => {
    assert.deepEqual(LANGUAGES.map((language) => [language.code, language.nativeName]), [["en", "English"], ["de", "Deutsch"], ["nl", "Nederlands"]]);
  });
});

describe("resolveLanguage", () => {
  test("prefers a valid stored choice", () => {
    assert.equal(resolveLanguage("nl", ["de-DE"]), "nl");
  });

  test("falls back to the first supported browser language", () => {
    assert.equal(resolveLanguage(null, ["fr-FR", "nl-BE", "de"]), "nl");
    assert.equal(resolveLanguage("klingon", ["de-AT"]), "de");
  });

  test("uses English when nothing matches", () => {
    assert.equal(resolveLanguage(null, ["fr", "es"]), "en");
    assert.equal(resolveLanguage(null, []), "en");
  });
});

describe("message catalogs", () => {
  const german = catalogOf("de");

  for (const { code } of LANGUAGES) {
    test(`${code} has exactly the German keys`, () => {
      assert.deepEqual(Object.keys(catalogOf(code)).sort(), Object.keys(german).sort());
    });

    test(`${code} keeps every placeholder and plural form`, () => {
      for (const [key, message] of Object.entries(catalogOf(code))) {
        assert.deepEqual(placeholdersOf(message), placeholdersOf(german[key]), key);
        assert.equal(typeof message, typeof german[key], key);
        if (typeof message === "object") assert.deepEqual(Object.keys(message).sort(), Object.keys(german[key]).sort(), key);
        const texts = typeof message === "string" ? [message] : Object.values(message);
        assert.ok(texts.every((text) => text.trim() !== ""), `${key} is empty`);
      }
    });
  }

  test("every key used in the code exists", () => {
    const used = sourceFiles("src").flatMap((path) => [...readFileSync(path, "utf8").matchAll(/\bt\("([\w.]+)"/g)].map((match) => match[1]));
    const missing = [...new Set(used)].filter((key) => !(key in german));
    assert.deepEqual(missing, []);
  });
});

describe("t", () => {
  test("fills placeholders and picks plural forms per language", () => {
    assert.equal(inLanguage("en", () => t("count.days", { count: 1 })), "1 day");
    assert.equal(inLanguage("en", () => t("count.days", { count: 3 })), "3 days");
    assert.equal(inLanguage("de", () => t("count.days", { count: 1 })), "1 Tag");
    assert.equal(inLanguage("nl", () => t("count.days", { count: 2 })), "2 dagen");
    assert.equal(inLanguage("en", () => t("common.saved", { name: "Creatine" })), "“Creatine” saved");
  });

  test("formats numbers for the active language", () => {
    assert.equal(inLanguage("en", () => t("nutrition.customFoodsCount", { count: 1250 })), "1,250 foods saved");
    assert.equal(inLanguage("de", () => t("nutrition.customFoodsCount", { count: 1250 })), "1.250 Lebensmittel gespeichert");
  });

  test("returns the key for unknown messages instead of failing", () => {
    assert.equal(t("does.not.exist"), "does.not.exist");
  });

  test("rejects unsupported languages", () => {
    assert.throws(() => activateLanguage("fr"));
  });
});

describe("number input per language", () => {
  test("English reads commas as thousands separators", () => {
    inLanguage("en", () => {
      assert.equal(parseLocaleDecimal("1,000.5"), 1000.5);
      assert.equal(parseLocaleDecimal("2.5"), 2.5);
      assert.equal(parseLocaleDecimal("2,5"), 2.5);
      assert.equal(parseWholeNumber("1,234"), 1234);
    });
  });

  test("Dutch reads numbers like German", () => {
    inLanguage("nl", () => {
      assert.equal(parseLocaleDecimal("1.000,5"), 1000.5);
      assert.equal(parseWholeNumber("1.234"), 1234);
    });
  });
});

describe("library translations", () => {
  const tables = {
    exercises: EXERCISES.map((exercise) => exercise.id),
    foods: FOODS.map((food) => food.id),
    muscles: Object.keys(MUSCLES),
    groups: MUSCLE_GROUPS.map((group) => group.id),
    equipment: Object.keys(EQUIPMENT),
    portions: [...new Set([...readFileSync("src/data/foods.js", "utf8").matchAll(/label: "([^"]+)"/g)].map((match) => match[1]))],
  };

  for (const [name, library] of [["en", LIBRARY_EN], ["nl", LIBRARY_NL]]) {
    test(`${name} names every built-in exercise, food, muscle and portion`, () => {
      for (const [table, ids] of Object.entries(tables)) {
        assert.deepEqual(Object.keys(library[table]).sort(), [...ids].sort(), `${name}.${table}`);
      }
    });
  }
});
