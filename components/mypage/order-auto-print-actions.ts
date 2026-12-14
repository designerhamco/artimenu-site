"use server";

import type { KitchenOrder } from "@/lib/kitchen-order";
import { listKitchenDashboard } from "@/lib/server/order-management-service";
import { removePrintStation, touchPrintStation } from "@/lib/server/print-station-service";

/**
 * 주문이 접수되면 자동 인쇄: the taken orders of one menu, read the same way (and with the same access checks) as the
 * kitchen screen. Anything that fails returns no orders, so a device without access simply prints nothing.
 */
export async function loadTakenOrdersAction(menuSiteId: string, deviceId?: string): Promise<{ orders: KitchenOrder[] }> {
  try {
    const { orders } = await listKitchenDashboard(menuSiteId);
    // 자동 인쇄 기기 (2026-12-14): this device is alive; the dashboard warns when every such device goes quiet.
    await touchPrintStation(menuSiteId, deviceId);
    return { orders };
  } catch {
    return { orders: [] };
  }
}

/** 자동 인쇄를 끈 기기: the dashboard stops expecting it. */
export async function stopPrintStationAction(menuSiteId: string, deviceId: string): Promise<void> {
  await removePrintStation(menuSiteId, deviceId);
}
