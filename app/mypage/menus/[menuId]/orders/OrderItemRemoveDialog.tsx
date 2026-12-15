"use client";

import { useActionState, useId } from "react";
import { AmButton, AmNotice } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { formatAmount } from "@/components/mypage/OrderReceipt";
import type { OrderDashboardOrder } from "@/lib/server/order-management-service";
import { initialOrderManagementActionState, type OrderManagementActionState } from "./action-state";
import type { PointOrderMutation } from "./OrderPointOperationDialog";

type Order = OrderDashboardOrder;
export type OrderItemRemoval = { orderId: string; itemId: string };

/** 주문에서 메뉴 하나 빼기: confirm once, then the server removes the line and recomputes the total. */
export default function OrderItemRemoveDialog({ removal, order, pointLabel, menuSiteId, mutateAction, close, onSuccess, onCloseAutoFocus }: {
  removal: OrderItemRemoval;
  order: Order | undefined;
  pointLabel: string;
  menuSiteId: string;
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
      return { status: "error" as const, orderId: removal.orderId, message: "메뉴를 빼지 못했어요. 연결을 확인하고 다시 시도해 주세요." };
    }
  }, initialOrderManagementActionState);
  const item = order?.items.find(entry => entry.id === removal.itemId);
  const nextTotal = order && item ? order.totalAmount - item.lineTotal : undefined;
  const formId = useId();
  return (
    <AmDialog open onOpenChange={open => { if (!open) close(); }} busy={pending} size="sm" surface="ops" onCloseAutoFocus={onCloseAutoFocus}
      title="부분 취소" subtitle={order && item ? `#${order.orderNumber} · ${item.name} ${item.quantity}개를 빼요` : <>{pointLabel}{order && ` · 주문 #${order.orderNumber}`}</>}
      footer={<>
        <AmButton disabled={pending} onClick={close}>돌아가기</AmButton>
        <AmButton type="submit" form={formId} name="intent" value="remove-item" variant="danger-fill" disabled={pending || !item}>부분 취소</AmButton>
      </>}>
      <form id={formId} action={submit} className="am-ops-dlg">
        <input type="hidden" name="menuSiteId" value={menuSiteId} />
        <input type="hidden" name="orderId" value={removal.orderId} />
        <input type="hidden" name="itemId" value={removal.itemId} />
        {order && item && nextTotal !== undefined ? (
          <>
            <dl className="am-kv">
              <div><dt>지금 합계</dt><dd>{formatAmount(order.totalAmount)}</dd></div>
              <div data-minus><dt>취소하는 금액</dt><dd>−{formatAmount(item.lineTotal)}</dd></div>
              <div className="am-kv-total"><dt>취소 후 합계</dt><dd>{formatAmount(nextTotal)}</dd></div>
            </dl>
            <p className="am-ops-dlg-note">조리 시작 전, 결제 전 주문만 부분 취소할 수 있어요.</p>
          </>
        ) : <AmNotice tone="warning" role="status">주문이 바뀌었어요. 주문 내역을 확인해 주세요.</AmNotice>}
        {feedback.status === "error" && <AmNotice tone="error" role="alert">{feedback.message}</AmNotice>}
      </form>
    </AmDialog>
  );
}
