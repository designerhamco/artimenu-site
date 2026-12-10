import { findNotificationDeliveryKey } from "@/lib/server/notification-delivery-key";
import { getMenuPlanRenewalAmount } from "@/lib/menu-plan-pricing";
import { applyScheduledServiceTier } from "@/lib/server/service-tier-change-service";
import { getDisplaySetDiscount, type SetDiscountSubscription } from "@/lib/display-set-discount";
import { getScheduledServiceTierRenewal } from "@/lib/service-tiers";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { menuPlanChangeLedgerReady, menuPlanChangeRenewalsEnabled, processMenuPlanChangeRenewal } from "@/lib/server/menu-plan-change-service";

import { getSubscriptionProduct, type SubscriptionProduct } from "@/lib/billing-products";
import { buildPaymentFailedEmail } from "@/lib/notification-email-templates";
import {
  buildDataRetentionStartedNoticeMessage,
  getDataRetentionStartedNoticeTitle,
  getDataRetentionStartedPeriodKey,
  getPaymentFailedPeriodKey,
} from "@/lib/notification-events";
import {
  assertPortOneBillingKeyUsesConfiguredTestChannel,
  assertPortOnePaymentUsesTestChannel,
  getPaidBillingPayment,
  payWithBillingKey,
  PortOneBillingError,
  type PortOneBillingPaymentResult,
} from "@/lib/portone-billing";
import {
  getPaidSubscriptionDataRetentionUntil,
  getPaymentIssueDataRetentionUntil,
  isRetentionEndedAfterKstDday,
} from "@/lib/service-retention-policy";
import {
  getSubscriptionLifecycleTargets,
  type SubscriptionLifecycleEntitlement,
} from "@/lib/subscription-lifecycle-targets";
import { getSubscriptionRenewalDisposition } from "@/lib/subscription-renewal-policy";
import { resolvePlanChangeRenewalExecution } from "@/lib/menu-plan-change-cron-policy";
import {
  classifySubscriptionRenewalFailure,
  getSubscriptionRenewalFailureSchedule,
  getSubscriptionRenewalPaymentId,
  isSubscriptionRenewalRetryDue,
  type SubscriptionRenewalFailureKind,
} from "@/lib/subscription-renewal-retry-policy";
import {
  getSubscriptionRenewalQaAllowedIds,
  resolveSubscriptionRenewalPostExecution,
} from "@/lib/subscription-renewal-qa-execution";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

type ProcessSubscriptionsRequest = {
  dryRun?: unknown;
  execute?: unknown;
  targetSubscriptionId?: unknown;
};

type ProcessSubscriptionsOptions = {
  dryRun: boolean;
  execute: boolean;
  trigger: "get" | "post";
  planChangeExecute?: boolean;
  targetSubscriptionId?: string | null;
  requireTestBillingChannel?: boolean;
};

type DueSubscription = {
  id: string;
  user_id: string;
  menu_site_id: string | null;
  business_profile_id: string | null;
  product_key: string;
  plan_type: string;
  billing_cycle: string;
  billing_key_ref: string | null;
  status: string;
  amount: number | null;
  menu_design_access?: string | null;
  menu_plan_version?: string | null;
  currency: string | null;
  portone_payment_id: string | null;
  next_billing_at: string | null;
  last_paid_at: string | null;
  cancel_at_period_end: boolean | null;
  current_period_start: string | null;
  current_period_end: string | null;
  renewal_failure_started_at: string | null;
  renewal_grace_ends_at: string | null;
  renewal_next_retry_at: string | null;
  renewal_last_attempt_at: string | null;
  renewal_attempt_count: number | null;
  renewal_failure_kind: string | null;
  renewal_last_error_code: string | null;
  created_at: string | null;
  service_tier?: string | null;
  scheduled_service_tier?: string | null;
  scheduled_service_tier_at?: string | null;
};

type BusinessProfile = {
  id: string;
  business_registration_number: string | null;
  business_name: string | null;
  representative_name: string | null;
};

type CronItem = {
  subscriptionId: string;
  productKey: string;
  action:
    | "would_charge"
    | "would_cancel_at_period_end"
    | "charged"
    | "canceled_at_period_end"
    | "skipped_duplicate"
    | "skipped_invalid_product"
    | "skipped_missing_billing_key"
    | "failed";
  amount?: number;
  nextBillingAt?: string | null;
  paymentId?: string;
  message?: string;
};

type RetentionEntitlement = {
  id: string;
  user_id: string | null;
  menu_site_id: string | null;
  subscription_id: string | null;
  plan_type: string | null;
  product_key: string | null;
  billing_type: string | null;
  status: string | null;
  access_expires_at: string | null;
  expired_at: string | null;
  data_retention_until: string | null;
  deleted_scheduled_at: string | null;
};

type RetentionMaintenanceResult = {
  retentionStarted: number;
  pendingDeleteEntitlements: number;
  archivedMenuSites: number;
  alreadyPendingDelete: number;
  anomalies: Array<{
    type: "legacy_missing_retention" | "stale_active_entitlement" | "expired_access_without_retention_date";
    entitlementId: string;
    menuSiteId: string | null;
    status: string | null;
    accessExpiresAt: string | null;
  }>;
  errors: string[];
};

const SUBSCRIPTION_PRODUCT_KEYS = [
  "business_basic_single_monthly",
  "business_basic_single_yearly",
  "business_basic_multi_monthly",
  "business_basic_multi_yearly",
  "business_basic_monthly",
  "business_basic_yearly",
  "business_display_monthly",
  "business_display_yearly",
] as const;
const BUSINESS_PLAN_TYPES = ["business_basic", "business_display"] as const;
const PAYMENT_ISSUE_STATUSES = ["past_due", "payment_failed", "failed", "needs_action"] as const;

function jsonResponse(payload: Record<string, unknown>, status = 200) {
  return NextResponse.json(payload, { status });
}

function getBearerToken(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const [scheme, token] = authorization.split(" ");

  if (scheme?.toLowerCase() === "bearer" && token) {
    return token.trim();
  }

  return "";
}

