import { notFound } from "next/navigation";
import WindowsConnectorBridge from "@/components/mypage/WindowsConnectorBridge";
import { AmOpsBrandMark, AmOpsShell, type AmOpsNavItem } from "@/components/renewal/AmOpsShell";
import OperationFeatureNavigation from "@/components/mypage/OperationFeatureNavigation";
import OperationFeatureToggle from "@/components/mypage/OperationFeatureToggle";
import OperationsDashboardRefresh from "@/components/mypage/OperationsDashboardRefresh";
import { AmOpsState } from "@/components/renewal/AmOps";
import AmOpsClock from "@/components/renewal/AmOpsClock";
import AmOpsFullscreen from "@/components/renewal/AmOpsFullscreen";
import AmOpsAccount from "@/components/renewal/AmOpsAccount";
import OrderDashboard from "@/app/mypage/menus/[menuId]/orders/OrderDashboard";
import { floorCellRect } from "@/lib/menu-floor-plan";
import type { OrderDashboardOrder } from "@/lib/server/order-management-service";
import type { OperationsFloorPlan } from "@/lib/operations-history";
import type { OrderManagementActionState } from "@/app/mypage/menus/[menuId]/orders/action-state";

export const metadata = { title: "Counter fixture", robots: { index: false, follow: false } };

const SITE = "00000000-0000-4000-8000-0000000000c1";

type Line = [name: string, quantity: number, price: number, options?: string];
function order(now: number, id: number, table: string, minutes: number, status: string, lines: Line[], extra: Partial<OrderDashboardOrder> = {}): OrderDashboardOrder {
  const at = new Date(now - minutes * 60_000).toISOString();
  const items = lines.map(([name, quantity, price, options], index) => ({
    id: `${id}-${index}`, name, basePrice: price, optionPrice: 0, unitPrice: price, quantity, lineTotal: price * quantity,
    options: options ? [{ groupName: "옵션", valueName: options, priceDelta: 0 }] : [],
  }));
  return {
    id: `order-${id}`, tableId: table, orderNumber: id, tableLabel: table.toUpperCase(), status, nextStatus: null,
    paymentStatus: "unpaid", paymentMethod: null, requestText: null, totalAmount: items.reduce((sum, item) => sum + item.lineTotal, 0),
    currency: "KRW", createdAt: at, updatedAt: at, statusUpdatedBy: null, paymentCompletedBy: null,
    paymentCompletedAt: null, cancellationReason: null, canCancelUnpaid: status === "received" || status === "accepted", canMarkManualPayment: true,
    items, ...extra,
  };
}

const item = (id: string, name: string, price: number) => ({ id, name, price, optionGroups: [] });
async function loadSampleCatalog() {
  "use server";
  return { catalog: [
    { id: "coffee", name: "커피", items: [item("m1", "아메리카노", 4500), item("m2", "카페 라떼", 5000), item("m3", "바닐라 라떼", 5500), item("m4", "콜드브루", 5500), item("m5", "플랫 화이트", 5500), item("m6", "에스프레소", 4000), item("m7", "카푸치노", 5000), item("m8", "디카페인 아메리카노", 5000)],
      soldOut: [{ id: "s1", name: "시즌 라떼", price: 6000 }] },
    { id: "bakery", name: "베이커리", items: [item("b1", "크루아상", 4500), item("b2", "스콘", 3800)] },
    { id: "pasta", name: "파스타", items: [item("p1", "트러플 파스타", 24000), item("p2", "뇨끼", 18000)] },
  ] };
}
/** `?pay=1` (2026-12-17): the order "goes in" so 지금 받음 · 카드 can open the payment app (nothing is saved). */
async function submitSampleOrder(accept: boolean) {
  "use server";
  return accept ? { orderId: "00000000-0000-4000-8000-000000000999" } : { error: "시험 화면이라 주문을 넣지 않아요." };
}

async function sampleMutation(): Promise<OrderManagementActionState> {
  "use server";
  return { status: "error", orderId: null, message: "시험 화면이라 저장하지 않아요." };
}

/** Request time for the sample orders (a server-only fixture, so read outside render rules). */
function sampleNow() {
  return new Date().getTime();
}

