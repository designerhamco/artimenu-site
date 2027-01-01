"use client";

import type * as PortOneSdk from "@portone/browser-sdk/v2";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { AmButton, AmNotice } from "@/components/renewal";
import { AmApplyRows, AmApplyToday, AmApplyTrial } from "@/components/renewal/AmApply";
import AmDialog from "@/components/renewal/AmDialog";
import { clearBusinessPurchaseAttempt, getOrCreateBusinessPurchaseAttempt } from "@/lib/business-purchase-attempt";
import { BUSINESS_NOT_OPERATING_TITLE } from "@/lib/business-operating-status";
import { getInitialSubscriptionPaymentId } from "@/lib/payment-provisioning-idempotency";
import type { PurchaseApplicationView } from "@/lib/purchase-application-view";

export type PurchasePayment = {
  userId: string;
  storeId: string | null;
  billingChannelKey: string | null;
  trialAvailable: boolean;
  firstBillingDate: string;
};
type StartResult = { ok?: boolean; debugCode?: string; message?: string; menuSiteId?: string; slug?: string };
type Problem = { title: string; message: string };

const won = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;
const text = (value: unknown) => (typeof value === "string" ? value : "");

async function post<T>(url: string, body: unknown) {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const result = await response.json().catch(() => null) as T & { ok?: boolean } | null;
  return { ok: response.ok && Boolean(result?.ok), result };
}

