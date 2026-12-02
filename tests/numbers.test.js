import assert from "node:assert/strict";
import { test } from "node:test";
import "./helpers/german.js";
import { parseLocaleDecimal } from "../src/utils/numbers.js";

test("decimals are read the way they are typed in German", () => {
  assert.equal(parseLocaleDecimal("2,5"), 2.5);
  assert.equal(parseLocaleDecimal("2.5"), 2.5);
  assert.equal(parseLocaleDecimal("1.000"), 1000);
  assert.equal(parseLocaleDecimal("1.000,5"), 1000.5);
  assert.equal(parseLocaleDecimal(" 750 "), 750);
  assert.equal(parseLocaleDecimal(""), null);
  for (const text of ["abc", "-5", "1e3", "1,2,3", "5 mg"]) assert.ok(Number.isNaN(parseLocaleDecimal(text)), text);
});
