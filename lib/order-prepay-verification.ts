/*
 * 선결제 결과 대조 (2026-12-14). PG가 돌려준 결제가 우리가 먼저 저장한 결제 시도와
 * 주문 ID·금액·통화·상태까지 모두 같아야 주문을 만든다. 하나라도 다르면 자동 전액 취소 대상이다.
 */
export type PrepayAttemptForCheck = { providerOrderId: string; amount: number; currency: "KRW" };
export type PrepayProviderResult = { orderId: string; totalAmount: number; currency: string; status: string };

export type PrepayCheck =
  | { ok: true }
  | { ok: false; reason: "ORDER_MISMATCH" | "AMOUNT_MISMATCH" | "CURRENCY_MISMATCH" | "NOT_PAID" };

/** 토스 결제 완료 상태는 DONE. 포트원은 PAID를 같은 의미로 넘긴다. */
const PAID_STATUSES = new Set(["DONE", "PAID"]);

export function checkPrepayResult(attempt: PrepayAttemptForCheck, result: PrepayProviderResult): PrepayCheck {
  if (result.orderId !== attempt.providerOrderId) return { ok: false, reason: "ORDER_MISMATCH" };
  if (result.currency !== attempt.currency) return { ok: false, reason: "CURRENCY_MISMATCH" };
  if (!Number.isInteger(result.totalAmount) || result.totalAmount !== attempt.amount) return { ok: false, reason: "AMOUNT_MISMATCH" };
  if (!PAID_STATUSES.has(result.status)) return { ok: false, reason: "NOT_PAID" };
  return { ok: true };
}

/** 금액이 다를 때만 PG 결제를 바로 되돌린다. 아직 결제 중(NOT_PAID)이면 기다린다. */
export function shouldAutoCancel(check: PrepayCheck) {
  return !check.ok && check.reason !== "NOT_PAID";
}
