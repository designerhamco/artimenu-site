import type { KitchenAssignmentSetup } from "@/lib/server/kitchen-assignee-service";
import { notFound } from "next/navigation";
import { AmOpsBrandMark, AmOpsShell, type AmOpsNavItem } from "@/components/renewal/AmOpsShell";
import OperationsDashboardRefresh from "@/components/mypage/OperationsDashboardRefresh";
import OperationFeatureToggle from "@/components/mypage/OperationFeatureToggle";
import { AmOpsState } from "@/components/renewal/AmOps";
import AmOpsClock from "@/components/renewal/AmOpsClock";
import AmOpsFullscreen from "@/components/renewal/AmOpsFullscreen";
import AmOpsAccount from "@/components/renewal/AmOpsAccount";
import KitchenDashboard from "@/app/mypage/menus/[menuId]/kitchen/KitchenDashboard";
import type { KitchenOrder } from "@/lib/kitchen-order";

type KitchenStatus = KitchenOrder["status"];

export const metadata = { title: "Kitchen fixture", robots: { index: false, follow: false } };

const SITE = "00000000-0000-4000-8000-0000000000c1";

type Line = [name: string, quantity: number, options?: string, done?: boolean];
function order(now: number, id: number, table: string, minutes: number, status: KitchenStatus, lines: Line[], extra: Partial<KitchenOrder> = {}): KitchenOrder {
  const at = new Date(now - minutes * 60_000).toISOString();
  return {
    id: `order-${id}`, orderNumber: id, tableId: table, tableLabel: table.toUpperCase(), totalAmount: 30000, paymentStatus: "unpaid",
    status, createdAt: at, requestText: null,
    items: lines.map(([name, quantity, options, done], index) => ({
      id: `${id}-${index}`, name, quantity, done: Boolean(done), lineTotal: 10000,
      options: options ? [{ groupName: "옵션", valueName: options, kind: "product" as const }] : [],
    })),
    ...extra,
  };
}

// 조리 담당 (2026-12-16): sample people; ?assign=0 shows the kitchen without assignees.
const PEOPLE = [
  { userId: "00000000-0000-4000-8000-0000000000aa", name: "사장님", owner: true },
  { userId: "00000000-0000-4000-8000-0000000000b1", name: "박서연", owner: false, roleLabel: "주방 직원" },
  { userId: "00000000-0000-4000-8000-0000000000b2", name: "이준호", owner: false, roleLabel: "주방 직원" },
];
const WHO: Record<string, string | null> = { "트러플 파스타": PEOPLE[1].userId, "뇨끼": PEOPLE[1].userId, "스테이크": PEOPLE[2].userId, "구운 감자": PEOPLE[2].userId, "아메리카노": null, "리코타 샐러드": PEOPLE[1].userId };
function withAssignees(orders: KitchenOrder[]): KitchenOrder[] {
  return orders.map(entry => ({ ...entry, items: entry.items.map(item => item.name === "구운 감자" && item.quantity === 2
    ? { ...item, assignee: null, splits: [
      { id: `${item.id}-a`, label: "A", quantity: 1, assignee: PEOPLE[2].userId, done: false },
      { id: `${item.id}-b`, label: "B", quantity: 1, assignee: PEOPLE[1].userId, done: false },
    ] }
    : { ...item, assignee: WHO[item.name] ?? null }) }));
}

async function sampleSetup(): Promise<{ setup: KitchenAssignmentSetup; error?: undefined }> {
  "use server";
  const [owner, seo, jun] = PEOPLE.map(person => person.userId);
  return { setup: { people: PEOPLE, canEdit: true, available: true, settings: { assign: true, askFinish: true }, categories: [
    { id: "c1", name: "파스타", assignee: seo, items: [{ id: "i1", name: "트러플 파스타", assignee: null }, { id: "i2", name: "뇨끼", assignee: null }] },
    { id: "c2", name: "그릴", assignee: jun, items: [{ id: "i3", name: "스테이크", assignee: null }, { id: "i4", name: "구운 감자", assignee: owner }] },
    { id: "c3", name: "음료", assignee: null, items: [{ id: "i5", name: "아메리카노", assignee: null }] },
  ] } };
}

async function sampleMutation(): Promise<{ error?: string }> {
  "use server";
  return { error: "시험 화면이라 저장하지 않아요." };
}

function sampleNow() {
  return new Date().getTime();
}

