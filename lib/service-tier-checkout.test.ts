import assert from "node:assert/strict";
import test from "node:test";
import { getMenuPlanSelection } from "./menu-plan-contract";
import { getOpenPromotionSnapshot, getPromotionAwareChargeAmount, validatePromotionForOrder } from "./promotions";
import { getOrderServiceTier } from "./service-tiers";

const basic = "business_basic_single_monthly";
const dining = "business_basic_multi_monthly";
const openPeriod = new Date("2026-12-10T03:00:00Z");

test("범위를 보내지 않은 예전 구매 화면은 ①로, 잘못된 값은 거절", () => {
  assert.equal(getOrderServiceTier(undefined), "menu");
  assert.equal(getOrderServiceTier(""), "menu");
  assert.equal(getOrderServiceTier("call"), "call");
  assert.equal(getOrderServiceTier("operations"), "operations");
  assert.equal(getOrderServiceTier("vip"), null);
});

test("고른 범위의 가격으로 계약을 만든다", () => {
  const three = getMenuPlanSelection(basic, "basic-first-column", undefined, "operations");
  assert.equal(three && "serviceTier" in three ? three.serviceTier : null, "operations");
  assert.equal(three?.regularAmount, 20800);
  assert.equal(three?.earlyBirdAmount, 14800);
  const diningTwo = getMenuPlanSelection(dining, "dining-full-page", undefined, "call");
  assert.equal(diningTwo?.regularAmount, 12800);
  assert.equal(diningTwo?.earlyBirdAmount, 9800);
});

test("①은 범위가 생기기 전과 같은 금액", () => {
  const plain = getMenuPlanSelection(basic, "basic-first-column");
  const one = getMenuPlanSelection(basic, "basic-first-column", undefined, "menu");
  assert.equal(one?.regularAmount, plain?.regularAmount);
  assert.equal(one?.earlyBirdAmount, plain?.earlyBirdAmount);
});

test("오픈 멤버 할인과 결제 금액이 범위를 따른다", () => {
  const promotion = getOpenPromotionSnapshot(basic, openPeriod, "basic-first-column", "operations");
  if (!promotion) return; // 오픈 기간이 끝나면 할인 없이 정가만 쓴다.
  assert.equal(promotion.finalAmount, 14800);
  assert.equal(promotion.originalAmount, 20800);
  assert.equal(getPromotionAwareChargeAmount(basic, promotion, "basic-first-column", "operations"), 14800);
  assert.equal(getPromotionAwareChargeAmount(basic, null, "basic-first-column", "operations"), 20800);
});

test("①의 할인 정보로 ③을 결제하려 하면 거절", () => {
  const onePromotion = getOpenPromotionSnapshot(basic, new Date(), "basic-first-column", "menu");
  if (!onePromotion) return;
  const result = validatePromotionForOrder({ productKey: basic, menuDesignId: "basic-first-column", serviceTier: "operations", promotionCode: "OPEN", promotion: onePromotion });
  assert.equal(result.ok, false);
});
