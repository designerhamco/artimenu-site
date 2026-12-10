import "server-only";

import { payWithBillingKey, getPaidBillingPayment } from "@/lib/portone-billing";
import {
  SERVICE_TIERS,
  SERVICE_TIER_LABELS,
  getServiceTierChangeKind,
  getServiceTierMonthlyPrice,
  getServiceTierOffer,
  getScheduledServiceTierRenewal,
  getServiceTierProductService,
  getUpgradeProratedAmount,
  parseServiceTier,
  serviceTierPricebook,
  LEGACY_SERVICE_TIER,
  type ServiceTier,
} from "@/lib/service-tiers";
import type { createAdminClient } from "@/lib/supabase/admin";

/*
 * 이용 범위 바꾸기 (2026-12-10, PlanChange 시안).
 * - 올리기: 바로 열리고, 이번 결제 기간에 남은 날만큼 차액을 등록된 카드로 바로 결제한다.
 * - 내리기: 다음 결제일에 바뀌도록 예약만 한다(그때까지 지금 범위 그대로). 정기결제가 예약을 반영한다.
 * - 무료 체험 중: 결제 없이 바로 바꾸고 첫 결제 금액만 달라진다.
 */

type Admin = ReturnType<typeof createAdminClient>;

export class ServiceTierChangeError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

type SubscriptionRow = {
  id: string;
  user_id: string;
  menu_site_id: string | null;
  business_profile_id: string | null;
  product_key: string;
  plan_type: string;
  billing_cycle: string;
  billing_key_ref: string | null;
  status: string;
  amount: number;
  currency: string;
  cancel_at_period_end: boolean;
  current_period_start: string | null;
  current_period_end: string | null;
  next_billing_at: string | null;
  trial_ends_at: string | null;
  service_tier: string | null;
  scheduled_service_tier: string | null;
  scheduled_service_tier_at: string | null;
};

const SUBSCRIPTION_COLUMNS =
  "id,user_id,menu_site_id,business_profile_id,product_key,plan_type,billing_cycle,billing_key_ref,status,amount,currency,cancel_at_period_end,current_period_start,current_period_end,next_billing_at,trial_ends_at,service_tier,scheduled_service_tier,scheduled_service_tier_at";

export type ServiceTierChangeOption = {
  tier: ServiceTier;
  monthlyPrice: number;
  kind: "current" | "upgrade" | "downgrade";
  /** 올리기라면 오늘 결제할 차액(체험 중이면 0). */
  chargeToday: number;
};

export type ServiceTierChangeDetail = {
  subscriptionId: string;
  menuSiteId: string;
  menuName: string;
  menuSlug: string | null;
  serviceLabel: string;
  currentTier: ServiceTier;
  currentMonthlyPrice: number;
  inTrial: boolean;
  periodStart: string | null;
  periodEnd: string | null;
  remainingDays: number;
  periodDays: number;
  scheduledTier: ServiceTier | null;
  scheduledAt: string | null;
  options: ServiceTierChangeOption[];
};

function isInTrial(subscription: SubscriptionRow, now: Date) {
  return Boolean(subscription.trial_ends_at && new Date(subscription.trial_ends_at).getTime() > now.getTime());
}

