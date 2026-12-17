/**
 * Card approvals saved on orders (2026-12-17, migration 20261217120000_add_order_card_approvals.sql): the approval the
 * ArtiMenu app got from the payment app, so 환불 후 취소 on any device can cancel it through the payment app.
 */
export type OrderCardApproval = { approvalNo: string; approvalDate: string | null; amount: number | null };

/** Approval number as the payment app gives it: ASCII letters and digits, at most 20. */
export function normalizeCardApprovalNo(value: unknown) {
  const text = typeof value === "string" ? value.trim() : "";
  return /^[A-Za-z0-9]{1,20}$/.test(text) ? text : null;
}

/** YYYYMMDD, YYMMDD or YYYY-MM-DD → YYYY-MM-DD (a real calendar day), else null. */
export function normalizeCardApprovalDate(value: unknown) {
  const digits = typeof value === "string" ? value.trim().replace(/-/g, "") : "";
  const full = /^\d{8}$/.test(digits) ? digits : /^\d{6}$/.test(digits) ? `20${digits}` : null;
  if (!full) return null;
  const iso = `${full.slice(0, 4)}-${full.slice(4, 6)}-${full.slice(6, 8)}`;
  const day = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === iso ? iso : null;
}

/** Reads the approval fields a payment form sends; null when there is no usable approval number. */
export function parseOrderCardApproval(input: { approvalNo: unknown; approvalDate: unknown; amount: unknown }): OrderCardApproval | null {
  const approvalNo = normalizeCardApprovalNo(input.approvalNo);
  if (!approvalNo) return null;
  const amount = typeof input.amount === "string" ? Number(input.amount) : typeof input.amount === "number" ? input.amount : NaN;
  return {
    approvalNo,
    approvalDate: normalizeCardApprovalDate(input.approvalDate),
    amount: Number.isSafeInteger(amount) && amount > 0 ? amount : null,
  };
}
