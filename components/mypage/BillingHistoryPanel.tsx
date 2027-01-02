"use client";

import { useAmAsk } from "@/components/renewal/AmAsk";
import * as PortOne from "@portone/browser-sdk/v2";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { ChevronDown } from "@/app/components/ui/site-arrow";
import { Info, Search, SlidersHorizontal } from "@/app/components/ui/site-icon";
import PaymentDetailModal from "@/components/mypage/PaymentDetailModal";
import SubscriptionManagementModal, { type SubscriptionManagementModalProps } from "@/components/mypage/SubscriptionManagementModal";
import { AmNotice, AmSelect, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { AmKv, AmOption, AmPill, AmPoints } from "@/components/renewal/account";

export type BillingHistoryEntry = {
  id: string;
  productName: string;
  productKey: string;
  serviceType: "basic" | "dining" | "display" | "trial" | "other";
  serviceTypeLabel: string;
  billingMethod: "monthly" | "yearly" | "trial" | "one_time" | "unknown";
  billingMethodLabel: string;
  paymentMethod: string;
  paymentMethodLabel: string;
  statusBucket: "paid" | "failed" | "cancelled" | "refund_processing" | "refunded" | "needs_review" | "pending" | "unknown";
  statusLabel: string;
  statusTone: "success" | "warning" | "danger" | "neutral";
  serviceStatusBucket: "active" | "cancel_scheduled" | "refund_processing" | "archived" | "restored" | "unrecoverable" | "needs_review" | "unknown";
  serviceStatusLabel: string;
  serviceStatusTone: "success" | "warning" | "danger" | "neutral";
  paymentStatusBucket: BillingHistoryEntry["statusBucket"];
  paymentStatusLabel: string;
  paymentStatusTone: BillingHistoryEntry["statusTone"];
  paidAt: string | null;
  paidAtLabel: string;
  amountLabel: string;
  originalAmountLabel: string;
  refundAmountLabel?: string | null;
  /** 연결제 중도해지 환불의 산정 내역(저장된 견적과 실제 환불액이 같을 때만). */
  refundUsedAmountLabel?: string | null;
  refundFeeAmountLabel?: string | null;
  pgLabel: string;
  paymentIdLabel: string;
  receiptUrl?: string | null;
  menuName: string | null;
  menuSlug: string | null;
  menuPath: string;
  renewalLabel: string;
  renewalDateLabel: string;
  supportMessage?: string | null;
  restoreSubscription?: {
    menuSiteId: string;
    menuName: string;
    menuPath: string;
    serviceTypeLabel: string;
    retentionLabel: string;
    options: Array<{
      productKey: string;
      label: string;
      amountLabel: string;
      billingCycle: "monthly" | "yearly";
      nextBillingDescription: string;
      renewalDescription: string;
    }>;
  } | null;
  subscriptionManagement?: {
    subscriptionId: string;
    productName: string;
    menuName: string;
    menuStatus: string;
    amountLabel: string;
    billingCycleLabel: string;
    nextBillingLabel: string;
    periodEndLabel: string;
    status: string;
    statusLabel: string;
    cancelAtPeriodEnd: boolean;
    cancelRequestedLabel: string;
    pgLabel: string;
    serviceEntitlementLabel: string;
    canManage: boolean;
    canChangePlan?: boolean;
    defaultOpen: boolean;
    billingMethod: "monthly" | "yearly" | "unknown";
    freeTrial?: boolean;
    tierChange?: SubscriptionManagementModalProps["tierChange"];
    refundConfirmEnabled?: boolean;
    restoredNotice?: {
      title: string;
      message: string;
    } | null;
  } | null;
};

/** A subscription without a payment row: the 30-day free trial, which must be cancellable before the first payment and restorable after it ended. */
export type UnpaidSubscriptionEntry = {
  id: string;
  productName: string;
  menuName: string | null;
  menuPath: string;
  amountLabel: string;
  dateLabel: string;
  methodLabel: string;
  statusLabel: string;
  statusTone: "success" | "warning" | "danger" | "neutral";
  message: string | null;
  restoreSubscription: BillingHistoryEntry["restoreSubscription"];
  subscriptionManagement: BillingHistoryEntry["subscriptionManagement"];
};

type MenuBillingSchedule = {
  key: string;
  menuName: string;
  menuPath: string;
  dates: ReadonlyArray<{ label: string; value: string }>;
};

type BillingHistoryPanelProps = {
  entries: BillingHistoryEntry[];
  unpaidSubscriptions?: readonly UnpaidSubscriptionEntry[];
  menuSchedules?: readonly MenuBillingSchedule[];
  initialQuery?: string;
  /** The 결제내역 / AI 크레딧 / 알림톡 segment, drawn on the same line as 결제·환불 안내. */
  tabs?: ReactNode;
  restoreCheckoutEnabled?: boolean;
  restoreCheckoutConfig?: {
    userId: string;
    userEmail?: string | null;
    storeId?: string | null;
    billingChannelKey?: string | null;
  };
};

type FilterState = {
  from: string;
  to: string;
  serviceType: "all" | BillingHistoryEntry["serviceType"];
  billingMethod: "all" | BillingHistoryEntry["billingMethod"];
  serviceStatus: "all" | BillingHistoryEntry["serviceStatusBucket"];
  paymentStatus: "all" | BillingHistoryEntry["paymentStatusBucket"];
  query: string;
};

const initialFilters: FilterState = {
  from: "",
  to: "",
  serviceType: "all",
  billingMethod: "all",
  serviceStatus: "all",
  paymentStatus: "all",
  query: "",
};

const serviceTypeFilterOptions = [
  { value: "all", label: "전체" },
  { value: "basic", label: "베이직" },
  { value: "dining", label: "다이닝" },
  { value: "display", label: "디스플레이" },
];

const billingMethodFilterOptions = [
  { value: "all", label: "전체" },
  { value: "monthly", label: "월결제" },
  { value: "yearly", label: "연결제" },
];

const paymentStatusFilterOptions = [
  { value: "all", label: "전체" },
  { value: "paid", label: "결제완료" },
  { value: "failed", label: "결제실패" },
  { value: "cancelled", label: "결제취소" },
  { value: "refund_processing", label: "환불처리중" },
  { value: "refunded", label: "환불 처리 완료" },
  { value: "needs_review", label: "처리확인 필요" },
];

function toDateInputValue(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function isInDateRange(value: string | null, from: string, to: string) {
  const dateValue = toDateInputValue(value);
  if (!dateValue) return !from && !to;
  if (from && dateValue < from) return false;
  if (to && dateValue > to) return false;
  return true;
}

const serviceStatusFilterOptions = [
  { value: "all", label: "전체" },
  { value: "active", label: "이용중" },
  { value: "cancel_scheduled", label: "해지예약중" },
  { value: "refund_processing", label: "환불처리중" },
  { value: "archived", label: "보관중" },
  { value: "restored", label: "재구독 완료" },
  { value: "unrecoverable", label: "복구불가" },
  { value: "needs_review", label: "처리확인 필요" },
];

function FilterSelect({ label, value, onChange, options }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  const id = useId();
  return (
    <div className="am-field">
      <span className="am-label"><label htmlFor={id}>{label}</label></span>
      <AmSelect id={id} value={value} onChange={event => onChange(event.target.value)}>
        {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </AmSelect>
    </div>
  );
}

type RestorePreflightState =
  | { status: "idle"; message: string | null; nextBillingDescription: string | null; canRestore: boolean | null }
  | { status: "loading"; message: string | null; nextBillingDescription: string | null; canRestore: boolean | null }
  | { status: "success"; message: string; nextBillingDescription: string | null; canRestore: boolean }
  | { status: "error"; message: string; nextBillingDescription: string | null; canRestore: false };

type RestoreStartState =
  | { status: "idle"; message: string | null }
  | { status: "loading"; message: string }
  | { status: "success"; message: string }
  | { status: "error"; message: string };

type BillingKeyIssueResponse = {
  code?: string;
  message?: string;
  billingKey?: string;
  billingKeyInfo?: {
    billingKey?: string;
  };
};

function getBillingKeyFromIssueResponse(response: unknown) {
  const billingKeyResponse = response as BillingKeyIssueResponse | null | undefined;
  return billingKeyResponse?.billingKeyInfo?.billingKey ?? billingKeyResponse?.billingKey ?? "";
}

function RestoreSubscriptionModal({
  restore,
  restoreCheckoutEnabled = false,
  restoreCheckoutConfig,
}: {
  restore: NonNullable<BillingHistoryEntry["restoreSubscription"]>;
  restoreCheckoutEnabled?: boolean;
  restoreCheckoutConfig?: BillingHistoryPanelProps["restoreCheckoutConfig"];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selectedProductKey, setSelectedProductKey] = useState(restore.options[0]?.productKey ?? "");
  const [preflightState, setPreflightState] = useState<RestorePreflightState>({
    status: "idle",
    message: null,
    nextBillingDescription: restore.options[0]?.nextBillingDescription ?? null,
    canRestore: null,
  });
  const [startState, setStartState] = useState<RestoreStartState>({ status: "idle", message: null });
  const selectedOption = restore.options.find((option) => option.productKey === selectedProductKey) ?? restore.options[0] ?? null;
  const canStartRestore =
    restoreCheckoutEnabled &&
    Boolean(restoreCheckoutConfig?.userId && restoreCheckoutConfig.storeId && restoreCheckoutConfig.billingChannelKey) &&
    preflightState.status === "success" &&
    preflightState.canRestore === true &&
    Boolean(selectedProductKey) &&
    startState.status !== "loading";

  useEffect(() => {
    if (!open || !selectedProductKey) return;

    let cancelled = false;

    async function runPreflight() {
      setPreflightState({
        status: "loading",
        message: "복구 가능 상태를 확인하고 있어요.",
        nextBillingDescription: selectedOption?.nextBillingDescription ?? null,
        canRestore: null,
      });

      try {
        const response = await fetch("/api/business-subscriptions/restore/preflight", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            restoreMenuSiteId: restore.menuSiteId,
            selectedProductKey,
          }),
        });
        const result = (await response.json()) as {
          ok?: boolean;
          message?: string;
          preflight?: {
            canRestore?: boolean;
            message?: string;
            nextBillingDescription?: string | null;
          };
        };

        if (cancelled) return;

        if (!response.ok || !result.ok || !result.preflight) {
          setPreflightState({
            status: "error",
            message: result.message ?? "복구 가능 상태를 확인하지 못했어요.",
            nextBillingDescription: selectedOption?.nextBillingDescription ?? null,
            canRestore: false,
          });
          return;
        }

        setPreflightState({
          status: "success",
          message: result.preflight.message ?? "복구 가능한 메뉴판이에요.",
          nextBillingDescription: result.preflight.nextBillingDescription ?? selectedOption?.nextBillingDescription ?? null,
          canRestore: Boolean(result.preflight.canRestore),
        });
      } catch {
        if (cancelled) return;
        setPreflightState({
          status: "error",
          message: "복구 가능 상태 확인 중 문제가 발생했어요.",
          nextBillingDescription: selectedOption?.nextBillingDescription ?? null,
          canRestore: false,
        });
      }
    }

    void runPreflight();

    return () => {
      cancelled = true;
    };
  }, [open, restore.menuSiteId, selectedOption?.nextBillingDescription, selectedProductKey]);

  const { ask, dialog: askDialog } = useAmAsk();

  async function startRestoreCheckout() {
    if (!canStartRestore || !restoreCheckoutConfig?.storeId || !restoreCheckoutConfig.billingChannelKey || !restoreCheckoutConfig.userId) {
      setStartState({ status: "error", message: "재구독 복구 결제는 현재 QA 준비 중이에요." });
      return;
    }

    const confirmed = await ask({
      title: "재구독 결제를 진행할까요?",
      message: "선택한 요금제로 결제해요. 결제가 끝나면 보관 중인 메뉴판을 다시 쓸 수 있어요. AI 웰컴 크레딧은 추가되지 않아요.",
      confirmLabel: "결제 진행",
    });

    if (!confirmed) return;

    setStartState({ status: "loading", message: "PortOne 빌링키 발급창을 준비하고 있어요." });

    try {
      const issueResponse = await PortOne.requestIssueBillingKey({
        storeId: restoreCheckoutConfig.storeId,
        channelKey: restoreCheckoutConfig.billingChannelKey,
        billingKeyMethod: "CARD",
        customer: {
          id: restoreCheckoutConfig.userId,
          ...(restoreCheckoutConfig.userEmail ? { email: restoreCheckoutConfig.userEmail } : {}),
        },
        customData: {
          source: "mypage_restore_subscription",
          restore_menu_site_id: restore.menuSiteId,
          product_key: selectedProductKey,
        },
      } as unknown as Parameters<typeof PortOne.requestIssueBillingKey>[0]);
      const issueResult = issueResponse as BillingKeyIssueResponse | null | undefined;

      if (!issueResponse || issueResult?.code) {
        throw new Error(issueResult?.message ?? "빌링키 발급이 취소되었거나 실패했어요.");
      }

      const billingKey = getBillingKeyFromIssueResponse(issueResponse);
      if (!billingKey) {
        throw new Error("빌링키 발급 결과를 확인하지 못했어요.");
      }

      setStartState({ status: "loading", message: "재구독 첫 결제를 요청하고 있어요." });

      const response = await fetch("/api/business-subscriptions/restore/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restoreMenuSiteId: restore.menuSiteId,
          selectedProductKey,
          billingKey,
          acceptedRestoreTerms: true,
        }),
      });
      const result = (await response.json()) as {
        ok?: boolean;
        message?: string;
      };

      if (!response.ok || !result.ok) {
        throw new Error(result.message ?? "재구독 복구 결제에 실패했어요.");
      }

      setStartState({ status: "success", message: result.message ?? "재구독 복구가 완료됐어요." });
      router.replace(`/mypage?tab=payments&message=${encodeURIComponent("재구독 복구가 완료됐어요.")}`);
    } catch (error) {
      setStartState({
        status: "error",
        message: error instanceof Error ? error.message : "재구독 복구 결제 중 문제가 발생했어요.",
      });
    }
  }

  const preflightTone = preflightState.status === "error" || preflightState.canRestore === false ? "error" : preflightState.status === "success" ? "success" : "info";
  const starting = startState.status === "loading";

  return (
    <>
      {askDialog}
      <button type="button" onClick={() => setOpen(true)} className={amButtonClass({ variant: "primary", size: "sm" })} aria-haspopup="dialog">
        재구독·복구
      </button>

      <AmDialog
        open={open}
        onOpenChange={setOpen}
        title="재구독하고 복구"
        subtitle={`${restore.menuName} · ${restore.serviceTypeLabel}`}
        size="lg"
        busy={starting}
        footer={<>
          <button type="button" className={amButtonClass()} disabled={starting} onClick={() => setOpen(false)}>취소</button>
          <button type="button" className={amButtonClass({ variant: "primary" })} disabled={!canStartRestore} onClick={startRestoreCheckout}>
            {starting ? "재구독 결제 진행 중" : restoreCheckoutEnabled ? "선택한 요금제로 재구독" : "결제 연결 준비 중"}
          </button>
        </>}
      >
        <AmNotice tone="warning">{restore.retentionLabel}</AmNotice>
        <AmKv rows={[
          { label: "복구 대상", value: restore.menuName },
          { label: "서비스", value: restore.serviceTypeLabel },
          { label: "공개 주소", value: restore.menuPath },
        ]} />
        <div className="am-options" role="group" aria-label="복구할 구독 상품">
          {restore.options.map(option => (
            <AmOption
              key={option.productKey}
              selected={selectedProductKey === option.productKey}
              disabled={starting}
              onSelect={() => setSelectedProductKey(option.productKey)}
              title={option.label}
              price={option.amountLabel}
              description={option.renewalDescription}
            />
          ))}
        </div>
        <AmNotice tone={preflightTone} role={preflightState.status === "error" ? "alert" : "status"}>
          {preflightState.message ?? "복구할 구독 상품을 선택해 주세요."}
          {preflightState.nextBillingDescription ? <><br />다음 결제 예정일: {preflightState.nextBillingDescription}</> : null}
        </AmNotice>
        <AmPoints>
          <li>보관 기간 안에 재구독하면 <strong>기존 메뉴판을 다시 사용</strong>할 수 있어요.</li>
          <li>새 구독은 결제 완료일 기준으로 시작되며, 기존 환불 내역과 결제 내역은 그대로 보관돼요.</li>
          <li>재구독으로 AI 웰컴 크레딧은 추가되지 않으며 기존 보유 잔액은 유지돼요.</li>
        </AmPoints>
        {startState.message ? (
          <AmNotice tone={startState.status === "error" ? "error" : startState.status === "success" ? "success" : "info"} role={startState.status === "error" ? "alert" : "status"}>
            {startState.message}
          </AmNotice>
        ) : null}
        <p className="am-fine">
          {restoreCheckoutEnabled
            ? "결제를 마치면 보관 중인 메뉴판을 다시 쓸 수 있어요."
            : "재구독 결제는 아직 준비 중이에요. 급하면 1:1 문의로 알려 주세요."}
        </p>
      </AmDialog>
    </>
  );
}

