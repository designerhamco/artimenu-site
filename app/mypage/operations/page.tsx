import {SectionHeader} from "@/app/components/ui/section-header";
import type { Metadata } from "next";
import Link from "next/link";
import { Bell, ChefHat, LayoutGrid, ShoppingBag, Ticket } from "@/app/components/ui/site-icon";
import { ArrowRight } from "@/app/components/ui/site-arrow";
import { AnnouncementBar } from "@/app/components/ui/data-display";
import { AmStatus } from "@/components/renewal";
import { AmOpsBoard, AmOpsCard, AmOpsEmpty, AmOpsGrid, AmOpsKpi, AmOpsMore, AmOpsQueueRow, AmOpsToolbar } from "@/components/renewal/AmOps";
import { redirect } from "next/navigation";

import InfoTooltip from "@/components/ui/InfoTooltip";
import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import { AllMenuOperationsDashboard } from "@/components/mypage/AllMenuOperationsPage";
import OperationFeatureToggle from "@/components/mypage/OperationFeatureToggle";
import OperationTableSetupNotice from "@/components/mypage/OperationTableSetupNotice";
import { CUSTOMER_ORDER_STATUS_LABELS } from "@/lib/customer-order-history";
import OperationsDashboardRefresh from "@/components/mypage/OperationsDashboardRefresh";
import OperationStatusCards from "@/components/mypage/OperationStatusCards";
import { isStoreOperationsTemplate } from "@/lib/operations-dashboard";
import { loadMenuOrderSettings, loadOperationReceptionSummary } from "@/lib/server/menu-order-settings-service";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { formatKoreanDateTime } from "@/lib/korean-date-time";
import { isStoreOperationsAvailable } from "@/lib/product-focus-policy";
import { listCallDashboard } from "@/lib/server/call-management-service";
import { listOrderDashboard } from "@/lib/server/order-management-service";
import { listMenuTables } from "@/lib/server/menu-table-management-service";
import { listPickupQueueDashboard } from "@/lib/server/pickup-queue-service";
import { getStoreOperationsContext } from "@/lib/server/store-operations-context";

