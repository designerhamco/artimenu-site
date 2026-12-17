import Link from "next/link";
import { notFound } from "next/navigation";
import { AmOpsBrandMark, AmOpsShell, type AmOpsNavItem } from "@/components/renewal/AmOpsShell";
import StoreSalesSummary, { SalesMonthNav, type SalesMonthNavigation } from "@/components/mypage/StoreSalesSummary";
import type { SalesMonthSummary } from "@/lib/sales-summary";
import { combineSalesSummaries } from "@/lib/all-menu-sales";

export const metadata = { title: "Sales fixture", robots: { index: false, follow: false } };

const SITE = "00000000-0000-4000-8000-0000000000c1";
const AMOUNTS = [0, 412000, 388000, 520000, 1180000, 1324000, 640000, 0, 455000, 398000, 610000, 1460000, 1210000, 702000, 0, 480000, 350000];

/** Local sample data only: the 매출 screen (editorial look). ?past=1 for a past month, ?empty=1 for a month without sales, ?all=1 for 전체 메뉴판. */
export default async function SalesFixture({ searchParams }: { searchParams: Promise<{ past?: string; empty?: string; all?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const query = await searchParams;
  const past = query.past === "1";
  const empty = query.empty === "1";
  const days = Array.from({ length: 31 }, (_, index) => {
    const amount = empty ? 0 : past ? (AMOUNTS[index % AMOUNTS.length] || 300000) : index < 17 ? AMOUNTS[index] : 0;
    return { date: `2026-12-${String(index + 1).padStart(2, "0")}`, orderCount: Math.round(amount / 30000), paidOrderCount: Math.round(amount / 32000), collectedAmount: amount };
  });
  const total = days.reduce((sum, day) => sum + day.collectedAmount, 0);
  const summary: SalesMonthSummary = {
    year: 2026, month: past ? 11 : 12, startIso: "", endIso: "",
    today: { date: "2026-12-17", orderCount: empty ? 0 : 31, paidOrderCount: empty ? 0 : 22, collectedAmount: empty ? 0 : 702000 },
    receivedOrderPayments: { orderCount: 0, paidOrderCount: 0 },
    monthTotals: { orderCount: empty ? 0 : 214, paidOrderCount: empty ? 0 : 186, collectedAmount: total },
    paymentMethods: empty ? [] : [
      { method: "manual_card", orderCount: 128, collectedAmount: 6412000 }, { method: "manual_cash", orderCount: 31, collectedAmount: 1590000 },
      { method: "pg", orderCount: 22, collectedAmount: 1112000 }, { method: "other", orderCount: 5, collectedAmount: 220000 },
    ],
    orderStates: { cancelledOrderCount: empty ? 0 : 3, cancelledOrderAmount: empty ? 0 : 62000, unpaidOrderCount: empty || past ? 0 : 2, unpaidOrderAmount: empty || past ? 0 : 48000 },
    topItems: empty ? [] : [
      ["말차 라떼", 86, 1462000], ["아메리카노", 120, 1080000], ["크루아상", 64, 768000], ["바스크 치즈케이크", 41, 697000], ["딸기 라떼", 38, 646000],
      ["트러플 파스타", 22, 528000], ["카페 라떼", 40, 520000], ["레몬 에이드", 30, 390000], ["스콘", 33, 297000], ["리코타 샐러드", 18, 252000],
    ].sort((a, b) => Number(b[1]) - Number(a[1])).map(([name, quantity, collectedAmount]) => ({ name: String(name), quantity: Number(quantity), collectedAmount: Number(collectedAmount) })),
    days: past ? days.slice(0, 30).map(day => ({ ...day, date: day.date.replace("-12-", "-11-") })) : days,
  };
  const navigation: SalesMonthNavigation = past
    ? { label: "2026년 11월", current: false, previousHref: "?past=1", nextHref: "?" }
    : { label: "2026년 12월", current: true, previousHref: "?past=1", nextHref: null };
  if (query.all === "1") {
    const scale = (factor: number, top: Array<[string, number, number]>): SalesMonthSummary => ({
      ...summary,
      today: { ...summary.today, collectedAmount: Math.round(summary.today.collectedAmount * factor), paidOrderCount: Math.round(summary.today.paidOrderCount * factor), orderCount: Math.round(summary.today.orderCount * factor) },
      monthTotals: { orderCount: Math.round(summary.monthTotals.orderCount * factor), paidOrderCount: Math.round(summary.monthTotals.paidOrderCount * factor), collectedAmount: Math.round(total * factor / 1000) * 1000 },
      paymentMethods: summary.paymentMethods.map(method => ({ ...method, orderCount: Math.round(method.orderCount * factor), collectedAmount: Math.round(method.collectedAmount * factor / 1000) * 1000 })),
      orderStates: { ...summary.orderStates, unpaidOrderCount: Math.round(summary.orderStates.unpaidOrderCount * factor) },
      topItems: top.map(([name, quantity, collectedAmount]) => ({ name, quantity, collectedAmount })),
      days: summary.days.map(day => ({ ...day, collectedAmount: Math.round(day.collectedAmount * factor / 1000) * 1000 })),
    });
    const combined = combineSalesSummaries(empty ? [] : [
      { site: { id: SITE, name: "메종 마레 성수" }, summary: scale(1, [["한우 안심", 62, 3720000], ["트러플 감자튀김", 48, 912000], ["샤도네이", 31, 496000]]) },
      { site: { id: "00000000-0000-4000-8000-0000000000c2", name: "썸머블루 한남" }, summary: scale(0.42, [["아메리카노", 120, 540000], ["빙수", 40, 480000]]) },
      { site: { id: "00000000-0000-4000-8000-0000000000c3", name: "리얼 말차" }, summary: scale(0.16, [["말차 라떼", 44, 264000]]) },
    ]);
    const allItems: AmOpsNavItem[] = [
      { key: "home", label: "요약", group: "home", href: "#" },
      { key: "sales", label: "매출", group: "manage", href: "#", active: true },
    ];
    return <AmOpsShell canvas="muted" look="editorial" title="매출" items={allItems}
      brand={<AmOpsBrandMark name="전체 메뉴판" colorKey={null} />}
      meta={<SalesMonthNav navigation={navigation} />}
      selector={<span className="am-ops-site-name">전체 메뉴판</span>}>
      {combined ? <StoreSalesSummary summary={combined.summary} ordersAvailable={false} navigation={navigation}
        scope={{ stores: combined.stores, skipped: [{ id: "d", name: "디스플레이 성수", reason: "주문을 받지 않는 메뉴판이에요" }], month: null }} />
        : <p className="am-sl-none" role="alert">메뉴판 매출을 불러오지 못했어요. 새로고침해 주세요.</p>}
    </AmOpsShell>;
  }
  const items: AmOpsNavItem[] = [
    { key: "home", label: "요약", group: "home", href: "#" },
    { key: "orders", label: "카운터", group: "live", href: "#", count: 2 },
    { key: "kitchen", label: "주방", group: "live", href: "#" },
    { key: "pickup", label: "픽업 요청", group: "live", href: "#" },
    { key: "calls", label: "호출 처리", group: "live", href: "#" },
    { key: "tables", label: "테이블 배치", group: "manage", href: "#" },
    { key: "sales", label: "매출", group: "manage", href: "#", active: true },
    { key: "settings", label: "설정", group: "manage", href: "#" },
  ];
  return <AmOpsShell canvas="muted" look="editorial" title="매출" items={items}
    brand={<AmOpsBrandMark name="메종 마레 성수" colorKey={SITE} />}
    meta={<SalesMonthNav navigation={navigation} />}
    tools={<Link href="#" className="am-sl-orders">주문 내역 보기</Link>}
    selector={<span className="am-ops-site-name">메종 마레 성수</span>}>
    <StoreSalesSummary summary={summary} menuId={SITE} ordersAvailable navigation={navigation} />
  </AmOpsShell>;
}
