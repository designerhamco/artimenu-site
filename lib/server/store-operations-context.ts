import "server-only";

import { isOrderDashboardRuntimeEnabledForSite } from "@/lib/order-dashboard-runtime";
import { isCallRuntimeEnabledForSite } from "@/lib/call-runtime";
import {
  getStoreOperationAccess,
  canConfigureStoreOperationsSite,
  isCurrentPickupQueueOperationsSite,
  isCurrentSmartCallOperationsSite,
  isStoreOperationsTemplate,
  isCurrentStoreOperationsMenu,
  isPickupQueueSite,
  type StoreOperationAccess,
} from "@/lib/operations-dashboard";
import {
  getAccessibleMenuSiteList,
  getMenuSiteAccessStatesForMenuSites,
  type AccessibleMenuSiteListItem,
} from "@/lib/server/menu-site-access-service";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadReceivingReadiness } from "./order-point-receiving";
import { isTableManagementRuntimeEnabledForSite } from "@/lib/table-management-runtime";
import { isPickupQueueRuntimeEnabledForSite } from "@/lib/pickup-queue-runtime";
import { serviceTierAllows, type ServiceTier, type ServiceTierFeature } from "@/lib/service-tiers";

export type StoreOperationsSite = AccessibleMenuSiteListItem & {
  operationAccess: StoreOperationAccess;
  canConfigure: boolean;
  canManageQr: boolean;
  tableSetupAvailable: boolean;
  activeTablesReady: boolean | null;
  /** Whether at least one table/kiosk takes orders / calls now (QR switch, or tablet switch with a tablet connected). Null = unknown. */
  receivingReady: { orders: boolean | null; calls: boolean | null };
  /** 베이직·다이닝 사업자 메뉴판의 지금 이용 범위. 디스플레이·체험은 null. */
  serviceTier: ServiceTier | null;
};

export type StoreOperationsContext = {
  sites: StoreOperationsSite[];
  selectedSite: StoreOperationsSite | null;
};

