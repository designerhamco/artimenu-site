import { loadOperationsFloorPlan } from "@/lib/server/operations-floor-plan-service";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import OperationLockedPage from "@/components/mypage/OperationLockedPage";
import OperationFeatureNavigation from "@/components/mypage/OperationFeatureNavigation";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { isStoreOperationsAvailable } from "@/lib/product-focus-policy";
import {
  CallManagementError,
  listCallDashboard,
} from "@/lib/server/call-management-service";
import { getStoreOperationsContext } from "@/lib/server/store-operations-context";

import CallBoard from "./CallBoard";

export const metadata: Metadata = {
  title: "호출 처리 | 아티메뉴",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function CallDashboardPage({
  params, searchParams,
}: {
  params: Promise<{ menuId: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  if (!isStoreOperationsAvailable()) redirect("/mypage?tab=menus");

  const { menuId } = await params;
  const history = (await searchParams).tab === "history";
  let data;
  let operationsContext;
  try {
    [data, operationsContext] = await Promise.all([
      listCallDashboard(menuId),
      getStoreOperationsContext(menuId),
    ]);
  } catch (error) {
    if (error instanceof MenuSiteAccessError) {
      if (error.code === "AUTH_REQUIRED") {
        redirect(`/sign-in?next=${encodeURIComponent(`/mypage/menus/${menuId}/calls`)}`);
      }
      if (error.status === 404) notFound();
      if (error.code === "MENU_SITE_PERMISSION_DENIED") {
        redirect(`/mypage/operations?site=${encodeURIComponent(menuId)}&message=permission-denied&feature=calls`);
      }
    }
    if (error instanceof CallManagementError) {
      if (error.code === "INVALID_INPUT" || error.code === "CALL_NOT_FOUND") notFound();
      if (error.code === "DASHBOARD_UNAVAILABLE") {
        return <OperationLockedPage menuId={menuId} feature="calls" />;
      }
    }
    throw error;
  }

  const selectedSite = operationsContext.sites.find((site) => site.menuSiteId === menuId) ?? null;
  if (!selectedSite?.operationAccess.calls) return <OperationLockedPage menuId={menuId} feature="calls" />;

  const floorPlan = await loadOperationsFloorPlan(menuId, "calls");

  return (
    <StoreOperationsShell sites={operationsContext.sites} selectedSite={selectedSite} activeSection="calls" look="editorial"
      tabs={<OperationFeatureNavigation menuId={menuId} feature="calls" settings={false} orderHistory={history} historyAvailable={selectedSite.operationAccess.calls} canConfigure
        count={data.calls.filter(call => call.status === "pending" || call.status === "acknowledged").length} />}>
      <CallBoard askNotifications={selectedSite.canConfigure} floorPlan={floorPlan} menuSiteId={data.menuSite.id} calls={data.calls} view={history ? "history" : "now"} />
    </StoreOperationsShell>
  );
}
