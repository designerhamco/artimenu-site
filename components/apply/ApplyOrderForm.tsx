"use client";

import { josa } from "@/lib/korean-particle";
import { catalogDesigns, getCatalogDesign, getCatalogPricing } from "@/lib/catalog-designs";
import { getDisplayStarterDesignId } from "@/lib/display-starter-design";
import { getMenuPlanSelection, getNewMenuPlanSelection } from "@/lib/menu-plan-contract";


import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type * as PortOneSdk from "@portone/browser-sdk/v2";

import { Check, FileText } from "@/app/components/ui/site-icon";
import Image from "next/image";
import TemplateCatalogMedia from "@/components/templates/TemplateCatalogMedia";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { AmButton, AmInput, AmNotice, AmSelect } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { AmTermsList, amTermsSubtitle } from "@/components/renewal/AmTerms";
import {
  AmApplyAgreements,
  AmApplyBar,
  AmApplyCta,
  AmApplyField,
  AmApplyFields,
  AmApplyFold,
  AmApplyPage,
  AmApplyPick,
  AmApplyPicked,
  AmApplyRows,
  AmApplyStep,
  AmApplySub,
  AmApplyTiers,
  AmApplySummary,
  AmApplyToday,
  AmApplyTrial,
  AmApplyVerify,
  type AmApplyHint,
} from "@/components/renewal/AmApply";
import "./apply-checkout.css";
import { BUSINESS_NOT_OPERATING_TITLE, type BusinessStopReason } from "@/lib/business-operating-status";
import { isBusinessFreeTrialProduct } from "@/lib/business-free-trial";
import {
  getDiningProductTier,
  getDiningTierLabel,
  isDiningProductCompatibleWithTemplate,
} from "@/lib/dining-product-tiers";
import { DISPLAY_CHECKOUT_QA_MOCK_BILLING_PREFIX } from "@/lib/display-checkout-qa-constants";
import { openDiscountPolicy } from "@/lib/promotion-policy";
import {
  businessBasicMonthlyProduct,
  businessBasicMultiMonthlyProduct,
  businessDisplayMonthlyProduct,
  canIndividualPurchasePlan,
  displayPaymentProducts,
  formatKrw,
  getBasicPaymentProduct,
  isValidMenuSlug,
  menuCreationProduct,
  personalTrialBasicProduct,
  requiresBusinessInfo,
  type BasicPaymentProduct,
  type BasicProductKey,
  type BuyerType,
  type DisplayPaymentProduct,
  type MenuOrderPayload,
  type OrderSetupPayload,
  type PaymentProductKey,
  type PlanKey,
  type ScreenSetupPayload,
} from "@/lib/payments";
import { getPublicMenuUrl } from "@/lib/menu-url";
import { MENU_FIELD_LIMITS } from "@/lib/menu-limits";
import {
  getOpenPromotionSnapshot,
  getPromotionApplyResult,
  getPromotionAwareChargeAmount,
  isOpenPromotionProduct,
  normalizePromotionCode,
  type AppliedPromotionSnapshot,
} from "@/lib/promotions";
import { SERVICE_TIERS, SERVICE_TIER_LABELS, SERVICE_TIER_PLAN_COPY, type ServiceTier } from "@/lib/service-tiers";
import {
  getBusinessTypeOptions,
  getDefaultBusinessCoverLabel,
  type BusinessTypeKey,
} from "@/lib/business-types";
import {
  BASIC_TEMPLATE_CATEGORY_GROUPS,
  DISPLAY_TEMPLATE_CATEGORY_GROUPS,
  TEMPLATE_CATEGORIES,
  getBasicTemplateCategoryLabel,
  getTemplateCategoryFromKey,
  getDisplayTemplateCategoryLabel,
  getTemplateCategoryKeysForBasicGroup,
  getTemplateCategoryKeysForDisplayGroup,
  type BasicTemplateCategoryGroupKey,
  type DisplayTemplateCategoryGroupKey,
  type TemplateCatalogItem,
  type TemplateCategoryKey,
  type TemplateKey,
} from "@/lib/templates";
import {
  getTemplateTypeLabelByTemplateKey,
} from "@/lib/template-types";
import type { PaymentCompleteResponse } from "@/types/payment";
import { getInitialSubscriptionPaymentId } from "@/lib/payment-provisioning-idempotency";
import { clearBusinessPurchaseAttempt, getOrCreateBusinessPurchaseAttempt, type PendingBusinessPurchaseAttempt } from "@/lib/business-purchase-attempt";
import DocumentsDialog, { type DocumentsSubmission } from "@/components/purchase-application/DocumentsDialog";
import RepresentativeCheckRow from "@/components/purchase-application/RepresentativeCheckRow";
import { useRepresentativePhoneCheck } from "@/components/purchase-application/useRepresentativePhoneCheck";
import { saveApplyDraft, splitPortOneReturn, takeApplyDraft, type PortOneReturn } from "@/lib/apply-form-draft";
import { readEarlyInput } from "@/lib/early-form-input";
import { getBillingKeyWindowFields } from "@/lib/billing-key-window";
import { ApplicationSent, CheckBox, CheckRow } from "@/components/renewal/AmPurchaseApplication";
import type { PurchaseApplicationView } from "@/lib/purchase-application-view";

type ApplyOrderFormProps = {
  templates: readonly TemplateCatalogItem[];
  userEmail: string;
  userId: string;
  storeId: string | null;
  channelKey: string | null;
  billingChannelKey: string | null;
  mockEnabled: boolean;
  mochaForestCheckoutSafeMockEnabled?: boolean;
  serviceType?: "menu" | "screen" | "order";
  displayCheckoutQaEnabled?: boolean;
  initialBasicProductKey?: BasicProductKey;
  initialTemplateKey?: string;
  initialMenuDesignId?: string;
  monthlyFreeTrialAvailable?: boolean;
  monthlyFreeTrialFirstBillingDate?: string;
  initialRecoverPaymentId?: string;
  initialRecoverSubscriptionId?: string;
  /** 대표자 확인 (2027-01-01). 꺼져 있으면 지금의 구매 방식 그대로다. */
  representativeCheckEnabled?: boolean;
  identityChannelKey?: string | null;
  openApplication?: PurchaseApplicationView | null;
  initialChanging?: boolean;
};

type AgreementKey = "terms" | "privacy" | "contentPolicy" | "marketing";
type BusinessVerificationResponse = {
  ok?: boolean;
  verified?: boolean;
  businessProfileId?: string;
  businessName?: string | null;
  representativeName?: string;
  businessRegistrationNumberMasked?: string;
  businessStatus?: string | null;
  taxType?: string | null;
  verifiedAt?: string | null;
  stopReason?: BusinessStopReason | null;
  message?: string;
  /** 대표자 확인이 켜졌을 때만 온다. */
  representativeChecked?: boolean;
  /** 이 화면에서 방금 본인인증을 마친 시각 */
  representativeCheckedAt?: string;
  freeTrialAvailable?: boolean;
};

/** 본인인증·카드 등록·결제 화면에 다녀오는 동안 잠깐 두는 내용 */
type ApplyDraft = {
  form: FormState;
  agreements: typeof initialAgreements;
  serviceTier: ServiceTier;
  verification: BusinessVerificationState;
  promotion?: AppliedPromotionSnapshot | null;
  /** 돌아와서 이어 갈 결제. 동의하고 누른 내용 그대로 보낸다. */
  checkout?: PendingCheckout;
};

type SubscriptionStart = {
  purchaseAttempt: PendingBusinessPurchaseAttempt;
  businessProfileId: string | null | undefined;
  productKey: PaymentProductKey | undefined;
  billingCycle: MenuOrderPayload["billing_cycle"];
  startWithFreeTrial: boolean;
  order: DraftMenuOrderPayload;
};

type PendingCheckout =
  | { kind: "billing"; start: SubscriptionStart }
  | { kind: "payment"; paymentId: string; order: DraftMenuOrderPayload };

type BillingKeyIssueResponse = {
  code?: string;
  message?: string;
  billingKey?: string;
  billingKeyInfo?: {
    billingKey?: string;
  };
};

type BusinessSubscriptionResponse = {
  ok?: boolean;
  step?: string;
  debugCode?: string;
  message?: string;
  menuSiteId?: string;
  slug?: string;
  subscriptionId?: string;
  paymentId?: string;
  alreadyProcessed?: boolean;
  safeDebug?: {
    portoneStatus?: number;
    portoneCode?: string;
    portoneMessage?: string;
  };
  debug?: {
    portoneStatus?: number;
    portoneCode?: string;
    portoneMessage?: string;
  };
};

type PaymentPreflightResponse = {
  ok?: boolean;
  message?: string;
};

type PersonalTrialEligibilityResponse = {
  eligible?: boolean;
  reason?: string;
  message?: string;
  existingMenuSiteId?: string;
  existingEntitlementStatus?: string;
};

type BusinessVerificationState =
  | { type: "idle"; message: string }
  | { type: "checking"; message: string }
  | { type: "verified"; message: string; result: BusinessVerificationResponse }
  | { type: "failed"; message: string; stopReason?: BusinessStopReason | null };

type FormState = {
  buyerType: BuyerType;
  template_category: TemplateCategoryKey;
  template_key: TemplateKey | "";
  menuName: string;
  desiredSlug: string;
  restaurantName: string;
  restaurantAddress: string;
  restaurantPhone: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  restaurantType: BusinessTypeKey | "";
  screenPurpose: string;
  screenTemplateCategory: string;
  businessName: string;
  representativeName: string;
  businessNumber: string;
  businessOpeningDate: string;
  businessPhone: string;
  tableCount: string;
  posUsage: string;
  paymentPreference: string;
  kitchenDashboard: string;
  callFeature: string;
  launchTimeline: string;
  additionalRequests: string;
};

type SlugState =
  | { slug: string; type: "idle"; message: string }
  | { slug: string; type: "checking"; message: string }
  | { slug: string; type: "available"; message: string }
  | { slug: string; type: "unavailable"; message: string }
  | { slug: string; type: "error"; message: string };

type UiState =
  | { type: "idle"; message: string | null }
  | { type: "loading"; message: string }
  | { type: "success"; message: string }
  | { type: "error"; message: string };

type PromotionUiState =
  | { type: "idle"; message: string | null }
  | { type: "success"; message: string }
  | { type: "error"; message: string };

type SlugAvailabilityResponse = {
  available?: boolean;
  message?: string;
};

type DraftMenuOrderPayload = Omit<MenuOrderPayload, "template_key"> & {
  template_key: TemplateKey | "";
};

type PendingPaymentCompletion = {
  paymentId: string;
  order: DraftMenuOrderPayload;
  savedAt: number;
};

const MENU_ADDRESS_HELPER_TEXT =
  "결제 후 변경할 수 없습니다. QR 코드와 공유 링크에 사용되므로 신중하게 입력해주세요. 영문 소문자, 숫자, 하이픈(-)만 사용할 수 있습니다. 예: gangnam-cafe";
const PERSONAL_TRIAL_LIMIT_MESSAGE =
  "개인 1개월 체험은 계정당 1개만 이용할 수 있습니다. 기존 체험 메뉴판을 월 구독으로 전환하거나 새 메뉴판을 신청해주세요.";
const DISPLAY_PAYMENT_COMPLETION_STORAGE_KEY = "menulink:display-payment-completion:v1";

type PaidApplyProduct = {
  key: string;
  name: string;
  label?: string;
  description: string;
  amount: number;
  regular_amount?: number;
  discount_rate?: number;
  currency: typeof menuCreationProduct.currency;
  product_key?: PaymentProductKey;
  plan_type?: MenuOrderPayload["plan_type"];
  payment_type?: MenuOrderPayload["payment_type"];
  billing_cycle?: MenuOrderPayload["billing_cycle"];
  requires_business_verification?: boolean;
  is_subscription?: boolean;
  template_tier?: "single" | "multi" | "legacy";
};

type MenuTemplateGroupKey = BasicTemplateCategoryGroupKey;
type DisplayTemplateGroupKey = DisplayTemplateCategoryGroupKey;

const phonePrefixes = [
  "010",
  "011",
  "016",
  "017",
  "018",
  "019",
  "02",
  "031",
  "032",
  "033",
  "041",
  "042",
  "043",
  "044",
  "051",
  "052",
  "053",
  "054",
  "055",
  "061",
  "062",
  "063",
  "064",
  "070",
] as const;

const initialAgreements: Record<AgreementKey, boolean> = {
  terms: false,
  privacy: false,
  contentPolicy: false,
  marketing: false,
};

const agreementLabels: Record<AgreementKey, string> = {
  terms: "[필수] 아티메뉴 이용약관에 동의합니다.",
  privacy: "[필수] 개인정보 수집·이용 및 사업자 정보 수집·이용에 동의합니다.",
  contentPolicy: "[필수] 결제 즉시 서비스가 시작되며, 정기결제·해지·환불 제한 조건을 확인했습니다.",
  marketing: "[선택] 이벤트·혜택·신규 템플릿·AI 기능 업데이트 등 광고성 정보 수신에 동의합니다.",
};

const agreementDetails: Record<AgreementKey, string[]> = {
  terms: [
    "[서비스 목적] 아티메뉴는 음식점, 카페, 다이닝 매장 등에서 사용할 수 있는 웹 메뉴판 생성 및 관리 서비스입니다. 아티메뉴 베이직과 다이닝은 템플릿 기반 메뉴판 생성 및 데이터 편집 기능을 제공합니다.",
    "[메뉴판별 월 구독] 베이직·다이닝은 메뉴판 1개당 월 구독 1건이 적용됩니다. 같은 서비스의 기본 디자인과 디자인 템플릿을 추가 요금 없이 교체할 수 있으며, 템플릿 교체로 구독은 변경되지 않습니다.",
    "[정기 결제 갱신] 월 정기 결제가 갱신되면 구독한 메뉴판의 이용기간이 연장되며, 디자인은 같은 서비스의 모든 지원 템플릿으로 추가 요금 없이 교체할 수 있습니다. 새 메뉴판은 추가되지 않습니다.",
    "[30일 무료체험] 베이직·다이닝·디스플레이 월 구독 중 계정당 최초 1회에 한해 결제수단 등록 완료 시점부터 30일간 무료로 이용할 수 있습니다. 체험 종료 시 선택한 요금제의 월 이용료가 처음 자동결제됩니다.",
    "[무료체험 해지] 무료체험 종료 전 언제든 해지를 예약할 수 있습니다. 중도 해지해도 30일 종료일까지 이용할 수 있으며, 종료 시점의 첫 결제는 실행되지 않습니다.",
    "[메뉴 데이터 이동] 별도로 구매한 다른 템플릿 메뉴판에는 기존 메뉴판의 메뉴 데이터를 가져올 수 있습니다. 템플릿별 디자인, 레이아웃, 위젯, 할인 설정은 새 템플릿에 맞게 별도로 설정해야 합니다.",
    "[서비스 안내] 아티메뉴 디스플레이는 매장 TV와 모니터에 띄우는 디스플레이 메뉴보드 서비스입니다. 아티메뉴 커스텀과 비주얼 스튜디오는 상담 또는 준비 중인 서비스로, 제공 범위와 이용 조건은 별도 안내합니다.",
    "[서비스 이용 시작] 결제가 완료되고 메뉴판이 생성되면 서비스 이용이 시작된 것으로 봅니다. 생성된 메뉴판은 마이페이지에서 확인하고 편집할 수 있습니다.",
    "[메뉴판 주소] 사용자가 입력한 희망 메뉴판 주소는 중복 여부, 정책 위반 여부, 기술적 제한 등에 따라 사용할 수 없을 수 있습니다. 회사는 부적절하거나 오해를 유발하거나 제3자의 권리를 침해할 우려가 있는 주소 사용을 제한할 수 있습니다.",
    "[서비스 제공 범위] 회사는 서비스 안정성, 보안, 운영 정책, 기술적 사유에 따라 일부 기능을 변경, 중단, 제한할 수 있습니다.",
    "[결제 및 환불] 결제 후 메뉴판 생성이 완료되면 서비스 이용이 시작된 것으로 봅니다. 단순 변심, 잘못된 정보 입력, 사용자의 편집 실수, 이미지 또는 콘텐츠 등록 오류로 인한 환불은 제한될 수 있습니다. 결제 오류, 중복 결제, 서비스 제공 불가 등 회사 귀책 사유가 확인되는 경우 별도 기준에 따라 환불 또는 조치할 수 있습니다.",
    "[이용 종료 후 데이터] 무료체험 또는 유료 구독 이용기간이 종료되면 메뉴판은 비공개 처리됩니다. 종료 후 보관 정책에 따라 복구 가능 상태로 보관되며, 보관 기간이 지나면 메뉴판 데이터와 업로드 이미지는 삭제 또는 삭제 예정 처리될 수 있습니다.",
    "[자료 백업 안내] 삭제된 메뉴판 데이터, 메뉴 이미지, 설정 정보는 복구할 수 없으므로 해지 전 필요한 자료를 반드시 백업해주세요.",
    "[회사 제공 콘텐츠의 권리] 아티메뉴 서비스, 소프트웨어, 코드, 관리자 화면, 공개 메뉴판 템플릿, 디자인, 레이아웃, 로고, 상표, starter preset, 공용 placeholder 이미지 등 회사가 제공하는 콘텐츠와 구성 요소에 대한 권리는 회사 또는 정당한 권리자에게 있습니다. 회원은 이를 아티메뉴 서비스 이용 범위 내에서만 사용할 수 있습니다.",
    "[회원 콘텐츠의 권리] 회원이 입력하거나 업로드한 매장 정보, 메뉴명, 설명, 가격, 소개 문구, 이벤트 문구, SNS 정보, 이미지 등 콘텐츠의 권리는 회원 또는 해당 콘텐츠의 정당한 권리자에게 귀속되며 회사는 소유권을 취득하지 않습니다.",
    "[서비스 제공을 위한 콘텐츠 이용허락] 회원은 서비스 제공, 메뉴판 생성, 공개 메뉴판 표시, 저장, 백업, 고객 지원, 오류 수정 및 서비스 개선에 필요한 범위에서 회사가 회원 콘텐츠를 이용, 저장, 복제, 전송, 표시할 수 있도록 허락합니다.",
    "[마케팅 사용] 회사는 회원 콘텐츠를 서비스 제공 목적 외의 광고, 홍보, 포트폴리오 목적으로 사용하려는 경우 회원의 별도 동의를 받습니다.",
  ],
  privacy: [
    "유료 메뉴판 생성, 정기결제, 구독 관리, 사업자 확인, 증빙 처리, 고객지원 및 부정 이용 방지를 위해 이름, 이메일, 휴대전화번호, 요금제, 결제 주기, 주문번호, 결제금액, 결제일시, 결제수단, 승인번호, 결제 상태, 구독 상태, 다음 결제 예정일, 상호명, 대표자명, 사업자등록번호, 사업장 주소, 업종, 업태, 담당자명, 담당자 연락처, 담당자 이메일 등을 수집·이용합니다.",
    "사업자 정보는 사업자 인증 API를 통해 유효성이 확인될 수 있으며, 사업자등록증 파일은 기본적으로 수집하지 않습니다.",
    "카드번호 전체, 비밀번호, CVC 등 민감한 결제수단 정보는 아티메뉴가 직접 저장하지 않으며, 포트원 및 NHN KCP 등 결제대행사 또는 결제사가 처리합니다.",
    "보유기간은 유료서비스 이용기간 동안이며, 구독 종료 후 메뉴판 데이터는 90일간 복구 가능 상태로 보관될 수 있습니다. 결제 실패, 미납 또는 결제수단 확인 필요로 이용이 제한된 경우에는 30일간 복구 가능 상태로 보관될 수 있습니다.",
    "결제·정산·계약·청약철회·소비자 분쟁 관련 기록은 관계 법령에 따라 일정 기간 보관됩니다.",
    "동의를 거부할 경우 유료서비스 신청, 메뉴판 생성, 결제 및 정기구독 이용이 제한될 수 있습니다.",
  ],
  contentPolicy: [
    "결제 완료 또는 30일 무료체험의 결제수단 등록 완료 즉시 선택한 요금제의 메뉴판이 생성되고, 메뉴판 편집·공개 설정·QR 및 공개 URL 이용이 시작됩니다.",
    "계정의 첫 메뉴판 생성이 완료되면 AI 웰컴 크레딧 6개가 계정당 1회 지급됩니다. 추가 메뉴판, 재구독, 결제 갱신으로는 추가 지급되지 않습니다.",
    "현재 신규 베이직·다이닝 상품은 메뉴판별 월 정기결제 상품이며, 이용자가 구독을 해지하기 전까지 매월 자동 결제됩니다.",
    "구독을 해지하는 경우 다음 결제일부터 결제가 중단되며, 이미 결제된 이용기간 동안은 서비스를 계속 이용할 수 있습니다.",
    "서비스 제공이 개시된 이후에는 관련 법령상 허용되는 범위 내에서 단순 변심, 착오 구매, 미사용 등을 이유로 한 청약철회 및 환불이 제한될 수 있습니다.",
    "단, 중복 결제, 결제 오류, 회사의 귀책사유로 서비스가 정상적으로 제공되지 않은 경우 등 회사가 환불이 필요하다고 인정하거나 관련 법령상 환불이 필요한 경우에는 회사의 환불 정책 및 관계 법령에 따라 처리됩니다.",
    "메뉴판에 등록되는 메뉴명, 가격, 설명, 이미지, 원산지, 알레르기 정보, 영업시간, 이벤트 정보 등은 이용자가 직접 입력·관리하며, AI 기능을 통해 생성된 문구와 번역은 참고용 초안으로 공개 전 이용자가 직접 검토해야 합니다.",
  ],
  marketing: [
    "아티메뉴는 이벤트, 할인 혜택, 신규 템플릿 출시, AI 기능 업데이트, 서비스 개선 소식, 유료 기능 안내 등 광고성 정보를 이메일, 문자메시지, 카카오 메시지 등으로 발송할 수 있습니다.",
    "마케팅 정보 수신 동의는 선택 사항이며, 동의하지 않아도 회원가입 및 서비스 이용에는 제한이 없습니다.",
    "이용자는 언제든지 마이페이지 또는 고객지원 문의를 통해 수신 동의를 철회할 수 있습니다.",
  ],
};

