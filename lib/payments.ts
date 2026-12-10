import { displayPricing } from "@/lib/display-pricing";
import { getTenPercentDiscountedAnnualPrice } from "@/lib/annual-pricing";
import { isValidTemplateKey, type TemplateCategoryKey, type TemplateKey } from "@/lib/templates";
import type { AppliedPromotionSnapshot } from "@/lib/promotions";
import type { SocialLinkInput } from "@/lib/social-links";
import type { ServiceTier } from "@/lib/service-tiers";

export type PlanKey = "basic" | "pro" | "large_screen" | "qr_order" | "premium_dining_tablet";
export type BuyerType = "individual" | "business";
export type PlanType = "personal_trial" | "business_basic" | "business_display";
export type PaymentType = "one_time" | "subscription";
export type BillingCycle = "trial_1_month" | "monthly" | "yearly";
export type BasicProductKey =
  | "personal_trial_basic_1month"
  | "business_basic_single_monthly"
  | "business_basic_single_yearly"
  | "business_basic_multi_monthly"
  | "business_basic_multi_yearly";
export type LegacyBasicProductKey = "business_basic_monthly" | "business_basic_yearly";
export type PaymentProductKey = BasicProductKey | LegacyBasicProductKey | "business_display_monthly" | "business_display_yearly";
export type OrderSetupPayload = {
  tableCount?: string | null;
  posUsage?: string | null;
  paymentPreference?: string | null;
  kitchenDashboard?: string | null;
  callFeature?: string | null;
  launchTimeline?: string | null;
  additionalRequests?: string | null;
};

export type ScreenSetupPayload = {
  purpose?: string | null;
  templateCategory?: string | null;
};

export const personalTrialBasicProduct = {
  key: "personal_trial_basic_1month",
  product_key: "personal_trial_basic_1month",
  name: "아티메뉴 다이닝 개인 1개월 체험",
  label: "아티메뉴 다이닝 개인 1개월 체험",
  description: "사업자 인증 없이 아티메뉴 다이닝 템플릿 메뉴판을 1개월 동안 체험합니다.",
  plan_type: "personal_trial",
  payment_type: "one_time",
  billing_cycle: "trial_1_month",
  regular_amount: 13200,
  amount: 6600,
  discount_rate: 50,
  duration_months: 1,
  currency: "KRW",
  template_service: "basic",
  template_tier: "single",
  requires_business_verification: false,
  is_subscription: false,
} as const;

export const businessBasicMonthlyProduct = {
  key: "business_basic_single_monthly",
  product_key: "business_basic_single_monthly",
  name: "아티메뉴 베이직 월 구독",
  label: "베이직",
  description: "베이직 메뉴판 1개를 월 자동결제로 이용하며 모든 베이직 템플릿이 포함됩니다.",
  plan_type: "business_basic",
  payment_type: "subscription",
  billing_cycle: "monthly",
  regular_amount: 5900,
  amount: 5900,
  discount_rate: 0,
  duration_months: null,
  currency: "KRW",
  template_service: "basic",
  template_tier: "single",
  requires_business_verification: true,
  is_subscription: true,
} as const;

export const businessBasicYearlyProduct = {
  key: "business_basic_single_yearly",
  product_key: "business_basic_single_yearly",
  name: "아티메뉴 베이직 연결제",
  label: "베이직 연결제",
  description: "사업자 인증 후 베이직 메뉴판을 연 자동결제로 이용합니다.",
  plan_type: "business_basic",
  payment_type: "subscription",
  billing_cycle: "yearly",
  regular_amount: 106800,
  amount: getTenPercentDiscountedAnnualPrice(5900),
  discount_rate: 40,
  duration_months: null,
  currency: "KRW",
  template_service: "basic",
  template_tier: "single",
  requires_business_verification: true,
  is_subscription: true,
} as const;

