import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { countsTowardTimeSaleLimit, isSavedTimeSaleSwitchedOn } from "./menu-time-sales";

const item = { id: "i", menuItemId: "wine", priceColumnId: "glass", salePrice: 28000, salePriceLabel: null, visible: true };

test("끄고 저장한 타임세일은 다시 열어도 스위치가 꺼져 있어요", () => {
  assert.equal(isSavedTimeSaleSwitchedOn({ active: true, item }), true);
  assert.equal(isSavedTimeSaleSwitchedOn({ active: false, item }), false);
  assert.equal(isSavedTimeSaleSwitchedOn({ active: true, item: { ...item, visible: false } }), false);
  assert.equal(isSavedTimeSaleSwitchedOn({ active: true, item: null }), false);
});

test("꺼 둔 타임세일도 저장돼 있으면 최대 개수에 들어가요", () => {
  assert.equal(countsTowardTimeSaleLimit({ enabled: true, promotionId: null }), true);
  assert.equal(countsTowardTimeSaleLimit({ enabled: false, promotionId: "saved" }), true);
  assert.equal(countsTowardTimeSaleLimit({ enabled: false, promotionId: null }), false);
  assert.equal(countsTowardTimeSaleLimit(undefined), false);
});

test("편집기는 저장된 켜짐·꺼짐으로 스위치를 열어요", () => {
  const editor = readFileSync(new URL("../components/mypage/menu-editor/MenuManagementSection.tsx", import.meta.url), "utf8");
  assert.match(editor, /enabled: isSavedTimeSaleSwitchedOn\(timeSale\)/);
});
