"use client";

import { useEffect, useRef, useState } from "react";
import ReceiptPrintSheet, { useAutoPrintSince, type ReceiptPrintEntry } from "@/components/mypage/ReceiptPrintSheet";
import { loadTakenOrdersAction, stopPrintStationAction } from "@/components/mypage/order-auto-print-actions";
import { isPrintDeviceId, PRINT_DEVICE_KEY } from "@/lib/print-station";
import { AUTO_PRINT_POLL_MS, pickOrdersToPrint, readPrinted, writePrinted } from "@/lib/order-auto-print";

/** A random id for this browser, so the dashboard can tell 자동 인쇄 devices apart. */
function printDeviceId(): string | undefined {
  try {
    const saved = window.localStorage.getItem(PRINT_DEVICE_KEY);
    if (isPrintDeviceId(saved)) return saved;
    const next = crypto.randomUUID();
    window.localStorage.setItem(PRINT_DEVICE_KEY, next);
    return next;
  } catch {
    return undefined;
  }
}

type WakeLock = { release: () => Promise<void> };
type Locks = { request: (name: string, options: { ifAvailable: boolean }, task: (lock: unknown) => Promise<void>) => Promise<void> };

/**
 * 주문이 접수되면 자동 인쇄 (설정 › 인쇄, this browser only). While any store-operations page of this menu is open,
 * it checks the taken orders every 15 seconds and prints the 주방 주문서 of each new one once. One tab prints at a
 * time (Web Locks), and the screen is kept awake while it is on so the device does not fall asleep.
 */
export default function OrderAutoPrinter({ menuSiteId, menuSiteName }: { menuSiteId: string; menuSiteName: string }) {
  const since = useAutoPrintSince();
  const [queue, setQueue] = useState<ReceiptPrintEntry[]>([]);
  const wasOn = useRef(false);

  // Turned off on this device: forget it on the server so the dashboard stops warning about it.
  useEffect(() => {
    if (since) { wasOn.current = true; return; }
    if (!wasOn.current) return;
    wasOn.current = false;
    const deviceId = printDeviceId();
    if (deviceId) void stopPrintStationAction(menuSiteId, deviceId).catch(() => undefined);
  }, [since, menuSiteId]);

  useEffect(() => {
    if (!since || queue.length) return;
    let stopped = false;
    const check = async () => {
      const { orders } = await loadTakenOrdersAction(menuSiteId, printDeviceId());
      const now = Date.now();
      const printed = readPrinted(menuSiteId, now);
      const due = pickOrdersToPrint(orders, since, printed);
      if (stopped || !due.length) return;
      for (const order of due) printed[order.id] = now;
      writePrinted(menuSiteId, printed);
      setQueue(due.map(order => ({ key: order.id, order, menuSiteName, variant: "kitchen" })));
    };
    const run = () => {
      const locks = (navigator as Navigator & { locks?: Locks }).locks;
      if (!locks) { void check(); return; }
      void locks.request(`artimenu-auto-print:${menuSiteId}`, { ifAvailable: true }, async lock => { if (lock) await check(); });
    };
    run();
    const timer = window.setInterval(run, AUTO_PRINT_POLL_MS);
    return () => { stopped = true; window.clearInterval(timer); };
  }, [since, queue.length, menuSiteId, menuSiteName]);

  useEffect(() => {
    if (!queue.length) return;
    const clear = () => setQueue([]);
    window.addEventListener("afterprint", clear, { once: true });
    const timer = window.setTimeout(() => window.print(), 0);
    return () => {
      window.removeEventListener("afterprint", clear);
      window.clearTimeout(timer);
    };
  }, [queue]);

  useEffect(() => {
    if (!since) return;
    const wakeLock = (navigator as Navigator & { wakeLock?: { request: (type: "screen") => Promise<WakeLock> } }).wakeLock;
    if (!wakeLock) return;
    let lock: WakeLock | null = null;
    let stopped = false;
    const acquire = () => {
      if (document.visibilityState !== "visible") return;
      wakeLock.request("screen").then(next => { if (stopped) void next.release(); else lock = next; }).catch(() => { /* not allowed now */ });
    };
    acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release().catch(() => undefined);
    };
  }, [since]);

  return <ReceiptPrintSheet receipts={queue} />;
}
