import "./helpers/browser-env.js";
import assert from "node:assert/strict";
import { test } from "node:test";

await import("../src/app/state.js");
const { forgetUnreadableData } = await import("../src/app/persistence.js");

test("a full reset also removes the set-aside copy of corrupted data", () => {
  localStorage.setItem("satzbuch-v1-unreadable", "{broken");
  assert.equal(forgetUnreadableData(), true);
  assert.equal(localStorage.getItem("satzbuch-v1-unreadable"), null);
});