const personalTrialAgreementLabels: Record<AgreementKey, string> = {
  terms: "[필수] 아티메뉴 이용약관에 동의합니다.",
  privacy: "[필수] 개인정보 수집·이용에 동의합니다.",
  contentPolicy: "[필수] 첫 달 체험 이용 조건 및 종료 후 데이터 처리 기준을 확인했습니다.",
  marketing: agreementLabels.marketing,
};

const personalTrialAgreementDetails: Record<AgreementKey, string[]> = {
  ...agreementDetails,
  privacy: [
    "첫 달 체험 메뉴판 생성, 체험 기간 관리, 고객지원, 부정 이용 방지, 체험 종료 및 데이터 삭제 예정 안내를 위해 이름, 이메일, 휴대전화번호, 체험 신청일, 체험 시작일, 체험 종료일, 메뉴판 ID, 메뉴판 상태 등을 수집·이용합니다.",
    "보유기간은 첫 달 체험 기간 및 종료 후 30일까지이며, 월 구독으로 전환하는 경우 유료서비스 이용기간 동안 보관됩니다.",
    "동의를 거부할 경우 첫 달 체험 신청 및 체험 메뉴판 제공이 제한될 수 있습니다.",
  ],
  contentPolicy: [
    "첫 달 체험은 아티메뉴 다이닝 기준으로 신청일로부터 1개월간 제공됩니다.",
    "체험 기간에는 메뉴판 1개만 만들 수 있습니다.",
    "첫 메뉴판 생성이 완료되면 계정당 최초 1회 AI 웰컴 크레딧 6개가 제공됩니다.",
    "체험 기간 종료 후 메뉴판은 비공개 처리될 수 있으며, 종료 후 30일 이내 사업자 월 구독으로 전환하면 기존 메뉴판 데이터를 계속 사용할 수 있습니다.",
    "30일이 경과하면 메뉴판 데이터와 업로드 이미지가 삭제될 수 있으며, 삭제된 데이터는 복구되지 않을 수 있습니다.",
    "첫 달 체험 후 월 구독으로 전환하는 경우, 유료서비스 제공 및 결제 처리를 위해 사업자 정보 입력과 관련 동의가 필요합니다.",
  ],
};

const screenCreationProduct = {
  ...menuCreationProduct,
  key: "large_screen",
  name: "아티메뉴 디스플레이 생성권",
  description: "매장 화면용 디지털 메뉴보드 운영을 준비합니다.",
} as const;

const orderCreationProduct = {
  ...menuCreationProduct,
  key: "qr_order",
  name: "아티메뉴 오더 1.0 신청권",
  description: "QR 주문과 주방 연결을 위한 오더 1.0 도입 신청을 접수합니다.",
} as const;

const servicePlanKeys = {
  menu: "basic",
  screen: "large_screen",
  order: "qr_order",
} as const satisfies Record<NonNullable<ApplyOrderFormProps["serviceType"]>, PlanKey>;

const serviceProducts = {
  menu: menuCreationProduct,
  screen: screenCreationProduct,
  order: orderCreationProduct,
} as const satisfies Record<NonNullable<ApplyOrderFormProps["serviceType"]>, PaidApplyProduct>;

const basicProductCards = [
  {
    product: businessBasicMonthlyProduct,
    bullets: ["베이직 메뉴판 1개", "월 자동결제 · 웰컴 크레딧 6개"],
  },
  {
    product: businessBasicMultiMonthlyProduct,
    bullets: ["다이닝 메뉴판 1개", "월 자동결제 · 웰컴 크레딧 6개"],
  },
] as const satisfies readonly {
  product: BasicPaymentProduct;
  bullets: readonly string[];
}[];

const displayProductCards = [
  {
    product: businessDisplayMonthlyProduct,
    bullets: ["디스플레이 메뉴판 1개", "월 자동결제 · 웰컴 크레딧 6개"],
  },
] as const satisfies readonly {
  product: DisplayPaymentProduct;
  bullets: readonly string[];
}[];

async function readSlugAvailabilityResponse(response: Response): Promise<SlugAvailabilityResponse> {
  const text = await response.text();

  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text) as SlugAvailabilityResponse;
  } catch {
    return {
      message: response.ok ? undefined : `주소 확인 요청에 실패했습니다. (${response.status})`,
    };
  }
}

function normalizeMenuAddressInput(value: string) {
  return value.toLowerCase().slice(0, 40);
}

const orderPosUsageOptions = ["사용 중", "사용하지 않음", "잘 모름"] as const;
const orderPaymentPreferenceOptions = ["선불", "후불", "둘 다 필요", "아직 미정"] as const;
const orderNeedOptions = ["필요", "불필요", "아직 미정"] as const;
const orderLaunchTimelineOptions = ["즉시", "1개월 이내", "3개월 이내", "아직 미정"] as const;
const screenPurposeOptions = [
  "카페/베이커리",
  "음식점/다이닝",
  "패스트푸드/분식",
  "푸드코트/복합매장",
] as const;

function createPaymentId() {
  const timestamp = Date.now().toString(36);
  const randomId = crypto.randomUUID().replaceAll("-", "").slice(0, 20);
  return `ts-${timestamp}-${randomId}`;
}

function createMockPaymentId() {
  const timestamp = Date.now().toString(36);
  const randomId = crypto.randomUUID().replaceAll("-", "").slice(0, 20);
  return `mock_ts_${timestamp}_${randomId}`;
}

function createMockDisplayBillingKey() {
  const timestamp = Date.now().toString(36);
  const randomId = crypto.randomUUID().replaceAll("-", "").slice(0, 20);
  return `${DISPLAY_CHECKOUT_QA_MOCK_BILLING_PREFIX}${timestamp}_${randomId}`;
}

function nullable(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function getDigits(value: string, maxLength?: number) {
  const digits = value.replace(/\D/g, "");
  return typeof maxLength === "number" ? digits.slice(0, maxLength) : digits;
}

function parsePhoneNumber(value: string) {
  const parts = value.split("-");
  const prefix = phonePrefixes.includes(parts[0] as (typeof phonePrefixes)[number]) ? parts[0] : "010";

  return {
    prefix,
    middle: getDigits(parts[1] ?? "", 4),
    last: getDigits(parts[2] ?? "", 4),
  };
}

function normalizePhoneNumberParts(prefix: string, middle: string, last: string) {
  const safePrefix = phonePrefixes.includes(prefix as (typeof phonePrefixes)[number]) ? prefix : "010";
  const safeMiddle = getDigits(middle, 4);
  const safeLast = getDigits(last, 4);

  if (!safeMiddle && !safeLast) {
    return "";
  }

  return `${safePrefix}-${safeMiddle}-${safeLast}`;
}

/** 화면이 준비되기 전에 적은 글자를 직접 적은 것과 같은 모양으로 넣는다. */
function withEarlyInput(form: FormState, text: Record<string, string>): FormState {
  const next = { ...form };
  for (const key of ["restaurantName", "menuName", "restaurantAddress", "buyerName", "buyerEmail", "businessName", "representativeName", "businessOpeningDate"] as const) next[key] = text[key] ?? form[key];
  if (text.desiredSlug !== undefined) next.desiredSlug = normalizeMenuAddressInput(text.desiredSlug);
  if (text.businessNumber !== undefined) next.businessNumber = formatBusinessNumber(text.businessNumber);
  for (const key of ["restaurantPhone", "buyerPhone", "businessPhone"] as const) {
    if (text[`${key}-1`] !== undefined) next[key] = normalizePhoneNumberParts(text[`${key}-0`] ?? "", text[`${key}-1`], text[`${key}-2`] ?? "");
  }
  return next;
}

function validatePhoneNumber(value: string) {
  const { middle, last } = parsePhoneNumber(value);

  if (!middle && !last) {
    return "전화번호를 입력해주세요.";
  }

  if (middle.length < 3 || middle.length > 4 || last.length !== 4) {
    return "전화번호 형식이 올바르지 않습니다.";
  }

  return null;
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function isBusinessNumber(value: string) {
  const digits = value.replace(/\D/g, "");
  return !digits || digits.length === 10;
}

function getRequiredMessage(label: string, value: string) {
  return value.trim() ? null : `${josa(label, "은")} 필수 입력입니다.`;
}

function formatBusinessNumber(value: string) {
  const digits = getDigits(value, 10);

  if (digits.length <= 3) {
    return digits;
  }

  if (digits.length <= 5) {
    return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  }

  return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
}

function validateBusinessName(value: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return "상호명을 입력해주세요.";
  }

  if (trimmed.length > 50) {
    return "상호명은 최대 50자까지 입력할 수 있습니다.";
  }

  return null;
}

function getOrderSetupNotes(orderSetup: OrderSetupPayload) {
  const hasOrderSetup = Object.values(orderSetup).some(Boolean);

  if (!hasOrderSetup) {
    return null;
  }

  return [
    "[아티메뉴 오더 1.0 도입 정보]",
    `테이블 수: ${orderSetup.tableCount || "-"}`,
    `현재 POS 사용 여부: ${orderSetup.posUsage || "-"}`,
    `선불/후불 희망: ${orderSetup.paymentPreference || "-"}`,
    `주방 대시보드 필요 여부: ${orderSetup.kitchenDashboard || "-"}`,
    `호출 기능 필요 여부: ${orderSetup.callFeature || "-"}`,
    `도입 희망 시기: ${orderSetup.launchTimeline || "-"}`,
    "",
    "[추가 요청사항]",
    orderSetup.additionalRequests || "-",
  ].join("\n");
}

function getScreenSetupNotes(screenSetup: ScreenSetupPayload) {
  const hasScreenSetup = Object.values(screenSetup).some(Boolean);

  if (!hasScreenSetup) {
    return null;
  }

  return [
    "[아티메뉴 디스플레이 도입 정보]",
    `디스플레이 용도: ${screenSetup.purpose || "-"}`,
    `디스플레이 템플릿 카테고리: ${screenSetup.templateCategory || "-"}`,
  ].join("\n");
}

function getScreenTemplateCategoryByKey(key: string) {
  return DISPLAY_TEMPLATE_CATEGORY_GROUPS.find((category) => category.key === key) ?? DISPLAY_TEMPLATE_CATEGORY_GROUPS[0];
}

function getMenuTemplateCategoriesByGroup(groupKey: MenuTemplateGroupKey) {
  return getTemplateCategoryKeysForBasicGroup(groupKey);
}

function getMenuTemplateGroupByTemplateCategory(categoryKey?: TemplateCategoryKey | null) {
  return BASIC_TEMPLATE_CATEGORY_GROUPS.find((group) =>
    group.categoryKeys.some((category) => category === categoryKey)
  ) ?? BASIC_TEMPLATE_CATEGORY_GROUPS[0];
}

function getTemplatesByMenuGroup(
  templates: readonly TemplateCatalogItem[],
  groupKey: MenuTemplateGroupKey,
) {
  const categories = getMenuTemplateCategoriesByGroup(groupKey);

  if (categories.length === 0) {
    return [];
  }

  return templates.filter((template) => categories.some((category) => category === template.template_category));
}

function getDisplayTemplateGroupByTemplateCategory(categoryKey?: TemplateCategoryKey | null) {
  return DISPLAY_TEMPLATE_CATEGORY_GROUPS.find((group) =>
    group.categoryKeys.some((category) => category === categoryKey)
  ) ?? DISPLAY_TEMPLATE_CATEGORY_GROUPS[0];
}

function getDisplayTemplateCategoriesByGroup(groupKey: DisplayTemplateGroupKey) {
  return getTemplateCategoryKeysForDisplayGroup(groupKey);
}

function getTemplatesByDisplayGroup(
  templates: readonly TemplateCatalogItem[],
  groupKey: DisplayTemplateGroupKey,
) {
  const categories = getDisplayTemplateCategoriesByGroup(groupKey);

  if (categories.length === 0) {
    return [];
  }

  return templates.filter((template) => categories.some((category) => category === template.template_category));
}

function getFallbackTemplateCategoriesWithTemplates(templates: readonly TemplateCatalogItem[]) {
  return TEMPLATE_CATEGORIES.filter((category) =>
    templates.some((template) => template.template_category === category.key)
  );
}

function validatePersonName(label: string, value: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return `${josa(label, "을")} 입력해주세요.`;
  }

  if (trimmed.length > 30) {
    return `${josa(label, "은")} 최대 30자까지 입력할 수 있습니다.`;
  }

  return null;
}

function getMenuAddressError(value: string) {
  if (!value) return "주소는 최소 3자 이상 입력해주세요.";
  if (/[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(value)) return "한글은 사용할 수 없습니다. 영문 소문자, 숫자, 하이픈(-)으로 입력해주세요.";
  if (/\s/.test(value)) return "공백은 사용할 수 없습니다. 단어 사이는 하이픈(-)으로 연결해주세요.";
  if (!/^[a-z0-9-]+$/.test(value)) return "특수문자는 사용할 수 없습니다. 영문 소문자, 숫자, 하이픈(-)만 사용할 수 있습니다.";
  if (value.length < 3) return "주소는 최소 3자 이상 입력해주세요.";
  if (value.length > 40) return "주소는 최대 40자까지 입력할 수 있습니다.";
  if (value.startsWith("-") || value.endsWith("-")) return "주소는 하이픈으로 시작하거나 끝날 수 없습니다.";
  return null;
}

function getUiStateClassName(type: UiState["type"]) {
  if (type === "success") {
    return "border-emerald-100 bg-emerald-50 text-emerald-700";
  }

  if (type === "error") {
    return "border-red-100 bg-red-50 text-red-700";
  }

  return "border-zinc-200 bg-zinc-50 text-zinc-600";
}

function normalizeRecoverablePaymentId(value: string) {
  const paymentId = value.trim();

  if (!paymentId || paymentId.length > 120 || !/^[A-Za-z0-9._:-]+$/.test(paymentId)) {
    return "";
  }

  return paymentId;
}

function readPendingPaymentCompletion() {
  if (typeof window === "undefined") return null;

  try {
    const rawValue = window.sessionStorage.getItem(DISPLAY_PAYMENT_COMPLETION_STORAGE_KEY);
    if (!rawValue) return null;

    const parsed = JSON.parse(rawValue) as Partial<PendingPaymentCompletion>;
    const paymentId = normalizeRecoverablePaymentId(typeof parsed.paymentId === "string" ? parsed.paymentId : "");

    if (!paymentId || !parsed.order || typeof parsed.order !== "object" || typeof parsed.savedAt !== "number") {
      return null;
    }

    return {
      paymentId,
      order: parsed.order as DraftMenuOrderPayload,
      savedAt: parsed.savedAt,
    } satisfies PendingPaymentCompletion;
  } catch {
    return null;
  }
}

function createPendingPaymentCompletion(paymentId: string, order: DraftMenuOrderPayload): PendingPaymentCompletion {
  return { paymentId, order, savedAt: Date.now() };
}

function writePendingPaymentCompletion(pendingCompletion: PendingPaymentCompletion) {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(DISPLAY_PAYMENT_COMPLETION_STORAGE_KEY, JSON.stringify(pendingCompletion));
  } catch {
    // Recovery storage is best-effort only. The live form payload is still available in the current session.
  }
}

function clearPendingPaymentCompletion() {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.removeItem(DISPLAY_PAYMENT_COMPLETION_STORAGE_KEY);
  } catch {
    // Ignore browser storage failures.
  }
}

function getAgreementModalTitle(key: AgreementKey) {
  if (key === "terms") return "서비스 이용약관 및 플랜별 이용 조건";
  if (key === "privacy") return "개인정보 수집 및 이용 동의";
  return "부적절한 사용 및 콘텐츠 정책";
}

