import { getAllTemplates } from "@/lib/templates";
import {
  DISPLAY_CHECKOUT_QA_MOCK_BILLING_PREFIX,
  DISPLAY_CHECKOUT_QA_TEMPLATE_KEY,
} from "@/lib/display-checkout-qa-constants";

/**
 * 디스플레이 판매 (2026-12-10 오픈, 사용자 결정 "디스플레이 먼저 열기").
 * 다시 막아야 하면 여기만 false로 바꾼다. 월 구독만 새로 판다(연 결제는 기존 기록 호환용).
 */
export function isDisplayCheckoutEnabled() {
  return true;
}

/** 개발용 가짜 결제(빌링키 없이 구독 시작)만 켠다. 판매 여부와는 상관없다. */
export function isDisplayCheckoutQaEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.ENABLE_DISPLAY_CHECKOUT_QA === "true";
}

export function getDisplayCheckoutQaTemplates() {
  if (!isDisplayCheckoutQaEnabled()) return [];
  return getAllTemplates().filter((template) => template.key === DISPLAY_CHECKOUT_QA_TEMPLATE_KEY);
}

export function isDisplayCheckoutQaMockBillingKey(value: string | null | undefined) {
  return Boolean(value?.startsWith(DISPLAY_CHECKOUT_QA_MOCK_BILLING_PREFIX));
}
