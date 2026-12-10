import assert from "node:assert/strict";
import test from "node:test";
import {
  getServiceTierMonthlyPrice,
  getUpgradeProratedAmount,
  resolveEffectiveServiceTier,
  serviceTierAllows,
} from "./service-tiers";

test("확정한 가격표를 그대로 쓴다", () => {
  assert.equal(getServiceTierMonthlyPrice("basic", "menu"), 4900);
  assert.equal(getServiceTierMonthlyPrice("basic", "call"), 7800);
  assert.equal(getServiceTierMonthlyPrice("basic", "operations"), 14800);
  assert.equal(getServiceTierMonthlyPrice("basic", "operations", "regular"), 20800);
  assert.equal(getServiceTierMonthlyPrice("dining", "menu"), 6900);
  assert.equal(getServiceTierMonthlyPrice("dining", "call"), 9800);
  assert.equal(getServiceTierMonthlyPrice("dining", "operations"), 16800);
  assert.equal(getServiceTierMonthlyPrice("dining", "operations", "regular"), 23800);
});

test("범위별로 열리는 기능", () => {
  assert.equal(serviceTierAllows("menu", "pickup_manual"), true);
  assert.equal(serviceTierAllows("menu", "calls"), false);
  assert.equal(serviceTierAllows("menu", "tables"), false);
  assert.equal(serviceTierAllows("call", "calls"), true);
  assert.equal(serviceTierAllows("call", "tables"), true);
  assert.equal(serviceTierAllows("call", "orders"), false);
  assert.equal(serviceTierAllows("call", "pickup_auto"), false);
  assert.equal(serviceTierAllows("operations", "orders"), true);
  assert.equal(serviceTierAllows("operations", "kitchen"), true);
  assert.equal(serviceTierAllows("operations", "sales"), true);
});

test("값이 없으면 ③, 체험 중이면 고른 범위와 상관없이 ③", () => {
  const now = new Date("2026-12-10T03:00:00Z");
  assert.equal(resolveEffectiveServiceTier({ serviceTier: null, now }), "operations");
  assert.equal(resolveEffectiveServiceTier({ serviceTier: "menu", now }), "menu");
  assert.equal(resolveEffectiveServiceTier({ serviceTier: "menu", trialEndsAt: "2026-12-20T00:00:00Z", now }), "operations");
  assert.equal(resolveEffectiveServiceTier({ serviceTier: "call", trialEndsAt: "2026-12-01T00:00:00Z", now }), "call");
});

test("올리기 차액: 12월 10일에 ①→③, 남은 22일 / 31일", () => {
  const result = getUpgradeProratedAmount({
    currentMonthlyPrice: 4900,
    nextMonthlyPrice: 14800,
    periodStart: new Date("2026-11-30T15:00:00Z"), // 12월 1일 0시 KST
    periodEnd: new Date("2026-12-31T15:00:00Z"), // 1월 1일 0시 KST
    now: new Date("2026-12-10T03:00:00Z"), // 12월 10일 낮 KST
  });
  assert.deepEqual(result, { amount: 7025, remainingDays: 22, periodDays: 31 });
});

test("내리기나 같은 범위는 차액이 없다", () => {
  const args = { periodStart: new Date("2026-11-30T15:00:00Z"), periodEnd: new Date("2026-12-31T15:00:00Z"), now: new Date("2026-12-10T03:00:00Z") };
  assert.equal(getUpgradeProratedAmount({ ...args, currentMonthlyPrice: 14800, nextMonthlyPrice: 4900 }).amount, 0);
  assert.equal(getUpgradeProratedAmount({ ...args, currentMonthlyPrice: 7800, nextMonthlyPrice: 7800 }).amount, 0);
});

test("매장 운영 잠금: ①은 호출에서 ②·③을, ②는 주문에서 ③만 보여 준다", async () => {
  const { getServiceTierLock } = await import("./service-tiers");
  assert.deepEqual(getServiceTierLock("menu", "calls"), { feature: "calls", required: "call", options: ["call", "operations"] });
  assert.deepEqual(getServiceTierLock("call", "kitchen"), { feature: "kitchen", required: "operations", options: ["operations"] });
  assert.equal(getServiceTierLock("call", "calls"), null);
  assert.equal(getServiceTierLock("menu", "pickup"), null);
  assert.equal(getServiceTierLock(null, "orders"), null);
});
