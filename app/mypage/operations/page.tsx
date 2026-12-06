import {SectionHeader} from "@/app/components/ui/section-header";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { BarChart3, Bell, ChefHat, LayoutGrid, ShoppingBag, Ticket } from "@/app/components/ui/site-icon";
import { AnnouncementBar } from "@/app/components/ui/data-display";
import { AmOpsBoard, AmOpsCard, AmOpsChip, AmOpsEmpty, AmOpsGrid, AmOpsKpi, AmOpsLocked, AmOpsMore, AmOpsQueueRow, AmOpsSetup, AmOpsState, type AmOpsSetupStep } from "@/components/renewal/AmOps";
import { redirect } from "next/navigation";

import InfoTooltip from "@/components/ui/InfoTooltip";
import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import { AllMenuOperationsDashboard } from "@/components/mypage/AllMenuOperationsPage";
import OperationFeatureToggle from "@/components/mypage/OperationFeatureToggle";
import { CUSTOMER_ORDER_STATUS_LABELS } from "@/lib/customer-order-history";
import OperationsDashboardRefresh from "@/components/mypage/OperationsDashboardRefresh";
import { isStoreOperationsTemplate } from "@/lib/operations-dashboard";
import { loadMenuOrderSettings, loadOperationReceptionSummary } from "@/lib/server/menu-order-settings-service";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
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

type ChipTone = "accent" | "info" | "success" | "neutral";
const ORDER_TONES: Record<string, ChipTone> = { received: "accent", accepted: "info", cooking: "info", ready: "info", served: "success" };
const CALL_TONES: Record<string, ChipTone> = { pending: "accent", acknowledged: "info", completed: "success" };

function today() {
  const parts = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", weekday: "short" }).formatToParts(new Date());
  const part = (type: string) => parts.find(item => item.type === type)?.value ?? "";
  return `${part("month")}월 ${part("day")}일 (${part("weekday")})`;
}

function shortTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
}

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
  const published = selectedSite.status === "published";
  const canManageTables = selectedSite.permissions.includes("table.manage");
  const settings = settingsData?.settings ?? receptionSummary;
  const runtime = settingsData?.runtime ?? { orders: receptionSummary?.runtime.orders ?? false, calls: receptionSummary?.runtime.calls ?? false };
  const receptionOn = (feature: "orders" | "calls") => published && selectedSite.activeTablesReady === true && runtime[feature]
    && (feature === "orders" ? settings?.orderEnabled : settings?.callEnabled) === true;
  const countOrders = (statuses: readonly string[]) => openOrders.filter(order => statuses.includes(order.status)).length;
  const unpaidOrders = orderData?.orders.filter(order => order.status !== "cancelled" && order.paymentStatus === "unpaid") ?? [];
  const firstPendingCall = pendingCalls[0];
  const showQueue = Boolean(orderData || callData || pickupData);
  const showRecent = access.orders || access.calls;

  const tablesDone = selectedSite.activeTablesReady === true;
  const receptionDone = receptionOn("orders") || receptionOn("calls");
  const setupSteps: AmOpsSetupStep[] = [
    { label: "메뉴판 공개", state: "todo", detail: published ? "손님이 메뉴판을 볼 수 있어요" : "메뉴판을 공개하면 주문·호출을 켤 수 있어요",
      action: !published && selectedSite.permissions.includes("menu.publish") ? { href: `${menuBase}/edit?tab=publish`, label: "공개 설정" } : undefined },
    { label: "테이블·키오스크 등록", state: "todo",
      detail: !selectedSite.tableSetupAvailable ? "지금 이용권에는 테이블 기능이 없어요"
        : selectedSite.activeTablesReady === null ? "테이블 상태를 불러오지 못했어요. 관리 화면에서 확인해 주세요"
          : tablesDone ? "사용 중인 테이블·키오스크가 있어요"
            : canManageTables ? "사용 중인 테이블·키오스크가 없어요. 등록하거나 보관 목록에서 복원해 주세요"
              : "사장님 또는 테이블 관리 권한이 있는 직원이 등록할 수 있어요",
      action: !selectedSite.tableSetupAvailable ? selectedSite.canConfigure ? { href: "/pricing", label: "이용권 보기" } : undefined
        : canManageTables ? { href: `${menuBase}/tables`, label: "테이블·키오스크 관리" } : undefined },
    { label: "주문·호출 켜기", state: "todo", detail: tablesDone ? "제목 옆 스위치나 각 설정에서 켤 수 있어요" : "테이블을 등록하면 켤 수 있어요",
      action: tablesDone && selectedSite.canConfigure ? { href: `${menuBase}/orders/settings`, label: "주문 설정" } : undefined },
  ];
  const doneFlags = [published, tablesDone, receptionDone];
  const firstOpen = doneFlags.indexOf(false);
  setupSteps.forEach((step, index) => {
    step.state = doneFlags[index] ? "done" : index === firstOpen ? "now" : "todo";
    if (step.state !== "now") step.action = undefined;
  });
  const showSetup = storeOperationsTemplate && firstOpen !== -1;
  const lockedFeatures = [
    !access.orders && { key: "kitchen", icon: <ChefHat />, label: "주방 화면", copy: "주문이 들어오면 조리 순서대로 보여요" },
    !access.pickup && { key: "pickup", icon: <Ticket />, label: "대기번호", copy: "포장 손님 번호를 화면에 띄워요" },
    !access.sales && { key: "sales", icon: <BarChart3 />, label: "매출", copy: "날짜·메뉴별 매출을 모아 봐요" },
  ].filter(Boolean) as Array<{ key: string; icon: ReactNode; label: string; copy: string }>;

  const receptionHelp = selectedSite.canConfigure && !showSetup ? <InfoTooltip label="주문·호출 운영 안내"><p>메뉴판을 공개하고 테이블·키오스크를 등록한 뒤 전체 주문·호출을 켜 주세요. 기기별 허용과 연결은 테이블·키오스크 관리에서 변경합니다.</p><p>메뉴판을 비공개로 바꾸면 전체 주문·호출도 OFF로 저장됩니다. 기존 접수 내역은 유지됩니다.</p></InfoTooltip> : null;
  const receptionStates = (["orders", "calls"] as const).filter(feature => access[feature] || selectedSite.canConfigure).map(feature => {
    const label = feature === "orders" ? "주문" : "호출", on = receptionOn(feature);
    const flag = feature === "orders" ? settings?.orderEnabled : settings?.callEnabled;
    return <AmOpsState key={feature} on={on}>
      {selectedSite.canConfigure && settingsData && typeof flag === "boolean"
        ? <OperationFeatureToggle key={`${selectedSite.menuSiteId}:${feature}`} menuId={selectedSite.menuSiteId} feature={feature} enabled={flag} published={published}
          canEnable={settingsData.runtime[feature]} activeTablesReady={selectedSite.activeTablesReady} showReasonHelp={!showSetup} toolbarLabel={on ? `${label} 받는 중` : `${label} 꺼짐`} />
        : selectedSite.canConfigure && !settingsData ? <span role="alert">{label} 설정 확인 불가</span> : on ? `${label} 받는 중` : `${label} 꺼짐`}
    </AmOpsState>;
  });
  const titleTools = <>
    <span className="am-ops-date">{today()}</span>
    <span className="am-ops-spacer" />
    {orderData || callData || pickupData ? <OperationsDashboardRefresh live /> : null}
    {receptionStates}
    {receptionHelp}
    {access.orders ? <Link href={`${menuBase}/kitchen`} className="am-btn am-btn-sm"><ChefHat aria-hidden="true" />주방 화면</Link> : null}
  </>;

  return (
    <StoreOperationsShell sites={operationsContext.sites} selectedSite={selectedSite} activeSection="dashboard" canvas="muted" titleTools={titleTools}>
      <AmOpsBoard>
        {permissionNotice ? <PermissionNotice message={permissionNotice} /> : null}
        <SectionHeader titleHidden title="운영 대시보드"/>
        {showSetup ? <AmOpsSetup steps={setupSteps} note={!published ? "메뉴판을 공개하면 주문·호출을 켤 수 있어요." : !tablesDone ? "테이블을 등록하면 주문·호출을 켤 수 있어요." : "주문이나 호출을 켜면 손님이 바로 쓸 수 있어요."} /> : null}

        <AmOpsGrid columns="kpi" label="운영 숫자">
          <AmOpsKpi icon={<ShoppingBag />} label="진행 중 주문" dim={!orderData}
            value={orderData ? openOrders.length.toLocaleString("ko-KR") : "—"} unit={orderData ? "건" : undefined}
            foot={orderData ? `최근 주문 ${orderData.orders.length.toLocaleString("ko-KR")}건` : access.orders ? "주문 정보를 불러오지 못했습니다." : "주문을 켜면 보여요"}
            href={access.orders ? `${menuBase}/orders` : null} />
          <AmOpsKpi icon={<Bell />} label="대기 중 호출" dim={!callData}
            value={callData ? pendingCalls.length.toLocaleString("ko-KR") : "—"} unit={callData ? "건" : undefined}
            foot={callData ? firstPendingCall ? <AmOpsChip tone="accent">{firstPendingCall.tableLabel}</AmOpsChip> : `호출 이력 ${callData.calls.length.toLocaleString("ko-KR")}건` : access.calls ? "호출 정보를 불러오지 못했습니다." : "호출을 켜면 보여요"}
            href={access.calls ? `${menuBase}/calls` : null} />
          <AmOpsKpi icon={<LayoutGrid />} label="운영 테이블" dim={!tableData}
            value={tableData ? activeTables.length.toLocaleString("ko-KR") : "—"} unit={tableData ? `/ ${tableData.tables.length.toLocaleString("ko-KR")}` : undefined}
            foot={tableData ? `등록 테이블 ${tableData.tables.length.toLocaleString("ko-KR")}개` : canReadTables ? "테이블 정보를 불러오지 못했습니다." : "테이블을 등록하면 보여요"}
            href={access.tables || selectedSite.canManageQr ? `${menuBase}/tables` : null} />
          <AmOpsKpi icon={<Ticket />} label="활성 대기번호" dim={!pickupData}
            value={pickupData ? activePickup.length.toLocaleString("ko-KR") : "—"} unit={pickupData ? "건" : undefined}
            foot={pickupData ? `오늘 등록 ${pickupData.entries.length.toLocaleString("ko-KR")}건` : access.pickup ? "대기번호 정보를 불러오지 못했습니다." : "대기번호를 켜면 보여요"}
            href={access.pickup ? `${menuBase}/pickup` : null} />
        </AmOpsGrid>

        {showSetup && lockedFeatures.length ? <AmOpsGrid columns="three" label="아직 쓸 수 없는 기능">
          {lockedFeatures.map(feature => <AmOpsLocked key={feature.key} icon={feature.icon} label={feature.label}>{feature.copy}</AmOpsLocked>)}
        </AmOpsGrid> : null}

        {showRecent ? <AmOpsGrid columns={showQueue ? "main" : "half"}>
          <AmOpsCard title="최근 주문" flush tools={access.orders ? <AmOpsMore href={`${menuBase}/orders`} /> : null}>
            {recentOrders.length ? <table className="am-ops-table"><thead><tr><th scope="col">주문</th><th scope="col">자리</th><th scope="col" data-align="end">금액</th><th scope="col">상태</th><th scope="col" data-align="end" data-optional="true">시간</th></tr></thead>
              <tbody>{recentOrders.map(order => <tr key={order.id}>
                <td data-cell="number">#{order.orderNumber}</td><td data-cell="text">{order.tableLabel}</td>
                <td data-align="end" data-cell="number">{order.totalAmount.toLocaleString("ko-KR")}원</td>
                <td><AmOpsChip tone={ORDER_TONES[order.status] ?? "neutral"}>{CUSTOMER_ORDER_STATUS_LABELS[order.status as keyof typeof CUSTOMER_ORDER_STATUS_LABELS] ?? order.status}</AmOpsChip></td>
                <td data-align="end" data-cell="muted" data-optional="true">{shortTime(order.createdAt)}</td></tr>)}</tbody></table>
              : <AmOpsEmpty>{orderData ? "접수된 주문이 없습니다." : access.orders ? "주문 정보를 불러오지 못했습니다." : "현재 주문 내역을 확인할 수 없습니다."}</AmOpsEmpty>}
          </AmOpsCard>
          {showQueue ? <AmOpsCard title="지금 할 일" flush>
            <ul className="am-ops-queue">
              {orderData ? <>
                <AmOpsQueueRow count={countOrders(["received"])} label="새 주문" detail="접수를 기다려요" urgent href={`${menuBase}/orders`} action="주문 관리" />
                <AmOpsQueueRow count={countOrders(["accepted", "cooking"])} label="조리 중" href={`${menuBase}/kitchen`} action="주방 화면" />
                <AmOpsQueueRow count={countOrders(["ready"])} label="서빙 준비" />
                <AmOpsQueueRow count={unpaidOrders.length} label="결제 대기" detail={unpaidOrders.length ? `${unpaidOrders.reduce((sum, order) => sum + order.totalAmount, 0).toLocaleString("ko-KR")}원` : undefined} />
              </> : null}
              {callData ? <AmOpsQueueRow count={pendingCalls.length} label="호출 대기" urgent
                detail={firstPendingCall ? `${firstPendingCall.tableLabel} · ${firstPendingCall.requestLabel}` : undefined} href={`${menuBase}/calls`} action="호출 관리" /> : null}
              {pickupData ? <AmOpsQueueRow count={activePickup.length} label="활성 대기번호" href={`${menuBase}/pickup`} action="대기번호" /> : null}
            </ul>
          </AmOpsCard> : null}
          <AmOpsCard title="최근 호출" flush tools={access.calls ? <AmOpsMore href={`${menuBase}/calls`} /> : null}>
            {recentCalls.length ? <table className="am-ops-table"><thead><tr><th scope="col">호출</th><th scope="col">자리</th><th scope="col">요청</th><th scope="col">상태</th><th scope="col" data-align="end" data-optional="true">시간</th></tr></thead>
              <tbody>{recentCalls.map(call => <tr key={call.id}>
                <td data-cell="number">#{call.callNumber}</td><td>{call.tableLabel}</td><td data-cell="text">{call.requestLabel}</td>
                <td><AmOpsChip tone={CALL_TONES[call.status] ?? "neutral"}>{CALL_STATUS_LABELS[call.status] ?? call.status}</AmOpsChip></td>
                <td data-align="end" data-cell="muted" data-optional="true">{shortTime(call.createdAt)}</td></tr>)}</tbody></table>
              : <AmOpsEmpty>{callData ? "접수된 호출이 없습니다." : access.calls ? "호출 정보를 불러오지 못했습니다." : "현재 호출 내역을 확인할 수 없습니다."}</AmOpsEmpty>}
          </AmOpsCard>
        </AmOpsGrid> : null}
      </AmOpsBoard>
    </StoreOperationsShell>
  );
}

function PermissionNotice({ message }: { message: string }) {
  return <AnnouncementBar label="권한 안내">{message}</AnnouncementBar>;
}
