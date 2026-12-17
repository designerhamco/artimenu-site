import { notFound } from "next/navigation";
import { AmOpsBrandMark, AmOpsShell, type AmOpsNavItem } from "@/components/renewal/AmOpsShell";
import RepresentativeQrCard from "@/components/mypage/RepresentativeQrCard";
import MenuTableQrManager from "@/app/mypage/menus/[menuId]/qr/MenuTableQrManager";
import "@/components/renewal/ops-qrpage.css";
import type { MenuTableListItem } from "@/lib/menu-table-validation";

export const metadata = { title: "QR fixture", robots: { index: false, follow: false } };
const SITE = "00000000-0000-4000-8000-0000000000c1";

/** Local sample data only: the QR page for QR-only staff (editorial). ?empty=1 without tables. */
export default async function QrFixture({ searchParams }: { searchParams: Promise<{ empty?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const query = await searchParams;
  const names = query.empty === "1" ? [] : ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "A1", "A2", "A3", "A4"];
  const tables: MenuTableListItem[] = names.map((label, index) => ({
    id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`, label, qrPath: `/m/maison-marais?t=fixture${index}`, displayOrder: index,
    status: label === "T4" ? "disabled" : "active", tokenRotatedAt: "2026-12-10T03:00:00.000Z", createdAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-10T03:00:00.000Z",
  }));
  const tableRoomIds = Object.fromEntries(tables.map(table => [table.id, table.label.startsWith("A") ? "terrace" : "hall"]));
  const items: AmOpsNavItem[] = [{ key: "home", label: "요약", group: "home", href: "#" }, { key: "qr", label: "QR", group: "manage", href: "#", active: true }];
  const menuSite = { id: SITE, name: "메종 마레 성수", slug: "maison-marais", status: "published" };
  return <AmOpsShell canvas="muted" look="editorial" title="QR" items={items} meta={tables.length ? `테이블 ${tables.length}개 · 꺼짐 1` : undefined}
    tools={tables.length ? <button type="button" className="am-qp-all">QR 모두 받기</button> : undefined}
    brand={<AmOpsBrandMark name="메종 마레 성수" colorKey={SITE} />} selector={<span className="am-ops-site-name">메종 마레 성수</span>}>
    <div className="am-qp">
      <RepresentativeQrCard data={{ menuSite, publicBaseUrl: "https://artimenu.kr", canDownloadRepresentativeQr: true, representativeQrDisabledReason: null } as never} />
      <MenuTableQrManager menuSiteId={SITE} menuSlug="maison-marais" menuName="메종 마레 성수" published publicBaseUrl="https://artimenu.kr"
        rooms={[{ id: "hall", name: "1층 홀" }, { id: "terrace", name: "테라스" }]} tableRoomIds={tableRoomIds} tables={tables} />
    </div>
  </AmOpsShell>;
}
