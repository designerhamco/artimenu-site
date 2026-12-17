import type { Metadata } from "next";
import { redirect } from "next/navigation";
import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import StoreSalesSummary, { SalesMonthNav } from "@/components/mypage/StoreSalesSummary";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { isStoreOperationsAvailable } from "@/lib/product-focus-policy";
import { allMenuSalesSites, loadAllMenuSales } from "@/lib/server/all-menu-sales-service";
import { getStoreOperationsContext } from "@/lib/server/store-operations-context";
import { resolveSalesMonth } from "@/lib/sales-month";

export const metadata: Metadata = { title: "전체 메뉴판 매출 | 아티메뉴", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * 전체 메뉴판 매출 (2026-12-17, canvas RestE2 04; user: "요약 · 매출 두 가지만"): the month of every menu whose sales
 * this person may read, added up, with one row per store. Each menu is read through its own 매출 permission check.
 */
export default async function AllMenuSalesPage({ searchParams }: { searchParams: Promise<{ month?: string | string[] }> }) {
  if (!isStoreOperationsAvailable()) redirect("/mypage?tab=menus");
  const query = await searchParams;
  const monthValue = Array.isArray(query.month) ? query.month[0] : query.month;
  const selection = resolveSalesMonth(monthValue);
  const { sites } = await getStoreOperationsContext().catch((error: unknown) => {
    if (error instanceof MenuSiteAccessError && error.code === "AUTH_REQUIRED") redirect(`/sign-in?next=${encodeURIComponent("/mypage/operations/sales")}`);
    throw error;
  });
  if (!allMenuSalesSites(sites).length) redirect("/mypage/operations?site=all");
  const { combined, skipped } = await loadAllMenuSales(sites, selection.at);
  // The chosen month for the stores' own 매출 links (the current month needs none).
  const month = selection.current ? null : selection.at.toISOString().slice(0, 7);
  const navigation = {
    label: selection.label, current: selection.current,
    previousHref: selection.previousMonth ? `/mypage/operations/sales?month=${selection.previousMonth}` : null,
    nextHref: selection.nextMonth ? `/mypage/operations/sales?month=${selection.nextMonth}` : null,
  };
  return <StoreOperationsShell sites={sites} selectedSite={null} allMenus activeSection="sales" canvas="muted" look="editorial"
    titleMeta={<SalesMonthNav navigation={navigation} />}>
    {combined ? <StoreSalesSummary summary={combined.summary} ordersAvailable={false} navigation={navigation}
      scope={{ stores: combined.stores, skipped, month }} />
      : <p className="am-sl-none" role="alert">메뉴판 매출을 불러오지 못했어요. 새로고침해 주세요.</p>}
  </StoreOperationsShell>;
}
