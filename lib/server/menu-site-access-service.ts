import "server-only";

import {
  assertMenuSitePermission,
  MenuSiteAccessError,
  type MenuSiteAccessContext,
  type MenuSiteAccessRole,
  type MenuSiteMemberRole,
  type MenuSitePermission,
} from "@/lib/menu-site-permissions";
import {
  resolveAccessibleMenuSiteIdsForActor,
  resolveAccessibleMenuSiteListAccessForActor,
  resolveMenuSiteAccessContextForActor,
  type MenuSiteLifecycleSnapshot,
  type MenuSiteMembershipCandidate,
} from "@/lib/menu-site-access-resolver";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
import {
  buildStaffWriteAuditEntry,
  type AuditedMenuSiteWritePermission,
  type MenuSiteWriteSurface,
} from "@/lib/staff-write-audit";
import { resolveServiceLifecycle } from "@/lib/mypage-service-lifecycle";
import { LEGACY_SERVICE_TIER, parseServiceTier, resolveEffectiveServiceTier, type ServiceTier } from "@/lib/service-tiers";

type MenuSiteRow = Pick<
  Database["public"]["Tables"]["menu_sites"]["Row"],
  "id" | "user_id" | "slug" | "status" | "settings"
>;

type ServiceEntitlementRow = {
  id: string;
  menu_site_id: string;
  plan_type: string | null;
  status: string | null;
  access_expires_at: string | null;
  data_retention_until: string | null;
  deleted_scheduled_at: string | null;
  created_at: string | null;
};

type BusinessSubscriptionRow = {
  id: string;
  menu_site_id: string | null;
  plan_type: string | null;
  status: string | null;
  cancel_at_period_end: boolean | null;
  current_period_end: string | null;
  next_billing_at: string | null;
  renewal_failure_started_at: string | null;
  renewal_grace_ends_at: string | null;
  renewal_next_retry_at: string | null;
  renewal_attempt_count: number | null;
  renewal_failure_kind: string | null;
  trial_ends_at: string | null;
  service_tier: string | null;
  scheduled_service_tier: string | null;
  scheduled_service_tier_at: string | null;
  created_at: string | null;
};

export type MenuSiteAccessReason =
  | "active"
  | "archived_menu_site"
  | "personal_trial_expired"
  | "personal_trial_pending_delete"
  | "inactive_entitlement"
  | "renewal_overdue"
  | "no_menu_site";

export type MenuSiteLifecycleState =
  | "active"
  | "payment_issue"
  | "expired_holding"
  | "pending_delete"
  | "deleted"
  | "unknown";

export type MenuSiteAccessState = {
  menuSiteId: string;
  menuSiteStatus: string | null;
  entitlementStatus: string | null;
  planType: string | null;
  canEdit: boolean;
  canUseWriteActions: boolean;
  canOwnerPreview: boolean;
  canPreview: boolean;
  canPublish: boolean;
  canViewPublic: boolean;
  canDownloadQr: boolean;
  canUseAi: boolean;
  canConvertToBusiness: boolean;
  isReadOnly: boolean;
  isPendingDelete: boolean;
  statusLabel: string;
  message: string | null;
  ctaLabel: string | null;
  lifecycleState: MenuSiteLifecycleState;
  reason: MenuSiteAccessReason;
  /** 지금 열리는 이용 범위(체험 중 ③, 값 없음 ③). 디스플레이·체험 메뉴판은 null. */
  serviceTier: ServiceTier | null;
  /** 저장된(고른) 범위. 체험 중에는 첫 결제 범위다. */
  chosenServiceTier: ServiceTier | null;
  scheduledServiceTier: ServiceTier | null;
  scheduledServiceTierAt: string | null;
};

export type AccessibleMenuSiteListItem = {
  menuSiteId: string;
  name: string;
  slug: string;
  templateKey: string;
  designId?: string;
  status: string;
  publishedAt: string | null;
  updatedAt: string;
  accessRole: MenuSiteAccessRole;
  isOwner: boolean;
  memberRole: MenuSiteMemberRole | null;
  permissions: readonly MenuSitePermission[];
};

export const MENU_SITE_INACTIVE_EDIT_MESSAGE =
  "서비스 이용 기간이 종료되었거나 결제 확인이 필요해 편집과 공개가 제한되었습니다. 보관 기간 안에 재구독하거나 결제를 정상화하면 기존 메뉴판을 이어서 사용할 수 있습니다.";
