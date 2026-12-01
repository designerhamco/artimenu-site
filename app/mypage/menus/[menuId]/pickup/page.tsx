import {SectionHeader} from "@/app/components/ui/section-header";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { isStoreOperationsAvailable } from "@/lib/product-focus-policy";
import {
  listPickupQueueDashboard,
  PickupQueueServiceError,
} from "@/lib/server/pickup-queue-service";
import { getStoreOperationsContext } from "@/lib/server/store-operations-context";

import PickupQueueDashboard from "./PickupQueueDashboard";

export const metadata: Metadata = {
  title: "대기번호 | 아티메뉴",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function PickupQueuePage({ params }: { params: Promise<{ menuId: string }> }) {
  if (!isStoreOperationsAvailable()) redirect("/mypage?tab=menus");

  const { menuId } = await params;
  let data;
  let operationsContext;
  try {
    [data, operationsContext] = await Promise.all([
      listPickupQueueDashboard(menuId),
      getStoreOperationsContext(menuId),
    ]);
  } catch (error) {
    if (error instanceof MenuSiteAccessError) {
      if (error.code === "AUTH_REQUIRED") {
        redirect(`/sign-in?next=${encodeURIComponent(`/mypage/menus/${menuId}/pickup`)}`);
      }
      if (error.status === 404) notFound();
      if (error.code === "MENU_SITE_PERMISSION_DENIED") {
        redirect(`/mypage/operations?site=${encodeURIComponent(menuId)}&message=permission-denied&feature=pickup`);
      }
    }
    if (error instanceof PickupQueueServiceError) {
      if (error.code === "INVALID_INPUT" || error.code === "QUEUE_NOT_FOUND") notFound();
      if (error.code === "QUEUE_UNAVAILABLE") redirect(`/mypage/operations?site=${encodeURIComponent(menuId)}`);
    }
    throw error;
  }

  const selectedSite = operationsContext.sites.find((site) => site.menuSiteId === menuId) ?? null;
  if (!selectedSite?.operationAccess.pickup) redirect("/mypage/operations");

  return (
    <StoreOperationsShell sites={operationsContext.sites} selectedSite={selectedSite} activeSection="pickup">
      <div className="site-stack-content">
        <SectionHeader titleHidden title="대기번호"/>
        <PickupQueueDashboard
          menuSiteId={data.menuSite.id}
          slug={data.menuSite.slug}
          businessDate={data.businessDate}
          entries={data.entries}
        />
      </div>
    </StoreOperationsShell>
  );
}
