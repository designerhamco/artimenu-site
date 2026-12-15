"use client";

import { useActionState, useId } from "react";
import { AmButton, AmField, AmNotice, AmTextarea } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { formatAmount } from "@/components/mypage/OrderReceipt";
import { canCancelTableOrder, canRecordTableOrderPayment, canRefundPaidOrder } from "@/lib/order-management";
import type { OrderDashboardOrder, OrderDashboardPageData } from "@/lib/server/order-management-service";
import { initialOrderManagementActionState, type OrderManagementActionState } from "./action-state";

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
      const result = await mutateAction(previous, form);
      if (result.status === "success") {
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
  // Store-operations C dialog (2026-12-13): the ops AmDialog with renewal fields; same form names, intents and checks.
  return (
    <AmDialog open onOpenChange={open => { if (!open) close(); }} busy={pending} size="sm" surface="ops" onCloseAutoFocus={onCloseAutoFocus}
      title={payment ? `${pointLabel} 결제` : refund ? "환불 후 주문취소" : "주문취소"}
      subtitle={payment ? `미결제 ${batch ? batchOrders.length : 1}건을 결제했다고 기록해요` : <>{pointLabel}{order && ` · 주문 #${order.orderNumber}`}</>}
      footer={<>
        <AmButton disabled={pending} onClick={close}>{payment ? "취소" : "닫기"}</AmButton>
        <AmButton type="submit" form={formId} name="intent" value={batch ? "manual-payment-batch" : payment ? "manual-payment" : refund ? "refund" : "cancel"}
          disabled={pending || !allowed} variant={payment ? "primary" : "danger-fill"} data-ops-key={payment || undefined}>
          {payment ? "결제했어요" : refund ? "환불하고 취소" : "주문취소"}
        </AmButton>
      </>}>
      <form id={formId} action={submit} className="am-ops-dlg">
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
            <PaymentMethodChoice />
          </>
        ) : order && (payment ? (
          <>
            <dl className="am-kv">
              <div><dt>주문 #{order.orderNumber}</dt><dd>{formatAmount(order.totalAmount)}</dd></div>
              <div className="am-kv-total"><dt>결제할 금액</dt><dd>{formatAmount(order.totalAmount)}</dd></div>
            </dl>
            <PaymentMethodChoice />
          </>
        ) : (
          <>
            {refund && <>
              <dl className="am-kv"><div className="am-kv-total"><dt>환불할 금액</dt><dd>{formatAmount(order.totalAmount)}</dd></div></dl>
              {order.paymentStatus === "paid"
                ? <AmNotice tone="warning">손님이 휴대폰으로 결제한 주문이에요. 취소하면 토스로 전액 환불돼요(카드사에 따라 3~5일).</AmNotice>
                : <AmNotice tone="warning">앱에서는 환불로 기록만 해요. 결제한 돈은 매장에서 직접 돌려주세요.</AmNotice>}
            </>}
            <AmField htmlFor={`${formId}-reason`} label={refund ? "환불 사유" : "취소 사유"}>
              <AmTextarea id={`${formId}-reason`} name="reason" minLength={1} maxLength={500} required rows={2} />
            </AmField>
          </>
        ))}
        {feedback.status === "error" && <AmNotice tone="error" role="alert">{feedback.message}</AmNotice>}
        {!allowed && <AmNotice tone="warning" role="status">주문 상태가 바뀌었어요. 주문 내역을 확인해 주세요.</AmNotice>}
      </form>
    </AmDialog>
  );
}

/** 결제 수단 (OpsCounterE 04): two joined boxes on real radios, the same `method` values as before (card first). */
export function PaymentMethodChoice() {
  return (
    <fieldset className="am-ops-paymethod">
      <legend>결제 수단</legend>
      <div>
        <label><input type="radio" name="method" value="manual_card" defaultChecked /><span>카드</span></label>
        <label><input type="radio" name="method" value="manual_cash" /><span>현금</span></label>
      </div>
    </fieldset>
  );
}
