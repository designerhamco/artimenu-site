"use server";

import type { KitchenOrder } from "@/lib/kitchen-order";
import { listKitchenDashboard } from "@/lib/server/order-management-service";

/**
 * 주문이 접수되면 자동 인쇄: the taken orders of one menu, read the same way (and with the same access checks) as the
 * kitchen screen. Anything that fails returns no orders, so a device without access simply prints nothing.
 */
export async function loadTakenOrdersAction(menuSiteId: string): Promise<{ orders: KitchenOrder[] }> {
  try {
    const { orders } = await listKitchenDashboard(menuSiteId);
    return { orders };
  } catch {
    return { orders: [] };
  }
}
