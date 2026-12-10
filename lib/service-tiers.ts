import type { MenuService } from "./menu-design-policy";

/**
 * 이용 범위(2026-12-10 확정). 베이직·다이닝 메뉴판에만 있다.
 * ① 메뉴판 → ② 메뉴판 + 호출 → ③ 매장 운영. 디스플레이는 범위가 없다.
 */
export const SERVICE_TIERS = ["menu", "call", "operations"] as const;
export type ServiceTier = (typeof SERVICE_TIERS)[number];

/** 저장된 값이 없으면(이 칸이 생기기 전 계약) ③으로 읽는다. */
export const LEGACY_SERVICE_TIER: ServiceTier = "operations";

export const SERVICE_TIER_LABELS: Record<ServiceTier, { mark: string; name: string; short: string }> = {
  menu: { mark: "①", name: "메뉴판", short: "① 메뉴판" },
  call: { mark: "②", name: "메뉴판 + 호출", short: "② 메뉴판 + 호출" },
  operations: { mark: "③", name: "매장 운영", short: "③ 매장 운영" },
};

/** 정가 / 오픈 멤버 가격(월, 부가세 포함). */
export const serviceTierPricebook = {
  version: "2026-12-10",
  currency: "KRW",
  vatIncluded: true,
  basic: {
    menu: { regular: 5900, openMember: 4900 },
    call: { regular: 9800, openMember: 7800 },
    operations: { regular: 20800, openMember: 14800 },
  },
  dining: {
    menu: { regular: 8900, openMember: 6900 },
    call: { regular: 12800, openMember: 9800 },
    operations: { regular: 23800, openMember: 16800 },
  },
  /** 디스플레이와 함께 쓰면 메뉴판 하나의 ① 기본료에서 뺀다. */
  displaySetDiscount: 2000,
  alimtalkPerMessage: 15,
} as const;

export type ServiceTierOffer = "regular" | "openMember";

export function getServiceTierMonthlyPrice(service: MenuService, tier: ServiceTier, offer: ServiceTierOffer = "openMember") {
  return serviceTierPricebook[service][tier][offer];
}

export function isServiceTier(value: unknown): value is ServiceTier {
  return typeof value === "string" && (SERVICE_TIERS as readonly string[]).includes(value);
}

export function parseServiceTier(value: unknown): ServiceTier | null {
  return isServiceTier(value) ? value : null;
}

/**
 * 새 베이직·다이닝 구매에 실린 범위. 범위를 보내지 않는 예전 화면은 ① 금액을 보냈으므로 ①로 받는다.
 * 잘못된 값은 null(거절).
 */
export function getOrderServiceTier(value: unknown): ServiceTier | null {
  if (value === undefined || value === null || value === "") return "menu";
  return parseServiceTier(value);
}

/** 이 결제 상품이 어느 메뉴판 서비스의 월 구독인지. 범위는 월 구독에만 있다. */
export function getServiceTierProductService(productKey: string | null | undefined): MenuService | null {
  if (productKey === "business_basic_single_monthly") return "basic";
  if (productKey === "business_basic_multi_monthly") return "dining";
  return null;
}

/** 지금 내는 금액이 지금 범위의 정가보다 낮으면 오픈 멤버 가격으로 가입한 구독이다. */
export function getServiceTierOffer(service: MenuService, currentTier: ServiceTier, monthlyAmount: number): ServiceTierOffer {
  return monthlyAmount >= getServiceTierMonthlyPrice(service, currentTier, "regular") ? "regular" : "openMember";
}

export function getServiceTierChangeKind(currentTier: ServiceTier, targetTier: ServiceTier): "current" | "upgrade" | "downgrade" {
  const order = compareServiceTiers(targetTier, currentTier);
  return order === 0 ? "current" : order > 0 ? "upgrade" : "downgrade";
}