function isAuthorized(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return false;

  const headerSecret = request.headers.get("x-cron-secret")?.trim() ?? "";
  return getBearerToken(request) === cronSecret || headerSecret === cronSecret;
}

function getBoolean(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

function isSubscriptionCronExecuteEnabled() {
  return process.env.ENABLE_SUBSCRIPTION_CRON_EXECUTE === "true";
}

function isSubscriptionRenewalQaExecuteEnabled() {
  return process.env.ENABLE_SUBSCRIPTION_RENEWAL_QA_EXECUTE === "true";
}

async function parseRequestBody(request: Request): Promise<ProcessSubscriptionsRequest> {
  try {
    return (await request.json()) as ProcessSubscriptionsRequest;
  } catch {
    return {};
  }
}

function addBillingCycle(date: Date, billingCycle: string) {
  const next = new Date(date);

  if (billingCycle === "yearly") {
    next.setFullYear(next.getFullYear() + 1);
  } else {
    next.setMonth(next.getMonth() + 1);
  }

  return next;
}

function getPeriodStart(subscription: DueSubscription, now: Date) {
  const candidates = [
    subscription.current_period_end,
    subscription.next_billing_at,
    subscription.last_paid_at,
    subscription.created_at,
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    const date = new Date(candidate);
    if (Number.isFinite(date.getTime())) return date;
  }

  return now;
}

function createRenewalPaymentId(subscription: DueSubscription, periodStart: Date) {
  const dateKey = periodStart.toISOString().slice(0, 10).replaceAll("-", "");
  return `sub_${subscription.id}_${dateKey}`;
}

function getOrderName(product: SubscriptionProduct) {
  return product.name;
}

function getSafePortOneMessage(error: unknown) {
  if (error instanceof PortOneBillingError) {
    return error.safeDebug.portoneMessage ?? error.message;
  }

  return error instanceof Error ? error.message : "정기 결제에 실패했습니다.";
}

async function getBusinessProfile(adminSupabase: ReturnType<typeof createAdminClient>, businessProfileId: string | null) {
  if (!businessProfileId) return null;

  const { data, error } = await adminSupabase
    .from("business_profiles")
    .select("id, business_registration_number, business_name, representative_name")
    .eq("id", businessProfileId)
    .maybeSingle();

  if (error) return null;
  return data as BusinessProfile | null;
}

async function getMenuSiteForNotice(adminSupabase: ReturnType<typeof createAdminClient>, menuSiteId: string | null) {
  if (!menuSiteId) return null;

  const { data, error } = await adminSupabase
    .from("menu_sites")
    .select("id, name, slug")
    .eq("id", menuSiteId)
    .maybeSingle();

  if (error) return null;
  return data as { id: string; name: string | null; slug: string | null } | null;
}

async function hasExistingPayment(adminSupabase: ReturnType<typeof createAdminClient>, paymentId: string) {
  const [{ data: existingOrder }, { data: existingPayment }] = await Promise.all([
    adminSupabase.from("orders").select("id").eq("payment_id", paymentId).maybeSingle(),
    adminSupabase.from("payments").select("id").eq("payment_id", paymentId).maybeSingle(),
  ]);

  return Boolean(existingOrder || existingPayment);
}

async function createDataRetentionStartedNotification({
  adminSupabase,
  subscription,
  dataRetentionUntil,
  nowIso,
}: {
  adminSupabase: ReturnType<typeof createAdminClient>;
  subscription: DueSubscription;
  dataRetentionUntil: string;
  nowIso: string;
}) {
  if (!subscription.menu_site_id) return;

  const periodKey = getDataRetentionStartedPeriodKey(subscription.id, dataRetentionUntil);
  const existingEvent = await findNotificationDeliveryKey(adminSupabase, {
    userId: subscription.user_id, menuSiteId: subscription.menu_site_id,
    eventType: "data_retention_started", channel: "email", periodKey,
  });
  if (existingEvent) return;

  const menuSite = await getMenuSiteForNotice(adminSupabase, subscription.menu_site_id);
  const menuSiteName = menuSite?.name?.trim() || "메뉴판";
  const slug = menuSite?.slug ?? null;

  const { error } = await adminSupabase
    .from("notification_events" as never)
    .insert({
      user_id: subscription.user_id,
      menu_site_id: subscription.menu_site_id,
      subscription_id: subscription.id,
      event_type: "data_retention_started",
      channel: "email",
      title: getDataRetentionStartedNoticeTitle({ menuSiteName, slug, retentionUntil: dataRetentionUntil }),
      message: buildDataRetentionStartedNoticeMessage({ menuSiteName, slug, retentionUntil: dataRetentionUntil }),
      status: "pending",
      scheduled_for: nowIso,
      metadata: {
        period_key: periodKey,
        retention_until: dataRetentionUntil,
        menu_site_name: menuSiteName,
        slug,
        product_key: subscription.product_key,
        billing_cycle: subscription.billing_cycle,
        source: "process-subscriptions",
      },
    } as never);

  if (error && error.code !== "42P01") {
    throw new Error(`DATA_RETENTION_STARTED_EVENT_INSERT_FAILED: ${error.message}`);
  }
}

async function createPaymentFailedNotification({
  adminSupabase,
  subscription,
  product,
  amount,
  paymentId,
  periodStart,
  failureMessage,
}: {
  adminSupabase: ReturnType<typeof createAdminClient>;
  subscription: DueSubscription;
  product: SubscriptionProduct;
  amount: number;
  paymentId: string;
  periodStart: Date;
  failureMessage: string;
}) {
  const billingPeriod = periodStart.toISOString().slice(0, 10);
  const periodKey = getPaymentFailedPeriodKey(subscription.id, billingPeriod);
  const existingEvent = await findNotificationDeliveryKey(adminSupabase, {
    userId: subscription.user_id, subscriptionId: subscription.id,
    eventType: "payment_failed", channel: "email", periodKey,
  });
  if (existingEvent) return;

  const email = buildPaymentFailedEmail();

  const { error } = await adminSupabase
    .from("notification_events" as never)
    .insert({
      user_id: subscription.user_id,
      menu_site_id: subscription.menu_site_id,
      subscription_id: subscription.id,
      event_type: "payment_failed",
      channel: "email",
      title: email.subject,
      message: email.text,
      status: "pending",
      scheduled_for: new Date().toISOString(),
      metadata: {
        period_key: periodKey,
        subscription_id: subscription.id,
        menu_site_id: subscription.menu_site_id,
        product_key: product.productKey,
        amount,
        billing_period: billingPeriod,
        payment_id: paymentId,
        failure_message: failureMessage,
        source: "process-subscriptions",
      },
    } as never);

  if (error && error.code !== "42P01") {
    throw new Error(`PAYMENT_FAILED_EVENT_INSERT_FAILED: ${error.message}`);
  }
}

async function finalizePaidRenewal({
  adminSupabase,
  subscription,
  product,
  amount,
  paymentId,
  periodStart,
  periodEnd,
  portonePayment,
}: {
  adminSupabase: ReturnType<typeof createAdminClient>;
  subscription: DueSubscription;
  product: SubscriptionProduct;
  amount: number;
  paymentId: string;
  periodStart: Date;
  periodEnd: Date;
  portonePayment?: unknown;
}) {
  const { error } = await adminSupabase.rpc("finalize_paid_subscription_renewal" as never, ({
    p_subscription_id: subscription.id,
    p_payment_id: paymentId,
    p_amount: amount,
    p_period_start: periodStart.toISOString(),
    p_period_end: periodEnd.toISOString(),
    p_order_name: getOrderName(product),
    p_payment: JSON.parse(JSON.stringify(portonePayment ?? null)),
  }) as never);

  if (error) {
    throw new Error(`RENEWAL_FINALIZATION_FAILED: ${error.message}`);
  }
}

async function startPaymentIssueRetention({
  adminSupabase,
  subscriptionId,
  restrictionStartedAt,
  dataRetentionUntil,
}: {
  adminSupabase: ReturnType<typeof createAdminClient>;
  subscriptionId: string;
  restrictionStartedAt: string;
  dataRetentionUntil: string;
}) {
  const { data, error } = await adminSupabase.rpc("start_subscription_payment_issue_retention" as never, ({
    p_subscription_id: subscriptionId,
    p_restriction_started_at: restrictionStartedAt,
    p_data_retention_until: dataRetentionUntil,
  }) as never);

  if (error) {
    throw new Error(`PAYMENT_ISSUE_RETENTION_TRANSITION_FAILED: ${error.message}`);
  }

  const result = data && typeof data === "object" && !Array.isArray(data)
    ? data as Record<string, unknown>
    : {};
  const entitlementCount = typeof result.entitlementCount === "number" ? result.entitlementCount : 0;
  const archivedMenuSiteCount = typeof result.archivedMenuSiteCount === "number" ? result.archivedMenuSiteCount : 0;

  return { entitlementCount, archivedMenuSiteCount };
}

async function expireSubscriptionAtPeriodEnd({
  adminSupabase,
  subscription,
  periodStart,
}: {
  adminSupabase: ReturnType<typeof createAdminClient>;
  subscription: DueSubscription;
  periodStart: Date;
}) {
  const nowIso = new Date().toISOString();
  const accessExpiresAt = (subscription.current_period_end ?? subscription.next_billing_at ?? periodStart.toISOString());
  const dataRetentionUntil = getPaidSubscriptionDataRetentionUntil(accessExpiresAt);
  if (!dataRetentionUntil) {
    throw new Error("DATA_RETENTION_UNTIL_CALCULATION_FAILED");
  }

  const { error: subscriptionError } = await adminSupabase
    .from("business_subscriptions" as never)
    .update(({
      status: "expired",
      canceled_at: nowIso,
      next_billing_at: null,
      cancel_at_period_end: false,
    }) as never)
    .eq("id" as never, subscription.id as never);

  if (subscriptionError) {
    throw new Error(`SUBSCRIPTION_EXPIRE_FAILED: ${subscriptionError.message}`);
  }

  const { data: entitlementRows, error: entitlementError } = await adminSupabase
    .from("service_entitlements")
    .update({
      status: "expired",
      expired_at: nowIso,
      access_expires_at: accessExpiresAt,
      data_retention_until: dataRetentionUntil,
      deleted_scheduled_at: null,
    })
    .eq("subscription_id", subscription.id)
    .select("id, menu_site_id, subscription_id");

  if (entitlementError) {
    throw new Error(`SERVICE_ENTITLEMENT_EXPIRE_FAILED: ${entitlementError.message}`);
  }

  const targets = logSubscriptionLifecycleTargets({
    stage: "expiration",
    subscription,
    entitlements: entitlementRows ?? [],
  });
  const archiveResult = await archiveBusinessMenuSites(adminSupabase, targets.menuSiteIds);

  if (archiveResult.error) {
    throw new Error(`MENU_SITE_ARCHIVE_FAILED: ${archiveResult.error.message}`);
  }

  try {
    await createDataRetentionStartedNotification({ adminSupabase, subscription, dataRetentionUntil, nowIso });
  } catch (error) {
    console.error("[cron/process-subscriptions] data_retention_started notification failed", {
      subscriptionId: subscription.id,
      userId: subscription.user_id,
      menuSiteId: subscription.menu_site_id,
      message: error instanceof Error ? error.message : "unknown",
    });
  }
}

function getRenewalFailureCode(error: unknown) {
  if (error instanceof PortOneBillingError) {
    return error.safeDebug.portoneCode
      ?? error.safeDebug.portoneType
      ?? error.safeDebug.paymentStatus
      ?? "PORTONE_RENEWAL_FAILED";
  }

  return error instanceof Error ? error.message.split(":", 1)[0].slice(0, 120) : "RENEWAL_FAILED";
}

async function markSubscriptionRenewalFailure({
  adminSupabase,
  subscription,
  failureKind,
  errorCode,
  now,
}: {
  adminSupabase: ReturnType<typeof createAdminClient>;
  subscription: DueSubscription;
  failureKind: SubscriptionRenewalFailureKind;
  errorCode: string;
  now: Date;
}) {
  const currentAttemptCount = Math.max(0, subscription.renewal_attempt_count ?? 0);
  const completedAttemptCount = Math.min(3, currentAttemptCount + 1);
  const storedFailureStartedAt = subscription.renewal_failure_started_at
    ? new Date(subscription.renewal_failure_started_at)
    : null;
  const failureStartedAt = storedFailureStartedAt && Number.isFinite(storedFailureStartedAt.getTime())
    ? storedFailureStartedAt
    : now;
  const schedule = getSubscriptionRenewalFailureSchedule({
    failureStartedAt,
    completedAttemptCount,
    failureKind,
  });
  const { error } = await adminSupabase
    .from("business_subscriptions" as never)
    .update(({
      status: failureKind === "soft_decline" ? "past_due" : "needs_action",
      renewal_failure_started_at: failureStartedAt.toISOString(),
      renewal_grace_ends_at: schedule.graceEndsAt.toISOString(),
      renewal_next_retry_at: schedule.nextRetryAt?.toISOString() ?? null,
      renewal_last_attempt_at: now.toISOString(),
      renewal_attempt_count: completedAttemptCount,
      renewal_failure_kind: failureKind,
      renewal_last_error_code: errorCode.slice(0, 120),
    }) as never)
    .eq("id" as never, subscription.id as never)
    .eq("renewal_attempt_count" as never, currentAttemptCount as never);

  if (error) {
    throw new Error(`RENEWAL_FAILURE_STATE_UPDATE_FAILED: ${error.message}`);
  }

  return schedule;
}

function createEmptyRetentionMaintenanceResult(): RetentionMaintenanceResult {
  return {
    retentionStarted: 0,
    pendingDeleteEntitlements: 0,
    archivedMenuSites: 0,
    alreadyPendingDelete: 0,
    anomalies: [],
    errors: [],
  };
}

function isPastIso(value: string | null | undefined, now: Date) {
  if (!value) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && time <= now.getTime();
}

function getUniqueStrings(values: Array<string | null | undefined>) {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value))));
}

