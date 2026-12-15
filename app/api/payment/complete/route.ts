import { NextResponse } from "next/server";

import {
  getPaymentProductDefinition,
  isTemplateKey,
  isValidMenuSlug,
  menuCreationProduct,
  normalizeMenuSlug,
  personalTrialBasicProduct,
  type MenuOrderPayload,
} from "@/lib/payments";
import { getPromotionAwareChargeAmount, validatePromotionForOrder } from "@/lib/promotions";
import { isDiningProductCompatibleWithTemplate, isLegacyDiningProductKey } from "@/lib/dining-product-tiers";
import { portOneMockEnabled, requirePortOneApiSecret } from "@/lib/portone";
import { grantAiWelcomeCreditsForFirstMenuCreation } from "@/lib/server/ai-credits-service";
import { createInAppNotificationOnce } from "@/lib/server/in-app-notification-service";
import { ensurePurchasedMenuStarter } from "@/lib/server/purchased-menu-provisioning";
import { hasUsedPersonalTrial } from "@/lib/server/personal-trial-eligibility";
import { getPaidSubscriptionDataRetentionUntil, getPersonalTrialDataRetentionUntil } from "@/lib/service-retention-policy";
import { MENU_LIMITS, createStarterMenuData } from "@/lib/menu-starter-presets";
import { getDefaultBusinessCoverLabel, isBusinessTypeKey } from "@/lib/business-types";
import { isSocialLinkType, validateSocialLinks } from "@/lib/social-links";
import { getTemplateCategoryFromKey, getTemplateCategoryLabel, isTemplateCategoryKey } from "@/lib/templates";
import { isTemplateSupportedForCheckout } from "@/lib/server/mocha-forest-checkout-qa";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { NEW_MENU_TABLE_ORDER_SETTINGS } from "@/lib/menu-order-settings";
import type { Database, Json } from "@/lib/supabase/types";
import type { PaymentCompleteResponse } from "@/types/payment";

export const runtime = "nodejs";

type CompletePaymentRequest = {
  paymentId?: unknown;
  template_category?: unknown;
  template_key?: unknown;
  order?: unknown;
  orderPayload?: unknown;
};

type PortOnePayment = {
  id?: string;
  paymentId?: string;
  status?: string;
  orderName?: string;
  currency?: string;
  amount?: number | {
    total?: number;
    paid?: number;
  };
  paidAmount?: number;
  customData?: Record<string, unknown>;
};

type VerifiedPayment = {
  id: string;
  amount: number;
  status: "PAID";
  raw: PortOnePayment;
};

type MenuSiteResult = {
  id: string;
  slug: string;
};

type OrderResult = {
  id: string;
};

type PaymentResult = {
  id: string;
};

type TrialAccessPeriod = {
  accessStartsAt: string;
  accessExpiresAt: string;
  dataRetentionUntil: string;
};

type LooseInsert = Record<string, unknown>;
type ExistingPaymentCompletion =
  | {
      kind: "completed";
      orderId: string;
      paymentRecordId?: string;
      menuSiteId: string;
      slug: string;
    }
  | {
      kind: "incomplete";
      message: string;
    };

const SLUG_DUPLICATE_AFTER_PAYMENT_MESSAGE = "결제는 확인되었지만 공개 주소가 중복되어 메뉴판 생성에 실패했습니다. 관리자에게 문의해주세요.";
const PAYMENT_COMPLETE_RECOVERY_MESSAGE =
  "결제는 확인되었지만 AI 크레딧 지급 중 문제가 발생했습니다. 재결제하지 말고 고객지원으로 문의해주세요.";
const DUPLICATE_PERSONAL_TRIAL_PAYMENT_MESSAGE =
  "결제는 완료되었으나 개인 체험 중복 신청으로 메뉴판이 생성되지 않았습니다. 고객지원으로 문의해주세요.";

class PaymentProvisioningRaceError extends Error {
  constructor() {
    super("동일 결제의 메뉴판 생성이 이미 진행 중입니다.");
    this.name = "PaymentProvisioningRaceError";
  }
}

async function createPaymentPaidNotification({
  userId,
  paymentId,
  orderId,
  paymentRecordId,
  menuSiteId,
  productKey,
  amount,
}: {
  userId: string;
  paymentId: string;
  orderId?: string | null;
  paymentRecordId?: string | null;
  menuSiteId?: string | null;
  productKey: string;
  amount: number;
}) {
  try {
    const result = await createInAppNotificationOnce({
      userId,
      eventType: "payment_paid",
      title: "결제가 완료되었습니다.",
      message: "결제가 정상적으로 완료되었습니다. 결제/구독 내역에서 상세 내용을 확인할 수 있습니다.",
      href: "/mypage?tab=payments",
      periodKey: `payment_paid:${paymentId}`,
      metadata: {
        payment_id: paymentId,
        order_id: orderId ?? null,
        payment_record_id: paymentRecordId ?? null,
        menu_site_id: menuSiteId ?? null,
        product_key: productKey,
        amount,
      },
    });

    if (!result.ok) {
      console.error("[payment-complete] payment_paid in-app notification failed", {
        userId,
        paymentId,
        orderId,
        error: result.error,
      });
    }
  } catch (error) {
    console.error("[payment-complete] payment_paid in-app notification failed", {
      userId,
      paymentId,
      orderId,
      error: error instanceof Error ? error.message : error,
    });
  }
}

type PaymentCompleteDebugStep =
  | "auth_user_check"
  | "request_body_parse"
  | "payment_verification"
  | "menu_site_create"
  | "order_insert"
  | "payment_insert"
  | "service_entitlement_insert"
  | "ai_menu_creation_grant_rpc";

type SafePaymentCompleteError = {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
};

type PaymentCompleteDebugContext = {
  step: PaymentCompleteDebugStep;
  debugCode: string;
  paymentId?: string;
  userId?: string;
  menuSiteId?: string;
  productKey?: string;
  planType?: string;
  error?: SafePaymentCompleteError | Error | null;
};

function readSafePaymentCompleteError(error: SafePaymentCompleteError | Error | null | undefined) {
  const source = error as SafePaymentCompleteError | undefined;
  return {
    code: source?.code,
    message: error?.message,
    details: source?.details,
    hint: source?.hint,
  };
}

function logSafePaymentCompleteError({
  step,
  debugCode,
  error,
  paymentId,
  userId,
  menuSiteId,
  productKey,
  planType,
}: PaymentCompleteDebugContext) {
  const safeError = readSafePaymentCompleteError(error);
  console.error("[payment-complete]", {
    step,
    debugCode,
    userId,
    paymentId,
    menuSiteId,
    productKey,
    planType,
    supabaseCode: safeError.code,
    supabaseMessage: safeError.message,
    supabaseDetails: safeError.details,
    supabaseHint: safeError.hint,
    hasPaymentId: Boolean(paymentId),
    hasUserId: Boolean(userId),
    hasMenuSiteId: Boolean(menuSiteId),
  });
}

function getTemplateServiceTypeForPlan(planKey: string) {
  return planKey === "large_screen" || planKey === "display" ? "display" : "basic";
}

function getPaymentAmount(payment: PortOnePayment) {
  if (typeof payment.amount === "number") {
    return payment.amount;
  }

  if (typeof payment.amount?.total === "number") {
    return payment.amount.total;
  }

  if (typeof payment.amount?.paid === "number") {
    return payment.amount.paid;
  }

  if (typeof payment.paidAmount === "number") {
    return payment.paidAmount;
  }

  return null;
}

function getProductAccessPeriod(product: NonNullable<ReturnType<typeof getPaymentProductDefinition>>, now = new Date()): TrialAccessPeriod {
  const accessStartsAt = new Date(now);
  const accessExpiresAt = new Date(accessStartsAt);
  const durationMonths = product.duration_months ?? personalTrialBasicProduct.duration_months;

  accessExpiresAt.setMonth(accessExpiresAt.getMonth() + durationMonths);

  const dataRetentionUntil =
    product.plan_type === "personal_trial"
      ? getPersonalTrialDataRetentionUntil(accessExpiresAt)
      : getPaidSubscriptionDataRetentionUntil(accessExpiresAt);

  return {
    accessStartsAt: accessStartsAt.toISOString(),
    accessExpiresAt: accessExpiresAt.toISOString(),
    dataRetentionUntil: dataRetentionUntil ?? accessExpiresAt.toISOString(),
  };
}

function isMissingRelationError(error: { code?: string; message?: string } | null | undefined) {
  return error?.code === "42P01" || Boolean(error?.message?.includes("service_entitlements"));
}

async function hasExistingPersonalTrial(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  void supabase;
  const result = await hasUsedPersonalTrial(userId);
  return result.used;
}

