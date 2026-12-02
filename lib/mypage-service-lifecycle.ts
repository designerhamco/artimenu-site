const KST_TIME_ZONE = "Asia/Seoul";
const DAY_MS = 1000 * 60 * 60 * 24;
export const SUBSCRIPTION_RENEWAL_PROCESSING_GRACE_MS = 2 * 60 * 60 * 1000;
const SUBSCRIPTION_RENEWAL_CRON_HOUR_UTC = 19;

export type LifecycleMenuSite = {
  status?: string | null;
} | null | undefined;

export type LifecycleEntitlement = {
  status?: string | null;
  access_expires_at?: string | null;
  data_retention_until?: string | null;
  deleted_scheduled_at?: string | null;
} | null | undefined;

export type LifecycleSubscription = {
  status?: string | null;
  plan_type?: string | null;
  cancel_at_period_end?: boolean | null;
  current_period_end?: string | null;
  next_billing_at?: string | null;
  renewal_failure_started_at?: string | null;
  renewal_grace_ends_at?: string | null;
  renewal_next_retry_at?: string | null;
  renewal_attempt_count?: number | null;
  renewal_failure_kind?: string | null;
} | null | undefined;

const NON_RENEWING_PERSONAL_TRIAL_PLAN_TYPES = new Set([
  "personal_trial",
  "personal_trial_basic_1month",
]);
const PAYMENT_ISSUE_SUBSCRIPTION_STATUSES = new Set([
  "failed",
  "payment_failed",
  "past_due",
  "needs_action",
]);

function getKstDateParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: KST_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = new Map(parts.map((part) => [part.type, part.value]));
  const year = Number(values.get("year"));
  const month = Number(values.get("month"));
  const day = Number(values.get("day"));

  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return null;
  }

  return { year, month, day };
}

function getKstDayStartTime(date: Date) {
  const parts = getKstDateParts(date);

  if (!parts) {
    return null;
  }

  return Date.UTC(parts.year, parts.month - 1, parts.day);
}

export function getRemainingDaysUntilKst(expiresAt: string | Date, now: Date = new Date()) {
  const expiresAtDate = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);

  if (Number.isNaN(expiresAtDate.getTime())) {
    return null;
  }

  const todayStart = getKstDayStartTime(now);
  const expiresStart = getKstDayStartTime(expiresAtDate);

  if (todayStart === null || expiresStart === null) {
    return null;
  }

  return Math.round((expiresStart - todayStart) / DAY_MS);
}

export function getLifecycleSubscriptionPeriodEnd(subscription: LifecycleSubscription) {
  return subscription?.current_period_end ?? subscription?.next_billing_at ?? null;
}

function getTimestamp(value: string | null | undefined) {
  if (!value) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : null;
}

function getRenewalGraceEndsAt(periodEndTimestamp: number) {
  const periodEnd = new Date(periodEndTimestamp);
  let nextCronTimestamp = Date.UTC(
    periodEnd.getUTCFullYear(),
    periodEnd.getUTCMonth(),
    periodEnd.getUTCDate(),
    SUBSCRIPTION_RENEWAL_CRON_HOUR_UTC,
  );

  if (periodEndTimestamp > nextCronTimestamp) {
    nextCronTimestamp += DAY_MS;
  }

  return nextCronTimestamp + SUBSCRIPTION_RENEWAL_PROCESSING_GRACE_MS;
}

export function getSubscriptionRenewalTiming(
  subscription: LifecycleSubscription,
  now: Date = new Date(),
) {
  const periodEnd = getLifecycleSubscriptionPeriodEnd(subscription);
  const periodEndTimestamp = getTimestamp(periodEnd);
  const nowTimestamp = now.getTime();
  const isActiveSubscription = subscription?.status === "active";
  const isPaymentIssueStatus = PAYMENT_ISSUE_SUBSCRIPTION_STATUSES.has(subscription?.status ?? "");
  const paymentGraceEndsAt = getTimestamp(subscription?.renewal_grace_ends_at);
  const isPaymentGraceActive = isPaymentIssueStatus
    && paymentGraceEndsAt !== null
    && nowTimestamp < paymentGraceEndsAt;
  const isPaymentGraceExpired = isPaymentIssueStatus
    && paymentGraceEndsAt !== null
    && nowTimestamp >= paymentGraceEndsAt;
  const isRenewingSubscription = !NON_RENEWING_PERSONAL_TRIAL_PLAN_TYPES.has(subscription?.plan_type ?? "");
  const isCancelAtPeriodEnd = subscription?.cancel_at_period_end === true;
  const isCancelScheduled = isActiveSubscription
    && isCancelAtPeriodEnd
    && periodEndTimestamp !== null
    && periodEndTimestamp > nowTimestamp;
  const isPastCancelScheduled = isCancelAtPeriodEnd
    && (periodEndTimestamp === null || periodEndTimestamp <= nowTimestamp);
  const isRenewalDue = isActiveSubscription
    && isRenewingSubscription
    && !isCancelAtPeriodEnd
    && periodEndTimestamp !== null
    && periodEndTimestamp <= nowTimestamp;
  const renewalGraceEndsAt = isRenewalDue && periodEndTimestamp !== null
    ? getRenewalGraceEndsAt(periodEndTimestamp)
    : null;
  const isRenewalProcessing = renewalGraceEndsAt !== null && nowTimestamp < renewalGraceEndsAt;
  const isRenewalOverdue = renewalGraceEndsAt !== null && nowTimestamp >= renewalGraceEndsAt;

  return {
    periodEnd,
    periodEndTimestamp,
    renewalGraceEndsAt,
    isCancelScheduled,
    isPastCancelScheduled,
    isRenewalDue,
    isRenewalProcessing,
    isRenewalOverdue,
    isPaymentIssueStatus,
    paymentGraceEndsAt,
    isPaymentGraceActive,
    isPaymentGraceExpired,
  };
}

