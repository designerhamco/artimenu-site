import assert from "node:assert/strict";
import test from "node:test";
import { counterDefaultView, readStoreType } from "./store-type";
import { mergeMenuOrderSettingsSection, readMenuOrderSettings } from "./menu-order-settings";

test("store type: only the three values are read, missing stays unset", () => {
  assert.equal(readStoreType("counter"), "counter");
  assert.equal(readStoreType("cafe"), undefined);
  assert.equal(readMenuOrderSettings({ table_order: {} }).storeType, undefined);
  assert.equal(readMenuOrderSettings({ table_order: { storeType: "both" } }).storeType, "both");
});

test("store type: an order save without it keeps the stored value", () => {
  const current = readMenuOrderSettings({ table_order: { storeType: "counter" } });
  const next = mergeMenuOrderSettingsSection(current, readMenuOrderSettings({}), "orders");
  assert.equal(next.storeType, "counter");
  assert.equal(mergeMenuOrderSettingsSection(current, { ...current, storeType: "table" }, "orders").storeType, "table");
});

test("store type: only a counter store opens the counter as a list", () => {
  assert.equal(counterDefaultView("counter"), "list");
  assert.equal(counterDefaultView("both"), "floor");
  assert.equal(counterDefaultView(undefined), "floor");
});
