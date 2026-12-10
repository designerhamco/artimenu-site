import { serviceTierPricebook } from "./service-tiers";

/*
 * 디스플레이 세트 할인 (2026-12-07 요금 확정, 2026-12-10 디스플레이 판매와 함께 적용).
 * 같은 계정에 이용 중인 디스플레이 구독이 있으면, 베이직·다이닝 월 구독 메뉴판 하나의
 * 정기결제에서 월 2,000원을 뺀다. 할인받는 메뉴판은 가장 먼저 시작한 것 하나.
 * 디스플레이를 해지하면(이용 중이 아니면) 다음 결제부터 원래 가격.
 */

export const DISPLAY_SET_DISCOUNT = serviceTierPricebook.displaySetDiscount;

const MENU_MONTHLY_PRODUCT_KEYS = new Set(["business_basic_single_monthly", "business_basic_multi_monthly"]);
const DISPLAY_PRODUCT_KEYS = new Set(["business_display_monthly", "business_display_yearly"]);
const LIVE_STATUSES = new Set(["active", "past_due"]);

export type SetDiscountSubscription = {
  id: string;
  product_key: string | null;
  status: string | null;
  created_at: string | null;
  current_period_end?: string | null;
  next_billing_at?: string | null;
};

function isLive(subscription: SetDiscountSubscription, now: Date) {
  if (!LIVE_STATUSES.has(subscription.status ?? "")) return false;
  const end = subscription.current_period_end ?? subscription.next_billing_at;
  return !end || new Date(end).getTime() > now.getTime() - 24 * 60 * 60 * 1000;
}

/** 이 구독의 이번 정기결제에서 뺄 세트 할인 금액(0 또는 2,000). */
export function getDisplaySetDiscount(subscriptionId: string, accountSubscriptions: readonly SetDiscountSubscription[], now = new Date()) {
  const hasDisplay = accountSubscriptions.some(item => DISPLAY_PRODUCT_KEYS.has(item.product_key ?? "") && isLive(item, now));
  if (!hasDisplay) return 0;
  const menus = accountSubscriptions
    .filter(item => MENU_MONTHLY_PRODUCT_KEYS.has(item.product_key ?? "") && LIVE_STATUSES.has(item.status ?? ""))
    .sort((a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? "") || a.id.localeCompare(b.id));
  return menus[0]?.id === subscriptionId ? DISPLAY_SET_DISCOUNT : 0;
}
