import { redirect } from "next/navigation";
import { SectionHeader } from "@/app/components/ui/section-header";
import Link from "next/link";
import { AmNotice } from "@/components/renewal";
import { AmOpsTabs, amStageTone } from "@/components/renewal/AmOps";
import { SmBox, SmEmpty, SmMenuTag, SmRows, SmStatus, type SmTone } from "@/components/renewal/AmSm";
import StoreOperationsShell from "./StoreOperationsShell";
import OperationsViewLayout from "./OperationsViewLayout";
import OperationsDashboardRefresh from "./OperationsDashboardRefresh";
import AllMenuStatusOverview, { type AllMenuSiteCounts } from "./AllMenuStatusOverview";
import InfoTooltip from "@/components/ui/InfoTooltip";
import OrderDashboard from "@/app/mypage/menus/[menuId]/orders/OrderDashboard";
import CallDashboard from "@/app/mypage/menus/[menuId]/calls/CallDashboard";
import { ALL_MENU_SITE_ID, allMenuListFloor, allMenuOperationSites, type AllMenuFeature } from "@/lib/all-menu-operations";
import type { OrderHistorySearch } from "@/lib/order-history-query";
import { isStoreOperationsAvailable } from "@/lib/product-focus-policy";
import { listAllMenuOrders, listAllMenuCalls } from "@/lib/server/all-menu-operations-service";
import { getStoreOperationsContext, type StoreOperationsSite } from "@/lib/server/store-operations-context";
import { createClient } from "@/lib/supabase/server";
import { loadAllMenuOperationOverviews } from "@/lib/server/operation-overview-service";
import type { OperationSiteOverview } from "@/lib/operation-overview";
import { operationMenuTargets } from "@/lib/operation-menu-targets";
import OperationMenuTarget from "./OperationMenuTarget";
import { AmOpsBrandMark } from "@/components/renewal/AmOpsShell";

/** The menu's name as a small tag with its colour mark (same colour as the top menu picker). */
function MenuTag({ source }: { source?: { menuSiteId: string; menuSiteName: string } }) {
  const name = source?.menuSiteName ?? "확인 불가";
  return <SmMenuTag name={name} mark={source ? <AmOpsBrandMark name={name} colorKey={source.menuSiteId}/> : null}/>;
}

function LoadNotice({ failures }: { failures: string[] }) {
  return failures.length ? <AmNotice tone="error" role="alert">{failures.join(", ")}의 내역을 불러오지 못했어요. 보이는 건수에는 들어 있지 않아요. 새로고침해 주세요.</AmNotice> : null;
}

function EmptyScope({ feature }: { feature: AllMenuFeature }) {
  return <p role="status" className="am-ops-rows-empty">{feature === "orders" ? "주문" : "호출"}을 함께 볼 수 있는 메뉴판이 없어요.</p>;
}