function logSubscriptionLifecycleTargets({
  stage,
  subscription,
  entitlements,
}: {
  stage: "renewal" | "expiration" | "payment_issue_retention";
  subscription: DueSubscription;
  entitlements: SubscriptionLifecycleEntitlement[];
}) {
  const targets = getSubscriptionLifecycleTargets({
    subscriptionId: subscription.id,
    representativeMenuSiteId: subscription.menu_site_id,
    entitlements,
  });

  console.info("[cron/process-subscriptions] lifecycle targets", {
    stage,
    subscriptionId: subscription.id,
    linkedEntitlementCount: targets.entitlementIds.length,
    linkedMenuSiteCount: targets.menuSiteIds.length,
    legacyMultiSite: targets.isLegacyMultiSite,
  });

  return targets;
}

async function archiveBusinessMenuSites(adminSupabase: ReturnType<typeof createAdminClient>, menuSiteIds: string[]) {
  const ids = getUniqueStrings(menuSiteIds);
  if (ids.length === 0) {
    return { count: 0, error: null };
  }

  const { error } = await adminSupabase
    .from("menu_sites")
    .update({ status: "archived" })
    .in("id", ids);

  return { count: error ? 0 : ids.length, error };
}

async function startRetentionForPaymentIssueSubscriptions({
  adminSupabase,
  dryRun,
  execute,
  now,
  targetSubscriptionId,
}: {
  adminSupabase: ReturnType<typeof createAdminClient>;
  dryRun: boolean;
  execute: boolean;
  now: Date;
  targetSubscriptionId?: string | null;
}): Promise<RetentionMaintenanceResult> {
  const result = createEmptyRetentionMaintenanceResult();
  const nowIso = now.toISOString();
  let subscriptionQuery = adminSupabase
    .from("business_subscriptions" as never)
    .select("id, user_id, menu_site_id, business_profile_id, product_key, plan_type, billing_cycle, billing_key_ref, status, amount, currency, portone_payment_id, next_billing_at, last_paid_at, cancel_at_period_end, current_period_start, current_period_end, renewal_failure_started_at, renewal_grace_ends_at, renewal_next_retry_at, renewal_last_attempt_at, renewal_attempt_count, renewal_failure_kind, renewal_last_error_code, created_at")
    .in("status" as never, [...PAYMENT_ISSUE_STATUSES] as never)
    .in("product_key" as never, [...SUBSCRIPTION_PRODUCT_KEYS] as never);

  if (targetSubscriptionId) {
    subscriptionQuery = subscriptionQuery.eq("id" as never, targetSubscriptionId as never);
  }

  const { data, error } = await subscriptionQuery;

  if (error) {
    result.errors.push(`결제 이슈 구독 조회 실패: ${error.message}`);
    return result;
  }

  const subscriptions = ((data ?? []) as unknown as DueSubscription[]).filter((subscription) => {
    const restrictionStartsAt = subscription.renewal_grace_ends_at
      ?? subscription.current_period_end
      ?? subscription.next_billing_at;
    return isPastIso(restrictionStartsAt, now);
  });

  for (const subscription of subscriptions) {
    const { data: entitlementRows, error: entitlementError } = await adminSupabase
      .from("service_entitlements")
      .select("id, user_id, menu_site_id, subscription_id, plan_type, product_key, billing_type, status, access_expires_at, expired_at, data_retention_until, deleted_scheduled_at")
      .eq("subscription_id", subscription.id)
      .eq("status", "active")
      .in("plan_type", [...BUSINESS_PLAN_TYPES])
      .lte("access_expires_at", nowIso);

    if (entitlementError) {
      result.errors.push(`결제 이슈 entitlement 조회 실패(${subscription.id}): ${entitlementError.message}`);
      continue;
    }

    const entitlements = (entitlementRows ?? []) as RetentionEntitlement[];
    if (entitlements.length === 0) continue;
    logSubscriptionLifecycleTargets({
      stage: "payment_issue_retention",
      subscription,
      entitlements,
    });

    const restrictionStartedAt = subscription.renewal_grace_ends_at ?? nowIso;
    const dataRetentionUntil = getPaymentIssueDataRetentionUntil(restrictionStartedAt);
    if (!dataRetentionUntil) {
      result.errors.push(`보관 종료일 계산 실패(${subscription.id})`);
      continue;
    }

    if (dryRun || !execute) {
      result.retentionStarted += entitlements.length;
      continue;
    }

    let transition: Awaited<ReturnType<typeof startPaymentIssueRetention>>;
    try {
      transition = await startPaymentIssueRetention({
        adminSupabase,
        subscriptionId: subscription.id,
        restrictionStartedAt,
        dataRetentionUntil,
      });
    } catch (transitionError) {
      result.errors.push(
        transitionError instanceof Error
          ? `${transitionError.message} (${subscription.id})`
          : `결제 이슈 보관 전환 실패(${subscription.id})`,
      );
      continue;
    }

    result.retentionStarted += transition.entitlementCount;
    result.archivedMenuSites += transition.archivedMenuSiteCount;

    try {
      await createDataRetentionStartedNotification({ adminSupabase, subscription, dataRetentionUntil, nowIso });
    } catch (notificationError) {
      result.errors.push(notificationError instanceof Error ? notificationError.message : "결제 이슈 보관 시작 알림 이벤트 생성 실패");
    }
  }

  return result;
}

