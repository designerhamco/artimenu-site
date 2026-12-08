"use client";

import { useId, useState } from "react";
import { amButtonClass, AmNotice } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import type { KitchenOrder } from "@/lib/kitchen-order";

/** Quick reasons a kitchen gives most; 기타 asks for the words. Saved as the order's 취소 사유 like the order screen. */
export const KITCHEN_CANCEL_REASONS = ["재료가 떨어졌어요", "손님이 취소를 요청했어요", "잘못 들어온 주문이에요"] as const;

export default function KitchenCancelDialog({ order, busy, error, onClose, onConfirm }: {
  order: KitchenOrder | undefined;
  busy: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const prefix = useId();
  const [choice, setChoice] = useState<string>(KITCHEN_CANCEL_REASONS[0]);
  const [other, setOther] = useState("");
  const reason = choice === "other" ? other.trim() : choice;
  return <AmDialog open={Boolean(order)} onOpenChange={open => { if (!open) onClose(); }} busy={busy} size="sm" surface="ops"
    title="주문을 취소할까요?" subtitle={order ? `주문 #${order.orderNumber} · ${order.tableLabel}` : undefined}
    footer={<>
      <button type="button" className={amButtonClass()} disabled={busy} onClick={onClose}>닫기</button>
      <button type="button" className={amButtonClass({ variant: "danger-fill" })} disabled={busy || !reason} aria-busy={busy}
        onClick={() => onConfirm(reason)}>{busy ? "취소하는 중" : "주문 취소"}</button>
    </>}>
    <fieldset className="am-ops-kcancel">
      <legend className="am-label">취소 사유</legend>
      {[...KITCHEN_CANCEL_REASONS, "other" as const].map(value => <label key={value} className="am-ops-kcancel-row">
        <input type="radio" name={`${prefix}-reason`} value={value} checked={choice === value} disabled={busy} onChange={() => setChoice(value)} />
        <span>{value === "other" ? "기타" : value}</span>
      </label>)}
      {choice === "other" ? <input className="am-input" aria-label="기타 취소 사유" value={other} maxLength={500} autoFocus disabled={busy}
        placeholder="취소 사유를 적어 주세요" onChange={event => setOther(event.target.value)} /> : null}
    </fieldset>
    <p className="am-ops-muted">아직 결제하지 않은 주문만 취소할 수 있어요. 취소하면 주문 화면과 대기번호에서도 빠져요.</p>
    {error ? <AmNotice tone="error" role="alert">{error}</AmNotice> : null}
  </AmDialog>;
}
