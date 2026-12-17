"use client";

import { useEffect, useRef, useState } from "react";
import { AmField, AmInput, AmNotice } from "@/components/renewal";
import { formatAmount } from "@/components/mypage/OrderReceipt";
import { useNativeCardTerminal } from "@/components/mypage/useNativeCardTerminal";
import { loadOrderCardApprovalAction } from "@/app/mypage/menus/[menuId]/orders/actions";
import { cancelWithNativeCardTerminal, rememberedCardApproval, type NativeCardTerminalInfo } from "@/lib/native-app";

/** What 환불 후 취소 needs to know about the order to cancel its card approval. */
export type CardRefundOrder = {
  id: string;
  totalAmount: number;
  paymentStatus: string;
  paymentMethod?: string | null;
  paymentCompletedAt?: string | null;
  createdAt: string;
};

export type CardRefundCancelState = ReturnType<typeof useCardRefundCancel>;

/**
 * 환불 후 취소 of a card payment inside the ArtiMenu app (0.3.0+, docs/android-app.md): cancel the approval through
 * the connected payment app first, then record the refund. Used by the counter dialog, the kitchen ⋯ cancel and the
 * 주문 이력 detail. The approval number and day come from the order (server, 2026-12-17), else this device's copy,
 * else the card slip. `applies` is false outside the app, for cash, for online (Toss) payments and older apps.
 * `run()` resolves true when the refund may be recorded now (nothing to cancel, or the card cancel just succeeded or
 * already did) and false when the cancel did not happen; it never cancels the same approval twice.
 */
export function useCardRefundCancel(menuSiteId: string, order: CardRefundOrder | undefined) {
  const { terminal } = useNativeCardTerminal();
  const applies = Boolean(order) && order?.paymentStatus === "manual_paid" && order.paymentMethod === "manual_card" && terminal?.canCancel === true;
  const [remembered] = useState(() => (order ? rememberedCardApproval(order.id) : null));
  const [cancelByCard, setCancelByCard] = useState(true);
  const [approvalNo, setApprovalNoState] = useState(remembered?.approvalNo ?? "");
  const [approvalDate, setApprovalDateState] = useState(() => dateInputValue(remembered?.approvalDate) ?? (order ? kstDateInputValue(order.paymentCompletedAt ?? order.createdAt) : ""));
  const [status, setStatus] = useState<{ pending: boolean; done?: boolean; error?: string }>({ pending: false });
  const [saved, setSaved] = useState<{ amount: number | null } | null>(null);
  const typedRef = useRef(false);
  const doneRef = useRef(false);
  const orderId = order?.id;
  // The approval saved with the order wins over this device's copy; fields the person already typed stay.
  useEffect(() => {
    if (!applies || !orderId) return;
    let live = true;
    loadOrderCardApprovalAction(menuSiteId, orderId).then(approval => {
      if (!live || !approval) return;
      setSaved({ amount: approval.amount });
      if (typedRef.current) return;
      setApprovalNoState(approval.approvalNo);
      const day = dateInputValue(approval.approvalDate ?? undefined);
      if (day) setApprovalDateState(day);
    }, () => undefined);
    return () => { live = false; };
  }, [applies, menuSiteId, orderId]);
  const needsCancel = applies && cancelByCard && !status.done;
  const run = async (): Promise<boolean> => {
    if (!needsCancel || doneRef.current || !order) return true;
    if (!/^[0-9A-Za-z]{1,20}$/.test(approvalNo.trim()) || !approvalDate) {
      setStatus({ pending: false, error: "승인번호와 승인일을 확인해 주세요." });
      return false;
    }
    setStatus({ pending: true });
    try {
      await cancelWithNativeCardTerminal({ amount: order.totalAmount, approvalNo: approvalNo.trim(), approvalDate });
      doneRef.current = true;
      setStatus({ pending: false, done: true });
      return true;
    } catch (error) {
      setStatus({ pending: false, error: error instanceof Error ? error.message : "카드 취소를 하지 못했어요." });
      return false;
    }
  };
  return {
    applies,
    needsCancel,
    busy: status.pending,
    done: status.done === true,
    error: status.error,
    terminal: terminal as NativeCardTerminalInfo | null,
    cancelByCard,
    setCancelByCard,
    approvalNo,
    setApprovalNo: (value: string) => { typedRef.current = true; setApprovalNoState(value); },
    approvalDate,
    setApprovalDate: (value: string) => { typedRef.current = true; setApprovalDateState(value); },
    known: Boolean(remembered || saved),
    approvedAmount: saved?.amount ?? remembered?.amount ?? null,
    orderAmount: order?.totalAmount ?? 0,
    run,
    /** True right after a successful cancel, before the next render (a form resubmitted in the same tick). */
    isDone: () => doneRef.current,
  };
}

