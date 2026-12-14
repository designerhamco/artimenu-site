"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import OrderReceipt, { type OrderReceiptData } from "@/components/mypage/OrderReceipt";
import "@/components/renewal/receipt.css";
import { DEFAULT_RECEIPT_PAPER, AUTO_PRINT_SINCE_KEY, RECEIPT_PAPER_CHANGED, RECEIPT_PAPER_KEY, readAutoPrintSince, readReceiptPaper, type ReceiptPaper } from "@/lib/receipt-paper";

/** A per-browser print setting, following changes made in another tab or on the settings page. */
function usePrintSetting<T>(initial: T, read: () => T, key: string): T {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    const sync = () => setValue(read());
    const onStorage = (event: StorageEvent) => { if (event.key === null || event.key === key) sync(); };
    sync();
    window.addEventListener(RECEIPT_PAPER_CHANGED, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(RECEIPT_PAPER_CHANGED, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, [read, key]);
  return value;
}

/** This browser's receipt paper (80mm / 58mm). */
export function useReceiptPaper(): ReceiptPaper {
  return usePrintSetting(DEFAULT_RECEIPT_PAPER, readReceiptPaper, RECEIPT_PAPER_KEY);
}

/** When this browser started printing taken orders by itself (주문이 접수되면 자동 인쇄), or null when it is off. */
export function useAutoPrintSince(): number | null {
  return usePrintSetting<number | null>(null, readAutoPrintSince, AUTO_PRINT_SINCE_KEY);
}

export type ReceiptPrintEntry = { key: string; order: OrderReceiptData; menuSiteName: string; variant?: "bill" | "kitchen" };

/**
 * The print-only sheet behind every 청구서 · 영수증 · 주문표 print: receipts at this browser's paper width, one per
 * page, with the page margin removed so the roll's printable width is not eaten by the browser's default margin.
 * Rendered into body; everything else is hidden while printing (styles/ui-system.css).
 */
export default function ReceiptPrintSheet({ receipts }: { receipts: ReceiptPrintEntry[] }) {
  const paper = useReceiptPaper();
  if (!receipts.length || typeof document === "undefined") return null;
  return createPortal(
    <div className="hidden print:block" data-order-receipt-print>
      <style>{"@page { margin: 0; }"}</style>
      {receipts.map(entry => <OrderReceipt key={entry.key} order={entry.order} menuSiteName={entry.menuSiteName} paper={paper} variant={entry.variant} />)}
    </div>,
    document.body,
  );
}