/** List form of a formatted date: "2026. 12. 03. 오전 11:47" → "2026.12.03". The detail popup keeps the full label. */
function compactDate(label: string) {
  const match = /^(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.?/.exec(label.trim());
  return match ? `${match[1]}.${match[2].padStart(2, "0")}.${match[3].padStart(2, "0")}` : label;
}

/** List form of an amount: "₩6,900" → "6,900원". */
function wonLabel(label: string) {
  const match = /^₩\s?(-?[\d,]+)$/.exec(label.trim());
  return match ? `${match[1]}원` : label;
}

export default function BillingHistoryPanel({ entries, unpaidSubscriptions = [], menuSchedules = [], initialQuery = "", restoreCheckoutEnabled = false, restoreCheckoutConfig, tabs }: BillingHistoryPanelProps) {
  const queryId = useId();
  const [filters, setFilters] = useState<FilterState>(() => ({ ...initialFilters, query: initialQuery }));
  const filteredEntries = useMemo(() => {
    const normalizedQuery = filters.query.trim().toLowerCase();

    return entries.filter((entry) => {
      if (!isInDateRange(entry.paidAt, filters.from, filters.to)) return false;
      if (filters.serviceType !== "all" && entry.serviceType !== filters.serviceType) return false;
      if (filters.billingMethod !== "all" && entry.billingMethod !== filters.billingMethod) return false;
      if (filters.serviceStatus !== "all" && entry.serviceStatusBucket !== filters.serviceStatus) return false;
      if (filters.paymentStatus !== "all" && entry.paymentStatusBucket !== filters.paymentStatus) return false;

      if (normalizedQuery) {
        const searchText = [
          entry.productName,
          entry.menuName,
          entry.menuSlug,
          entry.menuPath,
          entry.paymentIdLabel,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!searchText.includes(normalizedQuery)) return false;
      }

      return true;
    });
  }, [entries, filters]);

  const hasActiveFilters = JSON.stringify(filters) !== JSON.stringify(initialFilters);
  const scheduleQuery = filters.query.trim().toLowerCase();
  const matchingSchedules = menuSchedules.filter(menu => `${menu.menuName} ${menu.menuPath}`.toLowerCase().includes(scheduleQuery));

  // Payment filters (date, method, state) hide subscriptions that have no payment yet; the search still finds them.
  const onlyQuery = JSON.stringify({ ...filters, query: "" }) === JSON.stringify(initialFilters);
  const shownUnpaid = onlyQuery ? unpaidSubscriptions.filter(item => `${item.productName} ${item.menuName ?? ""} ${item.menuPath}`.toLowerCase().includes(scheduleQuery)) : [];
  const shownCount = filteredEntries.length + shownUnpaid.length;

  const extraFilterCount = [filters.serviceType, filters.billingMethod, filters.serviceStatus, filters.paymentStatus].filter(value => value !== "all").length;
  const [filterOpen, setFilterOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!filterOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) setFilterOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setFilterOpen(false);
      filterRef.current?.querySelector<HTMLButtonElement>("button[aria-expanded]")?.focus();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [filterOpen]);

  const dateRange = (
    <div className="am-daterange">
      <input type="date" aria-label="결제 시작일" value={filters.from} max={filters.to || undefined} onChange={event => setFilters(current => ({ ...current, from: event.target.value }))} />
      <span aria-hidden="true">~</span>
      <input type="date" aria-label="결제 종료일" value={filters.to} min={filters.from || undefined} onChange={event => setFilters(current => ({ ...current, to: event.target.value }))} />
    </div>
  );

  return (
    <>
      <div className="am-pay-top">
        {tabs}
        <button type="button" className="am-text-link am-pay-guide" data-tone="muted" aria-haspopup="dialog" onClick={() => setGuideOpen(true)}><Info aria-hidden="true" /><span>결제·환불 안내</span></button>
      </div>

      <div className="am-toolbar am-pay-toolbar" role="search" aria-label="결제내역 필터">
        <label className="am-search">
          <Search aria-hidden="true" />
          <span className="sr-only">매장명 / 메뉴판 주소 / 결제번호 검색</span>
          <input id={queryId} type="search" value={filters.query} onChange={event => setFilters(current => ({ ...current, query: event.target.value }))} placeholder="매장명, 메뉴판 주소, 결제번호" />
        </label>
        <span className="am-pay-wide">{dateRange}</span>
        <div className="am-filter" ref={filterRef}>
          <button type="button" className={amButtonClass()} aria-expanded={filterOpen} aria-haspopup="dialog" onClick={() => setFilterOpen(current => !current)}>
            <SlidersHorizontal aria-hidden="true" />필터{extraFilterCount > 0 ? <span className="am-filter-count" aria-label={`${extraFilterCount}개 적용`}>{extraFilterCount}</span> : null}
          </button>
          {filterOpen ? (
            <div className="am-popover" role="dialog" aria-label="상세 필터">
              <div className="am-field am-pay-narrow"><span className="am-label">결제일</span>{dateRange}</div>
              <FilterSelect label="서비스 유형" value={filters.serviceType} onChange={value => setFilters(current => ({ ...current, serviceType: value as FilterState["serviceType"] }))} options={serviceTypeFilterOptions} />
              <FilterSelect label="결제 방식" value={filters.billingMethod} onChange={value => setFilters(current => ({ ...current, billingMethod: value as FilterState["billingMethod"] }))} options={billingMethodFilterOptions} />
              <FilterSelect label="서비스 상태" value={filters.serviceStatus} onChange={value => setFilters(current => ({ ...current, serviceStatus: value as FilterState["serviceStatus"] }))} options={serviceStatusFilterOptions} />
              <FilterSelect label="결제/환불 상태" value={filters.paymentStatus} onChange={value => setFilters(current => ({ ...current, paymentStatus: value as FilterState["paymentStatus"] }))} options={paymentStatusFilterOptions} />
            </div>
          ) : null}
        </div>
        {hasActiveFilters ? <button type="button" className="am-text-link" data-tone="muted" onClick={() => setFilters(initialFilters)}>초기화</button> : null}
        <span className="am-count" aria-live="polite">{shownCount.toLocaleString("ko-KR")} / {(entries.length + unpaidSubscriptions.length).toLocaleString("ko-KR")}건</span>
      </div>

      <section className="am-card am-pay-list" data-flush="" aria-label="결제내역">
        {shownCount > 0 ? (
          <>
            <div className="am-pay-head" aria-hidden="true">
              <span>결제일</span><span>상품 · 메뉴판</span><span>결제 방식</span><span data-align="end">금액</span><span data-area="status">상태</span><span data-align="end">관리</span>
            </div>
            {shownUnpaid.map(item => (
              <article key={item.id} className="am-pay-row">
                <span className="am-date" data-area="date">{item.dateLabel}</span>
                <div className="am-two" data-area="prod">
                  <b>{item.productName}</b>
                  <span>{item.menuName ?? "연결 메뉴판 없음"}{item.menuPath ? <span className="am-pay-path"> · {item.menuPath}</span> : null}</span>
                </div>
                <span data-area="method">{item.methodLabel}</span>
                <div className="am-two" data-area="amount"><b className="am-num">{wonLabel(item.amountLabel)}</b></div>
                <div className="am-pills" data-area="status"><AmPill tone={item.statusTone}>{item.statusLabel}</AmPill></div>
                <div className="am-row-actions" data-area="actions">
                  {item.restoreSubscription ? <RestoreSubscriptionModal restore={item.restoreSubscription} restoreCheckoutEnabled={restoreCheckoutEnabled} restoreCheckoutConfig={restoreCheckoutConfig} />
                    : item.subscriptionManagement ? <SubscriptionManagementModal {...item.subscriptionManagement} /> : null}
                </div>
                {item.message ? <div className="am-pay-note" data-area="note"><AmNotice tone={item.statusTone === "success" ? "info" : "warning"}>{item.message}</AmNotice></div> : null}
              </article>
            ))}
            {filteredEntries.map(entry => (
              <article key={entry.id} className="am-pay-row">
                <span className="am-date" data-area="date">{compactDate(entry.paidAtLabel)}</span>
                <div className="am-two" data-area="prod">
                  <b>{entry.productName}</b>
                  <span>{entry.menuName ?? "연결 메뉴판 없음"}{entry.menuPath ? <span className="am-pay-path"> · {entry.menuPath}</span> : null}</span>
                </div>
                <span data-area="method">{entry.billingMethodLabel}</span>
                <div className="am-two" data-area="amount">
                  <b className="am-num">{wonLabel(entry.originalAmountLabel)}</b>
                  {entry.refundAmountLabel ? <span className="am-num">환불 {wonLabel(entry.refundAmountLabel)}</span> : null}
                </div>
                <div className="am-pills" data-area="status">
                  <AmPill tone={entry.paymentStatusTone}>{entry.paymentStatusLabel}</AmPill>
                  <AmPill tone={entry.serviceStatusTone}>{entry.serviceStatusLabel}</AmPill>
                </div>
                <div className="am-row-actions" data-area="actions">
                  {entry.restoreSubscription ? (
                    <RestoreSubscriptionModal restore={entry.restoreSubscription} restoreCheckoutEnabled={restoreCheckoutEnabled} restoreCheckoutConfig={restoreCheckoutConfig} />
                  ) : entry.subscriptionManagement ? (
                    <SubscriptionManagementModal {...entry.subscriptionManagement} />
                  ) : null}
                  <PaymentDetailModal
                    productName={entry.productName}
                    statusLabel={entry.statusLabel}
                    statusTone={entry.statusTone}
                    paidAtLabel={entry.paidAtLabel}
                    amountLabel={entry.amountLabel}
                    pgLabel={entry.pgLabel}
                    paymentIdLabel={entry.paymentIdLabel}
                    receiptUrl={entry.receiptUrl}
                    menuName={entry.menuName}
                    details={[
                      { label: "공개 주소", value: entry.menuPath },
                      { label: "서비스 유형", value: entry.serviceTypeLabel },
                      { label: "결제 방식", value: entry.billingMethodLabel },
                      { label: "결제금액", value: entry.originalAmountLabel },
                      ...(entry.refundUsedAmountLabel ? [{ label: "월결제 기준 사용료", value: `-${entry.refundUsedAmountLabel}` }] : []),
                      ...(entry.refundFeeAmountLabel ? [{ label: "중도해지 수수료 10%", value: `-${entry.refundFeeAmountLabel}` }] : []),
                      ...(entry.refundAmountLabel ? [{ label: "환불금액", value: entry.refundAmountLabel }] : []),
                      { label: "결제수단", value: entry.paymentMethodLabel },
                      { label: entry.renewalLabel, value: entry.renewalDateLabel },
                      { label: "정기결제", value: entry.billingMethod === "trial" ? "이전 체험 상품" : entry.billingMethod === "one_time" ? "1회 결제" : "정기결제" },
                    ]}
                  />
                </div>
                {entry.supportMessage ? <div className="am-pay-note" data-area="note"><AmNotice tone="warning">{entry.supportMessage}</AmNotice></div> : null}
              </article>
            ))}
          </>
        ) : (
          <div className="am-blank">
            <b>조건에 맞는 결제내역이 없어요</b>
            <span>필터를 초기화하거나 다른 조건으로 다시 확인해 주세요.</span>
          </div>
        )}
      </section>

      {matchingSchedules.length > 0 ? (
        <section className="am-card am-pay-sched">
          <details open>
            <summary><span className="am-section-title">메뉴판 이용 일정<span className="am-count">{matchingSchedules.length}</span></span><ChevronDown aria-hidden="true" /></summary>
            <ul className="am-pay-sched-rows">
              {matchingSchedules.map(menu => (
                <li key={menu.key}>
                  <span className="am-pay-sched-name"><b>{menu.menuName}</b><span>{menu.menuPath}</span></span>
                  <span className="am-pay-sched-dates">
                    {menu.dates.map(date => <span key={date.label}><span>{date.label}</span><b className="am-num">{compactDate(date.value)}</b></span>)}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        </section>
      ) : null}

      <AmDialog open={guideOpen} onOpenChange={setGuideOpen} title="결제·환불 안내" size="sm"
        footer={<button type="button" className={amButtonClass({ variant: "primary" })} onClick={() => setGuideOpen(false)}>확인</button>}>
        <AmPoints>
          <li>월결제와 연결제는 모두 <strong>정기결제 상품</strong>이에요. 해지 예약 시 다음 결제일부터 자동결제가 중단되며, 이미 결제된 이용 기간까지 계속 사용할 수 있어요.</li>
          <li>연결제는 매년 자동결제되는 연 정기결제 상품이에요. 중도해지/환불은 사용 기간을 월결제 기준 금액으로 재정산한 뒤, 잔여 환불 가능액에서 <strong>중도해지 수수료 10%</strong>를 공제하는 방식으로 안내해요.</li>
          <li>구독 해지, 환불 요청, 재구독하고 복구는 구독/결제내역에서 관리하고, 편집·미리보기·공개 메뉴판 보기·QR 관리는 내 메뉴판에서 사용할 수 있어요.</li>
        </AmPoints>
      </AmDialog>
    </>
  );
}
