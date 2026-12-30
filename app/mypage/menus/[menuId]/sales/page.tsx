import type { Metadata } from "next";
import StoreSalesReport from "@/components/mypage/StoreSalesReport";
import SalesPrintSheet from "@/components/mypage/SalesPrintSheet";
import { SalesExportTools, SalesPeriodBar } from "@/components/mypage/SalesReportParts";
import { notFound, redirect } from "next/navigation";

import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import OperationLockedPage from "@/components/mypage/OperationLockedPage";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { isStoreOperationsAvailable } from "@/lib/product-focus-policy";
import { getSalesReport } from "@/lib/server/sales-report-service";
import { SalesSummaryError } from "@/lib/server/sales-summary-service";
import { getStoreOperationsContext } from "@/lib/server/store-operations-context";
import { resolveSalesPeriod, salesDateLimits, salesQuickRanges, type SalesPeriodQuery } from "@/lib/sales-period";

export const metadata: Metadata = {
  title: "매출 | 아티메뉴",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function SalesSummaryPage({
  params, searchParams,
}: {
  params: Promise<{ menuId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!isStoreOperationsAvailable()) redirect("/mypage?tab=menus");

  const [{ menuId }, query] = await Promise.all([params, searchParams]);
  const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
  const now = new Date();
  const periodQuery: SalesPeriodQuery = { period: first(query.period), date: first(query.date), month: first(query.month), from: first(query.from), to: first(query.to) };
  const period = resolveSalesPeriod(periodQuery, now);
  let data;
  let operationsContext;

  try {
    [data, operationsContext] = await Promise.all([
      getSalesReport(menuId, period, now),
      getStoreOperationsContext(menuId),
    ]);
  } catch (error) {
    if (error instanceof MenuSiteAccessError) {
      if (error.code === "AUTH_REQUIRED") {
        redirect(`/sign-in?next=${encodeURIComponent(`/mypage/menus/${menuId}/sales`)}`);
      }
      if (error.status === 404) notFound();
      if (error.code === "MENU_SITE_PERMISSION_DENIED") {
        redirect(`/mypage/operations?site=${encodeURIComponent(menuId)}&message=permission-denied&feature=sales`);
      }
    }
    if (error instanceof SalesSummaryError) {
      if (error.code === "INVALID_INPUT" || error.code === "MENU_SITE_NOT_FOUND") notFound();
      if (error.code === "DASHBOARD_UNAVAILABLE") {
        return <OperationLockedPage menuId={menuId} feature="sales" />;
      }
    }
    throw error;
  }

  const selectedSite = operationsContext.sites.find((site) => site.menuSiteId === menuId) ?? null;
  if (!selectedSite?.operationAccess.sales) return <OperationLockedPage menuId={menuId} feature="sales" />;

  const basePath = `/mypage/menus/${menuId}/sales`;
  const ordersAvailable = selectedSite.operationAccess.orders;
  const hourNow = period.kind === "day" && period.current ? new Date(now.getTime() + 9 * 60 * 60 * 1000).getUTCHours() : null;
  return <StoreOperationsShell sites={operationsContext.sites} selectedSite={selectedSite} activeSection="sales" look="editorial"
    titleMeta={<SalesPeriodBar key={period.query} basePath={basePath} kind={period.kind} label={period.label} sub={period.sub} previousQuery={period.previousQuery} nextQuery={period.nextQuery}
      from={period.from} to={period.to} limits={salesDateLimits(now)} quick={salesQuickRanges(now)} />}
    titleTools={<SalesExportTools exportHref={`/api/sales/export?site=${encodeURIComponent(menuId)}&${period.query}`} ordersHref={ordersAvailable ? `/mypage/menus/${menuId}/orders` : undefined}>
      <SalesPrintSheet report={data.report} period={period} name={data.menuSite.name?.trim() || selectedSite.name || "메뉴판"} now={now} hourNow={hourNow} />
    </SalesExportTools>}>
    <StoreSalesReport report={data.report} period={period} basePath={basePath} menuId={menuId} ordersAvailable={ordersAvailable} hourNow={hourNow} />
  </StoreOperationsShell>;
}
