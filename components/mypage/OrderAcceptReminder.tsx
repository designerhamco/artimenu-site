"use client";

import { useEffect, useRef } from "react";
import { acceptReminderDue } from "@/lib/order-accept";
import { playOperationalSound, readOperationalSound } from "@/lib/operational-sound";

/**
 * 접수 안 된 주문 다시 알리기 (renewal C step 2): while a customer order still waits for 접수하기, replay this
 * device's order sound every `minutes` (counted from the order, then from the last reminder). Uses the same 알림 · 소리
 * choices as new-order alerts, so a device with order sounds off stays silent. Renders nothing.
 */
export default function OrderAcceptReminder({ menuSiteId, minutes, waitingSince }: { menuSiteId: string; minutes: number; waitingSince: readonly string[] }) {
  const last = useRef(0);
  const key = waitingSince.join("|");
  useEffect(() => {
    if (!minutes || !key) return;
    const times = key.split("|");
    const check = () => {
      const now = Date.now();
      if (!acceptReminderDue(times, minutes, last.current, now)) return;
      last.current = now;
      const preference = readOperationalSound(menuSiteId, "orders");
      if (preference.receiveEnabled && preference.enabled) void playOperationalSound(preference);
    };
    const timer = window.setInterval(check, 15_000);
    check();
    return () => window.clearInterval(timer);
  }, [key, menuSiteId, minutes]);
  return null;
}
