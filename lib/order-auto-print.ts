/**
 * 주문이 접수되면 자동 인쇄: which taken orders this browser still has to print. An order is printed once, when it
 * is taken (자동 접수 on: as it arrives; off: when 접수하기 is pressed; staff orders at once) — the kitchen read
 * already lists only taken orders. The printed ids are remembered per menu in this browser for two days.
 */
export const AUTO_PRINT_POLL_MS = 15_000;
const PRINTED_KEEP_MS = 2 * 24 * 60 * 60 * 1000;
const PRINTED_PREFIX = "artimenu:printed-orders:";

export type PrintedOrders = Record<string, number>;

export function pickOrdersToPrint<T extends { id: string; status: string; createdAt: string }>(orders: readonly T[], since: number, printed: PrintedOrders): T[] {
  return orders
    .filter(order => order.status !== "served" && order.status !== "cancelled" && !printed[order.id] && Date.parse(order.createdAt) >= since)
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

export function prunePrinted(printed: PrintedOrders, now: number): PrintedOrders {
  return Object.fromEntries(Object.entries(printed).filter(([, at]) => Number.isFinite(at) && now - at < PRINTED_KEEP_MS));
}

export function readPrinted(menuSiteId: string, now: number): PrintedOrders {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(PRINTED_PREFIX + menuSiteId) ?? "{}");
    return value && typeof value === "object" ? prunePrinted(value as PrintedOrders, now) : {};
  } catch {
    return {};
  }
}

export function writePrinted(menuSiteId: string, printed: PrintedOrders) {
  try { window.localStorage.setItem(PRINTED_PREFIX + menuSiteId, JSON.stringify(printed)); } catch { /* storage unavailable */ }
}
