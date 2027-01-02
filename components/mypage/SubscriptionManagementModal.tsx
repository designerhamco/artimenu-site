"use client";

import { useAmAsk } from "@/components/renewal/AmAsk";
import { useRouter } from "next/navigation";
import MenuPlanChangeModal from "./MenuPlanChangeModal";
import ServiceTierChangeDialog from "./ServiceTierChangeDialog";
import { parseServiceTier } from "@/lib/service-tiers";
import { useState, type FormEvent } from "react";

import { AmNotice, AmTextarea, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { useStepUp } from "@/components/renewal/AmStepUp";
import { AmKv, AmPill, AmPoints, AmSummary } from "@/components/renewal/account";

export type SubscriptionManagementModalProps = {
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
  defaultOpen?: boolean;
  billingMethod?: "monthly" | "yearly" | "unknown";
  refundConfirmEnabled?: boolean;
  /** Before the first payment of the 30-day free trial. */
  freeTrial?: boolean;
  restoredNotice?: {
    title: string;
    message: string;
  } | null;
  /** 베이직·다이닝 월 구독의 이용 범위(①②③) 바꾸기. */
  tierChange?: {
    menuSiteId: string;
    tierLabel: string;
    scheduledLabel: string | null;
    autoOpen: boolean;
    initialTier: string | null;
  } | null;
};

type ApiResult = {
  ok?: boolean;
  message?: string;
  status?: string;
  finalRefundAmount?: number | null;
  refundRequestId?: string;
};

type RefundQuote = {
  paidAmount: number;
  annualPrice: number;
  monthlyListPrice: number;
  billingStartedAt: string;
  nextBillingAt: string;
  refundBasisDate: string;
  usedDays: number;
  totalDays: number;
  remainingDays: number;
  monthlyBasisUsedAmount: number;
  annualBasisUsedAmount: number;
  discountClawbackAmount: number;
  preFeeRefundAmount: number;
  midtermCancellationFeeRate: number;
  midtermCancellationFeeAmount: number;
  estimatedRefundAmount: number;
  canAutoRefundLater: boolean;
  reasonIfNotRefundable: string | null;
  customerNotice: string;
};

type RefundQuoteState =
  | { status: "idle"; quote: null; message: null }
  | { status: "loading"; quote: null; message: null }
  | { status: "success"; quote: RefundQuote; message: null }
  | { status: "error"; quote: null; message: string };

type RefundConfirmState =
  | { status: "idle"; message: null; finalRefundAmount: null }
  | { status: "processing"; message: null; finalRefundAmount: null }
  | { status: "completed"; message: string; finalRefundAmount: number | null }
  | { status: "needs_review"; message: string; finalRefundAmount: number | null }
  | { status: "error"; message: string; finalRefundAmount: null };

const initialRefundQuoteState: RefundQuoteState = { status: "idle", quote: null, message: null };
const initialRefundConfirmState: RefundConfirmState = { status: "idle", message: null, finalRefundAmount: null };

async function parseApiResult(response: Response) {
  const result = (await response.json().catch(() => ({}))) as ApiResult;

  if (!response.ok || !result.ok) {
    throw new Error(result.message || "요청 처리에 실패했어요.");
  }

  return result;
}

function formatKrwLabel(amount: number) {
  return `${Math.round(amount).toLocaleString("ko-KR")}원`;
}

/** "2026.12.30", like every other date in 마이페이지. */
function formatDateLabel(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "-";
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, "0")).join(".");
}

