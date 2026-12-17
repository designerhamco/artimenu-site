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
import MenuQrDownloadModal from "@/components/mypage/MenuQrDownloadModal";
import "@/components/renewal/ops-qrpage.css";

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

  const tableCount = data?.canManageTables ? data.tables.length : 0;
  const offCount = data?.canManageTables ? data.tables.filter(table => table.status !== "active").length : 0;
  // Editorial QR page (2026-12-17, canvas RestE2 03): page head = QR · 테이블 n개 · 꺼짐 n · QR 모두 받기.
  return (
    <StoreOperationsShell sites={operationsContext.sites} selectedSite={selectedSite} activeSection="qr" title="QR" look="editorial"
      titleMeta={tableCount ? `테이블 ${tableCount.toLocaleString("ko-KR")}개${offCount ? ` · 꺼짐 ${offCount}` : ""}` : undefined}
      titleTools={data && tableCount ? <MenuQrDownloadModal menuSiteId={data.menuSite.id} menuName={data.menuSite.name} surface="ops" manageLink={false} triggerLabel="QR 모두 받기" triggerClassName="am-qp-all" /> : undefined}>
      <div className="am-qp">
        {data ? <>
          <RepresentativeQrCard data={data} />
          {data.canManageTables ? (
            <MenuTableQrManager menuName={data.menuSite.name} published={data.menuSite.status === "published"} menuSiteId={data.menuSite.id} menuSlug={data.menuSite.slug} publicBaseUrl={data.publicBaseUrl} rooms={data.rooms} tableRoomIds={data.tableRoomIds} tables={data.tables} />
          ) : <section className="am-qp-list"><p className="am-qp-empty">{data.tableQrUnavailableReason}</p></section>}
        </> : null}
      </div>
    </StoreOperationsShell>
  );
}
