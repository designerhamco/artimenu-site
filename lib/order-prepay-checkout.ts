/*
 * 손님 선결제 흐름의 순수 규칙 (2026-12-14). 서버(lib/server/order-prepay-checkout-service.ts)와 테스트가 함께 쓴다.
 */
import type { TossPayment } from "./order-pg-toss";

export type PrepayOutcome =
  | { outcome: "paid"; orderNumber: number; totalAmount: number; method: string | null }
  /** 돈이 나가지 않았다 (창 닫음 · 카드 거절 · 금액 불일치로 승인 전 중단). */
  | { outcome: "failed"; code: string; message: string }
  /** 결제는 됐지만 주문을 넣지 못해 전액 취소했다. */
  | { outcome: "cancelled"; code: string; message: string; amount: number }
  /** 취소까지 실패했거나 결과를 아직 모른다. 웹훅 · 매장이 이어서 처리한다. */
  | { outcome: "pending"; message: string };

/** finalize_prepay_order · quote_prepay_order 오류를 손님에게 보여 줄 이유로 바꾼다. */
export function prepayOrderFailure(message: string): { code: string; text: string } {
  if (message.includes("ORDER_PRICE_CHANGED")) return { code: "PRICE_CHANGED", text: "그사이 메뉴 가격이 바뀌었어요." };
  if (message.includes("not orderable") || message.includes("ORDER_CUSTOMIZATION_INVALID")) return { code: "ITEM_UNAVAILABLE", text: "그사이 품절되었거나 바뀐 메뉴가 있어요." };
  if (message.includes("ORDER_ACCESS_EXPIRED")) return { code: "ORDER_ACCESS_EXPIRED", text: "주문 이용 시간이 끝났어요. 테이블 QR을 다시 스캔해 주세요." };
  if (message.includes("ORDER_POINT_INACTIVE") || message.includes("ORDER_VISIT_INACTIVE") || message.includes("POINT_RECEPTION_UNAVAILABLE"))
    return { code: "ORDER_CLOSED", text: "지금은 이 테이블에서 주문을 받지 않아요." };
  return { code: "ORDER_FAILED", text: "주문을 넣지 못했어요." };
}

/** 결제창 이름: "아이스 아메리카노 외 2개" (토스 orderName은 100자까지). */
export function prepayOrderName(firstName: string | null | undefined, lineCount: number) {
  const name = (firstName ?? "").trim().slice(0, 60) || "주문";
  return lineCount > 1 ? `${name} 외 ${lineCount - 1}개` : name;
}

/** 완료 화면의 결제 수단 한 줄. 카드 회사 이름은 코드표가 필요해 '카드'로만 적는다. */
export function prepayMethodLabel(payment: Pick<TossPayment, "method" | "easyPay">) {
  if (payment.easyPay?.provider) return payment.easyPay.provider;
  if (payment.method === "카드" || payment.method === "CARD") return "카드";
  return payment.method ?? null;
}

/** 결제창 실패 코드 → 손님 문구. 사용자가 창을 닫은 경우만 따로 안내한다. */
export function prepayWindowFailure(code: string | null, message: string | null): { code: string; text: string } {
  if (code === "PAY_PROCESS_CANCELED" || code === "USER_CANCEL") return { code: "CANCELED", text: "결제를 취소했어요. 장바구니는 그대로 있어요." };
  return { code: code?.slice(0, 100) || "FAILED", text: (message ?? "").trim().slice(0, 200) || "결제가 되지 않았어요. 다시 시도해 주세요." };
}

/** 메뉴판 주소의 ?prepay=… 결과 (결과 화면에서 보여 줄 것만, 값은 모두 다시 검사한다). */
export type PrepayReturn =
  | { outcome: "paid"; orderNumber: number; amount: number; method: string | null }
  | { outcome: "failed"; code: string; message: string }
  | { outcome: "cancelled"; code: string; amount: number }
  | { outcome: "pending" };

/** 자동 취소 이유 코드 → 손님 문구(번역 키). */
export const PREPAY_CANCEL_REASONS: Record<string, string> = {
  PRICE_CHANGED: "그사이 메뉴 가격이 바뀌었어요.",
  ITEM_UNAVAILABLE: "그사이 품절되었거나 바뀐 메뉴가 있어요.",
  ORDER_ACCESS_EXPIRED: "주문 이용 시간이 끝났어요. 테이블 QR을 다시 스캔해 주세요.",
  ORDER_CLOSED: "지금은 이 테이블에서 주문을 받지 않아요.",
  ORDER_FAILED: "주문을 넣지 못했어요.",
};

export function readPrepayReturn(get: (key: string) => string | undefined): PrepayReturn | null {
  const outcome = get("prepay");
  const amount = Number(get("amount"));
  const code = get("code") ?? "";
  const validCode = /^[A-Z0-9_]{1,100}$/.test(code) ? code : "FAILED";
  if (outcome === "paid") {
    const orderNumber = Number(get("order"));
    if (!Number.isSafeInteger(orderNumber) || orderNumber < 1 || !Number.isSafeInteger(amount) || amount < 1) return null;
    const method = (get("method") ?? "").trim().slice(0, 40) || null;
    return { outcome, orderNumber, amount, method };
  }
  if (outcome === "failed") return { outcome, code: validCode, message: (get("message") ?? "").trim().slice(0, 200) };
  if (outcome === "cancelled") return { outcome, code: validCode, amount: Number.isSafeInteger(amount) && amount > 0 ? amount : 0 };
  if (outcome === "pending") return { outcome };
  return null;
}

/**
 * 시범 매장 명단 `ORDER_PREPAY_ALLOWED_SITE_IDS` (쉼표로 메뉴판 ID, `*` = 모든 매장).
 * 운영(Production)은 명단에 있는 매장만 연다: 명단이 비면 아무 매장도 열지 않는다.
 * Preview · 로컬은 명단이 비면 모든 매장을 연다(테스트 키 시험용).
 */
export function isPrepaySiteAllowed(
  menuSiteId: string,
  list = process.env.ORDER_PREPAY_ALLOWED_SITE_IDS,
  vercelEnv = process.env.VERCEL_ENV,
) {
  const ids = (list ?? "").split(",").map(id => id.trim()).filter(Boolean);
  if (ids.length === 0) return vercelEnv !== "production";
  return ids.includes("*") || ids.includes(menuSiteId);
}