function jsonError(message: string, status = 400, context?: PaymentCompleteDebugContext) {
  const payload: Record<string, unknown> = { ok: false, message };

  if (process.env.NODE_ENV !== "production" && context) {
    const safeError = readSafePaymentCompleteError(context.error);
    payload.step = context.step;
    payload.debugCode = context.debugCode;
    payload.safeDebug = {
      productKey: context.productKey,
      planType: context.planType,
      hasPaymentId: Boolean(context.paymentId),
      paymentId: context.paymentId,
      hasUserId: Boolean(context.userId),
      hasMenuSiteId: Boolean(context.menuSiteId),
      menuSiteId: context.menuSiteId,
      supabaseCode: safeError.code,
      supabaseMessage: safeError.message,
      supabaseDetails: safeError.details,
      supabaseHint: safeError.hint,
    };
  }

  return NextResponse.json(payload, { status });
}

function getString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function getNullableString(value: unknown) {
  const stringValue = getString(value);
  return stringValue || null;
}

function isUniqueViolation(error: { code?: string; message?: string } | null | undefined) {
  return error?.code === "23505" || Boolean(error?.message?.includes("duplicate key value"));
}

function isMenuSiteSlugDuplicateError(error: { code?: string; message?: string } | null | undefined) {
  if (!error) return false;

  const message = error.message ?? "";
  return message.includes("menu_sites_slug_key") || message.includes("menu_sites_slug");
}

function waitForReplay(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function getOrderSetupPayload(value: unknown): MenuOrderPayload["orderSetup"] {
  if (!value || typeof value !== "object") {
    return null;
  }

  const payload = value as Record<string, unknown>;

  return {
    tableCount: getNullableString(payload.tableCount),
    posUsage: getNullableString(payload.posUsage),
    paymentPreference: getNullableString(payload.paymentPreference),
    kitchenDashboard: getNullableString(payload.kitchenDashboard),
    callFeature: getNullableString(payload.callFeature),
    launchTimeline: getNullableString(payload.launchTimeline),
    additionalRequests: getNullableString(payload.additionalRequests),
  };
}

function getScreenSetupPayload(value: unknown): MenuOrderPayload["screenSetup"] {
  if (!value || typeof value !== "object") {
    return null;
  }

  const payload = value as Record<string, unknown>;

  return {
    purpose: getNullableString(payload.purpose),
    templateCategory: getNullableString(payload.templateCategory),
  };
}

function parseOrderPayload(value: unknown): MenuOrderPayload | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const payload = value as Record<string, unknown>;
  const templateKey = getString(payload.template_key);
  const templateCategoryInput = getString(payload.template_category);
  const templateCategory = isTemplateCategoryKey(templateCategoryInput)
    ? templateCategoryInput
    : getTemplateCategoryFromKey(templateKey);
  const mappedRestaurantCategory = templateCategory ? getTemplateCategoryLabel(templateCategory) : "";
  const requestedRestaurantCategory = getString(payload.restaurantCategory);
  const desiredSlug = normalizeMenuSlug(getString(payload.desiredSlug));
  const amount = typeof payload.amount === "number" ? payload.amount : Number(payload.amount);
  const productKey = getString(payload.product_key);
  const requestedProduct = getPaymentProductDefinition(productKey);
  const planType = getString(payload.plan_type);
  const paymentType = getString(payload.payment_type);
  const billingCycle = getString(payload.billing_cycle);
  const planKey = getString(payload.plan_key) || "basic";
  const buyerTypeInput = getString(payload.buyerType);
  const buyerType = buyerTypeInput === "business" ? "business" : "individual";
  const legacyInstagramUrl = getNullableString(payload.instagramUrl);
  const rawSocialLinks = Array.isArray(payload.socialLinks) ? payload.socialLinks.slice(0, 3) : [];
  const socialLinksValidation = validateSocialLinks(
    rawSocialLinks.map((link) => {
      const socialLink = link && typeof link === "object" ? (link as Record<string, unknown>) : {};

      const type = getString(socialLink.type);

      return {
        type: isSocialLinkType(type) ? type : "",
        display_name: getString(socialLink.display_name),
        url: getString(socialLink.url),
      };
    })
  );

  if (!socialLinksValidation.ok) {
    return null;
  }

  const socialLinks =
    socialLinksValidation.socialLinks.length > 0 || !legacyInstagramUrl
      ? socialLinksValidation.socialLinks
      : validateSocialLinks([{ type: "instagram", display_name: "인스타그램", url: legacyInstagramUrl }]).socialLinks;
  const instagramUrl = socialLinks.find((link) => link.type === "instagram")?.url ?? legacyInstagramUrl;
  const promotionValidation = validatePromotionForOrder({
    productKey,
    promotionCode: payload.promotionCode,
    promotion: payload.promotion,
  });
  const expectedAmount = promotionValidation.ok
    ? getPromotionAwareChargeAmount(productKey, promotionValidation.promotion)
    : null;

  if (
    (planKey !== "basic" && planKey !== "large_screen" && planKey !== "qr_order") ||
    !isTemplateKey(templateKey) ||
    !templateCategory ||
    !isValidMenuSlug(desiredSlug) ||
    !requestedProduct ||
    isLegacyDiningProductKey(requestedProduct.product_key) ||
    amount !== expectedAmount ||
    planType !== requestedProduct.plan_type ||
    paymentType !== requestedProduct.payment_type ||
    billingCycle !== requestedProduct.billing_cycle
  ) {
    return null;
  }

  if (!promotionValidation.ok) {
    return null;
  }

  if (!isTemplateSupportedForCheckout(templateKey, getTemplateServiceTypeForPlan(planKey))) {
    return null;
  }

  if (planKey === "basic" && !isDiningProductCompatibleWithTemplate(requestedProduct.product_key, templateKey)) {
    return null;
  }

  const parsedPayload: MenuOrderPayload = {
    product_key: requestedProduct.product_key,
    plan_type: requestedProduct.plan_type,
    payment_type: requestedProduct.payment_type,
    billing_cycle: requestedProduct.billing_cycle,
    plan_key: planKey === "large_screen" ? "large_screen" : planKey === "qr_order" ? "qr_order" : "basic",
    template_category: templateCategory,
    template_key: templateKey,
    menuName: getString(payload.menuName),
    desiredSlug,
    restaurantName: getString(payload.restaurantName),
    restaurantCategory: planKey === "large_screen" && requestedRestaurantCategory ? requestedRestaurantCategory : mappedRestaurantCategory,
    restaurantType: isBusinessTypeKey(getString(payload.restaurantType)) ? getString(payload.restaurantType) : templateCategory,
    restaurantAddress: getString(payload.restaurantAddress),
    restaurantPhone: getString(payload.restaurantPhone),
    openingHours: getNullableString(payload.openingHours),
    mapUrl: getNullableString(payload.mapUrl),
    introTitle: getNullableString(payload.introTitle),
    introDescription: getNullableString(payload.introDescription),
    brandDescription: getNullableString(payload.brandDescription),
    menuCoverTitle: getNullableString(payload.menuCoverTitle),
    menuCoverDescription: getNullableString(payload.menuCoverDescription),
    menuCoverLabel: getNullableString(payload.menuCoverLabel) ?? getDefaultBusinessCoverLabel(templateCategory),
    aboutDescription: getNullableString(payload.aboutDescription),
    instagramUrl,
    socialLinks,
    orderSetup: planKey === "qr_order" ? getOrderSetupPayload(payload.orderSetup) : null,
    screenSetup: planKey === "large_screen" ? getScreenSetupPayload(payload.screenSetup) : null,
    notes: getNullableString(payload.notes),
    buyerType,
    buyerName: getString(payload.buyerName),
    buyerPhone: getString(payload.buyerPhone),
    buyerEmail: getString(payload.buyerEmail),
    businessName: buyerType === "business" ? getNullableString(payload.businessName) : null,
    businessProfileId: buyerType === "business" ? getNullableString(payload.businessProfileId) : null,
    representativeName: buyerType === "business" ? getNullableString(payload.representativeName) : null,
    businessNumber: buyerType === "business" ? getNullableString(payload.businessNumber) : null,
    businessOpeningDate: buyerType === "business" ? getNullableString(payload.businessOpeningDate) : null,
    businessPhone: buyerType === "business" ? getNullableString(payload.businessPhone) : null,
    termsAccepted: payload.termsAccepted === true,
    privacyAccepted: payload.privacyAccepted === true,
    contentPolicyAccepted: payload.contentPolicyAccepted === true,
    marketingAccepted: payload.marketingAccepted === true,
    consentAgreedAt: getNullableString(payload.consentAgreedAt),
    consentContext: getNullableString(payload.consentContext),
    promotionCode: promotionValidation.promotion?.promotionCode ?? null,
    promotion: promotionValidation.promotion,
    amount,
  };

  const requiredFields = [
    parsedPayload.menuName,
    parsedPayload.restaurantName,
    parsedPayload.restaurantCategory,
    parsedPayload.restaurantPhone,
    parsedPayload.buyerName,
    parsedPayload.buyerPhone,
    parsedPayload.buyerEmail,
  ];

  if (requiredFields.some((field) => !field)) {
    return null;
  }

  if (!parsedPayload.termsAccepted || !parsedPayload.privacyAccepted || !parsedPayload.contentPolicyAccepted) {
    return null;
  }

  if (
    parsedPayload.buyerType === "business" &&
    (!parsedPayload.businessName ||
      !parsedPayload.representativeName ||
      !parsedPayload.businessNumber ||
      !parsedPayload.businessOpeningDate)
  ) {
    return null;
  }

  if (requestedProduct.requires_business_verification && !parsedPayload.businessProfileId) {
    return null;
  }

  return parsedPayload;
}