async function markRetentionEndedBusinessEntitlements({
  adminSupabase,
  dryRun,
  execute,
  now,
  targetSubscriptionId,
}: {
  adminSupabase: ReturnType<typeof createAdminClient>;
  dryRun: boolean;
  execute: boolean;
  now: Date;
  targetSubscriptionId?: string | null;
}): Promise<RetentionMaintenanceResult> {
  const result = createEmptyRetentionMaintenanceResult();
  const nowIso = now.toISOString();
  let entitlementQuery = adminSupabase
    .from("service_entitlements")
    .select("id, user_id, menu_site_id, subscription_id, plan_type, product_key, billing_type, status, access_expires_at, expired_at, data_retention_until, deleted_scheduled_at")
    .in("plan_type", [...BUSINESS_PLAN_TYPES])
    .in("status", ["expired", "archived", "payment_failed", "past_due", "failed", "pending_delete"]);

  if (targetSubscriptionId) {
    entitlementQuery = entitlementQuery.eq("subscription_id", targetSubscriptionId);
  }

  const { data, error } = await entitlementQuery;

  if (error) {
    result.errors.push(`유료 보관 종료 entitlement 조회 실패: ${error.message}`);
    return result;
  }

  const entitlements = (data ?? []) as RetentionEntitlement[];
  const alreadyPending = entitlements.filter((entitlement) => entitlement.status === "pending_delete");
  const dueEntitlements = entitlements.filter((entitlement) => {
    if (entitlement.status === "pending_delete") return false;
    const retentionEndsAt = entitlement.data_retention_until ?? entitlement.deleted_scheduled_at;
    return isRetentionEndedAfterKstDday(retentionEndsAt, now);
  });
  const anomalyEntitlements = entitlements.filter((entitlement) => {
    if (entitlement.status === "pending_delete") return false;
    if (entitlement.data_retention_until || entitlement.deleted_scheduled_at) return false;
    return isPastIso(entitlement.access_expires_at, now);
  });

  result.alreadyPendingDelete = alreadyPending.length;
  result.anomalies.push(
    ...anomalyEntitlements.map((entitlement) => ({
      type: "expired_access_without_retention_date" as const,
      entitlementId: entitlement.id,
      menuSiteId: entitlement.menu_site_id,
      status: entitlement.status,
      accessExpiresAt: entitlement.access_expires_at,
    }))
  );

  if (dueEntitlements.length === 0) {
    return result;
  }

  result.pendingDeleteEntitlements = dueEntitlements.length;

  if (dryRun || !execute) {
    return result;
  }

  const dueIds = dueEntitlements.map((entitlement) => entitlement.id);
  const dueIdsMissingDeletedScheduledAt = dueEntitlements
    .filter((entitlement) => !entitlement.deleted_scheduled_at)
    .map((entitlement) => entitlement.id);

  const { error: updateError } = await adminSupabase
    .from("service_entitlements")
    .update({ status: "pending_delete" })
    .in("id", dueIds);

  if (updateError) {
    result.errors.push(`유료 보관 종료 pending_delete 전환 실패: ${updateError.message}`);
    return result;
  }

  if (dueIdsMissingDeletedScheduledAt.length > 0) {
    const { error: deletedAtError } = await adminSupabase
      .from("service_entitlements")
      .update({ deleted_scheduled_at: nowIso })
      .in("id", dueIdsMissingDeletedScheduledAt);

    if (deletedAtError) {
      result.errors.push(`유료 보관 종료 삭제 예정 시각 업데이트 실패: ${deletedAtError.message}`);
    }
  }

  const archiveResult = await archiveBusinessMenuSites(
    adminSupabase,
    dueEntitlements.map((entitlement) => entitlement.menu_site_id).filter((menuSiteId): menuSiteId is string => Boolean(menuSiteId))
  );
  if (archiveResult.error) {
    result.errors.push(`유료 보관 종료 메뉴판 보관 상태 전환 실패: ${archiveResult.error.message}`);
  } else {
    result.archivedMenuSites += archiveResult.count;
  }

  return result;
}

