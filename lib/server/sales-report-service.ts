import "server-only";

import { isStoreOperationsTemplate } from "@/lib/operations-dashboard";
import { isOrderDashboardRuntimeEnabledForSite } from "@/lib/order-dashboard-runtime";
import { normalizeOrderManagementId, OrderManagementInputError } from "@/lib/order-management";
import type { SalesPeriod } from "@/lib/sales-period";
import { SALES_EXPORT_MAX_ORDERS, type SalesExportOrder } from "@/lib/sales-export";
import { buildSalesReport, combineSalesReports, parseSalesReportRows, type SalesReport, type SalesReportRows } from "@/lib/sales-report";
import { requireMenuSitePermission } from "@/lib/server/menu-site-access-service";
import { SalesSummaryError } from "@/lib/server/sales-summary-service";
import type { StoreOperationsSite } from "@/lib/server/store-operations-context";
import { hasPaidTableOperationsAccess } from "@/lib/server/table-operations-eligibility-service";
import { createAdminClient } from "@/lib/supabase/admin";

type DatabaseError = { code?: string; message?: string };

function readFailed(step: string, error: DatabaseError | null): never {
  console.warn("[sales-report] read failed", { step, code: error?.code ?? "unknown", message: error?.message ?? "unknown" });
  throw new SalesSummaryError("READ_FAILED", "매출을 불러오지 못했어요.", 500);
}

async function loadRows(menuSiteId: string, startIso: string, endIso: string, bucket: "day" | "month", detail: boolean): Promise<SalesReportRows> {
  const { data, error } = await createAdminClient().rpc("get_menu_sales_report" as never, {
    p_menu_site_id: menuSiteId, p_start: startIso, p_end: endIso, p_bucket: bucket, p_detail: detail,
  } as never);
  if (error) readFailed("report", error);
  return parseSalesReportRows(data);
}

/** Names of the menus a customer can see now (hidden menus and menus of hidden categories are left out). */
async function loadVisibleMenuNames(menuSiteId: string) {
  const supabase = createAdminClient();
  const [items, categories] = await Promise.all([
    supabase.from("menu_items").select("name, category_id").eq("menu_site_id", menuSiteId).eq("visible", true).limit(2000),
    supabase.from("menu_categories").select("id").eq("menu_site_id", menuSiteId).eq("visible", false).limit(500),
  ]);
  if (items.error || categories.error) {
    console.warn("[sales-report] menu names read failed", { message: items.error?.message ?? categories.error?.message ?? "unknown" });
    return null;
  }
  const hidden = new Set((categories.data ?? []).map(category => category.id));
  return (items.data ?? []).filter(item => !item.category_id || !hidden.has(item.category_id)).map(item => item.name);
}

/**
 * 매출 기간 보기 (2026-12-30): one menu's report for a period, with the period before for comparison. Same gate as the
 * old month summary: sales.read, the runtime flag and the plan. Sums come from `get_menu_sales_report` (service role).
 */
export async function getSalesReport(menuSiteIdValue: unknown, period: SalesPeriod, now = new Date(), options: { menuNames?: boolean } = {}): Promise<{ menuSite: { id: string; name: string }; report: SalesReport }> {
  let menuSiteId: string;
  try { menuSiteId = normalizeOrderManagementId(menuSiteIdValue); } catch (error) {
    if (error instanceof OrderManagementInputError) throw new SalesSummaryError("INVALID_INPUT", error.message, 400);
    throw error;
  }
  await requireMenuSitePermission(menuSiteId, "sales.read");
  if (!isOrderDashboardRuntimeEnabledForSite(menuSiteId) || !await hasPaidTableOperationsAccess(menuSiteId, "sales")) {
    throw new SalesSummaryError("DASHBOARD_UNAVAILABLE", "매출 관리는 이용 가능한 주문 관리 서비스에서 사용할 수 있습니다.", 403);
  }
  const supabase = createAdminClient();
  const menuSite = await supabase.from("menu_sites").select("id, name").eq("id", menuSiteId).maybeSingle();
  if (menuSite.error) readFailed("menu", menuSite.error);
  if (!menuSite.data) throw new SalesSummaryError("MENU_SITE_NOT_FOUND", "메뉴판을 찾을 수 없습니다.", 404);

  const { compare } = period;
  const [current, previous, previousPartial, menuNames] = await Promise.all([
    loadRows(menuSiteId, period.startIso, period.endIso, period.bucket, true),
    loadRows(menuSiteId, compare.startIso, compare.endIso, period.bucket, false),
    compare.partialEndIso ? loadRows(menuSiteId, compare.startIso, compare.partialEndIso, period.bucket, false) : Promise.resolve(null),
    options.menuNames === false ? Promise.resolve(null) : loadVisibleMenuNames(menuSiteId),
  ]);
  return { menuSite: menuSite.data, report: buildSalesReport({ period, current, previous, previousPartial, menuNames, now }) };
}

