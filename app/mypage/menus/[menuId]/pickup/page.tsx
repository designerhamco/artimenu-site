import {SectionHeader} from "@/app/components/ui/section-header";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import OperationLockedPage from "@/components/mypage/OperationLockedPage";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { isStoreOperationsAvailable } from "@/lib/product-focus-policy";
import {
  listPickupQueueDashboard,
  PickupQueueServiceError,
} from "@/lib/server/pickup-queue-service";
import { getStoreOperationsContext } from "@/lib/server/store-operations-context";

import PickupQueueDashboard from "./PickupQueueDashboard";
import AlimtalkBalanceNotice from "@/components/mypage/AlimtalkBalanceNotice";
import { Info } from "@/app/components/ui/site-icon";
import PickupManualEntryNotice from "@/components/mypage/PickupManualEntryNotice";
import { getDiningTemplateTier } from "@/lib/dining-product-tiers";
import { getServiceTierMonthlyPrice, getTierChangeHref } from "@/lib/service-tiers";

export const metadata: Metadata = {
  title: "픽업 번호 | 아티메뉴",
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
      if (error.code === "QUEUE_UNAVAILABLE") return <OperationLockedPage menuId={menuId} feature="pickup" />;
    }
    throw error;
  }

  const selectedSite = operationsContext.sites.find((site) => site.menuSiteId === menuId) ?? null;
  if (!selectedSite?.operationAccess.pickup) return <OperationLockedPage menuId={menuId} feature="pickup" />;

  // ①·② 매장은 주문과 연결되지 않아 번호를 손으로 넣는다: 화면 맨 위에 늘 안내한다(접기만 가능).
  const manualTier = selectedSite.serviceTier && selectedSite.serviceTier !== "operations" ? selectedSite.serviceTier : null;
  const tierService = getDiningTemplateTier(selectedSite.templateKey) === "multi" ? "dining" as const : "basic" as const;
  const manualNotice = manualTier ? <PickupManualEntryNotice
    menuSiteId={menuId}
    upgradeHref={selectedSite.isOwner ? getTierChangeHref(menuId, "operations") : null}
    monthlyIncrease={`+${(getServiceTierMonthlyPrice(tierService, "operations") - getServiceTierMonthlyPrice(tierService, manualTier)).toLocaleString("ko-KR")}원`}
  /> : null;

  return (
    <StoreOperationsShell sites={operationsContext.sites} selectedSite={selectedSite} activeSection="pickup">
      <div className="am-ops-page">
        <SectionHeader titleHidden title="픽업 번호"/>
        {manualNotice}
        {/* 서빙 매장 (2026-12-13, user: "설정 › 음식 전달 방식을 … 안내"): orders do not flow in by themselves here. */}
        {!manualTier && !data.pickupOrders ? <p className="am-ops-lockband" role="status">
          <Info aria-hidden="true" />
          <span>지금은 음식 전달 방식이 ‘직원이 가져다줘요’라서 주문이 대기번호에 자동으로 들어오지 않아요. 번호는 직접 등록해서 쓸 수 있어요. 조리 완료된 주문이 자동으로 올라오게 하려면 설정 › 주문 받는 방식 › 음식 전달 방식을 ‘손님이 가지러 와요’로 바꿔 주세요.</span>
          {selectedSite.canConfigure ? <a className="am-ops-link" href={`/mypage/menus/${menuId}/orders/settings`}>설정으로</a> : null}
        </p> : null}
        {data.pickupOrders ? <AlimtalkBalanceNotice status={data.alimtalk} menuId={menuId} canCharge={selectedSite.isOwner} /> : null}
        <PickupQueueDashboard
          menuSiteId={data.menuSite.id}
          slug={data.menuSite.slug}
          businessDate={data.businessDate}
          entries={data.entries}
          pickupOrders={data.pickupOrders}
          autoAccept={data.autoAccept}
          cooking={data.cooking}
          autoCompleteMinutes={data.autoCompleteMinutes}
          canEditSettings={data.canEditSettings}
        />
      </div>
    </StoreOperationsShell>
  );
}
