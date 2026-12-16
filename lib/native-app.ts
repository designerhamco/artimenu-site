import type { ReceiptDocument } from "@/lib/receipt-document";

/**
 * The ArtiMenu Android app (android/) opens the site in a WebView and adds `window.ArtiMenuNative`. Through it the
 * page prints receipts on the app's own receipt printer (USB · Bluetooth · LAN) without the browser print dialog.
 * The app answers each print with a `artimenu-native-print` event ({ jobId, ok, message }) and sends
 * `artimenu-native-printer-changed` when its printer settings may have changed. Keep in step with
 * android/app/src/main/java/com/artimenu/app/NativeBridge.kt.
 */
export const NATIVE_PRINT_RESULT_EVENT = "artimenu-native-print";
export const NATIVE_PRINTER_CHANGED_EVENT = "artimenu-native-printer-changed";
const NATIVE_PRINT_TIMEOUT_MS = 45_000;

type NativeBridge = {
  version(): string;
  printerInfo(): string;
  print(jobId: string, documents: string): void;
  openPrinterSettings(): void;
};

export type NativePrinterConnection = "usb" | "bluetooth" | "network";
export type NativePrinterInfo = { name: string; connection: NativePrinterConnection };

function bridge(): NativeBridge | null {
  if (typeof window === "undefined") return null;
  const candidate = (window as Window & { ArtiMenuNative?: NativeBridge }).ArtiMenuNative;
  return candidate && typeof candidate.print === "function" ? candidate : null;
}

/** True inside the ArtiMenu app. */
export function isNativeApp(): boolean {
  return bridge() !== null;
}

/** The app's answer to printerInfo(): `{ "configured": true, "name": "...", "connection": "usb" }`. */
export function parseNativePrinterInfo(raw: unknown): NativePrinterInfo | null {
  if (typeof raw !== "string") return null;
  try {
    const value = JSON.parse(raw) as { configured?: unknown; name?: unknown; connection?: unknown };
    if (value.configured !== true || typeof value.name !== "string" || !value.name) return null;
    if (value.connection !== "usb" && value.connection !== "bluetooth" && value.connection !== "network") return null;
    return { name: value.name, connection: value.connection };
  } catch {
    return null;
  }
}

/** The receipt printer chosen in the app, or null outside the app or before one is chosen. */
export function nativePrinterInfo(): NativePrinterInfo | null {
  const native = bridge();
  if (!native) return null;
  try {
    return parseNativePrinterInfo(native.printerInfo());
  } catch {
    return null;
  }
}

export function openNativePrinterSettings(): void {
  bridge()?.openPrinterSettings();
}

/** Prints the receipts in order, each cut on its own. Rejects with the app's reason when the printer fails. */
export function printWithNativeApp(documents: ReceiptDocument[]): Promise<void> {
  const native = bridge();
  if (!native) return Promise.reject(new Error("아티메뉴 앱이 아니에요."));
  const jobId = `job-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return new Promise((resolve, reject) => {
    const finish = (error?: Error) => {
      window.removeEventListener(NATIVE_PRINT_RESULT_EVENT, onResult);
      window.clearTimeout(timer);
      if (error) reject(error); else resolve();
    };
    const onResult = (event: Event) => {
      const detail = (event as CustomEvent<{ jobId?: string; ok?: boolean; message?: string }>).detail;
      if (!detail || detail.jobId !== jobId) return;
      finish(detail.ok ? undefined : new Error(detail.message || "프린터에 인쇄하지 못했어요."));
    };
    const timer = window.setTimeout(() => finish(new Error("프린터가 응답하지 않아요.")), NATIVE_PRINT_TIMEOUT_MS);
    window.addEventListener(NATIVE_PRINT_RESULT_EVENT, onResult);
    try {
      native.print(jobId, JSON.stringify(documents));
    } catch {
      finish(new Error("아티메뉴 앱에 인쇄를 넘기지 못했어요."));
    }
  });
}