/** 결제일이 된 내리기 예약이 있으면 새 범위와 금액. 없으면 null. */
export function getScheduledServiceTierRenewal(subscription: {
  product_key: string;
  amount: number | null;
  service_tier?: string | null;
  scheduled_service_tier?: string | null;
  scheduled_service_tier_at?: string | null;
}, now = new Date()) {
  const target = parseServiceTier(subscription.scheduled_service_tier);
  const service = getServiceTierProductService(subscription.product_key);
  if (!target || !service || !subscription.scheduled_service_tier_at || typeof subscription.amount !== "number") return null;
  if (new Date(subscription.scheduled_service_tier_at).getTime() > now.getTime()) return null;
  const currentTier = parseServiceTier(subscription.service_tier) ?? LEGACY_SERVICE_TIER;
  const amount = target === currentTier
    ? subscription.amount
    : getServiceTierMonthlyPrice(service, target, getServiceTierOffer(service, currentTier, subscription.amount));
  return { serviceTier: target, amount };
}

export function compareServiceTiers(a: ServiceTier, b: ServiceTier) {
  return SERVICE_TIERS.indexOf(a) - SERVICE_TIERS.indexOf(b);
}

/** 범위에 따라 열리는 매장 운영 기능. 대기번호(직접 입력)는 모든 범위에서 열린다. */
export type ServiceTierFeature =
  | "pickup_manual"
  | "tables"
  | "calls"
  | "orders"
  | "kitchen"
  | "sales"
  | "pickup_auto"
  | "alimtalk";

const FEATURE_MIN_TIER: Record<ServiceTierFeature, ServiceTier> = {
  pickup_manual: "menu",
  tables: "call",
  calls: "call",
  orders: "operations",
  kitchen: "operations",
  sales: "operations",
  pickup_auto: "operations",
  alimtalk: "operations",
};

export function getFeatureMinimumTier(feature: ServiceTierFeature): ServiceTier {
  return FEATURE_MIN_TIER[feature];
}

export function serviceTierAllows(tier: ServiceTier, feature: ServiceTierFeature) {
  return compareServiceTiers(tier, FEATURE_MIN_TIER[feature]) >= 0;
}

/**
 * 지금 실제로 열리는 범위.
 * - 30일 무료 체험 중에는 고른 범위와 상관없이 ③이 열린다.
 * - 저장된 값이 없으면 ③(기존 계약).
 */
export function resolveEffectiveServiceTier({
  serviceTier,
  trialEndsAt,
  now = new Date(),
}: {
  serviceTier: string | null | undefined;
  trialEndsAt?: string | null;
  now?: Date;
}): ServiceTier {
  if (trialEndsAt && new Date(trialEndsAt).getTime() > now.getTime()) return "operations";
  return parseServiceTier(serviceTier) ?? LEGACY_SERVICE_TIER;
}

/**
 * 올리기 차액: (새 가격 − 지금 가격) × 남은 날 ÷ 이번 결제 기간 날수, 원 단위 아래는 버린다.
 * 남은 날은 오늘을 포함해 결제 기간 끝까지(KST 날짜 기준)로 센다.
 */
export function getUpgradeProratedAmount({
  currentMonthlyPrice,
  nextMonthlyPrice,
  periodStart,
  periodEnd,
  now = new Date(),
}: {
  currentMonthlyPrice: number;
  nextMonthlyPrice: number;
  periodStart: Date;
  periodEnd: Date;
  now?: Date;
}) {
  const difference = nextMonthlyPrice - currentMonthlyPrice;
  if (difference <= 0) return { amount: 0, remainingDays: 0, periodDays: 0 };
  const periodDays = Math.max(1, kstDayDiff(periodStart, periodEnd));
  const remainingDays = Math.min(periodDays, Math.max(0, kstDayDiff(now, periodEnd)));
  return { amount: Math.floor((difference * remainingDays) / periodDays), remainingDays, periodDays };
}

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function kstDayIndex(date: Date) {
  return Math.floor((date.getTime() + KST_OFFSET_MS) / DAY_MS);
}

/** periodEnd는 다음 결제 시각(배타)이라 그 날은 세지 않는다. */
function kstDayDiff(from: Date, toExclusive: Date) {
  return kstDayIndex(toExclusive) - kstDayIndex(from);
}

