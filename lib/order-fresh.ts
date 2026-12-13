"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * 새 주문 표시 (2026-12-13, user: "30분 전에 주문했는데 또 방금 주문을 하면 … 어느 테이블인지 알 수가 없어"): which current
 * customer orders this browser has not opened yet. Remembered per menu in localStorage; the first visit on a device
 * counts everything already there as seen, so only orders that arrive afterwards are marked. Staff-entered orders,
 * served and cancelled orders are never new.
 */
type FreshOrder = { id: string; status: string; createdAt: string; staffCreated?: boolean };

const KEY = (menuSiteId: string) => `artimenu:seen-orders:${menuSiteId}`;

function read(menuSiteId: string): Set<string> | null {
  try {
    const raw = window.localStorage.getItem(KEY(menuSiteId));
    if (!raw) return null;
    const value = JSON.parse(raw) as unknown;
    return Array.isArray(value) ? new Set(value.filter((id): id is string => typeof id === "string")) : null;
  } catch {
    return null;
  }
}

function write(menuSiteId: string, ids: Set<string>) {
  try { window.localStorage.setItem(KEY(menuSiteId), JSON.stringify([...ids].slice(-500))); } catch { /* private mode */ }
}

export function isFreshCandidate(order: FreshOrder) {
  return !order.staffCreated && order.status !== "served" && order.status !== "cancelled";
}

export function useFreshOrders(menuSiteId: string, orders: readonly FreshOrder[]) {
  const [seen, setSeen] = useState<Set<string> | null>(null);
  const ids = orders.map(order => order.id).join(",");
  useEffect(() => {
    const stored = read(menuSiteId);
    // First visit on this device: everything already open counts as seen. Afterwards keep only ids still current.
    const current = new Set(ids ? ids.split(",") : []);
    const next = stored ? new Set([...stored].filter(id => current.has(id))) : current;
    write(menuSiteId, next);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads browser storage once the order list changes
    setSeen(next);
  }, [menuSiteId, ids]);
  const fresh = new Set(seen ? orders.filter(order => isFreshCandidate(order) && !seen.has(order.id)).map(order => order.id) : []);
  const markSeen = useCallback((orderIds: readonly string[]) => {
    if (!orderIds.length) return;
    setSeen(previous => {
      const next = new Set(previous ?? []);
      for (const id of orderIds) next.add(id);
      const stored = read(menuSiteId) ?? new Set<string>();
      for (const id of orderIds) stored.add(id);
      write(menuSiteId, stored);
      return next;
    });
  }, [menuSiteId]);
  return { fresh, markSeen };
}