async function loadSubscription(admin: Admin, menuSiteId: string, userId: string) {
  const { data, error } = await admin
    .from("business_subscriptions")
    .select(SUBSCRIPTION_COLUMNS as "*")
    .eq("menu_site_id", menuSiteId)
    .eq("user_id", userId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new ServiceTierChangeError("구독 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  const subscription = data as unknown as SubscriptionRow | null;
  if (!subscription) throw new ServiceTierChangeError("이 메뉴판의 이용 중인 구독을 찾지 못했어요.", 404);
  const service = getServiceTierProductService(subscription.product_key);
  if (!service || subscription.plan_type !== "business_basic") {
    throw new ServiceTierChangeError("이용 범위는 베이직·다이닝 메뉴판에서만 바꿀 수 있어요.", 409);
  }
  if (subscription.billing_cycle !== "monthly") {
    throw new ServiceTierChangeError("연 결제 구독은 고객센터에서 바꿔 드려요.", 409);
  }
  if (subscription.cancel_at_period_end) {
    throw new ServiceTierChangeError("해지를 예약한 구독은 범위를 바꿀 수 없어요. 해지 예약을 먼저 취소해 주세요.", 409);
  }
  return { subscription, service };
}

async function loadMenuName(admin: Admin, menuSiteId: string) {
  const { data } = await admin.from("menu_sites").select("name, restaurant_name, slug").eq("id", menuSiteId).maybeSingle();
  const row = data as { name?: string | null; restaurant_name?: string | null; slug?: string | null } | null;
  return { name: row?.restaurant_name || row?.name || row?.slug || "메뉴판", slug: row?.slug ?? null };
}

function buildDetail(subscription: SubscriptionRow, service: "basic" | "dining", menu: { name: string; slug: string | null }, now: Date): ServiceTierChangeDetail {
  const currentTier = parseServiceTier(subscription.service_tier) ?? LEGACY_SERVICE_TIER;
  const offer = getServiceTierOffer(service, currentTier, subscription.amount);
  const inTrial = isInTrial(subscription, now);
  const periodStartIso = subscription.current_period_start;
  const periodEndIso = subscription.current_period_end ?? subscription.next_billing_at;
  const periodStart = periodStartIso ? new Date(periodStartIso) : null;
  const periodEnd = periodEndIso ? new Date(periodEndIso) : null;
  let remainingDays = 0;
  let periodDays = 0;
  const options = SERVICE_TIERS.map((tier) => {
    const monthlyPrice = getServiceTierMonthlyPrice(service, tier, offer);
    const kind = getServiceTierChangeKind(currentTier, tier);
    let chargeToday = 0;
    if (kind === "upgrade" && !inTrial && periodStart && periodEnd) {
      const quote = getUpgradeProratedAmount({ currentMonthlyPrice: subscription.amount, nextMonthlyPrice: monthlyPrice, periodStart, periodEnd, now });
      chargeToday = quote.amount;
      remainingDays = quote.remainingDays || remainingDays;
      periodDays = quote.periodDays || periodDays;
    }
    return { tier, monthlyPrice, kind, chargeToday };
  });
  return {
    subscriptionId: subscription.id,
    menuSiteId: subscription.menu_site_id ?? "",
    menuName: menu.name,
    menuSlug: menu.slug,
    serviceLabel: service === "dining" ? "다이닝" : "베이직",
    currentTier,
    currentMonthlyPrice: subscription.amount,
    inTrial,
    periodStart: periodStartIso,
    periodEnd: periodEndIso,
    remainingDays,
    periodDays,
    scheduledTier: parseServiceTier(subscription.scheduled_service_tier),
    scheduledAt: subscription.scheduled_service_tier_at,
    options,
  };
}

export async function getServiceTierChangeDetail(admin: Admin, menuSiteId: string, userId: string, now = new Date()) {
  const { subscription, service } = await loadSubscription(admin, menuSiteId, userId);
  return buildDetail(subscription, service, await loadMenuName(admin, menuSiteId), now);
}

/** 지금 범위·금액이 화면에서 본 그대로일 때만 바꾼다. */
async function updateSubscription(admin: Admin, subscription: SubscriptionRow, patch: Record<string, unknown>) {
  let query = admin
    .from("business_subscriptions")
    .update({ ...patch, updated_at: new Date().toISOString() } as never)
    .eq("id", subscription.id)
    .eq("status", "active")
    .eq("amount", subscription.amount);
  query = subscription.service_tier === null
    ? query.is("service_tier" as never, null)
    : query.eq("service_tier" as never, subscription.service_tier as never);
  const { data, error } = await query.select("id");
  if (error) throw new ServiceTierChangeError("범위를 저장하지 못했어요. 새로고침 후 다시 확인해 주세요.", 500);
  if (!data || data.length === 0) throw new ServiceTierChangeError("그 사이 구독이 바뀌었어요. 새로고침 후 다시 확인해 주세요.", 409);
}

function kstDateKey(now: Date) {
  return new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10).replace(/-/g, "");
}

async function recordUpgradePayment(admin: Admin, subscription: SubscriptionRow, paymentId: string, amount: number, orderName: string, targetTier: ServiceTier, rawPayment: unknown) {
  const { data: profile } = subscription.business_profile_id
    ? await admin.from("business_profiles").select("business_name, representative_name, business_registration_number").eq("id", subscription.business_profile_id).maybeSingle()
    : { data: null };
  const businessProfile = profile as { business_name?: string | null; representative_name?: string | null; business_registration_number?: string | null } | null;
  const payload = JSON.parse(JSON.stringify({
    payment_type: "subscription_tier_upgrade",
    product_key: subscription.product_key,
    plan_type: subscription.plan_type,
    subscription_id: subscription.id,
    service_tier: targetTier,
    portone_payment_id: paymentId,
    portone_payment: rawPayment ?? null,
  }));
  const { data: existingOrder } = await admin.from("orders").select("id").eq("payment_id", paymentId).maybeSingle();
  let orderId = (existingOrder as { id: string } | null)?.id ?? null;
  if (!orderId) {
    const { data: inserted, error } = await admin.from("orders").insert({
      user_id: subscription.user_id,
      menu_site_id: subscription.menu_site_id,
      product_key: subscription.product_key,
      order_name: orderName,
      payment_id: paymentId,
      raw_payload: payload,
      status: "paid",
      total_amount: amount,
      customer_name: businessProfile?.business_name ?? null,
      buyer_name: businessProfile?.representative_name ?? null,
      business_name: businessProfile?.business_name ?? null,
      business_number: businessProfile?.business_registration_number ?? null,
    } as never).select("id").single();
    if (error || !inserted) throw new Error(`TIER_UPGRADE_ORDER_INSERT_FAILED: ${error?.message ?? "no row"}`);
    orderId = (inserted as { id: string }).id;
  }
  const { data: existingPayment } = await admin.from("payments").select("id").eq("payment_id", paymentId).maybeSingle();
  if (!existingPayment) {
    const { error } = await admin.from("payments").insert({
      user_id: subscription.user_id,
      order_id: orderId,
      product_key: subscription.product_key,
      payment_id: paymentId,
      portone_payment_id: paymentId,
      status: "paid",
      amount,
      raw_payload: payload,
    } as never);
    if (error) throw new Error(`TIER_UPGRADE_PAYMENT_INSERT_FAILED: ${error.message}`);
  }
}

export async function changeServiceTier(admin: Admin, {
  menuSiteId,
  userId,
  targetTier,
  expectedCharge,
  now = new Date(),
}: {
  menuSiteId: string;
  userId: string;
  targetTier: ServiceTier;
  expectedCharge: number;
  now?: Date;
}) {
  const { subscription, service } = await loadSubscription(admin, menuSiteId, userId);
  const detail = buildDetail(subscription, service, await loadMenuName(admin, menuSiteId), now);
  const option = detail.options.find((item) => item.tier === targetTier);
  if (!option) throw new ServiceTierChangeError("이용 범위를 다시 골라 주세요.");

  // 지금 범위를 다시 고르면: 예약해 둔 내리기를 취소한다.
  if (option.kind === "current") {
    if (!detail.scheduledTier) return { result: "unchanged" as const, detail };
    await updateSubscription(admin, subscription, { scheduled_service_tier: null, scheduled_service_tier_at: null });
    return { result: "schedule_canceled" as const, detail: await getServiceTierChangeDetail(admin, menuSiteId, userId, now) };
  }

  // 체험 중이면 결제 없이 바로 바꾸고 첫 결제 금액만 달라진다.
  if (detail.inTrial) {
    await updateSubscription(admin, subscription, {
      service_tier: targetTier,
      amount: option.monthlyPrice,
      menu_plan_version: serviceTierPricebook.version,
      scheduled_service_tier: null,
      scheduled_service_tier_at: null,
    });
    return { result: "changed" as const, detail: await getServiceTierChangeDetail(admin, menuSiteId, userId, now) };
  }

  if (option.kind === "downgrade") {
    const at = subscription.next_billing_at ?? subscription.current_period_end;
    if (!at) throw new ServiceTierChangeError("다음 결제일을 확인할 수 없어요. 고객센터로 문의해 주세요.", 409);
    await updateSubscription(admin, subscription, { scheduled_service_tier: targetTier, scheduled_service_tier_at: at });
    return { result: "scheduled" as const, detail: await getServiceTierChangeDetail(admin, menuSiteId, userId, now) };
  }

  // 올리기: 화면에서 본 금액과 지금 계산한 금액이 같아야 결제한다(자정을 넘기면 달라질 수 있다).
  if (option.chargeToday !== expectedCharge) {
    throw new ServiceTierChangeError("결제할 금액이 바뀌었어요. 금액을 다시 확인해 주세요.", 409);
  }
  if (option.chargeToday > 0) {
    if (!subscription.billing_key_ref) throw new ServiceTierChangeError("등록된 결제 수단이 없어요. 결제 수단을 먼저 등록해 주세요.", 409);
    const paymentId = `tier-up-${subscription.id}-${targetTier}-${kstDateKey(now)}`;
    const orderName = `이용 범위 올리기 · ${SERVICE_TIER_LABELS[targetTier].short}`;
    const { data: alreadyPaid } = await admin.from("payments").select("id").eq("payment_id", paymentId).maybeSingle();
    let rawPayment: unknown = null;
    if (alreadyPaid) {
      rawPayment = (await getPaidBillingPayment({ paymentId, orderName, amount: option.chargeToday })).rawPayment;
    } else {
      try {
        const payment = await payWithBillingKey({
          paymentId,
          billingKey: subscription.billing_key_ref,
          orderName,
          amount: option.chargeToday,
          customer: { id: subscription.user_id },
        });
        rawPayment = payment.rawPayment;
      } catch (error) {
        // 같은 결제 번호로 이미 결제됐다면(앞선 시도에서 기록만 실패) 그 결제를 이어서 쓴다.
        const earlier = await getPaidBillingPayment({ paymentId, orderName, amount: option.chargeToday }).catch(() => null);
        if (!earlier) {
          console.error("[service-tier-change] upgrade charge failed", { subscriptionId: subscription.id, message: error instanceof Error ? error.message : "unknown" });
          throw new ServiceTierChangeError("카드 결제가 되지 않았어요. 결제 수단을 확인한 뒤 다시 시도해 주세요.", 402);
        }
        rawPayment = earlier.rawPayment;
      }
      try {
        await recordUpgradePayment(admin, subscription, paymentId, option.chargeToday, orderName, targetTier, rawPayment);
      } catch (error) {
        // 결제는 됐으니 범위는 그대로 올리고, 기록만 따로 확인한다.
        console.error("[service-tier-change] upgrade paid but record failed; requires review", { subscriptionId: subscription.id, paymentId, message: error instanceof Error ? error.message : "unknown" });
      }
    }
  }
  await updateSubscription(admin, subscription, {
    service_tier: targetTier,
    amount: option.monthlyPrice,
    menu_plan_version: serviceTierPricebook.version,
    scheduled_service_tier: null,
    scheduled_service_tier_at: null,
  });
  return { result: "changed" as const, detail: await getServiceTierChangeDetail(admin, menuSiteId, userId, now) };
}

/** 정기결제 직전에 예약된 범위를 반영한다. 반영했다면 새 월 금액을 돌려준다. */
export async function applyScheduledServiceTier(admin: Admin, subscription: {
  id: string;
  product_key: string;
  amount: number;
  service_tier?: string | null;
  scheduled_service_tier?: string | null;
  scheduled_service_tier_at?: string | null;
}, now = new Date()) {
  const scheduled = getScheduledServiceTierRenewal(subscription, now);
  if (!scheduled) return null;
  const { serviceTier: target, amount } = scheduled;
  let query = admin
    .from("business_subscriptions")
    .update({ service_tier: target, amount, menu_plan_version: serviceTierPricebook.version, scheduled_service_tier: null, scheduled_service_tier_at: null, updated_at: now.toISOString() } as never)
    .eq("id", subscription.id)
    .eq("amount", subscription.amount)
    .eq("scheduled_service_tier" as never, target as never);
  query = subscription.service_tier
    ? query.eq("service_tier" as never, subscription.service_tier as never)
    : query.is("service_tier" as never, null);
  const { data, error } = await query.select("id");
  if (error) throw new Error(`SCHEDULED_TIER_APPLY_FAILED: ${error.message}`);
  if (!data || data.length === 0) throw new Error("SCHEDULED_TIER_APPLY_CONFLICT");
  return { serviceTier: target, amount };
}
