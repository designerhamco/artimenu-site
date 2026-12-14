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

/** 조리 시작하면 자동 인쇄 (이 기기): also per browser, since only the device with the printer should print. */
export const KITCHEN_AUTO_PRINT_KEY = "artimenu:kitchen-auto-print";

export function readKitchenAutoPrint(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(KITCHEN_AUTO_PRINT_KEY) === "1";
  } catch {
    return false;
  }
}

/** Returns false when the browser refuses storage; open pages on this tab still follow the choice. */
export function saveKitchenAutoPrint(on: boolean): boolean {
  if (typeof window === "undefined") return false;
  let saved = true;
  try {
    if (on) window.localStorage.setItem(KITCHEN_AUTO_PRINT_KEY, "1");
    else window.localStorage.removeItem(KITCHEN_AUTO_PRINT_KEY);
  } catch {
    saved = false;
  }
  window.dispatchEvent(new CustomEvent(RECEIPT_PAPER_CHANGED, { detail: { autoPrint: on } }));
  return saved;
}
