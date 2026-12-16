"use server";

import { revalidatePath } from "next/cache";
import type { KitchenMutation } from "@/lib/kitchen-order";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { cancelUnpaidOrder, OrderManagementError, refundPaidOrder, updateKitchenOrder } from "@/lib/server/order-management-service";

export async function mutateKitchenOrderAction(input: KitchenMutation): Promise<{ error?: string }> {
  try {
    // 조리 완료 before every flag is pressed (2026-12-10): the remaining menus of that one order are marked done first,
    // each through the same checked path, then the order is finished.
    if (input.action === "finish" && input.orderIds.length === 1 && Array.isArray(input.completeItemIds)) {
      for (const itemId of input.completeItemIds.slice(0, 50)) {
        await updateKitchenOrder({ menuSiteId: input.menuSiteId, orderIds: input.orderIds, action: "check", itemId, checked: true });
      }
    }
    // 한꺼번에 조리 완료 with open flags (2026-12-15): only menus of the picked orders, each through the same checked path.
    if (input.action === "finish" && Array.isArray(input.completeItems)) {
      const picked = new Set(input.orderIds);
      for (const item of input.completeItems.slice(0, 300)) {
        if (!item || typeof item.orderId !== "string" || typeof item.itemId !== "string" || !picked.has(item.orderId)) continue;
        await updateKitchenOrder({ menuSiteId: input.menuSiteId, orderIds: [item.orderId], action: "check", itemId: item.itemId, checked: true });
      }
    }
    await updateKitchenOrder({ menuSiteId: input.menuSiteId, orderIds: input.orderIds, action: input.action,
      ...(input.action === "check" ? { itemId: input.itemId, checked: input.checked } : {}) });
    revalidatePath(`/mypage/menus/${input.menuSiteId}/kitchen`);
    revalidatePath(`/mypage/menus/${input.menuSiteId}/orders`);
    revalidatePath("/mypage/operations/orders");
    return {};
  } catch (error) {
    if (error instanceof OrderManagementError || error instanceof MenuSiteAccessError) {
      return { error: error.message };
    }
    return { error: "조리 상태를 저장하지 못했어요. 다시 시도해 주세요." };
  }
}

/**
 * 주방에서 조리 전 취소 (renewal C): the same unpaid cancellation as the order screen, limited like the table detail to
 * orders still 조리 전 (received/accepted). A cooking or paid order is refused by the server.
 */
export async function cancelKitchenOrderAction(input: { menuSiteId: string; orderId: string; reason: string; refund?: boolean }): Promise<{ error?: string }> {
  try {
    // A 조리 전 order already recorded as paid at the counter: the order screen's 환불 후 취소 (refund record, no money moves here).
    if (input?.refund === true) await refundPaidOrder({ menuSiteId: input?.menuSiteId, orderId: input?.orderId, reason: input?.reason, beforeCookingOnly: true });
    else await cancelUnpaidOrder({ menuSiteId: input?.menuSiteId, orderId: input?.orderId, reason: input?.reason, fromTableDetail: true });
    revalidatePath(`/mypage/menus/${input.menuSiteId}/kitchen`);
    revalidatePath(`/mypage/menus/${input.menuSiteId}/orders`);
    revalidatePath("/mypage/operations");
    revalidatePath("/mypage/operations/orders");
    return {};
  } catch (error) {
    if (error instanceof OrderManagementError || error instanceof MenuSiteAccessError) {
      return { error: error.message };
    }
    return { error: "주문을 취소하지 못했어요. 다시 시도해 주세요." };
  }
}

/* 조리 담당 배정 (2026-12-16): change who makes a line, split a line into parts, flag a part, fix the rules. */
async function kitchenAssigneeStep(menuSiteId: string, step: () => Promise<unknown>, fallback: string): Promise<{ error?: string }> {
  try {
    await step();
    revalidatePath(`/mypage/menus/${menuSiteId}/kitchen`);
    return {};
  } catch (error) {
    if (error instanceof OrderManagementError || error instanceof MenuSiteAccessError) return { error: error.message };
    return { error: fallback };
  }
}

export async function setKitchenLineAssigneeAction(input: { menuSiteId: string; itemId: string; splitId?: string; userId?: string | null; reset?: boolean }) {
  const { setKitchenLineAssignee } = await import("@/lib/server/kitchen-assignee-service");
  return kitchenAssigneeStep(input.menuSiteId, () => setKitchenLineAssignee(input), "담당을 바꾸지 못했어요. 다시 시도해 주세요.");
}

export async function splitKitchenLineAction(input: { menuSiteId: string; itemId: string; parts: Array<{ quantity: number; userId: string | null }> }) {
  const { splitKitchenLine } = await import("@/lib/server/kitchen-assignee-service");
  return kitchenAssigneeStep(input.menuSiteId, () => splitKitchenLine(input), "나누지 못했어요. 다시 시도해 주세요.");
}

export async function checkKitchenSplitAction(input: { menuSiteId: string; itemId: string; splitId: string; checked: boolean }) {
  const { checkKitchenSplit } = await import("@/lib/server/kitchen-assignee-service");
  return kitchenAssigneeStep(input.menuSiteId, () => checkKitchenSplit(input), "완료 표시를 저장하지 못했어요. 다시 시도해 주세요.");
}

export async function loadKitchenAssignmentSetupAction(menuSiteId: string) {
  const { loadKitchenAssignmentSetup } = await import("@/lib/server/kitchen-assignee-service");
  try {
    return { setup: await loadKitchenAssignmentSetup(menuSiteId) };
  } catch (error) {
    return { error: error instanceof OrderManagementError || error instanceof MenuSiteAccessError ? error.message : "조리 담당을 불러오지 못했어요." };
  }
}

export async function saveKitchenAssignmentRulesAction(input: {
  menuSiteId: string;
  categories: Array<{ id: string; userId: string | null }>;
  items: Array<{ id: string; userId: string | null }>;
  settings?: { assign: boolean; askFinish: boolean };
}) {
  const { saveKitchenAssignmentRules } = await import("@/lib/server/kitchen-assignee-service");
  const result = await kitchenAssigneeStep(input.menuSiteId, () => saveKitchenAssignmentRules(input), "조리 담당을 저장하지 못했어요. 다시 시도해 주세요.");
  if (!result.error) revalidatePath(`/mypage/menus/${input.menuSiteId}/orders/settings`);
  return result;
}