/** Local sample data only: the 주방 screen (editorial look). Never reads a customer menu. */
export default async function KitchenFixture({ searchParams }: { searchParams: Promise<{ assign?: string; guide?: string }> }) {
  const query = await searchParams;
  // 이용가이드 주방 장면 (2027-01-02): ?guide=before, then 테이블 2's order at each step (new · cooking · flag · checked · ready).
  const guide = query.guide;
  const store = guide ? "REAL MATCHA" : "메종 마레 성수";
  const assign = query.assign !== "0" && !guide;
  if (process.env.NODE_ENV === "production") notFound();
  const now = sampleNow();
  const checked = guide === "checked" || guide === "ready";
  const orders = guide ? [
    ...(guide === "before" ? [] : [order(now, 1056, "t2", 1, guide === "new" ? "accepted" : guide === "ready" ? "ready" : "cooking", [["아메리카노", 2, "샷 추가", checked || guide === "flag"], ["버터 크루아상", 1, undefined, checked]], { tableLabel: "테이블 2" })]),
    order(now, 1055, "t5", 9, "cooking", [["말차 라떼", 2, undefined, true], ["레몬 마들렌", 1]], { tableLabel: "테이블 5" }),
  ] : [
    order(now, 1061, "t7", 1, "accepted", [["트러플 파스타", 2, "면 적게"]], { requestText: "한 접시는 치즈 빼 주세요" }),
    order(now, 1063, "t4", 0, "accepted", [["스테이크", 1, "미디엄 레어"], ["구운 감자", 2]], { paymentStatus: "manual_paid", paymentMethod: "manual_card" }),
    order(now, 1052, "t2", 12, "cooking", [["뇨끼", 1, undefined, true], ["리코타 샐러드", 1]]),
    order(now, 1049, "t8", 17, "cooking", [["스테이크", 1, "미디엄"], ["구운 감자", 1, undefined, true]], { important: { memo: "단골 · 덜 맵게" } }),
    order(now, 1046, "t1", 9, "cooking", [["아메리카노", 3, "샷 추가", true]]),
    order(now, 1041, "t3", 22, "ready", [["Chardonnay", 1, "Bottle", true], ["한우 안심", 1, undefined, true]]),
  ];
  const items: AmOpsNavItem[] = [
    { key: "home", label: "요약", group: "home", href: "#" },
    { key: "orders", label: "카운터", group: "live", href: "#", count: guide ? 0 : 2 },
    { key: "kitchen", label: "주방", group: "live", href: "#", active: true, count: guide ? (guide === "before" || guide === "ready" ? 1 : 2) : 5 },
    { key: "pickup", label: "픽업 요청", group: "live", href: "#" },
    { key: "calls", label: "호출 처리", group: "live", href: "#", count: guide ? 0 : 2 },
    { key: "tables", label: "테이블 배치", group: "manage", href: "#" },
    { key: "sales", label: "매출", group: "manage", href: "#" },
    { key: "settings", label: "설정", group: "manage", href: "#" },
  ];
  return <AmOpsShell canvas="muted" look="editorial" title="주방" items={items}
    brand={<AmOpsBrandMark name={store} colorKey={SITE} />}
    status={<>
      <OperationsDashboardRefresh live poll={false} renderedAt={now} />
      <AmOpsState on control><OperationFeatureToggle menuId={SITE} feature="orders" enabled canEnable activeTablesReady toolbarLabel="주문 받기" /></AmOpsState>
      <AmOpsState on control><OperationFeatureToggle menuId={SITE} feature="calls" enabled canEnable activeTablesReady toolbarLabel="호출 받기" /></AmOpsState>
      <AmOpsClock />
      <AmOpsFullscreen labelled={false} />
    </>}
    account={<AmOpsAccount userId="00000000-0000-4000-8000-0000000000aa" email="owner@example.com" name="김사장" avatarUrl={null} owner />} selector={<span className="am-ops-site-name">{store}</span>}>
    <KitchenDashboard menuSiteId={SITE} menuSiteName={store} orders={assign ? withAssignees(orders) : orders}
      people={assign ? PEOPLE : null} assignmentLoad={sampleSetup} viewerUserId={PEOPLE[0].userId} canManage canCancel canRefund
      rooms={guide ? [{ id: "hall", name: "룸 1" }] : [{ id: "hall", name: "1층 홀" }, { id: "terrace", name: "테라스" }]}
      roomIdByTable={{ t1: "hall", t2: "hall", t3: "hall", t4: "hall", t7: "terrace", t5: "hall", t8: "hall" }}
      mutateAction={sampleMutation} cancelAction={sampleMutation} />
  </AmOpsShell>;
}
