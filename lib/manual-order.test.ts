import assert from "node:assert/strict";
import test from "node:test";
import { EMPTY_MENU_ORDER_CUSTOMIZATION } from "./menu-order-customization";
import { manualItemNeedsOptions } from "./manual-order";

const base = { id: "item-1", name: "아메리카노", price: 4500, optionGroups: [] };

test("주문 받기: 고를 것이 없는 메뉴는 한 번 눌러 바로 담고, 고를 것이 있으면 옵션 카드를 연다", () => {
  assert.equal(manualItemNeedsOptions(base), false);
  assert.equal(manualItemNeedsOptions({ ...base, customization: EMPTY_MENU_ORDER_CUSTOMIZATION }), false);
  assert.equal(manualItemNeedsOptions({ ...base, customization: { ...EMPTY_MENU_ORDER_CUSTOMIZATION, choices: ["순한맛", "매운맛"] } }), true);
  assert.equal(manualItemNeedsOptions({ ...base, customization: { ...EMPTY_MENU_ORDER_CUSTOMIZATION, allowRequest: true } }), true);
  assert.equal(manualItemNeedsOptions({ ...base, optionGroups: [{ id: "g", name: "온도", isRequired: true, minSelections: 1, maxSelections: 1, values: [{ id: "v", name: "HOT", priceDelta: 0 }] }] }), true);
});
