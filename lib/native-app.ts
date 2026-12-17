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
  /** "windows" for the Windows connector's bridge (lib/windows-connector.ts); missing in the Android app. */
  platform?(): string;
  version(): string;
  printerInfo(): string;
  print(jobId: string, documents: string): void;
  openPrinterSettings(): void;
  /** Since app 0.2.0 (card payment through a VAN payment app on the same device, 앱투앱). */
  cardTerminalInfo?(): string;
  payByCard?(jobId: string, request: string): void;
  openCardTerminalSettings?(): void;
  /** Since app 0.3.0: cancels an earlier card approval through the same payment app (`{ amount, approvalNo, approvalDate }`). */
  cancelCardPayment?(jobId: string, request: string): void;
};

/** "windows": a printer installed in Windows, reached through the Windows connector. */
export type NativePrinterConnection = "usb" | "bluetooth" | "network" | "windows";
export type NativePrinterInfo = { name: string; connection: NativePrinterConnection };

function bridge(): NativeBridge | null {
  if (typeof window === "undefined") return null;
  const candidate = (window as Window & { ArtiMenuNative?: NativeBridge }).ArtiMenuNative;
  return candidate && typeof candidate.print === "function" ? candidate : null;
}

/** True inside the ArtiMenu app, or with the Windows connector answering on this PC. */
export function isNativeApp(): boolean {
  return bridge() !== null;
}

/** Which bridge the page has: the Android app, the Windows connector, or none. */
export function nativePlatform(): "android" | "windows" | null {
  const native = bridge();
  if (!native) return null;
  try {
    return native.platform?.() === "windows" ? "windows" : "android";
  } catch {
    return "android";
  }
}

