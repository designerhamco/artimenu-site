import { notFound } from "next/navigation";
import { Info } from "@/app/components/ui/site-icon";
import { AmOpsBrandMark, AmOpsShell, type AmOpsNavItem } from "@/components/renewal/AmOpsShell";
import OperationsDashboardRefresh from "@/components/mypage/OperationsDashboardRefresh";
import OperationFeatureToggle from "@/components/mypage/OperationFeatureToggle";
import { AmOpsState } from "@/components/renewal/AmOps";
import AmOpsClock from "@/components/renewal/AmOpsClock";
import AmOpsFullscreen from "@/components/renewal/AmOpsFullscreen";
import AmOpsAccount from "@/components/renewal/AmOpsAccount";
import PickupQueueDashboard from "@/app/mypage/menus/[menuId]/pickup/PickupQueueDashboard";
import type { PickupQueueEntry } from "@/lib/server/pickup-queue-service";

export const metadata = { title: "Pickup fixture", robots: { index: false, follow: false } };

const SITE = "00000000-0000-4000-8000-0000000000c1";

function sampleNow() {
  return new Date().getTime();
}

function entry(now: number, number: number, status: PickupQueueEntry["status"], minutes: number, extra: Partial<PickupQueueEntry> = {}): PickupQueueEntry {
  const at = new Date(now - minutes * 60_000).toISOString();
  return {
    id: `entry-${number}`, queueNumber: number, memo: null, orderId: `order-${number}`, canAlimtalk: true, alimtalkBlocked: false,
    status, nextStatus: null, createdAt: at, readyAt: status === "ready" ? at : null,
    completedAt: status === "completed" ? at : null, cancelledAt: status === "cancelled" ? at : null,
    autoCompleted: false, tableLabel: `T${number % 9}`, phoneTail: "1234", alimtalkSent: status === "ready",
    ...extra,
  };
}

/** Local sample data only: the 픽업 요청 screen (editorial look). ?serve=1 shows a serving store, ?empty=1 no numbers,
 *  ?guide=waiting|called|done the 이용가이드 scene (REAL MATCHA, number 1056). */
export default async function PickupFixture({ searchParams }: { searchParams: Promise<{ serve?: string; empty?: string; guide?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const query = await searchParams;
  const serve = query.serve === "1";
  const empty = query.empty === "1";
  const now = sampleNow();
  const guide = query.guide, store = guide ? "REAL MATCHA" : "메종 마레 성수";
  const scene = { canAlimtalk: false, alimtalkSent: false, phoneTail: null, tableLabel: "테이블 2" };
  const entries = guide ? [guide === "waiting" ? entry(now, 1056, "waiting", 0, scene) : guide === "called" ? entry(now, 1056, "ready", 0, scene) : entry(now, 1056, "completed", 0, { ...scene, readyAt: new Date(now - 2 * 60_000).toISOString() })] : empty ? [] : [
    entry(now, 1069, "waiting", 2),
    entry(now, 1070, "waiting", 0, { canAlimtalk: false, phoneTail: null }),
    entry(now, 58, "waiting", 4, { orderId: null, memo: "전화 주문", tableLabel: null, canAlimtalk: false }),
    entry(now, 1066, "ready", 7),
    entry(now, 1068, "ready", 1, { alimtalkSent: false }),
    entry(now, 1065, "completed", 20),
    entry(now, 1063, "completed", 30, { autoCompleted: true }),
    entry(now, 57, "cancelled", 40, { orderId: null }),
  ];
  const cooking = empty || serve ? [] : guide ? [{ id: "c1", orderNumber: 1057, status: "cooking", createdAt: new Date(now - 3 * 60_000).toISOString(), tableLabel: "테이블 5" }] : [
    { id: "c1", orderNumber: 1072, status: "cooking", createdAt: new Date(now - 6 * 60_000).toISOString(), tableLabel: "T4" },
    { id: "c2", orderNumber: 1073, status: "cooking", createdAt: new Date(now - 3 * 60_000).toISOString(), tableLabel: "T2" },
    { id: "c3", orderNumber: 1074, status: "accepted", createdAt: new Date(now - 60_000).toISOString(), tableLabel: "T7" },
  ];
  const items: AmOpsNavItem[] = [
    { key: "home", label: "요약", group: "home", href: "#" },
    { key: "orders", label: "카운터", group: "live", href: "#" },
    { key: "kitchen", label: "주방", group: "live", href: "#", count: guide ? 1 : 3 },
    { key: "pickup", label: "픽업 요청", group: "live", href: "#", active: true, count: guide ? (guide === "done" ? 0 : 1) : 2 },
    { key: "calls", label: "호출 처리", group: "live", href: "#" },
    { key: "tables", label: "테이블 배치", group: "manage", href: "#" },
    { key: "sales", label: "매출", group: "manage", href: "#" },
    { key: "settings", label: "설정", group: "manage", href: "#" },
  ];
  return <AmOpsShell canvas="muted" look="editorial" title="픽업 요청" items={items}
    brand={<AmOpsBrandMark name={store} colorKey={SITE} />}
    status={<>
      <OperationsDashboardRefresh live poll={false} renderedAt={now} />
      <AmOpsState on control><OperationFeatureToggle menuId={SITE} feature="orders" enabled canEnable activeTablesReady toolbarLabel="주문 받기" /></AmOpsState>
      <AmOpsState on control><OperationFeatureToggle menuId={SITE} feature="calls" enabled canEnable activeTablesReady toolbarLabel="호출 받기" /></AmOpsState>
      <AmOpsClock />
      <AmOpsFullscreen labelled={false} />
    </>}
    account={<AmOpsAccount userId="00000000-0000-4000-8000-0000000000aa" email="owner@example.com" name="김사장" avatarUrl={null} owner />} selector={<span className="am-ops-site-name">{store}</span>}>
    <PickupQueueDashboard menuSiteId={SITE} slug="sample" businessDate="2026-12-16" entries={entries} pickupOrders={!serve}
      autoAccept cooking={cooking} autoCompleteMinutes={10} canEditSettings
      notices={serve ? <p className="am-pk-band" role="status"><Info aria-hidden="true" /><span>음식 전달 방식이 ‘직원이 가져다줘요’라 주문이 자동으로 올라오지 않아요. 번호는 직접 등록할 수 있고, 조리 완료된 주문을 자동으로 받으려면 음식 전달 방식을 ‘손님이 가지러 와요’로 바꿔 주세요.</span><a href="#">설정으로</a></p> : null} />
  </AmOpsShell>;
}
