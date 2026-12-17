import { KitchenAssignmentRules } from "../../kitchen/KitchenAssignmentRules";
import OrderSettingsCategories from "@/components/mypage/OrderSettingsCategories";
import { callSettingsLinks, orderSettingsTab } from "@/components/mypage/operation-settings-links";
import { AmOpsCard } from "@/components/renewal/AmOps";
import OrderReadyNotificationSettings from "@/components/mypage/OrderReadyNotificationSettings";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import { AmNotice } from "@/components/renewal";
import OperationalSoundSettings from "@/components/mypage/OperationalSoundSettings";
import ReceiptPrintSettings from "@/components/mypage/ReceiptPrintSettings";
import { loadOperationSettingsPage } from "@/lib/server/operation-settings-page";
import OrderSettingsForm from "../../order-settings/OrderSettingsForm";
import { loadMerchantChannelPage } from "@/lib/server/merchant-alimtalk-channel-service";
import { updateMerchantAlimtalkChannel } from "./alimtalk-channel-actions";
import AlimtalkWalletSettings from "@/components/mypage/AlimtalkWalletSettings";
import { loadAlimtalkWallet } from "@/lib/server/alimtalk-wallet-service";
import { updateAlimtalkWallet } from "./alimtalk-wallet-actions";
import OrderAlimtalkAutoSettings from "@/components/mypage/OrderAlimtalkAutoSettings";
import AlimtalkBalanceNotice from "@/components/mypage/AlimtalkBalanceNotice";
import { loadOrderAlimtalkStatus, loadTodayAlimtalkLog } from "@/lib/server/order-alimtalk-auto-service";
import OrderAlimtalkSentLog from "@/components/mypage/OrderAlimtalkSentLog";
import { updateOrderAlimtalkAutoSettings } from "./alimtalk-auto-actions";
import PostpayTerminalSettings from "@/components/mypage/PostpayTerminalSettings";
import OrderPrepaySettings from "@/components/mypage/OrderPrepaySettings";
import { loadOrderPrepayProvider } from "@/lib/server/order-prepay-provider-service";
import { prepayStage } from "@/lib/order-prepay-provider";
import { isPrepayReadyForSite } from "@/lib/server/order-prepay-checkout-service";
import { disconnectPrepayAction, savePrepayKeysAction, startPrepayTestAction } from "./prepay-actions";