/** The button words while a card approval will be cancelled first. */
export function cardRefundButtonLabel(card: CardRefundCancelState, fallback: string) {
  if (card.busy) return "결제 앱에서 취소 중…";
  return card.needsCancel ? "카드 취소하고 환불" : fallback;
}

/** 승인도 취소해요 check, 승인번호 · 승인일 and their notes; nothing when the card cannot be cancelled here. */
export function CardRefundCancelFields({ card, idPrefix, disabled = false }: { card: CardRefundCancelState; idPrefix: string; disabled?: boolean }) {
  if (!card.applies) return null;
  const off = disabled || card.busy || card.done;
  return <>
    <label className="am-ops-cardcancel-check">
      <input type="checkbox" checked={card.cancelByCard} disabled={off} onChange={event => card.setCancelByCard(event.target.checked)} />
      <span>{card.terminal?.name}으로 카드 승인도 취소해요{card.terminal?.testMode ? " (시험 서버)" : ""}</span>
    </label>
    {card.cancelByCard ? <>
      <div className="am-ops-cardcancel">
        <AmField htmlFor={`${idPrefix}-auth`} label="승인번호">
          <AmInput id={`${idPrefix}-auth`} value={card.approvalNo} onChange={event => card.setApprovalNo(event.target.value)} inputMode="numeric" autoComplete="off"
            required pattern="[0-9A-Za-z]{1,20}" maxLength={20} disabled={off} />
        </AmField>
        <AmField htmlFor={`${idPrefix}-authday`} label="승인일">
          <AmInput id={`${idPrefix}-authday`} type="date" value={card.approvalDate} onChange={event => card.setApprovalDate(event.target.value)} required disabled={off} />
        </AmField>
      </div>
      {!card.known && !card.done && <AmNotice tone="info">카드 영수증의 승인번호와 승인일을 넣어 주세요. 아티메뉴 앱으로 결제했다면 자동으로 채워져요.</AmNotice>}
      {card.approvedAmount !== null && card.approvedAmount !== card.orderAmount && <AmNotice tone="warning">여러 주문을 한 번에 결제한 카드예요({formatAmount(card.approvedAmount)}). 이 주문 금액만 부분 취소해요. 결제 앱이 부분 취소를 받지 않으면 결제 앱에서 직접 취소해 주세요.</AmNotice>}
    </> : <AmNotice tone="warning">앱에서는 환불로 기록만 해요. 카드 취소는 결제 앱이나 단말기에서 직접 해 주세요.</AmNotice>}
  </>;
}

/** The result lines: a refused cancel, or a done cancel whose refund record failed (`recordFailed`). */
export function CardRefundCancelNotices({ card, recordFailed, retryLabel }: { card: CardRefundCancelState; recordFailed: boolean; retryLabel: string }) {
  return <>
    {card.error && <AmNotice tone="error" role="alert">카드 취소가 되지 않아 환불은 기록하지 않았어요 · {card.error}</AmNotice>}
    {card.done && <AmNotice tone={recordFailed ? "warning" : "success"} role="status">
      카드 승인을 취소했어요{recordFailed && `. 환불 기록만 남지 않았어요. ‘${retryLabel}’를 다시 눌러 기록해 주세요.`}
    </AmNotice>}
  </>;
}

/** YYYYMMDD or YYMMDD from the payment app → the date field's YYYY-MM-DD. */
export function dateInputValue(raw: string | undefined): string | null {
  const digits = raw?.replace(/[^0-9]/g, "") ?? "";
  const full = digits.length === 8 ? digits : digits.length === 6 ? `20${digits}` : "";
  return full ? `${full.slice(0, 4)}-${full.slice(4, 6)}-${full.slice(6, 8)}` : null;
}

/** The KST day of [iso] as YYYY-MM-DD (the usual approval day: the day it was paid). */
function kstDateInputValue(iso: string): string {
  const time = new Date(iso).getTime();
  return Number.isFinite(time) ? new Date(time + 9 * 3_600_000).toISOString().slice(0, 10) : "";
}
