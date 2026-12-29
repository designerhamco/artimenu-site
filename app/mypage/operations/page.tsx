import {SectionHeader} from "@/app/components/ui/section-header";
import { loadPrintStationStatus } from "@/lib/server/print-station-service";
import AmOpsNewWindowLink from "@/components/renewal/AmOpsNewWindowLink";
import { loadOrderAlimtalkStatus } from "@/lib/server/order-alimtalk-auto-service";
import { alimtalkBalanceMessage } from "@/components/mypage/AlimtalkBalanceNotice";
import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, BellRing, ChefHat, Monitor, Package, Pencil, QrCode, Users } from "@/app/components/ui/site-icon";
import { ArrowUpRight } from "@/app/components/ui/site-arrow";
import { AnnouncementBar } from "@/app/components/ui/data-display";
import StoreTypePicker from "@/components/mypage/StoreTypePicker";
import { storeTypeOption } from "@/lib/store-type";
import { SmBox, SmEmpty, SmLocked, SmNum, SmRows, SmSetup, SmSide, SmStatus, SmStrip, SmTodo, SmWork, smElapsed, type SmSetupStep, type SmTodoItem, type SmTone } from "@/components/renewal/AmSm";
import AmOpsFavorites, { type AmOpsFavoriteOption } from "@/components/renewal/AmOpsFavorites";
import { LATE_ORDER_MINUTES } from "@/components/mypage/OrderCardSummary";
import { redirect } from "next/navigation";

import StoreOperationsShell from "@/components/mypage/StoreOperationsShell";
import { LkPage } from "@/components/renewal/AmLk";
import { AllMenuOperationsDashboard } from "@/components/mypage/AllMenuOperationsPage";
import { isReceptionOn, loadReception } from "@/components/mypage/OperationReceptionStatus";
import OperationsDashboardRefresh from "@/components/mypage/OperationsDashboardRefresh";
import { isStoreOperationsTemplate } from "@/lib/operations-dashboard";
import { getSalesSummaryDashboard } from "@/lib/server/sales-summary-service";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { isStoreOperationsAvailable } from "@/lib/product-focus-policy";
import { listCallDashboard } from "@/lib/server/call-management-service";
import { listOrderDashboard } from "@/lib/server/order-management-service";
import { syncTerminalReception } from "@/lib/server/table-terminal-service";
import { listMenuTables } from "@/lib/server/menu-table-management-service";
import { listPickupQueueDashboard } from "@/lib/server/pickup-queue-service";
import { getStoreOperationsContext } from "@/lib/server/store-operations-context";

export const metadata: Metadata = {
  title: "요약 | 아티메뉴",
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
  orders: "카운터",
  calls: "호출",
  tables: "테이블 배치",
  kiosks: "테이블 배치",
  sales: "매출",
  pickup: "픽업 요청",
} as const;

const CALL_STATUS_LABELS: Record<string, string> = {
  pending: "기다리는 중",
  acknowledged: "확인 중",
  completed: "처리 완료",
  cancelled: "손님 취소",
};

const CALL_TONES: Record<string, SmTone> = { pending: "accent", acknowledged: "info", completed: "success" };