export const MENU_SITE_INACTIVE_PUBLISH_MESSAGE =
  "서비스 이용 기간이 종료되었거나 결제 확인이 필요해 공개 상태를 변경할 수 없습니다. 보관 기간 안에 재구독하거나 결제를 정상화한 뒤 다시 이용해주세요.";
export const MENU_SITE_INACTIVE_AI_MESSAGE =
  "현재 메뉴판은 서비스 이용 기간이 종료되어 AI 기능을 사용할 수 없습니다.";

const PERSONAL_TRIAL_PLAN_TYPES = new Set(["personal_trial", "personal_trial_basic_1month"]);
const BUSINESS_PLAN_TYPES = new Set(["business_basic", "business_display"]);
const INACTIVE_STATUSES = new Set(["expired", "archived", "pending_delete", "canceled", "cancelled", "failed", "payment_failed", "past_due"]);
const PAYMENT_BLOCKED_SUBSCRIPTION_STATUSES = new Set(["failed", "payment_failed", "past_due", "needs_action"]);
const KST_TIME_ZONE = "Asia/Seoul";
const DAY_MS = 1000 * 60 * 60 * 24;

function getKstDateParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: KST_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);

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

function getRemainingDaysUntilKst(value: string | null | undefined, now: Date = new Date()) {
  if (!value) return null;
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return null;
  }

  const todayStart = getKstDayStartTime(now);
  const retentionStart = getKstDayStartTime(date);

  if (todayStart === null || retentionStart === null) {
    return null;
  }

  return Math.round((retentionStart - todayStart) / DAY_MS);
}

function getRetentionEndsAt(entitlement: ServiceEntitlementRow | null | undefined) {
  return entitlement?.data_retention_until ?? entitlement?.deleted_scheduled_at ?? null;
}

function getRetentionWindowState(entitlement: ServiceEntitlementRow | null | undefined) {
  const retentionEndsAt = getRetentionEndsAt(entitlement);
  const daysUntilRetentionEnds = getRemainingDaysUntilKst(retentionEndsAt);
  const isOpen =
    daysUntilRetentionEnds !== null &&
    daysUntilRetentionEnds >= 0;

  return {
    retentionEndsAt,
    daysUntilRetentionEnds,
    isOpen,
    isExpiredOrDue: daysUntilRetentionEnds !== null && daysUntilRetentionEnds < 0,
  };
}

function getSettingsPlanType(settings: MenuSiteRow["settings"]) {
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) return null;
  const record = settings as Record<string, unknown>;
  const value = record.plan_type ?? record.source_plan_type ?? record.creation_plan_type;
  return typeof value === "string" ? value : null;
}

function isPersonalTrialPlan(planType: string | null | undefined) {
  return !!planType && PERSONAL_TRIAL_PLAN_TYPES.has(planType);
}

function isBusinessPlan(planType: string | null | undefined) {
  return !!planType && BUSINESS_PLAN_TYPES.has(planType);
}

function pickRelevantEntitlement(entitlements: ServiceEntitlementRow[]) {
  const activeBusiness = entitlements.find((entitlement) => entitlement.status === "active" && isBusinessPlan(entitlement.plan_type));
  if (activeBusiness) return activeBusiness;

  const activePersonalTrial = entitlements.find(
    (entitlement) => entitlement.status === "active" && isPersonalTrialPlan(entitlement.plan_type),
  );
  if (activePersonalTrial) return activePersonalTrial;

  const retentionScheduled = entitlements.find(
    (entitlement) => entitlement.status === "pending_delete" || entitlement.data_retention_until || entitlement.deleted_scheduled_at,
  );
  if (retentionScheduled) return retentionScheduled;

  const personalTrial = entitlements.find((entitlement) => isPersonalTrialPlan(entitlement.plan_type));
  if (personalTrial) return personalTrial;

  return entitlements[0] ?? null;
}

function pickRelevantSubscription(subscriptions: BusinessSubscriptionRow[]) {
  const activeSubscription = subscriptions.find((subscription) => subscription.status === "active");
  if (activeSubscription) return activeSubscription;

  return subscriptions.find((subscription) => PAYMENT_BLOCKED_SUBSCRIPTION_STATUSES.has(subscription.status ?? "")) ?? subscriptions[0] ?? null;
}

