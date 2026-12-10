import OperationsViewLayout from "@/components/mypage/OperationsViewLayout";
import InfoTooltip from "@/components/ui/InfoTooltip";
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

import CallDashboard from "./CallDashboard";

export const metadata: Metadata = {
  title: "호출관리 | 아티메뉴",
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
    <StoreOperationsShell sites={operationsContext.sites} selectedSite={selectedSite} activeSection="calls"
      tabs={<OperationFeatureNavigation menuId={menuId} feature="calls" settings={false} orderHistory={history} historyAvailable={selectedSite.operationAccess.calls} canConfigure
        count={history ? undefined : data.calls.filter(call => call.status === "pending" || call.status === "acknowledged").length} />}>
      <OperationsViewLayout title="호출 관리" selectable={false} help={<InfoTooltip label="호출 관리 안내"><p>최근 100건을 최신 호출부터 표시하며 15초마다 갱신합니다. 위에는 처리할 호출이, 아래에는 호출 내역이 보이며 룸을 고르면 그 룸의 호출만 보여요.</p></InfoTooltip>}>
        <CallDashboard askNotifications={selectedSite.canConfigure} floorPlan={floorPlan} menuSiteId={data.menuSite.id} calls={data.calls} view={history ? "history" : "now"} />
      </OperationsViewLayout>
    </StoreOperationsShell>
  );
}
