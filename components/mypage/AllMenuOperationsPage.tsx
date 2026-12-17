import { SectionHeader } from "@/app/components/ui/section-header";
import { AmNotice } from "@/components/renewal";
import { amStageTone } from "@/components/renewal/AmOps";
import { SmBox, SmEmpty, SmMenuTag, SmRows, SmStatus, type SmTone } from "@/components/renewal/AmSm";
import StoreOperationsShell from "./StoreOperationsShell";
import OperationsDashboardRefresh from "./OperationsDashboardRefresh";
import AllMenuStatusOverview, { type AllMenuSiteCounts } from "./AllMenuStatusOverview";
import { allMenuOperationSites } from "@/lib/all-menu-operations";
import { listAllMenuOrders, listAllMenuCalls } from "@/lib/server/all-menu-operations-service";
import type { StoreOperationsSite } from "@/lib/server/store-operations-context";
import { loadAllMenuOperationOverviews } from "@/lib/server/operation-overview-service";
import type { OperationSiteOverview } from "@/lib/operation-overview";
import { AmOpsBrandMark } from "@/components/renewal/AmOpsShell";

/** The menu's name as a small tag with its colour mark (same colour as the top menu picker). */
function MenuTag({ source }: { source?: { menuSiteId: string; menuSiteName: string } }) {
  const name = source?.menuSiteName ?? "확인 불가";
  return <SmMenuTag name={name} mark={source ? <AmOpsBrandMark name={name} colorKey={source.menuSiteId}/> : null}/>;
}

function LoadNotice({ failures }: { failures: string[] }) {
  return failures.length ? <AmNotice tone="error" role="alert">{failures.join(", ")}의 내역을 불러오지 못했어요. 보이는 건수에는 들어 있지 않아요. 새로고침해 주세요.</AmNotice> : null;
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
        <SmBox title="최근 주문">
          {orders.orders.length ? <SmRows label="최근 주문" kind="orders">{orders.orders.slice(0, 5).map(order => <li key={order.id} data-menu="true">
            <span data-cell="time">{shortTime(order.createdAt)}</span>
            <MenuTag source={orders.sources[order.id]}/>
            <span data-cell="text"><b>{order.tableLabel}</b> {order.items[0]?.name ?? ""}</span>
            <SmStatus tone={stageTone(order)}>{stageLabel(order)}</SmStatus>
            <span data-cell="amount">{order.totalAmount.toLocaleString("ko-KR")}</span>
          </li>)}</SmRows> : <SmEmpty>{orders.failures.length ? "주문 정보를 불러오지 못했어요" : "진행 중인 주문이 없어요"}</SmEmpty>}
        </SmBox>
        <SmBox title="최근 호출">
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