function getPaymentProduct(orderPayload: MenuOrderPayload) {
  const basicProduct = getPaymentProductDefinition(orderPayload.product_key);

  if (basicProduct) {
    return {
      key: basicProduct.product_key,
      name: basicProduct.name,
      amount: basicProduct.amount,
    };
  }

  if (orderPayload.plan_key === "large_screen") {
    return {
      key: "large_screen",
      name: "아티메뉴 디스플레이 생성권",
    };
  }

  if (orderPayload.plan_key === "qr_order") {
    return {
      key: "qr_order",
      name: "아티메뉴 오더 1.0 신청권",
    };
  }

  return {
    key: menuCreationProduct.key,
    name: menuCreationProduct.name,
  };
}

function getOrderPayloadDebug(value: unknown) {
  const payload = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const templateKey = getString(payload.template_key);
  const templateCategoryInput = getString(payload.template_category);
  const templateCategory = isTemplateCategoryKey(templateCategoryInput)
    ? templateCategoryInput
    : getTemplateCategoryFromKey(templateKey);
  const productKey = getString(payload.product_key);
  const requestedProduct = getPaymentProductDefinition(productKey);
  const planKey = getString(payload.plan_key) || "basic";
  const desiredSlug = normalizeMenuSlug(getString(payload.desiredSlug));
  const amount = typeof payload.amount === "number" ? payload.amount : Number(payload.amount);
  const rawSocialLinks = Array.isArray(payload.socialLinks) ? payload.socialLinks.slice(0, 3) : [];
  const socialLinksValidation = validateSocialLinks(
    rawSocialLinks.map((link) => {
      const socialLink = link && typeof link === "object" ? (link as Record<string, unknown>) : {};
      const type = getString(socialLink.type);

      return {
        type: isSocialLinkType(type) ? type : "",
        display_name: getString(socialLink.display_name),
        url: getString(socialLink.url),
      };
    })
  );
  const templateServiceType = getTemplateServiceTypeForPlan(planKey);
  const buyerTypeInput = getString(payload.buyerType);
  const buyerType = buyerTypeInput === "business" ? "business" : "individual";
  const requiredFields = {
    hasMenuName: Boolean(getString(payload.menuName)),
    hasRestaurantName: Boolean(getString(payload.restaurantName)),
    hasRestaurantCategory: Boolean(getString(payload.restaurantCategory) || templateCategory),
    hasRestaurantPhone: Boolean(getString(payload.restaurantPhone)),
    hasBuyerName: Boolean(getString(payload.buyerName)),
    hasBuyerPhone: Boolean(getString(payload.buyerPhone)),
    hasBuyerEmail: Boolean(getString(payload.buyerEmail)),
    hasBusinessName: buyerType !== "business" || Boolean(getNullableString(payload.businessName)),
    hasRepresentativeName: buyerType !== "business" || Boolean(getNullableString(payload.representativeName)),
    hasBusinessNumber: buyerType !== "business" || Boolean(getNullableString(payload.businessNumber)),
    hasBusinessOpeningDate: buyerType !== "business" || Boolean(getNullableString(payload.businessOpeningDate)),
    hasBusinessProfileId:
      !requestedProduct?.requires_business_verification || Boolean(getNullableString(payload.businessProfileId)),
    termsAccepted: payload.termsAccepted === true,
    privacyAccepted: payload.privacyAccepted === true,
    contentPolicyAccepted: payload.contentPolicyAccepted === true,
  };

  return {
    productKey,
    planKey,
    templateKey,
    templateServiceType,
    hasTemplateCategory: Boolean(templateCategory),
    desiredSlug,
    amount,
    expectedAmount: requestedProduct?.amount,
    hasRequestedProduct: Boolean(requestedProduct),
    planType: getString(payload.plan_type),
    expectedPlanType: requestedProduct?.plan_type,
    paymentType: getString(payload.payment_type),
    expectedPaymentType: requestedProduct?.payment_type,
    billingCycle: getString(payload.billing_cycle),
    expectedBillingCycle: requestedProduct?.billing_cycle,
    socialLinksOk: socialLinksValidation.ok,
    socialLinksMessage: socialLinksValidation.message,
    templateSupported: isTemplateSupportedForCheckout(templateKey, templateServiceType),
    requiredFields,
  };
}

async function getCompletedMenuFromOrder(
  supabase: Awaited<ReturnType<typeof createClient>>,
  orderId: string,
  menuSiteId: string | null,
  paymentRecordId?: string
): Promise<ExistingPaymentCompletion> {
  if (!menuSiteId) {
    return {
      kind: "incomplete",
      message: "결제 처리 흔적은 있지만 연결된 메뉴판이 없습니다. 관리자 확인이 필요합니다.",
    };
  }

  const { data: existingSite } = await supabase
    .from("menu_sites")
    .select("id, slug")
    .eq("id", menuSiteId)
    .maybeSingle();

  if (!existingSite) {
    return {
      kind: "incomplete",
      message: "결제 처리 흔적은 있지만 메뉴판 정보를 찾지 못했습니다. 관리자 확인이 필요합니다.",
    };
  }

  return {
    kind: "completed",
    orderId,
    paymentRecordId,
    menuSiteId: existingSite.id,
    slug: existingSite.slug,
  };
}

async function findExistingPaymentCompletion(
  supabase: Awaited<ReturnType<typeof createClient>>,
  paymentId: string
): Promise<ExistingPaymentCompletion | null> {
  const { data: existingOrder, error: orderError } = await supabase
    .from("orders")
    .select("id, menu_site_id")
    .eq("payment_id", paymentId)
    .maybeSingle();

  if (orderError) {
    console.error("[payment-complete] existing order check failed", {
      paymentId,
      message: orderError.message,
    });
  }

  if (existingOrder) {
    const { data: paymentForOrder, error: paymentForOrderError } = await supabase
      .from("payments")
      .select("id")
      .eq("order_id", existingOrder.id)
      .eq("payment_id", paymentId)
      .maybeSingle();

    if (paymentForOrderError) {
      console.error("[payment-complete] payment link check failed", {
        paymentId,
        orderId: existingOrder.id,
        message: paymentForOrderError.message,
      });
    }

    if (!paymentForOrder) {
      return {
        kind: "incomplete",
        message: "주문과 메뉴판은 존재하지만 결제 기록 연결이 완료되지 않았습니다.",
      };
    }

    return getCompletedMenuFromOrder(supabase, existingOrder.id, existingOrder.menu_site_id, paymentForOrder.id);
  }

  const paymentQueries = [
    supabase.from("payments").select("id, status, order_id").eq("payment_id", paymentId).maybeSingle(),
    supabase.from("payments").select("id, status, order_id").eq("portone_payment_id", paymentId).maybeSingle(),
  ];
  const [paymentByIdResult, paymentByPortOneIdResult] = await Promise.all(paymentQueries);
  const existingPayment = paymentByIdResult.data ?? paymentByPortOneIdResult.data;
  const paymentError = paymentByIdResult.error ?? paymentByPortOneIdResult.error;

  if (paymentError) {
    console.error("[payment-complete] existing payment check failed", {
      paymentId,
      message: paymentError.message,
    });
  }

  if (!existingPayment) {
    return null;
  }

  if (!existingPayment.order_id) {
    return {
      kind: "incomplete",
      message: "결제 기록은 이미 존재하지만 연결된 주문이 없습니다. 관리자 확인이 필요합니다.",
    };
  }

  const { data: orderForPayment, error: orderForPaymentError } = await supabase
    .from("orders")
    .select("id, menu_site_id")
    .eq("id", existingPayment.order_id)
    .maybeSingle();

  if (orderForPaymentError || !orderForPayment) {
    return {
      kind: "incomplete",
      message: "결제 기록은 이미 존재하지만 연결된 주문을 찾지 못했습니다. 관리자 확인이 필요합니다.",
    };
  }

  return getCompletedMenuFromOrder(supabase, orderForPayment.id, orderForPayment.menu_site_id, existingPayment.id);
}

async function findExistingPaymentRecord(
  supabase: Awaited<ReturnType<typeof createClient>>,
  paymentId: string
) {
  const { data, error } = await supabase
    .from("payments")
    .select("id, status")
    .eq("payment_id", paymentId)
    .maybeSingle();

  if (error) {
    return null;
  }

  return data;
}

