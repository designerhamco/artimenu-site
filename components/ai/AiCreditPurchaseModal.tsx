"use client";

import * as PortOne from "@portone/browser-sdk/v2";
import { useState } from "react";

import { AmNotice, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { AmOption } from "@/components/renewal/account";
import { AI_CREDIT_PACKS, type AiCreditBalance, type AiCreditPackKey } from "@/lib/ai-credits";

type AiCreditPurchaseModalProps = {
  open: boolean;
  onClose: () => void;
  menuSiteId: string;
  menuName: string;
  userId: string;
  userEmail?: string | null;
  storeId?: string;
  channelKey?: string;
  pendingProductKey: AiCreditPackKey | null;
  setPendingProductKey: (productKey: AiCreditPackKey | null) => void;
  onPurchased: (balance: AiCreditBalance, message: string) => void;
  onError: (message: string) => void;
};

type CompleteResponse = {
  ok?: boolean;
  message?: string;
  balance?: AiCreditBalance;
};

function createPaymentId() {
  const timestamp = Date.now().toString(36);
  const random = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().replaceAll("-", "").slice(0, 18)
    : Math.random().toString(36).slice(2, 20);
  return `ai-${timestamp}-${random}`;
}

function getPaymentErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes("cancel") || message.includes("취소")) {
    return "결제가 취소되었습니다.";
  }

  if (lowerMessage.includes("complete") || lowerMessage.includes("verify") || message.includes("검증") || message.includes("충전 처리")) {
    return "AI 크레딧 충전에 실패했습니다. 결제 상태를 확인해주세요.";
  }

  return message || "AI 크레딧 결제창을 열지 못했습니다.";
}

export default function AiCreditPurchaseModal({
  open,
  onClose,
  menuSiteId,
  userId,
  userEmail,
  storeId,
  channelKey,
  pendingProductKey,
  setPendingProductKey,
  onPurchased,
  onError,
}: AiCreditPurchaseModalProps) {
  const [localError, setLocalError] = useState<string | null>(null);
  const [refundPolicyAgreed, setRefundPolicyAgreed] = useState(false);
  const packs = Object.values(AI_CREDIT_PACKS);
  const [selectedProductKey, setSelectedProductKey] = useState<AiCreditPackKey>(() => (packs[1] ?? packs[0]).productKey);

  const isPortOneReady = Boolean(storeId && channelKey);

  function closeModal() {
    setRefundPolicyAgreed(false);
    setLocalError(null);
    onClose();
  }

  async function completePurchase(paymentId: string, productKey: AiCreditPackKey) {
    const response = await fetch("/api/ai-credits/purchase/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        paymentId,
        productKey,
        menuSiteId,
      }),
    });
    const result = (await response.json()) as CompleteResponse;

    if (!response.ok || !result.ok || !result.balance) {
      throw new Error(result.message ?? "AI 크레딧 충전 처리에 실패했습니다.");
    }

    onPurchased(result.balance, result.message ?? "AI 크레딧 충전이 완료되었습니다.");
    closeModal();
  }

  async function startPurchase(productKey: AiCreditPackKey) {
    if (!refundPolicyAgreed) {
      const message = "AI 크레딧 충전 후 취소/환불 제한 정책에 동의해주세요.";
      setLocalError(message);
      onError(message);
      return;
    }

    const product = AI_CREDIT_PACKS[productKey];
    setPendingProductKey(productKey);
    setLocalError(null);
    onError("");

    try {
      if (!isPortOneReady || !storeId || !channelKey) {
        console.debug("[ai-credit-payment] missing public payment config", {
          hasStoreId: Boolean(storeId),
          hasChannelKey: Boolean(channelKey),
          productKey,
          amount: product.amount,
        });
        throw new Error("결제 설정을 확인할 수 없습니다. 잠시 후 다시 시도해주세요.");
      }

      const paymentId = createPaymentId();
      console.debug("[ai-credit-payment] request payment", {
        hasStoreId: Boolean(storeId),
        hasChannelKey: Boolean(channelKey),
        productKey,
        amount: product.amount,
      });
      const payment = await PortOne.requestPayment({
        storeId,
        channelKey,
        paymentId,
        orderName: product.name,
        totalAmount: product.amount,
        currency: product.currency,
        payMethod: "CARD",
        customer: {
          customerId: userId,
          email: userEmail ?? undefined,
        },
        customData: {
          purpose: "ai_credit_purchase",
          product_key: product.productKey,
          productKey: product.productKey,
          credits: product.credits,
          payment_type: product.paymentType,
          menu_site_id: menuSiteId,
        },
      } as unknown as Parameters<typeof PortOne.requestPayment>[0]);

      if (!payment) {
        throw new Error("AI 크레딧 결제창을 열지 못했습니다.");
      }

      if (payment.code) {
        throw new Error(payment.message ?? "결제가 취소되었거나 실패했습니다.");
      }

      await completePurchase(payment.paymentId, productKey);
    } catch (error) {
      const message = getPaymentErrorMessage(error);
      setLocalError(message);
      onError(message);
    } finally {
      setPendingProductKey(null);
    }
  }

  const selected = AI_CREDIT_PACKS[selectedProductKey];
  const busy = Boolean(pendingProductKey);

  // 2026-12-04 renewal: pick a pack, tick the required agreement, then one pay button.
  return (
    <AmDialog
      open={open}
      onOpenChange={next => { if (!next) closeModal(); }}
      title="AI 크레딧 충전"
      subtitle="충전한 AI 크레딧은 내 계정의 모든 메뉴판에서 사용할 수 있습니다."
      size="lg"
      busy={busy}
      footer={<>
        <button type="button" className={amButtonClass()} disabled={busy} onClick={closeModal}>취소</button>
        <button type="button" className={amButtonClass({ variant: "primary" })} disabled={busy || !refundPolicyAgreed} onClick={() => startPurchase(selectedProductKey)}>
          {busy ? "결제 진행 중" : `${selected.amount.toLocaleString("ko-KR")}원 결제하기`}
        </button>
      </>}
    >
      <div className="am-options" role="group" aria-label="충전할 크레딧">
        {packs.map(product => (
          <AmOption
            key={product.productKey}
            selected={selectedProductKey === product.productKey}
            disabled={busy}
            onSelect={() => setSelectedProductKey(product.productKey)}
            title={product.name}
            price={`${product.amount.toLocaleString("ko-KR")}원`}
            description={`1개당 ${Math.round(product.amount / product.credits).toLocaleString("ko-KR")}원`}
          />
        ))}
      </div>
      <AmNotice tone="warning">
        AI 크레딧은 결제 완료 즉시 계정에 지급되는 디지털 소모성 상품입니다. 크레딧 지급 후에는 단순 변심에 따른 취소/환불이 불가합니다. 중복 결제 또는 크레딧 미지급이 발생한 경우 고객지원으로 문의해주세요.
      </AmNotice>
      <label className="am-agree">
        <input type="checkbox" checked={refundPolicyAgreed} disabled={busy} onChange={event => setRefundPolicyAgreed(event.target.checked)} />
        <span>[필수] AI 크레딧 충전 후 취소/환불 제한 정책에 동의합니다.</span>
      </label>
      {localError ? <AmNotice tone="error" role="alert">{localError}</AmNotice> : null}
      <p className="am-fine">AI 설명 작성 1크레딧 · 부분 자동 번역 1크레딧 · AI 메뉴 정리 3크레딧 · 전체 자동 번역 3크레딧</p>
    </AmDialog>
  );
}
