import assert from "node:assert/strict";
import test from "node:test";
import {
  getScheduledServiceTierRenewal,
  getServiceTierChangeKind,
  getServiceTierOffer,
  getServiceTierProductService,
  getUpgradeProratedAmount,
} from "./service-tiers";

const now = new Date("2026-12-10T03:00:00Z");

test("월 구독 상품만 범위를 바꿀 수 있다", () => {
  assert.equal(getServiceTierProductService("business_basic_single_monthly"), "basic");
  assert.equal(getServiceTierProductService("business_basic_multi_monthly"), "dining");
  assert.equal(getServiceTierProductService("business_display_monthly"), null);
  assert.equal(getServiceTierProductService("business_basic_single_yearly"), null);
});

test("지금 내는 금액으로 오픈 멤버 가입인지 정한다", () => {
  assert.equal(getServiceTierOffer("basic", "menu", 4900), "openMember");
  assert.equal(getServiceTierOffer("basic", "menu", 5900), "regular");
  // 범위가 비어 ③으로 읽히지만 ① 금액을 내던 옛 구독은 오픈 멤버 가격으로 본다.
  assert.equal(getServiceTierOffer("basic", "operations", 4900), "openMember");
});

test("올리기·내리기·그대로", () => {
  assert.equal(getServiceTierChangeKind("menu", "operations"), "upgrade");
  assert.equal(getServiceTierChangeKind("operations", "call"), "downgrade");
  assert.equal(getServiceTierChangeKind("call", "call"), "current");
});

test("올리기 차액은 남은 날만큼, 원 단위 아래는 버린다", () => {
  const quote = getUpgradeProratedAmount({
    currentMonthlyPrice: 4900,
    nextMonthlyPrice: 14800,
    periodStart: new Date("2026-11-30T15:00:00Z"),
    periodEnd: new Date("2026-12-31T15:00:00Z"),
    now,
  });
  assert.deepEqual(quote, { amount: 7025, remainingDays: 22, periodDays: 31 });
});

test("결제일이 된 내리기 예약만 새 범위·금액으로 바꾼다", () => {
  const base = { product_key: "business_basic_single_monthly", amount: 14800, service_tier: "operations", scheduled_service_tier: "menu" };
  assert.deepEqual(getScheduledServiceTierRenewal({ ...base, scheduled_service_tier_at: "2026-12-10T00:00:00Z" }, now), { serviceTier: "menu", amount: 4900 });
  assert.equal(getScheduledServiceTierRenewal({ ...base, scheduled_service_tier_at: "2026-12-11T00:00:00Z" }, now), null);
  assert.equal(getScheduledServiceTierRenewal({ ...base, scheduled_service_tier: null, scheduled_service_tier_at: null }, now), null);
  assert.deepEqual(getScheduledServiceTierRenewal({ ...base, amount: 20800, scheduled_service_tier_at: "2026-12-10T00:00:00Z" }, now), { serviceTier: "menu", amount: 5900 });
});