async function findStaleActiveEntitlementAnomalies(
  adminSupabase: ReturnType<typeof createAdminClient>,
  now: Date,
  targetSubscriptionId?: string | null,
) {
  let entitlementQuery = adminSupabase
    .from("service_entitlements")
    .select("id, user_id, menu_site_id, subscription_id, plan_type, product_key, billing_type, status, access_expires_at, expired_at, data_retention_until, deleted_scheduled_at")
    .eq("status", "active")
    .in("plan_type", [...BUSINESS_PLAN_TYPES])
    .lte("access_expires_at", now.toISOString())
    .is("data_retention_until", null)
    .is("deleted_scheduled_at", null);

  if (targetSubscriptionId) {
    entitlementQuery = entitlementQuery.eq("subscription_id", targetSubscriptionId);
  }

  const { data, error } = await entitlementQuery;

  if (error) {
    return {
      anomalies: [],
      error: `stale active entitlement 조회 실패: ${error.message}`,
    };
  }

  return {
    anomalies: ((data ?? []) as RetentionEntitlement[]).map((entitlement) => ({
      type: "stale_active_entitlement" as const,
      entitlementId: entitlement.id,
      menuSiteId: entitlement.menu_site_id,
      status: entitlement.status,
      accessExpiresAt: entitlement.access_expires_at,
    })),
    error: null,
  };
}

