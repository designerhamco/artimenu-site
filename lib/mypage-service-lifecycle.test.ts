import assert from "node:assert/strict";
import test from "node:test";

import {
  getServiceLifecycleBucket,
  getRemainingDaysUntilKst,
  resolveServiceLifecycle,
} from "./mypage-service-lifecycle";

const NOW = new Date("2026-08-18T03:00:00.000Z");

test("keeps the KST D-Day active through the displayed calendar day", () => {
  assert.equal(getRemainingDaysUntilKst("2026-08-18T00:00:00.000Z", NOW), 0);
  assert.equal(getRemainingDaysUntilKst("2026-08-17T00:00:00.000Z", NOW), -1);
});

test("uses the exact access timestamp even when the KST display date is still D-Day", () => {
  const state = resolveServiceLifecycle({
    entitlement: { status: "active", access_expires_at: "2026-08-18T02:59:59.000Z" },
    now: NOW,
  });

  assert.equal(getRemainingDaysUntilKst("2026-08-18T02:59:59.000Z", NOW), 0);
  assert.equal(state.hasExpiredEntitlementAccess, true);
  assert.equal(state.hasCurrentAccess, false);
});

test("keeps a renewing subscription usable during the bounded processing grace", () => {
  const state = resolveServiceLifecycle({
    entitlement: { status: "active", access_expires_at: "2026-08-18T02:30:00.000Z" },
    subscription: {
      status: "active",
      plan_type: "business_basic",
      current_period_end: "2026-08-18T02:30:00.000Z",
    },
    now: NOW,
  });

  assert.equal(state.isRenewalProcessing, true);
  assert.equal(state.isRenewalOverdue, false);
  assert.equal(state.renewalGraceEndsAt, Date.parse("2026-08-18T21:00:00.000Z"));
  assert.equal(state.hasExpiredAccessWindow, false);
  assert.equal(state.hasCurrentAccess, true);
  assert.equal(getServiceLifecycleBucket({
    entitlement: { status: "active", access_expires_at: "2026-08-18T02:30:00.000Z" },
    subscription: {
      status: "active",
      plan_type: "business_basic",
      current_period_end: "2026-08-18T02:30:00.000Z",
    },
    now: NOW,
  }), "active");
});

test("does not let renewal processing hide an older inconsistent entitlement expiry", () => {
  const state = resolveServiceLifecycle({
    entitlement: { status: "active", access_expires_at: "2026-07-30T02:30:00.000Z" },
    subscription: {
      status: "active",
      plan_type: "business_basic",
      current_period_end: "2026-08-18T02:30:00.000Z",
    },
    now: NOW,
  });

  assert.equal(state.isRenewalProcessing, true);
  assert.equal(state.hasExpiredEntitlementAccess, true);
  assert.equal(state.hasCurrentAccess, false);
});

test("routes an unrenewed active subscription to review after the grace window", () => {
  const state = resolveServiceLifecycle({
    entitlement: { status: "active", access_expires_at: "2026-08-17T18:59:59.000Z" },
    subscription: {
      status: "active",
      plan_type: "business_basic",
      current_period_end: "2026-08-17T18:59:59.000Z",
    },
    now: NOW,
  });

  assert.equal(state.isRenewalProcessing, false);
  assert.equal(state.isRenewalOverdue, true);
  assert.equal(state.hasPaymentIssue, true);
  assert.equal(state.hasCurrentAccess, false);
  assert.equal(getServiceLifecycleBucket({
    entitlement: { status: "active", access_expires_at: "2026-08-17T18:59:59.000Z" },
    subscription: {
      status: "active",
      plan_type: "business_basic",
      current_period_end: "2026-08-17T18:59:59.000Z",
    },
    now: NOW,
  }), "needs_review");
});

test("does not grant renewal grace to personal trials", () => {
  const state = resolveServiceLifecycle({
    entitlement: { status: "active", access_expires_at: "2026-08-18T02:30:00.000Z" },
    subscription: {
      status: "active",
      plan_type: "personal_trial",
      current_period_end: "2026-08-18T02:30:00.000Z",
    },
    now: NOW,
  });

  assert.equal(state.isRenewalProcessing, false);
  assert.equal(state.isRenewalOverdue, false);
  assert.equal(state.hasExpiredAccessWindow, true);
  assert.equal(state.hasCurrentAccess, false);
});

test("accepts a current entitlement even when a legacy subscription row is missing", () => {
  const state = resolveServiceLifecycle({
    entitlement: { status: "active", access_expires_at: "2027-06-03T07:49:26.055Z" },
    menuSite: { status: "draft" },
    now: NOW,
  });

  assert.equal(state.hasActiveEntitlement, true);
  assert.equal(state.hasCurrentAccess, true);
  assert.equal(getServiceLifecycleBucket({
    entitlement: { status: "active", access_expires_at: "2027-06-03T07:49:26.055Z" },
    menuSite: { status: "draft" },
    now: NOW,
  }), "active");
});

