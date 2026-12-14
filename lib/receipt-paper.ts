/**
 * 영수증 용지 폭 (이 기기). A receipt printer belongs to the device, so the choice lives in this browser only,
 * for every menu. 80mm rolls print about 72mm wide, 58mm rolls about 48mm.
 */
export type ReceiptPaper = "80" | "58";

export const RECEIPT_PAPERS: ReadonlyArray<{ value: ReceiptPaper; label: string; printWidthMm: number }> = [
  { value: "80", label: "80mm", printWidthMm: 72 },
  { value: "58", label: "58mm", printWidthMm: 48 },
];

export const DEFAULT_RECEIPT_PAPER: ReceiptPaper = "80";
export const RECEIPT_PAPER_KEY = "artimenu:receipt-paper";
export const RECEIPT_PAPER_CHANGED = "artimenu:receipt-paper-changed";

export function parseReceiptPaper(value: unknown): ReceiptPaper {
  return value === "58" ? "58" : DEFAULT_RECEIPT_PAPER;
}

export function readReceiptPaper(): ReceiptPaper {
  if (typeof window === "undefined") return DEFAULT_RECEIPT_PAPER;
  try {
    return parseReceiptPaper(window.localStorage.getItem(RECEIPT_PAPER_KEY));
  } catch {
    return DEFAULT_RECEIPT_PAPER;
  }
}

/** Returns false when the browser refuses storage (private mode); open pages still follow the choice. */
export function saveReceiptPaper(paper: ReceiptPaper): boolean {
  if (typeof window === "undefined") return false;
  let saved = true;
  try {
    window.localStorage.setItem(RECEIPT_PAPER_KEY, paper);
  } catch {
    saved = false;
  }
  window.dispatchEvent(new CustomEvent(RECEIPT_PAPER_CHANGED, { detail: paper }));
  return saved;
}

/**
 * 주문이 접수되면 자동 인쇄 (이 기기): per browser, since only the device with the printer should print. Stored as the
 * moment it was turned on, so orders taken before that are never printed by surprise.
 */
export const AUTO_PRINT_SINCE_KEY = "artimenu:auto-print-since";

export function readAutoPrintSince(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const value = Number(window.localStorage.getItem(AUTO_PRINT_SINCE_KEY));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

/** Turning it on starts from now; returns false when the browser refuses storage. */
export function saveAutoPrint(on: boolean, now = Date.now()): boolean {
  if (typeof window === "undefined") return false;
  let saved = true;
  try {
    if (on) window.localStorage.setItem(AUTO_PRINT_SINCE_KEY, String(now));
    else window.localStorage.removeItem(AUTO_PRINT_SINCE_KEY);
  } catch {
    saved = false;
  }
  window.dispatchEvent(new CustomEvent(RECEIPT_PAPER_CHANGED, { detail: { autoPrint: on } }));
  return saved;
}
