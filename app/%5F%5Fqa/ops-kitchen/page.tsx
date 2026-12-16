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

async function sampleMutation(): Promise<{ error?: string }> {
  "use server";
  return { error: "시험 화면이라 저장하지 않아요." };
}

function sampleNow() {
  return new Date().getTime();
}

/** Local sample data only: the 주방 screen (editorial look). Never reads a customer menu. */
export default async function KitchenFixture() {
  if (process.env.NODE_ENV === "production") notFound();
  const now = sampleNow();
  const orders = [
    order(now, 1061, "t7", 1, "accepted", [["트러플 파스타", 2, "면 적게"]], { requestText: "한 접시는 치즈 빼 주세요" }),
    order(now, 1063, "t4", 0, "accepted", [["스테이크", 1, "미디엄 레어"], ["구운 감자", 2]]),
    order(now, 1052, "t2", 12, "cooking", [["뇨끼", 1, undefined, true], ["리코타 샐러드", 1]]),
    order(now, 1049, "t8", 17, "cooking", [["스테이크", 1, "미디엄"], ["구운 감자", 1, undefined, true]], { important: { memo: "단골 · 덜 맵게" } }),
    order(now, 1046, "t1", 9, "cooking", [["아메리카노", 3, "샷 추가", true]]),
    order(now, 1041, "t3", 22, "ready", [["Chardonnay", 1, "Bottle", true], ["한우 안심", 1, undefined, true]]),
  ];
  const items: AmOpsNavItem[] = [
    { key: "home", label: "요약", group: "home", href: "#" },
    { key: "orders", label: "카운터", group: "live", href: "#", count: 2 },
    { key: "kitchen", label: "주방", group: "live", href: "#", active: true, count: 5 },
    { key: "pickup", label: "픽업 요청", group: "live", href: "#" },
    { key: "calls", label: "호출 처리", group: "live", href: "#", count: 2 },
    { key: "tables", label: "테이블 배치", group: "manage", href: "#" },
    { key: "sales", label: "매출", group: "manage", href: "#" },
    { key: "settings", label: "설정", group: "manage", href: "#" },
  ];
  return <AmOpsShell canvas="muted" look="editorial" title="주방" items={items}
    brand={<AmOpsBrandMark name="메종 마레 성수" colorKey={SITE} />}
    status={<>
      <OperationsDashboardRefresh live poll={false} renderedAt={now} />
      <AmOpsState on control><OperationFeatureToggle menuId={SITE} feature="orders" enabled canEnable activeTablesReady toolbarLabel="주문 받기" /></AmOpsState>
      <AmOpsState on control><OperationFeatureToggle menuId={SITE} feature="calls" enabled canEnable activeTablesReady toolbarLabel="호출 받기" /></AmOpsState>
      <AmOpsClock />
      <AmOpsFullscreen labelled={false} />
    </>}
    account={<AmOpsAccount userId="00000000-0000-4000-8000-0000000000aa" email="owner@example.com" name="김사장" avatarUrl={null} owner />} selector={<span className="am-ops-site-name">메종 마레 성수</span>}>
    <KitchenDashboard menuSiteId={SITE} menuSiteName="메종 마레 성수" orders={orders} canManage canCancel
      rooms={[{ id: "hall", name: "1층 홀" }, { id: "terrace", name: "테라스" }]}
      roomIdByTable={{ t1: "hall", t2: "hall", t3: "hall", t4: "hall", t7: "terrace", t8: "hall" }}
      mutateAction={sampleMutation} cancelAction={sampleMutation} />
  </AmOpsShell>;
}
