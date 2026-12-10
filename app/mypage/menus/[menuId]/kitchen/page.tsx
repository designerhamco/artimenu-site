import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import OperationsViewLayout from "@/components/mypage/OperationsViewLayout";
import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import OperationLockedPage from "@/components/mypage/OperationLockedPage";
import { floorMemberships } from "@/lib/menu-floor-plan";
import { loadOperationsFloorPlan } from "@/lib/server/operations-floor-plan-service";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { isStoreOperationsAvailable } from "@/lib/product-focus-policy";
import { listKitchenDashboard, OrderManagementError } from "@/lib/server/order-management-service";
import { getStoreOperationsContext } from "@/lib/server/store-operations-context";
import { loadManualOrderCatalog, submitManualOrderAction } from "../orders/manual-order-actions";
import KitchenDashboard from "./KitchenDashboard";

export const metadata: Metadata = {
  title: "주방 대시보드 | 아티메뉴",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function KitchenDashboardPage({ params }: {
  params: Promise<{ menuId: string }>;
}) {
  if (!isStoreOperationsAvailable()) redirect("/mypage?tab=menus");

  const { menuId } = await params;
  const operationsHref = `/mypage/operations?site=${encodeURIComponent(menuId)}`;
  let data, floor, operationsContext;
  try {
    [data, floor, operationsContext] = await Promise.all([
      listKitchenDashboard(menuId),
      loadOperationsFloorPlan(menuId, "orders"),
      getStoreOperationsContext(menuId),
    ]);
  } catch (error) {
    if (error instanceof MenuSiteAccessError) {
      if (error.code === "AUTH_REQUIRED") {
        redirect(`/sign-in?next=${encodeURIComponent(`/mypage/menus/${menuId}/kitchen`)}`);
      }
      if (error.status === 404) notFound();
      if (error.code === "MENU_SITE_PERMISSION_DENIED") {
        redirect(`${operationsHref}&message=permission-denied&feature=orders`);
      }
    }
    if (error instanceof OrderManagementError) {
      if (error.code === "INVALID_INPUT") notFound();
      if (error.code === "DASHBOARD_UNAVAILABLE") return <OperationLockedPage menuId={menuId} feature="kitchen" />;
    }
    throw error;
  }

  const { sites } = operationsContext;
  const selectedSite = sites.find(site => site.menuSiteId === menuId);
  if (!selectedSite?.operationAccess.orders) return <OperationLockedPage menuId={menuId} feature="kitchen" />;


  return (
    <StoreOperationsShell sites={sites} selectedSite={selectedSite} activeSection="kitchen">
      <OperationsViewLayout title="주방 대시보드" selectable={false}>
        <KitchenDashboard key={menuId} menuSiteId={menuId} menuSiteName={data.menuSiteName} orders={data.orders} canManage={data.canManage} canCancel={data.canCancel} canRefund={data.canRefund}
          manualOrder={data.canTakeOrders ? {
            actions: { load: loadManualOrderCatalog.bind(null, menuId), submit: submitManualOrderAction.bind(null, menuId) },
            points: floor.points.filter(point => point.status === "active").map(point => {
              const roomId = floorMemberships(floor.document).find(member => member.pointId === point.id)?.roomId;
              const roomName = floor.document.rooms.find(room => room.id === roomId)?.name;
              return { id: point.id, label: roomName ? `${roomName} · ${point.label}` : point.label };
            }),
            canPayNow: data.canPayNow,
          } : undefined}
          rooms={floor.document.rooms}
          roomIdByTable={Object.fromEntries(floorMemberships(floor.document).map(({ pointId, roomId }) => [pointId, roomId]))} />
      </OperationsViewLayout>
    </StoreOperationsShell>
  );
}
