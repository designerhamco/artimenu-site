"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import OrderReceipt, { type OrderReceiptData } from "@/components/mypage/OrderReceipt";
import "@/components/renewal/receipt.css";
import { DEFAULT_RECEIPT_PAPER, RECEIPT_PAPER_CHANGED, RECEIPT_PAPER_KEY, readReceiptPaper, type ReceiptPaper } from "@/lib/receipt-paper";

/** This browser's receipt paper (80mm / 58mm), following changes made in another tab or on the settings page. */
export function useReceiptPaper(): ReceiptPaper {
  const [paper, setPaper] = useState<ReceiptPaper>(DEFAULT_RECEIPT_PAPER);
  useEffect(() => {
    const sync = () => setPaper(readReceiptPaper());
    const onStorage = (event: StorageEvent) => { if (event.key === null || event.key === RECEIPT_PAPER_KEY) sync(); };
    sync();
    window.addEventListener(RECEIPT_PAPER_CHANGED, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(RECEIPT_PAPER_CHANGED, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return paper;
}

export type ReceiptPrintEntry = { key: string; order: OrderReceiptData; menuSiteName: string };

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
      {receipts.map(entry => <OrderReceipt key={entry.key} order={entry.order} menuSiteName={entry.menuSiteName} paper={paper} />)}
    </div>,
    document.body,
  );
}
