"use client";

import type * as PortOneSdk from "@portone/browser-sdk/v2";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { AmButton, AmNotice } from "@/components/renewal";
import { AmApplyRows, AmApplyToday, AmApplyTrial } from "@/components/renewal/AmApply";
import AmDialog from "@/components/renewal/AmDialog";
import { saveApplyDraft, splitPortOneReturn, takeApplyDraft } from "@/lib/apply-form-draft";
import { getBillingKeyWindowFields } from "@/lib/billing-key-window";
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
/** 카드 등록 화면에 다녀오는 동안 두는 내용. context는 동의하고 누른 신청 내용이다. */
type PayDraft = { attemptId: string; context: string };
/** 휴대폰에서 카드 등록을 마치고 돌아온 결과 */
export type CardReturn = { billingKey: string; failed: boolean; draft: PayDraft | null };

/** 카드 등록 화면에서 돌아왔으면 결과를 한 번만 꺼내고 주소를 되돌린다. */
export function takeCardReturn(userId: string): CardReturn | null {
  const { url, path, returned } = splitPortOneReturn(window.location.href);
  if (returned?.kind !== "billing") return null;
  const draft = takeApplyDraft<PayDraft>(userId, path);
  window.history.replaceState(null, "", url);
  return { billingKey: returned.id, failed: returned.failed, draft };
}

const won = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;
const text = (value: unknown) => (typeof value === "string" ? value : "");

async function post<T>(url: string, body: unknown) {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const result = await response.json().catch(() => null) as T & { ok?: boolean } | null;
  return { ok: response.ok && Boolean(result?.ok), result };
}

/** 확인이 끝난 신청을 내 메뉴판에서 바로 결제한다. 구매 화면과 같은 결제 API와 구매 번호 규칙을 쓴다. */
export default function PayDialog({ open, onOpenChange, application, payment, cardReturn }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  application: PurchaseApplicationView;
  payment: PurchasePayment;
  cardReturn?: CardReturn | null;
}) {
  const router = useRouter();
  const inFlight = useRef(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const { order } = application;
  const trial = payment.trialAvailable;
  const attemptContext = [payment.userId, order.product_key, application.designId, application.amount, order.businessProfileId, application.slug].join(":");
  const draftContext = `${attemptContext}:${trial ? "trial" : "paid"}`;
  const resumed = useRef(false);

  // 카드 등록 화면에서 뒤로 돌아오면 멈춰 있던 '처리 중'을 푼다.
  useEffect(() => {
    const unfreeze = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      inFlight.current = false;
      setBusy(false);
    };
    window.addEventListener("pageshow", unfreeze);
    return () => window.removeEventListener("pageshow", unfreeze);
  }, []);

  /** 카드를 등록한다. 화면을 옮겨 가면 결과 없이 끝나고, 돌아온 뒤 resume이 잇는다. */
  async function registerCard(attemptId: string) {
    if (!payment.storeId || !payment.billingChannelKey) throw new Error("지금은 카드를 등록할 수 없어요. 1:1 문의로 알려 주세요.");
    const PortOne = await import("@portone/browser-sdk/v2");
    saveApplyDraft<PayDraft>(payment.userId, splitPortOneReturn(window.location.href).path, { attemptId, context: draftContext });
    const response = await PortOne.requestIssueBillingKey({
      storeId: payment.storeId,
      channelKey: payment.billingChannelKey,
      billingKeyMethod: "CARD",
      ...getBillingKeyWindowFields(`${application.serviceLabel} 월 구독`),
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
    if (!response) return null;
    const billingKey = response.billingKeyInfo?.billingKey ?? response.billingKey;
    if (response.code || !billingKey) throw new Error(response.message ?? "카드 정보를 확인하고 다시 시도해 주세요.");
    return billingKey;
  }

  async function runOnce(work: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setProblem(null);
    try {
      await work();
    } catch {
      setProblem({ title: "시작하지 못했어요", message: "인터넷 연결을 확인하고 다시 시도해 주세요. 신청 내용은 그대로 있어요." });
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function start() {
    return runOnce(async () => {
      const checked = await post<{ message?: string }>("/api/payment/preflight", { order });
      if (!checked.ok) {
        setProblem({ title: "이 내용으로는 시작할 수 없어요", message: checked.result?.message ?? "신청 내용을 바꾸고 다시 시도해 주세요." });
        return;
      }
      const attemptId = getOrCreateBusinessPurchaseAttempt(attemptContext, null);

      let billingKey: string | null;
      try {
        billingKey = await registerCard(attemptId);
      } catch (reason) {
        takeApplyDraft(payment.userId, "");
        setProblem({ title: "카드를 등록하지 못했어요", message: `${reason instanceof Error ? reason.message : "카드 정보를 확인하고 다시 시도해 주세요."} 신청 내용은 그대로 있어요.` });
        return;
      }
      if (!billingKey) return;
      takeApplyDraft(payment.userId, "");
      await startSubscription(billingKey, attemptId);
    });
  }

  async function startSubscription(billingKey: string, attemptId: string) {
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
  }

  function resume({ billingKey, failed, draft }: CardReturn) {
    return runOnce(async () => {
      if (failed) {
        setProblem({ title: "카드를 등록하지 못했어요", message: "카드 등록을 마치지 않았어요. 결제되지 않았으니 다시 시도해 주세요." });
      } else if (draft?.context !== draftContext) {
        setProblem({ title: "이어서 시작하지 못했어요", message: "신청 내용을 다시 확인해야 해요. 결제되지 않았으니 아래 내용을 보고 다시 시작해 주세요." });
      } else {
        setAgreed(true);
        await startSubscription(billingKey, draft.attemptId);
      }
    });
  }

  useEffect(() => {
    if (!cardReturn || resumed.current) return;
    resumed.current = true;
    queueMicrotask(() => { void resume(cardReturn); });
  });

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