async function findProvisionedMenuSiteByPaymentId(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  paymentId: string
): Promise<MenuSiteResult | null> {
  const { data, error } = await supabase
    .from("menu_sites")
    .select("id, slug")
    .eq("user_id", userId)
    .contains("settings", { source: "payment_complete", payment_id: paymentId })
    .maybeSingle();

  if (error) {
    console.error("[payment-complete] provisioned menu lookup failed", {
      paymentId,
      userId,
      message: error.message,
    });
    throw new Error("결제와 연결된 메뉴판 확인에 실패했습니다.");
  }

  return data as MenuSiteResult | null;
}

async function cleanupMenuSiteAfterPaymentFailure(
  supabase: Awaited<ReturnType<typeof createClient>>,
  menuSite: MenuSiteResult,
  paymentId: string,
  reason: string
) {
  const { error } = await supabase.from("menu_sites").delete().eq("id", menuSite.id);

  if (error) {
    console.error("[payment-complete] menu site cleanup failed", {
      paymentId,
      menuSiteId: menuSite.id,
      slug: menuSite.slug,
      reason,
      message: error.message,
    });
  }
}

async function createIncompletePaymentRecords(
  supabase: Awaited<ReturnType<typeof createClient>> | ReturnType<typeof createAdminClient>,
  userId: string,
  userEmail: string | null | undefined,
  paymentId: string,
  orderPayload: MenuOrderPayload,
  verifiedPayment: VerifiedPayment,
  failureMessage: string
) {
  const product = getPaymentProduct(orderPayload);
  const rawPayload = JSON.parse(
    JSON.stringify({
      failure_reason: failureMessage,
      manual_review_required: true,
      desired_slug: orderPayload.desiredSlug,
      portone_payment: verifiedPayment.raw,
      order_payload: orderPayload,
    })
  ) as Json;

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      user_id: userId,
      menu_site_id: null,
      product_key: product.key,
      template_key: orderPayload.template_key,
      order_name: product.name,
      payment_id: paymentId,
      customer_name: userEmail ?? null,
      buyer_name: orderPayload.buyerName,
      buyer_phone: orderPayload.buyerPhone,
      buyer_email: orderPayload.buyerEmail,
      business_name: orderPayload.businessName,
      business_number: orderPayload.businessNumber,
      raw_payload: rawPayload,
      status: "paid",
      total_amount: verifiedPayment.amount,
    })
    .select("id")
    .single();

  if (orderError) {
    console.error("[payment-complete] incomplete order record failed", {
      paymentId,
      desiredSlug: orderPayload.desiredSlug,
      message: orderError.message,
    });
    return;
  }

  const { error: paymentError } = await supabase.from("payments").insert({
    user_id: userId,
    order_id: order.id,
    product_key: product.key,
    template_key: orderPayload.template_key,
    payment_id: paymentId,
    portone_payment_id: paymentId,
    status: "paid",
    amount: verifiedPayment.amount,
    raw_payload: rawPayload,
  });

  if (paymentError) {
    console.error("[payment-complete] incomplete payment record failed", {
      paymentId,
      orderId: order.id,
      desiredSlug: orderPayload.desiredSlug,
      message: paymentError.message,
    });
  }
}

async function createMenuSiteWithStarterPreset(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  paymentId: string,
  orderPayload: MenuOrderPayload
) {
  const product = getPaymentProductDefinition(orderPayload.product_key) ?? personalTrialBasicProduct;
  const accessPeriod = getProductAccessPeriod(product);
  const menuSiteInsert: Database["public"]["Tables"]["menu_sites"]["Insert"] = {
    user_id: userId,
    name: orderPayload.menuName,
    slug: orderPayload.desiredSlug,
    template_key: orderPayload.template_key,
    template_category: orderPayload.template_category,
    status: "draft",
    restaurant_name: orderPayload.restaurantName,
    restaurant_category: orderPayload.restaurantCategory,
    restaurant_type: orderPayload.restaurantType,
    restaurant_address: orderPayload.restaurantAddress,
    restaurant_phone: orderPayload.restaurantPhone,
    opening_hours: orderPayload.openingHours,
    map_url: orderPayload.mapUrl,
    intro_title: orderPayload.introTitle,
    intro_description: orderPayload.introDescription,
    brand_description: orderPayload.brandDescription,
    menu_cover_title: orderPayload.menuCoverTitle,
    menu_cover_description: orderPayload.menuCoverDescription,
    menu_cover_label: orderPayload.menuCoverLabel,
    about_description: orderPayload.aboutDescription,
    business_name: orderPayload.businessName,
    instagram_url: orderPayload.instagramUrl,
    notes: orderPayload.notes,
    settings: {
      source: "payment_complete",
      payment_id: paymentId,
      table_order: { ...NEW_MENU_TABLE_ORDER_SETTINGS },
      product_key: product.product_key,
      plan_type: product.plan_type,
      payment_type: product.payment_type,
      billing_cycle: product.billing_cycle,
      access_starts_at: accessPeriod.accessStartsAt,
      access_expires_at: accessPeriod.accessExpiresAt,
      data_retention_until: accessPeriod.dataRetentionUntil,
      auto_renewal: product.is_subscription,
      buyer_email: orderPayload.buyerEmail,
    },
  };

  let { data: menuSite, error: menuSiteError } = await supabase
    .from("menu_sites")
    .insert(menuSiteInsert)
    .select("id, slug")
    .single();

  if (menuSiteError) {
    if (isMenuSiteSlugDuplicateError(menuSiteError)) {
      throw new Error(SLUG_DUPLICATE_AFTER_PAYMENT_MESSAGE);
    }

    if (isUniqueViolation(menuSiteError)) {
      const existingMenuSite = await findProvisionedMenuSiteByPaymentId(supabase, userId, paymentId);
      if (existingMenuSite) {
        throw new PaymentProvisioningRaceError();
      }

      throw new Error("동일 결제 식별자의 메뉴판 연결을 확인할 수 없습니다. 관리자 확인이 필요합니다.");
    }

    const minimalMenuSiteInsert: LooseInsert = {
      user_id: userId,
      name: orderPayload.menuName,
      slug: orderPayload.desiredSlug,
      template_key: orderPayload.template_key,
      status: "draft",
      restaurant_name: orderPayload.restaurantName,
      restaurant_category: orderPayload.restaurantCategory,
      restaurant_address: orderPayload.restaurantAddress,
      restaurant_phone: orderPayload.restaurantPhone,
      opening_hours: orderPayload.openingHours,
      map_url: orderPayload.mapUrl,
      intro_title: orderPayload.introTitle,
      intro_description: orderPayload.introDescription,
      brand_description: orderPayload.brandDescription,
      menu_cover_title: orderPayload.menuCoverTitle,
      menu_cover_description: orderPayload.menuCoverDescription,
      about_description: orderPayload.aboutDescription,
      instagram_url: orderPayload.instagramUrl,
      notes: orderPayload.notes,
      settings: {
        source: "payment_complete",
        payment_id: paymentId,
        table_order: { ...NEW_MENU_TABLE_ORDER_SETTINGS },
        product_key: product.product_key,
        plan_type: product.plan_type,
      },
    };
    const fallbackResult = await supabase
      .from("menu_sites")
      .insert(minimalMenuSiteInsert as never)
      .select("id, slug")
      .single();

    menuSite = fallbackResult.data;
    menuSiteError = fallbackResult.error;

    if (menuSiteError) {
      if (isMenuSiteSlugDuplicateError(menuSiteError)) {
        throw new Error(SLUG_DUPLICATE_AFTER_PAYMENT_MESSAGE);
      }

      if (isUniqueViolation(menuSiteError)) {
        const existingMenuSite = await findProvisionedMenuSiteByPaymentId(supabase, userId, paymentId);
        if (existingMenuSite) {
          throw new PaymentProvisioningRaceError();
        }
      }

      throw new Error(`메뉴판 생성에 실패했습니다: ${menuSiteError.message}`);
    }
  }

  const createdMenuSite = menuSite as MenuSiteResult;
  await createStarterMenuData(
    supabase,
    createdMenuSite.id,
    orderPayload.template_key,
    orderPayload.restaurantCategory,
    orderPayload.template_category,
    orderPayload.plan_key
  );
  await createMenuSocialLinks(supabase, createdMenuSite.id, orderPayload.socialLinks);

  return createdMenuSite;
}

