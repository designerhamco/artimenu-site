import { getMenuPlanSelection } from "./menu-plan-contract";
import {
  getPaymentProductDefinition,
  type PaymentProductKey,
} from "@/lib/payments";
import { getEarlyBirdMonthlyPrice } from "@/lib/template-subscription-pricing";
import { isOpenDiscountPeriod } from "@/lib/promotion-policy";
import type { ServiceTier } from "@/lib/service-tiers";

export type PromotionCodeType = "public";

export type AppliedPromotionSnapshot = {
  promotionCode: "OPEN";
  promotionName: "오픈 얼리버드 할인";
  promotionType: PromotionCodeType;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
};

type PromotionValidationInput = {
  productKey: string | null | undefined;
  promotionCode?: unknown;
  promotion?: unknown;
  menuDesignId?: string;
  serviceTier?: ServiceTier;
};

export const OPEN_PROMOTION_CODE = "OPEN";
export const OPEN_PROMOTION_NAME = "오픈 얼리버드 할인";

const OPEN_PROMOTION_PRODUCT_KEYS = new Set<PaymentProductKey>([
  "business_basic_single_monthly",
  "business_basic_multi_monthly",
  "business_display_monthly",
]);

function positiveInteger(value: unknown) {
  const numericValue = typeof value === "number" ? value : Number(value);
  return Number.isFinite(numericValue) ? Math.max(0, Math.floor(numericValue)) : 0;
}

export function normalizePromotionCode(value: unknown) {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

export function isOpenPromotionProduct(productKey: string | null | undefined): productKey is PaymentProductKey {
  return Boolean(productKey && OPEN_PROMOTION_PRODUCT_KEYS.has(productKey as PaymentProductKey));
}

export function getOpenPromotionSnapshot(productKey: string | null | undefined, now = new Date(), menuDesignId?: string, serviceTier?: ServiceTier): AppliedPromotionSnapshot | null {
  if (!isOpenDiscountPeriod(now) || !isOpenPromotionProduct(productKey)) return null;

  const product = getPaymentProductDefinition(productKey);
  if (!product) return null;

  const selection = menuDesignId ? getMenuPlanSelection(productKey, menuDesignId, undefined, serviceTier) : null;
  if (menuDesignId && !selection) return null;
  const earlyBirdAmount = selection?.earlyBirdAmount ?? getEarlyBirdMonthlyPrice(productKey);
  if (earlyBirdAmount === null) return null;

  const finalAmount = positiveInteger(earlyBirdAmount);
  const originalAmount = Math.max(finalAmount, positiveInteger(selection?.regularAmount ?? product.regular_amount));
  const discountAmount = Math.max(0, originalAmount - finalAmount);

  return {
    promotionCode: OPEN_PROMOTION_CODE,
    promotionName: OPEN_PROMOTION_NAME,
    promotionType: "public",
    originalAmount,
    discountAmount,
    finalAmount,
  };
}

export function getPromotionAwareChargeAmount(
  productKey: string | null | undefined,
  promotion: AppliedPromotionSnapshot | null,
  menuDesignId?: string,
  serviceTier?: ServiceTier,
) {
  const product = getPaymentProductDefinition(productKey);
  if (!product) return null;

  if (promotion) return positiveInteger(promotion.finalAmount);
  if (menuDesignId) return getMenuPlanSelection(productKey, menuDesignId, undefined, serviceTier)?.regularAmount ?? null;
  if (isOpenPromotionProduct(productKey)) {
    return positiveInteger(product.regular_amount);
  }

  return positiveInteger(product.amount);
}

export function getPromotionApplyResult(productKey: string | null | undefined, promotionCode: unknown, now = new Date(), menuDesignId?: string, serviceTier?: ServiceTier) {
  const normalizedCode = normalizePromotionCode(promotionCode);

  if (!normalizedCode) {
    return { ok: false as const, message: "프로모션 코드를 입력해주세요.", promotion: null };
  }

  if (normalizedCode !== OPEN_PROMOTION_CODE || !isOpenPromotionProduct(productKey)) {
    return { ok: false as const, message: "사용할 수 없는 프로모션 코드입니다.", promotion: null };
  }

  const promotion = getOpenPromotionSnapshot(productKey, now, menuDesignId, serviceTier);
  if (!promotion) {
    return { ok: false as const, message: "현재 적용 기간이 아닌 프로모션 코드입니다.", promotion: null };
  }

  return { ok: true as const, message: "오픈 얼리버드 할인이 적용되었습니다.", promotion };
}

function isPromotionSnapshotMatching(value: unknown, expected: AppliedPromotionSnapshot) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;

  const record = value as Record<string, unknown>;
  return normalizePromotionCode(record.promotionCode) === expected.promotionCode
    && record.promotionName === expected.promotionName
    && record.promotionType === expected.promotionType
    && positiveInteger(record.originalAmount) === expected.originalAmount
    && positiveInteger(record.discountAmount) === expected.discountAmount
    && positiveInteger(record.finalAmount) === expected.finalAmount;
}

export function validatePromotionForOrder({
  productKey,
  promotionCode,
  promotion,
  menuDesignId,
  serviceTier,
}: PromotionValidationInput):
  | { ok: true; promotion: AppliedPromotionSnapshot | null }
  | { ok: false; message: string } {
  const normalizedCode = normalizePromotionCode(promotionCode);

  if (!normalizedCode && !promotion) {
    return { ok: true, promotion: null };
  }

  const applyResult = getPromotionApplyResult(productKey, normalizedCode, new Date(), menuDesignId, serviceTier);
  if (!applyResult.ok || !applyResult.promotion) {
    return { ok: false, message: applyResult.message };
  }

  if (promotion && !isPromotionSnapshotMatching(promotion, applyResult.promotion)) {
    return { ok: false, message: "프로모션 적용 금액을 다시 확인해주세요." };
  }

  return { ok: true, promotion: applyResult.promotion };
}
