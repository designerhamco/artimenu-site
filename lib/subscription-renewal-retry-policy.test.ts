import assert from "node:assert/strict";
import test from "node:test";

import {
  classifySubscriptionRenewalFailure,
  getSubscriptionRenewalFailureSchedule,
  getSubscriptionRenewalPaymentId,
  isSubscriptionRenewalRetryDue,
} from "./subscription-renewal-retry-policy";

test("classifies recoverable and permanent card failures separately", () => {
  assert.equal(classifySubscriptionRenewalFailure({ portoneCode: "INSUFFICIENT_BALANCE" }), "soft_decline");
  assert.equal(classifySubscriptionRenewalFailure({ portoneMessage: "카드 한도 초과" }), "soft_decline");
  assert.equal(classifySubscriptionRenewalFailure({ portoneCode: "CARD_EXPIRED" }), "hard_decline");
  assert.equal(classifySubscriptionRenewalFailure({ portoneStatus: 503 }), "technical_unknown");
});

test("schedules three total attempts inside one seven-day service grace", () => {
  const startedAt = new Date("2026-12-02T00:00:00.000Z");
  const firstFailure = getSubscriptionRenewalFailureSchedule({
    failureStartedAt: startedAt,
    completedAttemptCount: 1,
    failureKind: "soft_decline",
  });
  const secondFailure = getSubscriptionRenewalFailureSchedule({
    failureStartedAt: startedAt,
    completedAttemptCount: 2,
    failureKind: "soft_decline",
  });
  const finalFailure = getSubscriptionRenewalFailureSchedule({
    failureStartedAt: startedAt,
    completedAttemptCount: 3,
    failureKind: "soft_decline",
  });

  assert.equal(firstFailure.nextRetryAt?.toISOString(), "2026-12-03T00:00:00.000Z");
  assert.equal(secondFailure.nextRetryAt?.toISOString(), "2026-12-05T00:00:00.000Z");
  assert.equal(finalFailure.nextRetryAt, null);
  assert.equal(finalFailure.graceEndsAt.toISOString(), "2026-12-09T00:00:00.000Z");
});

test("uses a deterministic payment id for each attempt and retries only when due", () => {
  assert.equal(getSubscriptionRenewalPaymentId("sub_1_20261202", 1), "sub_1_20261202");
  assert.equal(getSubscriptionRenewalPaymentId("sub_1_20261202", 2), "sub_1_20261202_retry2");
  assert.equal(isSubscriptionRenewalRetryDue({
    failureKind: "soft_decline",
    attemptCount: 1,
    nextRetryAt: "2026-12-03T00:00:00.000Z",
    now: new Date("2026-12-03T00:00:00.000Z"),
  }), true);
  assert.equal(isSubscriptionRenewalRetryDue({
    failureKind: "hard_decline",
    attemptCount: 1,
    nextRetryAt: "2026-12-03T00:00:00.000Z",
    now: new Date("2026-12-03T00:00:00.000Z"),
  }), false);
});