function buildAccessState(menuSite: MenuSiteRow, entitlements: ServiceEntitlementRow[], subscriptions: BusinessSubscriptionRow[]): MenuSiteAccessState {
  const state = buildLifecycleAccessState(menuSite, entitlements, subscriptions);
  const subscription = pickRelevantSubscription(subscriptions);
  if (state.planType !== "business_basic") {
    return { ...state, serviceTier: null, chosenServiceTier: null, scheduledServiceTier: null, scheduledServiceTierAt: null };
  }
  return {
    ...state,
    serviceTier: resolveEffectiveServiceTier({ serviceTier: subscription?.service_tier, trialEndsAt: subscription?.trial_ends_at }),
    chosenServiceTier: parseServiceTier(subscription?.service_tier) ?? LEGACY_SERVICE_TIER,
    scheduledServiceTier: parseServiceTier(subscription?.scheduled_service_tier),
    scheduledServiceTierAt: subscription?.scheduled_service_tier_at ?? null,
  };
}

type LifecycleAccessState = Omit<MenuSiteAccessState, "serviceTier" | "chosenServiceTier" | "scheduledServiceTier" | "scheduledServiceTierAt">;

function buildLifecycleAccessState(menuSite: MenuSiteRow, entitlements: ServiceEntitlementRow[], subscriptions: BusinessSubscriptionRow[]): LifecycleAccessState {
  const now = new Date();
  const entitlement = pickRelevantEntitlement(entitlements);
  const subscription = pickRelevantSubscription(subscriptions);
  const settingsPlanType = getSettingsPlanType(menuSite.settings);
  const planType = entitlement?.plan_type ?? settingsPlanType;
  const entitlementStatus = entitlement?.status ?? null;
  const subscriptionStatus = subscription?.status ?? null;
  const lifecycle = resolveServiceLifecycle({ entitlement, subscription, menuSite, now });
  const retentionWindow = getRetentionWindowState(entitlement);
  const isArchivedMenuSite = menuSite.status === "archived";
  const isPendingDelete = retentionWindow.isExpiredOrDue || (entitlementStatus === "pending_delete" && !retentionWindow.isOpen);
  const hasPaymentIssue = lifecycle.hasPaymentIssue;
  const isAccessExpired = lifecycle.hasExpiredEntitlementAccess;
  const isExpiredPersonalTrial =
    isPersonalTrialPlan(planType) &&
    (isPendingDelete ||
      entitlementStatus === "expired" ||
      entitlementStatus === "archived" ||
      (entitlementStatus === "active" && isAccessExpired));
  const hasActiveService =
    !isArchivedMenuSite &&
    !hasPaymentIssue &&
    Boolean(entitlement) &&
    entitlementStatus === "active" &&
    lifecycle.hasCurrentAccess &&
    !isPendingDelete &&
    !isExpiredPersonalTrial;

  if (isPendingDelete) {
    return {
      menuSiteId: menuSite.id,
      menuSiteStatus: menuSite.status,
      entitlementStatus,
      planType,
      canEdit: false,
      canUseWriteActions: false,
      canOwnerPreview: false,
      canPreview: false,
      canPublish: false,
      canViewPublic: false,
      canDownloadQr: false,
      canUseAi: false,
      canConvertToBusiness: false,
      isReadOnly: true,
      isPendingDelete: true,
      statusLabel: "종료됨",
      message: "보관 기간이 종료되어 미리보기를 사용할 수 없습니다. 복구 가능 기간이 종료되었습니다.",
      ctaLabel: null,
      lifecycleState: "pending_delete",
      reason: "personal_trial_pending_delete",
    };
  }

  const hasReviewablePaymentIssue = Boolean(entitlement)
    && entitlementStatus === "active"
    && hasPaymentIssue
    && !isArchivedMenuSite;

  if (hasReviewablePaymentIssue) {
    const isRenewalOverdue = lifecycle.isRenewalOverdue;
    return {
      menuSiteId: menuSite.id,
      menuSiteStatus: menuSite.status,
      entitlementStatus: isRenewalOverdue ? entitlementStatus : subscriptionStatus,
      planType,
      canEdit: false,
      canUseWriteActions: false,
      canOwnerPreview: true,
      canPreview: true,
      canPublish: false,
      canViewPublic: false,
      canDownloadQr: false,
      canUseAi: false,
      canConvertToBusiness: false,
      isReadOnly: true,
      isPendingDelete: false,
      statusLabel: isRenewalOverdue ? "갱신 확인 필요" : "결제 확인 필요",
      message: isRenewalOverdue
        ? "자동 갱신 처리가 지연되고 있습니다. 추가 결제나 재구독을 진행하지 말고 구독/결제 내역에서 상태를 확인해 주세요."
        : "결제 상태를 확인하는 동안 편집과 공개가 제한됩니다. 추가 결제를 진행하지 말고 구독/결제 내역에서 상태를 확인해 주세요.",
      ctaLabel: null,
      lifecycleState: "payment_issue",
      reason: isRenewalOverdue ? "renewal_overdue" : "inactive_entitlement",
    };
  }

  if (isArchivedMenuSite || hasPaymentIssue || isExpiredPersonalTrial || (entitlement && INACTIVE_STATUSES.has(entitlementStatus ?? "")) || !hasActiveService) {
    const isPersonalTrial = isPersonalTrialPlan(planType);
    const canOwnerPreview = retentionWindow.isOpen;
    const lifecycleState: MenuSiteLifecycleState = canOwnerPreview
      ? hasPaymentIssue ? "payment_issue" : "expired_holding"
      : "pending_delete";

    if (!canOwnerPreview) {
      return {
        menuSiteId: menuSite.id,
        menuSiteStatus: menuSite.status,
        entitlementStatus: hasPaymentIssue ? subscriptionStatus : entitlementStatus,
        planType,
        canEdit: false,
        canUseWriteActions: false,
        canOwnerPreview: false,
        canPreview: false,
        canPublish: false,
        canViewPublic: false,
        canDownloadQr: false,
        canUseAi: false,
        canConvertToBusiness: false,
        isReadOnly: true,
        isPendingDelete: true,
        statusLabel: "종료됨",
        message: "보관 기간이 종료되어 미리보기를 사용할 수 없습니다. 복구 가능 기간이 종료되었습니다.",
        ctaLabel: null,
        lifecycleState,
        reason: isArchivedMenuSite ? "archived_menu_site" : isPersonalTrial ? "personal_trial_pending_delete" : "inactive_entitlement",
      };
    }

    return {
      menuSiteId: menuSite.id,
      menuSiteStatus: menuSite.status,
      entitlementStatus: hasPaymentIssue ? subscriptionStatus : entitlementStatus,
      planType,
      canEdit: false,
      canUseWriteActions: false,
      canOwnerPreview,
      canPreview: canOwnerPreview,
      canPublish: false,
      canViewPublic: false,
      canDownloadQr: false,
      canUseAi: false,
      canConvertToBusiness: isPersonalTrial && canOwnerPreview,
      isReadOnly: true,
      isPendingDelete: false,
      statusLabel: hasPaymentIssue ? "결제 확인 필요" : isArchivedMenuSite ? "보관 중" : isPersonalTrial ? "체험 종료" : "서비스 기간 종료",
      message: MENU_SITE_INACTIVE_EDIT_MESSAGE,
      ctaLabel: isPersonalTrial ? "구독을 시작하고 복구" : null,
      lifecycleState,
      reason: isArchivedMenuSite ? "archived_menu_site" : isPersonalTrial ? "personal_trial_expired" : "inactive_entitlement",
    };
  }

  const canViewPublic = hasActiveService && menuSite.status === "published";
  return {
    menuSiteId: menuSite.id,
    menuSiteStatus: menuSite.status,
    entitlementStatus,
    planType,
    canEdit: hasActiveService,
    canUseWriteActions: hasActiveService,
    canOwnerPreview: hasActiveService,
    canPreview: hasActiveService,
    canPublish: hasActiveService,
    canViewPublic,
    canDownloadQr: canViewPublic,
    canUseAi: hasActiveService,
    canConvertToBusiness: false,
    isReadOnly: !hasActiveService,
    isPendingDelete: false,
    statusLabel: lifecycle.isPaymentGraceActive
      ? subscription?.renewal_failure_kind === "technical_unknown" || subscription?.renewal_failure_kind === "persistence"
        ? "결제 상태 확인 중"
        : "결제수단 확인 필요"
      : lifecycle.isRenewalProcessing
        ? "갱신 처리 중"
      : menuSite.status === "published"
        ? "공개중"
        : menuSite.status === "draft"
          ? "작성중"
          : "보관 중",
    message: lifecycle.isPaymentGraceActive
      ? "결제가 완료되지 않았지만 7일 유예 기간에는 편집과 공개를 계속 이용할 수 있습니다. 구독/결제 내역에서 상태를 확인해 주세요."
      : lifecycle.isRenewalProcessing
        ? "자동 결제를 처리 중입니다. 편집과 공개는 계속 이용할 수 있습니다."
      : null,
    ctaLabel: null,
    lifecycleState: "active",
    reason: "active",
  };
}

