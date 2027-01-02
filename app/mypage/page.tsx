import { isActiveBusinessFreeTrial } from "@/lib/business-free-trial";
import AvatarStack from "@/components/account/AvatarStack";
import { loadMenuSiteStaff, type MenuSiteStaffPerson } from "@/lib/server/menu-site-people";
import { getMenuPlanRenewalAmount } from "@/lib/menu-plan-pricing";
import { AmButton, amButtonClass } from "@/components/renewal/button";
import { ContentPanel } from "@/app/components/ui/content-panel";
import MenuCardList from "@/components/mypage/MenuCardList";
import MenuSummaryCard from "@/components/mypage/MenuSummaryCard";
import MenuConnectionDialog, { type MenuConnection } from "@/components/mypage/MenuConnectionDialog";
import { formatMenuLinkDate, getMenuImportMeta } from "@/lib/server/menu-import-dialog";
import MenuRecoveryGuide from "@/components/mypage/MenuRecoveryGuide";
import type { CSSProperties } from "react";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { EditIcon } from "@/app/components/ui/edit-icon";
import { Eye, Globe } from "@/app/components/ui/site-icon";
import AccountPageContent from "@/components/mypage/AccountPageContent";
import AccountAlimtalkSection from "@/components/mypage/AccountAlimtalkSection";
import { getTemplateByKey } from "@/lib/templates";
import Link from "next/link";
import { findPendingStaffInvitation } from "@/lib/server/staff-invitation-inbox";
import FavoriteTemplates from "@/components/mypage/FavoriteTemplates";
import { readTemplateFavorites } from "@/lib/template-favorites";
import { redirect } from "next/navigation";
import { pickEntitlementBySite, resolveMenuCardSection } from "@/lib/menu-card-section";

import Footer from "@/app/components/layout/Footer";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import AiCreditRechargePanel from "@/components/mypage/AiCreditRechargePanel";
import AccountInfoSection from "@/components/mypage/AccountInfoSection";
import ApplicationCard from "@/components/purchase-application/ApplicationCard";
import { formatBusinessFreeTrialFirstBillingDate, getBusinessFreeTrialPeriod } from "@/lib/business-free-trial";
import { getCatalogDesign } from "@/lib/catalog-designs";
import { toPurchaseApplicationView } from "@/lib/purchase-application-view";
import { getBusinessFreeTrialEligibility } from "@/lib/server/business-free-trial-eligibility";
import { getOpenPurchaseApplication, isRepresentativeCheckEnabled } from "@/lib/server/purchase-application-service";
import { getAccountAvatarUrl } from "@/lib/account-profile";
import BillingHistoryPanel, { type BillingHistoryEntry, type UnpaidSubscriptionEntry } from "@/components/mypage/BillingHistoryPanel";
import { AmNotice } from "@/components/renewal";
import { AmBalance, AmPill, AmScope, AmSectionTitle, AmSegTabs } from "@/components/renewal/account";
import NotificationHistorySection, { type MypageNotificationEvent } from "@/components/mypage/NotificationHistorySection";
import PaymentDetailModal from "@/components/mypage/PaymentDetailModal";
import MenuQrDownloadModal from "@/components/mypage/MenuQrDownloadModal";
import { MypageAccountCard, MypageNavigation, MypageSignOut, type MypageNavigationKey } from "@/components/mypage/MypageSidebar";
import { isStaffManagementAvailable } from "@/lib/product-focus-policy";
import SubscriptionManagementModal from "@/components/mypage/SubscriptionManagementModal";
import { LEGACY_SERVICE_TIER, SERVICE_TIER_LABELS, getServiceTierProductService, parseServiceTier } from "@/lib/service-tiers";
import { TemplateThumbnail } from "@/components/templates/TemplateCard";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import {
  getInquiryErrorMessage,
  getInquiryNoticeMessage,
  InquirySection,
  inquiryPageSize,
  normalizeInquiryPage,
  normalizeInquiryQuery,
  normalizeInquiryStatus,
  type InquirySectionInquiry,
} from "@/components/mypage/InquirySection";
import { InquiryCreateDialog } from "@/components/mypage/InquiryDialogs";
import { resolveAccountName } from "@/lib/account-name";
import { isDeletedAccountStatus } from "@/lib/account-status";
import { maskBusinessRegistrationNumber } from "@/lib/business-verification";
import { getPublicMenuPath } from "@/lib/menu-url";
import { getPublicPortOneConfig } from "@/lib/portone";
import { getMenuPlanChangeDetail, menuPlanChangeLedgerReady } from "@/lib/server/menu-plan-change-service";
import { getAiCreditBalanceForUser } from "@/lib/server/ai-credits-service";
import {
  getAccessibleStaffMenuSiteListForAuthenticatedActor,
  type AccessibleMenuSiteListItem,
} from "@/lib/server/menu-site-access-service";
import { createAdminClient } from "@/lib/supabase/admin";
import { supabaseUrl } from "@/lib/supabase/env";
import { getMenuThumbnailTone } from "@/lib/menu-thumbnail-tone";
import { isMenuThumbnailStale, readMenuThumbnail, type MenuThumbnail } from "@/lib/menu-thumbnail";
import AmMenuThumbnail from "@/components/renewal/AmMenuThumbnail";
import MenuThumbnailRefresher from "@/components/mypage/MenuThumbnailRefresher";
import { createClient } from "@/lib/supabase/server";
import { getAiCreditPack, type AiCreditBalance } from "@/lib/ai-credits";
import { getSubscriptionProduct } from "@/lib/billing-products";
import { getDiningTemplateTier } from "@/lib/dining-product-tiers";
import { getServiceCategory, getServiceCategoryLabel } from "@/lib/service-categories";
import { getMenuCardVisibility, MENU_CARD_VISIBILITY_LABELS } from "@/lib/menu-card-visibility";
import { getNotificationDisplaySince, NOTIFICATION_VISIBLE_CHANNELS } from "@/lib/notification-display-policy";
import { formatKrw, getBasicPaymentProduct, personalTrialBasicProduct } from "@/lib/payments";
import { getPaymentIssueDataRetentionUntil, RETENTION_DDAY_DISPLAY_THRESHOLD_DAYS } from "@/lib/service-retention-policy";
import { getRemainingDaysUntilKst, getServiceLifecycleBucket, resolveServiceLifecycle } from "@/lib/mypage-service-lifecycle";
import { getSavedMenuDesign } from "@/lib/menu-design-identity";
import { isTemplateSupportedForService } from "@/lib/template-types";
import { isTableManagementRuntimeEnabledForSite } from "@/lib/table-management-runtime";
import { isOrderDashboardRuntimeEnabledForSite } from "@/lib/order-dashboard-runtime";
import { isCallRuntimeEnabledForSite } from "@/lib/call-runtime";
import type { Json } from "@/lib/supabase/types";
import { describeMenuSiteStaffPermissionChanges, hasMenuSitePermission, type MenuSiteMemberRole } from "@/lib/menu-site-permissions";
import { isYearlyRefundConfirmQaEnabled } from "@/lib/yearly-refund-confirm-qa";
import { isRestoreSubscriptionQaEnabled } from "@/lib/restore-subscription-qa";
import { NavigationTabs } from "@/app/components/ui/navigation-tabs";
import { EmptyState } from "@/app/components/ui/empty-state";
import { PanelsTopLeft } from "@/app/components/ui/site-icon";
import { Badge } from "@/app/components/ui/badge";
import { parseInquiryAttachments } from "@/lib/inquiry-attachments";
import { signInquiryAttachmentGroups } from "@/lib/server/inquiry-attachment-service";

type SearchParams = Promise<{
  tab?: string | string[];
  menuTab?: string | string[];
  billingTab?: string | string[];
  billingQuery?: string | string[];
  error?: string | string[];
  message?: string | string[];
  inquiryPage?: string | string[];
  inquiryQuery?: string | string[];
  inquiryStatus?: string | string[];
  subscriptionId?: string | string[];
  modal?: string | string[];
  changeTier?: string | string[];
  tier?: string | string[];
  compose?: string | string[];
}>;

export const dynamic = "force-dynamic";
export const revalidate = 0;

const MYPAGE_QUERY_TIMEOUT_MS = 5000;
const MYPAGE_SLOW_QUERY_LOG_MS = 750;

type MyPageTab = "menus" | "payments" | "inquiries" | "notifications" | "account" | "favorites";
type MenuTab = "active" | "holding";
type BillingTab = "history" | "active" | "holding" | "deleted" | "ai-credits" | "alimtalk";

const MENU_SITE_MEMBER_ROLE_LABELS: Record<MenuSiteMemberRole, string> = {
  manager: "매니저",
  editor: "메뉴 편집자",
  order_staff: "홀 직원",
  kitchen_staff: "주방 직원",
  viewer: "조회 전용",
};

type MenuSite = {
  id: string | null;
  name: string | null;
  slug: string | null;
  template_key: string | null;
  status: string | null;
  published_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  settings: Json | null;
};

type ServiceEntitlement = {
  id: string | null;
  menu_site_id: string | null;
  subscription_id?: string | null;
  product_key?: string | null;
  plan_key?: string | null;
  plan_type: string | null;
  billing_type: string | null;
  billing_cycle?: string | null;
  status: string | null;
  access_starts_at?: string | null;
  access_expires_at: string | null;
  expired_at: string | null;
  data_retention_until: string | null;
  deleted_scheduled_at: string | null;
  created_at?: string | null;
};

type BusinessSubscription = {
  id: string | null;
  menu_site_id: string | null;
  business_profile_id: string | null;
  product_key: string | null;
  plan_type: string | null;
  billing_cycle: string | null;
  status: string | null;
  amount: number | null;
  menu_design_access?: string | null;
  menu_plan_version?: string | null;
  currency: string | null;
  portone_payment_id: string | null;
  next_billing_at: string | null;
  last_paid_at: string | null;
  cancel_at_period_end?: boolean | null;
  cancel_requested_at?: string | null;
  canceled_at?: string | null;
  cancellation_reason?: string | null;
  current_period_start?: string | null;
  current_period_end?: string | null;
  renewal_failure_started_at?: string | null;
  renewal_grace_ends_at?: string | null;
  renewal_next_retry_at?: string | null;
  renewal_last_attempt_at?: string | null;
  renewal_attempt_count?: number | null;
  renewal_failure_kind?: string | null;
  renewal_last_error_code?: string | null;
  service_tier?: string | null;
  scheduled_service_tier?: string | null;
  scheduled_service_tier_at?: string | null;
  created_at: string | null;
};

type ServiceItem = {
  key: string;
  entitlement: ServiceEntitlement | null;
  menuSite: MenuSite | undefined;
  subscription: BusinessSubscription | null | undefined;
};

type PaymentRecord = {
  id: string | null;
  order_id: string | null;
  product_key: string | null;
  payment_id: string | null;
  portone_payment_id: string | null;
  status: string | null;
  amount: number | null;
  raw_payload: Json | null;
  created_at: string | null;
};

type OrderRecord = {
  id: string | null;
  menu_site_id: string | null;
  product_key: string | null;
  order_name: string | null;
  payment_id: string | null;
  status: string | null;
  total_amount: number | null;
  raw_payload: Json | null;
  created_at: string | null;
};

type AiCreditTransaction = {
  id: string | null;
  menu_site_id: string | null;
  product_key: string | null;
  payment_id: string | null;
  transaction_type: string | null;
  credit_source: string | null;
  feature_key: string | null;
  credit_amount: number | null;
  balance_after: number | null;
  created_at: string | null;
};

type RefundRequestRecord = {
  id: string | null;
  business_subscription_id: string | null;
  menu_site_id: string | null;
  payment_id: string | null;
  portone_payment_id: string | null;
  status: string | null;
  estimated_refund_amount: number | null;
  final_refund_amount: number | null;
  monthly_basis_used_amount?: number | null;
  metadata?: Record<string, unknown> | null;
  processed_at: string | null;
  failure_reason: string | null;
  created_at: string | null;
};

type BusinessProfile = {
  id: string | null;
  business_registration_number: string | null;
  business_name: string | null;
  representative_name: string | null;
  business_status: string | null;
  tax_type: string | null;
  verification_status: string | null;
  verified_at: string | null;
  last_verified_at: string | null;
  representative_check_method?: string | null;
  representative_checked_at?: string | null;
};

type UserContactProfile = {
  user_id: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  notification_email: string | null;
  updated_at: string | null;
};

type QueryErrorLike = {
  code?: string;
  message?: string;
};

type SupabaseContactProfileReader = {
  from(table: "user_contact_profiles"): {
    select(columns: string): {
      eq(column: "user_id", value: string): {
        maybeSingle(): Promise<{ data: UserContactProfile | null; error: QueryErrorLike | null }>;
      };
    };
  };
};

function isMissingRelationError(error: QueryErrorLike | null | undefined, relationName: string) {
  return error?.code === "42P01" || Boolean(error?.message?.includes(relationName));
}

function isMissingOptionalMypageRelation(error: QueryErrorLike | null | undefined) {
  return Boolean(
    error
      && (
        error.code === "42P01"
        || error.code === "42703"
        || error.message?.includes("service_entitlements")
        || error.message?.includes("business_subscriptions")
        || error.message?.includes("ai_account_credit_balances")
        || error.message?.includes("ai_credit_transactions")
        || error.message?.includes("inquiries")
        || error.message?.includes("user_contact_profiles")
        || error.message?.includes("notification_events")
      )
  );
}

