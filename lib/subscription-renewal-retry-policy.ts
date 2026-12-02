const DAY_MS = 24 * 60 * 60 * 1000;

export const SUBSCRIPTION_RENEWAL_SERVICE_GRACE_DAYS = 7;
export const SUBSCRIPTION_RENEWAL_MAX_ATTEMPTS = 3;
export const SUBSCRIPTION_RENEWAL_RETRY_OFFSETS_DAYS = [1, 3] as const;

export type SubscriptionRenewalFailureKind =
  | "soft_decline"
  | "hard_decline"
  | "technical_unknown"
  | "persistence";

export type SubscriptionRenewalFailureDebug = {
  portoneStatus?: number;
  portoneCode?: string;
  portoneType?: string;
  portoneMessage?: string;
  paymentStatus?: string;
};

const HARD_DECLINE_MARKERS = [
  "billing_key_not_found",
  "billing_key_deleted",
  "invalid_billing_key",
  "invalid_card",
  "card_expired",
  "expired_card",
  "card_closed",
  "card_disabled",
  "card_stopped",
  "stolen_card",
  "분실",
  "도난",
  "만료된 카드",
  "해지된 카드",
  "사용 정지",
  "유효하지 않은 빌링키",
] as const;

const SOFT_DECLINE_MARKERS = [
  "insufficient",
  "balance",
  "limit_exceeded",
  "exceeded_limit",
  "payment_failed",
  "declined",
  "temporary",
  "잔액 부족",
  "한도 초과",
  "승인 거절",
  "결제 실패",
  "일시적",
] as const;

function normalizeFailureText(debug: SubscriptionRenewalFailureDebug) {
  return [
    debug.portoneCode,
    debug.portoneType,
    debug.portoneMessage,
    debug.paymentStatus,
  ].filter(Boolean).join(" ").toLocaleLowerCase("en-US");
}

export function classifySubscriptionRenewalFailure(
  debug: SubscriptionRenewalFailureDebug,
): Exclude<SubscriptionRenewalFailureKind, "persistence"> {
  const normalized = normalizeFailureText(debug);

  if (HARD_DECLINE_MARKERS.some((marker) => normalized.includes(marker))) {
    return "hard_decline";
  }

  if (SOFT_DECLINE_MARKERS.some((marker) => normalized.includes(marker))) {
    return "soft_decline";
  }

  if (debug.portoneStatus === 429 || (debug.portoneStatus ?? 0) >= 500) {
    return "technical_unknown";
  }

  if (debug.paymentStatus === "FAILED") {
    return "soft_decline";
  }

  return "technical_unknown";
}

export function getSubscriptionRenewalPaymentId(basePaymentId: string, attemptNumber: number) {
  return attemptNumber <= 1 ? basePaymentId : `${basePaymentId}_retry${attemptNumber}`;
}

export function getSubscriptionRenewalFailureSchedule({
  failureStartedAt,
  completedAttemptCount,
  failureKind,
}: {
  failureStartedAt: Date;
  completedAttemptCount: number;
  failureKind: SubscriptionRenewalFailureKind;
}) {
  const graceEndsAt = new Date(
    failureStartedAt.getTime() + SUBSCRIPTION_RENEWAL_SERVICE_GRACE_DAYS * DAY_MS,
  );
  const retryOffset = failureKind === "soft_decline"
    ? SUBSCRIPTION_RENEWAL_RETRY_OFFSETS_DAYS[completedAttemptCount - 1]
    : undefined;
  const nextRetryAt = typeof retryOffset === "number"
    ? new Date(failureStartedAt.getTime() + retryOffset * DAY_MS)
    : null;

  return { graceEndsAt, nextRetryAt };
}

export function isSubscriptionRenewalRetryDue({
  failureKind,
  attemptCount,
  nextRetryAt,
  now,
}: {
  failureKind?: string | null;
  attemptCount?: number | null;
  nextRetryAt?: string | null;
  now: Date;
}) {
  if (failureKind !== "soft_decline") return false;
  if ((attemptCount ?? 0) >= SUBSCRIPTION_RENEWAL_MAX_ATTEMPTS) return false;
  if (!nextRetryAt) return false;
  const retryTimestamp = Date.parse(nextRetryAt);
  return Number.isFinite(retryTimestamp) && retryTimestamp <= now.getTime();
}