async function listEntitlements(menuSiteId: string) {
  const adminSupabase = createAdminClient();
  const { data, error } = await adminSupabase
    .from("service_entitlements")
    .select("id, menu_site_id, plan_type, status, access_expires_at, data_retention_until, deleted_scheduled_at, created_at")
    .eq("menu_site_id", menuSiteId)
    .order("created_at", { ascending: false });

  if (error) {
    console.warn("[menu-access] failed to load service entitlements", { menuSiteId, message: error.message, code: error.code });
    return [];
  }

  return (data ?? []) as ServiceEntitlementRow[];
}

async function listBusinessSubscriptions(menuSiteId: string) {
  const adminSupabase = createAdminClient();
  const { data, error } = await adminSupabase
    .from("business_subscriptions" as never)
    .select("id, menu_site_id, plan_type, status, cancel_at_period_end, current_period_end, next_billing_at, renewal_failure_started_at, renewal_grace_ends_at, renewal_next_retry_at, renewal_attempt_count, renewal_failure_kind, trial_ends_at, service_tier, scheduled_service_tier, scheduled_service_tier_at, created_at")
    .eq("menu_site_id" as never, menuSiteId as never)
    .order("created_at" as never, { ascending: false } as never);

  if (error) {
    console.warn("[menu-access] failed to load business subscriptions", { menuSiteId, message: error.message, code: error.code });
    return [];
  }

  return (data ?? []) as unknown as BusinessSubscriptionRow[];
}