export const businessBasicMultiMonthlyProduct = {
  key: "business_basic_multi_monthly",
  product_key: "business_basic_multi_monthly",
  name: "아티메뉴 다이닝 월 구독",
  label: "다이닝",
  description: "다이닝 메뉴판 1개를 월 자동결제로 이용하며 모든 다이닝 템플릿이 포함됩니다.",
  plan_type: "business_basic",
  payment_type: "subscription",
  billing_cycle: "monthly",
  regular_amount: 8900,
  amount: 8900,
  discount_rate: 0,
  duration_months: null,
  currency: "KRW",
  template_service: "basic",
  template_tier: "multi",
  requires_business_verification: true,
  is_subscription: true,
} as const;

export const businessBasicMultiYearlyProduct = {
  key: "business_basic_multi_yearly",
  product_key: "business_basic_multi_yearly",
  name: "아티메뉴 다이닝 연결제",
  label: "다이닝 연결제",
  description: "사업자 인증 후 다이닝 메뉴판을 연 자동결제로 이용합니다.",
  plan_type: "business_basic",
  payment_type: "subscription",
  billing_cycle: "yearly",
  regular_amount: 154800,
  amount: getTenPercentDiscountedAnnualPrice(9900),
  discount_rate: 31,
  duration_months: null,
  currency: "KRW",
  template_service: "basic",
  template_tier: "multi",
  requires_business_verification: true,
  is_subscription: true,
} as const;

export const legacyBusinessBasicMonthlyProduct = {
  ...businessBasicMonthlyProduct,
  key: "business_basic_monthly",
  product_key: "business_basic_monthly",
  name: "아티메뉴 다이닝 월결제 (기존 상품)",
  label: "아티메뉴 다이닝 월결제 (기존 상품)",
  regular_amount: 13200,
  amount: 9900,
  discount_rate: 25,
  template_tier: "legacy",
} as const;

export const legacyBusinessBasicYearlyProduct = {
  ...businessBasicYearlyProduct,
  key: "business_basic_yearly",
  product_key: "business_basic_yearly",
  name: "아티메뉴 다이닝 연결제 (기존 상품)",
  label: "아티메뉴 다이닝 연결제 (기존 상품)",
  regular_amount: 158400,
  amount: 95000,
  discount_rate: 40,
  template_tier: "legacy",
} as const;

export const basicPaymentProducts = [
  businessBasicMonthlyProduct,
  businessBasicYearlyProduct,
  businessBasicMultiMonthlyProduct,
  businessBasicMultiYearlyProduct,
] as const;

export type BasicPaymentProduct = (typeof basicPaymentProducts)[number];

export const businessDisplayMonthlyProduct = {
  key: "business_display_monthly",
  product_key: "business_display_monthly",
  name: "아티메뉴 디스플레이 템플릿 월 구독",
  label: "디스플레이 템플릿",
  description: "디스플레이 메뉴판 1개를 월 자동결제로 이용하며 모든 지원 디스플레이 템플릿이 포함됩니다.",
  plan_type: "business_display",
  payment_type: "subscription",
  billing_cycle: "monthly",
  regular_amount: displayPricing.regularMonthly,
  amount: displayPricing.monthly,
  discount_rate: 0,
  duration_months: null,
  currency: "KRW",
  template_service: "display",
  requires_business_verification: true,
  is_subscription: true,
} as const;

export const businessDisplayYearlyProduct = {
  key: "business_display_yearly",
  product_key: "business_display_yearly",
  name: "아티메뉴 디스플레이 연결제",
  label: "아티메뉴 디스플레이 연결제",
  description: "사업자 인증 후 아티메뉴 디스플레이 메뉴보드를 연 자동결제로 이용합니다.",
  plan_type: "business_display",
  payment_type: "subscription",
  billing_cycle: "yearly",
  regular_amount: displayPricing.regularYearly,
  amount: displayPricing.yearly,
  discount_rate: 33,
  duration_months: null,
  currency: "KRW",
  template_service: "display",
  requires_business_verification: true,
  is_subscription: true,
} as const;