/** A menu left out of 전체 메뉴판 매출, with the reason shown as a gray row. */
export type AllMenuSalesSkipped = { id: string; name: string; reason: string };

/** Menus whose sales this person may read (same gate as each menu's own 매출 page). */
export function allMenuSalesReportSites(sites: readonly StoreOperationsSite[]) {
  return sites.filter(site => isStoreOperationsTemplate(site.templateKey) && site.operationAccess.sales && site.permissions.includes("sales.read"));
}

/** 전체 메뉴판 매출: each menu's own report (its own permission check), four at a time, added up. */
export async function loadAllMenuSalesReport(sites: readonly StoreOperationsSite[], period: SalesPeriod, now = new Date()) {
  const eligible = allMenuSalesReportSites(sites);
  const entries: Array<{ site: { id: string; name: string }; report: SalesReport }> = [];
  const skipped: AllMenuSalesSkipped[] = [];
  for (let offset = 0; offset < eligible.length; offset += 4) {
    const batch = eligible.slice(offset, offset + 4);
    const results = await Promise.allSettled(batch.map(site => getSalesReport(site.menuSiteId, period, now, { menuNames: false })));
    results.forEach((result, index) => {
      const site = batch[index];
      const name = site.name || "이름 없는 메뉴판";
      if (result.status === "fulfilled") entries.push({ site: { id: site.menuSiteId, name }, report: result.value.report });
      else {
        console.warn("[sales-report] all-menu load failed", { menuSiteId: site.menuSiteId, message: result.reason instanceof Error ? result.reason.message : "unknown" });
        skipped.push({ id: site.menuSiteId, name, reason: "매출을 불러오지 못했어요" });
      }
    });
  }
  for (const site of sites) {
    if (eligible.includes(site)) continue;
    const name = site.name || "이름 없는 메뉴판";
    if (!isStoreOperationsTemplate(site.templateKey)) skipped.push({ id: site.menuSiteId, name, reason: "주문을 받지 않는 메뉴판이에요" });
    else if (!site.permissions.includes("sales.read")) skipped.push({ id: site.menuSiteId, name, reason: "매출을 볼 권한이 없어요" });
    else skipped.push({ id: site.menuSiteId, name, reason: "이 메뉴판은 아직 매출을 쓸 수 없어요" });
  }
  return { combined: combineSalesReports(entries), skipped };
}

type ExportOrderRow = {
  id: string; order_number: number | string | null; menu_table_id: string | null; service_mode: string | null; payment_method: string | null;
  total_amount: number | string; payment_completed_at: string | null; created_at: string; status: string; payment_status: string;
  cancelled_at: string | null; cancellation_reason: string | null;
};
type ExportOrderItemRow = { order_id: string; item_name_snapshot: string | null; quantity: number | string };

/**
 * 매출 엑셀의 주문 목록 시트 (2026-12-30), one row an order, by the same rules as `get_menu_sales_report`:
 * - "paid" (결제 내역): recorded as paid (manual_paid / paid), not cancelled, amount 0 or more, at the payment time — the
 *   sum is the period's 결제 완료.
 * - "other" (취소 · 미결제): cancelled orders (refunds included) and orders still unpaid, amount 0 or more, at the order
 *   time — the counts and sums are the period's 취소 주문 and 미결제.
 * No customer phone number or request text is read. Call only after `getSalesReport` has passed for the same menu
 * (it checks sales.read and the plan).
 */