export async function getMenuSiteAccessStatesForMenuSites({
  menuSiteIds,
}: {
  menuSiteIds: readonly string[];
}): Promise<Map<string, MenuSiteAccessState | null>> {
  const uniqueMenuSiteIds = [...new Set(menuSiteIds.filter(Boolean))];
  if (uniqueMenuSiteIds.length === 0) return new Map();

  const adminSupabase = createAdminClient();
  const [menuSitesResult, entitlementsResult, subscriptionsResult] = await Promise.all([
    adminSupabase
      .from("menu_sites")
      .select("id, user_id, slug, status, settings")
      .in("id", uniqueMenuSiteIds),
    adminSupabase
      .from("service_entitlements")
      .select("id, menu_site_id, plan_type, status, access_expires_at, data_retention_until, deleted_scheduled_at, created_at")
      .in("menu_site_id", uniqueMenuSiteIds)
      .order("created_at", { ascending: false }),
    adminSupabase
      .from("business_subscriptions" as never)
      .select("id, menu_site_id, plan_type, status, cancel_at_period_end, current_period_end, next_billing_at, renewal_failure_started_at, renewal_grace_ends_at, renewal_next_retry_at, renewal_attempt_count, renewal_failure_kind, trial_ends_at, service_tier, scheduled_service_tier, scheduled_service_tier_at, created_at")
      .in("menu_site_id" as never, uniqueMenuSiteIds as never)
      .order("created_at" as never, { ascending: false } as never),
  ]);

  if (menuSitesResult.error) {
    console.warn("[menu-access] failed to load menu sites", {
      count: uniqueMenuSiteIds.length,
      message: menuSitesResult.error.message,
      code: menuSitesResult.error.code,
    });
    return new Map(uniqueMenuSiteIds.map((menuSiteId) => [menuSiteId, null]));
  }

  if (entitlementsResult.error) {
    console.warn("[menu-access] failed to load service entitlements", {
      count: uniqueMenuSiteIds.length,
      message: entitlementsResult.error.message,
      code: entitlementsResult.error.code,
    });
  }
  if (subscriptionsResult.error) {
    console.warn("[menu-access] failed to load business subscriptions", {
      count: uniqueMenuSiteIds.length,
      message: subscriptionsResult.error.message,
      code: subscriptionsResult.error.code,
    });
  }

  const entitlementsByMenuSiteId = new Map<string, ServiceEntitlementRow[]>();
  for (const entitlement of (entitlementsResult.data ?? []) as ServiceEntitlementRow[]) {
    const entries = entitlementsByMenuSiteId.get(entitlement.menu_site_id) ?? [];
    entries.push(entitlement);
    entitlementsByMenuSiteId.set(entitlement.menu_site_id, entries);
  }
  const subscriptionsByMenuSiteId = new Map<string, BusinessSubscriptionRow[]>();
  for (const subscription of (subscriptionsResult.data ?? []) as unknown as BusinessSubscriptionRow[]) {
    if (!subscription.menu_site_id) continue;
    const entries = subscriptionsByMenuSiteId.get(subscription.menu_site_id) ?? [];
    entries.push(subscription);
    subscriptionsByMenuSiteId.set(subscription.menu_site_id, entries);
  }
  const menuSiteById = new Map(
    ((menuSitesResult.data ?? []) as MenuSiteRow[]).map((menuSite) => [menuSite.id, menuSite]),
  );

  return new Map(uniqueMenuSiteIds.map((menuSiteId) => {
    const menuSite = menuSiteById.get(menuSiteId);
    return [
      menuSiteId,
      menuSite
        ? buildAccessState(
            menuSite,
            entitlementsByMenuSiteId.get(menuSiteId) ?? [],
            subscriptionsByMenuSiteId.get(menuSiteId) ?? [],
          )
        : null,
    ];
  }));
}

