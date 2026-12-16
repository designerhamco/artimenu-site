import assert from "node:assert/strict";
import test from "node:test";
import { kitchenAssigneeInitial, readKitchenSettings } from "./kitchen-assignee";

test("kitchen settings default to on and read only booleans set to false", () => {
  assert.deepEqual(readKitchenSettings(null), { assign: true, askFinish: true });
  assert.deepEqual(readKitchenSettings({ kitchen: { assign: false } }), { assign: false, askFinish: true });
  assert.deepEqual(readKitchenSettings({ kitchen: { askFinish: false, assign: "no" } }), { assign: true, askFinish: false });
});

test("assignee initial is the first character", () => {
  assert.equal(kitchenAssigneeInitial("박서연"), "박");
  assert.equal(kitchenAssigneeInitial("  "), "?");
});
