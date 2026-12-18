import { counterDefaultView } from "@/lib/store-type";
import { readMenuOrderSettings } from "@/lib/menu-order-settings";
import OperationsViewLayout from "@/components/mypage/OperationsViewLayout";
import { countCurrentOrders } from "@/lib/server/operation-nav-counts";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { isCurrentOrder, type OrderHistorySearch } from "@/lib/order-history-query";
import { loadOperationsFloorPlan } from "@/lib/server/operations-floor-plan-service";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import OperationLockedPage from "@/components/mypage/OperationLockedPage";
import OperationFeatureNavigation from "@/components/mypage/OperationFeatureNavigation";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { isStoreOperationsAvailable } from "@/lib/product-focus-policy";
import {
  listOrderDashboard,
  listOpenOrderSettlements,
  OrderManagementError,
} from "@/lib/server/order-management-service";
import { listOrderAlimtalkDetails } from "@/lib/server/order-ready-alimtalk-service";
import { loadOrderAlimtalkStatus } from "@/lib/server/order-alimtalk-auto-service";
import AlimtalkBalanceNotice from "@/components/mypage/AlimtalkBalanceNotice";
import { getStoreOperationsContext } from "@/lib/server/store-operations-context";

import { mutateOrderAction } from "./actions";
import { updateOrderAlimtalkAction } from "./alimtalk-actions";
import OrderDashboard from "./OrderDashboard";
import { loadManualOrderCatalog, submitManualOrderAction } from "./manual-order-actions";

export const metadata: Metadata = {
  title: "카운터 | 아티메뉴",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function OrderDashboardPage({
  params, searchParams,
}: {
  params: Promise<{ menuId: string }>;
  searchParams: Promise<OrderHistorySearch>;
}) {
  if (!isStoreOperationsAvailable()) redirect("/mypage?tab=menus");

  const { menuId } = await params;
  const query=await searchParams;
  let data;
  let operationsContext;

  try {
    [data, operationsContext] = await Promise.all([
      listOrderDashboard(menuId, query, "hall", { includeTableDetail: true, includeCompletedToday: true }),
      getStoreOperationsContext(menuId),
    ]);
  } catch (error) {
    if (error instanceof MenuSiteAccessError) {
      if (error.code === "AUTH_REQUIRED") {
        redirect(`/sign-in?next=${encodeURIComponent(`/mypage/menus/${menuId}/orders`)}`);
      }
      if (error.status === 404) notFound();
      if (error.code === "MENU_SITE_PERMISSION_DENIED") {
        redirect(`/mypage/operations?site=${encodeURIComponent(menuId)}&message=permission-denied&feature=orders`);
      }
    }
    if (error instanceof OrderManagementError) {
      if (error.code === "INVALID_INPUT" || error.code === "ORDER_NOT_FOUND") notFound();
      if (error.code === "DASHBOARD_UNAVAILABLE") {
        return <OperationLockedPage menuId={menuId} feature="orders" />;
      }
    }
    throw error;
  }

  const selectedSite = operationsContext.sites.find((site) => site.menuSiteId === menuId) ?? null;
  if (!selectedSite?.operationAccess.orders) return <OperationLockedPage menuId={menuId} feature="orders" />;

  const current = data.view?.kind !== "history";
  const [floorPlan, settlementGroups, alimtalkDetails, alimtalkStatus, currentCount] = await Promise.all([
    loadOperationsFloorPlan(menuId, "orders"),
    current ? listOpenOrderSettlements(menuId) : [],
    listOrderAlimtalkDetails(menuId, data.orders.map(order => order.id)),
    current ? loadOrderAlimtalkStatus(menuId).catch(() => null) : null,
    current ? undefined : countCurrentOrders(menuId),
  ]);

  // 자동 발송 with an empty wallet (renewal C step 4-4): a finished order that never got its message says why.
  const balanceBlocked = Boolean(alimtalkStatus?.auto && alimtalkStatus.connected && alimtalkStatus.balance?.insufficient);
  const orders = data.orders.map(order => {
    const alimtalk = alimtalkDetails?.get(order.id);
    return { ...order, alimtalk: alimtalk && balanceBlocked && !alimtalk.attempt && alimtalk.maskedPhone && order.status === "ready"
      ? { ...alimtalk, blocked: "balance" as const } : alimtalk };
  });

  return (
    <StoreOperationsShell sites={operationsContext.sites} selectedSite={selectedSite} activeSection="orders" canvas="muted" look="editorial"
      title="카운터"
      tabs={<OperationFeatureNavigation menuId={menuId} feature="orders" settings={false} orderHistory={!current} historyAvailable={selectedSite.operationAccess.orders} canConfigure={selectedSite.isOwner} canManageDevices={selectedSite.tableSetupAvailable && selectedSite.permissions.includes("table.manage")}
        count={current ? orders.filter(isCurrentOrder).length : currentCount} />}>
      <OperationsViewLayout title="카운터" selectable={false} help={<InfoTooltip label="카운터 안내"><p>ArtiMenu는 이 후불 흐름에서 카드 승인을 수행하지 않아요.</p><p>조리 상태는 주방 대시보드와 함께 갱신돼요. 테이블·키오스크를 선택하면 전체 주문과 처리 상태를 확인할 수 있어요.</p></InfoTooltip>}>

        <AlimtalkBalanceNotice status={alimtalkStatus} menuId={menuId} canCharge={selectedSite.isOwner} />
        <OrderDashboard askNotifications={selectedSite.canConfigure} floorPlan={floorPlan} menuSiteId={data.menuSite.id} menuSiteName={data.menuSite.name} orders={orders} alimtalkAction={current && alimtalkDetails.size && data.permissions.canManage ? updateOrderAlimtalkAction.bind(null, menuId) : undefined} view={data.view} permissions={data.permissions}
          acceptReminderMinutes={data.autoAccept ? 0 : data.acceptReminderMinutes} autoAccept={data.autoAccept} initialView={counterDefaultView(readMenuOrderSettings(data.settings).storeType) === "list" ? "list" : undefined} storeType={readMenuOrderSettings(data.settings).storeType} initialStage={query.stage === "unpaid" ? "unpaid" : undefined}
          settlementGroups={settlementGroups} settlementAction={mutateOrderAction}
          moveAction={data.permissions.canManage ? mutateOrderAction : undefined}
          manualOrderActions={data.permissions.canManage && data.view?.kind !== "history" ? {
            load: loadManualOrderCatalog.bind(null, menuId),
            submit: submitManualOrderAction.bind(null, menuId),
          } : undefined} />
      </OperationsViewLayout>
    </StoreOperationsShell>
  );
}