async function createMenuSocialLinks(
  supabase: Awaited<ReturnType<typeof createClient>>,
  menuSiteId: string,
  socialLinks: MenuOrderPayload["socialLinks"]
) {
  const normalizedSocialLinks = socialLinks ?? [];

  if (normalizedSocialLinks.length === 0) {
    return;
  }

  const { data: existingLinks, error: existingLinksError } = await supabase
    .from("menu_social_links")
    .select("type")
    .eq("menu_site_id", menuSiteId);

  if (existingLinksError) {
    console.error("menu_social_links existing check failed", {
      menuSiteId,
      message: existingLinksError.message,
    });
    return;
  }

  const usedTypes = new Set((existingLinks ?? []).map((link) => link.type));
  const availableSlots = Math.max(0, MENU_LIMITS.maxSocialLinksPerSite - usedTypes.size);
  const nextLinks = normalizedSocialLinks.filter((link) => !usedTypes.has(link.type)).slice(0, availableSlots);

  if (nextLinks.length === 0) {
    return;
  }

  const inserts: Database["public"]["Tables"]["menu_social_links"]["Insert"][] = nextLinks.map((link, index) => ({
    menu_site_id: menuSiteId,
    type: link.type,
    label: link.label,
    display_name: link.display_name,
    url: link.url,
    visible: true,
    sort_order: usedTypes.size + index,
  }));

  const { error } = await supabase.from("menu_social_links").insert(inserts);

  if (!error) {
    return;
  }

  const fallbackInserts: Database["public"]["Tables"]["menu_social_links"]["Insert"][] = nextLinks.map((link, index) => ({
    menu_site_id: menuSiteId,
    type: link.type,
    label: link.display_name || link.label,
    url: link.url,
    visible: true,
    sort_order: usedTypes.size + index,
  }));
  const { error: fallbackError } = await supabase.from("menu_social_links").insert(fallbackInserts);

  if (fallbackError) {
    console.error("menu_social_links insert failed", {
      menuSiteId,
      message: fallbackError.message,
    });
  }
}

async function createOrderRecord(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  userEmail: string | null | undefined,
  paymentId: string,
  menuSiteId: string,
  orderPayload: MenuOrderPayload,
  verifiedPayment: VerifiedPayment
): Promise<OrderResult> {
  const product = getPaymentProduct(orderPayload);
  const { data: existingOrder, error: existingOrderError } = await supabase
    .from("orders")
    .select("id, menu_site_id")
    .eq("user_id", userId)
    .eq("payment_id", paymentId)
    .maybeSingle();

  if (existingOrderError) {
    throw new Error(`기존 주문 기록 확인에 실패했습니다: ${existingOrderError.message}`);
  }

  if (existingOrder) {
    if (existingOrder.menu_site_id && existingOrder.menu_site_id !== menuSiteId) {
      throw new Error("동일 결제가 다른 메뉴판에 연결되어 있습니다. 관리자 확인이 필요합니다.");
    }

    if (!existingOrder.menu_site_id) {
      const { error: linkError } = await supabase
        .from("orders")
        .update({ menu_site_id: menuSiteId, status: "paid" })
        .eq("id", existingOrder.id)
        .eq("user_id", userId);

      if (linkError) {
        throw new Error(`기존 주문과 메뉴판 연결에 실패했습니다: ${linkError.message}`);
      }
    }

    return { id: existingOrder.id };
  }

  let { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      user_id: userId,
      menu_site_id: menuSiteId,
      product_key: product.key,
      template_key: orderPayload.template_key,
      order_name: product.name,
      payment_id: paymentId,
      customer_name: userEmail ?? null,
      buyer_name: orderPayload.buyerName,
      buyer_phone: orderPayload.buyerPhone,
      buyer_email: orderPayload.buyerEmail,
      business_name: orderPayload.businessName,
      business_number: orderPayload.businessNumber,
      raw_payload: orderPayload as unknown as Json,
      status: "paid",
      total_amount: verifiedPayment.amount,
    })
    .select("id")
    .single();

  if (orderError) {
    if (isUniqueViolation(orderError)) {
      const { data: concurrentOrder, error: concurrentOrderError } = await supabase
        .from("orders")
        .select("id, user_id, menu_site_id, product_key")
        .eq("payment_id", paymentId)
        .maybeSingle();

      if (concurrentOrderError || !concurrentOrder) {
        throw new Error("동일 결제의 주문 기록을 재확인할 수 없습니다. 관리자 확인이 필요합니다.");
      }

      if (
        concurrentOrder.user_id !== userId ||
        (concurrentOrder.menu_site_id && concurrentOrder.menu_site_id !== menuSiteId) ||
        (concurrentOrder.product_key && concurrentOrder.product_key !== product.key)
      ) {
        throw new Error("동일 결제가 다른 주문 정보에 연결되어 있습니다. 관리자 확인이 필요합니다.");
      }

      if (!concurrentOrder.menu_site_id) {
        const { error: linkError } = await supabase
          .from("orders")
          .update({ menu_site_id: menuSiteId, status: "paid" })
          .eq("id", concurrentOrder.id)
          .eq("user_id", userId);

        if (linkError) {
          throw new Error(`기존 주문과 메뉴판 연결에 실패했습니다: ${linkError.message}`);
        }
      }

      return { id: concurrentOrder.id };
    }

    const fallbackResult = await supabase
      .from("orders")
      .insert(({
        user_id: userId,
        menu_site_id: menuSiteId,
        payment_id: paymentId,
        amount: verifiedPayment.amount,
        status: "paid",
        template_key: orderPayload.template_key,
      } satisfies LooseInsert) as never)
      .select("id")
      .single();

    order = fallbackResult.data;
    orderError = fallbackResult.error;

    if (orderError) {
      if (isUniqueViolation(orderError)) {
        const { data: concurrentOrder, error: concurrentOrderError } = await supabase
          .from("orders")
          .select("id, user_id, menu_site_id, product_key")
          .eq("payment_id", paymentId)
          .maybeSingle();

        if (
          concurrentOrderError ||
          !concurrentOrder ||
          concurrentOrder.user_id !== userId ||
          (concurrentOrder.menu_site_id && concurrentOrder.menu_site_id !== menuSiteId) ||
          (concurrentOrder.product_key && concurrentOrder.product_key !== product.key)
        ) {
          throw new Error("동일 결제의 주문 기록을 재확인할 수 없습니다. 관리자 확인이 필요합니다.");
        }

        if (!concurrentOrder.menu_site_id) {
          const { error: linkError } = await supabase
            .from("orders")
            .update({ menu_site_id: menuSiteId, status: "paid" })
            .eq("id", concurrentOrder.id)
            .eq("user_id", userId);

          if (linkError) {
            throw new Error(`기존 주문과 메뉴판 연결에 실패했습니다: ${linkError.message}`);
          }
        }

        return { id: concurrentOrder.id };
      }

      throw new Error(`주문 기록 저장에 실패했습니다: ${orderError.message}`);
    }
  }

  return order as OrderResult;
}