export async function getMenuSiteAccessStateForMenuSite({
  menuSiteId,
  userId,
}: {
  menuSiteId: string;
  userId?: string;
}) {
  if (!userId) {
    const accessStates = await getMenuSiteAccessStatesForMenuSites({ menuSiteIds: [menuSiteId] });
    return accessStates.get(menuSiteId) ?? null;
  }

  const adminSupabase = createAdminClient();
  let query = adminSupabase.from("menu_sites").select("id, user_id, slug, status, settings").eq("id", menuSiteId);
  query = query.eq("user_id", userId);

  const { data: menuSite, error } = await query.maybeSingle();
  if (error) {
    console.warn("[menu-access] failed to load menu site", { menuSiteId, message: error.message, code: error.code });
    return null;
  }

  if (!menuSite) return null;

  const [entitlements, subscriptions] = await Promise.all([
    listEntitlements(menuSite.id),
    listBusinessSubscriptions(menuSite.id),
  ]);
  return buildAccessState(menuSite as MenuSiteRow, entitlements, subscriptions);
}

export async function getMenuSiteAccessStateBySlug(slug: string) {
  const adminSupabase = createAdminClient();
  const { data: menuSite, error } = await adminSupabase
    .from("menu_sites")
    .select("id, user_id, slug, status, settings")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.warn("[menu-access] failed to load menu site by slug", { slug, message: error.message, code: error.code });
    return null;
  }

  if (!menuSite) return null;

  const [entitlements, subscriptions] = await Promise.all([
    listEntitlements(menuSite.id),
    listBusinessSubscriptions(menuSite.id),
  ]);
  return buildAccessState(menuSite as MenuSiteRow, entitlements, subscriptions);
}

function toLifecycleSnapshot(accessState: MenuSiteAccessState | null): MenuSiteLifecycleSnapshot | null {
  if (!accessState) return null;
  return {
    menuSiteId: accessState.menuSiteId,
    menuSiteStatus: accessState.menuSiteStatus,
    lifecycleState: accessState.lifecycleState,
    reason: accessState.reason,
    canPreview: accessState.canPreview,
  };
}

function accessCheckFailed(operation: string, error: { code?: string; message?: string } | null | undefined): never {
  console.warn("[menu-access] permission lookup failed", {
    operation,
    code: error?.code ?? "unknown",
    message: error?.message ?? "unknown",
  });
  throw new MenuSiteAccessError(
    "MENU_SITE_ACCESS_CHECK_FAILED",
    "메뉴판 권한을 확인하지 못했습니다. 잠시 후 다시 시도해주세요.",
    500,
  );
}

async function requireAuthenticatedAccessClient() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    if (error) {
      console.warn("[menu-access] authentication check failed", {
        code: error.code,
        message: error.message,
      });
    }
    throw new MenuSiteAccessError("AUTH_REQUIRED", "로그인이 필요합니다.", 401);
  }

  return { supabase, user };
}

export async function getMenuSiteAccessContextForAuthenticatedActor({
  supabase,
  actorUserId,
  menuSiteId,
}: {
  supabase: Awaited<ReturnType<typeof createClient>>;
  actorUserId: string;
  menuSiteId: string;
}): Promise<MenuSiteAccessContext> {
  return resolveMenuSiteAccessContextForActor({
    menuSiteId,
    actorUserId,
    loaders: {
      async findOwnedMenuSite(actorUserId, targetMenuSiteId) {
        const { data, error } = await supabase
          .from("menu_sites")
          .select("id, user_id")
          .eq("id", targetMenuSiteId)
          .eq("user_id", actorUserId)
          .maybeSingle();

        if (error) accessCheckFailed("findOwnedMenuSite", error);
        return data ? { id: data.id, userId: data.user_id } : null;
      },
      async findActiveMembership(actorUserId, targetMenuSiteId) {
        const { data, error } = await supabase
          .from("menu_site_members")
          .select("id, menu_site_id, user_id, role, status, permission_overrides")
          .eq("menu_site_id", targetMenuSiteId)
          .eq("user_id", actorUserId)
          .eq("status", "active")
          .maybeSingle();

        if (error) accessCheckFailed("findActiveMembership", error);
        if (!data) return null;
        return {
          id: data.id,
          menuSiteId: data.menu_site_id,
          userId: data.user_id,
          role: data.role,
          status: data.status,
          permissionOverrides: data.permission_overrides,
        } satisfies MenuSiteMembershipCandidate;
      },
      async loadLifecycleAccess(targetMenuSiteId) {
        return toLifecycleSnapshot(await getMenuSiteAccessStateForMenuSite({ menuSiteId: targetMenuSiteId }));
      },
    },
  });
}

