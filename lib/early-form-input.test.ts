import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { readEarlyInput } from "./early-form-input";

const root = (inputs: { type: string; value: string; checked?: boolean; early?: string }[]) => ({
  querySelectorAll: () => inputs.map(({ early, ...input }) => ({ ...input, dataset: { early } })),
});

test("what the buyer typed or chose before the page was ready is read from the screen", () => {
  assert.deepEqual(readEarlyInput(root([
    { type: "text", value: "my-shop", early: "desiredSlug" },
    { type: "select-one", value: "02", early: "buyerPhone-0" },
    { type: "radio", value: "menu", checked: true, early: "serviceTier" },
    { type: "radio", value: "operations", checked: false, early: "serviceTier" },
    { type: "checkbox", value: "on", checked: true, early: "terms" },
    { type: "checkbox", value: "on", checked: false, early: "marketing" },
  ])), { text: { desiredSlug: "my-shop", "buyerPhone-0": "02", serviceTier: "menu" }, checks: { terms: true, marketing: false } });
});

test("every purchase field is marked, so none can look filled while it counts as empty", () => {
  const form = readFileSync(new URL("../components/apply/ApplyOrderForm.tsx", import.meta.url), "utf8");
  for (const name of ["desiredSlug", "restaurantName", "menuName", "restaurantAddress", "buyerName", "buyerEmail", "businessName", "representativeName", "businessNumber", "businessOpeningDate"]) {
    assert.match(form, new RegExp(`data-early="${name}"`), name);
  }
  for (const name of ["restaurantPhone", "buyerPhone", "businessPhone"]) assert.match(form, new RegExp(`<MenuPhone name="${name}"`), name);
});
