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
  /** Since app 0.2.0 (card payment through a VAN payment app on the same device, 앱투앱). */
  cardTerminalInfo?(): string;
  payByCard?(jobId: string, request: string): void;
  openCardTerminalSettings?(): void;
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

/** The app answers each card payment with this event: CardResult.toJson in android/…/CardTerminal.kt. */
export const NATIVE_CARD_RESULT_EVENT = "artimenu-native-card";
/** The customer may take a while at the terminal (card, PIN, signature): wait up to five minutes. */
const NATIVE_CARD_TIMEOUT_MS = 5 * 60_000;

export type NativeCardTerminalInfo = { provider: string; name: string; testMode: boolean };
export type NativeCardApproval = { approvalNo: string; approvalDate: string; cardName: string; amount: number; installment: string };

/** The app's answer to cardTerminalInfo(): `{ "configured": true, "provider": "kis", "name": "...", "testMode": true }`. */
export function parseNativeCardTerminalInfo(raw: unknown): NativeCardTerminalInfo | null {
  if (typeof raw !== "string") return null;
  try {
    const value = JSON.parse(raw) as { configured?: unknown; provider?: unknown; name?: unknown; testMode?: unknown };
    if (value.configured !== true || typeof value.provider !== "string" || !value.provider || typeof value.name !== "string" || !value.name) return null;
    return { provider: value.provider, name: value.name, testMode: value.testMode === true };
  } catch {
    return null;
  }
}

/** The payment app connected in the ArtiMenu app, or null outside the app, in an older app or before one is connected. */
export function nativeCardTerminal(): NativeCardTerminalInfo | null {
  const native = bridge();
  if (!native || typeof native.cardTerminalInfo !== "function" || typeof native.payByCard !== "function") return null;
  try {
    return parseNativeCardTerminalInfo(native.cardTerminalInfo());
  } catch {
    return null;
  }
}

export function canOpenNativeCardTerminalSettings(): boolean {
  return typeof bridge()?.openCardTerminalSettings === "function";
}

export function openNativeCardTerminalSettings(): void {
  bridge()?.openCardTerminalSettings?.();
}

type NativeCardAnswer = Partial<NativeCardApproval> & { jobId?: string; ok?: boolean; code?: string; message?: string };

/** Reads the app's answer; an approval needs ok, an approval number and (when the app reports it) the asked amount. */
export function readNativeCardAnswer(detail: NativeCardAnswer, amount: number): { approval: NativeCardApproval } | { error: string } {
  if (!detail.ok) return { error: detail.message || "카드 결제가 승인되지 않았어요." };
  const approvalNo = typeof detail.approvalNo === "string" ? detail.approvalNo.trim() : "";
  if (!approvalNo) return { error: "승인 번호를 받지 못했어요. 결제 앱에서 승인됐는지 확인해 주세요." };
  const paid = typeof detail.amount === "number" ? detail.amount : 0;
  if (paid > 0 && paid !== amount) return { error: `결제 앱이 ${paid.toLocaleString("ko-KR")}원으로 승인했어요. 금액을 확인해 주세요.` };
  return {
    approval: {
      approvalNo,
      approvalDate: typeof detail.approvalDate === "string" ? detail.approvalDate : "",
      cardName: typeof detail.cardName === "string" ? detail.cardName : "",
      amount: paid || amount,
      installment: typeof detail.installment === "string" ? detail.installment : "",
    },
  };
}

/** Opens the connected payment app for [amount] won and resolves with the approval, or rejects with the reason. */
export function payWithNativeCardTerminal(amount: number): Promise<NativeCardApproval> {
  const native = bridge();
  if (!native || typeof native.payByCard !== "function") return Promise.reject(new Error("아티메뉴 앱에서만 카드 단말기로 결제할 수 있어요."));
  if (!Number.isInteger(amount) || amount <= 0) return Promise.reject(new Error("결제할 금액이 없어요."));
  const jobId = `card-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return new Promise((resolve, reject) => {
    const finish = (result: { approval: NativeCardApproval } | { error: string }) => {
      window.removeEventListener(NATIVE_CARD_RESULT_EVENT, onResult);
      window.clearTimeout(timer);
      if ("approval" in result) resolve(result.approval); else reject(new Error(result.error));
    };
    const onResult = (event: Event) => {
      const detail = (event as CustomEvent<NativeCardAnswer>).detail;
      if (!detail || detail.jobId !== jobId) return;
      finish(readNativeCardAnswer(detail, amount));
    };
    const timer = window.setTimeout(() => finish({ error: "결제 앱이 응답하지 않아요. 결제 앱에서 승인됐는지 확인해 주세요." }), NATIVE_CARD_TIMEOUT_MS);
    window.addEventListener(NATIVE_CARD_RESULT_EVENT, onResult);
    try {
      native.payByCard!(jobId, JSON.stringify({ amount }));
    } catch {
      finish({ error: "아티메뉴 앱에 결제를 넘기지 못했어요." });
    }
  });
}