export async function getMenuSiteAccessContext(menuSiteId: string): Promise<MenuSiteAccessContext> {
  const { supabase, user } = await requireAuthenticatedAccessClient();

  return getMenuSiteAccessContextForAuthenticatedActor({
    supabase,
    actorUserId: user.id,
    menuSiteId,
  });
}

export async function requireMenuSitePermission(
  menuSiteId: string,
  permission: MenuSitePermission,
): Promise<MenuSiteAccessContext> {
  const context = await getMenuSiteAccessContext(menuSiteId);
  return assertMenuSitePermission(context, permission);
}

export async function requireMenuSiteWriteAccess(
  menuSiteId: string,
  permission: AuditedMenuSiteWritePermission,
  surface: MenuSiteWriteSurface,
) {
  const context = await requireMenuSitePermission(menuSiteId, permission);
  const accessState = await getMenuSiteAccessStateForMenuSite({ menuSiteId });

  if (!accessState) {
    throw new MenuSiteAccessError(
      "MENU_SITE_NOT_FOUND",
      "메뉴판을 찾을 수 없거나 접근 권한이 없습니다.",
      404,
    );
  }

  const lifecycleAllowsWrite = permission === "menu.publish"
    ? accessState.canPublish
    : permission === "ai.use"
      ? accessState.canUseAi
      : accessState.canUseWriteActions && accessState.canEdit;

  if (!lifecycleAllowsWrite) {
    throw new MenuSiteAccessError(
      "MENU_SITE_STAFF_ACCESS_INACTIVE",
      permission === "menu.publish"
        ? MENU_SITE_INACTIVE_PUBLISH_MESSAGE
        : permission === "ai.use"
          ? MENU_SITE_INACTIVE_AI_MESSAGE
          : MENU_SITE_INACTIVE_EDIT_MESSAGE,
      403,
    );
  }

  const adminSupabase = createAdminClient();
  const auditEntry = buildStaffWriteAuditEntry(context, permission, surface);

  if (auditEntry) {
    const { error: auditError } = await adminSupabase.from("menu_site_audit_logs").insert(auditEntry);
    if (auditError) {
      throw new MenuSiteAccessError(
        "MENU_SITE_ACCESS_CHECK_FAILED",
        "직원 작업 감사 기록을 만들지 못해 작업을 시작할 수 없습니다.",
        500,
      );
    }
  }

  return {
    context,
    accessState,
    supabase: adminSupabase,
  };
}

export async function getAccessibleMenuSiteIds() {
  const { supabase, user } = await requireAuthenticatedAccessClient();

  return resolveAccessibleMenuSiteIdsForActor({
    actorUserId: user.id,
    loaders: {
      async listOwnedMenuSiteIds(actorUserId) {
        const { data, error } = await supabase
          .from("menu_sites")
          .select("id")
          .eq("user_id", actorUserId);

        if (error) accessCheckFailed("listOwnedMenuSiteIds", error);
        return (data ?? []).map((menuSite) => menuSite.id);
      },
      async listActiveMemberships(actorUserId) {
        const { data, error } = await supabase
          .from("menu_site_members")
          .select("id, menu_site_id, user_id, role, status, permission_overrides")
          .eq("user_id", actorUserId)
          .eq("status", "active");

        if (error) accessCheckFailed("listActiveMemberships", error);
        return (data ?? []).map((membership) => ({
          id: membership.id,
          menuSiteId: membership.menu_site_id,
          userId: membership.user_id,
          role: membership.role,
          status: membership.status,
          permissionOverrides: membership.permission_overrides,
        } satisfies MenuSiteMembershipCandidate));
      },
      async loadLifecycleAccess(targetMenuSiteId) {
        return toLifecycleSnapshot(await getMenuSiteAccessStateForMenuSite({ menuSiteId: targetMenuSiteId }));
      },
    },
  });
}