export async function getStoreOperationsContext(
  requestedMenuSiteId?: string | null,
): Promise<StoreOperationsContext> {
  const accessibleMenuSites = await getAccessibleMenuSiteList();
  const candidates = accessibleMenuSites.filter(
    (site) => isStoreOperationsTemplate(site.templateKey) || isPickupQueueSite(site.templateKey) || site.permissions.includes("qr.manage"),
  );
  const lifecycleStateByMenuSiteId = await getMenuSiteAccessStatesForMenuSites({
    menuSiteIds: candidates.map((site) => site.menuSiteId),
  });

  const sites = candidates.flatMap((site): StoreOperationsSite[] => {
    const lifecycle = lifecycleStateByMenuSiteId.get(site.menuSiteId) ?? null;
    if (!lifecycle || !isCurrentStoreOperationsMenu({ status: site.status, lifecycleState: lifecycle.lifecycleState, canPreview: lifecycle.canPreview })) return [];
    const orderDashboardEnabled = isOrderDashboardRuntimeEnabledForSite(site.menuSiteId);
    const tableManagementEnabled = isTableManagementRuntimeEnabledForSite(site.menuSiteId);
    const callManagementEnabled = isCallRuntimeEnabledForSite(site.menuSiteId);
    const pickupQueueEnabled = isPickupQueueRuntimeEnabledForSite(site.menuSiteId);

    const canConfigure = canConfigureStoreOperationsSite(site);
    const serviceTier = lifecycle.planType === "business_basic" ? lifecycle.serviceTier ?? "operations" : null;
    // 이용 범위(2026-12-10): 테이블·호출은 ②, 주문·주방·매출은 ③부터. 대기번호(직접 입력)는 범위와 상관없다.
    const tierAllows = (feature: ServiceTierFeature) => !serviceTier || serviceTierAllows(serviceTier, feature);
    const canManageQr = Boolean(lifecycle?.canPreview && site.permissions.includes("qr.manage"));
    // Reception requires publication; management of existing orders/calls does not.
    const historyEligible = isStoreOperationsTemplate(site.templateKey) && lifecycle.planType === "business_basic"
      && lifecycle.canEdit && lifecycle.canUseWriteActions && (
        (orderDashboardEnabled && (site.permissions.includes("order.read") || site.permissions.includes("sales.read")))
        || (callManagementEnabled && site.permissions.includes("call.manage"))
        || (tableManagementEnabled && site.permissions.includes("table.manage"))
      );
    // 대기번호 is open to Display plans too (2026-12-07); orders, calls and tables stay business_basic.
    const pickupPlan = lifecycle.planType === "business_basic" || lifecycle.planType === "business_display";
    const liveEligible = Boolean(lifecycle && ((lifecycle.planType === "business_basic"
      && isCurrentSmartCallOperationsSite({
        accessRole: site.accessRole,
        templateKey: site.templateKey,
        menuSiteStatus: site.status,
        lifecycleState: lifecycle.lifecycleState,
        lifecycleReason: lifecycle.reason,
        canPreview: lifecycle.canPreview,
        orderDashboardEnabled,
        tableManagementEnabled,
        callManagementEnabled,
        pickupQueueEnabled,
        permissions: site.permissions,
      })) || (pickupPlan && isCurrentPickupQueueOperationsSite({
        accessRole: site.accessRole,
        templateKey: site.templateKey,
        menuSiteStatus: site.status,
        lifecycleState: lifecycle.lifecycleState,
        lifecycleReason: lifecycle.reason,
        canPreview: lifecycle.canPreview,
        orderDashboardEnabled,
        tableManagementEnabled,
        callManagementEnabled,
        pickupQueueEnabled,
        permissions: site.permissions,
      }))));
    if (!liveEligible && !historyEligible && !canConfigure && !canManageQr) {
      return [];
    }

    return [{
      ...site,
      canConfigure,
      canManageQr,
      serviceTier,
      tableSetupAvailable: isStoreOperationsTemplate(site.templateKey) && tableManagementEnabled && tierAllows("tables")
        && lifecycle.planType === "business_basic" && lifecycle.canEdit && lifecycle.canUseWriteActions
        && (site.isOwner || site.permissions.some(permission => ["table.manage", "order.read", "call.manage"].includes(permission))),
      activeTablesReady: false,
      receivingReady: { orders: false, calls: false },
      operationAccess: liveEligible || historyEligible ? getStoreOperationAccess({
        accessRole: site.accessRole,
        templateKey: site.templateKey,
        orderDashboardEnabled: orderDashboardEnabled && tierAllows("orders"),
        tableManagementEnabled: tableManagementEnabled && tierAllows("tables"),
        callManagementEnabled: callManagementEnabled && tierAllows("calls"),
        pickupQueueEnabled,
        permissions: site.permissions,
      }) : { orders: false, calls: false, tables: false, sales: false, pickup: false },
    }];
  });

  // Only authenticated, paid supported sites with enabled table runtime reach this query.
  // Return readiness only; staff without table.manage never receive table identifiers or QR paths.
  const tableSites = sites.filter(site => site.tableSetupAvailable);
  if (tableSites.length > 0) {
    const { data, error } = await createAdminClient().from("menu_tables")
      .select("menu_site_id")
      .in("menu_site_id", tableSites.map((site) => site.menuSiteId))
      .eq("status", "active").neq("point_kind", "counter");
    if (error) console.warn("[store-operations] table readiness unavailable");
    const activeTableMenuSiteIds = new Set((data ?? []).map((table) => table.menu_site_id));
    const receiving = await loadReceivingReadiness(tableSites.map(site => site.menuSiteId));
    for (const site of tableSites) {
      site.activeTablesReady = error ? null : activeTableMenuSiteIds.has(site.menuSiteId);
      const ready = receiving?.get(site.menuSiteId);
      site.receivingReady = { orders: ready ? ready.orders : null, calls: ready ? ready.calls : null };
    }
  }

  // 주문 · 호출 받는 메뉴판(베이직 · 다이닝) first, Display (픽업 번호만) after (2026-12-14, OpsNav), so the default is one that takes orders.
  const ordered = [...sites.filter(site => isStoreOperationsTemplate(site.templateKey)), ...sites.filter(site => !isStoreOperationsTemplate(site.templateKey))];
  return {
    sites: ordered,
    selectedSite: ordered.find((site) => site.menuSiteId === requestedMenuSiteId) ?? ordered[0] ?? null,
  };
}
