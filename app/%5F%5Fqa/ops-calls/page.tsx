import { notFound } from "next/navigation";
import { AmOpsBrandMark, AmOpsShell, type AmOpsNavItem } from "@/components/renewal/AmOpsShell";
import OperationsDashboardRefresh from "@/components/mypage/OperationsDashboardRefresh";
import OperationFeatureToggle from "@/components/mypage/OperationFeatureToggle";
import OperationFeatureNavigation from "@/components/mypage/OperationFeatureNavigation";
import { AmOpsState } from "@/components/renewal/AmOps";
import AmOpsClock from "@/components/renewal/AmOpsClock";
import AmOpsFullscreen from "@/components/renewal/AmOpsFullscreen";
import AmOpsAccount from "@/components/renewal/AmOpsAccount";
import CallBoard from "@/app/mypage/menus/[menuId]/calls/CallBoard";
import type { OperationsFloorPlan } from "@/lib/operations-history";
import type { CallDashboardCall } from "@/lib/server/call-management-service";

export const metadata = { title: "Calls fixture", robots: { index: false, follow: false } };

const SITE = "00000000-0000-4000-8000-0000000000c1";
const OWNER = "00000000-0000-4000-8000-0000000000aa";
const STAFF = "00000000-0000-4000-8000-0000000000bb";

function sampleNow() {
  return new Date().getTime();
}

function call(now: number, number: number, tableId: string, request: string, status: string, minutes: number, extra: Partial<CallDashboardCall> = {}): CallDashboardCall {
  const at = (offset: number) => new Date(now - offset * 60_000).toISOString();
  const by = status === "pending" ? null : STAFF;
  return {
    id: `call-${number}`, tableId, callNumber: number, tableLabel: tableId.toUpperCase(), important: null, callType: "staff",
    requestKey: "custom", requestLabel: request, status,
    nextStatus: status === "pending" ? "acknowledged" : status === "acknowledged" ? "completed" : null,
    acknowledgedBy: by, acknowledgedByLabel: by ? "현뽕" : null, acknowledgedAt: by ? at(minutes - 1) : null,
    completedBy: status === "completed" ? STAFF : null, completedByLabel: status === "completed" ? "현뽕" : null,
    completedAt: status === "completed" ? at(minutes - 2) : null, cancelledAt: status === "cancelled" ? at(minutes - 1) : null,
    createdAt: at(minutes), updatedAt: at(0),
    ...extra,
  };
}

/** Local sample data only: the 호출 처리 screen (editorial look). ?view=history for 호출 내역, ?empty=1 without calls. */
export default async function CallsFixture({ searchParams }: { searchParams: Promise<{ view?: string; empty?: string; guide?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const query = await searchParams;
  const history = query.view === "history";
  const empty = query.empty === "1";
  // 이용가이드 호출 장면 (2027-01-02): ?guide=before · new · checking · done, 테이블 1의 호출 하나.
  const guide = query.guide;
  const store = guide ? "REAL MATCHA" : "메종 마레 성수";
  const waiting = guide ? (guide === "new" ? 1 : 0) : 2;
  const now = sampleNow();
  const floorPlan: OperationsFloorPlan = {
    available: true, revision: 1,
    document: {
      layoutVersion: 3,
      rooms: [{ id: "r1", name: "룸 1", aspectRatio: 16 / 9, gridSize: 4 }, { id: "r2", name: "룸 2", aspectRatio: 16 / 9, gridSize: 3 }],
      placements: [],
      memberships: ["t1", "t2", "t3", "t4"].map(id => ({ pointId: id, roomId: "r1" })).concat(["t7", "t9"].map(id => ({ pointId: id, roomId: "r2" }))),
    },
    points: ["t1", "t2", "t3", "t4", "t7", "t9"].map(id => ({ id, label: id.toUpperCase(), kind: "table", status: "active" })),
  };
  const person = { acknowledgedByLabel: "김매니저" };
  const calls = guide ? [
    ...(guide === "before" ? [] : [call(now, 13, "t1", "물 요청", guide === "new" ? "pending" : guide === "checking" ? "acknowledged" : "completed", guide === "done" ? 2 : 1,
      { tableLabel: "테이블 1", ...(guide === "new" ? {} : person), ...(guide === "done" ? { completedByLabel: "김매니저" } : {}) })]),
  ] : empty ? [] : [
    call(now, 132, "t4", "물 좀 더 주세요", "pending", 3, { important: { memo: null } }),
    call(now, 131, "t9", "아이 의자 하나랑 앞접시 두 개, 그리고 물티슈도 같이 부탁드려요. 아이가 있어서 조금 빨리 부탁드릴게요. 감사합니다!", "pending", 1),
    call(now, 130, "t2", "계산할게요", "acknowledged", 6),
    call(now, 128, "t3", "물 주세요", "completed", 12),
    call(now, 127, "t7", "앞접시 두 개 부탁드려요", "completed", 22, { completedBy: OWNER, completedByLabel: "사장님", completedByOwner: true }),
    call(now, 126, "t1", "직원 호출", "cancelled", 40),
    call(now, 120, "t1", "물티슈 주세요", "completed", 60 * 24 + 30),
  ];
  const items: AmOpsNavItem[] = [
    { key: "home", label: "요약", group: "home", href: "#" },
    { key: "orders", label: "카운터", group: "live", href: "#" },
    { key: "kitchen", label: "주방", group: "live", href: "#", count: 1 },
    { key: "pickup", label: "픽업 요청", group: "live", href: "#" },
    { key: "calls", label: "호출 처리", group: "live", href: "#", active: true, count: waiting },
    { key: "tables", label: "테이블 배치", group: "manage", href: "#" },
    { key: "sales", label: "매출", group: "manage", href: "#" },
    { key: "settings", label: "설정", group: "manage", href: "#" },
  ];
  return <AmOpsShell canvas="muted" look="editorial" title="호출 처리" items={items}
    brand={<AmOpsBrandMark name={store} colorKey={SITE} />}
    tabs={<OperationFeatureNavigation menuId={SITE} feature="calls" settings={false} orderHistory={history} historyAvailable canConfigure count={guide ? (guide === "new" || guide === "checking" ? 1 : 0) : 3} />}
    status={<>
      <OperationsDashboardRefresh live poll={false} renderedAt={now} />
      <AmOpsState on control><OperationFeatureToggle menuId={SITE} feature="orders" enabled canEnable activeTablesReady toolbarLabel="주문 받기" /></AmOpsState>
      <AmOpsState on control><OperationFeatureToggle menuId={SITE} feature="calls" enabled canEnable activeTablesReady toolbarLabel="호출 받기" /></AmOpsState>
      <AmOpsClock />
      <AmOpsFullscreen labelled={false} />
    </>}
    account={<AmOpsAccount userId={OWNER} email="owner@example.com" name="김사장" avatarUrl={null} owner />} selector={<span className="am-ops-site-name">{store}</span>}>
    <CallBoard menuSiteId={SITE} calls={calls} floorPlan={floorPlan} view={history ? "history" : "now"} />
  </AmOpsShell>;
}