/** The app's answer to printerInfo(): `{ "configured": true, "name": "...", "connection": "usb" }`. */
export function parseNativePrinterInfo(raw: unknown): NativePrinterInfo | null {
  if (typeof raw !== "string") return null;
  try {
    const value = JSON.parse(raw) as { configured?: unknown; name?: unknown; connection?: unknown };
    if (value.configured !== true || typeof value.name !== "string" || !value.name) return null;
    if (value.connection !== "usb" && value.connection !== "bluetooth" && value.connection !== "network" && value.connection !== "windows") return null;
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

/** `canCancel`: this app version can also cancel an approval through the payment app (0.3.0+).
 *  `installment`: it passes 할부 months to the payment app (0.3.1+); older apps always pay 일시불. */
export type NativeCardTerminalInfo = { provider: string; name: string; testMode: boolean; canCancel: boolean; installment: boolean };

/** 할부 (2026-12-17): only from 50,000원 (Korean card rule), 2–12 months; 0 = 일시불. */
export const CARD_INSTALLMENT_MIN_AMOUNT = 50_000;
export const CARD_INSTALLMENT_MONTHS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export function isValidCardInstallment(months: number, amount: number): boolean {
  return months === 0 || (Number.isInteger(months) && months >= 2 && months <= 12 && amount >= CARD_INSTALLMENT_MIN_AMOUNT);
}
/** "{name}으로" / "{name}로": the right particle after the terminal's name (no 받침 or ㄹ 받침 → 로). */
export function withRoParticle(name: string): string {
  const last = name.trim().slice(-1);
  const code = last.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return `${name}(으)로`;
  const final = code % 28;
  return final === 0 || final === 8 ? `${name}로` : `${name}으로`;
}
export type NativeCardApproval = { approvalNo: string; approvalDate: string; cardName: string; amount: number; installment: string };

/** The app's answer to cardTerminalInfo(): `{ "configured": true, "provider": "kis", "name": "...", "testMode": true }`. */
export function parseNativeCardTerminalInfo(raw: unknown): NativeCardTerminalInfo | null {
  if (typeof raw !== "string") return null;
  try {
    const value = JSON.parse(raw) as { configured?: unknown; provider?: unknown; name?: unknown; testMode?: unknown; installment?: unknown };
    if (value.configured !== true || typeof value.provider !== "string" || !value.provider || typeof value.name !== "string" || !value.name) return null;
    return { provider: value.provider, name: value.name, testMode: value.testMode === true, canCancel: false, installment: value.installment === true };
  } catch {
    return null;
  }
}

/** The payment app connected in the ArtiMenu app, or null outside the app, in an older app or before one is connected. */
export function nativeCardTerminal(): NativeCardTerminalInfo | null {
  const native = bridge();
  if (!native || typeof native.cardTerminalInfo !== "function" || typeof native.payByCard !== "function") return null;
  try {
    const info = parseNativeCardTerminalInfo(native.cardTerminalInfo());
    return info && { ...info, canCancel: typeof native.cancelCardPayment === "function" };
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

/** Waits for the app's `artimenu-native-card` answer to [jobId]; [send] hands the request to the app. */
function awaitNativeCardAnswer<T>(jobId: string, send: () => void, read: (detail: NativeCardAnswer) => { value: T } | { error: string }): Promise<T> {
  return new Promise((resolve, reject) => {
    const finish = (result: { value: T } | { error: string }) => {
      window.removeEventListener(NATIVE_CARD_RESULT_EVENT, onResult);
      window.clearTimeout(timer);
      if ("value" in result) resolve(result.value); else reject(new Error(result.error));
    };
    const onResult = (event: Event) => {
      const detail = (event as CustomEvent<NativeCardAnswer>).detail;
      if (!detail || detail.jobId !== jobId) return;
      finish(read(detail));
    };
    const timer = window.setTimeout(() => finish({ error: "결제 앱이 응답하지 않아요. 결제 앱에서 처리됐는지 확인해 주세요." }), NATIVE_CARD_TIMEOUT_MS);
    window.addEventListener(NATIVE_CARD_RESULT_EVENT, onResult);
    try {
      send();
    } catch {
      finish({ error: "아티메뉴 앱에 결제를 넘기지 못했어요." });
    }
  });
}

function cardJobId() {
  return `card-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Opens the connected payment app for [amount] won ([installment] months, 0 = 일시불) and resolves with the approval,
 *  or rejects with the reason. */
export function payWithNativeCardTerminal(amount: number, installment = 0): Promise<NativeCardApproval> {
  const native = bridge();
  if (!native || typeof native.payByCard !== "function") return Promise.reject(new Error("아티메뉴 앱에서만 카드 단말기로 결제할 수 있어요."));
  if (!Number.isInteger(amount) || amount <= 0) return Promise.reject(new Error("결제할 금액이 없어요."));
  if (!isValidCardInstallment(installment, amount)) return Promise.reject(new Error("할부는 5만 원 이상에서 2~12개월로 골라 주세요."));
  const jobId = cardJobId();
  return awaitNativeCardAnswer<NativeCardApproval>(jobId, () => native.payByCard!(jobId, JSON.stringify(installment ? { amount, installment } : { amount })), detail => {
    const result = readNativeCardAnswer(detail, amount);
    return "approval" in result ? { value: result.approval } : result;
  });
}

/** Approval date as the cancel request wants it (YYMMDD): accepts YYYYMMDD, YYMMDD or YYYY-MM-DD. */
export function cardApprovalDateForCancel(raw: string): string | null {
  const digits = raw.replace(/[^0-9]/g, "");
  if (digits.length === 8) return digits.slice(2);
  if (digits.length === 6) return digits;
  return null;
}

/** The original approval a cancel needs: the number and day printed on the card slip. */
export type NativeCardCancelRequest = { amount: number; approvalNo: string; approvalDate: string };

/** Checks a cancel request before it goes to the app; returns the reason it cannot, or null. */
export function nativeCardCancelProblem(request: NativeCardCancelRequest): string | null {
  if (!Number.isInteger(request.amount) || request.amount <= 0) return "취소할 금액이 없어요.";
  if (!/^[0-9A-Za-z]{1,20}$/.test(request.approvalNo.trim())) return "승인번호를 확인해 주세요. 카드 영수증에 있어요.";
  if (!cardApprovalDateForCancel(request.approvalDate)) return "승인일을 확인해 주세요.";
  return null;
}

/** Cancels an earlier card approval through the connected payment app; resolves once the payment app confirms. */
export function cancelWithNativeCardTerminal(request: NativeCardCancelRequest): Promise<{ cancelNo: string }> {
  const native = bridge();
  if (!native || typeof native.cancelCardPayment !== "function") return Promise.reject(new Error("이 아티메뉴 앱에서는 카드 취소를 할 수 없어요. 앱을 업데이트해 주세요."));
  const problem = nativeCardCancelProblem(request);
  if (problem) return Promise.reject(new Error(problem));
  const jobId = cardJobId();
  const payload = JSON.stringify({ amount: request.amount, approvalNo: request.approvalNo.trim(), approvalDate: cardApprovalDateForCancel(request.approvalDate) });
  return awaitNativeCardAnswer<{ cancelNo: string }>(jobId, () => native.cancelCardPayment!(jobId, payload), detail => {
    if (!detail.ok) return { error: detail.message || "카드 취소가 되지 않았어요." };
    const paid = typeof detail.amount === "number" ? detail.amount : 0;
    if (paid > 0 && paid !== request.amount) return { error: `결제 앱이 ${paid.toLocaleString("ko-KR")}원을 취소했어요. 금액을 확인해 주세요.` };
    return { value: { cancelNo: typeof detail.approvalNo === "string" ? detail.approvalNo : "" } };
  });
}

const CARD_APPROVALS_KEY = "artimenu:card-approvals";
const CARD_APPROVAL_KEEP_MS = 90 * 24 * 60 * 60_000;
const CARD_APPROVAL_MAX = 300;
export type RememberedCardApproval = { approvalNo: string; approvalDate: string; amount: number; at: number };

/**
 * Card approvals made in this app, kept on this device so 환불 후 취소 can fill in the approval number and day
 * (also saved on the order by the server since 2026-12-17; this copy fills in before that migration or when the
 * server read fails). One approval may cover several orders paid at once.
 */
export function rememberCardApproval(orderIds: string[], approval: NativeCardApproval, now = Date.now()) {
  if (typeof window === "undefined" || !orderIds.length) return;
  try {
    const all = readCardApprovals(now);
    for (const id of orderIds) all[id] = { approvalNo: approval.approvalNo, approvalDate: approval.approvalDate, amount: approval.amount, at: now };
    const kept = Object.entries(all).sort((a, b) => b[1].at - a[1].at).slice(0, CARD_APPROVAL_MAX);
    window.localStorage.setItem(CARD_APPROVALS_KEY, JSON.stringify(Object.fromEntries(kept)));
  } catch {
    // storage full or blocked: the person can still type the approval from the slip
  }
}

export function rememberedCardApproval(orderId: string, now = Date.now()): RememberedCardApproval | null {
  if (typeof window === "undefined") return null;
  try {
    return readCardApprovals(now)[orderId] ?? null;
  } catch {
    return null;
  }
}

function readCardApprovals(now: number): Record<string, RememberedCardApproval> {
  const raw = window.localStorage.getItem(CARD_APPROVALS_KEY);
  const parsed = raw ? JSON.parse(raw) as Record<string, RememberedCardApproval> : {};
  const fresh: Record<string, RememberedCardApproval> = {};
  for (const [id, value] of Object.entries(parsed ?? {})) {
    if (value && typeof value.approvalNo === "string" && typeof value.at === "number" && now - value.at < CARD_APPROVAL_KEEP_MS) fresh[id] = value;
  }
  return fresh;
}
