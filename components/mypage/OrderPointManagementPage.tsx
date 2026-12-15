import {SectionHeader} from "@/app/components/ui/section-header";
import { loadOrderPointDeviceSettings } from "@/lib/server/order-point-device-settings";
import { syncTerminalReception } from "@/lib/server/table-terminal-service";
import { clearReceptionWithoutReceivingPoints } from "@/lib/server/menu-order-settings-service";
import { notFound, redirect } from "next/navigation";

import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { isStoreOperationsAvailable } from "@/lib/product-focus-policy";
import { listMenuTables } from "@/lib/server/menu-table-management-service";
import { MenuTableManagementError } from "@/lib/server/menu-table-management-service";
import { getStoreOperationsContext } from "@/lib/server/store-operations-context";
import { loadMenuFloorPlan } from "@/lib/server/menu-floor-plan-service";
import { retainRegisteredFloorPoints } from "@/lib/menu-floor-plan";
import { archiveFloorPointsAction, removeFloorRoomAction, saveFloorPlanAction } from "@/app/mypage/menus/[menuId]/tables/floor-plan-actions";
import MenuTableManager from "@/app/mypage/menus/[menuId]/tables/MenuTableManager";
import { getConfiguredPublicMenuOrigin } from "@/lib/menu-url";
import { ContentPanel } from "@/app/components/ui/content-panel";
import type { OrderPointKind } from "@/lib/order-point-policy";

export default async function OrderPointManagementPage({ params, kind = "table" }: { params: Promise<{ menuId: string }>; kind?: OrderPointKind }) {
  const section = "tables";
  const noun = "테이블·키오스크";
  if (!isStoreOperationsAvailable()) redirect("/mypage?tab=menus");
  const { menuId } = await params;
  if (kind === "kiosk") redirect(`/mypage/menus/${menuId}/tables`);
  const operationsContext = await getStoreOperationsContext(menuId).catch((error: unknown) => {
    if (error instanceof MenuSiteAccessError && error.code === "AUTH_REQUIRED") {
      redirect(`/sign-in?next=${encodeURIComponent(`/mypage/menus/${menuId}/${section}`)}`);
    }
    throw error;
  });
  const selectedSite = operationsContext.sites.find((site) => site.menuSiteId === menuId) ?? null;
  if (!selectedSite || !selectedSite.permissions.includes("table.manage")) redirect("/mypage/operations");
  let data = null;
  // Tablet order/call stay on only where a tablet is connected; done before reading the tables so they show the truth.
  // No table in use: the saved 주문 받기 goes off first, so the board is not locked with nothing to register (2026-12-14).
  if (selectedSite.receivingReady?.orders === false || selectedSite.receivingReady?.calls === false) {
    const ready = await clearReceptionWithoutReceivingPoints(menuId).catch(() => null);
    if (ready) selectedSite.receivingReady = ready;
  }
  const terminalSync = selectedSite.tableSetupAvailable ? await syncTerminalReception(menuId).catch(() => null) : null;
  try {
    if (selectedSite.tableSetupAvailable) data = await listMenuTables(menuId, { includeArchived: true });
  } catch (error) {
    if (error instanceof MenuSiteAccessError) {
      if (error.code === "AUTH_REQUIRED") redirect(`/sign-in?next=${encodeURIComponent(`/mypage/menus/${menuId}/${section}`)}`);
      if (error.status === 404) notFound();
      if (error.code === "MENU_SITE_PERMISSION_DENIED") {
        redirect(`/mypage/operations?site=${encodeURIComponent(menuId)}&message=permission-denied&feature=${section}`);
      }
    }
    if (error instanceof MenuTableManagementError) {
      if (error.code === "INVALID_INPUT") notFound();
      if (error.code === "MENU_SITE_UNAVAILABLE") redirect(`/mypage/operations?site=${encodeURIComponent(menuId)}`);
    }
    throw error;
  }

  const floorPlan = data ? await loadMenuFloorPlan(menuId) : null;
  if (floorPlan && data) floorPlan.document = retainRegisteredFloorPoints(floorPlan.document, data.tables);
  const deviceState = data?.tables.length ? await loadOrderPointDeviceSettings(menuId) : null;
  const connectionState = { available: deviceState?.connectionsAvailable ?? true, connections: deviceState?.connections.map(({ tableId, device }) => ({ tableId, device })) ?? [], lost: terminalSync?.lost.map(point => point.id) ?? [] };
  return (
    <StoreOperationsShell sites={operationsContext.sites} selectedSite={selectedSite} activeSection={section} canvas="muted" look="editorial">
      <div className="site-stack-content">
        {data ? (
          <MenuTableManager key={menuId} menuSiteId={data.menuSite.id} tables={data.tables.map(({ id, label, status, kind, policy, policyAvailable }) => ({ id, label, status, kind, policy, policyAvailable }))}
            orderEnabled={data.orderEnabled} archivePointsAction={archiveFloorPointsAction.bind(null, menuId)}
            removeFloorRoomAction={removeFloorRoomAction.bind(null,menuId)} saveFloorPlanAction={saveFloorPlanAction.bind(null, menuId)} floorPlan={floorPlan ?? undefined} archivedTables={data.archivedTables} pointSettingsAvailable={data.pointSettingsAvailable} canDelete={selectedSite.isOwner} canConfigure={selectedSite.isOwner} published={data.menuSite.status === "published"} deviceSetup={deviceState} connectionState={connectionState}
            qr={selectedSite.canManageQr ? { menuSlug: data.menuSite.slug, menuName: data.menuSite.name, publicBaseUrl: getConfiguredPublicMenuOrigin(), published: data.menuSite.status === "published",
              tables: Object.fromEntries(data.tables.filter(table => (table.kind ?? "table") !== "kiosk").map(table => [table.id, { qrPath: table.qrPath, tokenRotatedAt: table.tokenRotatedAt, status: table.status }])) } : undefined} />
        ) : (
          <div className="site-stack-content">
        <SectionHeader titleHidden title={`${noun} 관리`}/>
          <ContentPanel>
            <div className="site-stack-title">
            <h3 className="type-subsection-title">{noun} 관리를 사용할 수 없어요</h3>
            <p className="type-body-sm site-copy-muted">{noun} 관리는 유효한 베이직·다이닝 이용권에서 사용할 수 있어요. 이용권이 유효한데도 이 안내가 보이면 잠시 후 다시 시도해 주세요.</p>
            </div>
          </ContentPanel>
          </div>
        )}
      </div>
    </StoreOperationsShell>
  );
}