export default async function AllMenuOperationsPage({ feature, search = {} }: { feature: AllMenuFeature; search?: OrderHistorySearch }) {
  if (!isStoreOperationsAvailable()) redirect("/mypage?tab=menus");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(`/mypage/operations/${feature}`)}`);
  const { sites } = await getStoreOperationsContext();
  const history = search.tab === "history";
  const path = `/mypage/operations/${feature}`;
  const orders = feature === "orders" ? await listAllMenuOrders(sites, search) : null;
  const calls = feature === "calls" ? await listAllMenuCalls(sites) : null;
  const result = orders ?? calls!;
  const loaded = result.siteCount > result.failures.length;
  const settingsTargets = operationMenuTargets(sites, feature === "orders" ? "order-settings" : "call-settings");
  const openCount = orders && !history ? orders.orders.filter(order => order.status !== "served" && order.status !== "cancelled").length : undefined;
  const callCount = calls ? calls.calls.filter(call => call.status === "pending" || call.status === "acknowledged").length : undefined;
  const help = <InfoTooltip label="전체 메뉴판 안내"><p>권한이 있는 베이직·다이닝 메뉴판의 내역을 함께 보여 줘요. 처리 권한과 알림 설정은 메뉴판마다 따로예요.</p><p>{feature === "calls" ? "메뉴판마다 최근 100건을 보여 주고 15초마다 새로 불러와요." : history ? "고른 기간의 주문 이력을 모든 메뉴판에서 찾아요." : "진행 중 · 미결제 주문은 날짜와 관계없이 15초마다 새로 불러와요."}</p><p>테이블 · QR · 접수 설정은 메뉴판을 하나 골라서 바꿔 주세요.</p></InfoTooltip>;
  return <StoreOperationsShell sites={sites} selectedSite={null} allMenus activeSection={feature} canvas="muted" look={feature === "orders" ? "editorial" : undefined}
    title={feature === "orders" && history ? "주문 이력" : undefined}
    tabs={feature === "orders" ? <AmOpsTabs label="주문 화면" items={[
      { label: "처리할 주문", href: path, active: !history, count: openCount },
      { label: "주문 이력", href: `${path}?tab=history`, active: history },
    ]}/> : <AmOpsTabs label="호출 화면" items={[
      { label: "지금 호출", href: path, active: !history, count: callCount },
      { label: "호출 내역", href: `${path}?tab=history`, active: history },
    ]}/>}
    titleTools={<>{help}
      {settingsTargets.length ? <OperationMenuTarget renewal label={feature === "orders" ? "주문 설정" : "호출 설정"} items={settingsTargets}/> : null}
    </>}>
    <OperationsViewLayout title={feature === "orders" ? "주문 관리" : "호출 관리"} selectable={false}>
      <LoadNotice failures={result.failures}/>
      {!result.siteCount ? <EmptyScope feature={feature}/> : null}
      {orders && loaded ? <OrderDashboard menuSiteId={ALL_MENU_SITE_ID} menuSiteName="전체 메뉴판" floorPlan={allMenuListFloor}
        orders={orders.orders} view={orders.view} recordSources={orders.sources} arrivalGroups={orders.arrivals} historyPath={path}
        permissions={{ canManage: false, canCancelUnpaid: false, canMarkManualPayment: false }}/> : null}
      {calls && loaded ? <CallDashboard menuSiteId={ALL_MENU_SITE_ID} view={history ? "history" : "now"} calls={calls.calls} floorPlan={allMenuListFloor} recordSources={calls.sources} arrivalGroups={calls.arrivals}/> : null}
      {result.failures.length && !loaded ? <OperationsDashboardRefresh/> : null}
    </OperationsViewLayout>
  </StoreOperationsShell>;
}

function todayLabel() {
  const parts = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", weekday: "short" }).formatToParts(new Date());
  const part = (type: string) => parts.find(item => item.type === type)?.value ?? "";
  return `${part("month")}월 ${part("day")}일 (${part("weekday")})`;
}
const shortTime = (value: string) => new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value));

export async function AllMenuOperationsDashboard({ sites }: { sites: StoreOperationsSite[] }) {
  const [orders, calls, overviews] = await Promise.all([listAllMenuOrders(sites), listAllMenuCalls(sites), loadAllMenuOperationOverviews(sites)]);
  return <StoreOperationsShell sites={sites} selectedSite={null} allMenus activeSection="dashboard" canvas="muted" look="editorial"
    titleMeta={`${todayLabel()} · 메뉴판 ${overviews.length}개`} liveStatus={<OperationsDashboardRefresh live/>}>
    <AllMenuOperationsDashboardContent sites={sites} orders={orders} calls={calls} overviews={overviews}/>
  </StoreOperationsShell>;
}

const CALL_LABELS: Record<string, string> = { pending: "기다리는 중", acknowledged: "확인 중", completed: "처리 완료", cancelled: "손님 취소" };
const CALL_TONES: Record<string, SmTone> = { pending: "accent", acknowledged: "info", completed: "success", cancelled: "neutral" };
const STAGE_WORDS: Record<string, string> = { received: "조리 전", accepted: "조리 전", cooking: "조리 중", ready: "서빙 대기", served: "서빙 완료", cancelled: "주문 취소" };
/** Same words as the counter: 접수 전 only while an order waits for 접수하기, served and unpaid reads 서빙 완료 · 미결제. */
function stageLabel(order: { status: string; paymentStatus?: string; acceptStage?: string }) {
  if (order.acceptStage) return order.acceptStage === "waiting" ? "접수 전" : "조리 전";
  if (order.status === "served" && order.paymentStatus === "unpaid") return "서빙 완료 · 미결제";
  return STAGE_WORDS[order.status] ?? order.status;
}
function stageTone(order: { status: string; paymentStatus?: string; acceptStage?: string }): SmTone {
  if (order.acceptStage) return order.acceptStage === "waiting" ? "accent" : "neutral";
  if (order.status === "served" && order.paymentStatus === "unpaid") return "neutral";
  return amStageTone(order.status) as SmTone;
}

/** 전체 메뉴판 dashboard, OpsSubC7 17: numbers, one row per menu, then recent orders and calls with the menu's name. */
export function AllMenuOperationsDashboardContent({ sites, orders, calls, overviews }: {
  sites: StoreOperationsSite[];
  orders: Awaited<ReturnType<typeof listAllMenuOrders>>;
  calls: Awaited<ReturnType<typeof listAllMenuCalls>>;
  overviews: OperationSiteOverview[];
}) {
  const orderSites = allMenuOperationSites(sites, "orders"), callSites = allMenuOperationSites(sites, "calls");
  const openOrders = orders.orders.filter(order => order.status !== "served" && order.status !== "cancelled");
  const pendingCalls = calls.calls.filter(call => call.status === "pending");
  const counts: AllMenuSiteCounts = {};
  // A menu that could not be read shows "–", never 0.
  for (const site of orderSites) counts[site.menuSiteId] = { orders: orders.failures.includes(site.name || "이름 없는 메뉴판") ? null : 0 };
  for (const site of callSites) counts[site.menuSiteId] = { ...counts[site.menuSiteId], calls: calls.failures.includes(site.name || "이름 없는 메뉴판") ? null : 0 };
  for (const order of openOrders) { const id = orders.sources[order.id]?.menuSiteId, entry = id ? counts[id] : null; if (entry && typeof entry.orders === "number") entry.orders += 1; }
  for (const call of pendingCalls) { const id = calls.sources[call.id]?.menuSiteId, entry = id ? counts[id] : null; if (entry && typeof entry.calls === "number") entry.calls += 1; }
  const failedOverviews = overviews.filter(item => item.failed);
  const notices = [...new Set([...orders.failures, ...calls.failures])];
  return <div className="am-sm">
      <SectionHeader titleHidden title="요약"/>
      {notices.length || failedOverviews.length ? <div className="am-sm-notice"><LoadNotice failures={notices}/>
      {failedOverviews.length ? <AmNotice tone="error" role="alert">{failedOverviews.map(item => item.site.name || "이름 없는 메뉴판").join(", ")}의 운영 상태 일부를 불러오지 못했어요. 확인할 수 있는 정보만 보여 드려요. 새로고침해 주세요.</AmNotice> : null}</div> : null}
      <AllMenuStatusOverview overviews={overviews} counts={counts} activity={{
        orders: orders.siteCount ? orders.failures.length === orders.siteCount ? null : openOrders.length : undefined,
        calls: calls.siteCount ? calls.failures.length === calls.siteCount ? null : pendingCalls.length : undefined,
      }} side={<>
        <SmBox title="최근 주문" tools={orderSites.length ? <Link href="/mypage/operations/orders">카운터로</Link> : undefined}>
          {orders.orders.length ? <SmRows label="최근 주문" kind="orders">{orders.orders.slice(0, 5).map(order => <li key={order.id} data-menu="true">
            <span data-cell="time">{shortTime(order.createdAt)}</span>
            <MenuTag source={orders.sources[order.id]}/>
            <span data-cell="text"><b>{order.tableLabel}</b> {order.items[0]?.name ?? ""}</span>
            <SmStatus tone={stageTone(order)}>{stageLabel(order)}</SmStatus>
            <span data-cell="amount">{order.totalAmount.toLocaleString("ko-KR")}</span>
          </li>)}</SmRows> : <SmEmpty>{orders.failures.length ? "주문 정보를 불러오지 못했어요" : "진행 중인 주문이 없어요"}</SmEmpty>}
        </SmBox>
        <SmBox title="최근 호출" tools={callSites.length ? <Link href="/mypage/operations/calls">호출 처리로</Link> : undefined}>
          {calls.calls.length ? <SmRows label="최근 호출" kind="calls">{calls.calls.slice(0, 5).map(call => <li key={call.id} data-menu="true">
            <span data-cell="time">{shortTime(call.createdAt)}</span>
            <MenuTag source={calls.sources[call.id]}/>
            <span data-cell="text"><b>{call.tableLabel}</b> {call.requestLabel}</span>
            <SmStatus tone={CALL_TONES[call.status] ?? "neutral"}>{CALL_LABELS[call.status] ?? call.status}</SmStatus>
          </li>)}</SmRows> : <SmEmpty>{calls.failures.length ? "호출 정보를 불러오지 못했어요" : "들어온 호출이 없어요"}</SmEmpty>}
        </SmBox>
      </>}/>
    </div>;
}
