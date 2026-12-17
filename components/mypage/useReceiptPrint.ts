"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useReceiptPaper, type ReceiptPrintEntry } from "@/components/mypage/ReceiptPrintSheet";
import { isNativeApp, NATIVE_PRINTER_CHANGED_EVENT, nativePlatform, nativePrinterInfo, printWithNativeApp, type NativePrinterInfo } from "@/lib/native-app";
import { buildReceiptDocument } from "@/lib/receipt-document";

/**
 * Prints `entries` once they are set, then calls `done`. Inside the ArtiMenu app with a printer chosen, the app
 * prints them on that printer without a dialog; everywhere else it opens the browser print dialog over the
 * ReceiptPrintSheet the caller renders with the same entries.
 */
export function useReceiptPrint(entries: ReceiptPrintEntry[], done: () => void) {
  const paper = useReceiptPaper();
  const doneRef = useRef(done);
  const paperRef = useRef(paper);
  const sentRef = useRef<ReceiptPrintEntry[] | null>(null);
  useEffect(() => { doneRef.current = done; paperRef.current = paper; });

  useEffect(() => {
    if (!entries.length) return;
    if (nativePrinterInfo()) {
      if (sentRef.current === entries) return;
      sentRef.current = entries;
      const documents = entries.map(entry => buildReceiptDocument(entry.order, entry.menuSiteName, entry.variant, paperRef.current));
      printWithNativeApp(documents)
        .catch((error: unknown) => toast.error(error instanceof Error ? error.message : "프린터에 인쇄하지 못했어요."))
        .finally(() => doneRef.current());
      return;
    }
    const clear = () => doneRef.current();
    window.addEventListener("afterprint", clear, { once: true });
    const timer = window.setTimeout(() => window.print(), 0);
    return () => {
      window.removeEventListener("afterprint", clear);
      window.clearTimeout(timer);
    };
  }, [entries]);
}

/** Inside the ArtiMenu app (or with the Windows connector): the printer chosen there, refreshed when it may have changed. */
export function useNativePrinter(): { inApp: boolean; platform: "android" | "windows" | null; printer: NativePrinterInfo | null } {
  const [state, setState] = useState<{ inApp: boolean; platform: "android" | "windows" | null; printer: NativePrinterInfo | null }>({ inApp: false, platform: null, printer: null });
  useEffect(() => {
    const sync = () => setState({ inApp: isNativeApp(), platform: nativePlatform(), printer: nativePrinterInfo() });
    sync();
    window.addEventListener(NATIVE_PRINTER_CHANGED_EVENT, sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener(NATIVE_PRINTER_CHANGED_EVENT, sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return state;
}
