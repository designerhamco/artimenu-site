import assert from "node:assert/strict";
import test from "node:test";

import {
  businessBasicMonthlyProduct,
  businessBasicMultiMonthlyProduct,
  businessBasicMultiYearlyProduct,
  businessBasicYearlyProduct,
  legacyBusinessBasicMonthlyProduct,
} from "./payments";
import { getSubscriptionProduct } from "./billing-products";
import {
  getDiningProductTier,
  getDiningTierFeatures,
  getDiningTemplateTier,
  isDiningProductCompatibleWithTemplate,
} from "./dining-product-tiers";
import { getAvailableTemplatesForService } from "./templates";

test("베이직과 다이닝은 공통 호출·주문을 지원하되 페이지·위젯 경계를 유지한다", () => {
  assert.deepEqual(getDiningTierFeatures("single"), {
    discounts: true,
    widgets: true,
    multiPage: false,
    smartCall: true,
    order: true,
  });
  assert.deepEqual(getDiningTierFeatures("multi"), {
    discounts: true,
    widgets: false,
    multiPage: true,
    smartCall: true,
    order: true,
  });
});

test("단일·멀티페이지 상품은 같은 페이지 등급 템플릿에만 연결한다", () => {
  assert.equal(getDiningTemplateTier("cafe_design_a"), "single");
  assert.equal(getDiningTemplateTier("dining_aube_table_a"), "multi");
  assert.equal(getDiningTemplateTier("dining_aube_table_b"), "multi");
  assert.equal(getDiningProductTier(businessBasicMonthlyProduct.product_key), "single");
  assert.equal(getDiningProductTier(businessBasicMultiMonthlyProduct.product_key), "multi");

  assert.equal(
    isDiningProductCompatibleWithTemplate(businessBasicMonthlyProduct.product_key, "cafe_design_a"),
    true,
  );
  assert.equal(
    isDiningProductCompatibleWithTemplate(businessBasicMonthlyProduct.product_key, "dining_aube_table_a"),
    false,
  );
  assert.equal(
    isDiningProductCompatibleWithTemplate(businessBasicMultiMonthlyProduct.product_key, "dining_aube_table_a"),
    true,
  );
  assert.equal(
    isDiningProductCompatibleWithTemplate(businessBasicMultiMonthlyProduct.product_key, "cafe_design_a"),
    false,
  );
});

test("신규 판매 화면에는 같은 멀티페이지 요금제로 구매 가능한 다이닝 템플릿을 노출한다", () => {
  assert.deepEqual(
    getAvailableTemplatesForService("basic")
      .filter((template) => getDiningTemplateTier(template.key) === "multi")
      .map((template) => template.key),
    ["dining_aube_table_a", "dining_aube_table_b", "dining_saladia_a", "dining_suachu_a", "dining_artiplate_a", "dining_maison_hazel_a", "dining_wild_crust_a"],
  );
});

test("기존 고객의 레거시 상품은 페이지 등급을 강제로 바꾸지 않는다", () => {
  assert.equal(
    isDiningProductCompatibleWithTemplate(legacyBusinessBasicMonthlyProduct.product_key, "cafe_design_a"),
    true,
  );
  assert.equal(
    isDiningProductCompatibleWithTemplate(legacyBusinessBasicMonthlyProduct.product_key, "dining_aube_table_a"),
    true,
  );
  assert.equal(getSubscriptionProduct(legacyBusinessBasicMonthlyProduct.product_key)?.allowNewMenuSiteCreation, false);
  assert.equal(getSubscriptionProduct(businessBasicMonthlyProduct.product_key)?.allowNewMenuSiteCreation, true);
});

test("신규 월 구독 정상가와 기존 연간 상품 호환 금액을 고정한다", () => {
  assert.deepEqual(
    {
      singleRegularMonthly: businessBasicMonthlyProduct.regular_amount,
      singleMonthly: businessBasicMonthlyProduct.amount,
      singleYearly: businessBasicYearlyProduct.amount,
      multiRegularMonthly: businessBasicMultiMonthlyProduct.regular_amount,
      multiMonthly: businessBasicMultiMonthlyProduct.amount,
      multiYearly: businessBasicMultiYearlyProduct.amount,
    },
    {
      singleRegularMonthly: 5_900,
      singleMonthly: 5_900,
      singleYearly: 63_700,
      multiRegularMonthly: 8_900,
      multiMonthly: 8_900,
      multiYearly: 106_900,
    },
  );
  assert.equal(businessBasicYearlyProduct.amount, 63_700);
  assert.equal(businessBasicMultiYearlyProduct.amount, 106_900);
});
