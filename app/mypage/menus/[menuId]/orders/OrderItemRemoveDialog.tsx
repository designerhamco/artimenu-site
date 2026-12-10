"use client";

import { useActionState } from "react";
import { Button } from "@/app/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/app/components/ui/dialog";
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
  return (
    <Dialog open onOpenChange={open => { if (!open && !pending) close(); }}>
      <DialogContent scrollable className="print:hidden" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader reserveCloseButton>
          <DialogTitle>메뉴 빼기</DialogTitle>
          <DialogDescription>{pointLabel}{order && ` · 주문 #${order.orderNumber}`}</DialogDescription>
        </DialogHeader>
        <form action={submit} className="site-stack-block">
          <input type="hidden" name="menuSiteId" value={menuSiteId} />
          <input type="hidden" name="orderId" value={removal.orderId} />
          <input type="hidden" name="itemId" value={removal.itemId} />
          {item && nextTotal !== undefined ? (
            <>
              <div className="site-action-row type-label" data-distribution="between">
                <span>{item.name} × {item.quantity}</span><strong>−{formatAmount(item.lineTotal)}</strong>
              </div>
              <div className="site-action-row type-label" data-distribution="between">
                <span>뺀 뒤 합계</span><strong>{formatAmount(nextTotal)}</strong>
              </div>
            </>
          ) : <p role="status" className="type-body-sm">주문이 바뀌었어요. 주문 내역을 확인해 주세요.</p>}
          {feedback.status === "error" && <p role="alert" className="type-body-sm">{feedback.message}</p>}
          <div className="site-action-row" data-distribution="end">
            <Button type="button" variant="outline" disabled={pending} onClick={close}>닫기</Button>
            <Button type="submit" name="intent" value="remove-item" variant="destructive" disabled={pending || !item}>빼기</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