export default function ApplyOrderForm({
  templates,
  userEmail,
  userId,
  storeId,
  channelKey,
  billingChannelKey,
  mockEnabled,
  mochaForestCheckoutSafeMockEnabled = false,
  serviceType = "menu",
  displayCheckoutQaEnabled = false,
  initialBasicProductKey = businessBasicMonthlyProduct.product_key,
  initialTemplateKey = "",
  initialMenuDesignId = "",
  monthlyFreeTrialAvailable = false,
  monthlyFreeTrialFirstBillingDate = "",
  initialRecoverPaymentId = "",
  initialRecoverSubscriptionId = "",
  representativeCheckEnabled = false,
  identityChannelKey = null,
  openApplication = null,
  initialChanging = false,
}: ApplyOrderFormProps) {
  // 진행 중인 신청이 있으면 적었던 내용을 채워 둔다. 템플릿은 지금 고른 것이다.
  const savedOrder = openApplication?.order;
  const saved = (key: string) => (typeof savedOrder?.[key] === "string" ? savedOrder[key] as string : "");
  const router = useRouter();
  const paymentActionInFlightRef = useRef(false);
  const businessPurchaseAttemptRef = useRef<PendingBusinessPurchaseAttempt | null>(null);
  const isMenuService = serviceType === "menu";
  const isScreenService = serviceType === "screen";
  const isOrderService = serviceType === "order";
  // 디스플레이는 사업자 전용 상품이다 (2026-12-10 판매 시작).
  const isDisplayBusinessOnly = isScreenService;
  const serviceTemplates = useMemo(() => [...templates], [templates]);
  const currentPlanKey = servicePlanKeys[serviceType];
  const firstCategory = TEMPLATE_CATEGORIES[0].key;
  const requestedTemplate = serviceTemplates.find((template) => template.key === initialTemplateKey);
  const requestedInitialBasicProduct = getBasicPaymentProduct(initialBasicProductKey) ?? businessBasicMonthlyProduct;
  const isRequestedProductForNewSale = basicProductCards.some(
    ({ product }) => product.product_key === requestedInitialBasicProduct.product_key,
  );
  const initialBasicProduct = isRequestedProductForNewSale && serviceTemplates.some((template) =>
    isDiningProductCompatibleWithTemplate(requestedInitialBasicProduct.product_key, template.key)
  )
    ? requestedInitialBasicProduct
    : businessBasicMonthlyProduct;
  const compatibleRequestedTemplate = requestedTemplate && isDiningProductCompatibleWithTemplate(initialBasicProduct.product_key, requestedTemplate.key)
    ? requestedTemplate
    : undefined;
  const firstTemplate = compatibleRequestedTemplate
    ?? serviceTemplates.find((template) => template.template_category === firstCategory && isDiningProductCompatibleWithTemplate(initialBasicProduct.product_key, template.key))
    ?? serviceTemplates.find((template) => isDiningProductCompatibleWithTemplate(initialBasicProduct.product_key, template.key))
    ?? serviceTemplates[0]
    ?? templates[0];
  const firstMenuTemplateGroup = getMenuTemplateGroupByTemplateCategory(firstTemplate?.template_category).key;
  const firstDisplayTemplateGroup = getDisplayTemplateGroupByTemplateCategory(firstTemplate?.template_category).key;
  const [selectedMenuDesignId, setSelectedMenuDesignId] = useState(() => {
    if (isScreenService) return getDisplayStarterDesignId(initialMenuDesignId, firstTemplate?.key) ?? firstTemplate?.key ?? "display_menu_a";
    const requestedDesign = getNewMenuPlanSelection(initialBasicProduct.product_key, initialMenuDesignId, firstTemplate?.key);
    if (requestedDesign) return requestedDesign.designId;
    if (compatibleRequestedTemplate) return compatibleRequestedTemplate.key;
    const service = initialBasicProduct.product_key === "business_basic_multi_monthly" ? "dining" : "basic";
    return catalogDesigns.find(design => design.service === service && design.kind === "standard")?.id
      ?? firstTemplate?.key
      ?? "basic-first-column";
  });
  const selectedMenuDesign = getCatalogDesign(selectedMenuDesignId);
  const selectedDesignKind = selectedMenuDesign?.kind ?? "designer";
  const [selectedBasicProductKey, setSelectedBasicProductKey] = useState<BasicProductKey>(initialBasicProduct.product_key);
  // 이용 범위 (2026-12-10, PlanApply 시안): 체험 30일 동안은 어차피 ③이 다 열리니 ③을 먼저 골라 둔다.
  const [selectedServiceTier, setSelectedServiceTier] = useState<ServiceTier>(() => SERVICE_TIERS.find((tier) => tier === saved("serviceTier")) ?? "operations");
  const menuServiceTier = isMenuService ? selectedServiceTier : undefined;
  const [selectedDisplayProductKey, setSelectedDisplayProductKey] = useState<PaymentProductKey>(businessDisplayMonthlyProduct.product_key);
  const activeProduct = useMemo<PaidApplyProduct>(() => {
    if (isMenuService) {
      const base = getBasicPaymentProduct(selectedBasicProductKey) ?? businessBasicMonthlyProduct;
      const quote = getMenuPlanSelection(base.product_key, selectedMenuDesignId, undefined, selectedServiceTier);
      return quote ? {...base, amount: quote.regularAmount, regular_amount: quote.regularAmount, label: `${quote.service === "basic" ? "베이직" : "다이닝"} 월 구독`} : base;
    }
    if (isScreenService) {
      return displayPaymentProducts.find((product) => product.product_key === selectedDisplayProductKey)
        ?? businessDisplayMonthlyProduct;
    }
    return serviceProducts[serviceType];
  }, [isMenuService, isScreenService, selectedBasicProductKey, selectedDisplayProductKey, serviceType, selectedMenuDesignId, selectedServiceTier]);
  const activeDiningTier = isMenuService ? getDiningProductTier(activeProduct.product_key) : null;
  const eligibleServiceTemplates = useMemo(
    () => isMenuService
      ? serviceTemplates.filter((template) => isDiningProductCompatibleWithTemplate(selectedBasicProductKey, template.key))
      : serviceTemplates,
    [isMenuService, selectedBasicProductKey, serviceTemplates],
  );
  const firstEligibleTemplate = eligibleServiceTemplates.find((template) => template.template_category === firstCategory)
    ?? eligibleServiceTemplates[0]
    ?? firstTemplate;
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategoryKey>(firstTemplate?.template_category ?? firstCategory);
  const [selectedMenuTemplateGroup, setSelectedMenuTemplateGroup] = useState<MenuTemplateGroupKey>(firstMenuTemplateGroup);
  const [selectedDisplayTemplateGroup, setSelectedDisplayTemplateGroup] = useState<DisplayTemplateGroupKey>(firstDisplayTemplateGroup);
  const [agreements, setAgreements] = useState(initialAgreements);
  const [activeAgreement, setActiveAgreement] = useState<AgreementKey | null>(null);
  const [businessVerificationState, setBusinessVerificationState] = useState<BusinessVerificationState>(() => saved("businessProfileId")
    ? { type: "verified", message: "사업자 인증이 완료되었습니다.", result: { businessProfileId: saved("businessProfileId"), representativeChecked: openApplication?.status === "approved" } }
    : { type: "idle", message: "사업자등록번호, 대표자명, 개업일자, 상호명을 입력한 뒤 확인합니다." });
  const businessTrialUsed = businessVerificationState.type === "verified" && businessVerificationState.result.freeTrialAvailable === false;
  const shouldStartFreeTrial =
    monthlyFreeTrialAvailable &&
    !businessTrialUsed &&
    isBusinessFreeTrialProduct(activeProduct.product_key);
  const [changingApplication, setChangingApplication] = useState(initialChanging);
  const [documentsOpen, setDocumentsOpen] = useState(false);
  const [applicationSent, setApplicationSent] = useState(false);
  const [uiState, setUiState] = useState<UiState>({ type: "idle", message: null });
  const [promotionCodeInput, setPromotionCodeInput] = useState("OPEN");
  const [promotionState, setPromotionState] = useState<PromotionUiState>(() =>
    getOpenPromotionSnapshot(businessBasicMonthlyProduct.product_key)
      ? { type: "success", message: "오픈 얼리버드 할인이 적용되었습니다." }
      : { type: "idle", message: null },
  );
  const [appliedPromotion, setAppliedPromotion] = useState<AppliedPromotionSnapshot | null | undefined>(undefined);
  const canUsePromotionCode = Boolean(activeProduct.product_key && isOpenPromotionProduct(activeProduct.product_key));
  const defaultOpenPromotion = useMemo(
    () => canUsePromotionCode ? getOpenPromotionSnapshot(activeProduct.product_key, new Date(), isMenuService ? selectedMenuDesignId : undefined, menuServiceTier) : null,
    [activeProduct.product_key, canUsePromotionCode, isMenuService, selectedMenuDesignId, menuServiceTier],
  );
  const activePromotion = canUsePromotionCode
    ? appliedPromotion === undefined
      ? defaultOpenPromotion
      : appliedPromotion
    : null;
  const checkoutAmount = getPromotionAwareChargeAmount(activeProduct.product_key, activePromotion, isMenuService ? selectedMenuDesignId : undefined, menuServiceTier) ?? activeProduct.amount;
  const [pendingPaymentCompletion, setPendingPaymentCompletion] = useState<PendingPaymentCompletion | null>(null);
  const [recoveryPaymentIdInput, setRecoveryPaymentIdInput] = useState(() => {
    return normalizeRecoverablePaymentId(initialRecoverPaymentId);
  });
  const [recoverySubscriptionIdInput, setRecoverySubscriptionIdInput] = useState(initialRecoverSubscriptionId);
  const [slugState, setSlugState] = useState<SlugState>({ slug: "", type: "idle", message: MENU_ADDRESS_HELPER_TEXT });
  // The purchase page has no picker: start from the chosen design's own template, or the server refuses the
  // design/template pair ("선택한 요금제와 디자인이 일치하지 않습니다") for every template but the first one.
  const initialFormTemplate = (isMenuService ? eligibleServiceTemplates.find((template) => template.key === selectedMenuDesign?.templateKey) : undefined)
    ?? firstEligibleTemplate;
  const [form, setForm] = useState<FormState>({
    buyerType: isDisplayBusinessOnly || initialBasicProduct.requires_business_verification ? "business" : "individual",
    template_category: initialFormTemplate?.template_category ?? firstCategory,
    template_key: initialFormTemplate?.key ?? "",
    menuName: saved("menuName"),
    desiredSlug: saved("desiredSlug"),
    restaurantName: saved("restaurantName"),
    restaurantAddress: saved("restaurantAddress"),
    restaurantPhone: saved("restaurantPhone"),
    buyerName: saved("buyerName"),
    buyerPhone: saved("buyerPhone"),
    buyerEmail: saved("buyerEmail") || userEmail,
    restaurantType: "",
    screenPurpose: DISPLAY_TEMPLATE_CATEGORY_GROUPS[0].label,
    screenTemplateCategory: firstDisplayTemplateGroup,
    businessName: saved("businessName"),
    representativeName: saved("representativeName"),
    businessNumber: saved("businessNumber"),
    businessOpeningDate: saved("businessOpeningDate"),
    businessPhone: saved("businessPhone"),
    tableCount: "",
    posUsage: "",
    paymentPreference: "",
    kitchenDashboard: "",
    callFeature: "",
    launchTimeline: "",
    additionalRequests: "",
  });

  // 대표자 휴대폰 본인인증 (2027-01-02). 휴대폰에서는 인증 화면으로 나갔다 돌아오므로 적던 내용을 잠깐 둔다.
  const phoneCheck = useRepresentativePhoneCheck({
    storeId,
    channelKey: representativeCheckEnabled ? identityChannelKey : null,
    onLeave: () => keepDraft(),
    onStay: () => dropDraft(),
    onChecked: (checkedAt) => setBusinessVerificationState((current) => current.type === "verified"
      ? { ...current, result: { ...current.result, representativeChecked: true, representativeCheckedAt: checkedAt } }
      : current),
  });
  const resumeReturnRef = useRef<((returned: PortOneReturn, checkout: PendingCheckout | undefined) => Promise<void>) | null>(null);

  // 카드 등록·결제 화면에서 뒤로 돌아오면 멈춰 있던 '처리 중'을 푼다.
  useEffect(() => {
    const unfreeze = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      paymentActionInFlightRef.current = false;
      setUiState({ type: "idle", message: null });
    };
    window.addEventListener("pageshow", unfreeze);
    return () => window.removeEventListener("pageshow", unfreeze);
  }, []);

  useEffect(() => {
    let isActive = true;
    let scrollTimer: number | undefined;
    queueMicrotask(() => {
      if (!isActive) return;
      const { url, path, returned } = splitPortOneReturn(window.location.href);
      const draft = takeApplyDraft<ApplyDraft>(userId, path);
      if (draft) {
        setForm((current) => ({ ...current, ...draft.form, template_key: current.template_key, template_category: current.template_category }));
        setAgreements(draft.agreements);
        setSelectedServiceTier(draft.serviceTier);
        setBusinessVerificationState(draft.verification);
        setAppliedPromotion(draft.promotion);
      } else {
        const early = readEarlyInput(document);
        setForm((current) => withEarlyInput(current, early.text));
        setAgreements((current) => {
          const next = { ...current };
          for (const key of Object.keys(agreementLabels) as AgreementKey[]) next[key] = early.checks.all || (early.checks[key] ?? current[key]);
          return next;
        });
        setSelectedServiceTier((current) => SERVICE_TIERS.find((tier) => tier === early.text.serviceTier) ?? current);
      }
      if (!returned) return;
      window.history.replaceState(null, "", url);
      if (!draft && returned.kind === "identity") return;
      void resumeReturnRef.current?.(returned, draft?.checkout);
      // 채운 내용으로 화면 높이가 바뀐 뒤에 내려간다.
      const target = returned.kind === "identity" ? "representative-check" : "apply-checkout-message";
      scrollTimer = window.setTimeout(() => document.getElementById(target)?.scrollIntoView({ block: "center", behavior: "instant" }), 100);
    });
    return () => { isActive = false; window.clearTimeout(scrollTimer); };
  }, [userId]);

  useEffect(() => {
    let isActive = true;

    queueMicrotask(() => {
      if (!isActive) return;

      const storedCompletion = readPendingPaymentCompletion();
      setPendingPaymentCompletion(storedCompletion);

      if (!normalizeRecoverablePaymentId(initialRecoverPaymentId) && storedCompletion?.paymentId) {
        setRecoveryPaymentIdInput((currentValue) => currentValue || storedCompletion.paymentId);
      }
    });

    return () => {
      isActive = false;
    };
  }, [initialRecoverPaymentId]);

  const filteredTemplates = useMemo(() => {
    if (isMenuService) {
      return getTemplatesByMenuGroup(eligibleServiceTemplates, selectedMenuTemplateGroup);
    }

    if (isScreenService) {
      return getTemplatesByDisplayGroup(eligibleServiceTemplates, selectedDisplayTemplateGroup);
    }

    return eligibleServiceTemplates.filter((template) => template.template_category === selectedCategory);
  }, [eligibleServiceTemplates, isMenuService, isScreenService, selectedCategory, selectedDisplayTemplateGroup, selectedMenuTemplateGroup]);
  const fallbackTemplateCategories = useMemo(() => getFallbackTemplateCategoriesWithTemplates(eligibleServiceTemplates), [eligibleServiceTemplates]);

  const selectedTemplate = useMemo(
    () => form.template_key ? eligibleServiceTemplates.find((template) => template.key === form.template_key) : undefined,
    [eligibleServiceTemplates, form.template_key]
  );
  const hasSelectableTemplate = Boolean(selectedTemplate && form.template_key);
  const currentPlanRequiresBusinessInfo = requiresBusinessInfo(currentPlanKey);
  const currentPlanAllowsIndividual = canIndividualPurchasePlan(currentPlanKey);
  const activeProductRequiresBusinessVerification = Boolean(activeProduct.requires_business_verification);
  const isSubscriptionProduct = activeProduct.payment_type === "subscription";
  const selectedScreenTemplateCategory = getScreenTemplateCategoryByKey(form.screenTemplateCategory);
  const businessTypeOptions = getBusinessTypeOptions(serviceType);
  const orderSetup = useMemo<OrderSetupPayload>(
    () => ({
      tableCount: nullable(form.tableCount),
      posUsage: nullable(form.posUsage),
      paymentPreference: nullable(form.paymentPreference),
      kitchenDashboard: nullable(form.kitchenDashboard),
      callFeature: nullable(form.callFeature),
      launchTimeline: nullable(form.launchTimeline),
      additionalRequests: nullable(form.additionalRequests),
    }),
    [form.additionalRequests, form.callFeature, form.kitchenDashboard, form.launchTimeline, form.paymentPreference, form.posUsage, form.tableCount]
  );
  const screenSetup = useMemo<ScreenSetupPayload>(
    () => ({
      purpose: nullable(form.screenPurpose),
      templateCategory: selectedScreenTemplateCategory.label,
    }),
    [form.screenPurpose, selectedScreenTemplateCategory.label]
  );

  const payload = useMemo<DraftMenuOrderPayload>(
    () => ({
      menuDesignId: isMenuService || isScreenService ? selectedMenuDesignId : undefined,
      serviceTier: menuServiceTier,
      product_key: activeProduct.product_key,
      plan_type: activeProduct.plan_type,
      payment_type: activeProduct.payment_type,
      billing_cycle: activeProduct.billing_cycle,
      plan_key: currentPlanKey,
      template_category: form.template_category,
      template_key: form.template_key,
      menuName: form.menuName.trim(),
      desiredSlug: normalizeMenuAddressInput(form.desiredSlug),
      restaurantName: form.restaurantName.trim(),
      restaurantCategory: isScreenService ? selectedScreenTemplateCategory.label : getBasicTemplateCategoryLabel(form.template_category),
      restaurantType: form.restaurantType || (isMenuService || isScreenService ? form.template_category : null),
      restaurantAddress: form.restaurantAddress.trim(),
      restaurantPhone: form.restaurantPhone.trim(),
      openingHours: null,
      mapUrl: null,
      introTitle: null,
      introDescription: null,
      brandDescription: null,
      menuCoverTitle: null,
      menuCoverDescription: null,
      menuCoverLabel: isScreenService ? "DIGITAL MENU BOARD" : getDefaultBusinessCoverLabel(form.restaurantType || form.template_category),
      aboutDescription: null,
      orderSetup: isOrderService ? orderSetup : null,
      screenSetup: isScreenService ? screenSetup : null,
      notes: isOrderService ? getOrderSetupNotes(orderSetup) : isScreenService ? getScreenSetupNotes(screenSetup) : null,
      buyerType: activeProductRequiresBusinessVerification ? "business" : form.buyerType,
      buyerName: form.buyerName.trim(),
      buyerPhone: form.buyerPhone.trim(),
      buyerEmail: form.buyerEmail.trim(),
      businessName: activeProductRequiresBusinessVerification || form.buyerType === "business" ? form.businessName.trim() : null,
      businessProfileId: businessVerificationState.type === "verified" ? businessVerificationState.result.businessProfileId ?? null : null,
      representativeName: activeProductRequiresBusinessVerification || form.buyerType === "business" ? form.representativeName.trim() : null,
      businessNumber: activeProductRequiresBusinessVerification || form.buyerType === "business" ? nullable(form.businessNumber) : null,
      businessOpeningDate: activeProductRequiresBusinessVerification || form.buyerType === "business" ? nullable(form.businessOpeningDate) : null,
      businessPhone: activeProductRequiresBusinessVerification || form.buyerType === "business" ? nullable(form.businessPhone) : null,
      termsAccepted: agreements.terms,
      privacyAccepted: agreements.privacy,
      contentPolicyAccepted: agreements.contentPolicy,
      marketingAccepted: agreements.marketing,
      consentAgreedAt: agreements.terms && agreements.privacy && agreements.contentPolicy ? new Date().toISOString() : null,
      consentContext: activeProduct.product_key === personalTrialBasicProduct.product_key ? "personal_trial_apply" : "paid_apply",
      promotionCode: activePromotion?.promotionCode ?? null,
      promotion: activePromotion,
      amount: checkoutAmount,
    }),
    [
      activeProduct,
      activeProductRequiresBusinessVerification,
      agreements,
      activePromotion,
      checkoutAmount,
      selectedMenuDesignId,
      menuServiceTier,
      businessVerificationState,
      currentPlanKey,
      form,
      isMenuService,
      isOrderService,
      isScreenService,
      orderSetup,
      screenSetup,
      selectedScreenTemplateCategory.label,
    ]
  );

  const isPortOneReady = Boolean(storeId && channelKey);
  const isBillingPortOneReady = Boolean(storeId && billingChannelKey);
  const isDevelopment = process.env.NODE_ENV !== "production";
  const isMochaForestCheckoutTemplate = payload.template_key === "cafe_mocha_forest_a";
  const canUseMochaForestSafeMock =
    mochaForestCheckoutSafeMockEnabled &&
    isDevelopment &&
    mockEnabled &&
    isMochaForestCheckoutTemplate;
  const hasInitialRecoveryParams =
    Boolean(normalizeRecoverablePaymentId(initialRecoverPaymentId)) || Boolean(initialRecoverSubscriptionId.trim());
  const canShowPaymentCompletionRecovery = isScreenService && displayCheckoutQaEnabled && isDevelopment && hasInitialRecoveryParams;
  const menuAddressError = getMenuAddressError(payload.desiredSlug);
  const isSlugValid = !menuAddressError && isValidMenuSlug(payload.desiredSlug);
  const visibleSlugState = useMemo<SlugState>(() => {
    if (!hasSelectableTemplate) {
      return {
        slug: payload.desiredSlug,
        type: "idle",
        message: isScreenService ? "아티메뉴 디스플레이 템플릿 준비 후 공개 주소를 확인할 수 있습니다." : MENU_ADDRESS_HELPER_TEXT,
      };
    }

    if (!payload.desiredSlug) {
      return { slug: "", type: "idle", message: MENU_ADDRESS_HELPER_TEXT };
    }

    if (!isSlugValid) {
      return { slug: payload.desiredSlug, type: "unavailable", message: menuAddressError ?? "메뉴판 주소 형식이 올바르지 않습니다." };
    }

    if (slugState.slug !== payload.desiredSlug) {
      return { slug: payload.desiredSlug, type: "checking", message: "메뉴판 주소를 확인하고 있습니다." };
    }

    return slugState;
  }, [hasSelectableTemplate, isScreenService, isSlugValid, menuAddressError, payload.desiredSlug, slugState]);
  const isSlugAvailable = visibleSlugState.type === "available";
  const menuNameError = getRequiredMessage(isScreenService ? "디스플레이 이름" : "메뉴판 이름", payload.menuName);
  const restaurantNameError = getRequiredMessage("레스토랑 이름", payload.restaurantName);
  const restaurantTypeError = isOrderService && !form.restaurantType ? "업종을 선택해주세요." : null;
  const visibleRestaurantTypeError = isOrderService && !form.restaurantType && (form.menuName.trim() || form.restaurantName.trim() || form.desiredSlug.trim()) ? restaurantTypeError : null;
  const templateSelectionError = !hasSelectableTemplate
    ? isScreenService
      ? "현재 선택 가능한 아티메뉴 디스플레이 템플릿이 준비 중입니다."
      : "선택 가능한 템플릿이 있는 카테고리를 선택해주세요."
    : (isMenuService || isScreenService) && filteredTemplates.length === 0
      ? "선택 가능한 템플릿이 있는 카테고리를 선택해주세요."
      : null;
  const restaurantAddressError = payload.restaurantAddress.length > MENU_FIELD_LIMITS.menuSites.restaurantAddress
    ? `매장 주소는 최대 ${MENU_FIELD_LIMITS.menuSites.restaurantAddress}자까지 입력할 수 있습니다.`
    : null;
  const restaurantPhoneError = validatePhoneNumber(payload.restaurantPhone);
  const buyerNameError = validatePersonName("담당자명", payload.buyerName);
  const buyerPhoneError = validatePhoneNumber(payload.buyerPhone);
  const buyerEmailError = getRequiredMessage("담당자 이메일", payload.buyerEmail) ?? (isEmail(payload.buyerEmail) ? null : "올바른 이메일 형식으로 입력해주세요.");
  const isBusinessBuyer = activeProductRequiresBusinessVerification || form.buyerType === "business";
  const businessNameError = isBusinessBuyer ? validateBusinessName(form.businessName) : null;
  const representativeNameError = isBusinessBuyer ? validatePersonName("대표자명", form.representativeName) : null;
  const businessNumberError = isBusinessBuyer
    ? form.businessNumber.trim()
      ? isBusinessNumber(form.businessNumber)
        ? null
        : "사업자등록번호는 숫자 10자리로 입력해주세요."
      : "사업자등록번호를 입력해주세요."
    : null;
  const businessOpeningDateError = isBusinessBuyer
    ? form.businessOpeningDate.trim()
      ? null
      : "개업일자를 입력해주세요."
    : null;
  const businessPhoneError = isBusinessBuyer && form.businessPhone.trim() ? validatePhoneNumber(form.businessPhone) : null;
  const hasVerifiedBusinessProfile =
    businessVerificationState.type === "verified" && Boolean(businessVerificationState.result.businessProfileId);
  const isBusinessVerificationChecking = businessVerificationState.type === "checking";
  const isBaseFormReady =
    !menuNameError &&
    isSlugValid &&
    isSlugAvailable &&
    hasSelectableTemplate &&
    !templateSelectionError &&
    !restaurantNameError &&
    !restaurantTypeError &&
    !restaurantAddressError &&
    !restaurantPhoneError &&
    !buyerNameError &&
    !buyerPhoneError &&
    !buyerEmailError &&
    !businessNameError &&
    !representativeNameError &&
    !businessNumberError &&
    !businessOpeningDateError &&
    !businessPhoneError &&
    agreements.terms &&
    agreements.privacy &&
    agreements.contentPolicy;
  const isFormReady = isBaseFormReady && (!activeProductRequiresBusinessVerification || hasVerifiedBusinessProfile);
  const isLoading = uiState.type === "loading";
  const paymentButtonDisabled = !isFormReady || isLoading;
  const businessPaymentActionMessage = activeProductRequiresBusinessVerification
    ? isBusinessVerificationChecking
      ? "사업자 정보를 확인하고 있습니다. 확인이 끝날 때까지 기다려주세요."
      : hasVerifiedBusinessProfile
        ? isSubscriptionProduct
          ? shouldStartFreeTrial
            ? `사업자 인증이 완료되었습니다. 결제수단 등록 후 30일 무료체험이 시작되며 ${monthlyFreeTrialFirstBillingDate}에 첫 결제가 진행됩니다.`
            : "사업자 인증이 완료되었습니다. 빌링키를 발급한 뒤 첫 결제를 진행합니다."
          : "사업자 인증이 완료되었습니다. 결제를 진행합니다."
        : businessVerificationState.type === "failed"
          ? "사업자 정보가 확인되지 않았습니다. 입력 정보를 다시 확인해주세요."
          : isSubscriptionProduct
            ? "사업자 월/연 정기결제는 사업자 인증 완료 후 진행할 수 있습니다."
            : "사업자 결제는 사업자 인증 완료 후 진행할 수 있습니다."
    : null;

  const paymentButtonLabel = isLoading
    ? "처리 중..."
    : isScreenService && !hasSelectableTemplate
      ? "아티메뉴 디스플레이 템플릿 준비 중"
      : activeProductRequiresBusinessVerification && !hasVerifiedBusinessProfile
        ? isBusinessVerificationChecking
          ? "사업자 인증 확인 중"
          : "사업자 인증 후 진행 가능"
      : isSubscriptionProduct
        ? "신청하고 결제하기"
        : visibleSlugState.type === "checking"
          ? "메뉴판 주소 확인 중..."
          : isPortOneReady
            ? "신청하고 결제하기"
            : isDevelopment && mockEnabled
              ? "신청하고 결제하기"
              : "결제 설정 필요";

  useEffect(() => {
    const slug = normalizeMenuAddressInput(form.desiredSlug);

    if (!hasSelectableTemplate) {
      return;
    }

    if (!slug || getMenuAddressError(slug)) {
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setSlugState({ slug, type: "checking", message: "메뉴판 주소를 확인하고 있습니다." });

      try {
        const response = await fetch(`/api/menu-sites/slug-availability?slug=${encodeURIComponent(slug)}`, {
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
          signal: controller.signal,
        });
        const result = await readSlugAvailabilityResponse(response);

        if (!response.ok) {
          setSlugState({ slug, type: "error", message: result.message ?? "주소 확인 중 오류가 발생했습니다." });
          return;
        }

        setSlugState({
          slug,
          type: result.available ? "available" : "unavailable",
          message: result.message ?? (result.available ? "사용 가능한 주소입니다." : "이미 사용 중인 공개 주소입니다. 다른 주소를 입력해주세요."),
        });
      } catch (error) {
        if (!controller.signal.aborted) {
          setSlugState({
            slug,
            type: "error",
            message: error instanceof Error ? error.message : "주소 확인 중 오류가 발생했습니다.",
          });
        }
      }
    }, 350);

    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [form.desiredSlug, hasSelectableTemplate]);

  useEffect(() => {
    if (!activeAgreement) {
      return;
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActiveAgreement(null);
      }
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [activeAgreement]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({
      ...current,
      ...(isDisplayBusinessOnly ? { buyerType: "business" as BuyerType } : {}),
      [key]: key === "desiredSlug" ? normalizeMenuAddressInput(String(value)) : key === "businessNumber" ? formatBusinessNumber(String(value)) : value,
      ...(isDisplayBusinessOnly && key === "buyerType" ? { buyerType: "business" as BuyerType } : {}),
    }));

    if (["businessName", "representativeName", "businessNumber", "businessOpeningDate"].includes(String(key))) {
      phoneCheck.reset();
      setBusinessVerificationState({
        type: "idle",
        message: "사업자등록번호, 대표자명, 개업일자, 상호명을 입력한 뒤 확인합니다.",
      });
    }
  }

  function selectBasicProduct(product: BasicPaymentProduct) {
    const compatibleTemplates = serviceTemplates.filter((template) =>
      isDiningProductCompatibleWithTemplate(product.product_key, template.key),
    );
    const fallbackTemplate = compatibleTemplates[0];
    const nextTemplate = compatibleTemplates.find((template) => template.key === form.template_key) ?? fallbackTemplate;
    if (nextTemplate) {
      setSelectedMenuTemplateGroup(getMenuTemplateGroupByTemplateCategory(nextTemplate.template_category).key);
      setSelectedCategory(nextTemplate.template_category);
    }
    const nextService = product.product_key === "business_basic_multi_monthly" ? "dining" : "basic";
    const nextDesign = catalogDesigns.find(d => d.service === nextService && d.kind === selectedDesignKind);
    if (nextDesign) { setSelectedMenuDesignId(nextDesign.id); setForm(current => ({...current, template_key: nextDesign.templateKey as TemplateKey, template_category: getTemplateCategoryFromKey(nextDesign.templateKey) ?? current.template_category})); }
    setSelectedBasicProductKey(product.product_key);
    setUiState({ type: "idle", message: null });
    setPromotionCodeInput("OPEN");
    setPromotionState(
      getOpenPromotionSnapshot(product.product_key)
        ? { type: "success", message: "오픈 얼리버드 할인이 적용되었습니다." }
        : { type: "idle", message: null },
    );
    setAppliedPromotion(undefined);
    setForm((current) => ({
      ...current,
      buyerType: product.requires_business_verification ? "business" : "individual",
      ...(!isDiningProductCompatibleWithTemplate(product.product_key, current.template_key) && fallbackTemplate
        ? {
            template_category: fallbackTemplate.template_category,
            template_key: fallbackTemplate.key,
          }
        : {}),
    }));
    setBusinessVerificationState({
      type: "idle",
      message: "사업자 월 구독은 국세청 사업자 인증 성공 후 자동결제를 진행합니다.",
    });
  }

  function selectDisplayProduct(product: DisplayPaymentProduct) {
    setSelectedDisplayProductKey(product.product_key);
    setUiState({ type: "idle", message: null });
    setPromotionCodeInput("OPEN");
    setPromotionState(
      getOpenPromotionSnapshot(product.product_key)
        ? { type: "success", message: "오픈 얼리버드 할인이 적용되었습니다." }
        : { type: "idle", message: null },
    );
    setAppliedPromotion(undefined);
    setForm((current) => ({
      ...current,
      buyerType: "business",
    }));
    setBusinessVerificationState({
      type: "idle",
      message: "디스플레이 월 구독은 사업자 인증 성공 후 빌링키 월 자동결제를 진행합니다.",
    });
  }

  function updateRestaurantType(value: FormState["restaurantType"]) {
    setForm((current) => {
      return {
        ...current,
        restaurantType: value,
      };
    });
  }

  function toggleAgreement(key: AgreementKey) {
    setAgreements((current) => ({
      ...current,
      [key]: !current[key],
    }));
  }

  function toggleAllAgreements(checked: boolean) {
    setAgreements({
      terms: checked,
      privacy: checked,
      contentPolicy: checked,
      marketing: checked,
    });
  }

  async function handleBusinessVerificationCheck() {
    if (businessNameError || representativeNameError || businessNumberError || businessOpeningDateError || businessPhoneError) {
      setBusinessVerificationState({
        type: "failed",
        message: businessNameError ?? representativeNameError ?? businessNumberError ?? businessOpeningDateError ?? businessPhoneError ?? "사업자 정보를 다시 확인해주세요.",
      });
      return;
    }

    setBusinessVerificationState({
      type: "checking",
      message: "사업자 정보를 확인하고 있습니다.",
    });

    try {
      const response = await fetch("/api/business/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          businessName: form.businessName,
          representativeName: form.representativeName,
          businessRegistrationNumber: form.businessNumber,
          openingDate: form.businessOpeningDate,
          phone: form.businessPhone,
        }),
      });
      const result = (await response.json()) as BusinessVerificationResponse;

      if (!response.ok || !result.ok || !result.verified) {
        setBusinessVerificationState({
          type: "failed",
          message: result.message ?? "입력한 사업자 정보가 국세청 정보와 일치하지 않습니다.",
          stopReason: result.stopReason,
        });
        return;
      }

      setBusinessVerificationState({
        type: "verified",
        message: result.message ?? "사업자 인증이 완료되었습니다.",
        result,
      });
    } catch {
      setBusinessVerificationState({
        type: "failed",
        message: "사업자 정보 확인 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
      });
    }
  }

  async function completePayment(paymentId: string, orderPayload: DraftMenuOrderPayload = payload) {
    const response = await fetch("/api/payment/complete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        paymentId,
        order: orderPayload,
      }),
    });
    const result = (await response.json()) as PaymentCompleteResponse;

    if (!response.ok || !result.ok) {
      throw new Error(getPaymentCompleteErrorMessage(result));
    }

    clearPendingPaymentCompletion();
    setPendingPaymentCompletion(null);
    router.push(`/success?${result.menuSiteId ? `menuSiteId=${encodeURIComponent(result.menuSiteId)}` : `slug=${encodeURIComponent(result.slug ?? orderPayload.desiredSlug)}`}`);
  }

  function keepDraft(checkout?: PendingCheckout) {
    saveApplyDraft<ApplyDraft>(userId, splitPortOneReturn(window.location.href).path, {
      form, agreements, serviceTier: selectedServiceTier, verification: businessVerificationState, promotion: appliedPromotion, checkout,
    });
  }

  /** 화면을 떠나지 않고 창만 닫혔을 때 둔 내용을 지운다. */
  function dropDraft() {
    takeApplyDraft<ApplyDraft>(userId, "");
  }

  async function finishSubscription(billingKey: string, start: SubscriptionStart) {
    // 다시 누르더라도 같은 구매 번호를 쓰게 한다.
    businessPurchaseAttemptRef.current = start.purchaseAttempt;
    setUiState({
      type: "loading",
      message: start.startWithFreeTrial
        ? "결제수단을 연결하고 30일 무료체험을 시작하고 있습니다."
        : "빌링키로 첫 결제를 요청하고 있습니다.",
    });

    const result = await startBusinessSubscription(billingKey, start);

    clearBusinessPurchaseAttempt();
    businessPurchaseAttemptRef.current = null;
    router.push(`/success?${result.menuSiteId ? `menuSiteId=${encodeURIComponent(result.menuSiteId)}` : `slug=${encodeURIComponent(result.slug ?? start.order.desiredSlug)}`}`);
  }

  async function finishPayment(paymentId: string, order: DraftMenuOrderPayload) {
    const pendingCompletion = createPendingPaymentCompletion(paymentId, order);

    writePendingPaymentCompletion(pendingCompletion);
    setPendingPaymentCompletion(pendingCompletion);
    setRecoveryPaymentIdInput(paymentId);
    setUiState({ type: "loading", message: "서버에서 결제를 검증하고 신청 정보를 생성하고 있습니다." });
    await completePayment(paymentId, order);
  }

  async function retryApprovedPaymentCompletion() {
    if (paymentActionInFlightRef.current) return;
    paymentActionInFlightRef.current = true;

    try {
      await retryApprovedPaymentCompletionOnce();
    } finally {
      paymentActionInFlightRef.current = false;
    }
  }

  async function retryApprovedPaymentCompletionOnce() {
    const paymentId = normalizeRecoverablePaymentId(recoveryPaymentIdInput || pendingPaymentCompletion?.paymentId || "");
    const subscriptionId = recoverySubscriptionIdInput.trim();

    if (!paymentId) {
      setUiState({ type: "error", message: "후처리할 paymentId를 입력해주세요." });
      return;
    }

    if (isSubscriptionProduct) {
      if (!hasVerifiedBusinessProfile || businessVerificationState.type !== "verified") {
        setUiState({ type: "error", message: "구독 결제 후처리 복구는 사업자 인증 완료 후 진행할 수 있습니다." });
        return;
      }

      if (!subscriptionId) {
        setUiState({ type: "error", message: "후처리할 실패 구독 기록 ID를 입력해주세요." });
        return;
      }

      if (!isFormReady) {
        setUiState({
          type: "error",
          message: "현재 신청 정보를 기준으로 재처리해야 합니다. 필수 신청 정보를 먼저 확인해주세요.",
        });
        return;
      }

      const isOrderAccepted = await verifyOrderBeforePayment();
      if (!isOrderAccepted) {
        return;
      }

      setUiState({ type: "loading", message: "새 결제창 없이 승인된 월결제의 생성 처리만 다시 진행하고 있습니다." });

      try {
        const response = await fetch("/api/business-subscriptions/start", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            mode: "new",
            businessProfileId: businessVerificationState.result.businessProfileId,
            productKey: activeProduct.product_key,
            billingCycle: activeProduct.billing_cycle,
            recoverPaymentId: paymentId,
            recoverSubscriptionId: subscriptionId,
            order: payload,
          }),
        });
        const result = (await response.json()) as BusinessSubscriptionResponse;

        if (!response.ok || !result.ok) {
          throw new Error(getBusinessSubscriptionErrorMessage(result));
        }

        router.push(`/success?${result.menuSiteId ? `menuSiteId=${encodeURIComponent(result.menuSiteId)}` : `slug=${encodeURIComponent(result.slug ?? payload.desiredSlug)}`}`);
      } catch (error) {
        setUiState({
          type: "error",
          message: error instanceof Error ? error.message : "승인 월결제 후처리 중 알 수 없는 오류가 발생했습니다.",
        });
      }

      return;
    }

    const storedOrder = pendingPaymentCompletion?.paymentId === paymentId ? pendingPaymentCompletion.order : null;

    if (!storedOrder && !isFormReady) {
      setUiState({
        type: "error",
        message: "저장된 주문 정보가 없어서 현재 신청 정보를 기준으로 재처리해야 합니다. 필수 신청 정보를 먼저 확인해주세요.",
      });
      return;
    }

    setUiState({ type: "loading", message: "새 결제창 없이 승인된 결제의 생성 처리만 다시 진행하고 있습니다." });

    try {
      await completePayment(paymentId, storedOrder ?? payload);
    } catch (error) {
      setUiState({
        type: "error",
        message: error instanceof Error ? error.message : "승인 결제 후처리 중 알 수 없는 오류가 발생했습니다.",
      });
    }
  }

  function getBillingKeyFromIssueResponse(response: unknown) {
    const billingKeyResponse = response as BillingKeyIssueResponse | null | undefined;
    return billingKeyResponse?.billingKeyInfo?.billingKey ?? billingKeyResponse?.billingKey ?? "";
  }

  function getBusinessSubscriptionErrorMessage(result: BusinessSubscriptionResponse) {
    const baseMessage = result.message ?? "사업자 자동결제 첫 결제 처리에 실패했습니다.";

    if (process.env.NODE_ENV === "production") {
      return baseMessage;
    }

    const safeDebug = result.safeDebug ?? result.debug;
    const details = [
      result.step ? `step: ${result.step}` : null,
      result.debugCode ? `debugCode: ${result.debugCode}` : null,
      typeof safeDebug?.portoneStatus === "number" ? `portoneStatus: ${safeDebug.portoneStatus}` : null,
      safeDebug?.portoneCode ? `portoneCode: ${safeDebug.portoneCode}` : null,
      safeDebug?.portoneMessage ? `portoneMessage: ${safeDebug.portoneMessage}` : null,
    ].filter(Boolean);

    return details.length > 0 ? `${baseMessage}\n${details.join("\n")}` : baseMessage;
  }

  async function startBusinessSubscription(billingKey: string, start: SubscriptionStart) {
    const { purchaseAttemptId } = start.purchaseAttempt;
    const requestBody = {
      mode: "new",
      billingKey,
      businessProfileId: start.businessProfileId,
      purchaseAttemptId,
      productKey: start.productKey,
      billingCycle: start.billingCycle,
      startWithFreeTrial: start.startWithFreeTrial,
      order: start.order,
    };
    let response = await fetch("/api/business-subscriptions/start", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });
    let result = (await response.json()) as BusinessSubscriptionResponse;
    const canRecoverExistingAttempt =
      !response.ok &&
      !start.startWithFreeTrial &&
      ["PURCHASE_ATTEMPT_INCOMPLETE", "PURCHASE_ATTEMPT_REQUIRES_RECOVERY"].includes(result.debugCode ?? "");

    if (canRecoverExistingAttempt) {
      setUiState({
        type: "loading",
        message: "새 결제 없이 기존 승인 결제의 메뉴판 생성 처리를 복구하고 있습니다.",
      });
      response = await fetch("/api/business-subscriptions/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          mode: "new",
          businessProfileId: requestBody.businessProfileId,
          productKey: requestBody.productKey,
          billingCycle: requestBody.billingCycle,
          recoverPaymentId: getInitialSubscriptionPaymentId(purchaseAttemptId),
          recoverSubscriptionId: purchaseAttemptId,
          order: start.order,
        }),
      });
      result = (await response.json()) as BusinessSubscriptionResponse;
    }

    if (!response.ok || !result.ok) {
      throw new Error(getBusinessSubscriptionErrorMessage(result));
    }

    return result;
  }

  function getPaymentCompleteErrorMessage(result: PaymentCompleteResponse) {
    const message = result.message ?? "";

    if (
      message.includes("사용할 수 없는 템플릿") ||
      message.includes("메뉴판 생성") ||
      message.includes("신청 정보를 생성")
    ) {
      return "결제는 승인되었지만 메뉴판 생성 처리에 실패했습니다. 재결제하지 말고 고객지원으로 문의해주세요.";
    }

    if (message.includes("빌링키") || message.includes("자동결제")) {
      return "결제 완료 처리에 실패했습니다. 잠시 후 다시 시도해주세요.";
    }

    return message || "결제 검증 또는 메뉴판 생성에 실패했습니다.";
  }

  async function verifySlugBeforePayment() {
    const slug = payload.desiredSlug;

    if (!slug || getMenuAddressError(slug)) {
      setSlugState({
        slug,
        type: "unavailable",
        message: menuAddressError ?? "메뉴판 주소 형식이 올바르지 않습니다.",
      });
      setUiState({ type: "error", message: "공개 메뉴판 주소를 다시 확인해주세요." });
      return false;
    }

    setSlugState({ slug, type: "checking", message: "결제 전 메뉴판 주소를 다시 확인하고 있습니다." });

    try {
      const response = await fetch(`/api/menu-sites/slug-availability?slug=${encodeURIComponent(slug)}`, {
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });
      const result = await readSlugAvailabilityResponse(response);
      const message = result.available
        ? result.message ?? "사용 가능한 주소입니다."
        : "방금 다른 고객이 이 주소를 사용했습니다. 다른 공개 주소를 입력해주세요.";

      if (!response.ok || !result.available) {
        setSlugState({ slug, type: "unavailable", message });
        setUiState({ type: "error", message });
        return false;
      }

      setSlugState({ slug, type: "available", message });
      return true;
    } catch {
      const message = "주소 확인 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.";
      setSlugState({ slug, type: "error", message });
      setUiState({ type: "error", message });
      return false;
    }
  }

  async function verifyPersonalTrialEligibilityBeforePayment() {
    if (payload.product_key !== personalTrialBasicProduct.product_key) {
      return true;
    }

    setUiState({ type: "loading", message: "개인 체험 이용 가능 여부를 확인하고 있습니다." });

    try {
      const response = await fetch("/api/orders/personal-trial-eligibility", {
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });
      const result = (await response.json()) as PersonalTrialEligibilityResponse;

      if (!response.ok || !result.eligible) {
        setUiState({
          type: "error",
          message: result.message ?? PERSONAL_TRIAL_LIMIT_MESSAGE,
        });
        return false;
      }

      return true;
    } catch {
      setUiState({
        type: "error",
        message: "개인 체험 이용 가능 여부를 확인하지 못했습니다. 잠시 후 다시 시도해주세요.",
      });
      return false;
    }
  }

  async function verifyOrderBeforePayment() {
    setUiState({ type: "loading", message: "결제 전 상품과 템플릿 조합을 확인하고 있습니다." });

    try {
      const response = await fetch("/api/payment/preflight", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          order: payload,
        }),
      });
      const result = (await response.json()) as PaymentPreflightResponse;

      if (!response.ok || !result.ok) {
        setUiState({
          type: "error",
          message: result.message ?? "결제 전 검증에 실패했습니다. 신청 정보를 다시 확인해주세요.",
        });
        return false;
      }

      return true;
    } catch {
      setUiState({
        type: "error",
        message: "결제 전 검증 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
      });
      return false;
    }
  }

  function handleServiceTierChange(tier: ServiceTier) {
    setSelectedServiceTier(tier);
    // An applied code carries the old tier's amounts; fall back to the default promotion for the new tier.
    if (appliedPromotion) setAppliedPromotion(undefined);
  }

  function handleApplyPromotionCode() {
    const result = getPromotionApplyResult(activeProduct.product_key, promotionCodeInput, new Date(), isMenuService ? selectedMenuDesignId : undefined, menuServiceTier);

    if (!result.ok || !result.promotion) {
      setAppliedPromotion(null);
      setPromotionState({ type: "error", message: result.message });
      return;
    }

    setPromotionCodeInput(normalizePromotionCode(promotionCodeInput));
    setAppliedPromotion(result.promotion);
    setPromotionState({ type: "success", message: result.message });
  }

  async function sendApplication(extra?: DocumentsSubmission) {
    const response = await fetch("/api/purchase-application", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...extra,
        order: payload,
        consentSnapshot: {
          terms: agreements.terms,
          privacy: agreements.privacy,
          contentPolicy: agreements.contentPolicy,
          marketing: agreements.marketing,
          agreedAt: payload.consentAgreedAt,
        },
      }),
    });
    const result = await response.json().catch(() => null) as { ok?: boolean; message?: string } | null;
    if (!response.ok || !result?.ok) throw new Error(result?.message ?? "신청을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }

  async function handleDocumentsSubmit(submission: DocumentsSubmission) {
    await sendApplication(submission);
    setDocumentsOpen(false);
    setApplicationSent(true);
    window.scrollTo({ top: 0 });
  }

  async function handleApplicationChange() {
    setUiState({ type: "loading", message: "신청 내용을 바꾸고 있어요." });
    try {
      await sendApplication();
      router.push("/mypage?tab=menus");
    } catch (error) {
      setUiState({ type: "error", message: error instanceof Error ? error.message : "신청을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요." });
    }
  }

  async function handlePayment() {
    if (paymentActionInFlightRef.current) return;
    paymentActionInFlightRef.current = true;

    try {
      await handlePaymentOnce();
    } finally {
      paymentActionInFlightRef.current = false;
    }
  }

  async function handlePaymentOnce() {
    setUiState({ type: "idle", message: null });

    if (process.env.NODE_ENV !== "production") {
      console.info("[apply:submit]", {
        productKey: activeProduct.product_key,
        paymentType: activeProduct.payment_type,
        billingCycle: activeProduct.billing_cycle,
        isSubscriptionProduct,
        route: isSubscriptionProduct ? "/api/business-subscriptions/start" : "/api/payment/complete",
      });
    }

    if (isSubscriptionProduct) {
      if (!hasVerifiedBusinessProfile || businessVerificationState.type !== "verified") {
        setUiState({
          type: "error",
          message: "사업자 월 구독은 사업자 인증 완료 후 진행할 수 있습니다.",
        });
        return;
      }

      if (!isFormReady || isLoading) {
        return;
      }

      const isOrderAccepted = await verifyOrderBeforePayment();
      if (!isOrderAccepted) {
        return;
      }

      const purchaseAttemptContext = [
        userId,
        activeProduct.product_key,
        selectedMenuDesignId,
        checkoutAmount,
        businessVerificationState.result.businessProfileId,
        payload.desiredSlug,
      ].join(":");
      const purchaseAttemptId = getOrCreateBusinessPurchaseAttempt(
        purchaseAttemptContext,
        businessPurchaseAttemptRef.current
      );
      const purchaseAttempt = { purchaseAttemptId, contextKey: purchaseAttemptContext, savedAt: Date.now() };
      businessPurchaseAttemptRef.current = purchaseAttempt;
      const subscriptionStart: SubscriptionStart = {
        purchaseAttempt,
        businessProfileId: businessVerificationState.result.businessProfileId,
        productKey: activeProduct.product_key,
        billingCycle: activeProduct.billing_cycle,
        startWithFreeTrial: shouldStartFreeTrial,
        order: payload,
      };

      const canUseDisplayCheckoutQaMock =
        isScreenService && displayCheckoutQaEnabled && isDevelopment && mockEnabled;

      if (!storeId || !billingChannelKey) {
        if (canUseDisplayCheckoutQaMock) {
          setUiState({ type: "loading", message: "신청 정보를 확인하고 결제를 준비하고 있습니다." });

          try {
            await finishSubscription(createMockDisplayBillingKey(), subscriptionStart);
          } catch (error) {
            setUiState({
              type: "error",
              message: error instanceof Error ? error.message : "Display mock 정기결제 처리 중 알 수 없는 오류가 발생했습니다.",
            });
          }
          return;
        }

        setUiState({
          type: "error",
          message: "사업자 정기결제용 PortOne 빌링키 채널 환경변수가 필요합니다. NEXT_PUBLIC_PORTONE_BILLING_CHANNEL_KEY 설정을 확인해주세요.",
        });
        return;
      }

      setUiState({ type: "loading", message: "PortOne 빌링키 발급창을 준비하고 있습니다." });

      try {
        const PortOne = await import("@portone/browser-sdk/v2");
        keepDraft({ kind: "billing", start: subscriptionStart });
        const issueResponse = await PortOne.requestIssueBillingKey({
          storeId,
          channelKey: billingChannelKey,
          billingKeyMethod: "CARD",
          ...getBillingKeyWindowFields(activeProduct.name),
          customer: {
            id: userId,
            email: payload.buyerEmail,
            phoneNumber: payload.buyerPhone,
            name: {
              full: payload.buyerName,
            },
          },
          customData: {
            product_key: activeProduct.product_key,
            plan_type: activeProduct.plan_type,
            billing_cycle: activeProduct.billing_cycle,
            billing_channel: "subscription",
            source: isScreenService ? "apply_display" : "apply_basic",
            promotion_code: activePromotion?.promotionCode,
            promotion_name: activePromotion?.promotionName,
            promotion_discount_amount: activePromotion?.discountAmount,
            promotion_original_amount: activePromotion?.originalAmount,
            promotion_final_amount: activePromotion?.finalAmount,
            free_trial_days: shouldStartFreeTrial ? 30 : undefined,
            first_billing_date: shouldStartFreeTrial ? monthlyFreeTrialFirstBillingDate : undefined,
            terms_accepted: agreements.terms,
            privacy_accepted: agreements.privacy,
            content_policy_accepted: agreements.contentPolicy,
            marketing_accepted: agreements.marketing,
          },
        } as unknown as Parameters<typeof PortOneSdk.requestIssueBillingKey>[0]);
        const issueResult = issueResponse as BillingKeyIssueResponse | null | undefined;
        // 화면을 옮겨 가는 방식에서는 결과가 오지 않는다. 돌아온 뒤 resumeReturn이 잇는다.
        if (!issueResponse) {
          setUiState({ type: "idle", message: null });
          return;
        }
        dropDraft();

        if (issueResult?.code) {
          throw new Error(issueResult?.message ?? "빌링키 발급이 취소되었거나 실패했습니다.");
        }

        const billingKey = getBillingKeyFromIssueResponse(issueResponse);

        if (!billingKey) {
          throw new Error("빌링키 발급 결과를 확인하지 못했습니다.");
        }

        await finishSubscription(billingKey, subscriptionStart);
      } catch (error) {
        dropDraft();
        setUiState({
          type: "error",
          message: error instanceof Error ? error.message : "사업자 자동결제 처리 중 알 수 없는 오류가 발생했습니다.",
        });
      }
      return;
    }

    if (!isFormReady || isLoading) {
      return;
    }

    if (activeProductRequiresBusinessVerification && (!hasVerifiedBusinessProfile || businessVerificationState.type !== "verified")) {
      setUiState({
        type: "error",
        message: "사업자 인증 완료 후 결제를 진행할 수 있습니다.",
      });
      return;
    }

    if (!hasSelectableTemplate || !payload.template_key) {
      setUiState({ type: "error", message: templateSelectionError ?? "선택 가능한 템플릿이 없습니다." });
      return;
    }

    const isSlugStillAvailable = await verifySlugBeforePayment();
    if (!isSlugStillAvailable) {
      return;
    }

    const isPersonalTrialEligible = await verifyPersonalTrialEligibilityBeforePayment();
    if (!isPersonalTrialEligible) {
      return;
    }

    const isOrderAccepted = await verifyOrderBeforePayment();
    if (!isOrderAccepted) {
      return;
    }

    if (isMochaForestCheckoutTemplate && !canUseMochaForestSafeMock) {
      setUiState({
        type: "error",
        message: "Mocha Forest QA 결제는 개발 mock이 켜진 안전 경로에서만 진행할 수 있습니다.",
      });
      return;
    }

    if (canUseMochaForestSafeMock) {
      setUiState({ type: "loading", message: "Mocha Forest QA mock 결제로 메뉴판 생성을 준비하고 있습니다." });

      try {
        await completePayment(createMockPaymentId());
      } catch (error) {
        setUiState({
          type: "error",
          message: error instanceof Error ? error.message : "Mocha Forest QA mock 결제 처리 중 알 수 없는 오류가 발생했습니다.",
        });
      }

      return;
    }

    if (!isPortOneReady || !storeId || !channelKey) {
      if (!isDevelopment || !mockEnabled) {
        setUiState({
          type: "error",
          message:
            "PortOne 공개 환경변수가 없거나 개발용 mock이 꺼져 있어 결제를 진행할 수 없습니다. .env.local 설정을 확인해주세요.",
        });
        return;
      }

        setUiState({ type: "loading", message: "신청 정보를 확인하고 메뉴판 생성을 준비하고 있습니다." });

      try {
        await completePayment(createMockPaymentId());
      } catch (error) {
        setUiState({
          type: "error",
          message: error instanceof Error ? error.message : "mock 결제 처리 중 알 수 없는 오류가 발생했습니다.",
        });
      }

      return;
    }

    const paymentId = createPaymentId();

    setUiState({ type: "loading", message: "결제창을 준비하고 있습니다." });

    try {
      const PortOne = await import("@portone/browser-sdk/v2");
      const paymentRequest = {
        storeId,
        channelKey,
        paymentId,
        orderName: activeProduct.name,
        totalAmount: checkoutAmount,
        currency: activeProduct.currency,
        payMethod: "CARD",
        redirectUrl: splitPortOneReturn(window.location.href).url,
        customer: {
          customerId: userId,
          fullName: payload.buyerName,
          phoneNumber: payload.buyerPhone,
          email: payload.buyerEmail,
        },
        customData: {
          product_key: activeProduct.key,
          plan_type: payload.plan_type,
          payment_type: payload.payment_type,
          billing_cycle: payload.billing_cycle,
          plan_key: payload.plan_key,
          buyer_type: payload.buyerType,
          template_category: payload.template_category,
          template_key: payload.template_key,
          desired_slug: payload.desiredSlug,
          service_type: serviceType,
          business_type: payload.restaurantType,
          menu_template_group: isMenuService ? selectedMenuTemplateGroup : undefined,
          screen_purpose: isScreenService ? form.screenPurpose : undefined,
          screen_template_category: isScreenService ? selectedScreenTemplateCategory.label : undefined,
          promotion_code: activePromotion?.promotionCode,
          promotion_name: activePromotion?.promotionName,
          promotion_discount_amount: activePromotion?.discountAmount,
          promotion_original_amount: activePromotion?.originalAmount,
          promotion_final_amount: activePromotion?.finalAmount,
        },
      } as unknown as Parameters<typeof PortOneSdk.requestPayment>[0];

      keepDraft({ kind: "payment", paymentId, order: payload });
      const payment = await PortOne.requestPayment(paymentRequest);

      // 화면을 옮겨 가는 방식에서는 결과가 오지 않는다. 돌아온 뒤 resumeReturn이 잇는다.
      if (!payment) {
        setUiState({ type: "idle", message: null });
        return;
      }
      dropDraft();

      if (payment.code) {
        setUiState({ type: "error", message: payment.message ?? "결제가 취소되었거나 실패했습니다." });
        return;
      }

      await finishPayment(payment.paymentId, payload);
    } catch (error) {
      dropDraft();
      setUiState({
        type: "error",
        message: error instanceof Error ? error.message : "결제 처리 중 알 수 없는 오류가 발생했습니다.",
      });
    }
  }

  /** 휴대폰에서 포트원 화면에 다녀온 뒤 이어 간다. 이 탭에서 시작한 결제만 잇는다. */
  async function resumeReturn(returned: PortOneReturn, checkout: PendingCheckout | undefined) {
    if (returned.kind === "identity") return phoneCheck.complete(returned.id, returned.failed);
    if (paymentActionInFlightRef.current) return;
    paymentActionInFlightRef.current = true;
    try {
      if (returned.failed) {
        setUiState({ type: "error", message: returned.kind === "billing" ? "카드 등록을 마치지 않았어요. 결제되지 않았으니 다시 시도해 주세요." : "결제를 마치지 않았어요. 다시 시도해 주세요." });
      } else if (returned.kind === "billing" && checkout?.kind === "billing") {
        await finishSubscription(returned.id, checkout.start);
      } else if (returned.kind === "payment" && checkout?.kind === "payment" && checkout.paymentId === returned.id) {
        await finishPayment(returned.id, checkout.order);
      } else if (returned.kind === "billing") {
        setUiState({ type: "error", message: "적던 내용을 찾지 못해 이어 가지 못했어요. 결제되지 않았으니 내용을 확인하고 다시 시작해 주세요." });
      } else {
        setRecoveryPaymentIdInput(normalizeRecoverablePaymentId(returned.id));
        setUiState({ type: "error", message: "결제 결과를 이어서 처리하지 못했어요. 다시 결제하지 말고 1:1 문의로 알려 주세요." });
      }
    } catch (error) {
      setUiState({ type: "error", message: error instanceof Error ? error.message : "결제 처리 중 알 수 없는 오류가 발생했습니다." });
    } finally {
      paymentActionInFlightRef.current = false;
    }
  }

  useEffect(() => { resumeReturnRef.current = resumeReturn; });

  const activeAgreementLabels = activeProduct.product_key === personalTrialBasicProduct.product_key ? personalTrialAgreementLabels : agreementLabels;
  const activeAgreementDetails = activeProduct.product_key === personalTrialBasicProduct.product_key ? personalTrialAgreementDetails : agreementDetails;
  const allAgreementsChecked = Object.values(agreements).every(Boolean);
  const nextBillingLabel = shouldStartFreeTrial
    ? monthlyFreeTrialFirstBillingDate
    : activeProduct.billing_cycle === "monthly"
    ? "결제 완료일로부터 1개월 후"
    : activeProduct.billing_cycle === "yearly"
      ? "결제 완료일로부터 1년 후"
      : "-";
  const promotionDiscountLabel = activePromotion
    ? `-${formatKrw(activePromotion.discountAmount)}`
    : `${activeProduct.discount_rate ?? 0}% 할인`;
  const isOpenPromotionApplied = Boolean(activePromotion && normalizePromotionCode(promotionCodeInput) === activePromotion.promotionCode);


  // Basic · Dining purchase (2026-12-04, Apply canvas): the template is already chosen, so this layout has no
  // service or design picker. Same state, validation, verification and payment as the layout below.
  // Basic · Dining · Display (2026-12-10) share the renewal purchase page; only Basic · Dining have 이용 범위.
  const renewalDesign = isMenuService || isScreenService ? selectedMenuDesign : undefined;
  if ((isMenuService || isScreenService) && renewalDesign) {
    const serviceLabel = renewalDesign.service === "dining" ? "다이닝" : renewalDesign.service === "display" ? "디스플레이" : "베이직";
    const kindLabel = renewalDesign.kind === "standard" ? "기본 템플릿" : renewalDesign.service === "display" ? "TV·모니터형" : "디자인 템플릿";
    const stepOffset = isMenuService ? 1 : 0;
    const publicUrlPrefix = getPublicMenuUrl("_").replace(/^https?:\/\//, "").replace(/_$/, "");
    const slugFailed = visibleSlugState.type === "unavailable" || visibleSlugState.type === "error";
    const fieldHints = (value: string, error: string | null | undefined, helper?: string): AmApplyHint[] =>
      value.trim() && error ? [{ tone: "error", text: error }] : helper ? [{ text: helper }] : [];
    const needsBusinessVerification = activeProductRequiresBusinessVerification && !hasVerifiedBusinessProfile;
    const verifyState = businessVerificationState.type;
    const verifiedResult = businessVerificationState.type === "verified" ? businessVerificationState.result : null;
    // 대표자 확인 (2027-01-01 시안): 서류 확인이 끝나기 전에는 결제하지 않고, 진행 중인 신청은 내 메뉴판에서 이어 간다.
    const waitsForApplication = Boolean(openApplication) && !changingApplication;
    const needsRepresentativeCheck = representativeCheckEnabled && !openApplication && !needsBusinessVerification && !verifiedResult?.representativeChecked;
    const startDisabled = paymentButtonDisabled || waitsForApplication || needsRepresentativeCheck;
    const handleStart = openApplication ? handleApplicationChange : handlePayment;
    const verifyTitle = verifyState === "verified" ? "사업자 인증 완료" : verifyState === "failed" ? businessVerificationState.type === "failed" && businessVerificationState.stopReason ? BUSINESS_NOT_OPERATING_TITLE : "사업자 인증에 실패했어요" : "사업자 인증이 필요해요";
    const verifyMessage = verifiedResult
                    ? [verifiedResult.businessStatus, verifiedResult.taxType, verifiedResult.verifiedAt ? `${new Date(verifiedResult.verifiedAt).toLocaleDateString("ko-KR")} 확인` : null].filter(Boolean).join(" · ") || businessVerificationState.message
                    : verifyState === "idle"
                      ? "위에 적은 정보로 국세청에 등록된 사업자인지 확인해요. 인증을 마쳐야 시작할 수 있어요."
                      : businessVerificationState.message;
    const verifyAction = verifyState === "verified"
                    ? <AmButton onClick={handleBusinessVerificationCheck}>다시 인증</AmButton>
                    : <AmButton variant="primary" size="lg" onClick={handleBusinessVerificationCheck} disabled={verifyState === "checking"}>
                        {verifyState === "checking" ? <LoadingSpinner className="h-4 w-4" /> : null}
                        {verifyState === "checking" ? "확인 중..." : verifyState === "failed" ? "다시 인증하기" : "사업자 인증하기"}
                      </AmButton>;
    const startLabel = isLoading
      ? "처리 중..."
      : waitsForApplication ? "내 메뉴판에서 이어서 해 주세요"
      : openApplication && isFormReady ? "이 내용으로 바꾸기"
      : needsRepresentativeCheck ? phoneCheck.available ? "본인인증 후 시작할 수 있어요" : "대표자 확인 후 시작할 수 있어요"
      : needsBusinessVerification
        ? isBusinessVerificationChecking ? "사업자 인증 확인 중" : "사업자 인증 후 시작할 수 있어요"
        : !isFormReady
          ? visibleSlugState.type === "checking" ? "메뉴판 주소 확인 중..." : "필수 항목과 약관 동의를 확인해 주세요"
          : shouldStartFreeTrial ? "동의하고 30일 무료로 시작" : "동의하고 결제하기";
    const barLabel = isLoading
      ? "처리 중..."
      : waitsForApplication ? "이미 신청했어요"
      : openApplication && isFormReady ? "이 내용으로 바꾸기"
      : needsRepresentativeCheck ? phoneCheck.available ? "본인인증 필요" : "대표자 확인 필요"
      : needsBusinessVerification
        ? "사업자 인증 필요"
        : !isFormReady ? "입력 · 동의 확인" : shouldStartFreeTrial ? "30일 무료로 시작" : "결제하기";
    // The renewal pages write prices as "4,900원".
    const won = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;
    const tierOptions = SERVICE_TIERS.map((tier) => {
      const quote = getMenuPlanSelection(activeProduct.product_key, selectedMenuDesignId, undefined, tier);
      const regular = quote?.regularAmount ?? activeProduct.amount;
      const open = defaultOpenPromotion ? quote?.earlyBirdAmount ?? regular : regular;
      return {
        key: tier,
        mark: SERVICE_TIER_LABELS[tier].mark,
        name: SERVICE_TIER_LABELS[tier].name,
        description: SERVICE_TIER_PLAN_COPY[tier].description,
        price: open.toLocaleString("ko-KR"),
        regularPrice: open < regular ? regular.toLocaleString("ko-KR") : undefined,
        priceNote: open < regular ? "오픈 멤버 가격" : undefined,
        items: SERVICE_TIER_PLAN_COPY[tier].items,
      };
    });

    if (applicationSent) return <ApplicationSent />;

    return (
      <>
        <AmApplyPage
          title={`${serviceLabel} 메뉴판 만들기`}
          lead={shouldStartFreeTrial ? "두 가지만 채우면 바로 시작할 수 있어요. 첫 30일은 무료예요." : "두 가지만 채우면 바로 시작할 수 있어요."}
          main={<>
            {openApplication && !changingApplication ? (
              <CheckBox>
                <CheckRow mark={<FileText />} state="busy" title="이미 신청한 메뉴판이 있어요" action={<>
                  <AmButton onClick={() => router.push("/mypage?tab=menus")}>내 메뉴판에서 보기</AmButton>
                  <AmButton variant="primary" onClick={() => setChangingApplication(true)}>이 템플릿으로 바꾸기</AmButton>
                </>}>
                  {openApplication.templateName} 템플릿으로 신청했어요. 지금 고른 {renewalDesign.name} 템플릿으로 바꿀 수도 있어요. 보낸 서류는 그대로 써요.
                </CheckRow>
              </CheckBox>
            ) : null}
            <AmApplyPicked
              image={renewalDesign.image}
              name={renewalDesign.name}
              meta={kindLabel === renewalDesign.structureLabel ? `${serviceLabel} · ${kindLabel}` : `${serviceLabel} · ${kindLabel} · ${renewalDesign.structureLabel}`}
            />
            {isMenuService ? <AmApplyStep number={1} title="이용 범위" titleId="apply-step-tier" note="언제든 바꿀 수 있어요">
              <AmApplyTiers
                name="apply-service-tier"
                value={selectedServiceTier}
                options={tierOptions}
                onChange={handleServiceTierChange}
                note={shouldStartFreeTrial
                  ? <><b>무료 체험 30일 동안은 무엇을 골라도 ③의 모든 기능을 써 볼 수 있어요.</b><br />첫 결제는 여기서 고른 범위 금액으로 해요. 체험 중에 마이페이지에서 언제든 바꿀 수 있어요.</>
                  : <>고른 범위의 기능을 바로 쓸 수 있어요. 마이페이지에서 언제든 바꿀 수 있어요.</>}
              />
            </AmApplyStep> : null}
            <AmApplyStep number={1 + stepOffset} title="메뉴판 정보" titleId="apply-step-menu">
              <AmApplyFields>
                <AmApplyField label="메뉴판 주소" htmlFor="apply-slug" required wide hints={[
                  visibleSlugState.type === "checking" ? { tone: "busy", text: visibleSlugState.message } : null,
                  visibleSlugState.type === "available" ? { tone: "ok", text: visibleSlugState.message } : null,
                  slugFailed ? { tone: "error", text: visibleSlugState.message } : null,
                  { tone: "warn", text: "결제를 마치면 이 주소는 바꿀 수 없어요. QR 코드와 공유 링크에 쓰여요. 영문 소문자 · 숫자 · 하이픈(-)만 쓸 수 있어요." },
                ]}>
                  <div className="am-apply-address" data-state={visibleSlugState.type === "available" ? "ok" : slugFailed ? "error" : undefined}>
                    <span>{publicUrlPrefix}</span>
                    <input id="apply-slug" data-early="desiredSlug" value={form.desiredSlug} onChange={(event) => updateField("desiredSlug", event.target.value)} maxLength={40} placeholder="gangnam-cafe" aria-invalid={slugFailed} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
                  </div>
                </AmApplyField>
                <AmApplyField label="매장명" htmlFor="apply-store-name" required hints={fieldHints(form.restaurantName, restaurantNameError, "손님이 보는 메뉴판에 표시돼요.")}>
                  <AmInput id="apply-store-name" data-early="restaurantName" value={form.restaurantName} onChange={(event) => updateField("restaurantName", event.target.value)} aria-invalid={Boolean(form.restaurantName.trim() && restaurantNameError)} />
                </AmApplyField>
                <AmApplyField label="관리용 이름" htmlFor="apply-menu-name" required hints={fieldHints(form.menuName, menuNameError, "내 메뉴판 목록에서 나만 보는 이름이에요.")}>
                  <AmInput id="apply-menu-name" data-early="menuName" value={form.menuName} onChange={(event) => updateField("menuName", event.target.value)} aria-invalid={Boolean(form.menuName.trim() && menuNameError)} />
                </AmApplyField>
                <AmApplyField label="매장 전화번호" required hints={fieldHints(form.restaurantPhone, restaurantPhoneError)}>
                  <MenuPhone name="restaurantPhone" label="매장 전화번호" value={form.restaurantPhone} onChange={(value) => updateField("restaurantPhone", value)} invalid={Boolean(form.restaurantPhone.trim() && restaurantPhoneError)} />
                </AmApplyField>
                <AmApplyField label="매장 주소" htmlFor="apply-store-address" hints={restaurantAddressError ? [{ tone: "error", text: restaurantAddressError }] : []}>
                  <AmInput id="apply-store-address" data-early="restaurantAddress" value={form.restaurantAddress} onChange={(event) => updateField("restaurantAddress", event.target.value)} maxLength={MENU_FIELD_LIMITS.menuSites.restaurantAddress} placeholder="예: 서울 성동구 연무장길 12" aria-invalid={Boolean(restaurantAddressError)} />
                </AmApplyField>
              </AmApplyFields>
            </AmApplyStep>
            <AmApplyStep number={2 + stepOffset} title="구매자 정보" titleId="apply-step-buyer">
              <AmApplyFields>
                <AmApplyField label="담당자명" htmlFor="apply-buyer-name" required hints={fieldHints(form.buyerName, buyerNameError)}>
                  <AmInput id="apply-buyer-name" data-early="buyerName" value={form.buyerName} onChange={(event) => updateField("buyerName", event.target.value)} maxLength={30} autoComplete="name" aria-invalid={Boolean(form.buyerName.trim() && buyerNameError)} />
                </AmApplyField>
                <AmApplyField label="담당자 연락처" required hints={fieldHints(form.buyerPhone, buyerPhoneError)}>
                  <MenuPhone name="buyerPhone" label="담당자 연락처" value={form.buyerPhone} onChange={(value) => updateField("buyerPhone", value)} invalid={Boolean(form.buyerPhone.trim() && buyerPhoneError)} />
                </AmApplyField>
                <AmApplyField label="담당자 이메일" htmlFor="apply-buyer-email" required wide hints={fieldHints(form.buyerEmail, buyerEmailError, "결제 안내를 이 이메일로 보내드려요.")}>
                  <AmInput id="apply-buyer-email" data-early="buyerEmail" type="email" value={form.buyerEmail} onChange={(event) => updateField("buyerEmail", event.target.value)} autoComplete="email" aria-invalid={Boolean(form.buyerEmail.trim() && buyerEmailError)} />
                </AmApplyField>
              </AmApplyFields>
              {isBusinessBuyer ? <>
                <AmApplySub title="사업자 정보" chip={activeProductRequiresBusinessVerification ? "사업자 전용 상품" : undefined} />
                <AmApplyFields>
                  <AmApplyField label="상호명" htmlFor="apply-business-name" required hints={fieldHints(form.businessName, businessNameError)}>
                    <AmInput id="apply-business-name" data-early="businessName" value={form.businessName} onChange={(event) => updateField("businessName", event.target.value)} maxLength={50} placeholder="아티메뉴카페" aria-invalid={Boolean(form.businessName.trim() && businessNameError)} />
                  </AmApplyField>
                  <AmApplyField label="대표자명" htmlFor="apply-representative" required hints={fieldHints(form.representativeName, representativeNameError, "사업자등록증에 적힌 대표자명")}>
                    <AmInput id="apply-representative" data-early="representativeName" value={form.representativeName} onChange={(event) => updateField("representativeName", event.target.value)} maxLength={30} placeholder="홍길동" aria-invalid={Boolean(form.representativeName.trim() && representativeNameError)} />
                  </AmApplyField>
                  <AmApplyField label="사업자등록번호" htmlFor="apply-business-number" required hints={fieldHints(form.businessNumber, businessNumberError)}>
                    <AmInput id="apply-business-number" data-early="businessNumber" value={form.businessNumber} onChange={(event) => updateField("businessNumber", event.target.value)} inputMode="numeric" maxLength={12} placeholder="123-45-67890" aria-invalid={Boolean(form.businessNumber.trim() && businessNumberError)} />
                  </AmApplyField>
                  <AmApplyField label="개업일자" htmlFor="apply-opening-date" required hints={fieldHints(form.businessOpeningDate, businessOpeningDateError)}>
                    <AmInput id="apply-opening-date" data-early="businessOpeningDate" value={form.businessOpeningDate} onChange={(event) => updateField("businessOpeningDate", event.target.value)} placeholder="2024-01-15 또는 20240115" aria-invalid={Boolean(form.businessOpeningDate.trim() && businessOpeningDateError)} />
                  </AmApplyField>
                  <AmApplyField label="사업장 연락처" hints={fieldHints(form.businessPhone, businessPhoneError)}>
                    <MenuPhone name="businessPhone" label="사업장 연락처" value={form.businessPhone} onChange={(value) => updateField("businessPhone", value)} invalid={Boolean(form.businessPhone.trim() && businessPhoneError)} />
                  </AmApplyField>
                </AmApplyFields>
                {representativeCheckEnabled ? (
                  <CheckBox id="representative-check">
                    <CheckRow mark={1} state={verifyState === "verified" ? "done" : verifyState === "failed" ? "fail" : "now"} title={verifyTitle} action={verifyAction}>{verifyMessage}</CheckRow>
                    {openApplication ? null : (
                      <RepresentativeCheckRow
                        phoneAvailable={phoneCheck.available}
                        phoneState={phoneCheck.state}
                        businessVerified={Boolean(verifiedResult)}
                        checked={Boolean(verifiedResult?.representativeChecked)}
                        checkedAt={verifiedResult?.representativeCheckedAt}
                        representativeName={form.representativeName.trim()}
                        canSendDocuments={isBaseFormReady}
                        busy={isLoading}
                        onPhone={phoneCheck.start}
                        onDocuments={() => setDocumentsOpen(true)}
                      />
                    )}
                  </CheckBox>
                ) : <AmApplyVerify state={verifyState} title={verifyTitle} message={verifyMessage} action={verifyAction} />}
                <AmApplyFold title="결제·증빙 안내">
                  <p>
                    {shouldStartFreeTrial
                      ? `결제수단 등록 후 30일 무료체험이 시작되며 ${monthlyFreeTrialFirstBillingDate}에 첫 결제가 진행됩니다. `
                      : "확인 완료 후 매월 자동결제가 진행됩니다. "}
                    매입세액 공제가 필요하면 결제창에서 지출증빙용을 선택하고 사업자번호를 입력해 주세요.
                  </p>
                </AmApplyFold>
              </> : null}
            </AmApplyStep>
          </>}
          aside={
            <AmApplySummary>
              <AmApplyPick image={renewalDesign.image} name={renewalDesign.name} meta={`${serviceLabel} · ${kindLabel}`} />
              <AmApplyRows rows={[
                isMenuService ? { label: "이용 범위", value: SERVICE_TIER_LABELS[selectedServiceTier].short } : null,
                { label: "이용 방식", value: isScreenService ? "디스플레이 1개 · TV 여러 대 · 월 구독" : activeProduct.is_subscription ? "메뉴판 1개 · 월 구독" : "개인 1개월 단건 결제" },
                { label: "메뉴판 주소", value: payload.desiredSlug ? `${publicUrlPrefix}${payload.desiredSlug}` : "-" },
              ]} />
              {canUsePromotionCode ? <>
                <hr />
                <AmApplyField label="프로모션 코드" htmlFor="apply-promotion" hints={[
                  promotionState.message ? { tone: promotionState.type === "success" ? "ok" : "error", text: promotionState.message } : null,
                ]}>
                  <div className="am-apply-promo">
                    <AmInput
                      id="apply-promotion"
                      value={promotionCodeInput}
                      onChange={(event) => {
                        setPromotionCodeInput(event.target.value);
                        setAppliedPromotion(null);
                        if (promotionState.type !== "idle") {
                          setPromotionState({ type: "idle", message: null });
                        }
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          handleApplyPromotionCode();
                        }
                      }}
                      placeholder="코드 입력"
                    />
                    <AmButton onClick={handleApplyPromotionCode}>{isOpenPromotionApplied ? "적용됨" : "적용"}</AmButton>
                  </div>
                </AmApplyField>
              </> : null}
              <hr />
              <AmApplyRows rows={[
                activePromotion ? { label: "정상가", value: `월 ${won(activePromotion.originalAmount)}` } : null,
                activePromotion ? { label: "오픈 멤버 할인", value: `-${won(activePromotion.discountAmount)}`, tone: "save" as const } : null,
                shouldStartFreeTrial
                  ? { label: "30일 뒤부터", value: `월 ${won(checkoutAmount)}`, tone: "strong" as const }
                  : activeProduct.is_subscription ? { label: "다음 결제 예정일", value: nextBillingLabel } : null,
              ]} />
              <AmApplyToday label="오늘 결제 금액" amount={shouldStartFreeTrial ? "0원" : won(checkoutAmount)} />
              {shouldStartFreeTrial ? (
                <AmApplyTrial title={`30일 무료 · ${monthlyFreeTrialFirstBillingDate} 첫 결제 ${won(checkoutAmount)}`}>그 전에 해지하면 결제되지 않아요. {representativeCheckEnabled ? "사업자당" : "계정당"} 한 번만 적용돼요.</AmApplyTrial>
              ) : businessTrialUsed ? (
                <AmNotice>이 사업자는 무료 체험을 이미 사용했어요. 오늘부터 월 구독으로 시작해요.</AmNotice>
              ) : null}
              <hr />
              <AmApplyAgreements
                allChecked={allAgreementsChecked}
                onToggleAll={toggleAllAgreements}
                items={(Object.keys(agreementLabels) as AgreementKey[]).map((key) => ({ key, label: activeAgreementLabels[key], checked: agreements[key] }))}
                onToggle={toggleAgreement}
                onOpen={setActiveAgreement}
              />
              {!isPortOneReady ? (
                <AmNotice tone="warning">
                  {isDevelopment && mockEnabled
                    ? "결제 설정 확인 전에도 신청 화면을 확인할 수 있습니다."
                    : "PortOne 공개 환경변수가 없어서 결제를 진행할 수 없습니다. 개발 mock은 PORTONE_MOCK_ENABLED=true일 때만 동작합니다."}
                </AmNotice>
              ) : null}
              {isSubscriptionProduct && !isBillingPortOneReady ? (
                <AmNotice tone="warning">
                  사업자 월/연 정기결제는 PortOne V2 빌링키 발급을 지원하는 채널의 channelKey가 필요합니다.
                  `NEXT_PUBLIC_PORTONE_BILLING_CHANNEL_KEY`를 설정해주세요.
                </AmNotice>
              ) : null}
              {uiState.message ? (
                <AmNotice tone={uiState.type === "error" ? "error" : uiState.type === "success" ? "success" : "info"} role={uiState.type === "error" ? "alert" : "status"}>
                  <span id="apply-checkout-message" className="am-apply-message">{uiState.message}</span>
                </AmNotice>
              ) : null}
              <AmApplyCta note={shouldStartFreeTrial ? "결제수단만 등록하고, 오늘은 결제되지 않아요" : undefined}>
                <AmButton variant="primary" size="lg" block onClick={handleStart} disabled={startDisabled}>{startLabel}</AmButton>
              </AmApplyCta>
              <AmApplyFold title="결제 안내">
                <p>
                  {shouldStartFreeTrial
                    ? `결제수단 등록 후 30일 동안 무료로 이용하며, ${monthlyFreeTrialFirstBillingDate} 전 해지하면 결제되지 않습니다.`
                    : "사업자 인증과 결제수단 등록 후 자동결제를 진행합니다."}
                </p>
                <p>같은 서비스의 모든 템플릿을 추가 요금 없이 교체할 수 있습니다. 표시 금액은 VAT 포함입니다.</p>
                <p>별도로 구독한 메뉴판에는 기존 메뉴 데이터를 가져올 수 있습니다.</p>
                <p>디스플레이와 베이직·다이닝을 함께 쓰면, 베이직·다이닝 메뉴판 하나의 정기결제에서 매달 2,000원을 빼 드려요(다음 정기결제부터).</p>
                {activePromotion ? <p>얼리버드 가입 기간: {openDiscountPolicy.durationLabel}</p> : null}
                {activePromotion ? <p>{openDiscountPolicy.note}</p> : null}
              </AmApplyFold>
            </AmApplySummary>
          }
        />
        <AmApplyBar caption={shouldStartFreeTrial ? "오늘 결제 0원" : "오늘 결제"} amount={shouldStartFreeTrial ? `이후 월 ${won(checkoutAmount)}` : won(checkoutAmount)}>
          <AmButton variant="primary" size="lg" onClick={handleStart} disabled={startDisabled}>{barLabel}</AmButton>
        </AmApplyBar>
        {documentsOpen ? (
          <DocumentsDialog open onOpenChange={setDocumentsOpen} subtitle={`${payload.businessName} · 대표자 ${payload.representativeName}`}
            order={payload as unknown as Record<string, unknown>} onSubmit={handleDocumentsSubmit} />
        ) : null}
        <AmDialog
          open={activeAgreement !== null}
          onOpenChange={(open) => { if (!open) setActiveAgreement(null); }}
          title={activeAgreement ? getAgreementModalTitle(activeAgreement) : ""}
          subtitle={activeAgreement ? amTermsSubtitle(activeAgreementLabels[activeAgreement], activeAgreementDetails[activeAgreement].length) : undefined}
          size="lg"
          footer={<AmButton variant="primary" onClick={() => setActiveAgreement(null)}>확인</AmButton>}
        >
          {activeAgreement ? <AmTermsList items={activeAgreementDetails[activeAgreement]} /> : null}
        </AmDialog>
      </>
    );
  }

  return (
    <div className="site-checkout">
      <div className="site-checkout-main">
        <section className="order-1 site-checkout-section">
          <h2 className="type-subsection-title mb-6">{isScreenService || isMenuService ? "기본 신청 정보" : "메뉴판 기본 정보"}</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <Field
              label={isScreenService ? "디스플레이 이름 또는 메뉴보드 이름" : "메뉴판 관리용 이름"}
              value={form.menuName}
              onChange={(value) => updateField("menuName", value)}
              required
              helperText={isScreenService ? "마이페이지에서 구분할 수 있는 디스플레이/메뉴보드 이름을 입력해주세요." : "관리자가 구분할 수 있는 이름을 입력해주세요."}
              errorText={form.menuName.trim() ? menuNameError : null}
              successText="입력 완료"
            />
            <div>
              <Field
                label={isScreenService ? "희망 공개 주소" : "희망 메뉴판 주소"}
                value={form.desiredSlug}
                onChange={(value) => updateField("desiredSlug", value)}
                required
                maxLength={40}
                placeholder="예: gangnam-cafe"
                helperText={visibleSlugState.type === "checking" ? visibleSlugState.message : MENU_ADDRESS_HELPER_TEXT}
                helperIcon={visibleSlugState.type === "checking" ? <LoadingSpinner className="h-3.5 w-3.5" /> : undefined}
                errorText={visibleSlugState.type === "unavailable" || visibleSlugState.type === "error" ? visibleSlugState.message : null}
                successText={visibleSlugState.type === "available" ? visibleSlugState.message : undefined}
              />
              <p className="mt-2 break-keep text-support font-medium leading-relaxed text-zinc-600">
                생성될 주소: {isSlugValid ? getPublicMenuUrl(payload.desiredSlug) : getPublicMenuUrl("your-menu")}
              </p>
              <p className="mt-1 break-keep text-support font-medium leading-relaxed text-amber-700">
                주소 확인 후 결제를 완료하면 이 공개 주소는 고객 화면에서 변경할 수 없습니다.
              </p>
            </div>
            <Field label="매장명" value={form.restaurantName} onChange={(value) => updateField("restaurantName", value)} required helperText={isScreenService ? "디스플레이 메뉴보드에 표시될 매장명을 입력해주세요." : "공개 메뉴판에 표시될 매장명을 입력해주세요."} errorText={form.restaurantName.trim() ? restaurantNameError : null} successText="입력 완료" />
            {isOrderService && (
              <SelectField
                label="업종"
                value={form.restaurantType}
                onChange={(value) => updateRestaurantType(value as FormState["restaurantType"])}
                options={businessTypeOptions}
                required
                helperText="업종은 신청 정보 확인에 활용됩니다."
                placeholder="업종을 선택해주세요"
                errorText={visibleRestaurantTypeError}
              />
            )}
            <Field
              label="매장 주소"
              value={form.restaurantAddress}
              onChange={(value) => updateField("restaurantAddress", value)}
              maxLength={MENU_FIELD_LIMITS.menuSites.restaurantAddress}
              helperText={isScreenService ? "선택 입력입니다. 설치 매장 또는 화면 운영 매장 주소로 사용할 수 있습니다." : "선택 입력입니다. 템플릿에 따라 공개 메뉴판에 표시될 수 있습니다."}
              errorText={restaurantAddressError}
              successText={form.restaurantAddress.trim() ? "입력 완료" : undefined}
              className="md:col-span-2"
            />
            <PhoneInput
              label="매장 전화번호"
              value={form.restaurantPhone}
              onChange={(value) => updateField("restaurantPhone", value)}
              required
              errorText={form.restaurantPhone.trim() ? restaurantPhoneError : null}
            />
          </div>
        </section>
        {isMenuService && (
          <section className="order-2 site-checkout-section">
            <div className="mb-6">
              <h2 className="type-subsection-title">서비스 선택</h2>
              <p className="mt-2 break-keep text-copy font-medium leading-relaxed text-zinc-600">
                이용할 서비스를 선택해 주세요. 모든 상품은 메뉴판 1개 기준 월 구독입니다.
              </p>
              {monthlyFreeTrialAvailable ? (
                <p className="mt-2 break-keep text-copy font-medium leading-relaxed text-emerald-700">
                  첫 구독은 결제수단 등록 후 30일 무료입니다. 첫 결제일은 {monthlyFreeTrialFirstBillingDate}입니다.
                </p>
              ) : null}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {basicProductCards.map(({ product, bullets }) => {
                const hasAvailableTemplate = serviceTemplates.some((template) =>
                  isDiningProductCompatibleWithTemplate(product.product_key, template.key)
                );
                const isSelected = selectedBasicProductKey === product.product_key;
                const candidateDesign = catalogDesigns.find(d => d.service === (product.product_key === "business_basic_multi_monthly" ? "dining" : "basic") && d.kind === selectedDesignKind);
                const promotion = getOpenPromotionSnapshot(product.product_key, new Date(), isMenuService ? candidateDesign?.id : undefined, menuServiceTier);
                const displayedAmount = promotion?.finalAmount ?? getMenuPlanSelection(product.product_key, candidateDesign?.id, undefined, menuServiceTier)?.regularAmount ?? product.amount;

                return (
                  <button
                    key={product.product_key}
                    type="button"
                    disabled={!hasAvailableTemplate}
                    onClick={() => {
                      if (hasAvailableTemplate) selectBasicProduct(product);
                    }}
                    aria-pressed={isSelected}
                    className={`site-choice site-plan-card site-checkout-plan ${
                      !hasAvailableTemplate
                        ? "cursor-not-allowed border-zinc-200 bg-zinc-100 text-zinc-600 opacity-70"
                        : isSelected
                        ? "border-zinc-950 bg-white text-zinc-950"
                        : "border-zinc-200 bg-white text-zinc-950 hover:border-zinc-400"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="type-content-title break-keep">{product.label}</h3>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-support font-medium ${isSelected ? "bg-zinc-950 text-white" : "bg-zinc-100 text-zinc-600"}`}>
                        {!hasAvailableTemplate ? "템플릿 준비중" : isSelected ? "선택됨" : "월 자동결제"}
                      </span>
                    </div>
                    <div className="mt-5">
                      {promotion ? (
                        <p className={`text-support font-medium line-through text-zinc-600`}>
                          정상가 월 {formatKrw(promotion.originalAmount)}
                        </p>
                      ) : null}
                      <p className="site-plan-price">
                        {`${formatKrw(displayedAmount)} / 월`}
                      </p>
                      <p className={`mt-2 break-keep text-support font-medium leading-relaxed text-zinc-600`}>
                        {promotion
                          ? `오픈 얼리버드 월 ${formatKrw(displayedAmount)} · 구독 유지 시 할인 가격 유지`
                          : `정상가 월 ${formatKrw(isMenuService ? getCatalogPricing(product.product_key === "business_basic_multi_monthly" ? "dining" : "basic", selectedDesignKind).regularMonthly : product.regular_amount)}`}
                      </p>
                      {monthlyFreeTrialAvailable && isBusinessFreeTrialProduct(product.product_key) ? (
                        <p className={`mt-2 break-keep text-support font-medium leading-relaxed text-emerald-700`}>
                          첫 30일 0원 · 계정당 최초 1회 · {monthlyFreeTrialFirstBillingDate} 첫 결제
                        </p>
                      ) : null}
                    </div>
                    <ul className="space-y-2 text-support font-normal text-zinc-600">
                      {bullets.map((bullet) => (
                        <li key={bullet}>• {bullet}</li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {isScreenService && (
          <section className="order-2 site-checkout-section">
            <div className="mb-6">
              <h2 className="type-subsection-title">디스플레이 용도</h2>
              <p className="mt-2 break-keep text-copy font-medium leading-relaxed text-zinc-600">
                화면을 설치할 매장 유형을 선택해 주세요.
              </p>
            </div>
            <div>
              <span className="site-checkout-label">디스플레이 용도</span>
              <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {screenPurposeOptions.map((option) => {
                  const isSelected = form.screenPurpose === option;

                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => updateField("screenPurpose", option)}
                      className={`site-choice px-4 py-3 text-left text-copy font-medium transition-colors ${
                        isSelected
                          ? "border-zinc-950 bg-zinc-950 text-white"
                          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-950"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {isScreenService && displayCheckoutQaEnabled && (
                  <section className="order-3 site-checkout-section">
            <div className="mb-6">
              <h2 className="type-subsection-title">디스플레이 구독</h2>
              <p className="mt-2 break-keep text-copy font-medium leading-relaxed text-zinc-600">
                디스플레이 메뉴판 1개를 월 단위로 구독하며 모든 지원 디스플레이 템플릿을 이용합니다.
              </p>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              {displayProductCards.map(({ product, bullets }) => {
                const isSelected = selectedDisplayProductKey === product.product_key;
                const promotion = getOpenPromotionSnapshot(product.product_key);
                const displayedAmount = promotion?.finalAmount ?? product.amount;

                return (
                  <button
                    key={product.product_key}
                    type="button"
                    onClick={() => selectDisplayProduct(product)}
                    aria-pressed={isSelected}
                    className={`site-choice site-plan-card site-checkout-plan ${
                      isSelected
                        ? "border-zinc-950 bg-white text-zinc-950"
                        : "border-zinc-200 bg-white text-zinc-950 hover:border-zinc-400"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="type-content-title break-keep">{product.label}</h3>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-support font-medium ${isSelected ? "bg-zinc-950 text-white" : "bg-zinc-100 text-zinc-600"}`}>
                        {isSelected ? "선택됨" : "월 자동결제"}
                      </span>
                    </div>
                    <div className="mt-5">
                      {promotion ? (
                        <p className={`text-support font-medium line-through text-zinc-600`}>
                          정상가 월 {formatKrw(promotion.originalAmount)}
                        </p>
                      ) : null}
                      <p className="site-plan-price">
                        {formatKrw(displayedAmount)} / 월
                      </p>
                      <p className={`mt-2 break-keep text-support font-medium leading-relaxed text-zinc-600`}>
                        {promotion
                          ? `오픈 얼리버드 · 구독 유지 시 할인 가격 유지`
                          : "매월 자동결제 · 빌링키 필요"}
                      </p>
                      {monthlyFreeTrialAvailable && isBusinessFreeTrialProduct(product.product_key) ? (
                        <p className={`mt-2 break-keep text-support font-medium leading-relaxed text-emerald-700`}>
                          첫 30일 0원 · 계정당 최초 1회 · {monthlyFreeTrialFirstBillingDate} 첫 결제
                        </p>
                      ) : null}
                    </div>
                    <ul className="space-y-2 text-support font-normal text-zinc-600">
                      {bullets.map((bullet) => (
                        <li key={bullet}>• {bullet}</li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {isMenuService && (<section className="order-3 site-checkout-section">
          <h2 className="type-subsection-title">디자인 선택</h2>
          <div className="my-5 flex flex-wrap gap-2">{(["standard", "designer"] as const).map(kind => <button type="button" key={kind} className="am-btn" aria-pressed={selectedDesignKind === kind} onClick={() => {
            const design = catalogDesigns.find(d => d.service === (activeDiningTier === "multi" ? "dining" : "basic") && d.kind === kind);
            if (!design) return; setSelectedMenuDesignId(design.id); setAppliedPromotion(undefined);
            setForm(current => ({...current, template_key: design.templateKey as TemplateKey, template_category: getTemplateCategoryFromKey(design.templateKey) ?? current.template_category}));
          }}>{kind === "standard" ? "기본 디자인" : "디자인 템플릿"}</button>)}</div>
          <p className="site-body-support mb-5 text-zinc-600">같은 서비스의 기본 디자인과 디자인 템플릿을 추가 요금 없이 교체할 수 있습니다.</p>
          <div className="site-checkout-template-grid">{catalogDesigns.filter(d => d.service === (activeDiningTier === "multi" ? "dining" : "basic") && d.kind === selectedDesignKind).map(design => <button type="button" key={design.id} className="site-choice site-checkout-template" aria-pressed={selectedMenuDesignId === design.id} onClick={() => {
            setSelectedMenuDesignId(design.id); setAppliedPromotion(undefined);
            setForm(current => ({...current, template_key: design.templateKey as TemplateKey, template_category: getTemplateCategoryFromKey(design.templateKey) ?? current.template_category}));
          }}><div className="site-checkout-template-media relative"><Image src={design.image} alt="" fill sizes="(max-width: 640px) 100vw, 320px" className="object-cover" /></div><div className="site-checkout-template-copy"><h3 className="type-content-title">{design.name}</h3><p className="site-checkout-template-description">{design.description}</p><p className="site-checkout-template-status">{selectedMenuDesignId === design.id ? "선택한 디자인" : "이 디자인 선택"}</p></div></button>)}</div>
        </section>)}

        {!isMenuService && (
        <section className="order-3 site-checkout-section">
          <div className="mb-6">
            <h2 className="type-subsection-title">
              {isScreenService ? "디스플레이 템플릿" : "템플릿"}
            </h2>
            {isMenuService && (
              <p className="mt-2 break-keep text-copy font-medium leading-relaxed text-zinc-600">
                {activeDiningTier ? `${getDiningTierLabel(activeDiningTier)}에서 사용할 디자인을 선택해 주세요.` : "상품에 맞는 템플릿을 선택해 주세요."}
              </p>
            )}
            {isScreenService && (
              <p className="mt-2 break-keep text-copy font-medium leading-relaxed text-zinc-600">
                매장 화면에 사용할 디자인을 선택해 주세요.
              </p>
            )}
          </div>

          <div className="site-checkout-category-filters mb-5 flex gap-2 overflow-x-auto pb-1">
            {isScreenService
              ? DISPLAY_TEMPLATE_CATEGORY_GROUPS.map((filter) => (
                  <button
                    key={filter.key}
                    type="button"
                    onClick={() => {
                      const nextTemplate = getTemplatesByDisplayGroup(eligibleServiceTemplates, filter.key)[0];
                      setSelectedDisplayTemplateGroup(filter.key);
                      setForm((current) => ({
                        ...current,
                        screenTemplateCategory: filter.key,
                        template_category: nextTemplate?.template_category ?? current.template_category,
                        template_key: nextTemplate?.key ?? "",
                      }));
                      if (nextTemplate) setSelectedCategory(nextTemplate.template_category);
                    }}
                    className="site-filter" aria-pressed={selectedDisplayTemplateGroup === filter.key}
                  >
                    {filter.label}
                  </button>
                ))
              : isMenuService
                ? BASIC_TEMPLATE_CATEGORY_GROUPS.map((filter) => (
                  <button
                    key={filter.key}
                    type="button"
                    onClick={() => {
                      const nextTemplates = getTemplatesByMenuGroup(eligibleServiceTemplates, filter.key);
                      const nextTemplate = nextTemplates[0];
                      setSelectedMenuTemplateGroup(filter.key);
                      setForm((current) => ({
                        ...current,
                        template_category: nextTemplate?.template_category ?? current.template_category,
                        template_key: nextTemplate?.key ?? "",
                      }));
                    }}
                    className="site-filter" aria-pressed={selectedMenuTemplateGroup === filter.key}
                  >
                    {filter.label}
                  </button>
                ))
                : fallbackTemplateCategories.map((filter) => (
                    <button
                      key={filter.key}
                      type="button"
                      onClick={() => {
                        const nextTemplate = eligibleServiceTemplates.find((template) => template.template_category === filter.key);
                        setSelectedCategory(filter.key);
                        if (nextTemplate) {
                          setForm((current) => ({
                            ...current,
                            template_category: filter.key,
                            template_key: nextTemplate.key,
                          }));
                        }
                      }}
                      className="site-filter" aria-pressed={selectedCategory === filter.key}
                    >
                      {filter.label}
                    </button>
                  ))}
          </div>

          {filteredTemplates.length > 0 ? (
            <div className="site-checkout-template-grid">
              {filteredTemplates.map((template) => {
              const isSelected = form.template_key === template.key;
              const templateTypeLabel = template.templateTypeLabel ?? getTemplateTypeLabelByTemplateKey(template.key);

              return (
                <button
                  key={template.key}
                  type="button"
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      template_category: template.template_category,
                      template_key: template.key,
                    }))
                  }
                  aria-pressed={isSelected}
                  className="site-choice site-checkout-template"
                >
                  <div className="site-checkout-template-media"><TemplateCatalogMedia template={template} /></div>
                  <div className="site-checkout-template-copy">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="type-content-title">{template.name}</h3>
                      <span className="site-checkout-selection" aria-hidden="true">{isSelected ? <Check /> : null}</span>
                    </div>
                    <p className="site-checkout-template-meta">
                      {isScreenService ? getDisplayTemplateCategoryLabel(template.template_category) : getBasicTemplateCategoryLabel(template.template_category)} · {templateTypeLabel}
                    </p>
                    <p className="site-checkout-template-description">{template.description}</p>
                    <p className="site-checkout-template-status">{isSelected ? "선택한 디자인" : "이 디자인 선택"}</p>
                  </div>
                </button>
              );
              })}
            </div>
          ) : (
            <div className="site-section px-5 py-8 text-center">
              <p className="text-copy font-medium text-zinc-800">
                템플릿 준비 중입니다.
              </p>
              <p className="mt-2 break-keep text-copy font-medium leading-relaxed text-zinc-600">
                {isScreenService
                  ? "이 Display 카테고리의 템플릿은 준비 중입니다."
                  : "이 카테고리의 템플릿은 준비 중입니다."}
              </p>
            </div>
          )}
        </section>



        )}

        {isOrderService && (
          <section className="order-3 site-checkout-section">
            <h2 className="type-subsection-title">오더 도입 정보</h2>
            <p className="mt-3 break-keep text-copy font-medium leading-relaxed text-zinc-600">
              입력해주신 정보는 아티메뉴 오더 1.0 도입 준비와 초기 세팅 안내에 활용됩니다.
            </p>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <Field
                label="테이블 수"
                value={form.tableCount}
                onChange={(value) => updateField("tableCount", getDigits(value, 4))}
                type="number"
                inputMode="numeric"
                min={1}
                placeholder="예: 12"
                helperText="매장 내 주문을 받을 테이블 수를 입력해주세요."
              />
              <SelectField
                label="현재 POS 사용 여부"
                value={form.posUsage}
                onChange={(value) => updateField("posUsage", value)}
                options={orderPosUsageOptions}
              />
              <SelectField
                label="선불/후불 희망"
                value={form.paymentPreference}
                onChange={(value) => updateField("paymentPreference", value)}
                options={orderPaymentPreferenceOptions}
              />
              <SelectField
                label="주방 대시보드 필요 여부"
                value={form.kitchenDashboard}
                onChange={(value) => updateField("kitchenDashboard", value)}
                options={orderNeedOptions}
              />
              <SelectField
                label="호출 기능 필요 여부"
                value={form.callFeature}
                onChange={(value) => updateField("callFeature", value)}
                options={orderNeedOptions}
              />
              <SelectField
                label="도입 희망 시기"
                value={form.launchTimeline}
                onChange={(value) => updateField("launchTimeline", value)}
                options={orderLaunchTimelineOptions}
              />
              <TextareaField
                label="추가 요청사항"
                value={form.additionalRequests}
                onChange={(value) => updateField("additionalRequests", value)}
                placeholder="POS 연동, 메뉴 등록 범위, 주방 동선, 호출 방식 등 필요한 내용을 남겨주세요."
                helperText="아직 정해지지 않은 내용이 있어도 괜찮습니다."
                className="md:col-span-2"
              />
            </div>
          </section>
        )}

        <section className="order-4 site-checkout-section">
          <h2 className="type-subsection-title mb-6">구매자 및 담당자</h2>
          <div className="mb-6 border-l-2 border-zinc-300 pl-4">
            <p className="break-keep text-copy font-medium leading-relaxed text-zinc-600">
              {isDisplayBusinessOnly
                ? "사업자 정보를 확인한 뒤 정기 결제를 진행합니다."
                : isScreenService
                  ? "디스플레이 신청 정보를 확인합니다."
                : activeProductRequiresBusinessVerification
                  ? "사업자 정보 확인 후 결제수단을 등록합니다."
                  : "담당자 정보를 확인합니다."}
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <span className="site-checkout-label">구매자 유형 *</span>
              {isDisplayBusinessOnly ? (
                <div className="site-notice site-notice-success mt-2 px-4 py-3">
                  <p className="text-copy font-medium text-emerald-900">사업자 전용</p>
                  <p className="mt-1 break-keep text-support font-medium leading-relaxed text-emerald-700">
                    디스플레이 메뉴보드는 사업자 정보 확인 후 결제할 수 있습니다. 개인 구매자로는 신청할 수 없습니다.
                  </p>
                </div>
              ) : isMenuService ? (
                <div className="site-section mt-2 px-4 py-3 text-copy font-medium text-zinc-700">
                  {activeProductRequiresBusinessVerification ? "사업자 정식 이용" : "개인 체험 이용"}
                </div>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2 rounded-none bg-zinc-100 p-1">
                  {(["individual", "business"] as BuyerType[]).map((buyerType) => (
                    <button
                      key={buyerType}
                      type="button"
                      onClick={() => updateField("buyerType", buyerType)}
                      className="site-filter" aria-pressed={form.buyerType === buyerType}
                    >
                      {buyerType === "individual" ? "개인" : "사업자"}
                    </button>
                  ))}
                </div>
              )}
              {payload.buyerType === "individual" && currentPlanAllowsIndividual && !currentPlanRequiresBusinessInfo && (
                <p className="mt-2 break-keep text-support font-medium leading-relaxed text-zinc-600">
                  {isScreenService ? "아티메뉴 디스플레이는 현재 준비 중입니다." : "개인 체험은 계정당 1회만 이용할 수 있습니다."}
                </p>
              )}
            </div>
            <Field label="담당자명" value={form.buyerName} onChange={(value) => updateField("buyerName", value)} required maxLength={30} helperText="결제 및 문의 대응에 사용할 이름입니다." errorText={form.buyerName.trim() ? buyerNameError : null} successText="입력 완료" />
            <PhoneInput
              label="담당자 연락처"
              value={form.buyerPhone}
              onChange={(value) => updateField("buyerPhone", value)}
              required
              errorText={form.buyerPhone.trim() ? buyerPhoneError : null}
            />
            <Field label="담당자 이메일" value={form.buyerEmail} onChange={(value) => updateField("buyerEmail", value)} required type="email" helperText="결제 안내를 받을 이메일을 입력해주세요." errorText={form.buyerEmail.trim() ? buyerEmailError : null} successText="이메일 형식이 올바릅니다." />
            {isBusinessBuyer && (
              <>
                <Field label="상호명" value={form.businessName} onChange={(value) => updateField("businessName", value)} required maxLength={50} placeholder="아티메뉴카페" helperText="사업자 증빙에 사용할 상호명을 입력해주세요." errorText={form.businessName.trim() ? businessNameError : null} successText="입력 완료" />
                <Field label="대표자명" value={form.representativeName} onChange={(value) => updateField("representativeName", value)} required maxLength={30} placeholder="홍길동" helperText="사업자등록증 기준 대표자명을 입력해주세요." errorText={form.representativeName.trim() ? representativeNameError : null} successText="입력 완료" />
                <Field
                  label="사업자등록번호"
                  value={form.businessNumber}
                  onChange={(value) => updateField("businessNumber", value)}
                  required
                  inputMode="numeric"
                  maxLength={12}
                  placeholder="123-45-67890"
                  helperText="숫자 10자리를 입력하면 XXX-XX-XXXXX 형식으로 표시됩니다."
                  errorText={form.businessNumber.trim() ? businessNumberError : null}
                  successText={form.businessNumber.trim() ? "사업자등록번호 형식이 올바릅니다." : undefined}
                />
                <Field
                  label="개업일자"
                  value={form.businessOpeningDate}
                  onChange={(value) => updateField("businessOpeningDate", value)}
                  required
                  placeholder="2024-01-15 또는 20240115"
                  helperText="국세청 진위확인에 사용할 개업일자입니다."
                  errorText={form.businessOpeningDate.trim() ? businessOpeningDateError : null}
                  successText="입력 완료"
                />
                <PhoneInput
                  label="사업장 연락처"
                  value={form.businessPhone}
                  onChange={(value) => updateField("businessPhone", value)}
                  errorText={form.businessPhone.trim() ? businessPhoneError : null}
                />
                <div className="site-checkout-verification md:col-span-2 rounded-none bg-zinc-50 p-4 text-copy font-medium leading-relaxed text-zinc-700">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="font-semibold text-zinc-950">사업자 정보 확인</p>
                      <p className={`mt-1 break-keep ${businessVerificationState.type === "failed" ? "text-red-700" : businessVerificationState.type === "verified" ? "text-emerald-700" : "text-zinc-600"}`}>
                        {businessVerificationState.message}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleBusinessVerificationCheck}
                      disabled={businessVerificationState.type === "checking"}
                      className="am-btn am-btn-primary shrink-0"
                    >
                      {businessVerificationState.type === "checking" ? <LoadingSpinner className="h-3.5 w-3.5" /> : null}
                      {businessVerificationState.type === "checking" ? "확인 중..." : "사업자 정보 확인"}
                    </button>
                  </div>
                  {businessVerificationState.type === "verified" && (
                    <div className="mt-4 grid gap-2 rounded-none border border-emerald-100 bg-white p-4 text-support font-medium text-emerald-800 md:grid-cols-2">
                      <BusinessVerificationSummaryRow label="상호명" value={businessVerificationState.result.businessName || form.businessName || "-"} />
                      <BusinessVerificationSummaryRow label="대표자명" value={businessVerificationState.result.representativeName || form.representativeName || "-"} />
                      <BusinessVerificationSummaryRow label="사업자등록번호" value={businessVerificationState.result.businessRegistrationNumberMasked ?? "-"} />
                      <BusinessVerificationSummaryRow label="사업자 상태" value={businessVerificationState.result.businessStatus ?? "-"} />
                      <BusinessVerificationSummaryRow label="과세 유형" value={businessVerificationState.result.taxType ?? "-"} />
                      <BusinessVerificationSummaryRow label="인증일" value={businessVerificationState.result.verifiedAt ? new Date(businessVerificationState.result.verifiedAt).toLocaleDateString("ko-KR") : "-"} />
                    </div>
                  )}
                  <details className="mt-3 text-support font-medium text-amber-900">
                    <summary className="cursor-pointer select-none">결제·증빙 안내</summary>
                    <p className="mt-2 break-keep font-medium leading-relaxed text-amber-800">
                      {shouldStartFreeTrial
                        ? `결제수단 등록 후 30일 무료체험이 시작되며 ${monthlyFreeTrialFirstBillingDate}에 첫 결제가 진행됩니다. `
                        : "확인 완료 후 매월 자동결제가 진행됩니다. "}
                      매입세액 공제가 필요하면 결제창에서 지출증빙용을 선택하고 사업자번호를 입력해 주세요.
                    </p>
                  </details>
                </div>
              </>
            )}
          </div>
        </section>
      </div>

      <aside className="site-checkout-sidebar">
        <section className="site-checkout-panel">
          <h2 className="type-subsection-title">주문 요약</h2>
          {isMenuService && selectedMenuDesign ? <div className="site-checkout-selected-design">
            <div className="relative aspect-[4/3]"><Image src={selectedMenuDesign.image} alt={selectedMenuDesign.name} fill sizes="280px" className="object-cover" /></div>
            <div><p className="text-support text-zinc-600">선택한 디자인</p><p className="mt-1 text-copy font-semibold">{selectedMenuDesign.name}</p></div>
          </div> : selectedTemplate ? (
            <div className="site-checkout-selected-design">
              <div><TemplateCatalogMedia template={selectedTemplate} /></div>
              <div><p className="text-support text-zinc-600">선택한 디자인</p><p className="mt-1 text-copy font-semibold">{selectedTemplate.name}</p></div>
            </div>
          ) : null}
          <dl className="site-checkout-summary mt-6 text-copy font-medium">
            <SummaryRow label="상품명" value={isMenuService ? activeProduct.label ?? activeProduct.name : activeProduct.name} />
            {isMenuService && (
              <SummaryRow
                label="이용 방식"
                value={activeProduct.is_subscription ? "메뉴판별 월 자동결제" : "개인 1개월 단건 결제"}
              />
            )}
            {isScreenService && displayCheckoutQaEnabled && (
              <SummaryRow
                label="이용 방식"
                value="디스플레이 템플릿별 월 자동결제"
              />
            )}
            {isScreenService && <SummaryRow label="디스플레이 용도" value={form.screenPurpose || "-"} />}
            {isScreenService && <SummaryRow label="디스플레이 카테고리" value={selectedScreenTemplateCategory.label} />}
            {isMenuService && <SummaryRow label="템플릿 이용 범위" value="같은 서비스의 모든 템플릿" />}
            {(isMenuService || isScreenService) && <SummaryRow label="제공 메뉴판" value="1개" />}
            <SummaryRow label={isScreenService ? "메뉴보드 이름" : "메뉴판 이름"} value={payload.menuName || "-"} />
            <SummaryRow label="공개 메뉴판 주소" value={payload.desiredSlug ? getPublicMenuUrl(payload.desiredSlug) : "-"} />
            <SummaryRow label="구매자 유형" value={payload.buyerType === "business" ? "사업자" : "개인"} />
            {canUsePromotionCode ? (
              <div className="border-t border-zinc-100 pt-4">
                <dt className="text-zinc-600">프로모션 코드</dt>
                <dd className="mt-2">
                  <div className="flex gap-2">
                    <input data-field-size="lg"
                      type="text"
                      value={promotionCodeInput}
                      onChange={(event) => {
                        setPromotionCodeInput(event.target.value);
                        setAppliedPromotion(null);
                        if (promotionState.type !== "idle") {
                          setPromotionState({ type: "idle", message: null });
                        }
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          handleApplyPromotionCode();
                        }
                      }}
                      placeholder="프로모션 코드를 입력하세요"
                      aria-label="프로모션 코드"
                      className="min-w-0 flex-1 rounded-full border border-zinc-200 bg-white px-3 py-2 text-copy font-medium text-zinc-900 outline-none transition focus:border-zinc-900"
                    />
                    <button
                      type="button"
                      onClick={handleApplyPromotionCode}
                      className="am-btn am-btn-primary shrink-0"
                    >
                      {isOpenPromotionApplied ? "적용됨" : "적용"}
                    </button>
                  </div>
                  {promotionState.message ? (
                    <p className={`mt-2 break-keep text-support font-medium leading-relaxed ${promotionState.type === "success" ? "text-emerald-700" : "text-red-600"}`}>
                      {promotionState.message}
                    </p>
                  ) : null}
                  {activePromotion ? (
                    <p className="mt-1 break-keep text-support font-medium leading-relaxed text-zinc-600">
                      현재 오픈 얼리버드 가격으로 결제됩니다.
                    </p>
                  ) : null}
                </dd>
              </div>
            ) : null}
            {shouldStartFreeTrial ? (
              <>
                <SummaryRow label="월 이용료" value={formatKrw(checkoutAmount)} />
                <SummaryRow label="오늘 결제 금액" value="0원" strong />
              </>
            ) : (isMenuService || (isScreenService && displayCheckoutQaEnabled)) && activePromotion ? (
              <>
                <SummaryRow
                  label="정상가"
                  value={`${activeProduct.billing_cycle === "monthly" ? "월 " : activeProduct.billing_cycle === "yearly" ? "연 " : ""}${formatKrw(activePromotion.originalAmount)}`}
                />
                <SummaryRow label="오픈 얼리버드 할인" value={promotionDiscountLabel} />
                <SummaryRow label="최종 결제금액" value={formatKrw(activePromotion.finalAmount)} strong />
              </>
            ) : (
              <SummaryRow label={isMenuService ? "오늘 결제 금액" : "금액"} value={formatKrw(checkoutAmount)} strong />
            )}
            {activePromotion ? <SummaryRow label="얼리버드 가입 기간" value={openDiscountPolicy.durationLabel} /> : null}
            {activeProduct.is_subscription ? <SummaryRow label={shouldStartFreeTrial ? "첫 결제 예정일" : "다음 결제 예정일"} value={nextBillingLabel} /> : null}
            {activeProduct.is_subscription ? <SummaryRow label={shouldStartFreeTrial ? "첫 결제 예정 금액" : "다음 결제 예정 금액"} value={formatKrw(checkoutAmount)} /> : null}
          </dl>
          {(isMenuService || isScreenService) && (
            <details className="mt-5 border-t border-zinc-200 pt-4 type-footnote text-zinc-600">
              <summary className="cursor-pointer font-bold text-zinc-700">결제 안내</summary>
              <div className="mt-3 space-y-2 break-keep">
                <p>
                  {shouldStartFreeTrial
                    ? `결제수단 등록 후 30일 동안 무료로 이용하며, ${monthlyFreeTrialFirstBillingDate} 전 해지하면 결제되지 않습니다.`
                    : "사업자 인증과 결제수단 등록 후 자동결제를 진행합니다."}
                </p>
                <p>{isMenuService ? "같은 서비스의 모든 템플릿을 추가 요금 없이 교체할 수 있습니다. 표시 금액은 VAT 포함입니다." : "디스플레이 메뉴판마다 별도 월 구독이 적용되며, 표시 금액은 VAT 포함입니다."}</p>
                <p>별도로 구독한 메뉴판에는 기존 메뉴 데이터를 가져올 수 있습니다.</p>
                {activePromotion ? <p>{openDiscountPolicy.note}</p> : null}
              </div>
            </details>
          )}
        </section>

        <section className="site-checkout-panel">
          <h2 className="type-subsection-title mb-5">약관 동의</h2>
          <div className="site-checkout-agreements">
            <label className="site-checkout-agreement-all flex items-start gap-3 text-copy font-medium leading-relaxed text-zinc-900">
              <input type="checkbox" checked={allAgreementsChecked} onChange={(event) => toggleAllAgreements(event.target.checked)} className="mt-1 h-4 w-4 accent-zinc-950" />
              <span>전체 동의</span>
            </label>
            {(Object.keys(agreementLabels) as AgreementKey[]).map((key) => (
              <div key={key} className="site-checkout-agreement">
                <div className="flex items-start gap-3 text-copy font-medium leading-relaxed text-zinc-600">
                  <input type="checkbox" aria-label={activeAgreementLabels[key]} checked={agreements[key]} onChange={() => toggleAgreement(key)} className="mt-1 h-4 w-4 accent-zinc-950" />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span>{activeAgreementLabels[key]}</span>
                      <button
                        type="button"
                        onClick={() => setActiveAgreement(key)}
                        className="am-btn am-btn-link site-consent-detail"
                      >
                        자세히 보기
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {!isPortOneReady && (
            <div className="site-notice site-notice-warning mt-6 p-4 text-copy font-medium leading-relaxed">
              {isDevelopment && mockEnabled
                ? "결제 설정 확인 전에도 신청 화면을 확인할 수 있습니다."
                : "PortOne 공개 환경변수가 없어서 결제를 진행할 수 없습니다. 개발 mock은 PORTONE_MOCK_ENABLED=true일 때만 동작합니다."}
            </div>
          )}

          {isSubscriptionProduct && !isBillingPortOneReady && (
            <div className="site-notice site-notice-warning mt-6 p-4 text-copy font-medium leading-relaxed">
              사업자 월/연 정기결제는 PortOne V2 빌링키 발급을 지원하는 채널의 channelKey가 필요합니다.
              `NEXT_PUBLIC_PORTONE_BILLING_CHANNEL_KEY`를 설정해주세요.
            </div>
          )}

          {uiState.message && (
            <div id="apply-checkout-message" className={`mt-6 whitespace-pre-line rounded-none border p-4 text-copy font-medium leading-relaxed ${getUiStateClassName(uiState.type)}`}>{uiState.message}</div>
          )}

          {canShowPaymentCompletionRecovery && (
            <div className="site-notice site-notice-info mt-6 p-4 text-copy font-medium leading-relaxed">
              <p>
                이미 승인된 Display {activeProduct.billing_cycle === "yearly" ? "연결제" : "월결제"} 결제가 있다면 새 결제창 없이 생성 처리만 다시 시도할 수 있습니다.
              </p>
              {pendingPaymentCompletion && (
                <p className="mt-2 text-support text-sky-700">
                  마지막 승인 결제: {pendingPaymentCompletion.paymentId}
                </p>
              )}
              <label className="mt-3 block">
                <span className="text-support font-medium uppercase text-sky-500">paymentId</span>
                <input data-field-size="lg"
                  type="text"
                  value={recoveryPaymentIdInput}
                  onChange={(event) => setRecoveryPaymentIdInput(event.target.value)}
                  placeholder="승인된 paymentId"
                  className="mt-2 w-full rounded-none border border-sky-200 bg-white px-4 py-3 text-support font-semibold text-zinc-900 outline-none transition focus:border-sky-600"
                />
              </label>
              {isSubscriptionProduct && (
                <label className="mt-3 block">
                  <span className="text-support font-medium uppercase text-sky-500">failed subscriptionId</span>
                  <input data-field-size="lg"
                    type="text"
                    value={recoverySubscriptionIdInput}
                    onChange={(event) => setRecoverySubscriptionIdInput(event.target.value)}
                    placeholder="실패 구독 기록 ID"
                    className="mt-2 w-full rounded-none border border-sky-200 bg-white px-4 py-3 text-support font-semibold text-zinc-900 outline-none transition focus:border-sky-600"
                  />
                </label>
              )}
              <button
                type="button"
                onClick={retryApprovedPaymentCompletion}
                disabled={
                  isLoading ||
                  !normalizeRecoverablePaymentId(recoveryPaymentIdInput || pendingPaymentCompletion?.paymentId || "") ||
                  (isSubscriptionProduct && !recoverySubscriptionIdInput.trim())
                }
                className="am-btn mt-3"
              >
                결제창 없이 후처리만 재시도
              </button>
              <p className="mt-2 text-support text-sky-700">
                {isSubscriptionProduct
                  ? "현재 신청 정보로 `/api/business-subscriptions/start`의 복구 모드만 호출합니다."
                  : "현재 신청 정보 또는 이 탭에 임시 저장된 주문 정보로 `/api/payment/complete`만 호출합니다."}
              </p>
            </div>
          )}

          {businessPaymentActionMessage && (
            <div className={`site-notice mt-6   p-4 text-copy font-medium leading-relaxed ${hasVerifiedBusinessProfile ? "site-notice-success" : businessVerificationState.type === "failed" ? "site-notice-error" : "site-notice-warning"}`}>
              {businessPaymentActionMessage}
            </div>
          )}

          <button
            type="button"
            onClick={handlePayment}
            disabled={paymentButtonDisabled}
            data-purpose="primary-action" className="am-btn am-btn-block am-btn-primary mt-6"
          >
            {activeProduct.product_key === personalTrialBasicProduct.product_key && paymentButtonLabel.includes("신청") ? "동의하고 첫 달 체험 시작하기" : isFormReady && !isLoading ? "동의하고 메뉴판 생성하기" : paymentButtonLabel}
          </button>
        </section>
      </aside>

      {activeAgreement && (
        <TermsModal
          title={getAgreementModalTitle(activeAgreement)}
          details={activeAgreementDetails[activeAgreement]}
          onClose={() => setActiveAgreement(null)}
        />
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  required: isRequired,
  type = "text",
  inputMode,
  min,
  maxLength,
  placeholder,
  helperText,
  helperIcon,
  errorText,
  successText,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: React.HTMLInputTypeAttribute;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  min?: number;
  maxLength?: number;
  placeholder?: string;
  helperText?: string;
  helperIcon?: ReactNode;
  errorText?: string | null;
  successText?: string;
  className?: string;
}) {
  const message = errorText ?? (value.trim() && successText ? successText : helperText);
  const messageClassName = errorText ? "text-red-600" : value.trim() && successText ? "text-emerald-700" : "text-zinc-600";

  return (
    <label className={className}>
      <span className="site-checkout-label">
        {label}
        {isRequired && <span className="text-red-500"> *</span>}
      </span>
      <input data-field-size="lg"
        type={type}
        inputMode={inputMode}
        min={min}
        maxLength={maxLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-invalid={Boolean(errorText)}
        className={`mt-2 w-full rounded-none border bg-white px-4 py-3 text-copy font-semibold text-zinc-900 outline-none transition ${
          errorText ? "border-red-200 focus:border-red-500" : value.trim() && successText ? "border-emerald-200 focus:border-emerald-600" : "border-zinc-200 focus:border-zinc-950"
        }`}
      />
      {message && (
        <p className={`mt-2 flex min-h-[18px] items-center gap-1.5 break-keep type-footnote ${messageClassName}`}>
          {helperIcon}
          <span>{message}</span>
        </p>
      )}
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  helperText = "선택해주세요.",
  placeholder = "선택해주세요.",
  required: isRequired,
  errorText,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly (string | { value: string; label: string })[];
  helperText?: string;
  placeholder?: string;
  required?: boolean;
  errorText?: string | null;
  className?: string;
}) {
  const message = errorText ?? helperText;

  return (
    <label className={className}>
      <span className="site-checkout-label">
        {label}
        {isRequired && <span className="text-red-500"> *</span>}
      </span>
      <select data-field-size="lg"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={isRequired}
        aria-invalid={Boolean(errorText)}
        className={`mt-2 w-full rounded-none border bg-white px-4 py-3 text-copy font-semibold text-zinc-900 outline-none transition ${
          errorText ? "border-red-200 focus:border-red-500" : "border-zinc-200 focus:border-zinc-950"
        }`}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={typeof option === "string" ? option : option.value} value={typeof option === "string" ? option : option.value}>
            {typeof option === "string" ? option : option.label}
          </option>
        ))}
      </select>
      {message && <p className={`mt-2 break-keep type-footnote ${errorText ? "text-red-600" : "text-zinc-600"}`}>{message}</p>}
    </label>
  );
}

function TextareaField({
  label,
  value,
  onChange,
  placeholder,
  helperText,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  helperText?: string;
  className?: string;
}) {
  return (
    <label className={className}>
      <span className="site-checkout-label">{label}</span>
      <textarea data-field-size="lg"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={5}
        className="mt-2 w-full resize-y rounded-none border border-zinc-200 bg-white px-4 py-3 text-copy font-semibold leading-relaxed text-zinc-900 outline-none transition focus:border-zinc-950"
      />
      {helperText && <p className="mt-2 break-keep type-footnote text-zinc-600">{helperText}</p>}
    </label>
  );
}

function PhoneInput({
  label,
  value,
  onChange,
  required: isRequired,
  errorText,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  errorText?: string | null;
  className?: string;
}) {
  const { prefix, middle, last } = parsePhoneNumber(value);
  const showSuccess = Boolean(value.trim() && !errorText);
  const message = errorText ?? (showSuccess ? "전화번호 형식이 올바릅니다." : "앞자리 선택 후 숫자만 입력해주세요.");

  function updatePhone(nextPrefix: string, nextMiddle: string, nextLast: string) {
    onChange(normalizePhoneNumberParts(nextPrefix, nextMiddle, nextLast));
  }

  return (
    <div className={className}>
      <span className="site-checkout-label">
        {label}
        {isRequired && <span className="text-red-500"> *</span>}
      </span>
      <div className="site-checkout-phone mt-2 grid grid-cols-[80px_minmax(0,1fr)_minmax(0,1fr)] gap-2">
        <select data-field-size="lg"
          value={prefix}
          aria-label={`${label} 앞자리`}
          onChange={(event) => updatePhone(event.target.value, middle, last)}
          className="w-full rounded-none border border-zinc-200 bg-white px-3 py-3 text-copy font-semibold text-zinc-900 outline-none transition focus:border-zinc-950"
        >
          {phonePrefixes.map((phonePrefix) => (
            <option key={phonePrefix} value={phonePrefix}>
              {phonePrefix}
            </option>
          ))}
        </select>
        <input data-field-size="lg"
          value={middle}
          aria-label={`${label} 중간 번호`}
          onChange={(event) => updatePhone(prefix, getDigits(event.target.value, 4), last)}
          inputMode="numeric"
          maxLength={4}
          placeholder="1234"
          aria-invalid={Boolean(errorText)}
          className={`w-full rounded-none border bg-white px-4 py-3 text-copy font-semibold text-zinc-900 outline-none transition ${
            errorText ? "border-red-200 focus:border-red-500" : showSuccess ? "border-emerald-200 focus:border-emerald-600" : "border-zinc-200 focus:border-zinc-950"
          }`}
        />
        <input data-field-size="lg"
          value={last}
          aria-label={`${label} 끝 번호`}
          onChange={(event) => updatePhone(prefix, middle, getDigits(event.target.value, 4))}
          inputMode="numeric"
          maxLength={4}
          placeholder="5678"
          aria-invalid={Boolean(errorText)}
          className={`w-full rounded-none border bg-white px-4 py-3 text-copy font-semibold text-zinc-900 outline-none transition ${
            errorText ? "border-red-200 focus:border-red-500" : showSuccess ? "border-emerald-200 focus:border-emerald-600" : "border-zinc-200 focus:border-zinc-950"
          }`}
        />
      </div>
      <p className={`mt-2 break-keep type-footnote ${errorText ? "text-red-600" : showSuccess ? "text-emerald-700" : "text-zinc-600"}`}>
        {message}
      </p>
    </div>
  );
}

/** Renewal look of the three-part phone input (Basic · Dining purchase); same value format as PhoneInput. */
function MenuPhone({ name, label, value, onChange, invalid }: { name: "restaurantPhone" | "buyerPhone" | "businessPhone"; label: string; value: string; onChange: (value: string) => void; invalid: boolean }) {
  const { prefix, middle, last } = parsePhoneNumber(value);
  const update = (nextPrefix: string, nextMiddle: string, nextLast: string) => onChange(normalizePhoneNumberParts(nextPrefix, nextMiddle, nextLast));
  return (
    <div className="am-apply-phone">
      <AmSelect data-early={`${name}-0`} value={prefix} aria-label={`${label} 앞자리`} onChange={(event) => update(event.target.value, middle, last)}>
        {phonePrefixes.map((phonePrefix) => <option key={phonePrefix} value={phonePrefix}>{phonePrefix}</option>)}
      </AmSelect>
      <AmInput data-early={`${name}-1`} value={middle} aria-label={`${label} 중간 번호`} onChange={(event) => update(prefix, getDigits(event.target.value, 4), last)} inputMode="numeric" maxLength={4} placeholder="1234" aria-invalid={invalid} />
      <AmInput data-early={`${name}-2`} value={last} aria-label={`${label} 끝 번호`} onChange={(event) => update(prefix, middle, getDigits(event.target.value, 4))} inputMode="numeric" maxLength={4} placeholder="5678" aria-invalid={invalid} />
    </div>
  );
}

function TermsModal({ title, details, onClose }: { title: string; details: string[]; onClose: () => void }) {
  return (
    <div className="site-dialog-overlay fixed inset-0 z-50 flex items-end justify-center p-0 md:items-center md:p-6" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="site-dialog site-dialog-panel site-dialog-sheet max-h-[86vh] w-full md:max-w-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="border-b border-zinc-100 p-6">
          <div className="flex items-start justify-between gap-4">
            <h3 className="type-subsection-title text-zinc-950">{title}</h3>
            <button type="button" onClick={onClose} className="am-btn">
              닫기
            </button>
          </div>
        </div>
        <div className="max-h-[56vh] space-y-4 overflow-y-auto p-6 text-copy font-semibold leading-relaxed text-zinc-600">
          {details.map((detail, index) => (
            <section key={detail} className="rounded-none bg-zinc-50 p-4">
              <h4 className="type-label mb-2 uppercase text-zinc-600">항목 {index + 1}</h4>
              <p>{detail}</p>
            </section>
          ))}
        </div>
        <div className="border-t border-zinc-100 p-6">
          <button type="button" onClick={onClose} className="am-btn am-btn-primary">
            확인
          </button>
        </div>
      </section>
    </div>
  );
}

function SummaryRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="site-checkout-summary-row" data-strong={strong}>
      <dt className="text-zinc-600">{label}</dt>
      <dd className={`text-right ${strong ? "type-content-title text-zinc-950" : "type-label text-zinc-800"}`}>{value}</dd>
    </div>
  );
}

function BusinessVerificationSummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="site-notice site-notice-success px-3 py-2">
      <p className="text-support font-medium uppercase text-emerald-500">{label}</p>
      <p className="mt-1 break-keep text-support font-medium text-emerald-900">{value}</p>
    </div>
  );
}