function todayLabel() {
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

/** The moment this request is drawn (server render, once per request), used for "n분 전" and late orders. */
function requestTime() {
  return Date.now();
}

export default async function StoreOperationsPage({ searchParams }: { searchParams: SearchParams }) {
  if (!isStoreOperationsAvailable()) redirect("/mypage?tab=menus");

  const resolvedSearchParams = await searchParams;
  const requestedSiteId = getSingleSearchParam(resolvedSearchParams.site);
  const messageCode = getSingleSearchParam(resolvedSearchParams.message);
  const requestedFeature = getSingleSearchParam(resolvedSearchParams.feature);
  const permissionNotice = messageCode === "permission-denied"
    ? `${getOperationFeatureLabel(requestedFeature)}에 접근할 권한이 없어요. 사장에게 직원 역할 변경을 요청해 주세요.`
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
    // Editorial empty state (2026-12-17, canvas RestE2 05): the lock-screen box with a box icon.
    return (
      <StoreOperationsShell sites={operationsContext.sites} selectedSite={null} activeSection="dashboard" look="editorial">
        <LkPage icon="box" title="운영할 메뉴판이 없어요" notice={permissionNotice ? <PermissionNotice message={permissionNotice} /> : undefined}
          actions={[{ href: "/mypage?tab=menus", label: "내 메뉴판 보기", primary: true }]}>
          베이직 · 다이닝 메뉴판을 만들면 주문 · 호출을 준비할 수 있어요. 직원은 사장님이 권한을 준 메뉴판만 보여요.
        </LkPage>
      </StoreOperationsShell>
    );
  }

  const access = selectedSite.operationAccess;
  const canReadTables = selectedSite.tableSetupAvailable && selectedSite.permissions.includes("table.manage");
  const canReadSales = access.sales && selectedSite.permissions.includes("sales.read");
  const [orderData, callData, tableData, pickupData, reception, salesData, alimtalkStatus, terminalSync, printStations] = await Promise.all([
    loadOptionalDashboard(access.orders, "orders", () => listOrderDashboard(selectedSite.menuSiteId)),
    loadOptionalDashboard(access.calls, "calls", () => listCallDashboard(selectedSite.menuSiteId)),
    loadOptionalDashboard(canReadTables, "tables", () => listMenuTables(selectedSite.menuSiteId)),
    loadOptionalDashboard(access.pickup, "pickup", () => listPickupQueueDashboard(selectedSite.menuSiteId)),
    loadReception(selectedSite),
    loadOptionalDashboard(canReadSales, "sales", () => getSalesSummaryDashboard(selectedSite.menuSiteId, new Date(), { includeItems: false, todayOnly: true })),
    access.orders ? loadOrderAlimtalkStatus(selectedSite.menuSiteId).catch(() => null) : null,
    canReadTables && (access.orders || access.calls) ? syncTerminalReception(selectedSite.menuSiteId).catch(() => null) : null,
    access.orders ? loadPrintStationStatus(selectedSite.menuSiteId) : null,
  ]);

  const now = requestTime();
  const minutesSince = (value: string) => Math.max(0, Math.floor((now - new Date(value).getTime()) / 60_000));
  const openOrders = orderData?.orders.filter((order) => !["served", "cancelled"].includes(order.status)) ?? [];
  const pendingCalls = callData?.calls.filter((call) => call.status === "pending") ?? [];
  const activeTables = tableData?.tables.filter((table) => table.status === "active") ?? [];
  const activePickup = pickupData?.entries.filter((entry) => entry.status === "waiting" || entry.status === "ready") ?? [];
  const byNewest = <T extends { createdAt: string }>(rows: T[]) => [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const byOldest = <T extends { createdAt: string }>(rows: T[]) => [...rows].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const recentOrders = byNewest(orderData?.orders.filter(order => order.status !== "cancelled") ?? []).slice(0, 5);
  const recentCalls = byNewest(callData?.calls ?? []).slice(0, 3);

  const menuBase = `/mypage/menus/${selectedSite.menuSiteId}`;
  const storeOperationsTemplate = isStoreOperationsTemplate(selectedSite.templateKey);
  const published = selectedSite.status === "published";
  const canManageTables = selectedSite.permissions.includes("table.manage");
  const receptionOn = (feature: "orders" | "calls") => isReceptionOn(selectedSite, feature, reception.settingsData, reception.summary);
  const ordersIn = (statuses: readonly string[]) => byOldest(openOrders.filter(order => statuses.includes(order.status)));
  // With 자동 접수 off only orders waiting for 접수하기 count as 접수 전; staff orders already belong to the kitchen.
  // 자동 접수 on (the default): nothing waits at the counter, so these orders are called 조리 전, not 접수 전.
  const autoAccept = orderData?.autoAccept !== false;
  const waitingOrders = ordersIn(["received", "accepted"]).filter(order => order.acceptStage ? order.acceptStage === "waiting" : order.status === "received");
  const acceptedOrders = byOldest(openOrders.filter(order => order.acceptStage === "accepted"));
  const cookingOrders = byOldest(openOrders.filter(order => order.status === "cooking" || (!order.acceptStage && order.status === "accepted")));
  const readyOrders = ordersIn(["ready"]);
  const lateOrders = ordersIn(["received", "accepted", "cooking"]).filter(order => minutesSince(order.createdAt) >= LATE_ORDER_MINUTES);
  const unpaidOrders = orderData?.orders.filter(order => order.status !== "cancelled" && order.paymentStatus === "unpaid") ?? [];
  const servedUnpaid = byOldest(unpaidOrders.filter(order => order.status === "served"));
  const oldestCall = byOldest(pendingCalls)[0];
  const labels = (rows: Array<{ tableLabel: string }>, limit = 4) => {
    const names = [...new Set(rows.map(row => row.tableLabel))];
    return names.length > limit ? `${names.slice(0, limit).join(" · ")} 외 ${names.length - limit}` : names.join(" · ");
  };
  const firstItem = (order: { items: Array<{ name: string; quantity: number }> }) => {
    const [first, ...rest] = order.items;
    return first ? `${first.name} ${first.quantity}${rest.length ? ` 외 ${rest.length}` : ""}` : "";
  };

  const tablesDone = selectedSite.activeTablesReady === true;
  const receptionDone = receptionOn("orders") || receptionOn("calls");
  // 매장 유형 (2026-12-18, canvas StoreTypeE 04): the first step, picked in a popup (owner only, the save is owner only).
  const storeType = reception.settingsData?.settings.storeType ?? reception.summary?.storeType;
  const storeTypeStep: SmSetupStep = { label: storeType ? storeTypeOption(storeType).short : "우리 매장 손님은 주로?", state: "todo",
    detail: storeType ? <>{storeTypeOption(storeType).description}{selectedSite.isOwner ? <> · <StoreTypePicker menuId={selectedSite.menuSiteId} value={storeType} label="바꾸기" link /></> : null}</>
      : selectedSite.isOwner ? "고르면 카운터가 알맞게 열려요" : "사장님이 정해요" };
  const setupSteps: SmSetupStep[] = [
    storeTypeStep,
    { label: "메뉴판 공개", state: "todo", detail: published ? "손님이 메뉴판을 볼 수 있어요" : "손님이 QR로 볼 수 있어요",
      action: !published && selectedSite.permissions.includes("menu.publish") ? { href: `${menuBase}/edit?tab=publish`, label: "메뉴판 공개하러 가기" } : undefined },
    { label: "테이블 배치", state: "todo",
      detail: !selectedSite.tableSetupAvailable ? "지금 이용권에는 테이블 기능이 없어요"
        : selectedSite.activeTablesReady === null ? "테이블 상태를 불러오지 못했어요. 테이블 배치에서 확인해 주세요"
          : tablesDone ? "사용 중인 테이블·키오스크가 있어요"
            : canManageTables ? "테이블마다 QR이 생겨요"
              : "사장님 또는 테이블 관리 권한이 있는 직원이 등록할 수 있어요",
      action: !selectedSite.tableSetupAvailable ? selectedSite.canConfigure ? { href: "/pricing", label: "이용권 보기" } : undefined
        : canManageTables ? { href: `${menuBase}/tables`, label: "테이블 배치하러 가기" } : undefined },
    { label: "주문 · 호출 켜기", state: "todo", detail: tablesDone ? "위쪽 막대의 스위치로 켜요" : "테이블을 등록하면 켤 수 있어요",
      action: tablesDone && selectedSite.canConfigure ? { href: `${menuBase}/orders/settings`, label: "주문 받기 켜기" } : undefined },
  ];
  // Only the original three steps decide whether the box shows, so a store set up before 매장 유형 existed is not asked again.
  const baseFlags = [published, tablesDone, receptionDone];
  const doneFlags = [Boolean(storeType), ...baseFlags];
  const firstOpen = baseFlags.indexOf(false);
  const nowIndex = doneFlags.indexOf(false);
  setupSteps.forEach((step, index) => { step.state = doneFlags[index] ? "done" : index === nowIndex ? "now" : "todo"; });
  if (!storeType && selectedSite.isOwner) storeTypeStep.button = <StoreTypePicker menuId={selectedSite.menuSiteId} label="선택하기" primary={storeTypeStep.state === "now"} />;
  // 알림 · 프린터: optional, not counted; always offered while the box shows.
  if (access.orders) setupSteps.push({ label: "알림 · 프린터", state: "todo", optional: true, detail: "선택 · 새 주문 소리, 영수증",
    action: { href: `${menuBase}/orders/settings?tab=notifications`, label: "설정하러 가기" } });
  const showSetup = storeOperationsTemplate && firstOpen !== -1;
  const lockedFeatures = [
    !access.orders && { key: "kitchen", label: "주방 화면", copy: "주문이 들어오면 조리 순서대로 보여요" },
    !access.pickup && { key: "pickup", label: "픽업 요청", copy: "포장 손님 번호를 화면에 띄워요" },
    !access.sales && { key: "sales", label: "매출", copy: "날짜 · 메뉴별 매출을 모아 봐요" },
  ].filter(Boolean) as Array<{ key: string; label: string; copy: string }>;

  const todos: SmTodoItem[] = [];
  // 알림톡 잔액 (renewal C step 4-4): red when nothing can be sent, the accent when the 잔액 알림 is reached.
  const balanceMessage = alimtalkBalanceMessage(alimtalkStatus);
  if (balanceMessage) todos.push({ key: "alimtalk", tone: balanceMessage.tone === "error" ? "danger" : "accent",
    title: balanceMessage.tone === "error" ? "알림톡이 멈췄어요" : `알림톡 ${alimtalkStatus?.balance?.remaining.toLocaleString("ko-KR")}건 남았어요`,
    detail: balanceMessage.tone === "error" ? (alimtalkStatus?.auto ? "충전금이 없어요 · 대기판으로 부르는 중" : "충전금이 없어 알림톡을 보낼 수 없어요") : "미리 충전해 두세요",
    action: selectedSite.isOwner ? { href: `${menuBase}/orders/settings?tab=ready`, label: "충전하기" } : undefined });
  if (waitingOrders.length) todos.push({ key: "waiting", tone: "accent", title: `${autoAccept ? "조리 기다리는 주문" : "접수 기다리는 주문"} ${waitingOrders.length}건`,
    detail: `${labels(waitingOrders)} · 가장 오래된 것 ${minutesSince(waitingOrders[0].createdAt)}분`,
    action: autoAccept ? { href: `${menuBase}/kitchen`, label: "주방 보기" } : { href: `${menuBase}/orders`, label: "접수하러" } });
  if (lateOrders.length) todos.push({ key: "late", tone: "danger", title: `늦은 주문 ${lateOrders.length}건`, late: `${smElapsed(minutesSince(lateOrders[0].createdAt))} · 늦음`,
    detail: [lateOrders[0].tableLabel, firstItem(lateOrders[0]), orderLabel(lateOrders[0], autoAccept)].filter(Boolean).join(" · "), action: { href: `${menuBase}/kitchen`, label: "주방 보기" } });
  if (pendingCalls.length) todos.push({ key: "calls", tone: "accent", title: `호출 ${pendingCalls.length}건`,
    detail: byOldest(pendingCalls).slice(0, 2).map(call => `${call.tableLabel} ${call.requestLabel}`).join(" · "), action: { href: `${menuBase}/calls`, label: "호출 보기" } });
  if (servedUnpaid.length) todos.push({ key: "unpaid", tone: "neutral", title: `서빙 완료 · 미결제 ${servedUnpaid.length}건`,
    detail: labels(servedUnpaid), action: { href: `${menuBase}/orders`, label: "결제하러" } });
  // 연결 끊김 (2026-12-14): a tablet unused for 30 days loses its connection and its tablet order/call switch off.
  const lostTablets = terminalSync?.lost ?? [];
  if (lostTablets.length) todos.push({ key: "devices", tone: "danger", title: `태블릿 연결이 끊긴 곳 ${lostTablets.length}곳`,
    detail: `${labels(lostTablets.map(point => ({ tableLabel: point.label })))} · 다시 연결해야 태블릿으로 주문 · 호출을 받아요`,
    action: { href: `${menuBase}/tables`, label: "다시 연결하러" } });
  // 받는 곳이 없어 저절로 꺼진 주문·호출 받기 (2026-12-14): told for 7 days, until it is turned on again.
  const ownSettings = reception.settingsData?.settings;
  const autoOff = (["orders", "calls"] as const).filter(feature => {
    const at = ownSettings?.receptionAutoOff?.[feature];
    return at && now - Date.parse(at) < 7 * 86_400_000 && !(feature === "orders" ? ownSettings?.orderEnabled : ownSettings?.callEnabled);
  });
  if (autoOff.length) {
    const what = autoOff.map(feature => feature === "orders" ? "주문" : "호출").join(" · ");
    todos.push({ key: "reception-off", tone: "danger", title: `${what} 받기가 꺼졌어요`,
      detail: `${what}을 받는 테이블이 없어서 저절로 꺼졌어요 · 테이블별로 켠 뒤 위쪽 스위치를 다시 켜 주세요`,
      action: { href: `${menuBase}/tables`, label: "테이블 배치로" } });
  }
  // 자동 인쇄 기기 (2026-12-14): orders are being taken but no 자동 인쇄 device has reported for two minutes.
  if (printStations?.offline && ownSettings?.orderEnabled) todos.push({ key: "printer", tone: "danger", title: "주방 프린터 화면이 꺼져 있어요",
    detail: `자동 인쇄 기기가 ${printStations.minutes}분째 응답이 없어요 · 그 기기에서 매장 운영 화면을 열어 두면 새 주문이 인쇄돼요`,
    action: { href: `${menuBase}/orders/settings?tab=print`, label: "인쇄 설정 보기" } });
  if (activePickup.length) todos.push({ key: "pickup", tone: "neutral", title: `픽업 번호 ${activePickup.length}건`, action: { href: `${menuBase}/pickup`, label: "픽업 번호 보기" } });
  const showTodo = Boolean(orderData || callData || pickupData);

  const can = (permission: Parameters<typeof selectedSite.permissions.includes>[0]) => selectedSite.permissions.includes(permission);
  const favoriteOptions: AmOpsFavoriteOption[] = [
    can("menu.edit") && { key: "soldout", label: "메뉴 품절 처리", href: `${menuBase}/edit?tab=menu`, icon: <Package /> },
    can("menu.edit") && { key: "edit", label: "메뉴판 편집", href: `${menuBase}/edit`, icon: <Pencil /> },
    access.orders && { key: "kitchen", label: "주방 화면", href: `${menuBase}/kitchen`, icon: <ChefHat />, newWindow: true },
    selectedSite.canManageQr && { key: "qr", label: "테이블 QR 인쇄", href: `${menuBase}/${selectedSite.tableSetupAvailable && can("table.manage") ? "tables" : "qr"}`, icon: <QrCode /> },
    access.pickup && { key: "board", label: "고객 대기판", href: `/pickup/${encodeURIComponent(selectedSite.slug)}`, icon: <Monitor />, newWindow: true },
    access.sales && { key: "sales", label: "매출", href: `${menuBase}/sales`, icon: <BarChart3 /> },
    access.calls && can("call.manage") && { key: "call-items", label: "호출 항목", href: `${menuBase}/calls/settings#call-items`, icon: <BellRing /> },
    selectedSite.isOwner && { key: "staff", label: "직원 관리", href: "/mypage/staff", icon: <Users /> },
  ].filter(Boolean) as AmOpsFavoriteOption[];

  const today = salesData?.summary.today;
  const titleTools = <>
    {access.orders ? <AmOpsNewWindowLink href={`${menuBase}/kitchen`} className="am-sm-headbtn"><ChefHat aria-hidden="true" />주방 화면<ArrowUpRight className="am-sm-nw" aria-hidden="true" /></AmOpsNewWindowLink> : null}
    {access.pickup ? <AmOpsNewWindowLink href={`/pickup/${encodeURIComponent(selectedSite.slug)}`} className="am-sm-headbtn"><Monitor aria-hidden="true" />고객 대기판<ArrowUpRight className="am-sm-nw" aria-hidden="true" /></AmOpsNewWindowLink> : null}
  </>;

  return (
    <StoreOperationsShell sites={operationsContext.sites} selectedSite={selectedSite} activeSection="dashboard" canvas="muted" look="editorial" titleTools={titleTools} titleMeta={todayLabel()}
      reception={reception} liveStatus={orderData || callData || pickupData ? <OperationsDashboardRefresh live /> : null}>
      <div className="am-sm">
        <SectionHeader titleHidden title="요약"/>
        {permissionNotice ? <div className="am-sm-notice"><PermissionNotice message={permissionNotice} /></div> : null}
        {showSetup ? <SmSetup steps={setupSteps} /> : null}

        <SmStrip label="오늘 숫자">
          <SmNum label="처리할 주문" off={!orderData} hot={Boolean(orderData && openOrders.length)}
            value={orderData ? openOrders.length.toLocaleString("ko-KR") : "–"} unit={orderData ? "건" : undefined}
            sub={orderData && showSetup && !openOrders.length && ownSettings && !ownSettings.orderEnabled ? "주문을 켜면 여기에 보여요" : orderData ? `${autoAccept ? "조리 전" : `접수 전 ${waitingOrders.length} · 조리 전`} ${autoAccept ? waitingOrders.length : acceptedOrders.length} · 조리 중 ${cookingOrders.length} · 서빙 대기 ${readyOrders.length}` : access.orders ? "주문 정보를 불러오지 못했어요" : "주문을 켜면 보여요"}
            href={access.orders ? `${menuBase}/orders` : null} />
          <SmNum label="기다리는 호출" off={!callData} hot={Boolean(callData && pendingCalls.length)}
            value={callData ? pendingCalls.length.toLocaleString("ko-KR") : "–"} unit={callData ? "건" : undefined}
            sub={callData ? oldestCall ? `가장 오래된 것 ${minutesSince(oldestCall.createdAt)}분 전` : "기다리는 호출이 없어요" : access.calls ? "호출 정보를 불러오지 못했어요" : "호출을 켜면 보여요"}
            href={access.calls ? `${menuBase}/calls` : null} />
          {canReadSales ? <>
            <SmNum label="오늘 결제 완료" off={!today}
              value={today ? today.collectedAmount.toLocaleString("ko-KR") : "–"} unit={today ? "원" : undefined}
              sub={today ? `결제 ${today.paidOrderCount.toLocaleString("ko-KR")}건 · 미결제 ${unpaidOrders.length.toLocaleString("ko-KR")}건` : "매출 정보를 불러오지 못했어요"}
              href={`${menuBase}/sales`} />
            <SmNum label="오늘 들어온 주문" off={!today}
              value={today ? today.orderCount.toLocaleString("ko-KR") : "–"} unit={today ? "건" : undefined}
              sub={today ? today.paidOrderCount ? `결제 1건 평균 ${Math.round(today.collectedAmount / today.paidOrderCount).toLocaleString("ko-KR")}원` : "결제가 생기면 평균 금액이 보여요" : "매출 정보를 불러오지 못했어요"}
              href={`${menuBase}/sales`} />
          </> : <>
            <SmNum label="운영 테이블" off={!tableData}
              value={tableData ? activeTables.length.toLocaleString("ko-KR") : "–"} unit={tableData ? `/ ${tableData.tables.length.toLocaleString("ko-KR")}` : undefined}
              sub={tableData ? `등록 테이블 ${tableData.tables.length.toLocaleString("ko-KR")}개` : canReadTables ? "테이블 정보를 불러오지 못했어요" : "테이블을 등록하면 보여요"}
              href={canReadTables ? `${menuBase}/tables` : null} />
            <SmNum label="활성 대기번호" off={!pickupData}
              value={pickupData ? activePickup.length.toLocaleString("ko-KR") : "–"} unit={pickupData ? "건" : undefined}
              sub={pickupData ? `오늘 등록 ${pickupData.entries.length.toLocaleString("ko-KR")}건` : access.pickup ? "대기번호 정보를 불러오지 못했어요" : "대기번호를 켜면 보여요"}
              href={access.pickup ? `${menuBase}/pickup` : null} />
          </>}
        </SmStrip>
        {showSetup ? <SmLocked items={lockedFeatures} /> : null}

        {showTodo || access.orders || access.calls ? <SmWork single={!showTodo || !(access.orders || access.calls)}>
          {showTodo ? <SmBox title="지금 할 일" count={todos.length}>
            <SmTodo items={todos} empty="다 처리했어요 · 새 일이 생기면 여기에 떠요" />
          </SmBox> : null}
          {access.orders || access.calls ? <SmSide>
            {access.orders ? <SmBox title="최근 주문" tools={<Link href={`${menuBase}/orders`}>카운터로</Link>}>
              {recentOrders.length ? <SmRows label="최근 주문" kind="orders">{recentOrders.map(order => <li key={order.id}>
                <span data-cell="time">{shortTime(order.createdAt)}</span>
                <span data-cell="table">{order.tableLabel}</span>
                <span data-cell="text">{firstItem(order)}</span>
                <SmStatus tone={orderTone(order, autoAccept)}>{orderLabel(order, autoAccept)}</SmStatus>
                <span data-cell="amount">{order.totalAmount.toLocaleString("ko-KR")}</span>
              </li>)}</SmRows> : <SmEmpty>{orderData ? "진행 중인 주문이 없어요" : "주문 정보를 불러오지 못했어요"}</SmEmpty>}
            </SmBox> : null}
            {access.calls ? <SmBox title="최근 호출" tools={<Link href={`${menuBase}/calls`}>호출 처리로</Link>}>
              {recentCalls.length ? <SmRows label="최근 호출" kind="calls">{recentCalls.map(call => <li key={call.id}>
                <span data-cell="time">{relative(minutesSince(call.createdAt))}</span>
                <span data-cell="table">{call.tableLabel}</span>
                <span data-cell="text">{call.requestLabel}</span>
                <SmStatus tone={CALL_TONES[call.status] ?? "neutral"}>{CALL_STATUS_LABELS[call.status] ?? call.status}</SmStatus>
              </li>)}</SmRows> : <SmEmpty>{callData ? "들어온 호출이 없어요" : "호출 정보를 불러오지 못했어요"}</SmEmpty>}
            </SmBox> : null}
          </SmSide> : null}
        </SmWork> : null}

        <AmOpsFavorites options={favoriteOptions} />
      </div>
    </StoreOperationsShell>
  );
}

const STAGE_LABELS: Record<string, string> = { received: "접수 전", accepted: "조리 전", cooking: "조리 중", ready: "서빙 대기", served: "서빙 완료" };
function orderLabel(order: { status: string; paymentStatus: string; acceptStage?: string }, autoAccept: boolean) {
  // Same words as the order screen: an order already taken (staff orders, 접수하기) is 조리 전, never 접수 전.
  if (order.acceptStage) return order.acceptStage === "waiting" ? "접수 전" : "조리 전";
  if (autoAccept && order.status === "received") return "조리 전";
  return order.status === "served" && order.paymentStatus === "unpaid" ? "서빙 완료 · 미결제" : STAGE_LABELS[order.status] ?? order.status;
}
function orderTone(order: { status: string; paymentStatus: string; acceptStage?: string }, autoAccept: boolean): SmTone {
  if (order.acceptStage) return order.acceptStage === "waiting" ? "accent" : "neutral";
  if (autoAccept && order.status === "received") return "neutral";
  if (order.status === "served") return order.paymentStatus === "unpaid" ? "neutral" : "success";
  return order.status === "received" ? "accent" : order.status === "ready" ? "success" : order.status === "cooking" ? "info" : "neutral";
}
function relative(minutes: number) {
  return minutes < 1 ? "방금" : minutes < 60 ? `${minutes}분 전` : `${Math.floor(minutes / 60)}시간 전`;
}

function PermissionNotice({ message }: { message: string }) {
  return <AnnouncementBar label="권한 안내">{message}</AnnouncementBar>;
}