async function loadDisplaySetDiscount(adminSupabase: ReturnType<typeof createAdminClient>, subscription: DueSubscription, now: Date) {
  if (subscription.billing_cycle !== "monthly" || !["business_basic_single_monthly", "business_basic_multi_monthly"].includes(subscription.product_key)) return 0;
  const { data, error } = await adminSupabase
    .from("business_subscriptions" as never)
    .select("id, product_key, status, created_at, current_period_end, next_billing_at")
    .eq("user_id" as never, subscription.user_id as never);
  if (error) {
    // 할인 여부를 모르면 원래 가격으로 결제하지 않고 이번 시도를 넘긴다.
    throw new Error(`DISPLAY_SET_DISCOUNT_LOOKUP_FAILED: ${error.message}`);
  }
  return getDisplaySetDiscount(subscription.id, (data ?? []) as unknown as SetDiscountSubscription[], now);
}

async function processDueSubscription({
  adminSupabase,
  subscription,
  dryRun,
  execute,
  planChangeExecute,
  requireTestBillingChannel,
  now,
}: {
  adminSupabase: ReturnType<typeof createAdminClient>;
  subscription: DueSubscription;
  dryRun: boolean;
  execute: boolean;
  planChangeExecute: boolean;
  requireTestBillingChannel: boolean;
  now: Date;
}): Promise<CronItem> {
  if (subscription.status === "active" && menuPlanChangeLedgerReady()) {
    try {
      const change = await processMenuPlanChangeRenewal(adminSupabase, subscription.id, !planChangeExecute);
      if (change) {
        if (change.action === "charged") {
          revalidatePath("/mypage");
          revalidatePath(`/mypage/menus/${change.menuId}/edit`);
          revalidatePath(`/mypage/menus/${change.menuId}/preview`);
          if (change.slug) revalidatePath(`/menu/${change.slug}`);
        }
        return change;
      }
    } catch (error) {
      console.error("[cron/process-subscriptions] reserved plan change requires review", { subscriptionId: subscription.id, message: error instanceof Error ? error.message : "unknown" });
      // A reserved payment never falls back to charging the old contract amount.
      return { subscriptionId: subscription.id, productKey: subscription.product_key, action: "failed", nextBillingAt: subscription.next_billing_at, message: "PLAN_CHANGE_RENEWAL_REQUIRES_REVIEW" };
    }
  }
  const product = getSubscriptionProduct(subscription.product_key);
  const periodStart = getPeriodStart(subscription, now);
  const periodEnd = addBillingCycle(periodStart, subscription.billing_cycle);
  const attemptNumber = Math.max(1, (subscription.renewal_attempt_count ?? 0) + 1);
  const paymentId = getSubscriptionRenewalPaymentId(
    createRenewalPaymentId(subscription, periodStart),
    attemptNumber,
  );

  if (!product || product.paymentType !== "subscription") {
    return { subscriptionId: subscription.id, productKey: subscription.product_key, action: "skipped_invalid_product", nextBillingAt: subscription.next_billing_at };
  }

  // 내리기 예약 (2026-12-10): 다음 결제일이 되면 새 범위와 금액으로 바꾼 뒤 그 금액으로 결제한다.
  const scheduledTier = subscription.cancel_at_period_end ? null : getScheduledServiceTierRenewal(subscription, now);
  if (scheduledTier && execute && !dryRun) {
    try {
      const applied = await applyScheduledServiceTier(adminSupabase, { ...subscription, amount: subscription.amount ?? product.amount }, now);
      if (applied) subscription = { ...subscription, amount: applied.amount, menu_plan_version: "2026-12-10", service_tier: applied.serviceTier, scheduled_service_tier: null, scheduled_service_tier_at: null };
    } catch (error) {
      console.error("[cron/process-subscriptions] scheduled tier change requires review", { subscriptionId: subscription.id, message: error instanceof Error ? error.message : "unknown" });
      // 예약한 금액이 아닌 옛 금액으로 결제하지 않는다.
      return { subscriptionId: subscription.id, productKey: subscription.product_key, action: "failed", nextBillingAt: subscription.next_billing_at, message: "SCHEDULED_TIER_CHANGE_REQUIRES_REVIEW" };
    }
  }
  const baseRenewalAmount = scheduledTier && (dryRun || !execute) ? scheduledTier.amount : getMenuPlanRenewalAmount(subscription, product.amount);
  // 디스플레이 세트 할인 (2026-12-10): 같은 계정에 이용 중인 디스플레이가 있으면 메뉴판 하나만 월 2,000원 뺀다.
  let setDiscount = 0;
  try {
    setDiscount = await loadDisplaySetDiscount(adminSupabase, subscription, now);
  } catch (error) {
    console.error("[cron/process-subscriptions] display set discount lookup failed; retry later", { subscriptionId: subscription.id, message: error instanceof Error ? error.message : "unknown" });
    return { subscriptionId: subscription.id, productKey: subscription.product_key, action: "failed", nextBillingAt: subscription.next_billing_at, message: "DISPLAY_SET_DISCOUNT_LOOKUP_FAILED" };
  }
  const renewalAmount = Math.max(0, baseRenewalAmount - setDiscount);

  const renewalDisposition = getSubscriptionRenewalDisposition({
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
    billingKeyRef: subscription.billing_key_ref,
  });

  if (renewalDisposition === "expire_at_period_end") {
    if (dryRun || !execute) {
      return {
        subscriptionId: subscription.id,
        productKey: subscription.product_key,
        action: "would_cancel_at_period_end",
        nextBillingAt: subscription.next_billing_at,
      };
    }

    await expireSubscriptionAtPeriodEnd({ adminSupabase, subscription, periodStart });
    return {
      subscriptionId: subscription.id,
      productKey: subscription.product_key,
      action: "canceled_at_period_end",
      nextBillingAt: null,
    };
  }

  if (renewalDisposition === "skip_missing_billing_key") {
    return {
      subscriptionId: subscription.id,
      productKey: subscription.product_key,
      action: "skipped_missing_billing_key",
      amount: renewalAmount,
      nextBillingAt: subscription.next_billing_at,
    };
  }

  if (dryRun || !execute) {
    return {
      subscriptionId: subscription.id,
      productKey: subscription.product_key,
      action: "would_charge",
      amount: renewalAmount,
      nextBillingAt: periodEnd.toISOString(),
      paymentId,
    };
  }

  const billingKeyRef = subscription.billing_key_ref;
  if (!billingKeyRef) {
    throw new Error("RENEWAL_BILLING_KEY_INVARIANT_FAILED");
  }

  const businessProfile = await getBusinessProfile(adminSupabase, subscription.business_profile_id);
  let billingPayment: PortOneBillingPaymentResult;
  try {
    if (requireTestBillingChannel) {
      await assertPortOneBillingKeyUsesConfiguredTestChannel({ billingKey: billingKeyRef });
    }

    billingPayment = await hasExistingPayment(adminSupabase, paymentId)
      ? await getPaidBillingPayment({
          paymentId,
          orderName: getOrderName(product),
          amount: renewalAmount,
        })
      : await payWithBillingKey({
          paymentId,
          billingKey: billingKeyRef,
          orderName: getOrderName(product),
          amount: renewalAmount,
          customer: {
            id: subscription.user_id,
            name: businessProfile?.business_name ?? undefined,
          },
        });

    if (requireTestBillingChannel) {
      assertPortOnePaymentUsesTestChannel(billingPayment.rawPayment);
    }
  } catch (error) {
    const failureMessage = getSafePortOneMessage(error);
    const failureKind = error instanceof PortOneBillingError
      ? classifySubscriptionRenewalFailure(error.safeDebug)
      : "technical_unknown";
    await markSubscriptionRenewalFailure({
      adminSupabase,
      subscription,
      failureKind,
      errorCode: getRenewalFailureCode(error),
      now,
    });
    if (failureKind === "soft_decline" || failureKind === "hard_decline") {
      try {
        await createPaymentFailedNotification({
          adminSupabase,
          subscription,
          product,
          amount: renewalAmount,
          paymentId,
          periodStart,
          failureMessage,
        });
      } catch (notificationError) {
        console.error("[cron/process-subscriptions] payment_failed notification failed", {
          subscriptionId: subscription.id,
          userId: subscription.user_id,
          paymentId,
          message: notificationError instanceof Error ? notificationError.message : "unknown",
        });
      }
    }
    return {
      subscriptionId: subscription.id,
      productKey: subscription.product_key,
      action: "failed",
      amount: renewalAmount,
      nextBillingAt: subscription.next_billing_at,
      paymentId,
      message: failureMessage,
    };
  }

  try {
    await finalizePaidRenewal({
      adminSupabase,
      subscription,
      product,
      amount: renewalAmount,
      paymentId,
      periodStart,
      periodEnd,
      portonePayment: billingPayment.rawPayment,
    });
  } catch (error) {
    await markSubscriptionRenewalFailure({
      adminSupabase,
      subscription,
      failureKind: "persistence",
      errorCode: getRenewalFailureCode(error),
      now,
    });
    console.error("[cron/process-subscriptions] paid renewal requires persistence review", {
      subscriptionId: subscription.id,
      userId: subscription.user_id,
      paymentId,
      message: error instanceof Error ? error.message : "unknown",
    });
    return {
      subscriptionId: subscription.id,
      productKey: subscription.product_key,
      action: "failed",
      amount: renewalAmount,
      nextBillingAt: subscription.next_billing_at,
      paymentId,
      message: "PAID_RENEWAL_PERSISTENCE_REQUIRES_REVIEW",
    };
  }

  return {
    subscriptionId: subscription.id,
    productKey: subscription.product_key,
    action: "charged",
    amount: renewalAmount,
    nextBillingAt: periodEnd.toISOString(),
    paymentId,
  };
}