export const metadata: Metadata = { title: "주문 설정 | 아티메뉴", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function OrderSettingsPage({ params, searchParams }: { params: Promise<{ menuId: string }>; searchParams?: Promise<{ tab?: string | string[]; test?: string | string[] }> }) {
  const { menuId } = await params;
  const query = await searchParams;
  // Keep bookmarks working; the destination enforces table.manage as before.
  const tab = Array.isArray(query?.tab) ? query.tab[0] : query?.tab;
  if (tab === "devices") {
    redirect(`/mypage/menus/${menuId}/tables`);
  }
  const { operations, site, data, canManageDevices } = await loadOperationSettingsPage(menuId, "orders", { includeDevices: false });
  // 알림 · 소리 (이 기기) holds the order and call sounds together (renewal C 15-3).
  const alertKinds = [...(data || site.operationAccess.orders ? ["orders" as const] : []), ...(site.operationAccess.calls ? ["calls" as const] : []), ...(site.operationAccess.pickup ? ["pickup" as const] : [])];
  const alimtalk = await loadOrderAlimtalkStatus(menuId).catch(() => null);
  // 선결제 설정: 사장님만 본다. 마이그레이션 전에는 '준비 중'으로 보인다.
  const prepay = site.isOwner ? await loadOrderPrepayProvider(menuId).catch(() => ({ available: false as const, reason: "load-failed" as const })) : null;
  const prepayMeta = !prepay ? undefined : !prepay.available ? (prepay.reason === "not-ready" ? "준비 중" : undefined)
    : { none: "연결 전", test: "테스트 중", live: "사용 중" }[prepayStage(prepay)];
  const prepayReady = data ? await isPrepayReadyForSite(menuId) : false;
  const testResult = Array.isArray(query?.test) ? query.test[0] : query?.test;
  const sentLog = alimtalk?.connected ? await loadTodayAlimtalkLog(menuId) : null;
  const [channel, wallet] = site.isOwner
    ? await Promise.all([
        loadMerchantChannelPage(menuId),
        loadAlimtalkWallet(menuId).catch(() => null),
      ])
    : [{
        available: false,
        connection: null,
        categories: [],
        message: "매장 채널은 사장님만 연결할 수 있어요.",
      }, null];
  const initial = orderSettingsTab(tab);
  // 주문 · 결제 · 알림톡 · 이 기기 (2026-12-17, user: "메뉴가 너무 많고, 합칠 부분은 합치고"). 주방 left the list:
  // its two switches sit in 주문 › 조리 담당, the 담당 표 in the kitchen's 조리 담당 정하기.
  const kitchenCard = <div id="kitchen-assign" className="am-ops-anchor"><AmOpsCard title="조리 담당" flush tools={<a className="am-link" href={`/mypage/menus/${menuId}/kitchen`}>담당 표는 주방 화면에서</a>}>
    <KitchenAssignmentRules menuSiteId={menuId} settingsOnly />
  </AmOpsCard></div>;
  return <StoreOperationsShell sites={operations.sites} selectedSite={site} activeSection="order-settings" titleMeta="주문 · 호출 · 알림을 한곳에서" look="editorial">
    <div className="am-ops-page am-st">
      <OrderSettingsCategories initialCategory={initial} payMeta={prepayMeta} callLinks={callSettingsLinks(site)}
        payment={data ? <OrderSettingsForm menuId={menuId} section="orders" settings={data.settings} runtime={data.runtime} published={site.status === "published"} activeTablesReady={site.activeTablesReady} receivingReady={site.receivingReady?.orders} prepayReady={prepayReady} extra={kitchenCard} />
          : <div data-part="order" className="am-st-part"><AmNotice tone="info">주문 사용 설정은 사장님이 변경할 수 있어요. {canManageDevices ? "기기 연결은 ‘테이블 배치’에서 관리하세요." : "이 브라우저의 주문 알림음은 ‘이 기기’에서 설정할 수 있어요."}</AmNotice></div>}
        pay={<div className="am-st-pay">
          {prepay ? <OrderPrepaySettings key={`prepay-${menuId}`} menuId={menuId} initial={prepay} testResult={tab === "online" || tab === "pay" ? testResult : undefined}
            actions={{ save: savePrepayKeysAction.bind(null, menuId), disconnect: disconnectPrepayAction.bind(null, menuId), startTest: startPrepayTestAction.bind(null, menuId) }} /> : null}
          <PostpayTerminalSettings />
        </div>}
        notifications={<div className="am-st-device">
          {alertKinds.length ? <OperationalSoundSettings menuSiteId={menuId} kinds={alertKinds} acceptReminder={data ? { autoAccept: data.settings.autoAccept !== false, minutes: Number(data.settings.acceptReminderMinutes ?? 0), href: `/mypage/menus/${menuId}/orders/settings` } : undefined} /> : null}
          <ReceiptPrintSettings menuSiteName={site.name} kitchenPath={`/mypage/menus/${menuId}/kitchen`} />
        </div>}
        ready={<div className="am-ops-page am-ops-readygrid">
        <AlimtalkBalanceNotice status={alimtalk} menuId={menuId} canCharge={site.isOwner} onSettings />
        <OrderReadyNotificationSettings key={menuId} initial={channel} action={site.isOwner ? updateMerchantAlimtalkChannel.bind(null, menuId) : undefined} empty={Boolean(alimtalk?.connected && alimtalk.balance?.insufficient)} aside={sentLog ? <OrderAlimtalkSentLog log={sentLog} /> : null} />
        {/* 보내는 방법 and 충전금 always open; only 충전·이용 내역 folds (2026-12-14, user: "너무 많이 접은거같아서"). */}

        {alimtalk ? <OrderAlimtalkAutoSettings key={`auto-${menuId}`} initial={{ auto: alimtalk.auto, lowBalanceAlert: alimtalk.lowBalanceAlert }} connected={alimtalk.connected} empty={Boolean(alimtalk.connected && alimtalk.balance?.insufficient)}
          action={site.isOwner ? updateOrderAlimtalkAutoSettings.bind(null, menuId) : undefined} /> : null}
        {wallet ? <AlimtalkWalletSettings key={`wallet-${menuId}`} initial={wallet} menuId={menuId} action={updateAlimtalkWallet.bind(null, menuId)} appearance="renewal" foldHistory compact />
          : site.isOwner ? <AmNotice tone="warning" role="status">알림톡 잔액을 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.</AmNotice> : null}
      </div>} />
    </div>
  </StoreOperationsShell>;
}
