import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

const toastElement = { innerHTML: "", hidden: true, classList: { toggle() {}, remove() {}, add() {} }, addEventListener() {} };
globalThis.document = {
  documentElement: { dataset: {} },
  getElementById: (id) => (id === "toast" ? toastElement : null),
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener() {},
};
await import("./helpers/browser-env.js");
await import("./helpers/german.js");
const { commitChanges, state } = await import("../src/app/state.js");
const { dismissToast } = await import("../src/ui/toast.js");

const realSetItem = localStorage.setItem;

afterEach(() => {
  localStorage.setItem = realSetItem;
  dismissToast();
});

test("a committed change is kept in memory and stored", () => {
  const hydration = { goalMl: 2000, days: {} };
  assert.equal(commitChanges({ hydration }), true);
  assert.equal(state.hydration, hydration);
  assert.deepEqual(JSON.parse(localStorage.getItem("satzbuch-v1")).hydration, hydration);
});

test("a change the browser refuses to store is rolled back and reported", () => {
  const before = { plan: state.plan, hydration: state.hydration };
  localStorage.setItem = () => {
    throw Object.assign(new Error("full"), { name: "QuotaExceededError" });
  };
  assert.equal(commitChanges({ plan: { days: [] }, hydration: { goalMl: 3000, days: {} } }), false);
  assert.equal(state.plan, before.plan);
  assert.equal(state.hydration, before.hydration);
  assert.match(toastElement.innerHTML, /Speicher/);
});