function withTimeout<T>(promise: PromiseLike<T>, timeoutMs: number, label: string): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms`)), timeoutMs);
  });

  return Promise.race([Promise.resolve(promise), timeout]).finally(() => {
    if (timeoutId) clearTimeout(timeoutId);
  });
}

async function runMypageQuery<T>(label: string, promise: PromiseLike<T>) {
  const startedAt = Date.now();
  try {
    return await withTimeout(promise, MYPAGE_QUERY_TIMEOUT_MS, label);
  } catch (error) {
    console.error("[mypage] query failed or timed out", {
      label,
      message: error instanceof Error ? error.message : "unknown",
    });
    return null;
  } finally {
    const durationMs = Date.now() - startedAt;
    if (durationMs >= MYPAGE_SLOW_QUERY_LOG_MS) {
      console.info("[mypage] slow query", { label, durationMs });
    }
  }
}

type TrialDisplayInfo = {
  source: "service_entitlements" | "settings";
  planType: string;
  billingType: string;
  billingCycle: string;
  status: string;
  accessExpiresAt: string;
  expiredAt: string;
  dataRetentionUntil: string;
  deletedScheduledAt: string;
};

function getStatusLabel(status: MenuSite["status"]) {
  const labels: Record<string, string> = {
    draft: "작성중",
    published: "공개중",
    private: "비공개",
    unpublished: "비공개",
    archived: "보관 중",
    expired: "만료됨",
  };

  return status ? labels[status] ?? status : "상태 미확인";
}

/** "2026.12.31", the one date form of 마이페이지. */
function formatDate(date: string | null) {
  if (!date) {
    return "-";
  }

  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(date)).replace(/\.\s*/g, ".").replace(/\.$/, "");
}

function formatMonthDay(date: string) {
  const parts = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "2-digit", day: "2-digit" }).formatToParts(new Date(date));
  const month = parts.find(part => part.type === "month")?.value ?? "";
  const day = parts.find(part => part.type === "day")?.value ?? "";
  return `${month}.${day}`;
}

function formatDateTime(date: string | null) {
  if (!date) {
    return "-";
  }

  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

function getSafeString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function getSearchParamString(value: string | string[] | undefined) {
  return getSafeString(Array.isArray(value) ? value[0] : value);
}

function getRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function getMetadataString(metadata: unknown, keys: string[]) {
  const record = getRecord(metadata);

  for (const key of keys) {
    const value = record[key];

    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return "";
}

function getProviderLabel(provider: string | null | undefined) {
  const normalizedProvider = getSafeString(provider).toLowerCase();
  const labels: Record<string, string> = {
    email: "이메일",
    kakao: "카카오",
    google: "구글",
  };

  return normalizedProvider ? labels[normalizedProvider] ?? normalizedProvider : "확인 필요";
}

function getActiveTab(value: string | string[] | undefined): MyPageTab {
  const tab = Array.isArray(value) ? value[0] : value;

  if (tab === "payments" || tab === "inquiries" || tab === "notifications" || tab === "account" || tab === "favorites") {
    return tab;
  }

  return "menus";
}

function getMenuTab(value: string | string[] | undefined): MenuTab {
  const tab = Array.isArray(value) ? value[0] : value;

  if (tab === "holding" || tab === "archived" || tab === "deleted") {
    return "holding";
  }

  return "active";
}

function getBillingTab(value: string | string[] | undefined): BillingTab {
  const tab = Array.isArray(value) ? value[0] : value;

  if (tab === "ai-credits" || tab === "alimtalk") {
    return tab;
  }

  return "history";
}

function getPrimaryProvider(appMetadata: unknown, identityProviders: string[]) {
  const metadata = getRecord(appMetadata);
  const provider = typeof metadata.provider === "string" ? metadata.provider : "";

  if (provider) {
    return provider;
  }

  return identityProviders[0] ?? "email";
}

function getIdentityProviders(identities: Array<{ provider?: string | null }> | null | undefined) {
  const providers = (identities ?? [])
    .map((identity) => getSafeString(identity.provider))
    .filter(Boolean);

  return Array.from(new Set(providers));
}

function getMenuSiteSettings(settings: Json | null | undefined) {
  return getRecord(settings);
}

function getSettingsString(settings: Record<string, unknown>, key: string) {
  const value = settings[key];
  return typeof value === "string" ? value : "";
}

function getEntitlementString(entitlement: ServiceEntitlement | undefined, key: keyof ServiceEntitlement) {
  const value = entitlement?.[key];
  return typeof value === "string" ? value : "";
}

function getProductLabel(productKey: string | null | undefined) {
  const key = getSafeString(productKey);
  const aiCreditPack = getAiCreditPack(key);

  if (aiCreditPack) return `${aiCreditPack.name} 충전`;

  const subscriptionProduct = getSubscriptionProduct(key);

  if (subscriptionProduct) return subscriptionProduct.name;

  const basicProduct = getBasicPaymentProduct(key);

  if (basicProduct) return basicProduct.name;

  if (key === personalTrialBasicProduct.product_key) return "아티메뉴 다이닝 개인 1개월 체험";

  return key || "상품명 확인 필요";
}

function getAiCreditFeatureLabel(featureKey: string | null | undefined) {
  if (featureKey === "description_write") return "AI 메뉴 설명 작성";
  if (featureKey === "partial_translation") return "AI 부분 번역";
  if (featureKey === "menu_cleanup") return "AI 메뉴 정리";
  if (featureKey === "full_translation") return "AI 전체 번역";
  return "AI 기능 사용";
}

function getAiCreditTransactionLabel(transaction: AiCreditTransaction) {
  if (transaction.transaction_type === "purchase") return getProductLabel(transaction.product_key);
  if (transaction.transaction_type === "usage") return getAiCreditFeatureLabel(transaction.feature_key);
  if (transaction.transaction_type === "grant") return "AI 웰컴 크레딧 지급";
  if (transaction.transaction_type === "included_grant") return "AI 웰컴 크레딧 지급";
  if (transaction.transaction_type === "expiration") return "AI 크레딧 사용 기간 만료";
  if (transaction.transaction_type === "refund") return "AI 크레딧 환불 반영";
  if (transaction.transaction_type === "adjustment") return "AI 크레딧 조정";
  return "AI 크레딧 변경";
}

function getServiceName(
  planType: string | null | undefined,
  billingCycle: string | null | undefined,
  productKey?: string | null,
  templateKey?: string | null,
) {
  const category = getServiceCategory({ productKey, planType, templateKey });
  const label = category ? getServiceCategoryLabel(category) : "메뉴판";
  if (planType === "personal_trial" || planType === "personal_trial_basic_1month") return `아티메뉴 ${label} 개인 체험`;
  if (category || planType === "business_basic") return `아티메뉴 ${label} ${billingCycle === "yearly" ? "연결제" : "월결제"}`;
  return "아티메뉴 이용권";
}

function getMenuService(input: {
  productKey?: string | null;
  planType?: string | null;
  templateKey?: string | null;
}) {
  const category = getServiceCategory(input);
  return { category, label: category ? getServiceCategoryLabel(category) : "서비스 확인 필요" };
}

type RecoveryCta = {
  label: string;
  href: string;
};

type RetentionDdayInfo = {
  days: number;
  label: string;
  message: string;
};

type ArchivedDisplayState = {
  key: string;
  label: string;
  message: string;
  cta: RecoveryCta | null;
  ddayInfo: RetentionDdayInfo | null;
};

function getBillingCycleLabel(billingCycle: string | null | undefined) {
  if (billingCycle === "trial_1_month") return "1개월 체험";
  if (billingCycle === "monthly") return "월결제";
  if (billingCycle === "yearly") return "연결제";
  return "결제 주기 확인 필요";
}

function getEntitlementStatusLabel(status: string | null | undefined) {
  const labels: Record<string, string> = {
    active: "이용 중",
    expired: "만료됨",
    archived: "보관 중",
    pending_delete: "종료됨",
    deleted: "종료됨",
  };

  return status ? labels[status] ?? status : "상태 확인 필요";
}

function getSubscriptionStatusLabel(status: string | null | undefined) {
  const labels: Record<string, string> = {
    pending: "처리 중",
    active: "이용 중",
    failed: "결제 실패",
    payment_failed: "결제 실패",
    canceled: "해지됨",
    past_due: "결제 확인 필요",
    needs_action: "결제 상태 확인 필요",
    expired: "만료됨",
  };

  return status ? labels[status] ?? status : "상태 확인 필요";
}


function getBusinessSubscriptionCardStatusLabel(subscription: BusinessSubscription | null | undefined, fallbackStatus: string | null | undefined) {
  if (isActiveCancelScheduledSubscription(subscription)) return "해지 예약";
  if (subscription?.cancel_at_period_end) return "해지 종료";
  if (isActiveBusinessFreeTrial(subscription)) return "무료체험 중";
  return getSubscriptionStatusLabel(subscription?.status ?? fallbackStatus);
}

function getPaymentStatusLabel(status: string | null | undefined) {
  const labels: Record<string, string> = {
    paid: "결제 완료",
    completed: "결제 완료",
    active: "결제 완료",
    pending: "처리 중",
    ready: "처리 중",
    failed: "결제 실패",
    cancelled: "취소됨",
    canceled: "취소됨",
    refunded: "환불 처리 완료",
  };

  return status ? labels[status] ?? status : "상태 확인 필요";
}

function getBillingPaymentStatusFromRefund(refundRequest: RefundRequestRecord | null | undefined) {
  const status = refundRequest?.status ?? null;

  if (status === "needs_review") {
    return {
      bucket: "needs_review" as const,
      label: "처리확인 필요",
      tone: "warning" as const,
      message: "자동 처리 확인이 필요해요. 추가 결제나 재요청 없이 고객지원에서 확인 후 안내해 드릴게요.",
    };
  }

  if (status === "requested" || status === "processing") {
    return {
      bucket: "refund_processing" as const,
      label: "환불처리중",
      tone: "warning" as const,
      message: "환불 처리를 진행 중이에요.",
    };
  }

  if (status === "completed") {
    return {
      bucket: "refunded" as const,
      label: "환불 처리 완료",
      tone: "warning" as const,
      message: "카드사 또는 결제수단에 따라 실제 취소 반영까지 영업일 기준 3~7일이 걸릴 수 있어요.",
    };
  }

  return null;
}

function getPaymentStatusTone(status: string | null | undefined): "success" | "warning" | "danger" | "neutral" {
  if (status === "active" || status === "paid" || status === "completed") return "success";
  if (status === "failed" || status === "payment_failed" || status === "past_due") return "danger";
  if (status === "needs_action") return "warning";
  if (status === "expired" || status === "archived" || status === "pending_delete" || status === "cancelled" || status === "canceled" || status === "refunded") {
    return "warning";
  }

  return "neutral";
}

function getPaymentStatusBucket(status: string | null | undefined): BillingHistoryEntry["statusBucket"] {
  if (status === "paid" || status === "completed" || status === "active") return "paid";
  if (status === "failed" || status === "payment_failed" || status === "past_due") return "failed";
  if (status === "cancelled" || status === "canceled") return "cancelled";
  if (status === "refunded") return "refunded";
  if (status === "pending" || status === "ready" || status === "needs_action") return "pending";
  return "unknown";
}

function getBillingServiceStatus({
  refundRequest,
  subscription,
  entitlement,
  menuSite,
  hasNewerActiveService = false,
}: {
  refundRequest?: RefundRequestRecord | null;
  subscription?: BusinessSubscription | null;
  entitlement?: ServiceEntitlement | null;
  menuSite?: MenuSite | null;
  hasNewerActiveService?: boolean;
}): {
  bucket: BillingHistoryEntry["serviceStatusBucket"];
  label: string;
  tone: BillingHistoryEntry["serviceStatusTone"];
  message: string | null;
} {
  const refundStatus = refundRequest?.status ?? null;

  if (refundStatus === "needs_review") {
    return {
      bucket: "needs_review",
      label: "처리확인 필요",
      tone: "warning",
      message: "자동 처리 확인이 필요해요. 추가 결제나 재요청 없이 고객지원에서 확인 후 안내해 드릴게요.",
    };
  }

  if (refundStatus === "requested" || refundStatus === "processing") {
    return {
      bucket: "refund_processing",
      label: "환불처리중",
      tone: "warning",
      message: "환불 처리를 진행 중이에요.",
    };
  }

  const lifecycle = resolveServiceLifecycle({ entitlement, subscription, menuSite });
  const lifecycleBucket = getServiceLifecycleBucket({ entitlement, subscription, menuSite });
  const retentionEnd = entitlement?.data_retention_until ?? entitlement?.deleted_scheduled_at ?? null;

  if (refundStatus === "completed") {
    if (hasNewerActiveService) {
      return {
        bucket: "restored",
        label: "재구독 완료",
        tone: "success",
        message: "기존 메뉴판이 새 구독으로 복구됐어요.",
      };
    }

    if (lifecycle.hasActiveRetention) {
      return {
        bucket: "archived",
        label: "보관중",
        tone: "warning",
        message: `${formatDate(retentionEnd)}까지 복구 가능`,
      };
    }

    return {
      bucket: "unrecoverable",
      label: "복구불가",
      tone: "neutral",
      message: "보관 기간이 지나 메뉴판을 복구할 수 없어요.",
    };
  }

  if (lifecycle.isPaymentGraceActive) {
    const needsInternalReview = subscription?.renewal_failure_kind === "technical_unknown"
      || subscription?.renewal_failure_kind === "persistence";
    return {
      bucket: "active",
      label: needsInternalReview ? "결제 상태 확인 중" : "결제수단 확인 필요",
      tone: "warning",
      message: needsInternalReview
        ? `${formatDate(subscription?.renewal_grace_ends_at ?? null)}까지 서비스는 계속 이용할 수 있어요. 추가 결제 없이 확인 결과를 기다려 주세요.`
        : `${formatDate(subscription?.renewal_grace_ends_at ?? null)}까지 서비스는 계속 이용할 수 있어요. 등록된 결제수단을 확인해 주세요.`,
    };
  }

  if (lifecycle.isRenewalProcessing && lifecycle.hasCurrentAccess) {
    return {
      bucket: "active",
      label: "갱신 처리 중",
      tone: "warning",
      message: "자동 결제를 처리 중이에요. 편집과 공개는 계속 이용할 수 있어요.",
    };
  }

  if (lifecycle.isRenewalOverdue) {
    return {
      bucket: "needs_review",
      label: "갱신 확인 필요",
      tone: "warning",
      message: "자동 갱신 처리가 지연되고 있어요. 추가 결제나 재구독 없이 구독/결제 내역에서 상태를 확인해 주세요.",
    };
  }

  if (lifecycleBucket === "cancel_scheduled") {
    return {
      bucket: "cancel_scheduled",
      label: "해지예약중",
      tone: "warning",
      message: "다음 결제일부터 자동결제가 중단될 예정이며, 현재는 이용할 수 있어요.",
    };
  }

  if (lifecycleBucket === "needs_review") {
    return {
      bucket: "needs_review",
      label: "처리확인 필요",
      tone: "warning",
      message: "결제 상태 확인이 필요해요. 추가 결제나 재요청 전에 고객지원 안내를 확인해 주세요.",
    };
  }

  if (lifecycleBucket === "active") {
    return {
      bucket: "active",
      label: "이용중",
      tone: "success",
      message: null,
    };
  }

  if (lifecycleBucket === "archived") {
    return {
      bucket: "archived",
      label: "보관중",
      tone: "warning",
      message: `${formatDate(retentionEnd)}까지 복구 가능`,
    };
  }

  if (lifecycleBucket === "unrecoverable") {
    return {
      bucket: "unrecoverable",
      label: "복구불가",
      tone: "neutral",
      message: "현재 확인 가능한 이용기간 또는 보관기간이 끝나 메뉴판을 복구할 수 없어요.",
    };
  }

  return {
    bucket: "needs_review",
    label: "처리확인 필요",
    tone: "warning",
    message: "연결된 이용권 또는 구독 정보를 확인하지 못했어요. 추가 결제 없이 고객지원에서 상태를 확인해 주세요.",
  };
}

function getBillingHistoryServiceType(productKey: string | null | undefined, templateKey?: string | null): BillingHistoryEntry["serviceType"] {
  if (getSafeString(productKey).includes("trial")) return "trial";
  return getServiceCategory({ productKey, templateKey }) ?? "other";
}

function getBillingHistoryServiceTypeLabel(serviceType: BillingHistoryEntry["serviceType"]) {
  if (serviceType === "trial") return "이전 체험 상품";
  if (serviceType === "other") return "기타";
  return getServiceCategoryLabel(serviceType);
}

function getBillingHistoryMethod(productKey: string | null | undefined, billingCycle: string | null | undefined): BillingHistoryEntry["billingMethod"] {
  const key = getSafeString(productKey);

  if (billingCycle === "monthly" || key.endsWith("_monthly")) return "monthly";
  if (billingCycle === "yearly" || key.endsWith("_yearly")) return "yearly";
  if (billingCycle === "trial_1_month" || key.includes("trial")) return "trial";
  if (key.includes("ai_credit")) return "one_time";
  return "unknown";
}

function getBillingHistoryMethodLabel(method: BillingHistoryEntry["billingMethod"]) {
  if (method === "monthly") return "월결제 · 정기결제";
  if (method === "yearly") return "연결제 · 연 정기결제";
  if (method === "trial") return "이전 체험 상품 · 1회 결제";
  if (method === "one_time") return "1회 결제";
  return "결제 방식 확인 필요";
}

function getRestoreSubscriptionOptions(
  serviceType: BillingHistoryEntry["serviceType"],
  templateKey?: string | null,
) {
  const productKeys = serviceType === "basic" || serviceType === "dining"
    ? serviceType === "dining" || getDiningTemplateTier(templateKey) === "multi"
      ? ["business_basic_multi_monthly", "business_basic_multi_yearly"]
      : ["business_basic_single_monthly", "business_basic_single_yearly"]
    : serviceType === "display"
      ? ["business_display_monthly", "business_display_yearly"]
      : [];

  return productKeys
    .map((productKey) => getSubscriptionProduct(productKey))
    .filter((product): product is NonNullable<ReturnType<typeof getSubscriptionProduct>> => Boolean(product))
    .map((product) => ({
      productKey: product.productKey,
      label: product.label,
      amountLabel: formatKrw(product.amount),
      billingCycle: product.billingCycle,
      nextBillingDescription: product.billingCycle === "monthly"
        ? "결제 완료일로부터 1개월 후"
        : "결제 완료일로부터 1년 후",
      renewalDescription: product.billingCycle === "monthly"
        ? "새 구독은 결제 완료일 기준으로 시작되며, 다음 결제 예정일은 결제 완료일로부터 1개월 후예요."
        : "새 구독은 결제 완료일 기준으로 시작되며, 다음 결제 예정일은 결제 완료일로부터 1년 후예요.",
    }));
}

function getRestoreSubscriptionCta({
  serviceType,
  serviceStatusBucket,
  menuSite,
  retentionEndDate,
  hasActiveSubscription,
}: {
  serviceType: BillingHistoryEntry["serviceType"];
  serviceStatusBucket: BillingHistoryEntry["serviceStatusBucket"];
  menuSite?: MenuSite | null;
  retentionEndDate?: string | null;
  hasActiveSubscription: boolean;
}): BillingHistoryEntry["restoreSubscription"] {
  if (serviceStatusBucket !== "archived") return null;
  if (serviceType !== "basic" && serviceType !== "dining" && serviceType !== "display") return null;
  if (!menuSite?.id) return null;
  if (hasActiveSubscription) return null;

  const daysUntilRetentionEnds = retentionEndDate ? getRemainingDaysUntilKst(retentionEndDate) : null;
  if (typeof daysUntilRetentionEnds !== "number" || daysUntilRetentionEnds < 0) return null;

  const options = getRestoreSubscriptionOptions(serviceType, menuSite.template_key);
  if (options.length === 0) return null;

  return {
    menuSiteId: menuSite.id,
    menuName: menuSite.name ?? "이름 없는 메뉴판",
    menuPath: formatPublicMenuPath(menuSite.slug),
    serviceTypeLabel: getBillingHistoryServiceTypeLabel(serviceType),
    retentionLabel: `${formatDate(retentionEndDate ?? null)}까지 복구 가능`,
    options,
  };
}

function isActiveCancelScheduledSubscription(subscription: BusinessSubscription | null | undefined) {
  return resolveServiceLifecycle({ subscription }).isCancelScheduled;
}

function isPastCancelScheduledSubscription(subscription: BusinessSubscription | null | undefined, accessExpiresAt?: string | null) {
  return resolveServiceLifecycle({
    subscription,
    entitlement: accessExpiresAt ? { access_expires_at: accessExpiresAt } : null,
  }).isPastCancelScheduled;
}

function isInactiveSubscriptionStatus(status: string | null | undefined) {
  return Boolean(status && status !== "active");
}

function isInactiveEntitlementStatus(status: string | null | undefined) {
  return Boolean(status && status !== "active");
}

function getServiceItemHasActiveEntitlement(entitlement: ServiceEntitlement | null | undefined) {
  return resolveServiceLifecycle({ entitlement }).hasActiveEntitlement;
}

function getServiceItemHasActiveSubscription(subscription: BusinessSubscription | null | undefined) {
  return resolveServiceLifecycle({ subscription }).hasActiveSubscription;
}

function getServiceItemHasExpiredAccessWindow(entitlement: ServiceEntitlement | null | undefined, subscription: BusinessSubscription | null | undefined) {
  return resolveServiceLifecycle({ entitlement, subscription }).hasExpiredAccessWindow;
}

function getServiceItemHasActiveRetention({ entitlement }: ServiceItem) {
  return resolveServiceLifecycle({ entitlement }).hasActiveRetention;
}

function maskPaymentId(paymentId: string | null | undefined) {
  const value = getSafeString(paymentId);

  if (!value) return "-";
  if (value.length <= 12) return value;

  return `${value.slice(0, 8)}...${value.slice(-4)}`;
}

function formatPublicMenuPath(slug: string | null | undefined) {
  const safeSlug = getSafeString(slug);
  return safeSlug ? getPublicMenuPath(safeSlug) : "-";
}

function getNullableRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function getSafeReceiptUrl(value: unknown) {
  const url = getSafeString(value);

  if (!url) return null;

  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function extractReceiptUrlFromPayload(payload: Json | null | undefined): string | null {
  const root = getNullableRecord(payload);
  if (!root) return null;

  const portonePayment = getNullableRecord(root.portone_payment) ?? getNullableRecord(root.payment);
  const cashReceipt = getNullableRecord(root.cashReceipt) ?? getNullableRecord(root.cash_receipt) ?? getNullableRecord(portonePayment?.cashReceipt) ?? getNullableRecord(portonePayment?.cash_receipt);
  const transaction = getNullableRecord(root.transaction) ?? getNullableRecord(portonePayment?.transaction);

  return (
    getSafeReceiptUrl(root.receiptUrl) ??
    getSafeReceiptUrl(root.receipt_url) ??
    getSafeReceiptUrl(root.pgReceiptUrl) ??
    getSafeReceiptUrl(root.pg_receipt_url) ??
    getSafeReceiptUrl(root.cashReceiptUrl) ??
    getSafeReceiptUrl(root.cash_receipt_url) ??
    getSafeReceiptUrl(portonePayment?.receiptUrl) ??
    getSafeReceiptUrl(portonePayment?.receipt_url) ??
    getSafeReceiptUrl(portonePayment?.pgReceiptUrl) ??
    getSafeReceiptUrl(portonePayment?.pg_receipt_url) ??
    getSafeReceiptUrl(portonePayment?.cashReceiptUrl) ??
    getSafeReceiptUrl(portonePayment?.cash_receipt_url) ??
    getSafeReceiptUrl(cashReceipt?.receiptUrl) ??
    getSafeReceiptUrl(cashReceipt?.receipt_url) ??
    getSafeReceiptUrl(transaction?.receiptUrl) ??
    getSafeReceiptUrl(transaction?.receipt_url)
  );
}

function getPaymentReceiptUrl(payment?: PaymentRecord | null, order?: OrderRecord | null) {
  return extractReceiptUrlFromPayload(payment?.raw_payload) ?? extractReceiptUrlFromPayload(order?.raw_payload);
}

function getTrialDisplayInfo(settings: Record<string, unknown>, entitlement?: ServiceEntitlement): TrialDisplayInfo | null {
  const entitlementPlanType = getEntitlementString(entitlement, "plan_type");

  if (entitlementPlanType) {
    return {
      source: "service_entitlements",
      planType: entitlementPlanType,
      billingType: getEntitlementString(entitlement, "billing_type"),
      billingCycle: getEntitlementString(entitlement, "billing_cycle"),
      status: getEntitlementString(entitlement, "status"),
      accessExpiresAt: getEntitlementString(entitlement, "access_expires_at"),
      expiredAt: getEntitlementString(entitlement, "expired_at"),
      dataRetentionUntil: getEntitlementString(entitlement, "data_retention_until"),
      deletedScheduledAt: getEntitlementString(entitlement, "deleted_scheduled_at"),
    };
  }

  const settingsPlanType = getSettingsString(settings, "plan_type");

  if (!settingsPlanType) {
    return null;
  }

  return {
    source: "settings",
    planType: settingsPlanType,
    billingType: getSettingsString(settings, "payment_type"),
    billingCycle: getSettingsString(settings, "billing_cycle"),
    status: "",
    accessExpiresAt: getSettingsString(settings, "access_expires_at"),
    expiredAt: "",
    dataRetentionUntil: getSettingsString(settings, "data_retention_until"),
    deletedScheduledAt: "",
  };
}

function getRetentionDdayInfo(retentionEndsAt: string | null | undefined): RetentionDdayInfo | null {
  if (!retentionEndsAt) {
    return null;
  }

  const days = getRemainingDaysUntilKst(retentionEndsAt);

  if (days === null) {
    return null;
  }

  if (days > RETENTION_DDAY_DISPLAY_THRESHOLD_DAYS || days < 0) {
    return null;
  }

  if (days > 0) {
    return {
      days,
      label: `보관 만료 D-${days}`,
      message: `보관 만료 D-${days}`,
    };
  }

  if (days === 0) {
    return {
      days,
      label: "보관 만료 D-Day",
      message: "보관 만료 D-Day",
    };
  }

  return null;
}

function getRetentionDdayMessage(
  baseMessage: string,
  ddayInfo: RetentionDdayInfo | null,
  ddayMessage: string,
) {
  return ddayInfo?.days === 0 ? `${baseMessage} ${ddayMessage}` : baseMessage;
}

function getArchivedDisplayState({
  isRetentionDue,
  hasPaymentIssue,
  isCancelScheduledEnded,
  isTrialEnded,
  isAdminArchived,
  isAccessRestricted,
  siteId,
  ddayInfo,
}: {
  isRetentionDue: boolean;
  hasPaymentIssue: boolean;
  isCancelScheduledEnded: boolean;
  isTrialEnded: boolean;
  isAdminArchived: boolean;
  isAccessRestricted: boolean;
  siteId: string;
  ddayInfo: RetentionDdayInfo | null;
}): ArchivedDisplayState | null {
  if (isRetentionDue) {
    return {
      key: "deleted",
      label: "종료됨",

      message: "보관 기간이 종료되어 복구할 수 없어요.",
      cta: null,
      ddayInfo: null,
    };
  }

  if (hasPaymentIssue) {
    const message = getRetentionDdayMessage(
      "자동 결제가 완료되지 않아 공개와 편집이 제한됐어요.",
      ddayInfo,
      "오늘까지 결제를 정상화하면 기존 메뉴판을 복구할 수 있어요.",
    );

    return {
      key: "payment-needed",
      label: "결제 확인 필요",

      message,
      cta: null,
      ddayInfo,
    };
  }

  if (isCancelScheduledEnded) {
    const message = getRetentionDdayMessage(
      "해지 예약에 따라 이용이 종료되어 보관 중이에요.",
      ddayInfo,
      "오늘까지 결제하면 기존 메뉴판을 복구할 수 있어요.",
    );

    return {
      key: "cancel-ended",
      label: "해지 종료",

      message,
      cta: null,
      ddayInfo,
    };
  }

  if (isTrialEnded) {
    const message = getRetentionDdayMessage(
      "무료 체험 기간이 종료되어 보관 중이에요.",
      ddayInfo,
      "오늘까지 월 구독으로 전환하면 기존 메뉴판을 유지할 수 있어요.",
    );

    return {
      key: "trial-ended",
      label: "체험 종료",

      message,
      cta: siteId
        ? { label: "월 구독으로 전환", href: `/mypage/menus/${siteId}/convert` }
        : null,
      ddayInfo,
    };
  }

  if (isAdminArchived) {
    return {
      key: "admin-archived",
      label: "관리자 보관",

      message: "관리자에 의해 보관 처리된 메뉴판이에요.",
      cta: null,
      ddayInfo: null,
    };
  }

  if (isAccessRestricted) {
    return {
      key: "archived-fallback",
      label: "보관 중",

      message: "현재 보관 상태예요.",
      cta: null,
      ddayInfo,
    };
  }

  return null;
}

async function getServiceEntitlementsForMenuSites(
  supabase: Awaited<ReturnType<typeof createClient>>,
  menuSiteIds: string[]
) {
  if (menuSiteIds.length === 0) {
    return { data: [] as ServiceEntitlement[], error: null };
  }

  const result = await runMypageQuery(
    "service_entitlements",
    supabase
      .from("service_entitlements")
      .select("id, menu_site_id, subscription_id, product_key, plan_key, plan_type, billing_type, billing_cycle, status, access_starts_at, access_expires_at, expired_at, data_retention_until, deleted_scheduled_at, created_at")
      .in("menu_site_id", menuSiteIds)
  );

  if (!result) {
    return {
      data: [] as ServiceEntitlement[],
      error: { message: "이용 상태 정보를 불러오는 데 시간이 오래 걸려 건너뛰었어요." },
    };
  }

  if (isMissingRelationError(result.error, "service_entitlements")) {
    return {
      data: [] as ServiceEntitlement[],
      error: null,
    };
  }

  if (!result.error || !result.error.message.includes("billing_cycle")) {
    return {
      data: (result.data ?? []) as ServiceEntitlement[],
      error: result.error,
    };
  }

  const fallbackResult = await runMypageQuery(
    "service_entitlements_fallback",
    supabase
      .from("service_entitlements")
      .select("id, menu_site_id, subscription_id, product_key, plan_key, plan_type, billing_type, status, access_starts_at, access_expires_at, expired_at, data_retention_until, deleted_scheduled_at, created_at")
      .in("menu_site_id", menuSiteIds)
  );

  if (!fallbackResult) {
    return {
      data: [] as ServiceEntitlement[],
      error: { message: "이용 상태 정보를 불러오는 데 시간이 오래 걸려 건너뛰었어요." },
    };
  }

  return {
    data: (fallbackResult.data ?? []) as ServiceEntitlement[],
    error: fallbackResult.error,
  };
}

export default async function MyPage({ searchParams }: { searchParams: SearchParams }) {
  const { tab, menuTab, billingTab, billingQuery, error, message, inquiryPage, inquiryQuery, inquiryStatus, subscriptionId, modal, compose, changeTier, tier: requestedTierParam } = await searchParams;
  const yearlyRefundConfirmEnabled = isYearlyRefundConfirmQaEnabled();
  const restoreSubscriptionQaEnabled = isRestoreSubscriptionQaEnabled();
  const activeTab = getActiveTab(tab);
  const activeMenuTab = getMenuTab(menuTab);
  const activeBillingTab = getBillingTab(billingTab);
  const requestedBillingQuery = getSearchParamString(billingQuery).slice(0, 200);
  const requestedSubscriptionId = getSearchParamString(subscriptionId);
  const requestedModal = getSearchParamString(modal);
  const requestedTierChangeMenuId = getSearchParamString(changeTier);
  const requestedTier = getSearchParamString(requestedTierParam);
  const messageCode = getSearchParamString(message);
  const mypageNotice = messageCode === "staff-invitation-accepted"
    ? "직원 초대를 수락했어요. 배정된 메뉴판을 확인해 주세요."
    : messageCode === "table-management-locked"
      ? "테이블 관리는 상품 활성화 정책이 확정될 때까지 안전하게 잠겨 있어요."
      : messageCode === "order-dashboard-locked"
        ? "주문관리는 상품과 운영 활성화 전까지 안전하게 잠겨 있어요."
      : messageCode === "call-dashboard-locked"
        ? "호출관리는 상품과 운영 활성화 전까지 안전하게 잠겨 있어요."
      : messageCode === "sales-dashboard-locked"
        ? "매출 요약은 주문관리 상품과 운영 활성화 전까지 안전하게 잠겨 있어요."
      : messageCode === "owner-commerce-permission-required"
        ? "구독과 결제 내역은 메뉴판 사장만 관리할 수 있어요."
      : messageCode === "owner-menu-lifecycle-permission-required"
        ? "보관·종료된 메뉴판은 메뉴판 사장만 관리할 수 있어요."
      : messageCode === "staff-management-permission-required"
        ? "직원 관리는 소유한 메뉴판의 사장만 사용할 수 있어요."
      : messageCode === "menu-edit-permission-required"
        ? "현재 직원 역할에는 메뉴 편집 권한이 없어요. 사장에게 역할 변경을 요청해 주세요."
      : messageCode === "qr-manage-permission-required"
        ? "현재 직원 역할에는 QR 다운로드 권한이 없어요. 사장에게 역할 변경을 요청해 주세요."
      : null;
  const shouldAutoOpenSubscriptionModal = activeTab === "payments" && requestedModal === "subscription-management" && Boolean(requestedSubscriptionId);
  const supabase = await createClient();
  const userResult = await runMypageQuery("auth.getUser", supabase.auth.getUser());
  const user = userResult?.data.user ?? null;

  if (!user) {
    const nextPath = activeTab === "favorites" ? "/mypage?tab=favorites"
      : activeTab === "payments" && activeBillingTab === "alimtalk" ? "/mypage?tab=payments&billingTab=alimtalk" : "/mypage";
    redirect(`/sign-in?next=${encodeURIComponent(nextPath)}`);
  }

  if (isDeletedAccountStatus(user.app_metadata)) {
    await supabase.auth.signOut();
    redirect(`/sign-in?error=${encodeURIComponent("탈퇴 처리된 계정이에요.")}`);
  }

  const menuSitesResult = await runMypageQuery(
    "menu_sites",
    supabase
      .from("menu_sites")
      .select("id, name, slug, template_key, status, published_at, created_at, updated_at, settings")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
  );
  const menuSites = menuSitesResult?.data ?? [];
  const menuSitesError = menuSitesResult?.error ?? (
    menuSitesResult
      ? null
      : { message: "메뉴판 목록을 불러오는 데 시간이 오래 걸려 건너뛰었어요." }
  );

  const sites = (menuSites ?? []) as MenuSite[];
  const menuSiteIds = sites
    .map((site) => getSafeString(site.id))
    .filter(Boolean);
  const shouldLoadMenuConnections = activeTab === "menus" && sites.length > 0;
  // 받은 직원 초대 (2026-12-16, user: "직원 다시 초대 했는데 메일도 안오고"): an invitee whose mail is late or in spam
  // still finds the invitation here, and /staff/invitations/review accepts it without the e-mail link.
  const pendingStaffInvitation = activeTab === "menus" && user.email_confirmed_at
    ? await findPendingStaffInvitation(user.email) : null;
  // Every tab needs both: the sidebar "내 메뉴판" count depends on them (2026-12-30).
  const shouldLoadServiceEntitlements = true;
  // The sidebar account summary (name, AI credits, staff count) shows on every tab since 2026-12-04.
  const shouldLoadAiCreditBalance = true;
  const shouldLoadBusinessProfiles = true;
  const shouldLoadContactProfile = activeTab === "account";
  const shouldLoadBusinessSubscriptions = true;
  const shouldLoadAccountStaffCount = isStaffManagementAvailable()
    && !menuSitesError
    && menuSiteIds.length > 0;
  const adminSupabase = createAdminClient();
  const displaySince = getNotificationDisplaySince();
  const [
    menuConnectionsResult,
    accessibleMenuSitesResult,
    serviceEntitlementsResult,
    accountAiCreditBalanceResult,
    businessProfilesResult,
    contactProfileResult,
    unreadNotificationsResult,
    notificationEventsResult,
    businessSubscriptionsForCardsResult,
    accountStaffMembershipsResult,
    menuStaffBySiteId,
  ] = await Promise.all([
    shouldLoadMenuConnections
      ? runMypageQuery(
          "menu_site_content_links",
          supabase.from("menu_site_content_links")
            .select("source_menu_site_id, target_menu_site_id, created_at")
            .eq("owner_user_id", user.id)
            .eq("mode", "linked")
            .eq("status", "active"),
        )
      : Promise.resolve(null),
    runMypageQuery(
      "accessible_staff_menu_sites",
      getAccessibleStaffMenuSiteListForAuthenticatedActor({
        supabase,
        actorUserId: user.id,
        ownedMenuSiteIds: menuSiteIds,
      }),
    ),
    shouldLoadServiceEntitlements
      ? getServiceEntitlementsForMenuSites(supabase, menuSiteIds)
      : Promise.resolve({ data: [] as ServiceEntitlement[], error: null }),
    shouldLoadAiCreditBalance
      ? runMypageQuery("ai_credit_balance", getAiCreditBalanceForUser(user.id))
      : Promise.resolve(null),
    shouldLoadBusinessProfiles
      ? runMypageQuery(
          "business_profiles",
          supabase
            .from("business_profiles")
            .select("id, business_registration_number, business_name, representative_name, business_status, tax_type, verification_status, verified_at, last_verified_at, representative_check_method, representative_checked_at")
            .eq("user_id", user.id)
            .eq("verification_status", "verified")
            .order("last_verified_at", { ascending: false }),
        )
      : Promise.resolve(null),
    shouldLoadContactProfile
      ? runMypageQuery(
          "user_contact_profiles",
          (supabase as unknown as SupabaseContactProfileReader)
            .from("user_contact_profiles")
            .select("user_id, contact_name, contact_phone, notification_email, updated_at")
            .eq("user_id", user.id)
            .maybeSingle(),
        )
      : Promise.resolve(null),
    runMypageQuery(
      "notification_events_unread_count",
      adminSupabase
        .from("notification_events" as never)
        .select("id", { count: "exact", head: true })
        .eq("user_id" as never, user.id as never)
        .in("channel" as never, NOTIFICATION_VISIBLE_CHANNELS as unknown as string[])
        .neq("status" as never, "skipped" as never)
        .gte("created_at" as never, displaySince as never)
        .is("read_at" as never, null),
    ),
    activeTab === "notifications"
      ? runMypageQuery(
          "notification_events",
          adminSupabase
            .from("notification_events" as never)
            .select("id, title, message, status, channel, sent_at, read_at, created_at, metadata")
            .eq("user_id" as never, user.id as never)
            .in("channel" as never, NOTIFICATION_VISIBLE_CHANNELS as unknown as string[])
            .neq("status" as never, "skipped" as never)
            .gte("created_at" as never, displaySince as never)
            .order("created_at" as never, { ascending: false } as never)
            .limit(50),
        )
      : Promise.resolve(null),
    shouldLoadBusinessSubscriptions
      ? runMypageQuery(
          "business_subscriptions_for_mypage",
          adminSupabase
            .from("business_subscriptions" as never)
            .select("id, menu_site_id, business_profile_id, product_key, plan_type, billing_cycle, status, amount, menu_design_access, menu_plan_version, currency, portone_payment_id, next_billing_at, last_paid_at, cancel_at_period_end, cancel_requested_at, canceled_at, cancellation_reason, current_period_start, current_period_end, renewal_failure_started_at, renewal_grace_ends_at, renewal_next_retry_at, renewal_last_attempt_at, renewal_attempt_count, renewal_failure_kind, renewal_last_error_code, service_tier, scheduled_service_tier, scheduled_service_tier_at, created_at")
            .eq("user_id" as never, user.id as never)
            .order("created_at" as never, { ascending: false } as never),
        )
      : Promise.resolve(null),
    shouldLoadAccountStaffCount
      ? runMypageQuery(
          "account_staff_count",
          supabase.from("menu_site_members").select("user_id")
            .in("menu_site_id", menuSiteIds).eq("status", "active")
            .neq("user_id", user.id),
        )
      : Promise.resolve(null),
    shouldLoadAccountStaffCount && activeTab === "menus"
      ? loadMenuSiteStaff(supabase, menuSiteIds).catch(() => new Map<string, MenuSiteStaffPerson[]>())
      : Promise.resolve(new Map<string, MenuSiteStaffPerson[]>()),
  ]);

  const ownedMenuChoices = new Map(sites.flatMap(({ id, name, status, template_key }) => id ? [[
    id, { id, name: getSafeString(name) || "이름 없는 메뉴판", meta: getMenuImportMeta({ status: status ?? "", template_key }) },
  ] as const] : []));
  const menuConnectionsById = new Map<string, MenuConnection[]>();
  for (const link of menuConnectionsResult?.data ?? []) {
    const source = ownedMenuChoices.get(link.source_menu_site_id);
    const target = ownedMenuChoices.get(link.target_menu_site_id);
    if (!source || !target) continue;
    for (const { id } of [source, target]) {
      const connections = menuConnectionsById.get(id) ?? [];
      connections.push({ source, target, since: formatMenuLinkDate(link.created_at) });
      menuConnectionsById.set(id, connections);
    }
  }
  const menuConnectionsAvailable = Boolean(menuConnectionsResult && !menuConnectionsResult.error);
  const accessibleMenuSites = accessibleMenuSitesResult ?? [];
  const staffMenuSites = accessibleMenuSites
    .filter((menuSite) => menuSite.memberRole) as Array<
      AccessibleMenuSiteListItem & { isOwner: false; memberRole: MenuSiteMemberRole }
    >;
  const staffMenuSitesError = accessibleMenuSitesResult === null
    ? { message: "직원으로 참여한 메뉴판 목록을 불러오는 데 시간이 오래 걸려 건너뛰었어요." }
    : null;
  // 내 메뉴판 썸네일 (2026-12-07): the saved-menu pictures; a missing or older one asks for a new capture.
  const menuThumbnailById = new Map<string, { thumbnail: MenuThumbnail | null; stale: boolean; tone: string }>();
  const thumbnailSiteIds = activeTab === "menus" ? [...new Set([...menuSiteIds, ...staffMenuSites.map(site => site.menuSiteId)])] : [];
  if (thumbnailSiteIds.length) {
    const thumbnailsResult = await runMypageQuery(
      "menu_site_thumbnails",
      adminSupabase.from("menu_sites").select("id, template_key, settings, page_settings, thumbnail, content_changed_at").in("id", thumbnailSiteIds),
    );
    for (const row of thumbnailsResult?.error ? [] : thumbnailsResult?.data ?? []) {
      const thumbnail = readMenuThumbnail(row.thumbnail, row.id);
      menuThumbnailById.set(row.id, { thumbnail, tone: getMenuThumbnailTone({ templateKey: row.template_key, settings: row.settings, pageSettings: row.page_settings }), stale: isMenuThumbnailStale(thumbnail, row.template_key, row.content_changed_at) });
    }
  }
  const hasOwnedMenuSites = sites.length > 0;
  const isStaffOnlyAccount = staffMenuSites.length > 0 && !hasOwnedMenuSites;

  // Personal wallet access survives menu deletion/transfer. It never reads the employer's wallet.
  if (isStaffOnlyAccount && activeTab === "payments" && activeBillingTab !== "alimtalk") {
    redirect("/mypage?tab=menus&message=owner-commerce-permission-required");
  }
  if (isStaffOnlyAccount && activeTab === "menus" && activeMenuTab !== "active") {
    redirect("/mypage?tab=menus&menuTab=active&message=owner-menu-lifecycle-permission-required");
  }

  const { data: serviceEntitlements, error: serviceEntitlementsError } = serviceEntitlementsResult;
  const portOneConfig = getPublicPortOneConfig();
  // 구매 신청 (2027-01-01): 기능이 꺼져 있으면 읽지 않는다. 못 읽어도 나머지 화면은 그대로 보여 준다.
  let purchaseApplicationError = false;
  const purchaseApplicationRow = isRepresentativeCheckEnabled() && (activeTab === "menus" || activeTab === "account")
    ? await getOpenPurchaseApplication(user.id).catch(() => { purchaseApplicationError = true; return null; })
    : null;
  const purchaseApplication = purchaseApplicationRow ? toPurchaseApplicationView(purchaseApplicationRow) : null;
  const purchasePayment = purchaseApplicationRow?.status === "approved" && activeTab === "menus"
    ? await getBusinessFreeTrialEligibility(user.id, undefined, undefined, purchaseApplicationRow.business_registration_number).then(({ eligible }) => ({
        userId: user.id,
        storeId: portOneConfig.storeId,
        billingChannelKey: portOneConfig.billingChannelKey,
        trialAvailable: eligible,
        firstBillingDate: formatBusinessFreeTrialFirstBillingDate(getBusinessFreeTrialPeriod().endsAt),
      }), () => { purchaseApplicationError = true; return undefined; })
    : undefined;
  const accountAiCreditBalance: AiCreditBalance | null = accountAiCreditBalanceResult;
  const aiCreditContextMenuSite = sites.find((site) => site.id && site.name);
  const businessProfiles = businessProfilesResult?.data ?? [];
  const businessProfilesError = businessProfilesResult?.error ?? null;
  const contactProfile = contactProfileResult?.error && !isMissingOptionalMypageRelation(contactProfileResult.error)
    ? null
    : contactProfileResult?.data ?? null;
  const contactProfileError = contactProfileResult?.error ?? null;
  let unreadNotificationCount = 0;
  if (!unreadNotificationsResult?.error) {
    unreadNotificationCount = unreadNotificationsResult?.count ?? 0;
  } else if (!isMissingOptionalMypageRelation(unreadNotificationsResult.error)) {
    console.error("[mypage] notification unread count query failed", {
      userId: user.id,
      code: unreadNotificationsResult.error.code,
      message: unreadNotificationsResult.error.message,
    });
  }
  let notificationEvents: MypageNotificationEvent[] = [];
  if (!notificationEventsResult?.error) {
    notificationEvents = (notificationEventsResult?.data ?? []) as unknown as MypageNotificationEvent[];
  } else if (!isMissingOptionalMypageRelation(notificationEventsResult.error)) {
    console.error("[mypage] notification events query failed", {
      userId: user.id,
      code: notificationEventsResult.error.code,
      message: notificationEventsResult.error.message,
    });
  }

  const activeInquiryPage = normalizeInquiryPage(inquiryPage);
  const activeInquiryQuery = normalizeInquiryQuery(inquiryQuery);
  const activeInquiryStatus = normalizeInquiryStatus(inquiryStatus);
  const inquiryFrom = (activeInquiryPage - 1) * inquiryPageSize;
  const inquiryTo = inquiryFrom + inquiryPageSize - 1;
  let inquiries: InquirySectionInquiry[] = [];
  let inquiryTotalCount = 0;
  let inquiriesErrorMessage: string | null = null;

  if (activeTab === "inquiries") {
    let inquiriesQueryBuilder = supabase
      .from("inquiries")
      .select("id, title, message, status, category, attachments, admin_reply, replied_at, created_at, updated_at", { count: "exact" })
      .eq("user_id", user.id);

    if (activeInquiryQuery) {
      inquiriesQueryBuilder = inquiriesQueryBuilder.ilike("title", `%${activeInquiryQuery}%`);
    }

    if (activeInquiryStatus !== "all") {
      inquiriesQueryBuilder = inquiriesQueryBuilder.eq("status", activeInquiryStatus);
    }

    const inquiriesResult = await runMypageQuery(
      "inquiries",
      inquiriesQueryBuilder
        .order("created_at", { ascending: false })
        .range(inquiryFrom, inquiryTo)
    );
    let inquiriesData = inquiriesResult?.data ?? [];
    let inquiriesError = inquiriesResult?.error ?? null;
    let inquiryCount = inquiriesResult?.count ?? 0;

    if (inquiriesResult?.error?.code === "42703") {
      let fallbackInquiriesQueryBuilder = supabase
        .from("inquiries")
        .select("id, title, message, status, admin_reply, replied_at, created_at, updated_at", { count: "exact" })
        .eq("user_id", user.id);

      if (activeInquiryQuery) {
        fallbackInquiriesQueryBuilder = fallbackInquiriesQueryBuilder.ilike("title", `%${activeInquiryQuery}%`);
      }

      if (activeInquiryStatus !== "all") {
        fallbackInquiriesQueryBuilder = fallbackInquiriesQueryBuilder.eq("status", activeInquiryStatus);
      }

      const fallbackInquiriesResult = await runMypageQuery(
        "inquiries_without_category",
        fallbackInquiriesQueryBuilder
          .order("created_at", { ascending: false })
          .range(inquiryFrom, inquiryTo)
      );
      inquiriesData = fallbackInquiriesResult?.data as typeof inquiriesData;
      inquiriesError = fallbackInquiriesResult?.error ?? null;
      inquiryCount = fallbackInquiriesResult?.count ?? 0;
    }

    // 첨부 사진은 비공개라 서명 주소(1시간)를 한 번에 만들어 붙인다.
    inquiries = await signInquiryAttachmentGroups(
      ((inquiriesData ?? []) as Array<InquirySectionInquiry & { attachments?: unknown }>).map(inquiry => ({
        ...inquiry,
        attachments: parseInquiryAttachments(inquiry.attachments),
      })),
    );
    inquiryTotalCount = inquiryCount ?? 0;
    inquiriesErrorMessage = isMissingOptionalMypageRelation(inquiriesError)
      ? null
      : inquiriesError?.message ?? (inquiriesResult ? null : "문의 목록을 불러오는 데 시간이 오래 걸려 건너뛰었어요.");
  }

  const inquiryTotalPages = Math.max(1, Math.ceil(inquiryTotalCount / inquiryPageSize));
  const inquiryReturnPath = `/mypage?${new URLSearchParams({
    tab: "inquiries",
    ...(activeInquiryPage > 1 ? { inquiryPage: String(activeInquiryPage) } : {}),
    ...(activeInquiryQuery ? { inquiryQuery: activeInquiryQuery } : {}),
    ...(activeInquiryStatus !== "all" ? { inquiryStatus: activeInquiryStatus } : {}),
  }).toString()}`;
  // "1:1 문의" links land here through /mypage/inquiries with compose=1 and open the form at once.
  const openInquiryComposer = (Array.isArray(compose) ? compose[0] : compose) === "1";
  const businessProfile = businessProfilesError ? null : ((businessProfiles ?? [])[0] as BusinessProfile | undefined ?? null);
  const businessProfileById = new Map<string, BusinessProfile>();
  const entitlementByMenuSiteId = pickEntitlementBySite(serviceEntitlementsError ? [] : (serviceEntitlements ?? []) as ServiceEntitlement[]);
  const siteById = new Map<string, MenuSite>();

  if (!businessProfilesError) {
    for (const profile of (businessProfiles ?? []) as BusinessProfile[]) {
      const profileId = getSafeString(profile.id);

      if (profileId) {
        businessProfileById.set(profileId, profile);
      }
    }
  }

  for (const site of sites) {
    const siteId = getSafeString(site.id);

    if (siteId) {
      siteById.set(siteId, site);
    }
  }

  let businessSubscriptions: BusinessSubscription[] = [];
  let payments: PaymentRecord[] = [];
  let orders: OrderRecord[] = [];
  let aiCreditTransactions: AiCreditTransaction[] = [];
  let refundRequests: RefundRequestRecord[] = [];
  const paymentsErrors: string[] = [];

  if (!businessSubscriptionsForCardsResult && shouldLoadBusinessSubscriptions) {
    if (activeTab === "payments") {
      paymentsErrors.push("구독 정보를 불러오는 데 시간이 오래 걸려 건너뛰었어요.");
    }
  } else if (!businessSubscriptionsForCardsResult?.error) {
    businessSubscriptions = (businessSubscriptionsForCardsResult?.data ?? []) as unknown as BusinessSubscription[];
  } else if (businessSubscriptionsForCardsResult.error.code === "42703") {
    const fallbackResult = await runMypageQuery(
      "business_subscriptions_for_mypage_fallback",
      adminSupabase
        .from("business_subscriptions" as never)
        .select("id, menu_site_id, business_profile_id, product_key, plan_type, billing_cycle, status, amount, menu_design_access, menu_plan_version, currency, portone_payment_id, next_billing_at, last_paid_at, created_at")
        .eq("user_id" as never, user.id as never)
        .order("created_at" as never, { ascending: false } as never),
    );
    businessSubscriptions = (fallbackResult?.data ?? []) as unknown as BusinessSubscription[];
    if (activeTab === "payments") {
      paymentsErrors.push("구독 관리 컬럼 migration 적용 전이라 해지 예약 기능은 비활성화돼요.");
    }
  } else if (!isMissingRelationError(businessSubscriptionsForCardsResult.error, "business_subscriptions")) {
    console.error("[mypage] business subscription query failed", {
      userId: user.id,
      code: businessSubscriptionsForCardsResult.error.code,
      message: businessSubscriptionsForCardsResult.error.message,
    });
    if (activeTab === "payments") {
      paymentsErrors.push("구독 정보를 불러오는 중 문제가 발생했어요. 잠시 후 다시 시도해 주세요.");
    }
  }

  if (activeTab === "payments" && activeBillingTab !== "alimtalk") {
    try {
      const [
        paymentsResult,
        ordersResult,
        aiCreditTransactionsResult,
        refundRequestsResult,
      ] = await Promise.all([
        runMypageQuery(
          "payments",
          supabase
            .from("payments")
            .select("id, order_id, product_key, payment_id, portone_payment_id, status, amount, raw_payload, created_at")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
        ),
        runMypageQuery(
          "orders",
          supabase
            .from("orders")
            .select("id, menu_site_id, product_key, order_name, payment_id, status, total_amount, raw_payload, created_at")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
        ),
        runMypageQuery(
          "ai_credit_transactions",
          adminSupabase
            .from("ai_credit_transactions" as never)
            .select("id, menu_site_id, product_key, payment_id, transaction_type, credit_source, feature_key, credit_amount, balance_after, created_at")
            .eq("user_id" as never, user.id as never)
            .order("created_at" as never, { ascending: false } as never)
        ),
        runMypageQuery(
          "refund_requests",
          adminSupabase
            .from("refund_requests" as never)
            .select("id, business_subscription_id, menu_site_id, payment_id, portone_payment_id, status, estimated_refund_amount, final_refund_amount, monthly_basis_used_amount, metadata, processed_at, failure_reason, created_at")
            .eq("user_id" as never, user.id as never)
            .order("created_at" as never, { ascending: false } as never)
        ),
      ]);

      if (!paymentsResult) {
        paymentsErrors.push("결제 내역을 불러오는 데 시간이 오래 걸려 건너뛰었어요.");
      } else if (paymentsResult.error) {
        console.error("[mypage/payments] payments query failed", {
          userId: user.id,
          code: paymentsResult.error.code,
          message: paymentsResult.error.message,
        });
        paymentsErrors.push("결제 내역을 불러오는 중 문제가 발생했어요. 잠시 후 다시 시도해 주세요.");
      }

      if (!ordersResult) {
        paymentsErrors.push("주문 내역을 불러오는 데 시간이 오래 걸려 건너뛰었어요.");
      } else if (ordersResult.error) {
        console.error("[mypage/payments] orders query failed", {
          userId: user.id,
          code: ordersResult.error.code,
          message: ordersResult.error.message,
        });
        paymentsErrors.push("결제 내역을 불러오는 중 문제가 발생했어요. 잠시 후 다시 시도해 주세요.");
      }

      if (!aiCreditTransactionsResult) {
        paymentsErrors.push("AI 크레딧 충전/사용 내역을 불러오는 데 시간이 오래 걸려 건너뛰었어요.");
      } else if (aiCreditTransactionsResult.error && !isMissingRelationError(aiCreditTransactionsResult.error, "ai_credit_transactions")) {
        console.error("[mypage/payments] AI credit transaction query failed", {
          userId: user.id,
          code: aiCreditTransactionsResult.error.code,
          message: aiCreditTransactionsResult.error.message,
        });
        paymentsErrors.push("AI 크레딧 충전/사용 내역을 불러오는 중 문제가 발생했어요. 잠시 후 다시 시도해 주세요.");
      }

      if (!refundRequestsResult) {
        paymentsErrors.push("환불 처리 상태를 불러오는 데 시간이 오래 걸려 건너뛰었어요.");
      } else if (isMissingRelationError(refundRequestsResult.error, "refund_requests")) {
        refundRequests = [];
      } else if (refundRequestsResult.error) {
        console.error("[mypage/payments] refund requests query failed", {
          userId: user.id,
          code: refundRequestsResult.error.code,
          message: refundRequestsResult.error.message,
        });
        paymentsErrors.push("환불 처리 상태를 불러오는 중 문제가 발생했어요. 잠시 후 다시 시도해 주세요.");
      } else {
        refundRequests = (refundRequestsResult.data ?? []) as unknown as RefundRequestRecord[];
      }

      payments = (paymentsResult?.data ?? []) as PaymentRecord[];
      orders = (ordersResult?.data ?? []) as OrderRecord[];
      aiCreditTransactions = (aiCreditTransactionsResult?.data ?? []) as unknown as AiCreditTransaction[];
    } catch (paymentsError) {
      console.error("[mypage/payments] payment tab query failed", {
        userId: user.id,
        message: paymentsError instanceof Error ? paymentsError.message : "unknown",
      });
      paymentsErrors.push("결제 정보를 불러오는 중 문제가 발생했어요. 잠시 후 다시 시도해 주세요.");
    }
  }

  const orderById = new Map<string, OrderRecord>();
  const orderByPaymentId = new Map<string, OrderRecord>();

  for (const order of orders) {
    const orderId = getSafeString(order.id);
    const paymentId = getSafeString(order.payment_id);

    if (orderId) orderById.set(orderId, order);
    if (paymentId) orderByPaymentId.set(paymentId, order);
  }

  const entitlementServiceItems = (serviceEntitlementsError ? [] : serviceEntitlements)
    .map((entitlement) => {
      const menuSite = entitlement.menu_site_id ? siteById.get(entitlement.menu_site_id) : undefined;
      const subscription = businessSubscriptions.find((item) =>
        (entitlement.subscription_id && item.id === entitlement.subscription_id) ||
        (item.menu_site_id && item.menu_site_id === entitlement.menu_site_id)
      );

      return { key: entitlement.id ?? `entitlement-${entitlement.menu_site_id}`, entitlement, menuSite, subscription };
    })
    .filter(
      ({ entitlement }) =>
        entitlement.plan_type === "personal_trial"
        || entitlement.plan_type === "personal_trial_basic_1month"
        || entitlement.plan_type === "business_basic"
        || entitlement.plan_type === "business_display",
    );

  const entitlementMenuSiteIds = new Set(entitlementServiceItems.map((item) => item.entitlement.menu_site_id).filter(Boolean));
  const subscriptionOnlyServiceItems = businessSubscriptions
    .filter((subscription) => subscription.menu_site_id && !entitlementMenuSiteIds.has(subscription.menu_site_id))
    .map((subscription) => {
      const menuSite = subscription.menu_site_id ? siteById.get(subscription.menu_site_id) : undefined;

      return { key: subscription.id ?? `subscription-${subscription.menu_site_id}`, entitlement: null, menuSite, subscription };
    });

  const serviceItemMenuSiteIds = new Set(
    [...entitlementServiceItems, ...subscriptionOnlyServiceItems]
      .map((item) => item.menuSite?.id ?? item.entitlement?.menu_site_id ?? item.subscription?.menu_site_id)
      .filter(Boolean),
  );
  const archivedMenuOnlyServiceItems = sites
    .filter((site) => site.id && site.status === "archived" && !serviceItemMenuSiteIds.has(site.id))
    .map((menuSite) => ({ key: `archived-menu-site-${menuSite.id}`, entitlement: null, menuSite, subscription: null }));

  const serviceItems = [...entitlementServiceItems, ...subscriptionOnlyServiceItems, ...archivedMenuOnlyServiceItems].sort((a, b) => {
    const aDate = a.entitlement?.created_at ?? a.entitlement?.access_starts_at ?? a.subscription?.created_at ?? a.menuSite?.created_at ?? "";
    const bDate = b.entitlement?.created_at ?? b.entitlement?.access_starts_at ?? b.subscription?.created_at ?? b.menuSite?.created_at ?? "";

    return new Date(bDate).getTime() - new Date(aDate).getTime();
  });

  function getServiceItemMenuSiteId(item: ServiceItem) {
    return item.menuSite?.id ?? item.entitlement?.menu_site_id ?? item.subscription?.menu_site_id ?? "";
  }

  function isActiveServiceItem({ entitlement, menuSite, subscription }: ServiceItem) {
    const planType = entitlement?.plan_type ?? subscription?.plan_type ?? null;
    const lifecycle = resolveServiceLifecycle({ entitlement, subscription, menuSite });

    if (planType === "personal_trial" || planType === "personal_trial_basic_1month") {
      return lifecycle.hasCurrentAccess && lifecycle.hasActiveEntitlement;
    }

    if (planType === "business_basic" || planType === "business_display") {
      return lifecycle.hasCurrentAccess;
    }

    return false;
  }

  function isExpiredOrArchivedServiceItem({ entitlement, menuSite, subscription }: ServiceItem) {
    const planType = entitlement?.plan_type ?? subscription?.plan_type ?? null;
    const entitlementStatus = entitlement?.status ?? null;
    const subscriptionStatus = subscription?.status ?? null;
    const hasExpiredAccessWindow = getServiceItemHasExpiredAccessWindow(entitlement, subscription);

    if (menuSite?.status === "archived") {
      return true;
    }

    if (isInactiveEntitlementStatus(entitlementStatus)) {
      return true;
    }

    if (isInactiveSubscriptionStatus(subscriptionStatus)) {
      return true;
    }

    if (isPastCancelScheduledSubscription(subscription, entitlement?.access_expires_at ?? null)) {
      return true;
    }

    if (hasExpiredAccessWindow) {
      return true;
    }

    return planType === "personal_trial" || planType === "personal_trial_basic_1month" || planType === "business_basic" || planType === "business_display";
  }

  function getArchivedServiceStatusLabel({ entitlement, menuSite, subscription }: ServiceItem) {
    const planType = entitlement?.plan_type ?? subscription?.plan_type ?? null;
    const entitlementStatus = entitlement?.status ?? null;
    const subscriptionStatus = subscription?.status ?? null;

    if (entitlementStatus === "pending_delete" || entitlementStatus === "deleted") return "종료됨";
    if (menuSite?.status === "archived" || entitlementStatus === "archived") return "보관 중";
    if ((planType === "personal_trial" || planType === "personal_trial_basic_1month") && entitlementStatus === "expired") return "체험 기간 종료";
    if (isPastCancelScheduledSubscription(subscription, entitlement?.access_expires_at ?? null)) return "해지 종료";
    if (subscriptionStatus === "canceled" || subscriptionStatus === "cancelled") return "해지 완료";
    if (subscriptionStatus === "expired" || entitlementStatus === "expired") return "구독 만료";

    return subscription ? getSubscriptionStatusLabel(subscriptionStatus) : getEntitlementStatusLabel(entitlementStatus);
  }

  const activeServiceItems = serviceItems.filter(isActiveServiceItem);
  const activeServiceMenuSiteIds = new Set(activeServiceItems.map(getServiceItemMenuSiteId).filter(Boolean));
  const holdingServiceMenuSiteIds = new Set<string>();
  const holdingServiceItems = serviceItems.filter((item) => {
    const menuSiteId = getServiceItemMenuSiteId(item);

    if (menuSiteId && activeServiceMenuSiteIds.has(menuSiteId)) {
      return false;
    }

    if (menuSiteId && holdingServiceMenuSiteIds.has(menuSiteId)) {
      return false;
    }

    const isHoldingService = !isActiveServiceItem(item) && isExpiredOrArchivedServiceItem(item) && getServiceItemHasActiveRetention(item);

    if (isHoldingService && menuSiteId) {
      holdingServiceMenuSiteIds.add(menuSiteId);
    }

    return isHoldingService;
  });
  const deletedServiceMenuSiteIds = new Set<string>();
  const deletedServiceItems = serviceItems.filter((item) => {
    const menuSiteId = getServiceItemMenuSiteId(item);

    if (menuSiteId && (activeServiceMenuSiteIds.has(menuSiteId) || holdingServiceMenuSiteIds.has(menuSiteId))) {
      return false;
    }

    if (menuSiteId && deletedServiceMenuSiteIds.has(menuSiteId)) {
      return false;
    }

    const isDeletedService = !isActiveServiceItem(item) && isExpiredOrArchivedServiceItem(item);

    if (isDeletedService && menuSiteId) {
      deletedServiceMenuSiteIds.add(menuSiteId);
    }

    return isDeletedService;
  });

  const paymentHistory = payments.map((payment) => {
    const order = payment.order_id ? orderById.get(payment.order_id) : orderByPaymentId.get(getSafeString(payment.payment_id));
    const productKey = payment.product_key || order?.product_key || null;
    const menuSite = order?.menu_site_id ? siteById.get(order.menu_site_id) : undefined;

    return { payment, order, productKey, menuSite };
  });
  const refundRequestByPaymentRowId = new Map<string, RefundRequestRecord>();
  const refundRequestByPortonePaymentId = new Map<string, RefundRequestRecord>();
  const refundRequestBySubscriptionId = new Map<string, RefundRequestRecord>();

  for (const refundRequest of refundRequests) {
    const paymentRowId = getSafeString(refundRequest.payment_id);
    const portonePaymentId = getSafeString(refundRequest.portone_payment_id);
    const businessSubscriptionId = getSafeString(refundRequest.business_subscription_id);

    if (paymentRowId && !refundRequestByPaymentRowId.has(paymentRowId)) {
      refundRequestByPaymentRowId.set(paymentRowId, refundRequest);
    }

    if (portonePaymentId && !refundRequestByPortonePaymentId.has(portonePaymentId)) {
      refundRequestByPortonePaymentId.set(portonePaymentId, refundRequest);
    }

    if (businessSubscriptionId && !refundRequestBySubscriptionId.has(businessSubscriptionId)) {
      refundRequestBySubscriptionId.set(businessSubscriptionId, refundRequest);
    }
  }
  const displayedAiCreditTransactions = aiCreditTransactions.slice(0, 20);
  const changeableSubscriptionIds = new Set<string>();
  if (activeTab === "payments" && menuPlanChangeLedgerReady()) {
    const candidates = businessSubscriptions.filter((subscription) =>
      subscription.id && subscription.status === "active" && !subscription.cancel_at_period_end
    );
    const admin = createAdminClient();
    await Promise.all(candidates.map(async (subscription) => {
      try {
        const detail = await runMypageQuery("plan_change_eligibility", getMenuPlanChangeDetail(admin, subscription.id!, user.id));
        if (detail?.pending) changeableSubscriptionIds.add(subscription.id!);
      } catch {
        // A failed eligibility lookup must not expose an unavailable change action.
      }
    }));
  }

  // ?changeTier= 로 들어오면 그 메뉴판의 범위 바꾸기 창을 한 번만 연다(같은 구독의 결제 줄이 여러 개일 수 있다).
  let tierChangeAutoOpened = false;
  /** The 구독 관리 window of one subscription: payment rows and subscriptions before their first payment share it. */
  function getSubscriptionManagement({ subscription, menuSite, entitlement, serviceStatus, periodEnd, billingMethod, freeTrial = false }: {
    subscription: BusinessSubscription & { id: string };
    menuSite: MenuSite | undefined;
    entitlement: ServiceEntitlement | undefined;
    serviceStatus: ReturnType<typeof getBillingServiceStatus>;
    periodEnd: string | null;
    billingMethod: "monthly" | "yearly";
    freeTrial?: boolean;
  }): NonNullable<BillingHistoryEntry["subscriptionManagement"]> {
    return {
      subscriptionId: subscription.id,
      productName: getServiceName(subscription.plan_type, subscription.billing_cycle, subscription.product_key, menuSite?.template_key),
      menuName: menuSite?.name ?? "연결된 메뉴판 확인 필요",
      menuStatus: menuSite?.status ? getStatusLabel(menuSite.status) : "상태 확인 필요",
      amountLabel: typeof subscription.amount === "number" ? formatKrw(getMenuPlanRenewalAmount({ ...subscription, product_key: subscription.product_key ?? "", billing_cycle: subscription.billing_cycle ?? "" }, subscription.amount)) : "-",
      billingCycleLabel: getBillingCycleLabel(subscription.billing_cycle),
      nextBillingLabel: formatDate(subscription.next_billing_at ?? null),
      periodEndLabel: formatDate(periodEnd),
      status: subscription.status ?? "",
      statusLabel: getSubscriptionStatusLabel(subscription.status),
      cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end),
      cancelRequestedLabel: formatDateTime(subscription.cancel_requested_at ?? null),
      pgLabel: "NHN KCP 카드 정기결제",
      serviceEntitlementLabel: getEntitlementStatusLabel(entitlement?.status),
      canManage: Boolean(typeof subscription.cancel_at_period_end === "boolean"),
      canChangePlan: serviceStatus.bucket === "active" && changeableSubscriptionIds.has(subscription.id),
      tierChange: menuSite?.id && getServiceTierProductService(subscription.product_key) && subscription.billing_cycle === "monthly" && subscription.status === "active"
        ? {
            menuSiteId: menuSite.id,
            tierLabel: SERVICE_TIER_LABELS[parseServiceTier(subscription.service_tier) ?? LEGACY_SERVICE_TIER].short,
            scheduledLabel: parseServiceTier(subscription.scheduled_service_tier)
              ? `${SERVICE_TIER_LABELS[parseServiceTier(subscription.scheduled_service_tier) ?? LEGACY_SERVICE_TIER].short} · ${formatDate(subscription.scheduled_service_tier_at ?? null)}부터`
              : null,
            autoOpen: (() => {
              if (tierChangeAutoOpened || activeTab !== "payments" || requestedTierChangeMenuId !== menuSite.id) return false;
              tierChangeAutoOpened = true;
              return true;
            })(),
            initialTier: requestedTierChangeMenuId === menuSite.id ? requestedTier || null : null,
          }
        : null,
      defaultOpen: shouldAutoOpenSubscriptionModal && requestedSubscriptionId === subscription.id,
      billingMethod,
      freeTrial,
      refundConfirmEnabled: yearlyRefundConfirmEnabled,
      restoredNotice: serviceStatus.bucket === "restored"
        ? {
            title: "재구독 완료",
            message: "기존 메뉴판이 새 구독으로 복구됐어요.",
          }
        : null,
    };
  }
  const billingHistoryEntries: BillingHistoryEntry[] = paymentHistory
    .filter(({ productKey }) => !getSafeString(productKey).startsWith("ai_credit"))
    .map(({ payment, order, productKey, menuSite }) => {
      const paymentId = getSafeString(payment.payment_id ?? payment.portone_payment_id ?? order?.payment_id ?? null);
      const paymentRowId = getSafeString(payment.id);
      const matchingSubscription = businessSubscriptions.find((subscription) => {
        const subscriptionPaymentId = getSafeString(subscription.portone_payment_id);
        const subscriptionMenuSiteId = getSafeString(subscription.menu_site_id);
        const menuSiteId = getSafeString(menuSite?.id ?? order?.menu_site_id);
        const productMatches = productKey ? subscription.product_key === productKey : true;

        if (paymentId && subscriptionPaymentId && paymentId === subscriptionPaymentId) return true;
        return Boolean(menuSiteId && subscriptionMenuSiteId === menuSiteId && productMatches);
      });
      const refundRequest =
        (paymentRowId ? refundRequestByPaymentRowId.get(paymentRowId) : undefined) ??
        (paymentId ? refundRequestByPortonePaymentId.get(paymentId) : undefined) ??
        (matchingSubscription?.id ? refundRequestBySubscriptionId.get(matchingSubscription.id) : undefined) ??
        null;
      const resolvedMenuSite =
        menuSite ??
        (refundRequest?.menu_site_id ? siteById.get(refundRequest.menu_site_id) : undefined) ??
        (matchingSubscription?.menu_site_id ? siteById.get(matchingSubscription.menu_site_id) : undefined);
      const currentEntitlement = resolvedMenuSite?.id ? entitlementByMenuSiteId.get(resolvedMenuSite.id) : undefined;
      const entitlement = resolvedMenuSite?.id
        ? (serviceEntitlements ?? []).find((serviceEntitlement) => {
            if (serviceEntitlement.menu_site_id !== resolvedMenuSite.id) return false;
            if (matchingSubscription?.id && serviceEntitlement.subscription_id === matchingSubscription.id) return true;
            return Boolean(productKey && serviceEntitlement.product_key === productKey);
          }) ?? currentEntitlement
        : undefined;
      const currentSubscriptionForMenu = resolvedMenuSite?.id
        ? businessSubscriptions.find((subscription) => subscription.menu_site_id === resolvedMenuSite.id)
        : null;
      const lifecycleEntitlement = currentEntitlement ?? entitlement;
      const lifecycleSubscription = currentSubscriptionForMenu ?? matchingSubscription;
      const currentLifecycle = resolveServiceLifecycle({
        entitlement: lifecycleEntitlement,
        subscription: lifecycleSubscription,
        menuSite: resolvedMenuSite,
      });
      const billingCycle = entitlement?.billing_cycle ?? matchingSubscription?.billing_cycle ?? null;
      const billingMethod = getBillingHistoryMethod(productKey, billingCycle);
      const serviceType = getBillingHistoryServiceType(productKey, resolvedMenuSite?.template_key ?? null);
      const pgLabel = matchingSubscription ? "NHN KCP 카드 정기결제" : "PortOne 일반 결제";
      const amount = payment.amount ?? order?.total_amount ?? matchingSubscription?.amount ?? null;
      const status = payment.status ?? order?.status ?? null;
      const subscriptionPeriodEnd = matchingSubscription?.current_period_end ?? matchingSubscription?.next_billing_at ?? entitlement?.access_expires_at ?? null;
      const paymentStatusFromRefund = getBillingPaymentStatusFromRefund(refundRequest);
      const paymentStatusBucket = paymentStatusFromRefund?.bucket ?? getPaymentStatusBucket(status);
      const paymentStatusLabel = paymentStatusFromRefund?.label ?? getPaymentStatusLabel(status);
      const paymentStatusTone = paymentStatusFromRefund?.tone ?? getPaymentStatusTone(status);
      const activeSubscriptionForMenu = resolvedMenuSite?.id
        ? businessSubscriptions.find((subscription) =>
            subscription.menu_site_id === resolvedMenuSite.id
            && getServiceItemHasActiveSubscription(subscription)
          )
        : null;
      const activeEntitlementForMenu = resolvedMenuSite?.id
        ? (serviceEntitlements ?? []).find((serviceEntitlement) =>
            serviceEntitlement.menu_site_id === resolvedMenuSite.id
            && getServiceItemHasActiveEntitlement(serviceEntitlement)
          )
        : null;
      const hasActiveSubscriptionForMenu = Boolean(activeSubscriptionForMenu);
      const hasNewerActiveServiceForRefundedMenu =
        refundRequest?.status === "completed" &&
        currentLifecycle.hasCurrentAccess;
      const serviceStatus = getBillingServiceStatus({
        refundRequest,
        subscription: lifecycleSubscription,
        entitlement: lifecycleEntitlement,
        menuSite: resolvedMenuSite,
        hasNewerActiveService: hasNewerActiveServiceForRefundedMenu,
      });
      const retentionEndDate = lifecycleEntitlement?.data_retention_until ?? lifecycleEntitlement?.deleted_scheduled_at ?? null;
      const restoreSubscription = getRestoreSubscriptionCta({
        serviceType,
        serviceStatusBucket: serviceStatus.bucket,
        menuSite: resolvedMenuSite,
        retentionEndDate,
        hasActiveSubscription: hasActiveSubscriptionForMenu,
      });
      const renewalLabel = serviceStatus.bucket === "restored"
        ? "복구 완료일"
        : serviceStatus.bucket === "archived" || serviceStatus.bucket === "unrecoverable"
        ? "보관 만료일"
        : billingMethod === "one_time" || billingMethod === "trial"
          ? "이용 만료일"
          : "다음 결제 예정일";
      const renewalDate = serviceStatus.bucket === "restored"
        ? activeSubscriptionForMenu?.current_period_start ?? activeEntitlementForMenu?.access_starts_at ?? null
        : serviceStatus.bucket === "archived" || serviceStatus.bucket === "unrecoverable"
        ? retentionEndDate ?? lifecycleSubscription?.current_period_end ?? lifecycleSubscription?.next_billing_at ?? lifecycleEntitlement?.access_expires_at ?? subscriptionPeriodEnd
        : billingMethod === "one_time" || billingMethod === "trial"
          ? entitlement?.access_expires_at ?? matchingSubscription?.current_period_end ?? null
          : matchingSubscription?.next_billing_at ?? matchingSubscription?.current_period_end ?? entitlement?.access_expires_at ?? null;
      const refundAmount = refundRequest?.final_refund_amount ?? refundRequest?.estimated_refund_amount ?? null;
      // Refund breakdown for the detail popup: shown only when the saved quote is the amount actually refunded.
      const refundFee = refundRequest?.metadata?.midterm_cancellation_fee_amount;
      const refundUsed = refundRequest?.monthly_basis_used_amount;
      const refundMatchesQuote = typeof refundAmount === "number" && refundAmount === refundRequest?.estimated_refund_amount;
      const refundFeeAmount = refundMatchesQuote && typeof refundFee === "number" && Number.isFinite(refundFee) && refundFee >= 0 ? refundFee : null;
      const refundUsedAmount = refundFeeAmount !== null && typeof refundUsed === "number" && typeof amount === "number" && amount - refundUsed - refundFeeAmount === refundAmount ? refundUsed : null;
      const supportMessage = paymentStatusFromRefund?.message ?? serviceStatus.message;

      return {
        id: getSafeString(payment.id) || paymentId || `${productKey ?? "payment"}-${payment.created_at ?? "unknown"}`,
        productName: productKey ? getProductLabel(productKey) : getServiceName(entitlement?.plan_type ?? matchingSubscription?.plan_type ?? null, billingCycle, productKey, resolvedMenuSite?.template_key),
        productKey: getSafeString(productKey),
        serviceType,
        serviceTypeLabel: getBillingHistoryServiceTypeLabel(serviceType),
        billingMethod,
        billingMethodLabel: getBillingHistoryMethodLabel(billingMethod),
        paymentMethod: pgLabel,
        paymentMethodLabel: pgLabel,
        statusBucket: paymentStatusBucket,
        statusLabel: paymentStatusLabel,
        statusTone: paymentStatusTone,
        serviceStatusBucket: serviceStatus.bucket,
        serviceStatusLabel: serviceStatus.label,
        serviceStatusTone: serviceStatus.tone,
        paymentStatusBucket,
        paymentStatusLabel,
        paymentStatusTone,
        paidAt: payment.created_at ?? order?.created_at ?? matchingSubscription?.last_paid_at ?? null,
        paidAtLabel: formatDateTime(payment.created_at ?? order?.created_at ?? matchingSubscription?.last_paid_at ?? null),
        amountLabel: typeof amount === "number" ? formatKrw(amount) : "-",
        originalAmountLabel: typeof amount === "number" ? formatKrw(amount) : "-",
        refundAmountLabel: typeof refundAmount === "number" ? formatKrw(refundAmount) : null,
        refundUsedAmountLabel: refundUsedAmount !== null ? formatKrw(refundUsedAmount) : null,
        refundFeeAmountLabel: refundFeeAmount !== null ? formatKrw(refundFeeAmount) : null,
        pgLabel,
        paymentIdLabel: paymentId || "결제번호 확인 필요",
        receiptUrl: getPaymentReceiptUrl(payment, order),
        menuName: resolvedMenuSite?.name ?? null,
        menuSlug: resolvedMenuSite?.slug ?? null,
        menuPath: formatPublicMenuPath(resolvedMenuSite?.slug),
        renewalLabel,
        renewalDateLabel: formatDate(renewalDate),
        supportMessage,
        restoreSubscription,
        subscriptionManagement: matchingSubscription?.id && (billingMethod === "monthly" || billingMethod === "yearly")
          ? getSubscriptionManagement({ subscription: { ...matchingSubscription, id: matchingSubscription.id }, menuSite: resolvedMenuSite, entitlement, serviceStatus, periodEnd: subscriptionPeriodEnd, billingMethod })
          : null,
      };
    });
  // 무료체험은 첫 결제 전이라 결제 줄이 없다. 결제 줄로 관리할 수 없는 구독은 따로 한 줄씩 보여,
  // 이용 중이면 해지하고 보관 중이면 재구독할 수 있게 한다 (2027-01-02).
  const managedSubscriptionIds = new Set(billingHistoryEntries.map(entry => entry.subscriptionManagement?.subscriptionId));
  const restorableMenuIds = new Set(billingHistoryEntries.map(entry => entry.restoreSubscription?.menuSiteId));
  const unpaidSubscriptionEntries: UnpaidSubscriptionEntry[] = businessSubscriptions.flatMap(subscription => {
    const { id, billing_cycle: billingCycle } = subscription;
    if (!id || managedSubscriptionIds.has(id) || (billingCycle !== "monthly" && billingCycle !== "yearly")) return [];
    const menuSite = subscription.menu_site_id ? siteById.get(subscription.menu_site_id) : undefined;
    const entitlement = (serviceEntitlements ?? []).find(item => item.subscription_id === id) ?? (menuSite?.id ? entitlementByMenuSiteId.get(menuSite.id) : undefined);
    const serviceStatus = getBillingServiceStatus({ refundRequest: null, subscription, entitlement, menuSite });
    const active = subscription.status === "active";
    const restoreSubscription = active || !menuSite?.id || restorableMenuIds.has(menuSite.id) ? null : getRestoreSubscriptionCta({
      serviceType: getBillingHistoryServiceType(subscription.product_key, menuSite.template_key),
      serviceStatusBucket: serviceStatus.bucket,
      menuSite,
      retentionEndDate: entitlement?.data_retention_until ?? entitlement?.deleted_scheduled_at ?? null,
      hasActiveSubscription: businessSubscriptions.some(item => item.menu_site_id === menuSite.id && getServiceItemHasActiveSubscription(item)),
    });
    if (!active && !restoreSubscription) return [];
    if (restoreSubscription) restorableMenuIds.add(restoreSubscription.menuSiteId);
    const canceled = serviceStatus.bucket === "cancel_scheduled";
    const freeTrial = isActiveBusinessFreeTrial(subscription) && (canceled || (serviceStatus.bucket === "active" && serviceStatus.tone === "success"));
    const periodEnd = subscription.current_period_end ?? subscription.next_billing_at;
    const subscriptionManagement = getSubscriptionManagement({ subscription: { ...subscription, id }, menuSite, entitlement, serviceStatus, periodEnd, billingMethod: billingCycle, freeTrial });
    return [{
      id,
      productName: subscriptionManagement.productName,
      menuName: menuSite?.name ?? null,
      menuPath: formatPublicMenuPath(menuSite?.slug),
      amountLabel: subscriptionManagement.amountLabel,
      dateLabel: freeTrial && !canceled ? "첫 결제 전" : "결제 없음",
      methodLabel: freeTrial ? "30일 무료 체험" : subscriptionManagement.billingCycleLabel,
      statusLabel: freeTrial && !canceled ? "무료 체험 중" : serviceStatus.label,
      statusTone: serviceStatus.tone,
      message: !freeTrial ? serviceStatus.message
        : canceled ? `첫 결제는 진행되지 않아요. ${formatDate(periodEnd)}까지 그대로 쓸 수 있어요.`
        : `첫 결제 예정일은 ${formatDate(subscription.next_billing_at)}이에요. 그 전에 해지하면 결제되지 않아요.`,
      restoreSubscription,
      subscriptionManagement: active ? subscriptionManagement : null,
    }];
  });
  function getLatestPaymentForService({
    menuSiteId,
    productKey,
  }: {
    menuSiteId?: string | null;
    productKey?: string | null;
  }) {
    return paymentHistory.find(({ productKey: paymentProductKey, menuSite }) => {
      const productMatches = productKey ? paymentProductKey === productKey : true;
      const menuMatches = menuSiteId ? menuSite?.id === menuSiteId : true;
      return productMatches && menuMatches;
    });
  }

  function buildMenuCardViewModel(site: MenuSite) {
    const siteId = getSafeString(site.id);
    const slug = getSafeString(site.slug);
    const publicPath = formatPublicMenuPath(slug);
    const settings = getMenuSiteSettings(site.settings);
    const entitlement = siteId ? entitlementByMenuSiteId.get(siteId) : undefined;
    const trialDisplayInfo = getTrialDisplayInfo(settings, entitlement);
    const planType = trialDisplayInfo?.planType ?? "";
    const billingType = trialDisplayInfo?.billingType ?? "";
    const billingCycle = trialDisplayInfo?.billingCycle ?? "";
    const entitlementStatus = trialDisplayInfo?.status ?? "";
    const isPersonalTrial = planType === "personal_trial" || planType === "personal_trial_basic_1month";
    const isBusinessService = planType === "business_basic" || planType === "business_display";
    const isOneTimeBusinessService = isBusinessService && billingType === "one_time" && billingCycle !== "yearly";
    const activeBusinessSubscription = siteId
      ? businessSubscriptions.find((subscription) =>
          subscription.status === "active" &&
          (subscription.menu_site_id === siteId || Boolean(entitlement?.subscription_id && subscription.id === entitlement.subscription_id))
        )
      : undefined;
    const anyBusinessSubscription = siteId
      ? businessSubscriptions.find((subscription) =>
          subscription.menu_site_id === siteId || Boolean(entitlement?.subscription_id && subscription.id === entitlement.subscription_id)
        )
      : undefined;
    const lifecycle = resolveServiceLifecycle({
      entitlement,
      subscription: activeBusinessSubscription ?? anyBusinessSubscription,
      menuSite: site,
    });
    const lifecycleSubscription = activeBusinessSubscription ?? anyBusinessSubscription;
    const isRenewalProcessing = lifecycle.isRenewalProcessing && lifecycle.hasCurrentAccess;
    const cancelAtPeriodEnd = Boolean(activeBusinessSubscription?.cancel_at_period_end);
    const isPublished = site.status === "published";
    const isMenuArchived = site.status === "archived";
    const accessExpiresAt = trialDisplayInfo?.accessExpiresAt ?? "";
    const dataRetentionUntil = trialDisplayInfo?.dataRetentionUntil ?? "";
    const daysUntilExpiry = accessExpiresAt ? getRemainingDaysUntilKst(accessExpiresAt) : null;
    const paymentIssueRetentionUntil = lifecycle.isPaymentGraceExpired && lifecycleSubscription?.renewal_grace_ends_at
      ? getPaymentIssueDataRetentionUntil(lifecycleSubscription.renewal_grace_ends_at) ?? ""
      : "";
    const retentionEndDate = dataRetentionUntil || trialDisplayInfo?.deletedScheduledAt || paymentIssueRetentionUntil;
    const retentionDdayInfo = getRetentionDdayInfo(retentionEndDate);
    const daysUntilRetentionEnds = retentionEndDate ? getRemainingDaysUntilKst(retentionEndDate) : null;
    const isRetentionActive = typeof daysUntilRetentionEnds === "number" && daysUntilRetentionEnds >= 0;
    const isRetentionDue = typeof daysUntilRetentionEnds === "number" && daysUntilRetentionEnds < 0;
    const isRecoveryWindowOpen = isRetentionActive;
    const isTrialPendingDelete = (entitlementStatus === "pending_delete" && !isRecoveryWindowOpen) || isRetentionDue;
    const isAccessExpired = typeof daysUntilExpiry === "number" && daysUntilExpiry < 0;
    const isAccessExpiryCoveredByRenewal = lifecycle.isRenewalProcessing || lifecycle.isPaymentGraceActive;
    const isTrialExpired = isTrialPendingDelete
      || entitlementStatus === "expired"
      || (isAccessExpired && !isAccessExpiryCoveredByRenewal);
    const hasActiveEntitlement = entitlementStatus === "active";
    const hasInactiveEntitlement = ["expired", "archived", "pending_delete"].includes(entitlementStatus);
    const hasPaymentIssue = lifecycle.hasPaymentIssue;
    const hasValidBusinessWindow =
      !isBusinessService ||
      lifecycle.hasCurrentAccess;
    const isAccessRestricted = isMenuArchived || !hasActiveEntitlement || hasInactiveEntitlement || isTrialExpired || !hasValidBusinessWindow;
    const canOpenPublicPage = isPublished && Boolean(slug) && !isAccessRestricted && !hasPaymentIssue;
    const canOwnerPreview = Boolean(siteId) && (!isAccessRestricted || isRecoveryWindowOpen || lifecycle.isRenewalOverdue);
    const canUseMenuActions = Boolean(siteId) && !isAccessRestricted && !hasPaymentIssue && !isTrialPendingDelete;
    const isCancelScheduledActive = lifecycle.isCancelScheduled && lifecycle.hasCurrentAccess;
    const isCancelScheduledEnded = isPastCancelScheduledSubscription(activeBusinessSubscription ?? anyBusinessSubscription, accessExpiresAt);
    const isRecoveryUnavailable = isAccessRestricted && !isRecoveryWindowOpen;
    const isAdminArchived = (isMenuArchived || entitlementStatus === "archived") && !hasPaymentIssue && !isCancelScheduledEnded && !(isPersonalTrial && isTrialExpired);
    const archivedDisplayState = isRenewalProcessing || lifecycle.isRenewalOverdue || lifecycle.isPaymentGraceActive
      ? null
      : getArchivedDisplayState({
          isRetentionDue: isTrialPendingDelete || isRetentionDue || isRecoveryUnavailable,
          hasPaymentIssue,
          isCancelScheduledEnded,
          isTrialEnded: isPersonalTrial && isTrialExpired,
          isAdminArchived,
          isAccessRestricted,
          siteId,
          ddayInfo: retentionDdayInfo,
        });
    const isRetentionEnded = isTrialPendingDelete || (retentionEndDate ? daysUntilRetentionEnds !== null && daysUntilRetentionEnds < 0 : false);
    const service = getMenuService({
      productKey: entitlement?.product_key ?? activeBusinessSubscription?.product_key ?? anyBusinessSubscription?.product_key ?? null,
      planType: planType || activeBusinessSubscription?.plan_type || anyBusinessSubscription?.plan_type || null,
      templateKey: site.template_key,
    });
    const section = resolveMenuCardSection({ site, entitlement, subscriptions: businessSubscriptions });
    const visibility = section === "active" ? getMenuCardVisibility(site.status, site.published_at, canOpenPublicPage) : null;
    const unavailableActionReason = lifecycle.isRenewalOverdue
      ? "자동 갱신 상태를 확인하는 동안에는 사용할 수 없어요. 추가 결제 없이 구독/결제 내역을 확인해 주세요."
      : isTrialPendingDelete
      ? "복구 가능 기간이 종료되어 사용할 수 없어요."
      : section === "deleted"
        ? "종료된 메뉴판은 사용할 수 없어요."
        : isAccessRestricted || hasPaymentIssue
        ? "보관 중에는 사용할 수 없어요. 보관 기간 안에 재구독하면 다시 사용할 수 있어요."
        : "현재 상태에서는 사용할 수 없어요.";
    const unpublishedActionReason = "메뉴판을 공개하면 사용할 수 있어요.";
    const noMenuSiteReason = "메뉴판 정보를 확인할 수 없어 사용할 수 없어요.";
    const isBusinessFreeTrial = isActiveBusinessFreeTrial(activeBusinessSubscription);
    let accessLabel: string | null = null;
    if (lifecycle.isPaymentGraceActive) {
      accessLabel = lifecycleSubscription?.renewal_failure_kind === "technical_unknown"
        || lifecycleSubscription?.renewal_failure_kind === "persistence"
        ? "결제 상태 확인 중"
        : "결제수단 확인 필요";
    } else if (isRenewalProcessing) accessLabel = "갱신 처리 중";
    else if (lifecycle.isRenewalOverdue) accessLabel = "갱신 확인 필요";
    else if (isCancelScheduledActive) accessLabel = "해지 예약";
    else if (archivedDisplayState) accessLabel = archivedDisplayState.label;
    else if (isPersonalTrial && !isTrialExpired) accessLabel = "체험 중";
    else if (section === "active" && isBusinessFreeTrial) accessLabel = "30일 무료 체험";

    const periodEnd = lifecycleSubscription?.current_period_end ?? lifecycleSubscription?.next_billing_at ?? entitlement?.access_expires_at ?? null;
    const billingDates: Array<{ label: string; value: string }> = [];
    let primaryMessage = "";

    if (lifecycle.isPaymentGraceActive) {
      primaryMessage = lifecycleSubscription?.renewal_failure_kind === "technical_unknown"
        || lifecycleSubscription?.renewal_failure_kind === "persistence"
        ? `${formatDate(lifecycleSubscription?.renewal_grace_ends_at ?? null)}까지 서비스는 계속 이용할 수 있어요. 추가 결제 없이 확인 결과를 기다려 주세요.`
        : `${formatDate(lifecycleSubscription?.renewal_grace_ends_at ?? null)}까지 편집과 공개를 계속 이용할 수 있어요. 등록된 결제수단을 확인해 주세요.`;
    } else if (isRenewalProcessing) {
      primaryMessage = "자동 결제를 처리 중이에요. 편집과 공개는 계속 이용할 수 있어요.";
    } else if (lifecycle.isRenewalOverdue) {
      primaryMessage = "자동 갱신 처리가 지연되고 있어요. 추가 결제나 재구독 없이 구독/결제 내역에서 상태를 확인해 주세요.";
    } else if (archivedDisplayState && !isCancelScheduledActive) {
      primaryMessage = archivedDisplayState.message;
      if (retentionEndDate && section === "deleted") {
        billingDates.push({ label: "보관 종료일", value: formatDate(retentionEndDate) });
      } else if (!retentionEndDate && periodEnd) {
        billingDates.push({ label: "이용 종료일", value: formatDate(periodEnd) });
      }
    } else if (isOneTimeBusinessService && hasActiveEntitlement && !isAccessRestricted) {
      if (accessExpiresAt) {
        billingDates.push({ label: "이용 만료일", value: formatDate(accessExpiresAt) });
      }
    } else if (activeBusinessSubscription) {
      primaryMessage = isCancelScheduledActive
        ? "해지 예약된 메뉴판이에요. 이용 종료일까지 편집과 공개가 가능해요."
        : isBusinessFreeTrial
          ? "30일 무료체험으로 이용 중이에요. 종료일에 첫 월결제가 진행돼요."
          : "";
      if (cancelAtPeriodEnd && periodEnd) {
        billingDates.push({ label: "이용 종료 예정일", value: formatDate(periodEnd) });
      } else if (isBusinessFreeTrial && activeBusinessSubscription.next_billing_at) {
        billingDates.push({ label: "첫 결제 예정일", value: formatDate(activeBusinessSubscription.next_billing_at) });
      } else if (!activeBusinessSubscription.next_billing_at && periodEnd) {
        billingDates.push({ label: "이용 기간 종료일", value: formatDate(periodEnd) });
      }
    } else if (isPersonalTrial && !isTrialExpired) {
      primaryMessage = "무료 체험으로 이용 중이에요.";
      if (accessExpiresAt) {
        billingDates.push({ label: "체험 종료일", value: formatDate(accessExpiresAt) });
      }
    } else if (isTrialExpired) {
      primaryMessage = isRetentionEnded
        ? "보관 기간이 종료되어 복구할 수 없어요."
        : trialDisplayInfo?.source === "service_entitlements" && dataRetentionUntil && isRetentionActive
          ? "이용 기간이 종료되어 보관 중이에요. 보관 기간 안에 다시 구독하면 기존 메뉴판을 이어서 사용할 수 있어요."
          : isPersonalTrial
            ? "무료 체험 기간이 종료되어 편집과 공개가 제한돼요."
            : "이용 기간이 종료되어 공개와 편집이 제한됐어요.";
      if (trialDisplayInfo?.source === "service_entitlements" && dataRetentionUntil) {
        billingDates.push({ label: "보관 종료일", value: formatDate(dataRetentionUntil) });
      } else if (accessExpiresAt) {
        billingDates.push({ label: "이용 종료일", value: formatDate(accessExpiresAt) });
      }
    } else {
      primaryMessage = hasPaymentIssue
        ? "자동 결제가 완료되지 않았어요. 결제 확인 후 다시 이용할 수 있어요."
        : isAccessRestricted
          ? isCancelScheduledEnded
            ? "해지 예약에 따라 이용이 종료됐어요. 보관 기간 안에 재구독하면 기존 링크와 QR을 다시 사용할 수 있어요."
            : "보관 기간 동안 미리보기만 가능하며, 재구독하면 기존 메뉴판을 복구할 수 있어요."
          : "";
      if (trialDisplayInfo?.source === "service_entitlements" && dataRetentionUntil && isAccessRestricted) {
        billingDates.push({ label: "보관 종료일", value: formatDate(dataRetentionUntil) });
      } else if (accessExpiresAt) {
        billingDates.push({ label: "이용 기간 종료일", value: formatDate(accessExpiresAt) });
      } else if (entitlement?.expired_at) {
        billingDates.push({ label: "이용 종료일", value: formatDate(entitlement.expired_at) });
      }
    }

    const accessChipLabel = isCancelScheduledActive && periodEnd
      ? `해지 예약 · ${formatMonthDay(periodEnd)} 종료`
      : accessLabel;

    return {
      key: siteId || `${slug || "menu-site"}-${site.created_at ?? "unknown"}`,
      section,
      siteId,
      accessChipLabel,
      title: getSafeString(site.name) || "이름 없는 메뉴판",
      slug,
      publicPath,
      template: getTemplateByKey(site.template_key),
      design: getSavedMenuDesign(site.template_key, site.settings),
      service,
      visibility,
      accessLabel,
      primaryMessage,
      billingDates,
      recoveryDeadlineLabel: section === "holding" ? formatDate(retentionEndDate) : null,
      isAccessRestricted,
      isTrialPendingDelete,
      isPersonalTrial,
      actions: {
        canEdit: canUseMenuActions,
        canManageTables:
          Boolean(siteId)
          && isTableManagementRuntimeEnabledForSite(siteId)
          && planType === "business_basic"
          && isTemplateSupportedForService(site.template_key, "basic")
          && canUseMenuActions,
        canManageOrders: Boolean(siteId) && planType === "business_basic" && canUseMenuActions && isTemplateSupportedForService(site.template_key, "basic") && isOrderDashboardRuntimeEnabledForSite(siteId),
        canViewSales: Boolean(siteId) && planType === "business_basic" && canUseMenuActions && isTemplateSupportedForService(site.template_key, "basic") && isOrderDashboardRuntimeEnabledForSite(siteId),
        canManageCalls: Boolean(siteId) && planType === "business_basic" && canUseMenuActions && isTemplateSupportedForService(site.template_key, "basic") && isCallRuntimeEnabledForSite(siteId),
        canOwnerPreview,
        canViewPublic: canOpenPublicPage,
        canManageQr: Boolean(siteId) && canOpenPublicPage,
        editDisabledReason: canUseMenuActions ? null : siteId ? unavailableActionReason : noMenuSiteReason,
        previewDisabledReason: canOwnerPreview ? null : siteId ? unavailableActionReason : noMenuSiteReason,
        publicDisabledReason: canOpenPublicPage
          ? null
          : !slug
            ? "공개 주소가 없어 사용할 수 없어요."
            : !isPublished && !isAccessRestricted && !hasPaymentIssue
              ? unpublishedActionReason
              : unavailableActionReason,
        qrDisabledReason: canOpenPublicPage
          ? null
          : !slug
            ? "공개 주소가 없어 QR을 만들 수 없어요."
            : !isPublished && !isAccessRestricted && !hasPaymentIssue
              ? "메뉴판을 공개한 뒤 대표 QR을 다운로드할 수 있어요."
              : unavailableActionReason,
      },
      subscription: activeBusinessSubscription,
      entitlement,
      billingCycle,
      periodEnd,
    };
  }

  const menuCardViewModels = sites.map(buildMenuCardViewModel);
  const staffMenuCardViewModels = staffMenuSites.map((site) => {
    const publicPath = formatPublicMenuPath(site.slug);
    const hasPermission = (permission: Parameters<typeof hasMenuSitePermission>[1]) => site.permissions.includes(permission);
    const canViewPublic = site.status === "published" && Boolean(site.slug);
    const canEdit = hasPermission("menu.edit");
    const canPublish = hasPermission("menu.publish");
    const canUseAi = hasPermission("ai.use");
    const canManageQr = hasPermission("qr.manage");
    const canManageTables = isTableManagementRuntimeEnabledForSite(site.menuSiteId)
      && isTemplateSupportedForService(site.templateKey, "basic")
      && hasPermission("table.manage");
    const canManageOrders = isOrderDashboardRuntimeEnabledForSite(site.menuSiteId)
      && hasPermission("order.read");
    const canViewSales = isOrderDashboardRuntimeEnabledForSite(site.menuSiteId)
      && hasPermission("sales.read");
    const canManageCalls = isCallRuntimeEnabledForSite(site.menuSiteId)
      && hasPermission("call.manage");
    const permissionSummary = [
      "미리보기",
      canEdit ? "메뉴 편집" : null,
      canPublish ? "공개 관리" : null,
      canUseAi ? "AI 도우미" : null,
      canManageQr ? "QR 다운로드" : null,
      canManageTables ? "테이블 관리" : null,
      canManageOrders ? "주문관리" : null,
      canViewSales ? "매출 요약" : null,
      canManageCalls ? "호출관리" : null,
    ].filter((value): value is string => Boolean(value)).join(" · ");
    return {
      key: `staff-${site.menuSiteId}`,
      siteId: site.menuSiteId,
      title: site.name || "이름 없는 메뉴판",
      publicPath,
      template: getTemplateByKey(site.templateKey),
      design: getSavedMenuDesign(site.templateKey, {menu_design_id: site.designId}),
      service: getMenuService({ templateKey: site.templateKey }),
      visibility: getMenuCardVisibility(site.status, site.publishedAt, canViewPublic),
      roleLabel: MENU_SITE_MEMBER_ROLE_LABELS[site.memberRole],
      canEdit,
      canManageQr: canManageQr && site.status === "published" && Boolean(site.slug),
      qrDisabledReason: !canManageQr
        ? "현재 직원 역할에는 QR 다운로드 권한이 없어요."
        : site.status !== "published" || !site.slug
          ? "메뉴판을 공개한 뒤 대표 QR을 다운로드할 수 있어요."
          : null,
      canManageTables,
      canManageOrders,
      canViewSales,
      canManageCalls,
      canViewPublic,
      permissionSummary,
    };
  });
  const activeMenuCards = menuCardViewModels.filter((card) => card.section === "active");
  const holdingMenuCards = menuCardViewModels.filter((card) => card.section === "holding");
  const visibleMenuCards = activeMenuTab === "active"
    ? activeMenuCards
    : holdingMenuCards;
  const activeMenuCardCount = activeMenuCards.length + staffMenuCardViewModels.length;
  const totalMenuCardCount = activeMenuCardCount + holdingMenuCards.length;
  const canShowOwnerCommerce = !isStaffOnlyAccount;
  const activeNavigationKey: MypageNavigationKey = activeTab;
  const billingTabs = (
    <AmSegTabs label="구독/결제 내역 탭" items={[
      { label: "결제내역", href: "/mypage?tab=payments&billingTab=history", active: activeBillingTab === "history", disabledReason: canShowOwnerCommerce ? undefined : "구독과 결제 내역은 사장 계정에서 관리해요." },
      { label: "AI 크레딧", href: "/mypage?tab=payments&billingTab=ai-credits", active: activeBillingTab === "ai-credits", disabledReason: canShowOwnerCommerce ? undefined : "AI 충전·사용내역은 사장 계정에서 관리해요." },
      { label: "알림톡", href: "/mypage?tab=payments&billingTab=alimtalk", active: activeBillingTab === "alimtalk" },
    ]} />
  );
  const accountStaffCount = canShowOwnerCommerce && isStaffManagementAvailable() && !menuSitesError
    ? menuSiteIds.length === 0
      ? 0
      : accountStaffMembershipsResult?.data
        ? new Set(accountStaffMembershipsResult.data.map(({ user_id }) => user_id)).size
        : undefined
    : undefined;
  const pageTitle = { menus: "내 메뉴판", payments: "구독/결제 내역", inquiries: "문의 내역", notifications: "알림 내역", favorites: "좋아요한 템플릿", account: "계정 정보" }[activeTab];
  function menuBillingHref(publicPath: string, title: string) {
    return `/mypage?${new URLSearchParams({ tab: "payments", billingTab: "history", billingQuery: publicPath.startsWith("/menu/") ? publicPath : title })}`;
  }

  function renderActionButton({ label, accessibleLabel = label, href, enabled, disabledReason, primary = false, newWindow = false, icon }: {
    label: string; href: string | null; enabled: boolean; disabledReason?: string | null;
    accessibleLabel?: string; primary?: boolean; newWindow?: boolean; icon: React.ReactNode;
  }) {
    const content = <>{icon}<span>{label}</span></>;
    if (enabled && href) return (
      
        <Link className={amButtonClass({ variant: primary ? "primary" : "outline", block: true })} href={href} aria-label={accessibleLabel === label ? undefined : accessibleLabel} target={newWindow ? "_blank" : undefined} rel={newWindow ? "noopener noreferrer" : undefined}>{content}</Link>
      
    );
    const reason = disabledReason ?? "현재 상태에서는 사용할 수 없어요.";
    return <AmButton block disabled title={reason} aria-label={`${accessibleLabel} 비활성화: ${reason}`}>{content}</AmButton>;
  }

  function getMenuConnectionSummary(siteId: string | null, connections: MenuConnection[]) {
    if (!siteId) return null;
    const incoming = connections.find(({ target }) => target.id === siteId);
    if (incoming) return `원본: ${incoming.source.name}`;
    const outgoingCount = connections.filter(({ source }) => source.id === siteId).length;
    return outgoingCount > 0 ? `원본 메뉴판 · ${outgoingCount.toLocaleString("ko-KR")}곳 연결` : null;
  }

  function renderMenuThumbnail(siteId: string | null, title: string, fallback: React.ReactNode, canRefresh: boolean) {
    const entry = siteId ? menuThumbnailById.get(siteId) : undefined;
    const picture = entry?.thumbnail && supabaseUrl
      ? <AmMenuThumbnail thumbnail={entry.thumbnail} tone={entry.tone} label={`${title} 메뉴판 화면`}
        pictureUrl={path => `${supabaseUrl}/storage/v1/object/public/menu-images/${path}`} />
      : fallback;
    return <>{picture}{siteId && canRefresh && entry?.stale ? <MenuThumbnailRefresher menuId={siteId} /> : null}</>;
  }

  function renderMenuCard(card: (typeof menuCardViewModels)[number]) {
    const connections = card.siteId ? menuConnectionsById.get(card.siteId) ?? [] : [];
    const meta = [card.service.label, getMenuConnectionSummary(card.siteId, connections)].filter(Boolean).join(" · ");
    const showAccessGuide = card.section === "active" && Boolean(card.accessChipLabel && card.primaryMessage);
    const staffPeople = card.section === "active" && card.siteId
      ? (menuStaffBySiteId.get(card.siteId) ?? []).map(person => ({ userId: person.userId, name: person.name, email: person.email, roleLabel: person.roleLabel, changes: describeMenuSiteStaffPermissionChanges(person.role, person.permissions) }))
      : [];
    return <MenuSummaryCard key={card.key} cardKey={card.key} name={card.title} meta={meta} lifecycle={card.section}
      thumbnail={renderMenuThumbnail(card.siteId, card.title, <TemplateThumbnail template={card.template} design={card.design} />, card.section === "active")}
      titleAction={card.siteId && menuConnectionsAvailable && connections.length ? (
        <MenuConnectionDialog menu={ownedMenuChoices.get(card.siteId) ?? { id: card.siteId, name: card.title, meta: card.service.label }} connections={connections} />
      ) : undefined}
      people={staffPeople.length ? <AvatarStack people={staffPeople} label="이 메뉴판의 직원" href="/mypage/staff" /> : undefined}
      chips={<>
        {card.section === "active" ? <Badge>{card.visibility ? MENU_CARD_VISIBILITY_LABELS[card.visibility] : "공개 상태 확인 필요"}</Badge> : null}
        {card.accessChipLabel ? <Badge>{card.accessChipLabel}</Badge> : null}
        {showAccessGuide ? <InfoTooltip label={`${card.accessChipLabel} 안내`}><p>{card.primaryMessage}</p></InfoTooltip> : null}
      </>}
      status={card.section === "deleted" ? card.primaryMessage || undefined : undefined}
      billingAction={card.recoveryDeadlineLabel ? (
        <MenuRecoveryGuide menuName={card.title} deadlineLabel={card.recoveryDeadlineLabel} message={card.primaryMessage}
          billingHref={menuBillingHref(card.publicPath, card.title)} />
      ) : card.section === "deleted" ? (
        <Link href={menuBillingHref(card.publicPath, card.title)} className="am-btn">결제내역</Link>
      ) : undefined}
      primaryAction={card.section === "active" ? renderActionButton({ label: "편집하기", href: card.siteId ? `/mypage/menus/${card.siteId}/edit` : null, enabled: card.actions.canEdit, disabledReason: card.actions.editDisabledReason, primary: true, icon: <EditIcon /> }) : undefined}
      secondaryActions={card.section === "deleted" ? undefined : <>
        {renderActionButton({ label: "미리보기", href: card.siteId ? `/mypage/menus/${card.siteId}/preview` : null, enabled: card.actions.canOwnerPreview, disabledReason: card.actions.previewDisabledReason, newWindow: true, icon: <Eye aria-hidden="true" /> })}
        {card.section === "active" ? <>
          {renderActionButton({ label: "공개 메뉴판", accessibleLabel: "공개 메뉴판 보기", href: card.publicPath, enabled: card.actions.canViewPublic, disabledReason: card.actions.publicDisabledReason, newWindow: true, icon: <Globe aria-hidden="true" /> })}
          <MenuQrDownloadModal menuSiteId={card.siteId ?? ""} menuName={card.title} disabled={!card.siteId || !card.actions.canManageQr} disabledReason={card.actions.qrDisabledReason} />
        </> : null}
      </>} />;
  }

  function renderStaffMenuCard(card: (typeof staffMenuCardViewModels)[number]) {
    return <MenuSummaryCard key={card.key} cardKey={card.key} name={card.title} meta={`${card.service.label} · ${card.roleLabel}로 참여`} lifecycle="active"
      thumbnail={renderMenuThumbnail(card.siteId, card.title, <TemplateThumbnail template={card.template} design={card.design} />, true)}
      chips={<Badge>{card.visibility ? MENU_CARD_VISIBILITY_LABELS[card.visibility] : "공개 상태 확인 필요"}</Badge>}
      details={[{ label: "사용 가능한 기능", value: card.permissionSummary }]}
      primaryAction={renderActionButton({ label: "메뉴 편집", href: `/mypage/menus/${card.siteId}/edit`, enabled: card.canEdit, disabledReason: "현재 직원 역할에는 메뉴 편집 권한이 없어요.", primary: true, icon: <EditIcon /> })}
      secondaryActions={<>
        {renderActionButton({ label: "미리보기", href: `/mypage/menus/${card.siteId}/preview`, enabled: true, newWindow: true, icon: <Eye aria-hidden="true" /> })}
        {renderActionButton({ label: "공개 메뉴판", accessibleLabel: "공개 메뉴판 보기", href: card.publicPath, enabled: card.canViewPublic, disabledReason: "현재 메뉴판이 공개되지 않아 손님용 페이지를 열 수 없어요.", newWindow: true, icon: <Globe aria-hidden="true" /> })}
        <MenuQrDownloadModal menuSiteId={card.siteId} menuName={card.title} disabled={!card.canManageQr} disabledReason={card.qrDisabledReason} />
      </>} />;
  }

  const identityProviders = getIdentityProviders(user.identities);
  const primaryProvider = getPrimaryProvider(user.app_metadata, identityProviders);
  const displayName = getMetadataString(user.user_metadata, ["display_name", "full_name", "name", "nickname"]);
  const accountName = resolveAccountName({ appMetadata: user.app_metadata, userMetadata: user.user_metadata, businessName: businessProfile?.business_name });
  const connectedAccounts = identityProviders.length > 0 ? identityProviders : [primaryProvider];
  const contactName = contactProfile?.contact_name?.trim() || displayName || businessProfile?.representative_name || "";
  const contactPhone = contactProfile?.contact_phone?.trim() || "";
  const notificationEmail = contactProfile?.notification_email?.trim() || user.email || "";
  const marketingAccepted = user.user_metadata?.marketing_accepted === true;
  const marketingConsentedAt = getMetadataString(user.user_metadata, ["marketing_consented_at"]);
  const marketingWithdrawnAt = getMetadataString(user.user_metadata, ["marketing_withdrawn_at"]);
  const hasActiveBusinessSubscriptionForDeletion = businessSubscriptions.some((subscription) =>
    subscription.status === "active"
      || subscription.status === "past_due"
      || subscription.status === "payment_failed"
      || subscription.status === "needs_action"
  );

  return (
    <>
      <OfficialSiteNavbar />
      <ActionFeedbackToast
        message={mypageNotice}
        tone={messageCode === "staff-invitation-accepted" ? "success" : "warning"}
      />
      <main className="site-management-scope site-account-page site-page-spacing-compact min-h-screen bg-white text-zinc-950" data-page-canvas={activeTab === "menus" || activeTab === "payments" || activeTab === "inquiries" || activeTab === "notifications" || activeTab === "favorites" || activeTab === "account" ? "muted" : undefined}>
        <AccountPageContent sidebar={<>
            {(
              <MypageAccountCard
                userId={user.id}
                avatarUrl={getAccountAvatarUrl(user.id, user.user_metadata)}
                name={accountName || "내 계정"}
                email={user.email}
                role={hasOwnedMenuSites ? "사장" : isStaffOnlyAccount ? "직원" : null}
                aiCredits={canShowOwnerCommerce ? accountAiCreditBalance?.totalRemainingCredits : undefined}
                staffCount={accountStaffCount}
              />
            )}
            <MypageNavigation
              active={activeNavigationKey}
              totalMenuCount={totalMenuCardCount}
              canShowOwnerCommerce={canShowOwnerCommerce}
              unreadNotificationCount={unreadNotificationCount}
            />
            <MypageSignOut />
          </>} title={pageTitle} actions={activeTab === "inquiries" ? <InquiryCreateDialog returnTo={inquiryReturnPath} defaultOpen={openInquiryComposer} /> : undefined}>
            {activeTab === "menus" ? (
              <section id="my-menus" className="site-stack-group scroll-mt-28">
                <MenuCardList key={activeMenuTab} allowVisibilityFilter={activeMenuTab === "active"}
                  tabs={<NavigationTabs label="메뉴판 이용 상태 필터" purpose="state" size="lg" items={[
                    { label: "이용 중", href: "/mypage?tab=menus&menuTab=active", active: activeMenuTab === "active", count: activeMenuCardCount },
                    { label: "복구 가능", href: "/mypage?tab=menus&menuTab=holding", active: activeMenuTab === "holding", count: holdingMenuCards.length, disabledReason: canShowOwnerCommerce ? undefined : "복구 가능한 메뉴판은 사장만 관리할 수 있어요." },
                  ]} />}
                  cards={[
                    ...(purchaseApplication && activeMenuTab === "active" ? [{
                      key: `application-${purchaseApplication.id}`,
                      title: purchaseApplication.menuName,
                      serviceCategory: getMenuService({ templateKey: purchaseApplication.templateKey }).category,
                      visibility: null,
                      content: <ApplicationCard application={purchaseApplication} payment={purchasePayment}
                        thumbnail={<TemplateThumbnail template={getTemplateByKey(purchaseApplication.templateKey)} design={getCatalogDesign(purchaseApplication.designId)} />} />,
                    }] : []),
                    ...visibleMenuCards.map(card => ({ key: card.key, title: card.title, serviceCategory: card.service.category, visibility: card.visibility, content: renderMenuCard(card) })),
                    ...(activeMenuTab === "active" ? staffMenuCardViewModels.map(card => ({ key: card.key, title: card.title, serviceCategory: card.service.category, visibility: card.visibility, content: renderStaffMenuCard(card) })) : []),
                  ]}
                  notices={<>
                    {purchaseApplicationError ? <ContentPanel as="aside" surface="notice" density="compact"><p className="type-body-sm" role="alert">신청 상태를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p></ContentPanel> : null}
                    {pendingStaffInvitation ? <ContentPanel as="aside" surface="notice" density="compact"><p className="type-body-sm">직원 초대가 와 있어요 · {pendingStaffInvitation.menuNames.join(", ") || "메뉴판"} <Link href="/staff/invitations/review">초대 확인하기</Link></p></ContentPanel> : null}
                    {mypageNotice && messageCode !== "staff-invitation-accepted" ? <ContentPanel as="aside" surface="notice" density="compact"><p className="type-body-sm">{mypageNotice}</p></ContentPanel> : null}
                    {menuSitesError ? <ContentPanel as="aside" surface="danger" density="compact"><p className="type-body-sm" role="alert">메뉴판 목록을 불러오지 못했어요: {menuSitesError.message}</p></ContentPanel> : null}
                    {shouldLoadMenuConnections && !menuConnectionsAvailable ? <ContentPanel as="aside" surface="notice" density="compact"><p className="type-body-sm" role="alert">메뉴판 연결 상태를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p></ContentPanel> : null}
                    {serviceEntitlementsError ? <ContentPanel as="aside" surface="notice" density="compact"><p className="type-body-sm">이용 상태 정보를 불러오지 못해 일부 메뉴판은 기존 저장값 기준으로 표시돼요: {serviceEntitlementsError.message}</p></ContentPanel> : null}
                    {staffMenuSitesError ? <ContentPanel as="aside" surface="notice" density="compact"><p className="type-body-sm">{staffMenuSitesError.message}</p></ContentPanel> : null}
                  </>}
                  description={activeMenuTab === "holding"
                    ? "복구 기한 안에는 미리보기와 재구독 복구를 이용할 수 있어요. 편집과 공개는 복구 후 사용할 수 있어요."
                    : undefined}
                  emptyState={<EmptyState headingLevel={2} icon={<PanelsTopLeft />} title={activeMenuTab === "active" ? "현재 이용 중인 메뉴판이 없어요" : "복구 가능한 메뉴판이 없어요"}
                    description={activeMenuTab === "active" ? "상품을 선택하고 신청을 완료하면 이곳에서 메뉴판을 편집하고 관리할 수 있어요." : "복구 기한 안의 메뉴판이 생기면 이곳에 표시돼요."} />}
                />
              </section>
            ) : null}

            {activeTab === "payments" ? (
              <section id="payment-history">
                <AmScope>
                {activeBillingTab === "history" ? null : billingTabs}

                {activeBillingTab === "alimtalk" ? <AccountAlimtalkSection /> : null}

                {paymentsErrors.length > 0 ? (
                  <AmNotice tone="warning">
                    {Array.from(new Set(paymentsErrors)).map((paymentsError) => (
                      <p key={paymentsError}>{paymentsError}</p>
                    ))}
                  </AmNotice>
                ) : null}

                {activeBillingTab === "history" ? (
                  <BillingHistoryPanel
                    tabs={billingTabs}
                    key={requestedBillingQuery}
                    initialQuery={requestedBillingQuery}
                    entries={billingHistoryEntries}
                    unpaidSubscriptions={unpaidSubscriptionEntries}
                    menuSchedules={menuCardViewModels
                      .filter(card => card.billingDates.length > 0)
                      .map(card => ({ key: card.key, menuName: card.title, menuPath: card.publicPath, dates: card.billingDates }))}
                    restoreCheckoutEnabled={restoreSubscriptionQaEnabled}
                    restoreCheckoutConfig={{
                      userId: user.id,
                      userEmail: user.email,
                      storeId: portOneConfig.storeId,
                      billingChannelKey: portOneConfig.billingChannelKey,
                    }}
                  />
                ) : null}

                {activeBillingTab === "active" ? (
                  <>
                <section className="space-y-4">
                  <div className="flex flex-col justify-between gap-2 md:flex-row md:items-end">
                    <div>
                      <h3 className="type-subsection-title">이용 중인 서비스</h3>
                    </div>
                    {activeServiceItems.length > 4 ? (
                      <p className="text-support font-medium text-zinc-600">최근 4개 우선 표시 · 전체 {activeServiceItems.length.toLocaleString("ko-KR")}개</p>
                    ) : null}
                  </div>

                  {activeServiceItems.length > 0 ? (
                    <div className="grid gap-3">
                      {activeServiceItems.slice(0, 4).map(({ key, entitlement, menuSite, subscription }) => {
                        const publicMenuPath = formatPublicMenuPath(menuSite?.slug);
                        const planType = entitlement?.plan_type ?? subscription?.plan_type ?? null;
                        const billingCycle = entitlement?.billing_cycle ?? subscription?.billing_cycle ?? null;
                        const status = subscription?.status ?? entitlement?.status ?? null;
                        const productKey = subscription?.product_key ?? entitlement?.product_key ?? null;
                        const product = productKey ? getSubscriptionProduct(productKey) : null;
                        const isPersonalTrial = planType === "personal_trial" || planType === "personal_trial_basic_1month";
                        const amount = subscription ? getMenuPlanRenewalAmount({ ...subscription, product_key: subscription.product_key ?? "", billing_cycle: subscription.billing_cycle ?? "" }, product?.amount ?? 0) : product?.amount ?? (isPersonalTrial ? personalTrialBasicProduct.amount : null);
                        const latestPayment = getLatestPaymentForService({ menuSiteId: menuSite?.id, productKey });
                        const latestPaymentStatus = latestPayment?.payment.status ?? null;
                        const isBusinessSubscription = Boolean(subscription?.id && !isPersonalTrial);
                        const isBusinessFreeTrial = isActiveBusinessFreeTrial(subscription);
                        const paymentDetailProductName = productKey ? getProductLabel(productKey) : getServiceName(planType, billingCycle, productKey, menuSite?.template_key);
                        const paymentDetailAmount = latestPayment?.payment.amount ?? subscription?.amount ?? amount;
                        const paymentDetailDate = latestPayment?.payment.created_at ?? subscription?.last_paid_at ?? entitlement?.created_at ?? null;
                        const paymentDetailId = getSafeString(latestPayment?.payment.payment_id ?? latestPayment?.payment.portone_payment_id ?? subscription?.portone_payment_id ?? latestPayment?.order?.payment_id ?? null);
                        const paymentDetailPgLabel = isPersonalTrial ? "PortOne 일반 결제" : "NHN KCP 카드 정기결제";
                        const paymentDetailReceiptUrl = getPaymentReceiptUrl(latestPayment?.payment, latestPayment?.order);
                        const cancelAtPeriodEnd = Boolean(subscription?.cancel_at_period_end);
                        const periodEnd = subscription?.current_period_end ?? subscription?.next_billing_at ?? entitlement?.access_expires_at ?? null;
                        const subscriptionCardStatusLabel = isBusinessSubscription
                          ? getBusinessSubscriptionCardStatusLabel(subscription, status)
                          : isPersonalTrial
                            ? entitlement?.status === "active"
                              ? "체험 중"
                              : entitlement?.status === "expired"
                                ? "체험 종료"
                                : getEntitlementStatusLabel(entitlement?.status)
                            : getEntitlementStatusLabel(entitlement?.status);

                        return (
                          <article key={key} className="site-detail-section pb-5">
                            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4 className="type-content-title">{getServiceName(planType, billingCycle, productKey, menuSite?.template_key)}</h4>
                                  <Badge>
                                    {subscriptionCardStatusLabel}
                                  </Badge>
                                </div>
                                <dl className="mt-4 grid gap-x-5 gap-y-2 text-copy md:grid-cols-2 xl:grid-cols-3">
                                  <div>
                                    <dt className="text-support font-medium text-zinc-600">메뉴판</dt>
                                    <dd className="mt-1 break-keep font-bold text-zinc-900">{menuSite?.name ?? "연결된 메뉴판 확인 필요"}</dd>
                                  </div>
                                  <div>
                                    <dt className="text-support font-medium text-zinc-600">공개 주소</dt>
                                    <dd className="mt-1 break-all font-bold text-zinc-900">{publicMenuPath}</dd>
                                  </div>
                                  <div>
                                    <dt className="text-support font-medium text-zinc-600">결제 주기 / 금액</dt>
                                    <dd className="mt-1 font-bold text-zinc-900">{isPersonalTrial ? "이전 체험 상품" : getBillingCycleLabel(billingCycle)} · {typeof amount === "number" ? formatKrw(amount) : "-"}</dd>
                                  </div>
                                  <div>
                                    <dt className="text-support font-medium text-zinc-600">{isPersonalTrial ? "체험 만료일" : cancelAtPeriodEnd ? "이용 종료 예정일" : isBusinessFreeTrial ? "첫 결제 예정일" : "다음 결제 예정일"}</dt>
                                    <dd className="mt-1 font-bold text-zinc-900">{formatDate(isPersonalTrial ? entitlement?.access_expires_at ?? null : cancelAtPeriodEnd ? periodEnd : subscription?.next_billing_at ?? null)}</dd>
                                  </div>
                                  <div>
                                    <dt className="text-support font-medium text-zinc-600">최근 결제일</dt>
                                    <dd className="mt-1 font-bold text-zinc-900">{isBusinessFreeTrial ? "첫 결제 전" : formatDate(latestPayment?.payment.created_at ?? subscription?.last_paid_at ?? null)}</dd>
                                  </div>
                                  <div>
                                    <dt className="text-support font-medium text-zinc-600">결제수단 / PG</dt>
                                    <dd className="mt-1 font-bold text-zinc-900">{paymentDetailPgLabel}</dd>
                                  </div>
                                </dl>
                                {isPersonalTrial ? (
                                  <p className="mt-3 break-keep text-support font-normal leading-relaxed text-amber-700">
                                    체험 종료 전 월 구독으로 전환하면 현재 메뉴판을 이어서 사용할 수 있어요.
                                  </p>
                                ) : null}
                                {isBusinessFreeTrial ? (
                                  <p className="mt-3 break-keep text-support font-normal leading-relaxed text-emerald-700">
                                    결제수단이 등록되어 있어요. 체험 종료 전 해지하면 첫 결제 없이 종료일까지 이용할 수 있어요.
                                  </p>
                                ) : null}
                                {isBusinessSubscription ? (
                                  <div className="site-section mt-3 p-3 text-support font-medium leading-relaxed text-zinc-600">
                                    구독을 해지하면 다음 결제일부터 결제가 중단돼요. 이미 결제된 이용기간은 종료일까지 계속 이용할 수 있으며, 이용기간 종료 후 메뉴판은 비공개 처리되고 90일 보관 기간이 지나면 메뉴판 데이터와 업로드 이미지가 삭제될 수 있어요.
                                  </div>
                                ) : null}
                              </div>
                              <div className="flex shrink-0 flex-wrap gap-2 lg:flex-col">
                                {isBusinessSubscription && subscription?.id ? (
                                  <SubscriptionManagementModal
                                    subscriptionId={subscription.id}
                                    productName={getServiceName(planType, billingCycle, productKey, menuSite?.template_key)}
                                    menuName={menuSite?.name ?? "연결된 메뉴판 확인 필요"}
                                    menuStatus={menuSite?.status ? getStatusLabel(menuSite.status) : "상태 확인 필요"}
                                    amountLabel={typeof amount === "number" ? formatKrw(amount) : "-"}
                                    billingCycleLabel={getBillingCycleLabel(billingCycle)}
                                    nextBillingLabel={formatDate(subscription.next_billing_at ?? null)}
                                    periodEndLabel={formatDate(periodEnd)}
                                    status={subscription.status ?? ""}
                                    statusLabel={getSubscriptionStatusLabel(subscription.status)}
                                    cancelAtPeriodEnd={cancelAtPeriodEnd}
                                    cancelRequestedLabel={formatDateTime(subscription.cancel_requested_at ?? null)}
                                    pgLabel="NHN KCP 카드 정기결제"
                                    serviceEntitlementLabel={getEntitlementStatusLabel(entitlement?.status)}
                                    canManage={Boolean(typeof subscription.cancel_at_period_end === "boolean")}
                                    canChangePlan={changeableSubscriptionIds.has(subscription.id)}
                                    defaultOpen={shouldAutoOpenSubscriptionModal && requestedSubscriptionId === subscription.id}
                                    billingMethod={billingCycle === "yearly" ? "yearly" : billingCycle === "monthly" ? "monthly" : "unknown"}
                                    refundConfirmEnabled={yearlyRefundConfirmEnabled}
                                  />
                                ) : null}
                                {latestPayment ? (
                                  <PaymentDetailModal
                                    productName={paymentDetailProductName}
                                    statusLabel={getPaymentStatusLabel(latestPaymentStatus)}
                                    statusTone={getPaymentStatusTone(latestPaymentStatus)}
                                    paidAtLabel={formatDateTime(paymentDetailDate)}
                                    amountLabel={typeof paymentDetailAmount === "number" ? formatKrw(paymentDetailAmount) : "-"}
                                    pgLabel={paymentDetailPgLabel}
                                    paymentIdLabel={paymentDetailId || "결제번호 확인 필요"}
                                    receiptUrl={paymentDetailReceiptUrl}
                                    menuName={menuSite?.name ?? null}
                                  />
                                ) : null}
                                {menuSite?.id ? (
                                  <Link href={`/mypage/menus/${menuSite.id}/edit`} className="am-btn">
                                    연결 메뉴판 보기
                                  </Link>
                                ) : null}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <EmptyState headingLevel={4} icon={<PanelsTopLeft />} title="현재 이용 중인 서비스가 없어요" description={<>메뉴판을 만들면 이곳에 표시돼요.</>} />
                  )}
                </section>
                  </>
                ) : null}

                {activeBillingTab === "holding" || activeBillingTab === "deleted" ? (
                  <>
                <section className="space-y-4">
                  <div className="flex flex-col justify-between gap-2 md:flex-row md:items-end">
                    <div>
                      <h3 className="type-subsection-title">
                        {activeBillingTab === "holding" ? "보관 중인 메뉴판" : "종료된 메뉴판"}
                      </h3>
                      <p className="mt-2 max-w-2xl break-keep text-copy font-normal leading-relaxed text-amber-700">
                        {activeBillingTab === "holding"
                          ? "이용이 종료되었지만 보관 기간 안에 있는 메뉴판이에요. 보관 만료 D-Day까지 복구할 수 있어요."
                          : "보관 기간이 끝났거나 복구 가능한 보관 기준을 확인할 수 없는 메뉴판이에요."}
                      </p>
                    </div>
                    {(activeBillingTab === "holding" ? holdingServiceItems : deletedServiceItems).length > 6 ? (
                      <p className="text-support font-medium text-zinc-600">최근 6개 우선 표시 · 전체 {(activeBillingTab === "holding" ? holdingServiceItems : deletedServiceItems).length.toLocaleString("ko-KR")}개</p>
                    ) : null}
                  </div>

                  {(activeBillingTab === "holding" ? holdingServiceItems : deletedServiceItems).length > 0 ? (
                    <div className="grid gap-3">
                      {(activeBillingTab === "holding" ? holdingServiceItems : deletedServiceItems).slice(0, 6).map(({ key, entitlement, menuSite, subscription }) => {
                        const isDeletedTab = activeBillingTab === "deleted";
                        const publicMenuPath = formatPublicMenuPath(menuSite?.slug);
                        const planType = entitlement?.plan_type ?? subscription?.plan_type ?? null;
                        const billingCycle = entitlement?.billing_cycle ?? subscription?.billing_cycle ?? null;
                        const productKey = subscription?.product_key ?? entitlement?.product_key ?? null;
                        const product = productKey ? getSubscriptionProduct(productKey) : null;
                        const isPersonalTrial = planType === "personal_trial" || planType === "personal_trial_basic_1month";
                        const latestPayment = getLatestPaymentForService({ menuSiteId: menuSite?.id, productKey });
                        const amount = subscription?.amount ?? product?.amount ?? (isPersonalTrial ? personalTrialBasicProduct.amount : null);
                        const entitlementStatus = entitlement?.status ?? null;
                        const subscriptionStatus = subscription?.status ?? null;
                        const retentionEndDate = entitlement?.data_retention_until ?? entitlement?.deleted_scheduled_at ?? null;
                        const retentionDdayInfo = getRetentionDdayInfo(retentionEndDate);
                        const daysUntilRetentionEnds = retentionEndDate ? getRemainingDaysUntilKst(retentionEndDate) : null;
                        const isPaymentIssue = subscriptionStatus === "failed" || subscriptionStatus === "payment_failed" || subscriptionStatus === "past_due" || subscriptionStatus === "needs_action";
                        const isCancelScheduledEnded = isPastCancelScheduledSubscription(subscription, entitlement?.access_expires_at ?? null);
                        const daysUntilTrialAccessEnds = entitlement?.access_expires_at ? getRemainingDaysUntilKst(entitlement.access_expires_at) : null;
                        const isTrialEnded = isPersonalTrial && (entitlementStatus === "expired" || (daysUntilTrialAccessEnds !== null && daysUntilTrialAccessEnds < 0));
                        const isRecoveryWindowOpen = typeof daysUntilRetentionEnds === "number" && daysUntilRetentionEnds >= 0;
                        const isRetentionDue = isDeletedTab || (entitlementStatus === "pending_delete" && !isRecoveryWindowOpen) || !isRecoveryWindowOpen;
                        const isAdminArchived = (menuSite?.status === "archived" || entitlementStatus === "archived") && !isPaymentIssue && !isCancelScheduledEnded && !isTrialEnded;
                        const archivedDisplayState = getArchivedDisplayState({
                          isRetentionDue,
                          hasPaymentIssue: isPaymentIssue,
                          isCancelScheduledEnded,
                          isTrialEnded,
                          isAdminArchived,
                          isAccessRestricted: true,
                          siteId: menuSite?.id ?? "",
                          ddayInfo: retentionDdayInfo,
                        });
                        const statusLabel = archivedDisplayState?.label ?? getArchivedServiceStatusLabel({ key, entitlement, menuSite, subscription });
                        const dataRetentionUntil = entitlement?.data_retention_until ?? entitlement?.deleted_scheduled_at ?? null;
                        const expiresAt = entitlement?.access_expires_at ?? subscription?.current_period_end ?? subscription?.next_billing_at ?? null;
                        const dataDeletionScheduledAt = dataRetentionUntil;
                        const paymentDetailProductName = productKey ? getProductLabel(productKey) : getServiceName(planType, billingCycle, productKey, menuSite?.template_key);
                        const paymentDetailDate = latestPayment?.payment.created_at ?? subscription?.last_paid_at ?? entitlement?.created_at ?? null;
                        const paymentDetailId = getSafeString(latestPayment?.payment.payment_id ?? latestPayment?.payment.portone_payment_id ?? subscription?.portone_payment_id ?? latestPayment?.order?.payment_id ?? null);
                        const paymentDetailPgLabel = isPersonalTrial ? "PortOne 일반 결제" : subscription ? "NHN KCP 카드 정기결제" : "결제수단 확인 필요";
                        const paymentDetailReceiptUrl = getPaymentReceiptUrl(latestPayment?.payment, latestPayment?.order);
                        const retentionDisplayLabel = archivedDisplayState?.ddayInfo && archivedDisplayState.ddayInfo.days >= 0
                          ? archivedDisplayState.ddayInfo.label
                          : daysUntilRetentionEnds !== null && daysUntilRetentionEnds <= 0
                            ? "복구 불가"
                            : daysUntilRetentionEnds !== null && daysUntilRetentionEnds > RETENTION_DDAY_DISPLAY_THRESHOLD_DAYS
                              ? `${formatDate(dataRetentionUntil)}까지 복구 가능`
                              : "보관 기간 정보 없음";

                        return (
                          <article key={key} className={`site-card site-card-compact p-4 ${isDeletedTab ? "border-zinc-200" : "border-amber-100"}`}>
                            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4 className="type-content-title">{menuSite?.name ?? "연결된 메뉴판 확인 필요"}</h4>
                                  <Badge>
                                    {statusLabel}
                                  </Badge>
                                </div>
                                <dl className="mt-4 grid gap-x-5 gap-y-2 text-copy md:grid-cols-2 xl:grid-cols-3">
                                  <div>
                                    <dt className="text-support font-medium text-zinc-600">과거 상품</dt>
                                    <dd className="mt-1 break-keep font-bold text-zinc-900">{paymentDetailProductName}</dd>
                                  </div>
                                  <div>
                                    <dt className="text-support font-medium text-zinc-600">공개 주소</dt>
                                    <dd className="mt-1 break-all font-bold text-zinc-900">{publicMenuPath}</dd>
                                  </div>
                                  <div>
                                    <dt className="text-support font-medium text-zinc-600">결제일</dt>
                                    <dd className="mt-1 font-bold text-zinc-900">{formatDate(latestPayment?.payment.created_at ?? subscription?.last_paid_at ?? null)}</dd>
                                  </div>
                                  <div>
                                    <dt className="text-support font-medium text-zinc-600">만료일</dt>
                                    <dd className="mt-1 font-bold text-zinc-900">{formatDate(expiresAt)}</dd>
                                  </div>
                                  <div>
                                    <dt className="text-support font-medium text-zinc-600">보관 만료</dt>
                                    <dd className="mt-1 break-keep font-bold text-zinc-900">
                                      {retentionDisplayLabel}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-support font-medium text-zinc-600">결제수단 / PG</dt>
                                    <dd className="mt-1 font-bold text-zinc-900">{paymentDetailPgLabel}</dd>
                                  </div>
                                  <div>
                                    <dt className="text-support font-medium text-zinc-600">금액</dt>
                                    <dd className="mt-1 font-bold text-zinc-900">{typeof amount === "number" ? formatKrw(amount) : "-"}</dd>
                                  </div>
                                </dl>
                                <div className={`site-notice mt-4   p-4 text-support font-medium leading-relaxed ${isDeletedTab ? "site-notice-info" : "site-notice-warning"}`}>
                                  <p>{archivedDisplayState?.message ?? "이 메뉴판의 이용기간이 종료되어 비공개 처리됐어요."}</p>
                                  {isDeletedTab ? (
                                    <p className="mt-2">결제 기록은 관련 법령 및 운영 정책에 따라 보관될 수 있어요.</p>
                                  ) : (
                                    <>
                                      <p className="mt-2">보관 기간 안에 실제 연결된 결제 또는 전환 흐름이 있는 경우 기존 메뉴판을 이어서 사용할 수 있어요.</p>
                                      <p className="mt-2">보관 기간이 종료되면 메뉴판 데이터와 업로드 이미지는 정책에 따라 삭제될 수 있어요.</p>
                                    </>
                                  )}
                                  {dataDeletionScheduledAt ? (
                                    <p className={`mt-3 font-bold ${isDeletedTab ? "text-zinc-800" : "text-amber-950"}`}>보관 종료일: {formatDate(dataDeletionScheduledAt)}</p>
                                  ) : null}
                                </div>
                              </div>
                              <div className="flex shrink-0 flex-wrap gap-2 lg:flex-col">
                                {!isDeletedTab && archivedDisplayState?.cta ? (
                                  <Link href={archivedDisplayState.cta.href} className="am-btn">
                                    {archivedDisplayState.cta.label}
                                  </Link>
                                ) : null}
                                {latestPayment ? (
                                  <PaymentDetailModal
                                    productName={paymentDetailProductName}
                                    statusLabel={getPaymentStatusLabel(latestPayment.payment.status)}
                                    statusTone={getPaymentStatusTone(latestPayment.payment.status)}
                                    paidAtLabel={formatDateTime(paymentDetailDate)}
                                    amountLabel={typeof latestPayment.payment.amount === "number" ? formatKrw(latestPayment.payment.amount) : typeof amount === "number" ? formatKrw(amount) : "-"}
                                    pgLabel={paymentDetailPgLabel}
                                    paymentIdLabel={paymentDetailId || "결제번호 확인 필요"}
                                    receiptUrl={paymentDetailReceiptUrl}
                                    menuName={menuSite?.name ?? null}
                                  />
                                ) : null}
                                {!isDeletedTab && menuSite?.id ? (
                                  <Link href={`/mypage/menus/${menuSite.id}/preview`} className="am-btn">
                                    연결 메뉴판 보기
                                  </Link>
                                ) : null}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <EmptyState headingLevel={4} icon={<PanelsTopLeft />} title={activeBillingTab === "holding" ? "보관 중인 메뉴판이 없어요" : "종료된 메뉴판이 없어요"} description={<>
                        {activeBillingTab === "holding"
                          ? "복구 가능한 보관 기간 안의 서비스가 생기면 이곳에 표시돼요."
                          : "복구 가능 기간이 지난 서비스가 생기면 이곳에 표시돼요."}
                      </>} />
                  )}
                </section>
                  </>
                ) : null}

                {activeBillingTab === "ai-credits" ? (
                  <>
                {aiCreditContextMenuSite?.id ? (
                  <AiCreditRechargePanel
                    menuSiteId={aiCreditContextMenuSite.id}
                    menuName={aiCreditContextMenuSite.name ?? "내 메뉴판"}
                    userId={user.id}
                    userEmail={user.email}
                    storeId={portOneConfig.storeId ?? undefined}
                    channelKey={portOneConfig.channelKey ?? undefined}
                    initialBalance={accountAiCreditBalance}
                    accountSummaryOnly
                  />
                ) : (
                  <section className="am-card">
                    <AmBalance label="보유 AI 크레딧" value="0" unit="개" />
                    <p className="am-fine">충전한 AI 크레딧은 내 계정의 모든 메뉴판에서 사용할 수 있어요.</p>
                  </section>
                )}
                <section className="am-card" data-flush="" aria-labelledby="ai-credit-history-title">
                  <div className="am-row-between am-card-bar">
                    <AmSectionTitle id="ai-credit-history-title">
                      <span className="sr-only">AI 크레딧 충전/사용 내역</span><span aria-hidden="true">충전·사용 내역</span>
                      <InfoTooltip label="AI 크레딧 환불 안내"><p>AI 크레딧은 계정 공용으로 충전되며, 지급 후 단순 변심에 따른 취소/환불이 제한돼요. 중복 결제 또는 미지급 건은 고객지원으로 문의해 주세요.</p></InfoTooltip>
                    </AmSectionTitle>
                    {aiCreditTransactions.length > displayedAiCreditTransactions.length ? (
                      <span className="am-count">최근 {displayedAiCreditTransactions.length.toLocaleString("ko-KR")}건 표시</span>
                    ) : null}
                  </div>

                  {displayedAiCreditTransactions.length > 0 ? (
                    <div className="am-rows" style={{ "--am-rows-columns": "minmax(0, 1.6fr) 190px 96px 80px 96px 150px" } as CSSProperties}>
                      <div className="am-rows-head" aria-hidden="true">
                        <span>내용</span><span>일시</span><span data-align="end">결제금액</span><span data-align="end">크레딧</span><span data-align="end">사용 후 잔여</span><span />
                      </div>
                      {displayedAiCreditTransactions.map((transaction) => {
                        const isPurchase = transaction.transaction_type === "purchase";
                        const product = isPurchase ? getAiCreditPack(transaction.product_key) : null;
                        const payment = payments.find((item) => {
                          const paymentId = getSafeString(transaction.payment_id);
                          return paymentId && (item.payment_id === paymentId || item.portone_payment_id === paymentId);
                        });
                        const transactionName = getAiCreditTransactionLabel(transaction);
                        const paymentStatus = payment?.status ?? "paid";
                        const paymentId = getSafeString(transaction.payment_id ?? payment?.payment_id ?? payment?.portone_payment_id ?? null);
                        const order = payment?.order_id ? orderById.get(payment.order_id) : orderByPaymentId.get(paymentId);
                        const receiptUrl = getPaymentReceiptUrl(payment, order);
                        const menuSite = siteById.get(getSafeString(transaction.menu_site_id));
                        const creditAmount = transaction.credit_amount ?? 0;
                        const creditAmountLabel = `${creditAmount > 0 ? "+" : ""}${creditAmount.toLocaleString("ko-KR")}개`;

                        return (
                          <article key={transaction.id ?? `${transaction.transaction_type}-${transaction.created_at}`} className="am-rows-item">
                            <div className="am-two" data-cell="wide">
                              <b>{transactionName}</b>
                              <span>{menuSite?.name ?? "계정 공용"}{isPurchase && paymentId ? ` · 결제번호 ${maskPaymentId(paymentId)}` : ""}</span>
                            </div>
                            <span className="am-date" data-cell="wide">{formatDateTime(transaction.created_at)}</span>
                            <span className="am-num" data-align="end" data-cell="hide-narrow">{isPurchase ? (product ? formatKrw(product.amount) : "-") : ""}</span>
                            <span className={`am-num ${creditAmount < 0 ? "am-minus" : "am-plus"}`} data-align="end">{creditAmountLabel}</span>
                            <span className="am-num" data-align="end" data-label="사용 후 잔여">{typeof transaction.balance_after === "number" ? `${transaction.balance_after.toLocaleString("ko-KR")}개` : "-"}</span>
                            <div className="am-row-actions">
                              {isPurchase ? (
                                <>
                                  <AmPill tone={getPaymentStatusTone(paymentStatus)}>{getPaymentStatusLabel(paymentStatus)}</AmPill>
                                  <PaymentDetailModal
                                    productName={transactionName}
                                    statusLabel={getPaymentStatusLabel(paymentStatus)}
                                    statusTone={getPaymentStatusTone(paymentStatus)}
                                    paidAtLabel={formatDateTime(transaction.created_at ?? payment?.created_at ?? null)}
                                    amountLabel={product ? formatKrw(product.amount) : typeof payment?.amount === "number" ? formatKrw(payment.amount) : "-"}
                                    pgLabel="PortOne 일반 결제"
                                    paymentIdLabel={paymentId || "결제번호 확인 필요"}
                                    receiptUrl={receiptUrl}
                                    menuName={null}
                                    isAiCreditPurchase
                                  />
                                </>
                              ) : null}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="am-blank">
                      <b>아직 AI 크레딧 내역이 없어요</b>
                      <span>AI 크레딧을 지급받거나 충전·사용하면 이곳에 기록돼요.</span>
                    </div>
                  )}
                </section>
                  </>
                ) : null}
                </AmScope>
              </section>
            ) : null}

            {activeTab === "favorites" ? <FavoriteTemplates showHeading={false} initialFavorites={readTemplateFavorites(user.user_metadata)} /> : null}

            {activeTab === "inquiries" ? (
              <section id="inquiry-history" className="scroll-mt-28">
                <InquirySection
                  inquiries={inquiries}
                  activeInquiryPage={activeInquiryPage}
                  inquiryTotalPages={inquiryTotalPages}
                  inquiryTotalCount={inquiryTotalCount}
                  noticeMessage={getInquiryNoticeMessage(message)}
                  errorMessage={getInquiryErrorMessage(error)}
                  inquiriesErrorMessage={inquiriesErrorMessage}
                  paginationBasePath="/mypage?tab=inquiries"
                  returnToPath={inquiryReturnPath}
                  inquiryQuery={activeInquiryQuery}
                  inquiryStatus={activeInquiryStatus}
                />
              </section>
            ) : null}

            {activeTab === "notifications" ? (
              <NotificationHistorySection showIntro={false} events={notificationEvents} userId={user.id} unreadCount={unreadNotificationCount} />
            ) : null}

            {activeTab === "account" ? (
              <AccountInfoSection
                userId={user.id}
                owner={!isStaffOnlyAccount}
                name={accountName || ""}
                accountName={accountName}
                email={user.email ?? null}
                avatarUrl={getAccountAvatarUrl(user.id, user.user_metadata)}
                providerLabel={getProviderLabel(primaryProvider)}
                linkedProviderLabels={connectedAccounts.filter((provider) => provider !== primaryProvider).map(getProviderLabel)}
                canLinkKakao={!connectedAccounts.includes("kakao")}
                createdAt={formatDate(user.created_at ?? null)}
                lastSignInAt={formatDate(user.last_sign_in_at ?? null)}
                twoFactorEnabledAt={(() => { const factor = user.factors?.find(item => item.factor_type === "totp" && item.status === "verified"); return factor ? formatDate(factor.created_at) : null; })()}
                business={businessProfile ? {
                  businessName: businessProfile.business_name ?? "-",
                  representativeName: businessProfile.representative_name ?? "-",
                  registrationNumber: businessProfile.business_registration_number ? maskBusinessRegistrationNumber(businessProfile.business_registration_number) : "-",
                  businessStatus: businessProfile.business_status ?? "-",
                  taxType: businessProfile.tax_type ?? "-",
                  verified: businessProfile.verification_status === "verified",
                  verificationLabel: businessProfile.verification_status === "verified" ? "인증 완료" : businessProfile.verification_status ?? "인증 전",
                  verifiedAt: formatDate(businessProfile.last_verified_at ?? businessProfile.verified_at),
                } : null}
                businessError={Boolean(businessProfilesError)}
                representativeCheck={isRepresentativeCheckEnabled() ? {
                  method: businessProfile?.representative_checked_at ? businessProfile.representative_check_method ?? null : null,
                  application: purchaseApplication,
                } : undefined}
                contact={{
                  name: contactName,
                  phone: contactPhone,
                  email: notificationEmail,
                  loadFailed: Boolean(contactProfileError && !isMissingOptionalMypageRelation(contactProfileError)),
                }}
                marketing={{ accepted: marketingAccepted, consentedAt: marketingConsentedAt, withdrawnAt: marketingWithdrawnAt }}
                deletion={{ hasActiveBusinessSubscription: hasActiveBusinessSubscriptionForDeletion, hasAnyMenuSite: sites.length > 0 }}
              />
            ) : null}
          </AccountPageContent>
      </main>
      <Footer />
    </>
  );
}