/** 확인이 끝난 신청을 내 메뉴판에서 바로 결제한다. 구매 화면과 같은 결제 API와 구매 번호 규칙을 쓴다. */
export default function PayDialog({ open, onOpenChange, application, payment }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  application: PurchaseApplicationView;
  payment: PurchasePayment;
}) {
  const router = useRouter();
  const inFlight = useRef(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const { order } = application;
  const trial = payment.trialAvailable;

  async function registerCard() {
    if (!payment.storeId || !payment.billingChannelKey) throw new Error("지금은 카드를 등록할 수 없어요. 1:1 문의로 알려 주세요.");
    const PortOne = await import("@portone/browser-sdk/v2");
    const response = await PortOne.requestIssueBillingKey({
      storeId: payment.storeId,
      channelKey: payment.billingChannelKey,
      billingKeyMethod: "CARD",
      customer: { id: payment.userId, email: text(order.buyerEmail), phoneNumber: text(order.buyerPhone), name: { full: text(order.buyerName) } },
      customData: {
        product_key: order.product_key,
        plan_type: order.plan_type,
        billing_cycle: order.billing_cycle,
        billing_channel: "subscription",
        source: "purchase_application",
        promotion_code: order.promotionCode ?? undefined,
        free_trial_days: trial ? 30 : undefined,
        first_billing_date: trial ? payment.firstBillingDate : undefined,
      },
    } as unknown as Parameters<typeof PortOneSdk.requestIssueBillingKey>[0]) as { code?: string; message?: string; billingKey?: string; billingKeyInfo?: { billingKey?: string } } | undefined;
    const billingKey = response?.billingKeyInfo?.billingKey ?? response?.billingKey;
    if (!response || response.code || !billingKey) throw new Error(response?.message ?? "카드 정보를 확인하고 다시 시도해 주세요.");
    return billingKey;
  }

  async function start() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setProblem(null);
    try {
      const checked = await post<{ message?: string }>("/api/payment/preflight", { order });
      if (!checked.ok) {
        setProblem({ title: "이 내용으로는 시작할 수 없어요", message: checked.result?.message ?? "신청 내용을 바꾸고 다시 시도해 주세요." });
        return;
      }
      const attemptId = getOrCreateBusinessPurchaseAttempt(
        [payment.userId, order.product_key, application.designId, application.amount, order.businessProfileId, application.slug].join(":"), null);

      let billingKey: string;
      try {
        billingKey = await registerCard();
      } catch (reason) {
        setProblem({ title: "카드를 등록하지 못했어요", message: `${reason instanceof Error ? reason.message : "카드 정보를 확인하고 다시 시도해 주세요."} 신청 내용은 그대로 있어요.` });
        return;
      }

      const common = { mode: "new", businessProfileId: order.businessProfileId, productKey: order.product_key, billingCycle: order.billing_cycle, order };
      let started = await post<StartResult>("/api/business-subscriptions/start", { ...common, billingKey, purchaseAttemptId: attemptId, startWithFreeTrial: trial });
      if (!started.ok && !trial && ["PURCHASE_ATTEMPT_INCOMPLETE", "PURCHASE_ATTEMPT_REQUIRES_RECOVERY"].includes(started.result?.debugCode ?? "")) {
        // 이미 승인된 결제가 있으면 새로 결제하지 않고 메뉴판만 이어서 만든다.
        started = await post<StartResult>("/api/business-subscriptions/start", { ...common, recoverPaymentId: getInitialSubscriptionPaymentId(attemptId), recoverSubscriptionId: attemptId });
      }
      if (!started.ok || !started.result) {
        setProblem({
          title: started.result?.debugCode === "BUSINESS_NOT_OPERATING" ? BUSINESS_NOT_OPERATING_TITLE : "시작하지 못했어요",
          message: started.result?.message ?? "잠시 후 다시 시도해 주세요. 신청 내용은 그대로 있어요.",
        });
        return;
      }
      clearBusinessPurchaseAttempt();
      router.push(started.result.menuSiteId
        ? `/success?menuSiteId=${encodeURIComponent(started.result.menuSiteId)}`
        : `/success?slug=${encodeURIComponent(started.result.slug ?? application.slug)}`);
    } catch {
      setProblem({ title: "시작하지 못했어요", message: "인터넷 연결을 확인하고 다시 시도해 주세요. 신청 내용은 그대로 있어요." });
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <AmDialog open={open} onOpenChange={onOpenChange} busy={busy} title="결제하기" subtitle={`${application.menuName} · ${application.serviceLabel} 메뉴판`}
      footer={<>
        <AmButton disabled={busy} onClick={() => router.push(application.changeHref)}>신청 내용 바꾸기</AmButton>
        <AmButton variant="primary" disabled={!agreed || busy} onClick={start}>{busy ? "처리 중..." : "카드 등록하고 시작하기"}</AmButton>
      </>}>
      <div className="am-pa-stack">
        {problem ? <AmNotice tone="error" role="alert"><strong>{problem.title}</strong><br />{problem.message}</AmNotice> : null}
        <AmApplyRows rows={[
          { label: "템플릿", value: application.templateName },
          { label: "메뉴판 주소", value: `/menu/${application.slug}` },
          application.tierLabel ? { label: "이용 범위", value: application.tierLabel } : null,
          application.discountAmount > 0 ? { label: "정상가", value: `월 ${won(application.regularAmount)}` } : null,
          application.discountAmount > 0 ? { label: "오픈 멤버 할인", value: `-${won(application.discountAmount)}`, tone: "save" } : null,
          { label: trial ? "30일 뒤부터" : "매월", value: `월 ${won(application.amount)}`, tone: "strong" },
        ]} />
        <AmApplyToday label="오늘 결제 금액" amount={trial ? "0원" : won(application.amount)} />
        {trial
          ? <AmApplyTrial title={`30일 무료 · ${payment.firstBillingDate} 첫 결제 ${won(application.amount)}`}>그 전에 해지하면 결제되지 않아요.</AmApplyTrial>
          : <AmNotice>무료 체험을 이미 사용했어요. 오늘부터 월 구독으로 시작해요.</AmNotice>}
        <div className="am-apply-check">
          <label><input type="checkbox" checked={agreed} onChange={event => setAgreed(event.target.checked)} /><span><em>필수</em>결제 즉시 서비스가 시작되며, 정기결제·해지·환불 제한 조건을 확인했습니다.</span></label>
        </div>
      </div>
    </AmDialog>
  );
}
