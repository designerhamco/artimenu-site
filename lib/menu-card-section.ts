import { getRemainingDaysUntilKst, resolveServiceLifecycle, type LifecycleSubscription } from "@/lib/mypage-service-lifecycle";
import { getPaymentIssueDataRetentionUntil } from "@/lib/service-retention-policy";

/** 내 메뉴판 tab a menu belongs to; "deleted" menus are past their recovery window and are not listed or counted. */
export type MenuCardSection = "active" | "holding" | "deleted";

type SectionEntitlement = {
  subscription_id?: string | null;
  plan_type?: string | null;
  status?: string | null;
  access_expires_at?: string | null;
  data_retention_until?: string | null;
  deleted_scheduled_at?: string | null;
};
type SectionSubscription = NonNullable<LifecycleSubscription> & { id?: string | null; menu_site_id?: string | null };

const text = (value: unknown) => typeof value === "string" ? value : "";

/** The one rule behind 이용 중 / 복구 가능 and every "내 메뉴판" count (2026-12-30: each screen used to count on its own). */
export function resolveMenuCardSection({ site, entitlement, subscriptions, now = new Date() }: {
  site: { id?: string | null; status?: string | null; settings?: unknown };
  entitlement?: SectionEntitlement | null;
  subscriptions: readonly SectionSubscription[];
  now?: Date;
}): MenuCardSection {
  const settings = site.settings && typeof site.settings === "object" && !Array.isArray(site.settings) ? site.settings as Record<string, unknown> : {};
  const fromEntitlement = Boolean(text(entitlement?.plan_type));
  const fromSettings = !fromEntitlement && Boolean(text(settings.plan_type));
  const planType = fromEntitlement ? text(entitlement?.plan_type) : text(settings.plan_type);
  const entitlementStatus = fromEntitlement ? text(entitlement?.status) : "";
  const accessExpiresAt = fromEntitlement ? text(entitlement?.access_expires_at) : fromSettings ? text(settings.access_expires_at) : "";
  const dataRetentionUntil = fromEntitlement ? text(entitlement?.data_retention_until) : fromSettings ? text(settings.data_retention_until) : "";
  const deletedScheduledAt = fromEntitlement ? text(entitlement?.deleted_scheduled_at) : "";

  const own = site.id ? subscriptions.filter(subscription => subscription.menu_site_id === site.id
    || Boolean(entitlement?.subscription_id && subscription.id === entitlement.subscription_id)) : [];
  const subscription = own.find(({ status }) => status === "active") ?? own[0];
  const lifecycle = resolveServiceLifecycle({ entitlement, subscription, menuSite: site, now });
  if (lifecycle.isRenewalOverdue || (lifecycle.isRenewalProcessing && lifecycle.hasCurrentAccess)) return "active";

  const retentionEnd = dataRetentionUntil || deletedScheduledAt || (lifecycle.isPaymentGraceExpired && subscription?.renewal_grace_ends_at
    ? getPaymentIssueDataRetentionUntil(subscription.renewal_grace_ends_at) ?? "" : "");
  const retentionDays = retentionEnd ? getRemainingDaysUntilKst(retentionEnd, now) : null;
  const recoverable = retentionDays !== null && retentionDays >= 0;
  const accessDays = accessExpiresAt ? getRemainingDaysUntilKst(accessExpiresAt, now) : null;
  const expired = (retentionDays !== null && retentionDays < 0)
    || (accessDays !== null && accessDays < 0 && !lifecycle.isRenewalProcessing && !lifecycle.isPaymentGraceActive);
  const isBusinessService = planType === "business_basic" || planType === "business_display";
  const restricted = site.status === "archived" || entitlementStatus !== "active" || expired
    || (isBusinessService && !lifecycle.hasCurrentAccess) || lifecycle.hasPaymentIssue;
  return !restricted ? "active" : recoverable ? "holding" : "deleted";
}

function entitlementPriority({ plan_type, status }: { plan_type?: string | null; status?: string | null }) {
  if (plan_type === "business_basic") return status === "active" ? 0 : 1;
  if (plan_type === "personal_trial") return status === "active" ? 2 : 3;
  return 4;
}

/** The one entitlement that speaks for each menu: business before trial, active before ended. */
export function pickEntitlementBySite<T extends { menu_site_id?: string | null; plan_type?: string | null; status?: string | null }>(entitlements: readonly T[]) {
  const picked = new Map<string, T>();
  for (const entitlement of entitlements) {
    const siteId = text(entitlement.menu_site_id).trim();
    const current = picked.get(siteId);
    if (siteId && (!current || entitlementPriority(entitlement) < entitlementPriority(current))) picked.set(siteId, entitlement);
  }
  return picked;
}
