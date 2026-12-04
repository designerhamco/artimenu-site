"use client";

import { useState } from "react";

import { ArrowUpRight } from "@/app/components/ui/site-arrow";
import { AmNotice, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { AmKv, AmPill, AmSummary } from "@/components/renewal/account";

export type PaymentDetailModalProps = {
  productName: string;
  statusLabel: string;
  statusTone?: "success" | "warning" | "danger" | "neutral";
  paidAtLabel: string;
  amountLabel: string;
  pgLabel: string;
  paymentIdLabel: string;
  receiptUrl?: string | null;
  menuName?: string | null;
  isAiCreditPurchase?: boolean;
  /** Extra "name — value" rows shown after the payment rows (billing method, renewal date, refund…). */
  details?: ReadonlyArray<{ label: string; value: string }>;
};

const AI_CREDIT_REFUND_NOTICE =
  "이 결제는 AI 크레딧 충전 상품입니다. 충전된 크레딧은 계정의 모든 메뉴판에서 사용할 수 있으며, 지급 후 단순 변심에 따른 취소/환불이 불가합니다. 중복 결제 또는 크레딧 미지급이 발생한 경우 고객지원으로 문의해주세요.";

/** 결제 상세 (2026-12-04 renewal): summary box, then one "name — value" row per fact. */
export default function PaymentDetailModal({
  productName,
  statusLabel,
  statusTone = "neutral",
  paidAtLabel,
  amountLabel,
  pgLabel,
  paymentIdLabel,
  receiptUrl,
  menuName,
  isAiCreditPurchase = false,
  details = [],
}: PaymentDetailModalProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)} className={amButtonClass({ size: "sm" })} aria-label="결제 상세" aria-haspopup="dialog">
        상세
      </button>

      <AmDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        title="결제 상세"
        size="sm"
        footer={receiptUrl ? (
          <a href={receiptUrl} target="_blank" rel="noopener noreferrer" className={amButtonClass()}>
            영수증 보기<ArrowUpRight aria-hidden="true" /><span className="sr-only"> (새 창)</span>
          </a>
        ) : <span className="am-fine">영수증 준비 중</span>}
      >
        <AmSummary title={productName} chip={<AmPill tone={statusTone}>{statusLabel}</AmPill>} amount={amountLabel || "-"} />
        <AmKv rows={[
          { label: "결제일", value: paidAtLabel || "-" },
          { label: "결제수단 / PG", value: pgLabel || "-" },
          { label: "고객사 거래번호", value: paymentIdLabel || "-" },
          ...(menuName ? [{ label: "연결 메뉴판", value: menuName }] : []),
          ...(isAiCreditPurchase ? [{ label: "사용 범위", value: "계정 공용 AI 크레딧" }] : []),
          ...details.map(detail => ({ label: detail.label, value: detail.value || "-" })),
        ]} />
        {isAiCreditPurchase ? <AmNotice tone="info">{AI_CREDIT_REFUND_NOTICE}</AmNotice> : null}
      </AmDialog>
    </>
  );
}
