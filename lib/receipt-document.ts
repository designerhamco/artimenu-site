import { CUSTOMER_ORDER_STATUS_LABELS } from "@/lib/customer-order-history";
import { formatKoreanDateTime } from "@/lib/korean-date-time";
import type { ReceiptPaper } from "@/lib/receipt-paper";

export const STATUS_LABELS: Record<string, string> = { ...CUSTOMER_ORDER_STATUS_LABELS, ready: "조리완료", served: "픽업·서빙 완료" };
export const PAYMENT_LABELS: Record<string, string> = {
  unpaid: "미결제",
  manual_paid: "외부 결제 완료",
  paid: "결제 완료 · 온라인",
  cancelled: "결제 취소",
  refunded: "환불 완료",
};
export const formatAmount = (value: number) => `${value.toLocaleString("ko-KR")}원`;

/** What one printed receipt needs to know about an order (a subset of the order dashboard row). */
export type ReceiptOrder = {
  orderNumber: number;
  tableLabel: string;
  createdAt: string;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  requestText: string | null;
  items: { id: string; name: string; quantity: number; lineTotal: number; options: { groupName: string; valueName: string }[] }[];
};

export type ReceiptVariant = "bill" | "kitchen";

/**
 * A receipt as plain drawing steps, for printers the browser cannot reach (the ArtiMenu Android app draws these
 * itself and sends them to a USB · Bluetooth · LAN receipt printer). Keep the content in step with OrderReceipt.
 *   text: one paragraph, wrapped to the paper width (size s 0.85 · m 1 · l 1.5 · xl 2.4 times the base size)
 *   pair: a left and a right text on one line (name · price), the left one wraps
 *   rule: a thin line across · box: text inside a framed box (요청사항)
 */
export type ReceiptBlock =
  | { type: "text"; text: string; size?: "s" | "m" | "l" | "xl"; bold?: boolean; align?: "left" | "center" }
  | { type: "pair"; left: string; right: string; size?: "s" | "m" | "l"; bold?: boolean }
  | { type: "rule" }
  | { type: "box"; text: string };

export type ReceiptDocument = { paper: ReceiptPaper; blocks: ReceiptBlock[] };

export function buildReceiptDocument(
  order: ReceiptOrder,
  menuSiteName: string,
  variant: ReceiptVariant = "bill",
  paper: ReceiptPaper = "80",
): ReceiptDocument {
  const blocks: ReceiptBlock[] = [];
  if (variant === "kitchen") {
    blocks.push(
      { type: "text", text: `주방 주문서 · ${menuSiteName}`, size: "s" },
      { type: "text", text: `#${order.orderNumber}`, size: "xl", bold: true },
      { type: "text", text: order.tableLabel, size: "l", bold: true },
      { type: "text", text: formatKoreanDateTime(order.createdAt), size: "s" },
      { type: "rule" },
    );
    for (const item of order.items) {
      blocks.push({ type: "text", text: `${item.quantity} × ${item.name}`, size: "l", bold: true });
      for (const option of item.options) blocks.push({ type: "text", text: `- ${option.groupName}: ${option.valueName}` });
    }
    if (order.requestText) blocks.push({ type: "box", text: `요청: ${order.requestText}` });
    blocks.push(
      { type: "rule" },
      { type: "text", text: `메뉴 ${order.items.reduce((sum, item) => sum + item.quantity, 0)}개`, size: "s" },
    );
    return { paper, blocks };
  }
  blocks.push(
    { type: "text", text: menuSiteName, size: "l", bold: true, align: "center" },
    { type: "text", text: `#${order.orderNumber} · ${order.tableLabel}`, bold: true, align: "center" },
    { type: "text", text: formatKoreanDateTime(order.createdAt), size: "s", align: "center" },
    { type: "rule" },
  );
  for (const item of order.items) {
    blocks.push({ type: "pair", left: `${item.name} × ${item.quantity}`, right: formatAmount(item.lineTotal) });
    for (const option of item.options) blocks.push({ type: "text", text: `+ ${option.groupName}: ${option.valueName}`, size: "s" });
  }
  if (order.requestText) blocks.push({ type: "box", text: `요청: ${order.requestText}` });
  blocks.push(
    { type: "rule" },
    { type: "pair", left: "합계", right: formatAmount(order.totalAmount), size: "l", bold: true },
    { type: "text", text: `주문: ${STATUS_LABELS[order.status] ?? order.status} / 결제: ${PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus}`, size: "s" },
  );
  return { paper, blocks };
}