export function hasCurrentOrFutureKstDate(value: string | null | undefined, now: Date = new Date()) {
  if (!value) return false;
  const days = getRemainingDaysUntilKst(value, now);
  return typeof days === "number" && days >= 0;
}

export function resolveServiceLifecycle({
  entitlement,
  subscription,
  menuSite,
  now = new Date(),
}: {
  entitlement?: LifecycleEntitlement;
  subscription?: LifecycleSubscription;
  menuSite?: LifecycleMenuSite;
  now?: Date;
}) {
  const subscriptionPeriodEnd = getLifecycleSubscriptionPeriodEnd(subscription);
  const nowTimestamp = now.getTime();
  const entitlementAccessTimestamp = getTimestamp(entitlement?.access_expires_at);
  const subscriptionTiming = getSubscriptionRenewalTiming(subscription, now);
  const isEntitlementCoveredByRenewalProcessing = (
    subscriptionTiming.isRenewalProcessing || subscriptionTiming.isPaymentGraceActive
  )
    && entitlementAccessTimestamp !== null
    && subscriptionTiming.periodEndTimestamp !== null
    && entitlementAccessTimestamp >= subscriptionTiming.periodEndTimestamp;
  const retentionEndsAt = entitlement?.data_retention_until ?? entitlement?.deleted_scheduled_at ?? null;
  const retentionDays = retentionEndsAt ? getRemainingDaysUntilKst(retentionEndsAt, now) : null;
  const hasExpiredEntitlementAccess = entitlementAccessTimestamp !== null
    && entitlementAccessTimestamp <= nowTimestamp
    && !isEntitlementCoveredByRenewalProcessing;
  const hasExpiredSubscriptionAccess = subscriptionTiming.periodEndTimestamp !== null
    && subscriptionTiming.periodEndTimestamp <= nowTimestamp
    && !subscriptionTiming.isRenewalProcessing
    && !subscriptionTiming.isPaymentGraceActive;
  const hasActiveEntitlement = entitlement?.status === "active"
    && (!entitlement?.access_expires_at || !hasExpiredEntitlementAccess);
  const hasActiveSubscription = (subscription?.status === "active" || subscriptionTiming.isPaymentGraceActive)
    && Boolean(subscriptionPeriodEnd)
    && !hasExpiredSubscriptionAccess;
  const hasPaymentIssue = subscriptionTiming.isRenewalOverdue
    || (subscriptionTiming.isPaymentIssueStatus && !subscriptionTiming.isPaymentGraceActive);
  const hasPaymentWarning = subscriptionTiming.isPaymentIssueStatus;
  const isMenuArchived = menuSite?.status === "archived";
  const isEntitlementInactive = Boolean(entitlement?.status && entitlement.status !== "active");
  const isSubscriptionInactive = Boolean(
    subscription?.status
    && subscription.status !== "active"
    && !subscriptionTiming.isPaymentGraceActive,
  );
  const isCancelScheduled = subscriptionTiming.isCancelScheduled;
  const isPastCancelScheduled = subscriptionTiming.isPastCancelScheduled;
  const hasActiveRetention = typeof retentionDays === "number" && retentionDays >= 0;
  const hasCurrentAccess = !isMenuArchived
    && !hasPaymentIssue
    && !isEntitlementInactive
    && !isSubscriptionInactive
    && (!entitlement || hasActiveEntitlement)
    && (!subscription || hasActiveSubscription)
    && (hasActiveEntitlement || hasActiveSubscription);

  return {
    subscriptionPeriodEnd,
    retentionEndsAt,
    hasActiveEntitlement,
    hasActiveSubscription,
    hasCurrentAccess,
    hasActiveRetention,
    hasExpiredEntitlementAccess,
    hasExpiredSubscriptionAccess,
    hasExpiredAccessWindow: hasExpiredEntitlementAccess || hasExpiredSubscriptionAccess,
    hasPaymentIssue,
    hasPaymentWarning,
    isRenewalProcessing: subscriptionTiming.isRenewalProcessing,
    isRenewalOverdue: subscriptionTiming.isRenewalOverdue,
    renewalGraceEndsAt: subscriptionTiming.renewalGraceEndsAt,
    isPaymentGraceActive: subscriptionTiming.isPaymentGraceActive,
    isPaymentGraceExpired: subscriptionTiming.isPaymentGraceExpired,
    paymentGraceEndsAt: subscriptionTiming.paymentGraceEndsAt,
    isMenuArchived,
    isEntitlementInactive,
    isSubscriptionInactive,
    isCancelScheduled,
    isPastCancelScheduled,
    isKnownInactive:
      isMenuArchived
      || hasPaymentIssue
      || isEntitlementInactive
      || isSubscriptionInactive
      || hasExpiredEntitlementAccess
      || hasExpiredSubscriptionAccess
      || isPastCancelScheduled,
  };
}

export type ServiceLifecycleBucket =
  | "active"
  | "cancel_scheduled"
  | "needs_review"
  | "archived"
  | "unrecoverable"
  | "unknown";

export function getServiceLifecycleBucket(args: Parameters<typeof resolveServiceLifecycle>[0]): ServiceLifecycleBucket {
  const lifecycle = resolveServiceLifecycle(args);

  if (lifecycle.isCancelScheduled && lifecycle.hasCurrentAccess) return "cancel_scheduled";
  if (lifecycle.hasPaymentIssue) return "needs_review";
  if (lifecycle.hasCurrentAccess) return "active";
  if (lifecycle.hasActiveRetention) return "archived";
  if (lifecycle.isKnownInactive) return "unrecoverable";
  return "unknown";
}