export const metadata: Metadata = {
  title: "매장 운영 | 아티메뉴",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

type SearchParams = Promise<{
  site?: string | string[];
  message?: string | string[];
  feature?: string | string[];
}>;

const OPERATION_FEATURE_LABELS = {
  orders: "주문관리",
  calls: "호출관리",
  tables: "테이블·키오스크 관리",
  kiosks: "테이블·키오스크 관리",
  sales: "매출 관리",
  pickup: "대기번호",
} as const;

const CALL_STATUS_LABELS: Record<string, string> = {
  pending: "대기",
  acknowledged: "확인",
  completed: "완료",
  cancelled: "취소",
};

function getSingleSearchParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function getOperationFeatureLabel(value: string | undefined) {
  if (!value || !Object.prototype.hasOwnProperty.call(OPERATION_FEATURE_LABELS, value)) {
    return "해당 메뉴";
  }

  return OPERATION_FEATURE_LABELS[value as keyof typeof OPERATION_FEATURE_LABELS];
}

async function loadOptionalDashboard<T>(
  enabled: boolean,
  label: string,
  loader: () => Promise<T>,
): Promise<T | null> {
  if (!enabled) return null;

  try {
    return await loader();
  } catch (error) {
    console.warn("[store-operations-dashboard] summary load failed", {
      label,
      message: error instanceof Error ? error.message : "unknown",
    });
    return null;
  }
}

export default async function StoreOperationsPage({ searchParams }: { searchParams: SearchParams }) {
  if (!isStoreOperationsAvailable()) redirect("/mypage?tab=menus");

  const resolvedSearchParams = await searchParams;
  const requestedSiteId = getSingleSearchParam(resolvedSearchParams.site);
  const messageCode = getSingleSearchParam(resolvedSearchParams.message);
  const requestedFeature = getSingleSearchParam(resolvedSearchParams.feature);
  const permissionNotice = messageCode === "permission-denied"
    ? `${getOperationFeatureLabel(requestedFeature)}에 접근할 권한이 없습니다. 사장에게 직원 역할 변경을 요청해 주세요.`
    : null;
  let operationsContext;
  try {
    operationsContext = await getStoreOperationsContext(requestedSiteId);
  } catch (error) {
    if (error instanceof MenuSiteAccessError && error.code === "AUTH_REQUIRED") {
      redirect(`/sign-in?next=${encodeURIComponent("/mypage/operations")}`);
    }
    throw error;
  }
  if (requestedSiteId === "all") return <AllMenuOperationsDashboard sites={operationsContext.sites}/>;
  const selectedSite = operationsContext.selectedSite;

  if (!selectedSite) {
    return (
      <StoreOperationsShell sites={operationsContext.sites} selectedSite={null} activeSection="dashboard">
        <div className="space-y-5">
          {permissionNotice ? <PermissionNotice message={permissionNotice} /> : null}
          <article className="site-card p-8 text-center md:p-12">
            <h2 className="type-subsection-title">운영 가능한 메뉴판이 없습니다</h2>
            <p className="mx-auto mt-3 max-w-xl break-keep text-copy font-medium leading-relaxed text-zinc-500">
              사장 계정의 베이직·다이닝 메뉴판에서 주문·호출 설정을 준비할 수 있습니다. 직원은 운영 중이며 권한이 부여된 메뉴판을 확인할 수 있습니다.
            </p>
            <Link
              href="/mypage?tab=menus"
              className="site-button site-button-primary mt-6"
            >
              나의 메뉴판 확인
            </Link>
          </article>
        </div>
      </StoreOperationsShell>
    );
  }

  const access = selectedSite.operationAccess;
  const canReadTables = selectedSite.tableSetupAvailable && selectedSite.permissions.includes("table.manage");
  const [orderData, callData, tableData, pickupData, settingsData, receptionSummary] = await Promise.all([
    loadOptionalDashboard(access.orders, "orders", () => listOrderDashboard(selectedSite.menuSiteId)),
    loadOptionalDashboard(access.calls, "calls", () => listCallDashboard(selectedSite.menuSiteId)),
    loadOptionalDashboard(canReadTables, "tables", () => listMenuTables(selectedSite.menuSiteId)),
    loadOptionalDashboard(access.pickup, "pickup", () => listPickupQueueDashboard(selectedSite.menuSiteId)),
    loadOptionalDashboard(selectedSite.canConfigure, "settings", () => loadMenuOrderSettings(selectedSite.menuSiteId)),
    loadOptionalDashboard(!selectedSite.canConfigure && (access.orders || access.calls), "reception", () => loadOperationReceptionSummary(selectedSite.menuSiteId)),
  ]);

  const openOrders = orderData?.orders.filter((order) => !["served", "cancelled"].includes(order.status)) ?? [];
  const pendingCalls = callData?.calls.filter((call) => call.status === "pending") ?? [];
  const activeTables = tableData?.tables.filter((table) => table.status === "active") ?? [];
  const recentOrders = orderData?.orders.slice(0, 5) ?? [];
  const recentCalls = callData?.calls.slice(0, 5) ?? [];
  const activePickup = pickupData?.entries.filter((entry) => entry.status === "waiting" || entry.status === "ready") ?? [];

  const menuBase = `/mypage/menus/${selectedSite.menuSiteId}`;
  const storeOperationsTemplate = isStoreOperationsTemplate(selectedSite.templateKey);
  const countOrders = (statuses: readonly string[]) => openOrders.filter(order => statuses.includes(order.status)).length;
  const unpaidOrders = orderData?.orders.filter(order => order.status !== "cancelled" && order.paymentStatus === "unpaid") ?? [];
  const firstPendingCall = pendingCalls[0];
  const showQueue = Boolean(orderData || callData || pickupData);
  const today = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", weekday: "short" }).format(new Date());
  const unavailable = (loaded: unknown, allowed: boolean) => loaded ? null : allowed ? "확인 불가" : "이용 불가";
  const receptionHelp = selectedSite.canConfigure ? <InfoTooltip label="주문·호출 운영 안내"><p>메뉴판을 공개하고 테이블·키오스크를 등록한 뒤 전체 주문·호출을 켜 주세요. 기기별 허용과 연결은 테이블·키오스크 관리에서 변경합니다.</p><p>메뉴판을 비공개로 바꾸면 전체 주문·호출도 OFF로 저장됩니다. 기존 접수 내역은 유지됩니다.</p></InfoTooltip> : null;
  const settingsError = <p className="am-ops-status-detail" role="alert">사용 설정을 불러오지 못했습니다. 새로고침해 주세요.</p>;

  return (
    <StoreOperationsShell sites={operationsContext.sites} selectedSite={selectedSite} activeSection="dashboard" canvas="muted">
      <AmOpsBoard>
        {permissionNotice ? <PermissionNotice message={permissionNotice} /> : null}
        <SectionHeader titleHidden title="운영 대시보드"/>
        <AmOpsToolbar>
          <span className="am-ops-date">{today}</span>
          <span className="am-ops-spacer" />
          <OperationsDashboardRefresh inline />
          {access.orders ? <Link href={`${menuBase}/kitchen`} className="am-btn am-btn-sm"><ChefHat aria-hidden="true" />주방 대시보드</Link> : null}
        </AmOpsToolbar>

        <AmOpsGrid columns="kpi" label="오늘 운영 숫자">
          <AmOpsKpi icon={<ShoppingBag />} label="진행 중 주문" dim={!orderData}
            value={unavailable(orderData, access.orders) ?? openOrders.length.toLocaleString("ko-KR")} unit={orderData ? "건" : undefined}
            foot={orderData ? `최근 주문 ${orderData.orders.length.toLocaleString("ko-KR")}건` : "주문 기능 활성화 시 표시됩니다."}
            href={access.orders ? `${menuBase}/orders` : null} />
          <AmOpsKpi icon={<Bell />} label="대기 중 호출" dim={!callData}
            value={unavailable(callData, access.calls) ?? pendingCalls.length.toLocaleString("ko-KR")} unit={callData ? "건" : undefined}
            foot={callData ? `호출 이력 ${callData.calls.length.toLocaleString("ko-KR")}건` : "호출 기능 활성화 시 표시됩니다."}
            href={access.calls ? `${menuBase}/calls` : null} />
          <AmOpsKpi icon={<LayoutGrid />} label="운영 테이블" dim={!tableData}
            value={unavailable(tableData, canReadTables) ?? activeTables.length.toLocaleString("ko-KR")} unit={tableData ? "개" : undefined}
            foot={tableData ? `등록 테이블 ${tableData.tables.length.toLocaleString("ko-KR")}개` : selectedSite.canManageQr ? "대표 QR은 QR 관리에서 확인할 수 있습니다." : "테이블 기능 활성화 시 표시됩니다."}
            href={access.tables || selectedSite.canManageQr ? `${menuBase}/tables` : null} />
          <AmOpsKpi icon={<Ticket />} label="활성 대기번호" dim={!pickupData}
            value={unavailable(pickupData, access.pickup) ?? activePickup.length.toLocaleString("ko-KR")} unit={pickupData ? "건" : undefined}
            foot={pickupData ? `오늘 등록 ${pickupData.entries.length.toLocaleString("ko-KR")}건` : "Display 대기번호 활성화 시 표시됩니다."}
            href={access.pickup ? `${menuBase}/pickup` : null} />
        </AmOpsGrid>

        {storeOperationsTemplate ? <OperationTableSetupNotice menuId={selectedSite.menuSiteId}
          tableSetupAvailable={selectedSite.tableSetupAvailable} activeTablesReady={selectedSite.activeTablesReady}
          canManageTables={selectedSite.permissions.includes("table.manage")} /> : null}

        <AmOpsGrid columns={showQueue ? "main" : "half"}>
          {storeOperationsTemplate ? <AmOpsCard title="주문·호출 사용 여부" help={receptionHelp} flush>
            <OperationStatusCards key={`operation-status:${selectedSite.menuSiteId}`} appearance="renewal"
          menuId={selectedSite.menuSiteId} published={selectedSite.status === "published"}
          canPublish={selectedSite.permissions.includes("menu.publish")} canConfigure={selectedSite.canConfigure}
          permissions={{ orders: selectedSite.permissions.includes("order.read"), calls: selectedSite.permissions.includes("call.manage"), tables: canReadTables, edit: selectedSite.permissions.includes("menu.edit") }}
          historyAccess={access} settings={settingsData?.settings ?? receptionSummary}
          runtime={settingsData?.runtime ?? { orders: receptionSummary?.runtime.orders ?? false, calls: receptionSummary?.runtime.calls ?? false, tables: selectedSite.tableSetupAvailable }}
          activeTablesReady={selectedSite.activeTablesReady}
          tableCounts={tableData ? { registered: tableData.tables.filter(table => table.kind !== "kiosk").length, active: activeTables.filter(table => table.kind !== "kiosk").length, disabled: tableData.tables.filter(table => table.kind !== "kiosk" && table.status === "disabled").length } : null}
          kioskCounts={tableData ? { registered: tableData.tables.filter(table => table.kind === "kiosk").length, active: activeTables.filter(table => table.kind === "kiosk").length } : null}
          /></AmOpsCard> : selectedSite.canConfigure ? <AmOpsCard title="주문·호출 사용 여부" help={receptionHelp} flush>
            <div className="am-ops-status" role="group" aria-label="매장 운영 요약">
              {(["orders", "calls"] as const).map(feature => <div key={feature} className="am-ops-status-cell">
                <div className="am-ops-status-top"><span>전체 {feature === "orders" ? "주문" : "호출"}</span>
                  {settingsData ? <span className="am-ops-status-control"><OperationFeatureToggle menuId={selectedSite.menuSiteId} feature={feature}
                    enabled={feature === "orders" ? settingsData.settings.orderEnabled : settingsData.settings.callEnabled}
                    canEnable={settingsData.runtime[feature]} activeTablesReady={selectedSite.activeTablesReady} /></span> : null}</div>
                {settingsData ? null : settingsError}
                <div className="am-ops-status-action"><Link href={`${menuBase}/${feature}/settings`} className="am-ops-more">{feature === "orders" ? "주문" : "호출"} 설정<ArrowRight aria-hidden="true" /></Link></div>
              </div>)}
            </div>
          </AmOpsCard> : null}
          {showQueue ? <AmOpsCard title="지금 할 일" flush>
            <ul className="am-ops-queue">
              {orderData ? <>
                <AmOpsQueueRow count={countOrders(["received"])} label="새 주문" detail="접수를 기다려요" urgent href={`${menuBase}/orders`} action="주문 관리" />
                <AmOpsQueueRow count={countOrders(["accepted", "cooking"])} label="조리 중" href={`${menuBase}/kitchen`} action="주방 대시보드" />
                <AmOpsQueueRow count={countOrders(["ready"])} label="서빙 준비" />
                <AmOpsQueueRow count={unpaidOrders.length} label="결제 대기" detail={unpaidOrders.length ? `${unpaidOrders.reduce((sum, order) => sum + order.totalAmount, 0).toLocaleString("ko-KR")}원` : undefined} />
              </> : null}
              {callData ? <AmOpsQueueRow count={pendingCalls.length} label="대기 중 호출" urgent
                detail={firstPendingCall ? `${firstPendingCall.tableLabel} · ${firstPendingCall.requestLabel}` : undefined} href={`${menuBase}/calls`} action="호출 관리" /> : null}
              {pickupData ? <AmOpsQueueRow count={activePickup.length} label="활성 대기번호" href={`${menuBase}/pickup`} action="대기번호" /> : null}
            </ul>
          </AmOpsCard> : null}
        </AmOpsGrid>

        <AmOpsGrid columns="half">
          <AmOpsCard title="최근 주문 내역" flush tools={access.orders ? <AmOpsMore href={`${menuBase}/orders`} /> : null}>
            {recentOrders.length ? <table className="am-ops-table"><thead><tr><th scope="col">주문</th><th scope="col">자리</th><th scope="col" data-align="end">금액</th><th scope="col">상태</th><th scope="col" data-optional="true">시간</th></tr></thead>
              <tbody>{recentOrders.map(order => <tr key={order.id}>
                <td data-cell="number">#{order.orderNumber}</td><td data-cell="text">{order.tableLabel}</td>
                <td data-align="end" data-cell="number">{order.totalAmount.toLocaleString("ko-KR")}원</td>
                <td><AmStatus tone={order.status === "served" ? "live" : order.status === "received" ? "draft" : "neutral"}>{CUSTOMER_ORDER_STATUS_LABELS[order.status as keyof typeof CUSTOMER_ORDER_STATUS_LABELS] ?? order.status}</AmStatus></td>
                <td data-cell="muted" data-optional="true">{formatKoreanDateTime(order.createdAt)}</td></tr>)}</tbody></table>
              : <AmOpsEmpty>{orderData ? "접수된 주문이 없습니다." : access.orders ? "주문 정보를 불러오지 못했습니다." : "현재 주문 내역을 확인할 수 없습니다."}</AmOpsEmpty>}
          </AmOpsCard>
          <AmOpsCard title="최근 호출 내역" flush tools={access.calls ? <AmOpsMore href={`${menuBase}/calls`} /> : null}>
            {recentCalls.length ? <table className="am-ops-table"><thead><tr><th scope="col">호출</th><th scope="col">자리</th><th scope="col">요청</th><th scope="col">상태</th><th scope="col" data-optional="true">시간</th></tr></thead>
              <tbody>{recentCalls.map(call => <tr key={call.id}>
                <td data-cell="number">#{call.callNumber}</td><td>{call.tableLabel}</td><td data-cell="text">{call.requestLabel}</td>
                <td><AmStatus tone={call.status === "completed" ? "live" : call.status === "pending" ? "draft" : "neutral"}>{CALL_STATUS_LABELS[call.status] ?? call.status}</AmStatus></td>
                <td data-cell="muted" data-optional="true">{formatKoreanDateTime(call.createdAt)}</td></tr>)}</tbody></table>
              : <AmOpsEmpty>{callData ? "접수된 호출이 없습니다." : access.calls ? "호출 정보를 불러오지 못했습니다." : "현재 호출 내역을 확인할 수 없습니다."}</AmOpsEmpty>}
          </AmOpsCard>
        </AmOpsGrid>
      </AmOpsBoard>
    </StoreOperationsShell>
  );
}

function PermissionNotice({ message }: { message: string }) {
  return <AnnouncementBar label="권한 안내">{message}</AnnouncementBar>;
}
