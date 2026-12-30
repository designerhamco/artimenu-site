import "server-only";

import { isStoreOperationsTemplate } from "@/lib/operations-dashboard";
import { isOrderDashboardRuntimeEnabledForSite } from "@/lib/order-dashboard-runtime";
import { normalizeOrderManagementId, OrderManagementInputError } from "@/lib/order-management";
import type { SalesPeriod } from "@/lib/sales-period";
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
