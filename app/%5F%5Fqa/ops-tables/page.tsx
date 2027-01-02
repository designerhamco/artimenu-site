import { notFound } from "next/navigation";
import { AmOpsBrandMark, AmOpsShell, type AmOpsNavItem } from "@/components/renewal/AmOpsShell";
import MenuTableManager from "@/app/mypage/menus/[menuId]/tables/MenuTableManager";
import TablesGuideSample from "./TablesGuideSample";
import { DEFAULT_ORDER_POINT_POLICY } from "@/lib/order-point-policy";
import { floorCellRect, type FloorDocument } from "@/lib/menu-floor-plan";

export const metadata = { title: "Tables fixture", robots: { index: false, follow: false } };
const SITE = "00000000-0000-4000-8000-0000000000c1";

/** Local sample data only: 테이블 배치 with the same 4×3 room as the counter fixture. Saves nothing. */
export default async function TablesFixture({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  if (process.env.NODE_ENV === "production") notFound();
  const guide = query.guide === "1";
  const ids = ["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8", "k1", "t9", "t10", "t11"];
  const grid = { columns: 4, rows: query.rows === "5" ? 5 : 3 };
  const document: FloorDocument = {
    layoutVersion: 3,
    rooms: [{ id: "hall", name: "1층 홀", aspectRatio: 16 / 9, gridSize: 4, gridRows: grid.rows }, { id: "terrace", name: "테라스", aspectRatio: 16 / 9, gridSize: 3, gridRows: 2 }],
    placements: ids.map((id, index) => ({ pointId: id, roomId: "hall", ...floorCellRect(grid, index % 4, Math.floor(index / 4)) })),
    memberships: ids.map(id => ({ pointId: id, roomId: "hall" })),
  };
  const tables = ids.map(id => ({ id, label: id === "k1" ? "키오스크 1" : id.toUpperCase(), status: "active" as const, kind: id === "k1" ? "kiosk" as const : "table" as const, policy: DEFAULT_ORDER_POINT_POLICY, policyAvailable: true }));
  const items: AmOpsNavItem[] = [
    { key: "home", label: "요약", group: "home", href: "#" },
    { key: "orders", label: "카운터", group: "live", href: "#", count: guide ? undefined : 2 },
    { key: "kitchen", label: "주방", group: "live", href: "#", count: guide ? undefined : 5 },
    { key: "pickup", label: "픽업 요청", group: "live", href: "#" },
    { key: "calls", label: "호출 처리", group: "live", href: "#", count: guide ? undefined : 2 },
    { key: "tables", label: "테이블 배치", group: "manage", href: "#", active: true },
    { key: "sales", label: "매출", group: "manage", href: "#" },
    { key: "settings", label: "설정", group: "manage", href: "#" },
  ];
  return <AmOpsShell canvas="muted" look="editorial" title="테이블 배치" items={items}
    brand={<AmOpsBrandMark name={guide ? "REAL MATCHA" : "메종 마레 성수"} colorKey={SITE} />} selector={<span className="am-ops-site-name">{guide ? "REAL MATCHA" : "메종 마레 성수"}</span>}>
    <div className="site-stack-content">
      {guide ? <TablesGuideSample menuSiteId={SITE} /> : <MenuTableManager menuSiteId={SITE} tables={tables} canConfigure canDelete pointSettingsAvailable
        connectionState={{ available: true, connections: [{ tableId: "t2", device: null }, { tableId: "k1", device: null }], lost: ["t5"] }}
        floorPlan={{ available: true, revision: 1, document }} />}
    </div>
  </AmOpsShell>;
}