test("routes a stale renewable active string to review after its access date", () => {
  const state = resolveServiceLifecycle({
    entitlement: { status: "active", access_expires_at: "2026-07-30T02:45:10.504Z" },
    subscription: {
      status: "active",
      current_period_end: "2026-07-30T02:45:10.504Z",
      next_billing_at: "2026-07-30T02:45:10.504Z",
    },
    menuSite: { status: "draft" },
    now: NOW,
  });

  assert.equal(state.hasActiveEntitlement, false);
  assert.equal(state.hasActiveSubscription, false);
  assert.equal(state.hasExpiredAccessWindow, true);
  assert.equal(state.hasCurrentAccess, false);
  assert.equal(state.isRenewalOverdue, true);
  assert.equal(getServiceLifecycleBucket({
    entitlement: { status: "active", access_expires_at: "2026-07-30T02:45:10.504Z" },
    subscription: { status: "active", current_period_end: "2026-07-30T02:45:10.504Z" },
    now: NOW,
  }), "needs_review");
});

test("requires linked entitlement and subscription rows to agree when both exist", () => {
  const state = resolveServiceLifecycle({
    entitlement: { status: "archived", access_expires_at: "2026-06-30T07:22:27.440Z" },
    subscription: {
      status: "active",
      current_period_end: "2027-06-30T07:22:27.440Z",
    },
    menuSite: { status: "draft" },
    now: NOW,
  });

  assert.equal(state.hasCurrentAccess, false);
  assert.equal(state.isKnownInactive, true);
});

test("distinguishes an active cancellation reservation from an ended one", () => {
  const scheduled = resolveServiceLifecycle({
    subscription: {
      status: "active",
      cancel_at_period_end: true,
      current_period_end: "2026-08-31T00:00:00.000Z",
    },
    now: NOW,
  });
  const ended = resolveServiceLifecycle({
    subscription: {
      status: "active",
      cancel_at_period_end: true,
      current_period_end: "2026-08-17T00:00:00.000Z",
    },
    now: NOW,
  });

  assert.equal(scheduled.isCancelScheduled, true);
  assert.equal(scheduled.hasCurrentAccess, true);
  assert.equal(getServiceLifecycleBucket({
    subscription: {
      status: "active",
      cancel_at_period_end: true,
      current_period_end: "2026-08-31T00:00:00.000Z",
    },
    now: NOW,
  }), "cancel_scheduled");
  assert.equal(ended.isPastCancelScheduled, true);
  assert.equal(ended.isRenewalProcessing, false);
  assert.equal(ended.isRenewalOverdue, false);
  assert.equal(ended.hasCurrentAccess, false);
});

test("keeps recoverable retention separate from current access", () => {
  const state = resolveServiceLifecycle({
    entitlement: {
      status: "archived",
      access_expires_at: "2026-06-30T13:08:06.263Z",
      data_retention_until: "2026-09-28T13:08:06.263Z",
    },
    menuSite: { status: "archived" },
    now: NOW,
  });

  assert.equal(state.hasCurrentAccess, false);
  assert.equal(state.hasActiveRetention, true);
  assert.equal(getServiceLifecycleBucket({
    entitlement: {
      status: "archived",
      access_expires_at: "2026-06-30T13:08:06.263Z",
      data_retention_until: "2026-09-28T13:08:06.263Z",
    },
    menuSite: { status: "archived" },
    now: NOW,
  }), "archived");
});

test("routes payment failures to review before retention or deletion labels", () => {
  assert.equal(getServiceLifecycleBucket({
    subscription: {
      status: "past_due",
      current_period_end: "2026-08-31T00:00:00.000Z",
    },
    now: NOW,
  }), "needs_review");
});

test("keeps service usable for seven days after a confirmed renewal failure", () => {
  const state = resolveServiceLifecycle({
    entitlement: {
      status: "active",
      access_expires_at: "2026-08-17T03:00:00.000Z",
    },
    subscription: {
      status: "past_due",
      plan_type: "business_basic",
      current_period_end: "2026-08-17T03:00:00.000Z",
      renewal_grace_ends_at: "2026-08-24T03:00:00.000Z",
      renewal_attempt_count: 1,
      renewal_failure_kind: "soft_decline",
    },
    now: NOW,
  });

  assert.equal(state.isPaymentGraceActive, true);
  assert.equal(state.hasPaymentWarning, true);
  assert.equal(state.hasPaymentIssue, false);
  assert.equal(state.hasCurrentAccess, true);
  assert.equal(getServiceLifecycleBucket({
    entitlement: { status: "active", access_expires_at: "2026-08-17T03:00:00.000Z" },
    subscription: {
      status: "past_due",
      current_period_end: "2026-08-17T03:00:00.000Z",
      renewal_grace_ends_at: "2026-08-24T03:00:00.000Z",
    },
    now: NOW,
  }), "active");
});

test("blocks service after the payment grace ends", () => {
  const state = resolveServiceLifecycle({
    entitlement: { status: "active", access_expires_at: "2026-08-10T03:00:00.000Z" },
    subscription: {
      status: "past_due",
      current_period_end: "2026-08-10T03:00:00.000Z",
      renewal_grace_ends_at: "2026-08-17T03:00:00.000Z",
    },
    now: NOW,
  });

  assert.equal(state.isPaymentGraceExpired, true);
  assert.equal(state.hasPaymentIssue, true);
  assert.equal(state.hasCurrentAccess, false);
  assert.equal(getServiceLifecycleBucket({
    entitlement: { status: "active", access_expires_at: "2026-08-10T03:00:00.000Z" },
    subscription: {
      status: "past_due",
      current_period_end: "2026-08-10T03:00:00.000Z",
      renewal_grace_ends_at: "2026-08-17T03:00:00.000Z",
    },
    now: NOW,
  }), "needs_review");
});