export default function SubscriptionManagementModal({
  subscriptionId,
  productName,
  menuName,
  menuStatus,
  amountLabel,
  billingCycleLabel,
  nextBillingLabel,
  periodEndLabel,
  status,
  statusLabel,
  cancelAtPeriodEnd,
  cancelRequestedLabel,
  pgLabel,
  serviceEntitlementLabel,
  canManage,
  canChangePlan = false,
  defaultOpen = false,
  billingMethod = "unknown",
  refundConfirmEnabled = false,
  freeTrial = false,
  restoredNotice = null,
  tierChange = null,
}: SubscriptionManagementModalProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const stepUp = useStepUp();
  const { ask, dialog: askDialog } = useAmAsk();
  const [tierDialogOpen, setTierDialogOpen] = useState(Boolean(tierChange?.autoOpen));
  const [tierDialogKey, setTierDialogKey] = useState(0);
  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isViewingRefundGuide, setIsViewingRefundGuide] = useState(false);
  const [refundQuoteState, setRefundQuoteState] = useState<RefundQuoteState>(initialRefundQuoteState);
  const [refundConfirmState, setRefundConfirmState] = useState<RefundConfirmState>(initialRefundConfirmState);
  const [refundReason, setRefundReason] = useState("");
  const isYearlyBilling = billingMethod === "yearly";

  function closeModal() {
    setIsOpen(false);
    setIsViewingRefundGuide(false);
    setRefundQuoteState(initialRefundQuoteState);
    setRefundConfirmState(initialRefundConfirmState);
    setRefundReason("");
    if (defaultOpen) {
      router.replace("/mypage?tab=payments&billingTab=history", { scroll: false });
    }
  }

  async function loadRefundQuote() {
    setRefundQuoteState({ status: "loading", quote: null, message: null });
    setRefundConfirmState(initialRefundConfirmState);

    try {
      const response = await fetch("/api/business-subscriptions/refund/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscriptionId }),
      });
      const result = (await response.json().catch(() => ({}))) as ApiResult & { quote?: RefundQuote };

      if (!response.ok || !result.ok || !result.quote) {
        throw new Error(result.message || "예상 환불금액을 계산하지 못했어요.");
      }

      setRefundQuoteState({ status: "success", quote: result.quote, message: null });
    } catch (quoteError) {
      setRefundQuoteState({
        status: "error",
        quote: null,
        message: quoteError instanceof Error ? quoteError.message : "예상 환불금액을 계산하지 못했어요.",
      });
    }
  }

  async function submitCancellation(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/business-subscriptions/${encodeURIComponent(subscriptionId)}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      await parseApiResult(response);
      setIsConfirmingCancel(false);
      closeModal();
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "구독 해지 예약에 실패했어요.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function resumeCancellation() {
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/business-subscriptions/${encodeURIComponent(subscriptionId)}/resume`, {
        method: "POST",
      });
      await parseApiResult(response);
      closeModal();
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "해지 예약 취소에 실패했어요.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitRefundConfirm() {
    if (refundQuoteState.status !== "success" || !refundQuoteState.quote.canAutoRefundLater) return;
    if (!refundConfirmEnabled) {
      setRefundConfirmState({
        status: "error",
        message: "연결제 자동 환불 기능은 현재 QA 준비 중이에요.",
        finalRefundAmount: null,
      });
      return;
    }

    const amountLabel = formatKrwLabel(refundQuoteState.quote.estimatedRefundAmount);
    const ok = await ask({
      title: "환불을 진행할까요?",
      message: `예상 환불금액은 ${amountLabel}이에요. 잔여 환불 가능액에서 중도해지 수수료 10%를 뺀 금액이에요. 환불이 끝나면 메뉴판은 보관 상태로 바뀌고, 카드 취소는 결제수단에 따라 영업일 기준 3~7일이 걸릴 수 있어요.`,
      confirmLabel: "환불 진행",
      tone: "danger",
    });

    if (!ok) return;
    // 보안 3단계 (2026-12-10): 환불 전 본인 확인. 서버도 같은 확인을 다시 본다.
    if (!(await stepUp.ensure("구독 환불"))) return;

    setRefundConfirmState({ status: "processing", message: null, finalRefundAmount: null });
    setError(null);

    try {
      const response = await fetch("/api/business-subscriptions/refund/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscriptionId,
          customerReason: refundReason,
          acceptedRefundQuote: true,
        }),
      });
      const result = (await response.json().catch(() => ({}))) as ApiResult;

      if (!response.ok || !result.ok) {
        throw new Error(result.message || "환불 처리에 실패했어요.");
      }

      if (result.status === "completed") {
        setRefundConfirmState({
          status: "completed",
          message: result.message || "환불 처리가 접수됐어요.",
          finalRefundAmount: typeof result.finalRefundAmount === "number" ? result.finalRefundAmount : refundQuoteState.quote.estimatedRefundAmount,
        });
        router.refresh();
        return;
      }

      setRefundConfirmState({
        status: "needs_review",
        message: result.message || "자동 환불 처리 확인이 필요해요.",
        finalRefundAmount: typeof result.finalRefundAmount === "number" ? result.finalRefundAmount : null,
      });
      router.refresh();
    } catch (confirmError) {
      setRefundConfirmState({
        status: "error",
        message: confirmError instanceof Error ? confirmError.message : "환불 처리에 실패했어요.",
        finalRefundAmount: null,
      });
    }
  }


  function openModal() {
    setError(null);
    setIsConfirmingCancel(false);
    setIsViewingRefundGuide(false);
    setRefundQuoteState(initialRefundQuoteState);
    setRefundConfirmState(initialRefundConfirmState);
    setRefundReason("");
    setIsOpen(true);
  }

  const view = isConfirmingCancel ? "cancel" : isViewingRefundGuide ? "refund" : "main";
  const quote = refundQuoteState.status === "success" ? refundQuoteState.quote : null;
  const refundBusy = refundConfirmState.status === "processing";
  const canCancel = status === "active" && !cancelAtPeriodEnd && canManage && !restoredNotice;
  const canResume = status === "active" && cancelAtPeriodEnd && canManage && !restoredNotice;
  const canRequestRefund = isYearlyBilling && status === "active" && canManage && !restoredNotice;
  const needsSupport = (status === "expired" || status === "failed") && !restoredNotice;
  // Product names may already end with the billing cycle ("아티메뉴 베이직 월결제"); say it once.
  const planName = productName.endsWith(billingCycleLabel) ? productName.slice(0, -billingCycleLabel.length).replace(/[\s·]+$/, "") || productName : productName;
  const subject = `${menuName} · ${productName}`;

  const mainFooter = canCancel || canResume || canRequestRefund || needsSupport ? (
    <>
      {canCancel ? (
        <button type="button" className={`${amButtonClass({ variant: "danger" })} am-push-start`} onClick={() => { setError(null); setIsConfirmingCancel(true); }}>
          {isYearlyBilling ? "다음 연간 결제일부터 해지 예약" : "구독 해지 예약"}
        </button>
      ) : null}
      {needsSupport ? <a href="/mypage/inquiries" className={amButtonClass()}>고객지원 문의</a> : null}
      {canRequestRefund ? (
        <button type="button" className={amButtonClass()} onClick={() => { setError(null); setIsViewingRefundGuide(true); void loadRefundQuote(); }}>
          중도해지/환불 요청
        </button>
      ) : null}
      {canResume ? (
        <button type="button" className={amButtonClass({ variant: "primary" })} disabled={isSubmitting} onClick={resumeCancellation}>
          {isSubmitting ? "처리 중..." : "구독 유지하기 / 해지 예약 취소"}
        </button>
      ) : null}
    </>
  ) : undefined;

  const cancelFooter = (
    <>
      <button type="button" className={amButtonClass()} disabled={isSubmitting} onClick={() => setIsConfirmingCancel(false)}>계속 이용하기</button>
      <button type="button" className={amButtonClass({ variant: "danger-fill" })} disabled={isSubmitting} onClick={() => void submitCancellation()}>
        {isSubmitting ? "처리 중..." : freeTrial ? "첫 결제 없이 해지하기" : isYearlyBilling ? "다음 연간 결제일부터 해지하기" : "다음 결제일부터 해지하기"}
      </button>
    </>
  );

  const refundFooter = (
    <>
      <button type="button" className={amButtonClass()} disabled={refundBusy} onClick={() => setIsViewingRefundGuide(false)}>뒤로</button>
      <button
        type="button"
        className={amButtonClass({ variant: "danger-fill" })}
        disabled={!quote || !quote.canAutoRefundLater || !refundConfirmEnabled || refundBusy || refundConfirmState.status === "completed"}
        onClick={submitRefundConfirm}
      >
        {refundBusy ? "환불 처리 중..." : !refundConfirmEnabled ? "환불 진행 - 준비 중" : quote ? `${formatKrwLabel(quote.estimatedRefundAmount)} 환불 진행` : "환불 진행"}
      </button>
    </>
  );

  return (
    <>
      {stepUp.dialog}
      {askDialog}
      <button type="button" onClick={openModal} className={amButtonClass({ size: "sm" })} aria-haspopup="dialog">
        구독 관리
      </button>

      {tierChange ? (
        <ServiceTierChangeDialog
          key={tierDialogKey}
          menuSiteId={tierChange.menuSiteId}
          open={tierDialogOpen}
          onOpenChange={setTierDialogOpen}
          initialTier={parseServiceTier(tierChange.initialTier)}
        />
      ) : null}

      {canChangePlan && canManage && status === "active" && !cancelAtPeriodEnd && !restoredNotice ? (
        <MenuPlanChangeModal subscriptionId={subscriptionId} menuName={menuName} />
      ) : null}

      <AmDialog
        open={isOpen}
        onOpenChange={open => { if (!open) { setIsConfirmingCancel(false); closeModal(); } }}
        title={view === "cancel" ? "구독을 해지할까요?" : view === "refund" ? "중도해지/환불 요청" : "구독 관리"}
        subtitle={view === "main" ? menuName : subject}
        onBack={view === "cancel" ? () => setIsConfirmingCancel(false) : view === "refund" ? () => setIsViewingRefundGuide(false) : undefined}
        size={view === "cancel" ? "sm" : "md"}
        busy={isSubmitting || refundBusy}
        footer={view === "cancel" ? cancelFooter : view === "refund" ? refundFooter : mainFooter}
      >
        {view === "main" ? (
          <>
            {restoredNotice ? (
              <AmNotice tone="success">
                <strong>{restoredNotice.title}</strong><br />
                {restoredNotice.message} 이 결제 기록은 환불 처리 완료 내역으로 보관되며, 현재 이용 중인 새 구독은 별도 줄에서 확인할 수 있어요.
              </AmNotice>
            ) : null}
            <AmSummary
              title={`${planName} · ${billingCycleLabel}`}
              chip={<AmPill tone={cancelAtPeriodEnd ? "warning" : status === "active" ? "success" : "neutral"}>{cancelAtPeriodEnd ? "해지 예약됨" : freeTrial ? "무료 체험 중" : statusLabel}</AmPill>}
              amount={amountLabel}
            />
            <AmKv rows={[
              ...(tierChange ? [{
                label: "이용 범위",
                value: (
                  <span className="am-tierchg-current">
                    <span>
                      {tierChange.tierLabel}
                      {tierChange.scheduledLabel ? <span className="am-tierchg-scheduled"> → {tierChange.scheduledLabel}</span> : null}
                    </span>
                    {canManage && !cancelAtPeriodEnd && !restoredNotice ? (
                      <button type="button" className={amButtonClass({ size: "sm" })} onClick={() => { closeModal(); setTierDialogKey(key => key + 1); setTierDialogOpen(true); }}>
                        {tierChange.scheduledLabel ? "예약 보기 · 바꾸기" : "이용 범위 바꾸기"}
                      </button>
                    ) : null}
                  </span>
                ),
              }] : []),
              { label: cancelAtPeriodEnd ? "이용 종료 예정일" : freeTrial ? "첫 결제 예정일" : "다음 결제 예정일", value: cancelAtPeriodEnd ? periodEndLabel : nextBillingLabel },
              ...(cancelAtPeriodEnd ? [{ label: "해지 예약일", value: cancelRequestedLabel }] : []),
              { label: "연결된 메뉴판", value: `${menuName} · ${menuStatus}` },
              { label: "결제수단 / PG", value: pgLabel },
              { label: "서비스 권한", value: serviceEntitlementLabel },
            ]} />
            <AmNotice tone={cancelAtPeriodEnd ? "warning" : "info"}>
              {restoredNotice
                ? "기존 결제/환불 내역과 새 구독 내역은 분리되어 보관돼요."
                : freeTrial
                  ? cancelAtPeriodEnd
                    ? "첫 결제는 진행되지 않아요. 무료 체험이 끝나는 날까지 그대로 쓸 수 있어요. 그 뒤 메뉴판은 비공개로 바뀌고, 90일이 지나면 메뉴판 데이터와 업로드 이미지가 삭제될 수 있어요."
                    : "첫 결제 예정일 전에 해지하면 결제되지 않아요. 해지해도 무료 체험이 끝나는 날까지 그대로 쓸 수 있어요. 그 뒤 메뉴판은 비공개로 바뀌고, 90일이 지나면 메뉴판 데이터와 업로드 이미지가 삭제될 수 있어요."
                  : isYearlyBilling
                  ? "연결제는 매년 자동결제되는 연 정기결제 상품이에요. 해지 예약 시 다음 연간 결제일부터 자동결제가 중단되며, 이미 결제된 이용 기간까지 계속 사용할 수 있어요."
                  : "구독을 해지하면 다음 결제일부터 결제가 중단돼요. 이미 결제된 이용기간은 종료일까지 계속 이용할 수 있어요. 이용기간 종료 후 메뉴판은 비공개 처리되며, 종료 후 90일이 지나면 메뉴판 데이터와 업로드 이미지가 삭제될 수 있어요."}
            </AmNotice>
            {isYearlyBilling && !restoredNotice ? (
              <p className="am-fine">
                중도해지 및 환불이 필요한 경우 별도로 요청할 수 있어요. 사용한 기간은 월결제 기준 금액으로 재정산되며, 잔여 환불 가능액에서 중도해지 수수료 10%가 공제돼요. 환불 요청 후 처리 전까지는 환불 요청 취소가 가능할 수 있으며, 환불 처리 완료 후 메뉴판은 보관 상태로 전환돼요.
              </p>
            ) : null}
            {error ? <AmNotice tone="error" role="alert">{error}</AmNotice> : null}
          </>
        ) : null}

        {view === "cancel" ? (
          <>
            <AmPoints>
              <li>{freeTrial ? <>해지해도 <strong>무료 체험이 끝나는 날까지</strong> 사용할 수 있어요.</> : <>해지해도 <strong>이미 결제된 이용기간은 종료일까지</strong> 사용할 수 있어요.</>}</li>
              <li>{freeTrial ? "첫 결제는 진행되지 않아요." : isYearlyBilling ? "다음 연간 결제일부터 결제는 중단돼요." : "다음 결제일부터 결제는 중단돼요."}</li>
              <li>이용기간 종료 후 메뉴판은 비공개 처리되며, 종료 후 90일 이내 다시 구독하면 기존 데이터를 계속 사용할 수 있어요. 90일이 지나면 메뉴판 데이터와 업로드 이미지가 삭제될 수 있어요.</li>
            </AmPoints>
            <div className="am-field">
              <div className="am-label-row">
                <span className="am-label"><label htmlFor={`cancel-reason-${subscriptionId}`}>해지 사유 (선택)</label></span>
                <span className="am-counter">{reason.length} / 500</span>
              </div>
              <AmTextarea id={`cancel-reason-${subscriptionId}`} value={reason} onChange={event => setReason(event.target.value)} maxLength={500} placeholder="해지 사유를 남겨주세요." />
            </div>
            {error ? <AmNotice tone="error" role="alert">{error}</AmNotice> : null}
          </>
        ) : null}

        {view === "refund" ? (
          <>
            {refundQuoteState.status === "loading" ? <p className="am-fine" role="status">예상 환불금액을 계산하고 있어요.</p> : null}

            {refundQuoteState.status === "error" ? (
              <AmNotice tone="error" role="alert">
                <strong>자동 계산이 어려워요</strong><br />
                {refundQuoteState.message} 실제 환불은 실행되지 않았어요. 결제번호와 메뉴판명을 고객지원 채널로 알려주시면 확인을 도와드릴 수 있어요.
              </AmNotice>
            ) : null}

            {quote ? (
              <>
                <AmKv
                  rows={[
                    { label: "결제금액", value: formatKrwLabel(quote.paidAmount) },
                    { label: "결제일", value: formatDateLabel(quote.billingStartedAt) },
                    { label: "다음 결제 예정일", value: formatDateLabel(quote.nextBillingAt) },
                    { label: "월결제 기준 금액", value: `${formatKrwLabel(quote.monthlyListPrice)} / 월` },
                    { label: "사용일수 / 전체 이용일수", value: `${quote.usedDays}일 / ${quote.totalDays}일` },
                    { label: "남은 일수", value: `${quote.remainingDays}일` },
                    { label: "월결제 기준 사용료", value: formatKrwLabel(quote.monthlyBasisUsedAmount) },
                    { label: "연간 할인 혜택 재정산분", value: formatKrwLabel(quote.discountClawbackAmount) },
                    { label: "1차 환불 가능액", value: formatKrwLabel(quote.preFeeRefundAmount) },
                    { label: "중도해지 수수료 10%", value: `-${formatKrwLabel(quote.midtermCancellationFeeAmount)}` },
                    { label: "환불 기준일", value: formatDateLabel(quote.refundBasisDate) },
                  ]}
                  total={{ label: "최종 예상 환불금액", value: formatKrwLabel(quote.estimatedRefundAmount) }}
                />
                <p className="am-fine">{quote.customerNotice}</p>
                {quote.reasonIfNotRefundable ? <AmNotice tone="warning">{quote.reasonIfNotRefundable}</AmNotice> : null}
                {!refundConfirmEnabled ? <AmNotice tone="info">연결제 자동 환불 기능은 현재 QA 준비 중이에요. 예상 환불금액만 확인할 수 있어요.</AmNotice> : null}
                <div className="am-field">
                  <div className="am-label-row">
                    <span className="am-label"><label htmlFor={`refund-reason-${subscriptionId}`}>요청 사유 (선택)</label></span>
                    <span className="am-counter">{refundReason.length} / 500</span>
                  </div>
                  <AmTextarea id={`refund-reason-${subscriptionId}`} value={refundReason} onChange={event => setRefundReason(event.target.value)} maxLength={500} placeholder="중도해지/환불 사유를 남겨주세요." />
                </div>
              </>
            ) : null}

            <AmNotice tone="warning">
              환불금액은 요청일을 기준으로 산정돼요. 사용한 기간은 월결제 기준 금액으로 재정산되며, 잔여 환불 가능액에서 중도해지 수수료 10%가 공제돼요.
              <details>
                <summary className="am-text-link">자세히</summary>
                <p>연결제는 매년 자동결제되는 연 정기결제 상품이에요. 중도해지/환불을 요청하면 환불금액은 요청일을 기준으로 산정돼요.</p>
                <p>환불 요청 후 처리 전까지는 환불 요청 취소가 가능할 수 있으며, 환불 처리가 시작되면 고객지원 확인이 필요해요.</p>
                <p>고객 최종 확인 후 자동 환불 처리를 진행하며, 카드사 또는 결제수단에 따라 실제 취소 반영까지 영업일 기준 3~7일이 걸릴 수 있어요. 환불 처리 완료 후 메뉴판은 보관 상태로 전환되며, 보관 기간 내 재구독하면 기존 메뉴판을 복구할 수 있어요.</p>
              </details>
            </AmNotice>

            {refundBusy ? <p className="am-fine" role="status">환불 처리를 진행하고 있어요. 창을 닫지 말고 잠시만 기다려주세요.</p> : null}

            {refundConfirmState.status === "completed" ? (
              <AmNotice tone="success" role="status">
                <strong>환불 처리가 접수됐어요</strong><br />
                {refundConfirmState.message}
                {typeof refundConfirmState.finalRefundAmount === "number" ? ` 환불금액: ${formatKrwLabel(refundConfirmState.finalRefundAmount)}` : ""}
              </AmNotice>
            ) : null}

            {refundConfirmState.status === "needs_review" ? (
              <AmNotice tone="warning" role="status">
                <strong>고객지원 확인이 필요해요</strong><br />
                {refundConfirmState.message} 추가 결제나 재요청 없이 아티메뉴 고객지원 안내를 기다려주세요.
              </AmNotice>
            ) : null}

            {refundConfirmState.status === "error" ? (
              <AmNotice tone="error" role="alert">
                <strong>환불 처리에 실패했어요</strong><br />
                {refundConfirmState.message} 추가 결제나 재요청 없이 고객지원으로 문의해 주세요.
              </AmNotice>
            ) : null}
          </>
        ) : null}
      </AmDialog>
    </>
  );
}