export const displayPaymentProducts = [
  businessDisplayMonthlyProduct,
  businessDisplayYearlyProduct,
] as const;

export type DisplayPaymentProduct = (typeof displayPaymentProducts)[number];

export const paidApplyPaymentProducts = [
  personalTrialBasicProduct,
  ...basicPaymentProducts,
  legacyBusinessBasicMonthlyProduct,
  legacyBusinessBasicYearlyProduct,
  ...displayPaymentProducts,
] as const;

export type PaidApplyPaymentProduct = (typeof paidApplyPaymentProducts)[number];

export const menuCreationProduct = personalTrialBasicProduct;
export type MenuCreationProduct = typeof menuCreationProduct;

export type MenuOrderPayload = {
  menuDesignId?: string;
  /** 베이직·다이닝 이용 범위 ①②③ (2026-12-10). */
  serviceTier?: ServiceTier;
  product_key?: PaymentProductKey;
  plan_type?: PlanType;
  payment_type?: PaymentType;
  billing_cycle?: BillingCycle;
  plan_key?: PlanKey;
  template_category: TemplateCategoryKey;
  template_key: TemplateKey;
  menuName: string;
  desiredSlug: string;
  restaurantName: string;
  restaurantCategory: string;
  restaurantType?: string | null;
  restaurantAddress: string;
  restaurantPhone: string;
  openingHours?: string | null;
  mapUrl?: string | null;
  introTitle?: string | null;
  introDescription?: string | null;
  brandDescription?: string | null;
  menuCoverTitle?: string | null;
  menuCoverDescription?: string | null;
  menuCoverLabel?: string | null;
  aboutDescription?: string | null;
  instagramUrl?: string | null;
  socialLinks?: SocialLinkInput[];
  orderSetup?: OrderSetupPayload | null;
  screenSetup?: ScreenSetupPayload | null;
  notes: string | null;
  buyerType?: BuyerType;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  businessName: string | null;
  businessProfileId?: string | null;
  representativeName?: string | null;
  businessNumber: string | null;
  businessOpeningDate?: string | null;
  businessPhone?: string | null;
  termsAccepted?: boolean;
  privacyAccepted?: boolean;
  contentPolicyAccepted?: boolean;
  marketingAccepted?: boolean;
  consentAgreedAt?: string | null;
  consentContext?: string | null;
  promotionCode?: string | null;
  promotion?: AppliedPromotionSnapshot | null;
  amount: number;
};

export function getBasicPaymentProduct(productKey: string | null | undefined) {
  if (productKey === legacyBusinessBasicMonthlyProduct.product_key) return businessBasicMonthlyProduct;
  if (productKey === legacyBusinessBasicYearlyProduct.product_key) return businessBasicYearlyProduct;
  return basicPaymentProducts.find((product) => product.product_key === productKey) ?? null;
}

export function getPaymentProductDefinition(productKey: string | null | undefined) {
  return paidApplyPaymentProducts.find((product) => product.product_key === productKey) ?? null;
}

export function isTemplateKey(value: string): value is TemplateKey {
  return isValidTemplateKey(value);
}

export function normalizeMenuSlug(slug: string) {
  return slug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .slice(0, 40);
}

export function isValidMenuSlug(slug: string) {
  return /^[a-z0-9-]+$/.test(slug) && slug.length >= 3 && slug.length <= 40 && !slug.startsWith("-") && !slug.endsWith("-");
}

export function canIndividualPurchasePlan(planKey: PlanKey) {
  return planKey === "basic" || planKey === "qr_order";
}

export function requiresBusinessInfo(planKey: PlanKey) {
  if (planKey === "basic") return false;
  if (planKey === "large_screen") return false;
  if (planKey === "qr_order") return false;
  return true;
}

export function formatKrw(amount: number) {
  return new Intl.NumberFormat("ko-KR", {
    style: "currency",
    currency: "KRW",
    maximumFractionDigits: 0,
  }).format(amount);
}
