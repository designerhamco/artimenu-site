import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { planPriceOptionSave } from "./price-option-save";

const saved = [
  { id: "glass", label: "Glass", price_label: null },
  { id: "bottle", label: "Bottle", price_label: null },
];
const draft = (id: string, label: string, priceLabel = "") => ({ id, label, priceLabel });

test("saving unchanged price options keeps their rows, so their translations stay", () => {
  const plan = planPriceOptionSave(saved, [draft("glass", "Glass"), draft("bottle", "Bottle")]);
  assert.deepEqual(plan.updates.map((row) => row.id), ["glass", "bottle"]);
  assert.deepEqual(plan.inserts, []);
  assert.deepEqual(plan.deleteIds, []);
});

test("order and old ids do not matter while the words match", () => {
  const plan = planPriceOptionSave(saved, [draft("old-1", "Bottle"), draft("old-2", "Glass")]);
  assert.deepEqual(plan.updates.map((row) => row.id), ["bottle", "glass"]);
  assert.deepEqual(plan.deleteIds, []);
});

test("a renamed option becomes a new row, and a removed one is deleted", () => {
  const renamed = planPriceOptionSave(saved, [draft("glass", "Half bottle"), draft("bottle", "Bottle")]);
  assert.deepEqual(renamed.updates.map((row) => row.id), ["bottle"]);
  assert.deepEqual(renamed.inserts.map((row) => row.label), ["Half bottle"]);
  assert.deepEqual(renamed.deleteIds, ["glass"]);

  const priceCopy = planPriceOptionSave(saved, [draft("glass", "Glass", "별도 문의"), draft("bottle", "Bottle")]);
  assert.deepEqual(priceCopy.deleteIds, ["glass"]);
  assert.deepEqual(planPriceOptionSave(saved, []).deleteIds, ["glass", "bottle"]);
});

test("two options with the same words each keep their own row", () => {
  const twins = [{ id: "a", label: "Cup", price_label: null }, { id: "b", label: "Cup", price_label: null }];
  const plan = planPriceOptionSave(twins, [draft("b", "Cup"), draft("a", "Cup")]);
  assert.deepEqual(plan.updates.map((row) => row.id), ["b", "a"]);
  assert.deepEqual(plan.deleteIds, []);
});

test("the menu save uses the plan instead of rewriting every price option", () => {
  const source = readFileSync(new URL("../app/mypage/menus/actions.ts", import.meta.url), "utf8");
  assert.match(source, /planPriceOptionSave\(/);
});