async function createPaymentRecord(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  paymentId: string,
  orderId: string,
  orderPayload: MenuOrderPayload,
  verifiedPayment: VerifiedPayment
): Promise<PaymentResult> {
  const product = getPaymentProduct(orderPayload);
  const rawPayload = JSON.parse(
    JSON.stringify({
      portone_payment: verifiedPayment.raw,
      product_key: product.key,
      order_payload: orderPayload,
    })
  ) as Json;
  const { data: existingPayment, error: existingPaymentError } = await supabase
    .from("payments")
    .select("id, order_id")
    .eq("user_id", userId)
    .eq("payment_id", paymentId)
    .maybeSingle();

  if (existingPaymentError) {
    throw new Error(`기존 결제 기록 확인에 실패했습니다: ${existingPaymentError.message}`);
  }

  if (existingPayment) {
    if (existingPayment.order_id && existingPayment.order_id !== orderId) {
      throw new Error("동일 결제가 다른 주문에 연결되어 있습니다. 관리자 확인이 필요합니다.");
    }

    if (!existingPayment.order_id) {
      const { error: linkError } = await supabase
        .from("payments")
        .update({ order_id: orderId, status: "paid" })
        .eq("id", existingPayment.id)
        .eq("user_id", userId);

      if (linkError) {
        throw new Error(`기존 결제와 주문 연결에 실패했습니다: ${linkError.message}`);
      }
    }

    return { id: existingPayment.id };
  }

  let { data: paymentRecord, error: paymentError } = await supabase
    .from("payments")
    .insert({
      user_id: userId,
      order_id: orderId,
      product_key: product.key,
      template_key: orderPayload.template_key,
      payment_id: paymentId,
      portone_payment_id: paymentId,
      status: "paid",
      amount: verifiedPayment.amount,
      raw_payload: rawPayload,
    })
    .select("id")
    .single();

  if (paymentError) {
    if (isUniqueViolation(paymentError)) {
      const [byPaymentId, byPortOneId, byOrderId] = await Promise.all([
        supabase
          .from("payments")
          .select("id, user_id, order_id, product_key, payment_id, portone_payment_id")
          .eq("payment_id", paymentId)
          .maybeSingle(),
        supabase
          .from("payments")
          .select("id, user_id, order_id, product_key, payment_id, portone_payment_id")
          .eq("portone_payment_id", paymentId)
          .maybeSingle(),
        supabase
          .from("payments")
          .select("id, user_id, order_id, product_key, payment_id, portone_payment_id")
          .eq("order_id", orderId)
          .maybeSingle(),
      ]);
      const queryError = byPaymentId.error ?? byPortOneId.error ?? byOrderId.error;
      const candidates = [byPaymentId.data, byPortOneId.data, byOrderId.data].filter(
        (candidate, index, all): candidate is NonNullable<typeof candidate> =>
          Boolean(candidate) && all.findIndex((item) => item?.id === candidate?.id) === index
      );
      const concurrentPayment = candidates.length === 1 ? candidates[0] : null;

      if (
        queryError ||
        !concurrentPayment ||
        concurrentPayment.user_id !== userId ||
        (concurrentPayment.order_id && concurrentPayment.order_id !== orderId) ||
        (concurrentPayment.product_key && concurrentPayment.product_key !== product.key) ||
        (concurrentPayment.payment_id !== paymentId && concurrentPayment.portone_payment_id !== paymentId)
      ) {
        throw new Error("동일 결제의 결제 기록을 재확인할 수 없습니다. 관리자 확인이 필요합니다.");
      }

      if (!concurrentPayment.order_id) {
        const { error: linkError } = await supabase
          .from("payments")
          .update({ order_id: orderId, status: "paid" })
          .eq("id", concurrentPayment.id)
          .eq("user_id", userId);

        if (linkError) {
          throw new Error(`기존 결제와 주문 연결에 실패했습니다: ${linkError.message}`);
        }
      }

      return { id: concurrentPayment.id };
    }

    const fallbackResult = await supabase
      .from("payments")
      .insert(({
        user_id: userId,
        payment_id: paymentId,
        status: "paid",
        amount: verifiedPayment.amount,
        raw_data: rawPayload,
      } satisfies LooseInsert) as never)
      .select("id")
      .single();

    paymentRecord = fallbackResult.data;
    paymentError = fallbackResult.error;

    if (paymentError) {
      if (isUniqueViolation(paymentError)) {
        const { data: concurrentPayment, error: concurrentPaymentError } = await supabase
          .from("payments")
          .select("id, user_id, order_id, product_key, payment_id, portone_payment_id")
          .eq("payment_id", paymentId)
          .maybeSingle();

        if (
          concurrentPaymentError ||
          !concurrentPayment ||
          concurrentPayment.user_id !== userId ||
          (concurrentPayment.order_id && concurrentPayment.order_id !== orderId) ||
          (concurrentPayment.product_key && concurrentPayment.product_key !== product.key)
        ) {
          throw new Error("동일 결제의 결제 기록을 재확인할 수 없습니다. 관리자 확인이 필요합니다.");
        }

        if (!concurrentPayment.order_id) {
          const { error: linkError } = await supabase
            .from("payments")
            .update({ order_id: orderId, status: "paid" })
            .eq("id", concurrentPayment.id)
            .eq("user_id", userId);

          if (linkError) {
            throw new Error(`기존 결제와 주문 연결에 실패했습니다: ${linkError.message}`);
          }
        }

        return { id: concurrentPayment.id };
      }

      throw new Error(`결제 기록 저장에 실패했습니다: ${paymentError.message}`);
    }
  }

  return paymentRecord as PaymentResult;
}

async function createServiceEntitlement(
  supabase: ReturnType<typeof createAdminClient>,
  userId: string,
  menuSiteId: string,
  orderPayload: MenuOrderPayload
) {
  const product = getPaymentProductDefinition(orderPayload.product_key) ?? personalTrialBasicProduct;
  const period = getProductAccessPeriod(product);
  const productKey = orderPayload.product_key ?? personalTrialBasicProduct.product_key;
  const planType = orderPayload.plan_type ?? personalTrialBasicProduct.plan_type;
  const { data: existingEntitlements, error: existingEntitlementError } = await supabase
    .from("service_entitlements")
    .select("id")
    .eq("user_id", userId)
    .eq("menu_site_id", menuSiteId)
    .eq("product_key", productKey)
    .eq("plan_type", planType)
    .neq("status", "deleted")
    .limit(1);

  if (existingEntitlementError) {
    if (isMissingRelationError(existingEntitlementError)) {
      console.warn("[payment-complete] service_entitlements table is not available yet", {
        menuSiteId,
        message: existingEntitlementError.message,
      });
      return;
    }

    throw new Error(`기존 서비스 이용 상태 확인에 실패했습니다: ${existingEntitlementError.message}`);
  }

  if ((existingEntitlements?.length ?? 0) > 0) {
    return;
  }

  const { error } = await supabase.from("service_entitlements").insert({
    user_id: userId,
    menu_site_id: menuSiteId,
    business_profile_id: orderPayload.businessProfileId ?? null,
    plan_type: planType,
    product_key: productKey,
    billing_type: orderPayload.payment_type ?? personalTrialBasicProduct.payment_type,
    billing_cycle: orderPayload.billing_cycle ?? personalTrialBasicProduct.billing_cycle,
    status: "active",
    access_starts_at: period.accessStartsAt,
    access_expires_at: period.accessExpiresAt,
    expired_at: null,
    data_retention_until: period.dataRetentionUntil,
    deleted_scheduled_at: null,
  });

  if (!error) {
    return;
  }

  if (isMissingRelationError(error)) {
    console.warn("[payment-complete] service_entitlements table is not available yet", {
      menuSiteId,
      message: error.message,
    });
    return;
  }

  if (isUniqueViolation(error)) {
    const { data: concurrentEntitlements, error: concurrentEntitlementError } = await supabase
      .from("service_entitlements")
      .select("id")
      .eq("user_id", userId)
      .eq("menu_site_id", menuSiteId)
      .eq("product_key", productKey)
      .eq("plan_type", planType)
      .neq("status", "deleted")
      .limit(1);

    if (!concurrentEntitlementError && (concurrentEntitlements?.length ?? 0) > 0) {
      return;
    }
  }

  throw new Error(`서비스 이용 상태 저장에 실패했습니다: ${error.message}`);
}

async function waitForExistingPaymentCompletion(
  supabase: Awaited<ReturnType<typeof createClient>>,
  paymentId: string
) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const completion = await findExistingPaymentCompletion(supabase, paymentId);
    if (completion?.kind === "completed") return completion;
    await waitForReplay(250);
  }

  return null;
}

async function respondWithExistingPaymentCompletion({
  userId,
  paymentId,
  orderPayload,
  completion,
}: {
  userId: string;
  paymentId: string;
  orderPayload: MenuOrderPayload;
  completion: Extract<ExistingPaymentCompletion, { kind: "completed" }>;
}) {
  const adminSupabase = createAdminClient();
  await createServiceEntitlement(adminSupabase, userId, completion.menuSiteId, orderPayload);
  const aiCreditGrant = await grantAiWelcomeCreditsForFirstMenuCreation({
    adminSupabase,
    userId,
    menuSiteId: completion.menuSiteId,
  });

  if (!aiCreditGrant.ok) {
    throw Object.assign(new Error("AI 크레딧 테이블 migration 적용이 필요합니다."), aiCreditGrant.error ?? {});
  }

  await createPaymentPaidNotification({
    userId,
    paymentId,
    orderId: completion.orderId,
    paymentRecordId: completion.paymentRecordId ?? null,
    menuSiteId: completion.menuSiteId,
    productKey: orderPayload.product_key ?? personalTrialBasicProduct.product_key,
    amount: orderPayload.amount,
  });

  return NextResponse.json({
    ok: true,
    message: "이미 처리된 결제입니다.",
    paymentId,
    orderId: completion.orderId,
    paymentRecordId: completion.paymentRecordId,
    menuSiteId: completion.menuSiteId,
    slug: completion.slug,
    alreadyProcessed: true,
  });
}

function createMockPortOnePayment(paymentId: string, orderPayload: MenuOrderPayload): VerifiedPayment {
  // development 전용 DB 생성 흐름 테스트입니다. production에서는 portOneMockEnabled가 절대 true가 되지 않습니다.
  if (!portOneMockEnabled || !paymentId.startsWith("mock_")) {
    throw new Error("mock 결제 검증은 development 환경에서 PORTONE_MOCK_ENABLED=true와 mock_ paymentId로만 사용할 수 있습니다.");
  }

  const product = getPaymentProduct(orderPayload);
  const raw: PortOnePayment = {
    id: paymentId,
    paymentId,
    status: "PAID",
    orderName: product.name,
    currency: menuCreationProduct.currency,
    amount: product.amount ?? orderPayload.amount,
    customData: {
      product_key: product.key,
      plan_type: orderPayload.plan_type,
      payment_type: orderPayload.payment_type,
      billing_cycle: orderPayload.billing_cycle,
      plan_key: orderPayload.plan_key,
      buyer_type: orderPayload.buyerType,
      template_key: orderPayload.template_key,
      template_category: orderPayload.template_category,
      desired_slug: orderPayload.desiredSlug,
      mock: true,
    },
  };

  return {
    id: paymentId,
    amount: product.amount ?? orderPayload.amount,
    status: "PAID",
    raw,
  };
}

