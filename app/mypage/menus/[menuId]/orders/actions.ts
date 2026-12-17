"use server";

import { revalidatePath } from "next/cache";

import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import {
  cancelUnpaidOrder,
  markOrderManualPayment,
  markOrdersManualPayment,
  manageOrderSettlement,
  moveTableOrders,
  OrderManagementError,
  refundPaidOrder,
  readOrderCardApproval,
  removeOrderItem,
  transitionOrderStatus,
  acceptWaitingOrders,
} from "@/lib/server/order-management-service";
import { parseOrderCardApproval, type OrderCardApproval } from "@/lib/order-card-approval";
import type { OrderManagementActionState } from "./action-state";

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/** The payment app's approval a card payment form carries (아티메뉴 앱 only); null when absent or malformed. */
function formCardApproval(formData: FormData) {
  return parseOrderCardApproval({
    approvalNo: formData.get("cardApprovalNo"),
    approvalDate: formData.get("cardApprovalDate"),
    amount: formData.get("cardApprovalAmount"),
  });
}

/** 환불 후 취소: the card approval saved with an order, so any device can cancel it through the payment app. */
export async function loadOrderCardApprovalAction(menuSiteId: string, orderId: string): Promise<OrderCardApproval | null> {
  try {
    return await readOrderCardApproval({ menuSiteId, orderId });
  } catch {
    return null;
  }
}

function actionError(error: unknown, orderId: string): OrderManagementActionState {
  if (error instanceof OrderManagementError || error instanceof MenuSiteAccessError) {
    return { status: "error", message: error.message, orderId };
  }
  return {
    status: "error",
    message: "주문 작업을 완료하지 못했어요. 새로고침 후 다시 시도해 주세요.",
    orderId,
  };
}

export async function mutateOrderAction(
  _previousState: OrderManagementActionState,
  formData: FormData,
): Promise<OrderManagementActionState> {
  const menuSiteId = formString(formData, "menuSiteId");
  let orderId = formString(formData, "orderId");
  const intent = formString(formData, "intent");
  const fromTableDetail = formString(formData, "source") === "table-detail";

  try {
    let groupMessage: string | undefined;
    let movedCount: number | undefined;
    if (intent === "move-table") {
      movedCount = await moveTableOrders({
        menuSiteId,
        sourceTableId: formString(formData, "sourceTableId"),
        destinationTableId: formString(formData, "destinationTableId"),
        orderIds: formData.getAll("orderIds"),
        requestId: formString(formData, "requestId"),
      });
    } else if (intent === "combine" || intent === "release" || intent === "pay") {
      const result = await manageOrderSettlement({
        menuSiteId, action: intent, requestId: formString(formData, "requestId"), groupId: formString(formData, "groupId"),
        tableIds: formData.getAll("tableIds"), orderIds: formData.getAll("orderIds"),
        expectedTotal: formString(formData, "expectedTotal"), method: formString(formData, "method"),
        cardApproval: intent === "pay" ? formCardApproval(formData) : null,
      });
      orderId = result.groupId;
      groupMessage = intent === "combine" ? `주문 ${result.count}건을 결합했어요.`
        : intent === "release" ? "주문 결합을 해제했어요."
          : `결합 주문 ${result.count}건의 결제를 기록했어요.`;
    } else if (intent === "accept-batch") {
      const result = await acceptWaitingOrders({ menuSiteId, orderIds: formData.getAll("orderIds") });
      groupMessage = `주문 ${result.accepted}건을 접수했어요. 주방 ‘조리 전’에 들어갔어요.`
        + (result.skipped ? ` 이미 처리된 ${result.skipped}건은 건너뛰었어요.` : "");
    } else if (intent === "transition") {
      await transitionOrderStatus({
        menuSiteId,
        orderId,
        nextStatus: formString(formData, "nextStatus"),
      });
    } else if (intent === "cancel") {
      await cancelUnpaidOrder({
        menuSiteId,
        orderId,
        reason: formString(formData, "reason"),
        fromTableDetail,
      });
    } else if (intent === "remove-item") {
      await removeOrderItem({
        menuSiteId,
        orderId,
        itemId: formString(formData, "itemId"),
      });
    } else if (intent === "refund") {
      const refunded = await refundPaidOrder({
        menuSiteId,
        orderId,
        reason: formString(formData, "reason"),
      });
      if ("onlineRefund" in refunded && typeof refunded.onlineRefund === "number") {
        groupMessage = `주문을 취소하고 온라인 결제 ${refunded.onlineRefund.toLocaleString("ko-KR")}원을 손님 카드로 환불했어요.`;
      }
    } else if (intent === "manual-payment-batch") {
      const result = await markOrdersManualPayment({ menuSiteId, orderIds: formData.getAll("orderIds"), method: formString(formData, "method"), cardApproval: formCardApproval(formData) });
      groupMessage = `주문 ${result.paid}건의 결제를 기록했어요.`
        + (result.skipped ? ` 상태가 바뀐 ${result.skipped}건은 건너뛰었어요.` : "");
    } else if (intent === "manual-payment") {
      await markOrderManualPayment({
        menuSiteId,
        orderId,
        method: formString(formData, "method"),
        fromTableDetail,
        cardApproval: formCardApproval(formData),
      });
    } else {
      return { status: "error", message: "올바른 주문 작업을 선택해 주세요.", orderId };
    }

    revalidatePath(`/mypage/menus/${menuSiteId}/orders`);
    revalidatePath(`/mypage/menus/${menuSiteId}/kitchen`);
    revalidatePath("/mypage/operations");
    revalidatePath("/mypage/operations/orders");
    return {
      status: "success",
      message: groupMessage ?? (movedCount ? `주문 ${movedCount}건을 이동했어요.` : intent === "manual-payment"
        ? "결제를 기록했어요."
        : intent === "cancel"
          ? "미결제 주문을 취소했어요."
          : intent === "remove-item"
            ? "부분 취소하고 합계를 다시 계산했어요."
          : intent === "refund"
            ? "환불로 기록하고 주문을 취소했어요. 결제한 돈은 매장에서 직접 돌려주세요."
          : formString(formData, "nextStatus") === "served"
            ? "픽업·서빙 완료로 표시했어요."
            : formString(formData, "nextStatus") === "accepted"
              ? "주문을 접수했어요. 주방 ‘조리 전’에 들어갔어요."
            : "주문 상태를 다음 단계로 변경했어요."),
      orderId,
    };
  } catch (error) {
    return actionError(error, orderId);
  }
}
