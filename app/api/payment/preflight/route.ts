import { getNewMenuPlanSelection } from "@/lib/menu-plan-contract";
import { getOrderServiceTier } from "@/lib/service-tiers";
import { NextResponse } from "next/server";

import { isDisplayCheckoutEnabled } from "@/lib/display-checkout-qa";
import { isDiningProductCompatibleWithTemplate, isLegacyDiningProductKey } from "@/lib/dining-product-tiers";
import {
  getPaymentProductDefinition,
  isTemplateKey,
  isValidMenuSlug,
  normalizeMenuSlug,
} from "@/lib/payments";
import { getPromotionAwareChargeAmount, validatePromotionForOrder } from "@/lib/promotions";
import { createClient } from "@/lib/supabase/server";
import {
  getTemplateCategoryFromKey,
  isTemplateCategoryKey,
} from "@/lib/templates";
import { isTemplateSupportedForCheckout } from "@/lib/server/mocha-forest-checkout-qa";

export const runtime = "nodejs";

function getString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function getNullableString(value: unknown) {
  const stringValue = getString(value);
  return stringValue || null;
}

function getTemplateServiceTypeForPlan(planKey: string) {
  return planKey === "large_screen" || planKey === "display" ? "display" : "basic";
}

function jsonError(message: string, status = 400, context?: Record<string, unknown>) {
  if (process.env.NODE_ENV !== "production" && context) {
    console.error("[payment-preflight]", {
      message,
      ...context,
    });
  }

  return NextResponse.json({ ok: false, message }, { status });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return jsonError("로그인이 필요합니다.", 401);
  }

  let body: { order?: unknown; orderPayload?: unknown };

  try {
    body = (await request.json()) as { order?: unknown; orderPayload?: unknown };
  } catch {
    return jsonError("요청 본문이 올바른 JSON이 아닙니다.");
  }

  const orderSource = body.order ?? body.orderPayload;

  if (!orderSource || typeof orderSource !== "object") {
    return jsonError("결제 전 검증을 위한 주문 정보가 없습니다.");
  }

  const order = orderSource as Record<string, unknown>;
  const productKey = getString(order.product_key);
  const product = getPaymentProductDefinition(productKey);
  const planKey = getString(order.plan_key) || "basic";
  const templateKey = getString(order.template_key);
  const templateCategoryInput = getString(order.template_category);
  const templateCategory = isTemplateCategoryKey(templateCategoryInput)
    ? templateCategoryInput
    : getTemplateCategoryFromKey(templateKey);
  const desiredSlug = normalizeMenuSlug(getString(order.desiredSlug));
  const amount = typeof order.amount === "number" ? order.amount : Number(order.amount);
  const templateServiceType = getTemplateServiceTypeForPlan(planKey);
  const buyerType = getString(order.buyerType) === "business" ? "business" : "individual";
  const menuDesignId = ["business_basic_single_monthly", "business_basic_multi_monthly"].includes(productKey) ? getString(order.menuDesignId) || templateKey : undefined;
  const requestedServiceTier = menuDesignId ? getOrderServiceTier(order.serviceTier) : undefined;
  if (requestedServiceTier === null) return jsonError("선택한 이용 범위가 올바르지 않습니다.");
  const serviceTier = requestedServiceTier ?? undefined;
  if (menuDesignId && !getNewMenuPlanSelection(productKey, menuDesignId, templateKey, serviceTier)) return jsonError("선택한 요금제와 디자인이 일치하지 않습니다.");
  const promotionValidation = validatePromotionForOrder({
    menuDesignId,
    serviceTier,
    productKey,
    promotionCode: order.promotionCode,
    promotion: order.promotion,
  });

  if (!product) {
    return jsonError("선택한 상품 정보가 올바르지 않습니다.", 400, { productKey });
  }

  if (isLegacyDiningProductKey(product.product_key)) {
    return jsonError("기존 고객 전용 상품은 새로 신청할 수 없습니다.", 409, { productKey });
  }

  if (!promotionValidation.ok) {
    return jsonError(promotionValidation.message || "사용할 수 없는 프로모션 코드입니다.", 400, {
      productKey,
      hasPromotionCode: Boolean(getString(order.promotionCode)),
    });
  }

  const expectedAmount = getPromotionAwareChargeAmount(productKey, promotionValidation.promotion, menuDesignId, serviceTier);

  if (product.template_service === "display" && (!isDisplayCheckoutEnabled() || product.product_key !== "business_display_monthly")) {
    return jsonError("아티메뉴 디스플레이 신청은 아직 준비 중입니다.", 403, {
      productKey,
      templateKey,
      planKey,
    });
  }

  if (
    (planKey !== "basic" && planKey !== "large_screen" && planKey !== "qr_order") ||
    !isTemplateKey(templateKey) ||
    !templateCategory ||
    !isValidMenuSlug(desiredSlug) ||
    amount !== expectedAmount ||
    getString(order.plan_type) !== product.plan_type ||
    getString(order.payment_type) !== product.payment_type ||
    getString(order.billing_cycle) !== product.billing_cycle
  ) {
    return jsonError("결제 전 검증에 실패했습니다. 선택한 상품과 신청 정보를 다시 확인해주세요.", 400, {
      productKey,
      templateKey,
      planKey,
      hasTemplateCategory: Boolean(templateCategory),
      amount,
      expectedAmount,
    });
  }

  const hasRequiredBusinessFields =
    buyerType !== "business" ||
    Boolean(
      getNullableString(order.businessName) &&
        getNullableString(order.representativeName) &&
        getNullableString(order.businessNumber) &&
        getNullableString(order.businessOpeningDate)
    );
  const hasRequiredFields = Boolean(
    getString(order.menuName) &&
      getString(order.restaurantName) &&
      (getString(order.restaurantCategory) || templateCategory) &&
      getString(order.restaurantPhone) &&
      getString(order.buyerName) &&
      getString(order.buyerPhone) &&
      getString(order.buyerEmail) &&
      hasRequiredBusinessFields &&
      (!product.requires_business_verification || getNullableString(order.businessProfileId)) &&
      order.termsAccepted === true &&
      order.privacyAccepted === true &&
      order.contentPolicyAccepted === true
  );

  if (!hasRequiredFields) {
    return jsonError("결제 전 검증에 실패했습니다. 신청 필수 정보를 다시 확인해주세요.", 400, {
      productKey,
      templateKey,
      planKey,
      buyerType,
      hasBusinessProfileId: Boolean(getNullableString(order.businessProfileId)),
      hasRequiredBusinessFields,
    });
  }

  if (product.template_service !== templateServiceType) {
    return jsonError("선택한 상품과 서비스 유형이 일치하지 않습니다.", 400, {
      productKey,
      productTemplateService: product.template_service,
      templateServiceType,
      planKey,
    });
  }

  if (templateServiceType === "basic" && !isDiningProductCompatibleWithTemplate(product.product_key, templateKey)) {
    return jsonError("선택한 상품과 디자인의 서비스(베이직·다이닝)가 일치하지 않습니다.", 400, {
      productKey,
      templateKey,
    });
  }

  if (!isTemplateSupportedForCheckout(templateKey, templateServiceType)) {
    return jsonError("선택한 상품에서 사용할 수 없는 템플릿입니다.", 400, {
      productKey,
      templateKey,
      templateServiceType,
      planKey,
    });
  }

  return NextResponse.json({
    ok: true,
    productKey: product.product_key,
    templateKey,
    templateServiceType,
    promotion: promotionValidation.promotion,
  });
}