/** Local sample data only: the 카운터 screen with a gridded room (?view=history for 주문 이력, &days=2 or &days=year for a list over several days, &empty=1 for none). Never reads a customer menu. */
export default async function CounterFixture({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const query = await searchParams;
  const history = query.view === "history";
  const pay = query.pay === "1";
  // 이용가이드 카운터 장면 (2027-01-02): ?guide=flow, or flow-new / -accepted / -cooking / -ready / -served with 테이블 2's order at that stage.
  const flow = typeof query.guide === "string" && query.guide.startsWith("flow") ? query.guide.slice(5) || "none" : null;
  const store = flow ? "REAL MATCHA" : "메종 마레 성수";
  const now = sampleNow();
  const older = query.days === "year" ? 370 * 1440 : query.days ? 1440 : 0;
  const tables = ["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8", "k1", "t9", "t10", "t11"];
  const grid = { columns: 4, rows: query.rows === "5" ? 5 : 3 };
  const floorPlan: OperationsFloorPlan = {
    available: true, revision: 1,
    document: {
      layoutVersion: 3,
      rooms: [{ id: "hall", name: "1층 홀", aspectRatio: 16 / 9, gridSize: 4, gridRows: grid.rows }, { id: "terrace", name: "테라스", aspectRatio: 16 / 9, gridSize: 3, gridRows: 2 }],
      placements: tables.map((id, index) => ({ pointId: id, roomId: "hall", ...floorCellRect(grid, index % 4, Math.floor(index / 4)) })),
      memberships: tables.map(id => ({ pointId: id, roomId: "hall" })),
    },
    points: tables.map(id => ({ id, label: id === "k1" ? "키오스크 1" : flow ? `테이블 ${id.slice(1)}` : id.toUpperCase(), kind: id === "k1" ? "kiosk" : "table", status: "active" })),
  };
  const orders = [
    order(now, 1060, "t1", 3, "received", [["아메리카노", 2, 4500, "샷 추가 · 얼음 적게"], ["크루아상", 1, 10500]], { acceptStage: "waiting", important: { memo: "단골 · 아메리카노는 연하게" }, requestText: "포크 2개 주세요" }),
    order(now, 1052, "t2", 12, "cooking", [["뇨끼", 1, 18000], ["리코타 샐러드", 1, 16000]]),
    order(now, 1041, "t3", 1324, "served", [["Chardonnay", 1, 90000, "Bottle"], ["한우 안심", 1, 98000], ["제주 은도", 1, 42000], ["Non-alcohol pairing", 1, 60000], ["Champagne", 1, 143000]]),
    order(now, 1055, "t5", 9 + older, "ready", [["라자냐", 1, 21000], ["탄산수", 2, 3000]]),
    order(now, 1061, "t7", 1, "received", [["트러플 파스타", 2, 24000]], { acceptStage: "waiting" }),
    order(now, 1049, "t8", 17, "cooking", [["스테이크", 1, 45000], ["구운 감자", 1, 7000]], { important: { memo: null } }),
    order(now, 1046, "k1", 22 + older, "served", [["샌드위치", 3, 9900]]),
    // 카드로 먼저 결제한 주문 (2026-12-17): 환불 후 취소 → 결제 앱으로 카드 승인 취소.
    order(now, 1058, "t6", 6, "cooking", [["바닐라 라떼", 2, 5500], ["스콘", 1, 3800]], { paymentStatus: "manual_paid", paymentMethod: "manual_card", paymentCompletedAt: new Date(now - 5 * 60_000).toISOString() }),
    // 결합 주문 (2026-12-16): T9 + T10 + T11 combined, one order still cooking.
    order(now, 1062, "t9", 40, "served", [["아메리카노", 2, 5000, "샷 추가"], ["치즈케이크", 1, 7500]], { settlementGroupId: "g1" }),
    order(now, 1068, "t9", 21, "served", [["레몬 에이드", 1, 6500]], { settlementGroupId: "g1" }),
    order(now, 1063, "t10", 38, pay ? "served" : "cooking", [["트러플 파스타", 2, 18000, "면 적게"]], { settlementGroupId: "g1" }),
    order(now, 1071, "t10", 12, "served", [["리코타 샐러드", 1, 14000]], { settlementGroupId: "g1" }),
    order(now, 1065, "t11", 30, "served", [["스테이크", 1, 38000, "미디엄"]], { settlementGroupId: "g1" }),
    // 테이블 없는 주문 (2026-12-18): on the hidden counter point, shown in the 포장 · 매장 tab.
    order(now, 1072, "counter", 4, "cooking", [["아이스 라떼", 2, 5500], ["소금빵", 2, 3800]], { serviceMode: "takeout", tableLabel: "포장" }),
    order(now, 1073, "counter", 2, "accepted", [["아메리카노", 1, 4500]], { serviceMode: "here", tableLabel: "매장 · 자리 미정" }),
    order(now, 1069, "counter", 9, "ready", [["딸기 케이크", 1, 7500]], { serviceMode: "takeout", tableLabel: "포장", paymentStatus: "manual_paid", paymentMethod: "manual_card" }),
  ].filter(() => query.empty !== "1" && !query.guide).concat(
    // 이용가이드 카드 결제 장면 (2027-01-02): ?guide=before has one table ready to pay, ?guide=after is the same board once paid.
    flow ? [
      order(now, 1055, "t5", 9, "cooking", [["말차 라떼", 2, 6000], ["레몬 마들렌", 1, 3000]]),
      ...(flow === "none" ? [] : [order(now, 1056, "t2", 1, flow === "new" ? "received" : flow, [["아메리카노", 2, 4000, "샷 추가"], ["버터 크루아상", 1, 3800]], flow === "new" ? { acceptStage: "waiting" } : flow === "ready" ? { nextStatus: "served" } : {})]),
    ] : query.guide ? [
      order(now, 1055, "t5", 6, "cooking", [["라자냐", 1, 21000], ["탄산수", 2, 3000]]),
      order(now, 1056, "t7", 4, "ready", [["트러플 파스타", 1, 24000]]),
      ...(query.guide === "before" ? [order(now, 1054, "t2", 9, "served", [["아메리카노", 2, 4500], ["크루아상", 1, 4500]])] : []),
    ] : [],
  ).map(item => ({ ...item, tableLabel: floorPlan.points.find(point => point.id === item.tableId)?.label ?? item.tableLabel }));
  const items: AmOpsNavItem[] = [
    { key: "home", label: "요약", group: "home", href: "#" },
    { key: "orders", label: "카운터", group: "live", href: "#", active: true, count: flow ? (flow === "new" ? 1 : 0) : 2 },
    { key: "kitchen", label: "주방", group: "live", href: "#", count: flow ? 1 : 5 },
    { key: "pickup", label: "픽업 요청", group: "live", href: "#" },
    { key: "calls", label: "호출 처리", group: "live", href: "#", count: flow ? 0 : 2 },
    { key: "tables", label: "테이블 배치", group: "manage", href: "#" },
    { key: "sales", label: "매출", group: "manage", href: "#" },
    { key: "settings", label: "설정", group: "manage", href: "#" },
  ];
  return <AmOpsShell canvas="muted" look="editorial" title="카운터" items={items}
    tabs={<OperationFeatureNavigation menuId={SITE} feature="orders" orderHistory={history} historyAvailable canConfigure count={flow ? (flow === "none" ? 1 : 2) : 7} />}
    brand={<AmOpsBrandMark name={store} colorKey={SITE} />}
    status={<>
      <OperationsDashboardRefresh live poll={false} renderedAt={now} />
      <AmOpsState on control><OperationFeatureToggle menuId={SITE} feature="orders" enabled canEnable activeTablesReady toolbarLabel="주문 받기" /></AmOpsState>
      <AmOpsState on control><OperationFeatureToggle menuId={SITE} feature="calls" enabled canEnable activeTablesReady toolbarLabel="호출 받기" /></AmOpsState>
      <AmOpsClock />
      <AmOpsFullscreen labelled={false} />
    </>}
    account={<AmOpsAccount userId="00000000-0000-4000-8000-0000000000aa" email="owner@example.com" name="김사장" avatarUrl={null} owner />} selector={<span className="am-ops-site-name">{store}</span>}>
    <WindowsConnectorBridge />
    <OrderDashboard menuSiteId={SITE} menuSiteName={store} orders={orders} floorPlan={floorPlan} autoRefresh={false}
      view={history
        ? { kind: "history", filters: {} as never, totalCount: orders.length, olderCursor: null, newerCursor: null, tables: [], rooms: [{ id: "hall", name: "1층 홀" }, { id: "terrace", name: "테라스" }], handlers: [] }
        : { kind: "current", filters: {} as never, totalCount: null, olderCursor: null, newerCursor: null, tables: [] }}
      permissions={{ canManage: true, canManageKitchen: true, canCancelUnpaid: true, canMarkManualPayment: true }}
      autoAccept={false} manualOrderActions={{ load: loadSampleCatalog, submit: submitSampleOrder.bind(null, pay) }}
      moveAction={sampleMutation} mutationAction={sampleMutation}
      settlementGroups={query.guide ? [] : [{ id: "g1", tableIds: ["t9", "t10", "t11"] }]} settlementAction={sampleMutation} />
  </AmOpsShell>;
}
