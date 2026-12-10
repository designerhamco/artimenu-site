import assert from "node:assert/strict";
import test from "node:test";
import { getDisplaySetDiscount } from "./display-set-discount";

const now = new Date("2026-12-10T03:00:00Z");
const display = { id: "d", product_key: "business_display_monthly", status: "active", created_at: "2026-12-05T00:00:00Z", current_period_end: "2027-01-05T00:00:00Z" };
const basicA = { id: "a", product_key: "business_basic_single_monthly", status: "active", created_at: "2026-11-01T00:00:00Z" };
const diningB = { id: "b", product_key: "business_basic_multi_monthly", status: "active", created_at: "2026-11-20T00:00:00Z" };

test("디스플레이가 있으면 가장 먼저 시작한 베이직·다이닝 하나만 2,000원 할인", () => {
  assert.equal(getDisplaySetDiscount("a", [display, basicA, diningB], now), 2000);
  assert.equal(getDisplaySetDiscount("b", [display, basicA, diningB], now), 0);
  assert.equal(getDisplaySetDiscount("d", [display, basicA], now), 0);
});

test("디스플레이가 없거나 끝났으면 할인 없음", () => {
  assert.equal(getDisplaySetDiscount("a", [basicA], now), 0);
  assert.equal(getDisplaySetDiscount("a", [{ ...display, status: "canceled" }, basicA], now), 0);
  assert.equal(getDisplaySetDiscount("a", [{ ...display, current_period_end: "2026-12-01T00:00:00Z" }, basicA], now), 0);
});

test("앞선 메뉴판이 해지되면 다음 메뉴판이 할인을 받는다", () => {
  assert.equal(getDisplaySetDiscount("b", [display, { ...basicA, status: "canceled" }, diningB], now), 2000);
});
