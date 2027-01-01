import { normalizePurchaseAttemptId } from "@/lib/payment-provisioning-idempotency";

const BUSINESS_PURCHASE_ATTEMPT_STORAGE_KEY = "menulink:business-purchase-attempt:v1";

/** 같은 내용으로 다시 결제할 때 같은 구매 번호를 쓰게 한다. 구매 화면과 내 메뉴판의 결제하기가 함께 쓴다. */
export type PendingBusinessPurchaseAttempt = {
  purchaseAttemptId: string;
  contextKey: string;
  savedAt: number;
};

export function getOrCreateBusinessPurchaseAttempt(
  contextKey: string,
  inMemoryAttempt: PendingBusinessPurchaseAttempt | null
) {
  if (inMemoryAttempt?.contextKey === contextKey) {
    const existingId = normalizePurchaseAttemptId(inMemoryAttempt.purchaseAttemptId);
    if (existingId) return existingId;
  }

  if (typeof window === "undefined") return crypto.randomUUID();

  try {
    const rawValue = window.sessionStorage.getItem(BUSINESS_PURCHASE_ATTEMPT_STORAGE_KEY);
    if (rawValue) {
      const parsed = JSON.parse(rawValue) as Partial<PendingBusinessPurchaseAttempt>;
      const existingId = normalizePurchaseAttemptId(parsed.purchaseAttemptId);
      if (existingId && parsed.contextKey === contextKey) {
        return existingId;
      }
    }
  } catch {
    // A fresh attempt remains safe because the server still requires a valid attempt id.
  }

  const purchaseAttemptId = crypto.randomUUID();
  try {
    window.sessionStorage.setItem(
      BUSINESS_PURCHASE_ATTEMPT_STORAGE_KEY,
      JSON.stringify({ purchaseAttemptId, contextKey, savedAt: Date.now() } satisfies PendingBusinessPurchaseAttempt)
    );
  } catch {
    // Browser storage is best-effort; the in-memory id still protects this request.
  }
  return purchaseAttemptId;
}

export function clearBusinessPurchaseAttempt() {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.removeItem(BUSINESS_PURCHASE_ATTEMPT_STORAGE_KEY);
  } catch {
    // Ignore browser storage failures after a completed provisioning response.
  }
}
