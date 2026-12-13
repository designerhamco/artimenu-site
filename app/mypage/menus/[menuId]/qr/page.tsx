import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import RepresentativeQrCard from "@/components/mypage/RepresentativeQrCard";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { isStoreOperationsAvailable } from "@/lib/product-focus-policy";
import { getMenuQrManagementPageData } from "@/lib/server/menu-qr-management-service";
import { MenuTableManagementError } from "@/lib/server/menu-table-management-service";
import { getStoreOperationsContext } from "@/lib/server/store-operations-context";
import MenuTableQrManager from "./MenuTableQrManager";

export const metadata: Metadata = {
  title: "QR 관리 | 아티메뉴",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function MenuQrManagementPage({ params }: { params: Promise<{ menuId: string }> }) {
  if (!isStoreOperationsAvailable()) redirect("/mypage?tab=menus");
  const { menuId } = await params;
  const operationsContext = await getStoreOperationsContext(menuId).catch((error: unknown) => {
    if (error instanceof MenuSiteAccessError && error.code === "AUTH_REQUIRED") {
      redirect(`/sign-in?next=${encodeURIComponent(`/mypage/menus/${menuId}/qr`)}`);
    }
    throw error;
  });
  const selectedSite = operationsContext.sites.find((site) => site.menuSiteId === menuId) ?? null;
  if (!selectedSite || !selectedSite.canManageQr) redirect("/mypage/operations");
  // QR moved into 테이블 배치 (2026-12-14, OpsNav N4); this page stays only for people who may hand out QRs but not edit tables.
  if (selectedSite.tableSetupAvailable && selectedSite.permissions.includes("table.manage")) redirect(`/mypage/menus/${menuId}/tables`);
  let data = null;
  try {
    data = await getMenuQrManagementPageData(menuId);
  } catch (error) {
    if (error instanceof MenuSiteAccessError) {
      if (error.code === "AUTH_REQUIRED") redirect(`/sign-in?next=${encodeURIComponent(`/mypage/menus/${menuId}/qr`)}`);
      if (error.status === 404) notFound();
      if (error.code === "MENU_SITE_PERMISSION_DENIED") {
        redirect(`/mypage/operations?site=${encodeURIComponent(menuId)}&message=permission-denied&feature=qr`);
      }
    }
    if (error instanceof MenuTableManagementError) {
      if (error.code === "INVALID_INPUT") notFound();
      if (error.code === "MENU_SITE_UNAVAILABLE") redirect(`/mypage/operations?site=${encodeURIComponent(menuId)}`);
    }
    throw error;
  }

  return (
    <StoreOperationsShell sites={operationsContext.sites} selectedSite={selectedSite} activeSection="qr" title="QR">
      <div className="am-ops-page am-ops-qrw">
        {data ? <>
          <RepresentativeQrCard data={data} />
          {data.canManageTables ? (
            <MenuTableQrManager menuName={data.menuSite.name} published={data.menuSite.status === "published"} menuSiteId={data.menuSite.id} menuSlug={data.menuSite.slug} publicBaseUrl={data.publicBaseUrl} rooms={data.rooms} tableRoomIds={data.tableRoomIds} tables={data.tables} canConnectDevices={selectedSite.tableSetupAvailable && selectedSite.permissions.includes("table.manage")} />
          ) : <p className="am-ops-qremp">{data.tableQrUnavailableReason}</p>}
        </> : null}
      </div>
    </StoreOperationsShell>
  );
}