/**
 * 베이직·다이닝 사업자 메뉴판이 이 기능을 쓸 수 있는 범위인지.
 * serviceTier가 없으면(옛 접근 상태) ③으로 본다.
 */
export function accessAllowsTierFeature(
  access: { planType: string | null; serviceTier?: ServiceTier | null } | null | undefined,
  feature: ServiceTierFeature,
) {
  if (!access || access.planType !== "business_basic") return false;
  return serviceTierAllows(access.serviceTier ?? LEGACY_SERVICE_TIER, feature);
}

/** 매장 운영 메뉴 키 → 범위 기능. 대기번호·QR·대시보드는 범위로 잠그지 않는다. */
const OPERATION_TIER_FEATURES: Record<string, ServiceTierFeature> = {
  orders: "orders",
  kitchen: "kitchen",
  sales: "sales",
  calls: "calls",
  tables: "tables",
  kiosks: "tables",
};

export type ServiceTierLock = {
  feature: ServiceTierFeature;
  /** 이 기능이 처음 열리는 범위. */
  required: ServiceTier;
  /** 지금 범위보다 높고 이 기능이 열리는 범위들(낮은 것부터). */
  options: ServiceTier[];
};

/** 이용 범위 때문에 잠긴 매장 운영 기능이면 그 내용을, 아니면 null. */
export function getServiceTierLock(serviceTier: ServiceTier | null | undefined, operationKey: string): ServiceTierLock | null {
  if (!serviceTier) return null;
  const feature = OPERATION_TIER_FEATURES[operationKey];
  if (!feature || serviceTierAllows(serviceTier, feature)) return null;
  return {
    feature,
    required: FEATURE_MIN_TIER[feature],
    options: SERVICE_TIERS.filter((tier) => compareServiceTiers(tier, serviceTier) > 0 && serviceTierAllows(tier, feature)),
  };
}

/** 범위에 담긴 기능을 한 줄씩(잠금 화면·고르기 카드용). */
export const SERVICE_TIER_HIGHLIGHTS: Record<ServiceTier, readonly string[]> = {
  menu: ["메뉴판 · QR", "대기번호 (직접 입력)"],
  call: ["손님이 테이블에서 직원 호출", "테이블 · 키오스크 · 테이블 QR"],
  operations: ["②의 모든 기능", "테이블 주문 · 주방 화면 · 매출", "대기번호 자동 · 조리 완료 알림톡"],
};

/** 구매 화면의 범위 카드 문구 (PlanApply 시안). */
export const SERVICE_TIER_PLAN_COPY: Record<ServiceTier, { description: string; items: readonly { text: string; kind: "yes" | "plus" | "no" }[] }> = {
  menu: {
    description: "메뉴판과 QR만 써요",
    items: [
      { text: "메뉴판 · 대표 QR", kind: "yes" },
      { text: "대기번호 (직접 입력)", kind: "yes" },
      { text: "직원 호출", kind: "no" },
      { text: "주문 · 주방 · 매출", kind: "no" },
    ],
  },
  call: {
    description: "손님이 테이블에서 직원을 불러요",
    items: [
      { text: "①의 모든 기능", kind: "yes" },
      { text: "직원 호출 · 테이블 QR", kind: "plus" },
      { text: "주문 · 주방 · 매출", kind: "no" },
    ],
  },
  operations: {
    description: "손님 주문부터 주방 · 매출까지",
    items: [
      { text: "②의 모든 기능", kind: "yes" },
      { text: "테이블 주문 · 주방 화면", kind: "plus" },
      { text: "매출 · 조리 완료 알림톡", kind: "plus" },
      { text: "대기번호 주문 자동 연동", kind: "plus" },
    ],
  },
};

/** 이용 범위 바꾸기 창을 여는 주소(마이페이지 구독/결제 내역). */
export function getTierChangeHref(menuSiteId: string, tier?: ServiceTier) {
  const params = new URLSearchParams({ tab: "payments", changeTier: menuSiteId });
  if (tier) params.set("tier", tier);
  return `/mypage?${params.toString()}`;
}