type AuthenticatedAccessClient = Awaited<ReturnType<typeof createClient>>;

async function resolveAccessibleMenuSiteListForAuthenticatedActor({
  supabase,
  actorUserId,
  ownedMenuSiteIds,
}: {
  supabase: AuthenticatedAccessClient;
  actorUserId: string;
  ownedMenuSiteIds?: readonly string[];
}) {
  return resolveAccessibleMenuSiteListAccessForActor({
    actorUserId,
    loaders: {
      async listOwnedMenuSiteIds(actorUserId) {
        if (ownedMenuSiteIds) {
          return [...ownedMenuSiteIds];
        }

        const { data, error } = await supabase
          .from("menu_sites")
          .select("id")
          .eq("user_id", actorUserId);

        if (error) accessCheckFailed("listAccessibleOwnedMenuSiteIds", error);
        return (data ?? []).map((menuSite) => menuSite.id);
      },
      async listActiveMemberships(actorUserId) {
        const { data, error } = await supabase
          .from("menu_site_members")
          .select("id, menu_site_id, user_id, role, status, permission_overrides")
          .eq("user_id", actorUserId)
          .eq("status", "active");

        if (error) accessCheckFailed("listAccessibleActiveMemberships", error);
        return (data ?? []).map((membership) => ({
          id: membership.id,
          menuSiteId: membership.menu_site_id,
          userId: membership.user_id,
          role: membership.role,
          status: membership.status,
          permissionOverrides: membership.permission_overrides,
        } satisfies MenuSiteMembershipCandidate));
      },
      async loadLifecycleAccess(targetMenuSiteId) {
        return toLifecycleSnapshot(await getMenuSiteAccessStateForMenuSite({ menuSiteId: targetMenuSiteId }));
      },
    },
  });
}

async function loadAccessibleMenuSiteList(
  accessEntries: Awaited<ReturnType<typeof resolveAccessibleMenuSiteListForAuthenticatedActor>>,
): Promise<AccessibleMenuSiteListItem[]> {

  if (accessEntries.length === 0) {
    return [];
  }

  const adminSupabase = createAdminClient();
  const { data, error } = await adminSupabase
    .from("menu_sites")
    .select("id, name, slug, template_key, status, published_at, updated_at, settings")
    .in("id", accessEntries.map((entry) => entry.menuSiteId));

  if (error) accessCheckFailed("loadAccessibleMenuSiteList", error);

  const menuSiteById = new Map((data ?? []).map((menuSite) => [menuSite.id, menuSite]));

  return accessEntries
    .map((entry): AccessibleMenuSiteListItem | null => {
      const menuSite = menuSiteById.get(entry.menuSiteId);
      if (!menuSite) return null;

      return {
        menuSiteId: menuSite.id,
        name: menuSite.name,
        slug: menuSite.slug,
        templateKey: menuSite.template_key,
        designId: typeof (menuSite.settings as Record<string, unknown> | null)?.menu_design_id === "string" ? String((menuSite.settings as Record<string, unknown>).menu_design_id) : undefined,
        status: menuSite.status,
        publishedAt: menuSite.published_at,
        updatedAt: menuSite.updated_at,
        accessRole: entry.accessRole,
        isOwner: entry.isOwner,
        memberRole: entry.memberRole,
        permissions: entry.permissions,
      };
    })
    .filter((entry): entry is AccessibleMenuSiteListItem => entry !== null)
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export async function getAccessibleStaffMenuSiteListForAuthenticatedActor({
  supabase,
  actorUserId,
  ownedMenuSiteIds,
}: {
  supabase: AuthenticatedAccessClient;
  actorUserId: string;
  ownedMenuSiteIds: readonly string[];
}): Promise<AccessibleMenuSiteListItem[]> {
  const accessEntries = await resolveAccessibleMenuSiteListForAuthenticatedActor({
    supabase,
    actorUserId,
    ownedMenuSiteIds,
  });

  return loadAccessibleMenuSiteList(accessEntries.filter((entry) => !entry.isOwner));
}

export async function getAccessibleMenuSiteList(): Promise<AccessibleMenuSiteListItem[]> {
  const { supabase, user } = await requireAuthenticatedAccessClient();
  const accessEntries = await resolveAccessibleMenuSiteListForAuthenticatedActor({
    supabase,
    actorUserId: user.id,
  });

  return loadAccessibleMenuSiteList(accessEntries);
}
