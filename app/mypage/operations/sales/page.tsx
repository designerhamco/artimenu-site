import type { Metadata } from "next";
import { redirect } from "next/navigation";
import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import StoreSalesReport from "@/components/mypage/StoreSalesReport";
import SalesPrintSheet from "@/components/mypage/SalesPrintSheet";
import { SalesExportTools, SalesPeriodBar } from "@/components/mypage/SalesReportParts";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { isStoreOperationsAvailable } from "@/lib/product-focus-policy";
import { resolveSalesPeriod, salesDateLimits, salesQuickRanges } from "@/lib/sales-period";
import { allMenuSalesReportSites, loadAllMenuSalesReport } from "@/lib/server/sales-report-service";
import { getStoreOperationsContext } from "@/lib/server/store-operations-context";

export const metadata: Metadata = { title: "전체 메뉴판 매출 | 아티메뉴", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * 전체 메뉴판 매출 (2026-12-17, canvas RestE2 04; periods 2026-12-30): the chosen period of every menu whose sales this
 * person may read, added up, with one row per store. Each menu is read through its own 매출 permission check.
 */
export default async function AllMenuSalesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!isStoreOperationsAvailable()) redirect("/mypage?tab=menus");
  const query = await searchParams;
  const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
  const now = new Date();
  const period = resolveSalesPeriod({ period: first(query.period), date: first(query.date), month: first(query.month), from: first(query.from), to: first(query.to) }, now);
  const { sites } = await getStoreOperationsContext().catch((error: unknown) => {
    if (error instanceof MenuSiteAccessError && error.code === "AUTH_REQUIRED") redirect(`/sign-in?next=${encodeURIComponent("/mypage/operations/sales")}`);
    throw error;
  });
  if (!allMenuSalesReportSites(sites).length) redirect("/mypage/operations?site=all");
  const { combined, skipped } = await loadAllMenuSalesReport(sites, period, now);
  const basePath = "/mypage/operations/sales";
  const hourNow = period.kind === "day" && period.current ? new Date(now.getTime() + 9 * 60 * 60 * 1000).getUTCHours() : null;
  return <StoreOperationsShell sites={sites} selectedSite={null} allMenus activeSection="sales" canvas="muted" look="editorial"
    titleMeta={<SalesPeriodBar key={period.query} basePath={basePath} kind={period.kind} label={period.label} sub={period.sub} previousQuery={period.previousQuery} nextQuery={period.nextQuery}
      from={period.from} to={period.to} limits={salesDateLimits(now)} quick={salesQuickRanges(now)} />}
    titleTools={combined ? <SalesExportTools exportHref={`/api/sales/export?site=all&${period.query}`}>
      <SalesPrintSheet report={combined.report} period={period} name="전체 메뉴판" now={now} hourNow={hourNow} scope={{ stores: combined.stores, skipped }} />
    </SalesExportTools> : undefined}>
    {combined ? <StoreSalesReport report={combined.report} period={period} basePath={basePath} ordersAvailable={false} hourNow={hourNow}
      scope={{ stores: combined.stores, skipped }} />
      : <p className="am-sl-none" role="alert">메뉴판 매출을 불러오지 못했어요. 새로고침해 주세요.</p>}
  </StoreOperationsShell>;
}
