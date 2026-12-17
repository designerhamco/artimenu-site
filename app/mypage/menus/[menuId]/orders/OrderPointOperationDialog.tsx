"use client";

import { useActionState, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { AmButton, AmField, AmInput, AmNotice, AmTextarea } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { formatAmount } from "@/components/mypage/OrderReceipt";
import { useNativeCardTerminal } from "@/components/mypage/useNativeCardTerminal";
import { cancelWithNativeCardTerminal, payWithNativeCardTerminal, rememberCardApproval, rememberedCardApproval, type NativeCardApproval } from "@/lib/native-app";
import { canCancelTableOrder, canRecordTableOrderPayment, canRefundPaidOrder } from "@/lib/order-management";
import type { OrderDashboardOrder, OrderDashboardPageData } from "@/lib/server/order-management-service";
import { initialOrderManagementActionState, type OrderManagementActionState } from "./action-state";
import { loadOrderCardApprovalAction } from "./actions";

type Order = OrderDashboardOrder;
/** `orderIds` (payment only): several orders of the table paid at once (2026-12-13). */
export type PointOrderOperation = { kind: "payment" | "cancel" | "refund"; orderId: string; orderIds?: string[] };
export type PointOrderMutation = (previous: OrderManagementActionState, form: FormData) => Promise<OrderManagementActionState>;

export function isPointOrderOperationAllowed(order: Order | undefined, permissions: OrderDashboardPageData["permissions"], kind: PointOrderOperation["kind"]) {
  if (!order) return false;
  if (kind === "cancel") return order.canCancelUnpaid && permissions.canCancelUnpaid && canCancelTableOrder(order.status, order.paymentStatus);
  // 환불 후 취소 needs both halves of 결제·주문 취소.
  if (kind === "refund") return permissions.canCancelUnpaid && permissions.canMarkManualPayment && canRefundPaidOrder(order.status, order.paymentStatus);
  return order.canMarkManualPayment && permissions.canMarkManualPayment && canRecordTableOrderPayment(order.status, order.paymentStatus);
}

/** 청구서 is printable once the order is taken (2026-12-13: 조리 전 included — with 자동 접수 every order starts there and
 *  bills could not be printed at all). Only an order still waiting at the counter (접수 전) is not. */
export function canPrintPointOrder(order: Pick<Order, "status"> & { acceptStage?: Order["acceptStage"] }) {
  if (order.status === "received" && order.acceptStage === "waiting") return false;
  return ["received", "accepted", "cooking", "ready", "served"].includes(order.status);
}

export default function OrderPointOperationDialog({ operation, order, orders, pointLabel, menuSiteId, permissions, mutateAction, close, onSuccess, onCloseAutoFocus }: {
  operation: PointOrderOperation;
  order: Order | undefined;
  /** Every order of a several-order payment, in the table detail's order. */
  orders?: Order[];
  pointLabel: string;
  menuSiteId: string;
  permissions: OrderDashboardPageData["permissions"];
  mutateAction: PointOrderMutation;
  close: () => void;
  onSuccess?: (result: OrderManagementActionState) => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const [feedback, submit, pending] = useActionState(async (previous: OrderManagementActionState, form: FormData) => {
    try {
      // The payment app's approval goes with the payment record so 환불 후 취소 on any device can cancel it.
      const approval = approvalRef.current;
      if (approval) {
        form.set("cardApprovalNo", approval.approvalNo);
        form.set("cardApprovalDate", approval.approvalDate);
        form.set("cardApprovalAmount", String(approval.amount));
      }
      const result = await mutateAction(previous, form);
      if (result.status === "success") {
        // Keep the approval on this device so 환불 후 취소 can cancel it through the payment app later.
        if (approvalRef.current) rememberCardApproval(form.getAll("orderIds").length ? form.getAll("orderIds").map(String) : [operation.orderId], approvalRef.current);
        onSuccess?.(result);
        close();
      }
      return result;
    } catch {
      return { status: "error" as const, orderId: operation.orderId, message: "주문 처리를 저장하지 못했어요. 연결을 확인하고 다시 시도해 주세요." };
    }
  }, initialOrderManagementActionState);
  const payment = operation.kind === "payment";
  const refund = operation.kind === "refund";
  const batch = payment && (operation.orderIds?.length ?? 0) > 1;
  const batchOrders = batch ? (orders ?? []) : [];
  const allowed = batch
    ? batchOrders.length === operation.orderIds?.length && batchOrders.every(item => isPointOrderOperationAllowed(item, permissions, "payment"))
    : isPointOrderOperationAllowed(order, permissions, operation.kind);
  const formId = useId();
  // Card payment through the ArtiMenu app's payment app (앱투앱, docs/android-app.md): with 카드 chosen, the button
  // opens the payment app first and records the payment only after it approves. Outside the app nothing changes.
  const { terminal } = useNativeCardTerminal();
  const [method, setMethod] = useState("manual_card");
  const [card, setCard] = useState<{ pending: boolean; approval?: NativeCardApproval; error?: string }>({ pending: false });
  const approvedRef = useRef(false);
  const approvalRef = useRef<NativeCardApproval | null>(null);
  // 환불 후 취소 of a card payment: cancel the approval through the same payment app first (app 0.3.0+), then record
  // the refund. The approval number and day come from this device when it took the payment, else from the slip.
  const cardRefund = refund && order?.paymentStatus === "manual_paid" && order.paymentMethod === "manual_card" && terminal?.canCancel === true;
  const [remembered] = useState(() => (refund && order ? rememberedCardApproval(order.id) : null));
  const [cancelByCard, setCancelByCard] = useState(true);
  const [approvalNo, setApprovalNo] = useState(remembered?.approvalNo ?? "");
  const [approvalDate, setApprovalDate] = useState(() => dateInputValue(remembered?.approvalDate) ?? (order ? kstDateInputValue(order.paymentCompletedAt ?? order.createdAt) : ""));
  const [cancel, setCancel] = useState<{ pending: boolean; done?: boolean; error?: string }>({ pending: false });
  // The approval saved with the order (server) wins over this device's copy; fields the person already typed stay.
  const [saved, setSaved] = useState<{ amount: number | null } | null>(null);
  const typedRef = useRef(false);
  const approvedAmount = saved?.amount ?? remembered?.amount ?? null;
  const orderId = order?.id;
  useEffect(() => {
    if (!cardRefund || !orderId) return;
    let live = true;
    loadOrderCardApprovalAction(menuSiteId, orderId).then(approval => {
      if (!live || !approval) return;
      setSaved({ amount: approval.amount });
      if (typedRef.current) return;
      setApprovalNo(approval.approvalNo);
      const day = dateInputValue(approval.approvalDate ?? undefined);
      if (day) setApprovalDate(day);
    }, () => undefined);
    return () => { live = false; };
  }, [cardRefund, menuSiteId, orderId]);
  const cancelledRef = useRef(false);
  // Kept in state so a failed save (the form resets after its action) does not empty the reason before a retry.
  const [reason, setReason] = useState("");
  const amount = batch ? batchOrders.reduce((sum, item) => sum + item.totalAmount, 0) : order?.totalAmount ?? 0;
  const viaTerminal = payment && terminal !== null && method === "manual_card" && !card.approval;
  const cancelViaTerminal = cardRefund && cancelByCard && !cancel.done;
  const busy = card.pending || cancel.pending;
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (cancelViaTerminal && !cancelledRef.current && order) {
      event.preventDefault();
      const form = event.currentTarget;
      const submitter = (event.nativeEvent as SubmitEvent).submitter;
      if (!form.reportValidity()) return;
      setCancel({ pending: true });
      cancelWithNativeCardTerminal({ amount: order.totalAmount, approvalNo, approvalDate }).then(() => {
        cancelledRef.current = true;
        setCancel({ pending: false, done: true });
        form.requestSubmit(submitter instanceof HTMLElement ? submitter : undefined);
      }, (error: unknown) => {
        setCancel({ pending: false, error: error instanceof Error ? error.message : "카드 취소를 하지 못했어요." });
      });
      return;
    }
    if (!viaTerminal || approvedRef.current) return;
    event.preventDefault();
    const form = event.currentTarget;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    setCard({ pending: true });
    payWithNativeCardTerminal(amount).then(approval => {
      approvedRef.current = true;
      approvalRef.current = approval;
      setCard({ pending: false, approval });
      form.requestSubmit(submitter instanceof HTMLElement ? submitter : undefined);
    }, (error: unknown) => {
      setCard({ pending: false, error: error instanceof Error ? error.message : "카드 결제를 하지 못했어요." });
    });
  };
  // Store-operations C dialog (2026-12-13): the ops AmDialog with renewal fields; same form names, intents and checks.
  return (
    <AmDialog open onOpenChange={open => { if (!open) close(); }} busy={pending || busy} size="sm" surface="ops" onCloseAutoFocus={onCloseAutoFocus}
      title={payment ? `${pointLabel} 결제` : refund ? "환불 후 주문취소" : "주문취소"}
      subtitle={payment ? `미결제 ${batch ? batchOrders.length : 1}건을 결제했다고 기록해요` : <>{pointLabel}{order && ` · 주문 #${order.orderNumber}`}</>}
      footer={<>
        <AmButton disabled={pending || busy} onClick={close}>{payment ? "취소" : "닫기"}</AmButton>
        <AmButton type="submit" form={formId} name="intent" value={batch ? "manual-payment-batch" : payment ? "manual-payment" : refund ? "refund" : "cancel"}
          disabled={pending || busy || !allowed} variant={payment ? "primary" : "danger-fill"} data-ops-key={payment || undefined}>
          {payment ? (card.pending ? "결제 앱에서 결제 중…" : viaTerminal ? "카드 단말기로 결제" : "결제했어요")
            : refund ? (cancel.pending ? "결제 앱에서 취소 중…" : cancelViaTerminal ? "카드 취소하고 환불" : "환불하고 취소") : "주문취소"}
        </AmButton>
      </>}>
      <form id={formId} action={submit} onSubmit={onSubmit} className="am-ops-dlg">
        <input type="hidden" name="source" value="table-detail" />
        <input type="hidden" name="menuSiteId" value={menuSiteId} />
        <input type="hidden" name="orderId" value={operation.orderId} />
        {batch && batchOrders.map(item => <input key={item.id} type="hidden" name="orderIds" value={item.id} />)}
        {batch ? (
          <>
            <dl className="am-kv">
              {batchOrders.map(item => <div key={item.id}><dt>주문 #{item.orderNumber}</dt><dd>{formatAmount(item.totalAmount)}</dd></div>)}
              <div className="am-kv-total"><dt>결제할 금액</dt><dd>{formatAmount(batchOrders.reduce((sum, item) => sum + item.totalAmount, 0))}</dd></div>
            </dl>
            <PaymentMethodChoice onMethodChange={setMethod} locked={Boolean(card.approval) || card.pending} />
          </>
        ) : order && (payment ? (
          <>
            <dl className="am-kv">
              <div><dt>주문 #{order.orderNumber}</dt><dd>{formatAmount(order.totalAmount)}</dd></div>
              <div className="am-kv-total"><dt>결제할 금액</dt><dd>{formatAmount(order.totalAmount)}</dd></div>
            </dl>
            <PaymentMethodChoice onMethodChange={setMethod} locked={Boolean(card.approval) || card.pending} />
          </>
        ) : (
          <>
            {refund && <>
              <dl className="am-kv"><div className="am-kv-total"><dt>환불할 금액</dt><dd>{formatAmount(order.totalAmount)}</dd></div></dl>
              {order.paymentStatus === "paid"
                ? <AmNotice tone="warning">손님이 휴대폰으로 결제한 주문이에요. 취소하면 토스로 전액 환불돼요(카드사에 따라 3~5일).</AmNotice>
                : cardRefund ? <>
                  <label className="am-ops-cardcancel-check">
                    <input type="checkbox" checked={cancelByCard} disabled={busy || cancel.done} onChange={event => setCancelByCard(event.target.checked)} />
                    <span>{terminal?.name}으로 카드 승인도 취소해요{terminal?.testMode ? " (시험 서버)" : ""}</span>
                  </label>
                  {cancelByCard ? <>
                    <div className="am-ops-cardcancel">
                      <AmField htmlFor={`${formId}-auth`} label="승인번호">
                        <AmInput id={`${formId}-auth`} value={approvalNo} onChange={event => { typedRef.current = true; setApprovalNo(event.target.value); }} inputMode="numeric" autoComplete="off"
                          required pattern="[0-9A-Za-z]{1,20}" maxLength={20} disabled={busy || cancel.done} />
                      </AmField>
                      <AmField htmlFor={`${formId}-authday`} label="승인일">
                        <AmInput id={`${formId}-authday`} type="date" value={approvalDate} onChange={event => { typedRef.current = true; setApprovalDate(event.target.value); }} required disabled={busy || cancel.done} />
                      </AmField>
                    </div>
                    {!remembered && !saved && <AmNotice tone="info">카드 영수증의 승인번호와 승인일을 넣어 주세요. 아티메뉴 앱으로 결제했다면 자동으로 채워져요.</AmNotice>}
                    {approvedAmount !== null && approvedAmount !== order.totalAmount && <AmNotice tone="warning">여러 주문을 한 번에 결제한 카드예요({formatAmount(approvedAmount)}). 이 주문 금액만 부분 취소해요. 결제 앱이 부분 취소를 받지 않으면 결제 앱에서 직접 취소해 주세요.</AmNotice>}
                  </> : <AmNotice tone="warning">앱에서는 환불로 기록만 해요. 카드 취소는 결제 앱이나 단말기에서 직접 해 주세요.</AmNotice>}
                </>
                : <AmNotice tone="warning">앱에서는 환불로 기록만 해요. 결제한 돈은 매장에서 직접 돌려주세요.</AmNotice>}
            </>}
            <AmField htmlFor={`${formId}-reason`} label={refund ? "환불 사유" : "취소 사유"}>
              <AmTextarea id={`${formId}-reason`} name="reason" value={reason} onChange={event => setReason(event.target.value)} minLength={1} maxLength={500} required rows={2} />
            </AmField>
          </>
        ))}
        {payment && terminal && method === "manual_card" && !card.approval && !card.error && <AmNotice tone="info">카드는 {terminal.name}으로 결제해요{terminal.testMode ? " (시험 서버)" : ""}. 승인되면 결제 완료로 기록해요.</AmNotice>}
        {card.error && <AmNotice tone="error" role="alert">{card.error}</AmNotice>}
        {cancel.error && <AmNotice tone="error" role="alert">카드 취소가 되지 않아 환불은 기록하지 않았어요 · {cancel.error}</AmNotice>}
        {cancel.done && <AmNotice tone={feedback.status === "error" ? "warning" : "success"} role="status">
          카드 승인을 취소했어요{feedback.status === "error" && ". 환불 기록만 남지 않았어요. ‘환불하고 취소’를 다시 눌러 기록해 주세요."}
        </AmNotice>}
        {card.approval && <AmNotice tone={feedback.status === "error" ? "warning" : "success"} role="status">
          카드 승인 완료 · {card.approval.cardName ? `${card.approval.cardName} · ` : ""}승인번호 {card.approval.approvalNo}
          {feedback.status === "error" && ". 결제 기록만 남지 않았어요. ‘결제했어요’를 다시 눌러 기록해 주세요."}
        </AmNotice>}
        {feedback.status === "error" && <AmNotice tone="error" role="alert">{feedback.message}</AmNotice>}
        {!allowed && <AmNotice tone="warning" role="status">주문 상태가 바뀌었어요. 주문 내역을 확인해 주세요.</AmNotice>}
      </form>
    </AmDialog>
  );
}

/** 결제 수단 (OpsCounterE 04): two joined boxes on real radios, the same `method` values as before (card first).
 *  `locked` (a card terminal approval is pending or done) keeps 카드: the radios are off and a hidden field sends it. */
export function PaymentMethodChoice({ onMethodChange, locked = false }: { onMethodChange?: (method: string) => void; locked?: boolean } = {}) {
  return (<>
    {locked && <input type="hidden" name="method" value="manual_card" />}
    <fieldset className="am-ops-paymethod" disabled={locked}
      onChange={event => { const target = event.target; if (target instanceof HTMLInputElement && target.name === "method") onMethodChange?.(target.value); }}>
      <legend>결제 수단</legend>
      <div>
        <label><input type="radio" name="method" value="manual_card" defaultChecked /><span>카드</span></label>
        <label><input type="radio" name="method" value="manual_cash" /><span>현금</span></label>
      </div>
    </fieldset>
  </>);
}

/** YYYYMMDD or YYMMDD from the payment app → the date field's YYYY-MM-DD. */
function dateInputValue(raw: string | undefined): string | null {
  const digits = raw?.replace(/[^0-9]/g, "") ?? "";
  const full = digits.length === 8 ? digits : digits.length === 6 ? `20${digits}` : "";
  return full ? `${full.slice(0, 4)}-${full.slice(4, 6)}-${full.slice(6, 8)}` : null;
}

/** The KST day of [iso] as YYYY-MM-DD (the usual approval day: the day it was paid). */
function kstDateInputValue(iso: string): string {
  const time = new Date(iso).getTime();
  return Number.isFinite(time) ? new Date(time + 9 * 3_600_000).toISOString().slice(0, 10) : "";
}