async function getPortOnePayment(paymentId: string) {
  const apiSecret = requirePortOneApiSecret();
  const response = await fetch(`https://api.portone.io/payments/${encodeURIComponent(paymentId)}`, {
    method: "GET",
    headers: {
      Authorization: `PortOne ${apiSecret}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`PortOne 결제 조회 실패: ${response.status} ${body}`);
  }

  return (await response.json()) as PortOnePayment;
}

async function verifyPayment(paymentId: string, orderPayload: MenuOrderPayload): Promise<VerifiedPayment> {
  if (portOneMockEnabled && paymentId.startsWith("mock_")) {
    return createMockPortOnePayment(paymentId, orderPayload);
  }

  const portOnePayment = await getPortOnePayment(paymentId);
  const verifiedPaymentId = portOnePayment.id ?? portOnePayment.paymentId;
  const verifiedAmount = getPaymentAmount(portOnePayment);
  const product = getPaymentProduct(orderPayload);
  const verifiedCurrency = portOnePayment.currency;
  const customProductKey = portOnePayment.customData?.product_key ?? portOnePayment.customData?.productKey;
  const customPlanType = portOnePayment.customData?.plan_type ?? portOnePayment.customData?.planType;
  const customPaymentType = portOnePayment.customData?.payment_type ?? portOnePayment.customData?.paymentType;
  const customBillingCycle = portOnePayment.customData?.billing_cycle ?? portOnePayment.customData?.billingCycle;
  const customPlanKey = portOnePayment.customData?.plan_key ?? portOnePayment.customData?.planKey;
  const customTemplateKey = portOnePayment.customData?.template_key ?? portOnePayment.customData?.templateKey;
  const customTemplateCategory = portOnePayment.customData?.template_category ?? portOnePayment.customData?.templateCategory;
  const customDesiredSlug = portOnePayment.customData?.desired_slug ?? portOnePayment.customData?.desiredSlug;

  if (verifiedPaymentId && verifiedPaymentId !== paymentId) {
    throw new Error("조회한 결제 ID가 요청한 paymentId와 일치하지 않습니다.");
  }

  if (portOnePayment.status !== "PAID") {
    throw new Error(`결제가 완료 상태가 아닙니다. 현재 상태: ${portOnePayment.status ?? "unknown"}`);
  }

  if (verifiedAmount !== orderPayload.amount) {
    throw new Error(`결제 금액이 일치하지 않습니다. 요청 금액: ${orderPayload.amount}, 결제 금액: ${verifiedAmount ?? "unknown"}`);
  }

  if (verifiedCurrency && verifiedCurrency !== menuCreationProduct.currency && verifiedCurrency !== `CURRENCY_${menuCreationProduct.currency}`) {
    throw new Error(`결제 통화가 일치하지 않습니다. 요청 통화: ${menuCreationProduct.currency}, 결제 통화: ${verifiedCurrency}`);
  }

  if (portOnePayment.orderName && portOnePayment.orderName !== product.name) {
    throw new Error("결제 주문명이 요청 상품과 일치하지 않습니다.");
  }

  if (customProductKey && customProductKey !== product.key) {
    throw new Error("결제 요청의 product_key와 완료 요청의 product_key가 일치하지 않습니다.");
  }

  if (customPlanType && customPlanType !== orderPayload.plan_type) {
    throw new Error("결제 요청의 plan_type과 완료 요청의 plan_type이 일치하지 않습니다.");
  }

  if (customPaymentType && customPaymentType !== orderPayload.payment_type) {
    throw new Error("결제 요청의 payment_type과 완료 요청의 payment_type이 일치하지 않습니다.");
  }

  if (customBillingCycle && customBillingCycle !== orderPayload.billing_cycle) {
    throw new Error("결제 요청의 billing_cycle과 완료 요청의 billing_cycle이 일치하지 않습니다.");
  }

  if (customPlanKey && customPlanKey !== orderPayload.plan_key) {
    throw new Error("결제 요청의 plan_key와 완료 요청의 plan_key가 일치하지 않습니다.");
  }

  if (customTemplateKey && customTemplateKey !== orderPayload.template_key) {
    throw new Error("결제 요청의 template_key와 완료 요청의 template_key가 일치하지 않습니다.");
  }

  if (customTemplateCategory && customTemplateCategory !== orderPayload.template_category) {
    throw new Error("결제 요청의 template_category와 완료 요청의 template_category가 일치하지 않습니다.");
  }

  if (customDesiredSlug && customDesiredSlug !== orderPayload.desiredSlug) {
    throw new Error("결제 요청의 desired_slug와 완료 요청의 desired_slug가 일치하지 않습니다.");
  }

  return {
    id: paymentId,
    amount: verifiedAmount,
    status: "PAID",
    raw: portOnePayment,
  };
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return jsonError("로그인이 필요합니다.", 401);
  }

  let body: CompletePaymentRequest;

  try {
    body = (await request.json()) as CompletePaymentRequest;
  } catch {
    return jsonError("요청 본문이 올바른 JSON이 아닙니다.");
  }

  const paymentId = typeof body.paymentId === "string" ? body.paymentId.trim() : "";
  const orderSource = body.order ?? body.orderPayload;
  const orderPayload = parseOrderPayload(orderSource);
  const requestedPlanKey = orderSource && typeof orderSource === "object"
    ? getString((orderSource as Record<string, unknown>).plan_key) || "basic"
    : "basic";
  const requestedTemplateKey = orderSource && typeof orderSource === "object"
    ? getString((orderSource as Record<string, unknown>).template_key)
    : typeof body.template_key === "string"
      ? body.template_key.trim()
      : "";
  const templateKey = orderPayload?.template_key ?? requestedTemplateKey;

  if (!paymentId) {
    return jsonError("paymentId가 없습니다.");
  }

  if (!isTemplateKey(templateKey)) {
    return jsonError("template_key가 올바르지 않습니다.");
  }

  if (!isTemplateSupportedForCheckout(templateKey, getTemplateServiceTypeForPlan(requestedPlanKey))) {
    console.error("[payment-complete] template service validation failed", {
      paymentId,
      requestedPlanKey,
      requestedTemplateKey,
      templateKey,
      productKey: orderPayload?.product_key,
      planType: orderPayload?.plan_type,
      hasOrderPayload: Boolean(orderPayload),
    });
    return jsonError("선택한 상품에서 사용할 수 없는 템플릿입니다.");
  }

  if (!orderPayload) {
    console.error("[payment-complete] order payload parse failed", {
      paymentId,
      requestedPlanKey,
      requestedTemplateKey,
      debug: getOrderPayloadDebug(orderSource),
    });
    return jsonError("메뉴판 생성을 위한 주문 payload가 올바르지 않습니다.");
  }

  if (orderPayload.payment_type === "subscription") {
    // TODO(billing): 사업자 자동결제 구현 시 businessProfileId 소유권, verified 상태,
    // business_profiles.verification_status, business_basic/display 월 product_key,
    // billing_cycle 매칭, billing key 생성 성공, subscription 생성 성공 후 entitlement 생성,
    // subscription renewal 처리를 별도 API에서 검증합니다.
    return jsonError(
      "사업자 월 자동결제는 빌링키 결제 경로로 진행해주세요.",
      501
    );
  }

  const existingCompletion = await findExistingPaymentCompletion(supabase, paymentId);

  if (existingCompletion?.kind === "completed") {
    try {
      return await respondWithExistingPaymentCompletion({
        userId: user.id,
        paymentId,
        orderPayload,
        completion: existingCompletion,
      });
    } catch (error) {
      const debugContext = {
        step: "ai_menu_creation_grant_rpc" as const,
        debugCode: "AI_MENU_CREATION_GRANT_RPC_FAILED",
        paymentId,
        userId: user.id,
        menuSiteId: existingCompletion.menuSiteId,
        productKey: orderPayload.product_key ?? personalTrialBasicProduct.product_key,
        planType: orderPayload.plan_type ?? personalTrialBasicProduct.plan_type,
        error: error instanceof Error ? error : null,
      };
      logSafePaymentCompleteError(debugContext);
      return jsonError(PAYMENT_COMPLETE_RECOVERY_MESSAGE, 500, debugContext);
    }
  }

  let recoveredMenuSite: MenuSiteResult | null;

  try {
    recoveredMenuSite = await findProvisionedMenuSiteByPaymentId(supabase, user.id, paymentId);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "결제 복구 상태 확인에 실패했습니다.", 500);
  }

  if (existingCompletion?.kind === "incomplete" && !recoveredMenuSite) {
    return jsonError(existingCompletion.message, 409);
  }

  const existingPayment = await findExistingPaymentRecord(supabase, paymentId);

  if (existingPayment?.status === "paid" && !recoveredMenuSite) {
    return jsonError("결제 기록은 이미 존재하지만 연결된 메뉴판을 찾지 못했습니다. 관리자 확인이 필요합니다.", 409);
  }

  let verifiedPayment: VerifiedPayment;

  try {
    verifiedPayment = await verifyPayment(paymentId, orderPayload);
  } catch (error) {
    console.error("[payment-complete] payment verification failed", {
      paymentId,
      productKey: orderPayload.product_key,
      planType: orderPayload.plan_type,
      templateKey: orderPayload.template_key,
      amount: orderPayload.amount,
      message: error instanceof Error ? error.message : "unknown",
    });
    return jsonError(error instanceof Error ? error.message : "결제 검증에 실패했습니다.", 502);
  }

  if (!recoveredMenuSite && orderPayload.product_key === personalTrialBasicProduct.product_key) {
    try {
      const hasPersonalTrial = await hasExistingPersonalTrial(supabase, user.id);

      if (hasPersonalTrial) {
        let writeSupabase: ReturnType<typeof createAdminClient> | Awaited<ReturnType<typeof createClient>> = supabase;

        try {
          writeSupabase = createAdminClient();
        } catch {
          writeSupabase = supabase;
        }

        await createIncompletePaymentRecords(writeSupabase, user.id, user.email, paymentId, orderPayload, verifiedPayment, DUPLICATE_PERSONAL_TRIAL_PAYMENT_MESSAGE);
        return jsonError(DUPLICATE_PERSONAL_TRIAL_PAYMENT_MESSAGE, 409, {
          step: "payment_verification",
          debugCode: "PERSONAL_TRIAL_ALREADY_USED_AFTER_PAYMENT",
          paymentId,
          userId: user.id,
          productKey: orderPayload.product_key ?? personalTrialBasicProduct.product_key,
          planType: orderPayload.plan_type ?? personalTrialBasicProduct.plan_type,
        });
      }
    } catch (error) {
      return jsonError(error instanceof Error ? error.message : "개인 체험 이용 이력 확인에 실패했습니다.", 500);
    }
  }

  let adminSupabase: ReturnType<typeof createAdminClient>;

  try {
    adminSupabase = createAdminClient();
  } catch {
    return jsonError("메뉴판 주소 확인 설정에 문제가 있습니다. 관리자 확인이 필요합니다.", 500);
  }

  const { data: existingSlug, error: existingSlugError } = recoveredMenuSite
    ? { data: null, error: null }
    : await adminSupabase.from("menu_sites").select("id").eq("slug", orderPayload.desiredSlug).maybeSingle();

  if (existingSlugError) {
    console.error("[payment-complete] slug check failed after payment verification", {
      paymentId,
      desiredSlug: orderPayload.desiredSlug,
      message: existingSlugError.message,
    });
    return jsonError("메뉴판 주소 확인 중 문제가 발생했습니다. 관리자 확인이 필요합니다.", 500);
  }

  if (existingSlug) {
    await createIncompletePaymentRecords(supabase, user.id, user.email, paymentId, orderPayload, verifiedPayment, SLUG_DUPLICATE_AFTER_PAYMENT_MESSAGE);
    return jsonError(SLUG_DUPLICATE_AFTER_PAYMENT_MESSAGE, 409);
  }

  let menuSite: MenuSiteResult;
  const createdMenuSiteInRequest = !recoveredMenuSite;

  try {
    if (recoveredMenuSite) {
      menuSite = recoveredMenuSite;
      await ensurePurchasedMenuStarter(supabase, {
        menuSiteId: menuSite.id,
        templateKey: orderPayload.template_key,
        restaurantCategory: orderPayload.restaurantCategory,
        templateCategory: orderPayload.template_category,
        productKey: orderPayload.plan_key,
      });
      await createMenuSocialLinks(supabase, menuSite.id, orderPayload.socialLinks);
    } else {
      menuSite = await createMenuSiteWithStarterPreset(supabase, user.id, paymentId, orderPayload);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "메뉴판 생성 중 오류가 발생했습니다.";
    console.error("[payment-complete] menu site creation failed", {
      paymentId,
      productKey: orderPayload.product_key,
      planType: orderPayload.plan_type,
      templateKey: orderPayload.template_key,
      desiredSlug: orderPayload.desiredSlug,
      message,
    });

    if (error instanceof PaymentProvisioningRaceError) {
      try {
        const concurrentCompletion = await waitForExistingPaymentCompletion(supabase, paymentId);
        if (concurrentCompletion) {
          return await respondWithExistingPaymentCompletion({
            userId: user.id,
            paymentId,
            orderPayload,
            completion: concurrentCompletion,
          });
        }
      } catch (replayError) {
        return jsonError(replayError instanceof Error ? replayError.message : PAYMENT_COMPLETE_RECOVERY_MESSAGE, 500);
      }

      return jsonError("동일 결제의 메뉴판 생성이 진행 중입니다. 재결제하지 말고 잠시 후 완료 처리만 다시 확인해주세요.", 409);
    }

    if (message === SLUG_DUPLICATE_AFTER_PAYMENT_MESSAGE) {
      await createIncompletePaymentRecords(supabase, user.id, user.email, paymentId, orderPayload, verifiedPayment, message);
      return jsonError(message, 409);
    }

    return jsonError(message.includes("duplicate key value") ? SLUG_DUPLICATE_AFTER_PAYMENT_MESSAGE : message, 500);
  }

  let order: OrderResult;

  try {
    order = await createOrderRecord(supabase, user.id, user.email, paymentId, menuSite.id, orderPayload, verifiedPayment);
  } catch (error) {
    console.error("[payment-complete] order record creation failed", {
      paymentId,
      menuSiteId: menuSite.id,
      productKey: orderPayload.product_key,
      planType: orderPayload.plan_type,
      templateKey: orderPayload.template_key,
      message: error instanceof Error ? error.message : "unknown",
    });
    if (createdMenuSiteInRequest) {
      await cleanupMenuSiteAfterPaymentFailure(
        supabase,
        menuSite,
        paymentId,
        error instanceof Error ? error.message : "주문 기록 저장 중 알 수 없는 오류가 발생했습니다."
      );
    }
    return jsonError(error instanceof Error ? error.message : "주문 기록 저장 중 오류가 발생했습니다.", 500);
  }

  let paymentRecord: PaymentResult;

  try {
    paymentRecord = await createPaymentRecord(supabase, user.id, paymentId, order.id, orderPayload, verifiedPayment);
  } catch (error) {
    console.error("[payment-complete] payment record creation failed", {
      paymentId,
      orderId: order.id,
      productKey: orderPayload.product_key,
      planType: orderPayload.plan_type,
      templateKey: orderPayload.template_key,
      message: error instanceof Error ? error.message : "unknown",
    });
    return jsonError(error instanceof Error ? error.message : "결제 기록 저장 중 오류가 발생했습니다.", 500);
  }

  try {
    await createServiceEntitlement(adminSupabase, user.id, menuSite.id, orderPayload);
  } catch (error) {
    console.error("[payment-complete] service entitlement creation failed", {
      paymentId,
      menuSiteId: menuSite.id,
      productKey: orderPayload.product_key,
      planType: orderPayload.plan_type,
      templateKey: orderPayload.template_key,
      message: error instanceof Error ? error.message : "unknown",
    });
    return jsonError(error instanceof Error ? error.message : "서비스 이용 상태 저장 중 오류가 발생했습니다.", 500);
  }

  try {
    const aiCreditGrant = await grantAiWelcomeCreditsForFirstMenuCreation({
      adminSupabase,
      userId: user.id,
      menuSiteId: menuSite.id,
    });
    if (!aiCreditGrant.ok) {
      throw Object.assign(new Error("AI 크레딧 테이블 migration 적용이 필요합니다."), aiCreditGrant.error ?? {});
    }
  } catch (error) {
    const debugContext = {
      step: "ai_menu_creation_grant_rpc" as const,
      debugCode: "AI_MENU_CREATION_GRANT_RPC_FAILED",
      paymentId,
      userId: user.id,
      menuSiteId: menuSite.id,
      productKey: orderPayload.product_key ?? personalTrialBasicProduct.product_key,
      planType: orderPayload.plan_type ?? personalTrialBasicProduct.plan_type,
      error: error instanceof Error ? error : null,
    };
    logSafePaymentCompleteError(debugContext);
    return jsonError(PAYMENT_COMPLETE_RECOVERY_MESSAGE, 500, debugContext);
  }

  await createPaymentPaidNotification({
    userId: user.id,
    paymentId,
    orderId: order.id,
    paymentRecordId: paymentRecord.id,
    menuSiteId: menuSite.id,
    productKey: orderPayload.product_key ?? personalTrialBasicProduct.product_key,
    amount: verifiedPayment.amount,
  });

  return NextResponse.json({
    ok: true,
    message: "결제 검증이 완료되어 주문과 결제 기록을 저장했습니다.",
    paymentId,
    orderId: order.id,
    paymentRecordId: paymentRecord.id,
    menuSiteId: menuSite.id,
    slug: menuSite.slug,
  } satisfies PaymentCompleteResponse);
}
