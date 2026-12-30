import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { isStoreOperationsAvailable } from "@/lib/product-focus-policy";
import { buildSalesExportSheets, salesExportFileName } from "@/lib/sales-export";
import { resolveSalesPeriod } from "@/lib/sales-period";
import { allMenuSalesReportSites, getSalesReport, loadAllMenuSalesReport, loadSalesExportOrders } from "@/lib/server/sales-report-service";
import { SalesSummaryError } from "@/lib/server/sales-summary-service";
import { getStoreOperationsContext } from "@/lib/server/store-operations-context";
import { createXlsx } from "@/lib/xlsx-lite";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fail = (message: string, status: number) => Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });

/**
 * 매출 엑셀 내려받기 (2026-12-30): the chosen period of one menu (`site={id}`) or of 전체 메뉴판 (`site=all`) as an
 * .xlsx file. Read through the same services as the 매출 pages, so the same sign-in, `sales.read` permission and plan
 * gate apply again here, and the file holds the same numbers as the screen.
 */
export async function GET(request: Request) {
  if (!isStoreOperationsAvailable()) return fail("매출을 쓸 수 없어요.", 404);
  const { searchParams } = new URL(request.url);
  const site = searchParams.get("site")?.trim() ?? "";
  if (!site) return fail("메뉴판을 골라 주세요.", 400);
  const now = new Date();
  const period = resolveSalesPeriod({
    period: searchParams.get("period") ?? undefined, date: searchParams.get("date") ?? undefined, month: searchParams.get("month") ?? undefined,
    from: searchParams.get("from") ?? undefined, to: searchParams.get("to") ?? undefined,
  }, now);

  try {
    let name: string;
    let sheets;
    if (site === "all") {
      const { sites } = await getStoreOperationsContext();
      if (!allMenuSalesReportSites(sites).length) return fail("매출을 볼 수 있는 메뉴판이 없어요.", 403);
      const { combined, skipped } = await loadAllMenuSalesReport(sites, period, now);
      if (!combined) return fail("메뉴판 매출을 불러오지 못했어요. 잠시 뒤 다시 해 주세요.", 500);
      name = "전체 메뉴판";
      // Only the menus whose report was read (each passed its own sales.read and plan check), one after another.
      const rows = [], otherRows = [];
      let cut = false, otherCut = false;
      for (const store of combined.stores) {
        const [listed, others] = await Promise.all([loadSalesExportOrders(store.id, period, "paid"), loadSalesExportOrders(store.id, period, "other")]);
        rows.push(...listed.orders.map(order => ({ ...order, store: store.name })));
        otherRows.push(...others.orders.map(order => ({ ...order, store: store.name })));
        cut ||= listed.cut;
        otherCut ||= others.cut;
      }
      rows.sort((left, right) => left.paidAt.localeCompare(right.paidAt));
      otherRows.sort((left, right) => left.createdAt.localeCompare(right.createdAt));
      sheets = buildSalesExportSheets({ report: combined.report, period, name, now, scope: { stores: combined.stores, skipped }, orders: { rows, cut }, others: { rows: otherRows, cut: otherCut } });
    } else {
      const data = await getSalesReport(site, period, now);
      name = data.menuSite.name?.trim() || "메뉴판";
      const [listed, others] = await Promise.all([loadSalesExportOrders(data.menuSite.id, period, "paid"), loadSalesExportOrders(data.menuSite.id, period, "other")]);
      sheets = buildSalesExportSheets({ report: data.report, period, name, now, orders: { rows: listed.orders, cut: listed.cut }, others: { rows: others.orders, cut: others.cut } });
    }
    const bytes = createXlsx(sheets, now);
    const fileName = salesExportFileName(name, period);
    return new Response(bytes as BodyInit, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="sales.xlsx"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (error) {
    if (error instanceof MenuSiteAccessError) {
      if (error.code === "AUTH_REQUIRED") return fail("로그인한 뒤 다시 해 주세요.", 401);
      if (error.status === 404) return fail("메뉴판을 찾을 수 없어요.", 404);
      return fail("매출을 볼 권한이 없어요.", 403);
    }
    if (error instanceof SalesSummaryError) {
      if (error.code === "INVALID_INPUT" || error.code === "MENU_SITE_NOT_FOUND") return fail("메뉴판을 찾을 수 없어요.", 404);
      if (error.code === "DASHBOARD_UNAVAILABLE") return fail("이 메뉴판은 아직 매출을 쓸 수 없어요.", 403);
    }
    console.warn("[sales-export] failed", { message: error instanceof Error ? error.message : "unknown" });
    return fail("엑셀 파일을 만들지 못했어요. 잠시 뒤 다시 해 주세요.", 500);
  }
}