async function processSubscriptions({
  dryRun,
  execute,
  trigger,
  planChangeExecute = false,
  targetSubscriptionId = null,
  requireTestBillingChannel = false,
}: ProcessSubscriptionsOptions) {
  const now = new Date();
  const adminSupabase = createAdminClient();

  let subscriptionQuery = adminSupabase
    .from("business_subscriptions" as never)
    .select("id, user_id, menu_site_id, business_profile_id, product_key, plan_type, billing_cycle, billing_key_ref, status, amount, menu_design_access, menu_plan_version, currency, portone_payment_id, next_billing_at, last_paid_at, cancel_at_period_end, current_period_start, current_period_end, renewal_failure_started_at, renewal_grace_ends_at, renewal_next_retry_at, renewal_last_attempt_at, renewal_attempt_count, renewal_failure_kind, renewal_last_error_code, created_at, service_tier, scheduled_service_tier, scheduled_service_tier_at")
    .in("status" as never, ["active", "past_due"] as never)
    .lte("next_billing_at" as never, now.toISOString() as never)
    .in("product_key" as never, [...SUBSCRIPTION_PRODUCT_KEYS] as never)
    .order("next_billing_at" as never, { ascending: true } as never);

  if (targetSubscriptionId) {
    subscriptionQuery = subscriptionQuery.eq("id" as never, targetSubscriptionId as never);
  }

  const { data, error } = await subscriptionQuery;

  if (error) {
    console.error("[cron/process-subscriptions] due subscription query failed", {
      trigger,
      code: error.code,
      message: error.message,
    });
    return jsonResponse({ ok: false, message: "구독 갱신 대상을 조회하지 못했습니다." }, 500);
  }

  const dueSubscriptions = ((data ?? []) as unknown as DueSubscription[]).filter((subscription) =>
    subscription.status === "active"
    || isSubscriptionRenewalRetryDue({
      failureKind: subscription.renewal_failure_kind,
      attemptCount: subscription.renewal_attempt_count,
      nextRetryAt: subscription.renewal_next_retry_at,
      now,
    })
  );
  const items: CronItem[] = [];

  for (const subscription of dueSubscriptions) {
    const item = await processDueSubscription({
      adminSupabase,
      subscription,
      dryRun,
      execute,
      planChangeExecute,
      requireTestBillingChannel,
      now,
    });
    items.push(item);
  }

  const paymentIssueRetentionResult = await startRetentionForPaymentIssueSubscriptions({
    adminSupabase,
    dryRun,
    execute,
    now,
    targetSubscriptionId,
  });
  const retentionEndedResult = await markRetentionEndedBusinessEntitlements({
    adminSupabase,
    dryRun,
    execute,
    now,
    targetSubscriptionId,
  });
  const staleActiveResult = await findStaleActiveEntitlementAnomalies(adminSupabase, now, targetSubscriptionId);
  const lifecycleAnomalies = [
    ...paymentIssueRetentionResult.anomalies,
    ...retentionEndedResult.anomalies,
    ...staleActiveResult.anomalies,
  ];
  const lifecycleErrors = [
    ...paymentIssueRetentionResult.errors,
    ...retentionEndedResult.errors,
    ...(staleActiveResult.error ? [staleActiveResult.error] : []),
  ];

  const summary = {
    trigger,
    dryRun: dryRun && !planChangeExecute,
    execute: execute || planChangeExecute,
    legacyDryRun: dryRun,
    legacyExecute: execute,
    planChangeExecute,
    targeted: Boolean(targetSubscriptionId),
    requireTestBillingChannel,
    executeEnabledForGet: isSubscriptionCronExecuteEnabled(),
    dueCount: dueSubscriptions.length,
    processed: items.length,
    charged: items.filter((item) => item.action === "charged").length,
    canceled: items.filter((item) => item.action === "canceled_at_period_end").length,
    failed: items.filter((item) => item.action === "failed").length,
    skipped: items.filter((item) => item.action.startsWith("skipped")).length,
    paymentIssueRetentionStarted: paymentIssueRetentionResult.retentionStarted,
    businessPendingDeleteEntitlements: retentionEndedResult.pendingDeleteEntitlements,
    businessAlreadyPendingDeleteEntitlements: retentionEndedResult.alreadyPendingDelete,
    lifecycleArchivedMenuSites: paymentIssueRetentionResult.archivedMenuSites + retentionEndedResult.archivedMenuSites,
    lifecycleAnomalies: lifecycleAnomalies.length,
    lifecycleErrors: lifecycleErrors.length,
  };

  console.info("[cron/process-subscriptions] completed", summary);

  return jsonResponse({
    ok: true,
    ...summary,
    items,
    lifecycleMaintenance: {
      paymentIssueRetentionStarted: paymentIssueRetentionResult.retentionStarted,
      businessPendingDeleteEntitlements: retentionEndedResult.pendingDeleteEntitlements,
      alreadyPendingDeleteEntitlements: retentionEndedResult.alreadyPendingDelete,
      archivedMenuSites: paymentIssueRetentionResult.archivedMenuSites + retentionEndedResult.archivedMenuSites,
      anomalies: lifecycleAnomalies.slice(0, 50),
      errors: lifecycleErrors,
      notes: [
        "D-Day는 KST 기준 마지막 복구 가능일로 유지하고, 다음날부터 pending_delete 대상으로 봅니다.",
        "access_expires_at이 지났지만 보관 종료일이 없는 legacy/stale entitlement는 자동 삭제하지 않고 anomaly로 보고합니다.",
      ],
    },
  });
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return jsonResponse({ ok: false, message: "Unauthorized" }, 401);
  }

  const execute = isSubscriptionCronExecuteEnabled();
  return processSubscriptions({
    trigger: "get",
    execute,
    dryRun: !execute,
    planChangeExecute: resolvePlanChangeRenewalExecution({trigger:"get",ledgerReady:menuPlanChangeLedgerReady(),enabled:menuPlanChangeRenewalsEnabled(),execute,dryRun:!execute}),
  });
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return jsonResponse({ ok: false, message: "Unauthorized" }, 401);
  }

  const body = await parseRequestBody(request);
  const requestedExecute = getBoolean(body.execute, false);
  const requestedDryRun = requestedExecute ? getBoolean(body.dryRun, false) : true;
  const execution = resolveSubscriptionRenewalPostExecution({
    requestedExecute,
    requestedDryRun,
    rawTargetSubscriptionId: body.targetSubscriptionId,
    globalExecuteEnabled: isSubscriptionCronExecuteEnabled(),
    qaExecuteEnabled: isSubscriptionRenewalQaExecuteEnabled(),
    qaAllowedSubscriptionIds: getSubscriptionRenewalQaAllowedIds(
      process.env.SUBSCRIPTION_RENEWAL_QA_ALLOWED_IDS,
    ),
  });

  if (!execution.ok) {
    return jsonResponse({ ok: false, message: execution.message }, execution.status);
  }

  return processSubscriptions({
    trigger: "post",
    execute: execution.execute,
    dryRun: execution.dryRun,
    targetSubscriptionId: execution.targetSubscriptionId,
    requireTestBillingChannel: execution.requireTestBillingChannel,
    planChangeExecute: execution.targetSubscriptionId
      ? false
      : resolvePlanChangeRenewalExecution({
          trigger: "post",
          ledgerReady: menuPlanChangeLedgerReady(),
          enabled: menuPlanChangeRenewalsEnabled(),
          execute: execution.execute,
          dryRun: execution.dryRun,
        }),
  });
}
