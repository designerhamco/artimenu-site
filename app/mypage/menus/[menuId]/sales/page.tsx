import type { Metadata } from "next";
import Link from "next/link";
import StoreSalesSummary, { SalesMonthNav } from "@/components/mypage/StoreSalesSummary";
import { notFound, redirect } from "next/navigation";

import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import OperationLockedPage from "@/components/mypage/OperationLockedPage";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { isStoreOperationsAvailable } from "@/lib/product-focus-policy";
import {
  getSalesSummaryDashboard,
  SalesSummaryError,
} from "@/lib/server/sales-summary-service";
import { getStoreOperationsContext } from "@/lib/server/store-operations-context";
import { resolveSalesMonth } from "@/lib/sales-month";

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
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  if (!isStoreOperationsAvailable()) redirect("/mypage?tab=menus");

  const [{ menuId }, query] = await Promise.all([params, searchParams]);
  const selection = resolveSalesMonth(Array.isArray(query.month) ? query.month[0] : query.month);
  let data;
  let operationsContext;

  try {
    [data, operationsContext] = await Promise.all([
      getSalesSummaryDashboard(menuId, selection.at),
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

  const navigation = { label: selection.label, current: selection.current,
    previousHref: selection.previousMonth ? `/mypage/menus/${menuId}/sales?month=${selection.previousMonth}` : null,
    nextHref: selection.nextMonth ? `/mypage/menus/${menuId}/sales?month=${selection.nextMonth}` : null };
  const ordersAvailable = selectedSite.operationAccess.orders;
  return <StoreOperationsShell sites={operationsContext.sites} selectedSite={selectedSite} activeSection="sales" look="editorial"
    titleMeta={<SalesMonthNav navigation={navigation} />}
    titleTools={ordersAvailable ? <Link href={`/mypage/menus/${menuId}/orders`} className="am-sl-orders">주문 내역 보기</Link> : undefined}>
    <StoreSalesSummary summary={data.summary} menuId={menuId} ordersAvailable={ordersAvailable} navigation={navigation} />
  </StoreOperationsShell>;
}