export async function loadSalesExportOrders(menuSiteId: string, period: SalesPeriod, kind: "paid" | "other" = "paid"): Promise<{ orders: SalesExportOrder[]; cut: boolean }> {
  const supabase = createAdminClient();
  const rows: ExportOrderRow[] = [];
  const page = 1000;
  const at = kind === "paid" ? "payment_completed_at" : "created_at";
  let cut = false;
  for (let offset = 0; ; offset += page) {
    const base = supabase.from("menu_customer_orders")
      .select("id, order_number, menu_table_id, service_mode, payment_method, total_amount, payment_completed_at, created_at, status, payment_status, cancelled_at, cancellation_reason")
      .eq("menu_site_id", menuSiteId).gte(at, period.startIso).lt(at, period.endIso).gte("total_amount", 0);
    const filtered = kind === "paid"
      ? base.in("payment_status", ["manual_paid", "paid"]).neq("status", "cancelled")
      : base.or("status.eq.cancelled,payment_status.eq.unpaid");
    const result = await filtered.order(at, { ascending: true }).order("id", { ascending: true }).range(offset, offset + page - 1);
    if (result.error) readFailed(`export-orders-${kind}`, result.error);
    const batch = (result.data ?? []) as unknown as ExportOrderRow[];
    rows.push(...batch);
    if (batch.length < page) break;
    if (rows.length >= SALES_EXPORT_MAX_ORDERS) { cut = true; break; }
  }
  const listed = rows.slice(0, SALES_EXPORT_MAX_ORDERS);

  const tableIds = [...new Set(listed.flatMap(row => row.menu_table_id ? [row.menu_table_id] : []))];
  const labels = new Map<string, string>();
  for (let offset = 0; offset < tableIds.length; offset += 200) {
    const result = await supabase.from("menu_tables").select("id, label").eq("menu_site_id", menuSiteId).in("id", tableIds.slice(offset, offset + 200));
    if (result.error) readFailed("export-tables", result.error);
    for (const table of result.data ?? []) labels.set(table.id, table.label ?? "");
  }

  const lines = new Map<string, string[]>();
  const chunks: string[][] = [];
  for (let offset = 0; offset < listed.length; offset += 100) chunks.push(listed.slice(offset, offset + 100).map(row => row.id));
  for (let offset = 0; offset < chunks.length; offset += 4) {
    await Promise.all(chunks.slice(offset, offset + 4).map(async ids => {
      for (let from = 0; ; from += page) {
        const result = await supabase.from("menu_customer_order_items").select("order_id, item_name_snapshot, quantity")
          .eq("menu_site_id", menuSiteId).in("order_id", ids).order("order_id", { ascending: true }).order("id", { ascending: true }).range(from, from + page - 1);
        if (result.error) readFailed("export-items", result.error);
        const batch = (result.data ?? []) as unknown as ExportOrderItemRow[];
        for (const item of batch) {
          const quantity = Number(item.quantity);
          if (!(quantity >= 1)) continue;
          const known = lines.get(item.order_id) ?? [];
          known.push(`${item.item_name_snapshot?.trim() || "이름 없는 메뉴"} ${quantity}`);
          lines.set(item.order_id, known);
        }
        if (batch.length < page) break;
      }
    }));
  }

  return {
    cut,
    orders: listed.map(row => ({
      paidAt: row.payment_completed_at ?? "", createdAt: row.created_at, orderNumber: row.order_number === null ? null : Number(row.order_number),
      table: row.menu_table_id ? labels.get(row.menu_table_id) ?? "" : "", mode: row.service_mode ?? "table", method: row.payment_method ?? "other",
      amount: Number(row.total_amount) || 0, items: (lines.get(row.id) ?? []).join(", "),
      state: row.status === "cancelled" ? (row.payment_status === "refunded" ? "refunded" : "cancelled") : row.payment_status === "unpaid" ? "unpaid" : "paid",
      cancelledAt: row.cancelled_at ?? "", reason: row.cancellation_reason?.trim() ?? "",
    })),
  };
}
