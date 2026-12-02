import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const renewalRoute = readFileSync(new URL("../app/api/cron/process-subscriptions/route.ts", import.meta.url), "utf8");
const portOneBilling = readFileSync(new URL("./portone-billing.ts", import.meta.url), "utf8");
const renewalQaExecution = readFileSync(new URL("./subscription-renewal-qa-execution.ts", import.meta.url), "utf8");
const mypage = readFileSync(new URL("../app/mypage/page.tsx", import.meta.url), "utf8");
const accessService = readFileSync(new URL("./server/menu-site-access-service.ts", import.meta.url), "utf8");
const migration = readFileSync(new URL("../supabase/migrations/20261202145314_subscription_renewal_recovery_lifecycle.sql", import.meta.url), "utf8");

test("renewal cron retries only due soft declines and atomically finalizes verified payments", () => {
  assert.match(renewalRoute, /\.in\("status" as never, \["active", "past_due"\] as never\)/);
  assert.match(renewalRoute, /isSubscriptionRenewalRetryDue/);
  assert.match(renewalRoute, /getSubscriptionRenewalPaymentId/);
  assert.match(renewalRoute, /getPaidBillingPayment/);
  assert.match(renewalRoute, /finalize_paid_subscription_renewal/);
  assert.match(renewalRoute, /start_subscription_payment_issue_retention/);
  assert.match(renewalRoute, /failureKind: "persistence"/);
  assert.doesNotMatch(renewalRoute, /TODO\(subscription-renewal\)/);
});

test("payment issue retention starts only after the stored seven-day grace", () => {
  assert.match(renewalRoute, /subscription\.renewal_grace_ends_at[\s\S]*subscription\.current_period_end/);
  assert.match(renewalRoute, /getPaymentIssueDataRetentionUntil\(restrictionStartedAt\)/);
  assert.match(accessService, /lifecycle\.isPaymentGraceActive/);
});

test("single-subscription QA execution is allowlisted, isolated, and TEST-channel only", () => {
  assert.match(renewalQaExecution, /ENABLE_SUBSCRIPTION_RENEWAL_QA_EXECUTE|qaExecuteEnabled/);
  assert.match(renewalQaExecution, /qaAllowedSubscriptionIds\.length !== 1/);
  assert.match(renewalQaExecution, /qaAllowedSubscriptionIds\[0\] !== targetSubscriptionId/);
  assert.match(renewalQaExecution, /requireTestBillingChannel: true/);
  assert.match(renewalQaExecution, /if \(!globalExecuteEnabled\)/);

  assert.match(renewalRoute, /subscriptionQuery = subscriptionQuery\.eq\("id" as never, targetSubscriptionId as never\)/);
  assert.match(renewalRoute, /entitlementQuery = entitlementQuery\.eq\("subscription_id", targetSubscriptionId\)/);
  assert.match(renewalRoute, /assertPortOneBillingKeyUsesConfiguredTestChannel/);
  assert.match(renewalRoute, /assertPortOnePaymentUsesTestChannel/);

  assert.match(portOneBilling, /billingKeyInfo\.status !== "ISSUED" \|\| configuredChannel\?\.type !== "TEST"/);
  assert.match(portOneBilling, /selectedChannel\?\.type !== "TEST"/);
  assert.match(portOneBilling, /sanitizePortOnePath/);
  assert.doesNotMatch(portOneBilling, /console\.(?:info|error)\([^\n]*billingKey\b/);
});

test("My Menu exposes only active and recoverable tabs while billing history remains separate", () => {
  assert.match(mypage, /type MenuTab = "active" \| "holding"/);
  assert.match(mypage, /label: "복구 가능"/);
  assert.match(mypage, /isAccessExpiryCoveredByRenewal = lifecycle\.isRenewalProcessing \|\| lifecycle\.isPaymentGraceActive/);
  assert.doesNotMatch(mypage, /details=\{card\.section === "active" \? card\.cardDates : card\.billingDates\}/);
  assert.doesNotMatch(mypage, /label: "종료됨", href: "\/mypage\?tab=menus&menuTab=deleted"/);
  assert.match(mypage, /<BillingHistoryPanel/);
});

test("migration persists bounded retry state and provides an idempotent paid finalizer", () => {
  for (const column of [
    "renewal_failure_started_at",
    "renewal_grace_ends_at",
    "renewal_next_retry_at",
    "renewal_attempt_count",
    "renewal_failure_kind",
  ]) {
    assert.match(migration, new RegExp(column));
  }
  assert.match(migration, /renewal_attempt_count between 0 and 3/);
  assert.match(migration, /create or replace function public\.finalize_paid_subscription_renewal/);
  assert.match(migration, /create or replace function public\.start_subscription_payment_issue_retention/);
  assert.match(migration, /grant execute on function public\.finalize_paid_subscription_renewal[\s\S]*to service_role/);
  assert.match(migration, /set status = 'expired',[\s\S]*next_billing_at = null/);
  assert.doesNotMatch(migration, /to anon|to authenticated/);
});
