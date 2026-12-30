import { notFound } from "next/navigation";
import { AmOpsBrandMark, AmOpsShell, type AmOpsNavItem } from "@/components/renewal/AmOpsShell";
import StoreSalesReport from "@/components/mypage/StoreSalesReport";
import SalesPrintSheet from "@/components/mypage/SalesPrintSheet";
import { SalesExportTools, SalesPeriodBar } from "@/components/mypage/SalesReportParts";
import { resolveSalesPeriod, salesDateLimits, salesQuickRanges, type SalesPeriod } from "@/lib/sales-period";
import { buildSalesReport, combineSalesReports, type SalesReportRows } from "@/lib/sales-report";

export const metadata = { title: "Sales fixture", robots: { index: false, follow: false } };

const SITE = "00000000-0000-4000-8000-0000000000c1";
/** Fixed "now" of the sample: 2026-12-30 (수) 14:20 Korean time. */
const NOW = new Date("2026-12-30T05:20:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;
const KST = 9 * 60 * 60 * 1000;
/** Collected amount by weekday (일 … 토); Monday is the day off. */
const WEEKDAY_AMOUNT = [470_000, 0, 310_000, 300_000, 330_000, 420_000, 560_000];
const HOUR_SHARE: Array<[number, number]> = [[10, 6], [11, 12], [12, 22], [13, 11], [14, 5], [16, 3], [17, 6], [18, 14], [19, 15], [20, 6]];
const MENUS: Array<[string, number]> = [["말차 라떼", 6500], ["아메리카노", 4500], ["크루아상", 4800], ["바닐라 라떼", 6000], ["말차 티라미수", 8500], ["소금빵", 3800],
  ["레몬 에이드", 6500], ["카페 라떼", 5500], ["얼그레이 케이크", 7800], ["콜드브루", 5500], ["플레인 스콘", 4200], ["핫초코", 6000], ["유자차", 6000], ["디카페인 아메리카노", 5000]];
const MENU_NAMES = [...MENUS.map(([name]) => name), "생강차", "아이스 초코", "플레인 베이글", "밀크티"];

/** Sample sums for a window, shaped like `get_menu_sales_report`. */
function sampleRows(startIso: string, endIso: string, bucket: "day" | "month", factor: number, empty: boolean): SalesReportRows {
  const start = Date.parse(startIso), end = Math.min(Date.parse(endIso), NOW.getTime());
  const series = new Map<string, { orderCount: number; paidCount: number; collected: number }>();
  const hours = new Map<number, { paidCount: number; collected: number }>();
  let collected = 0, paidCount = 0;
  for (let at = start; at < end && !empty; at += DAY_MS) {
    const local = new Date(at + KST);
    const seed = (local.getUTCDate() * 37 + local.getUTCMonth() * 11) % 9;
    const whole = Math.round(WEEKDAY_AMOUNT[local.getUTCDay()] * (0.82 + seed * 0.045) * factor / 1000) * 1000;
    if (whole <= 0) continue;
    const dayEnd = Math.min(at + DAY_MS, end);
    let dayTotal = 0, dayPaid = 0;
    for (const [hour, share] of HOUR_SHARE) {
      if (at + (hour + 0.3) * 60 * 60 * 1000 > dayEnd) continue;
      const amount = Math.round(whole * share / 100 / 1000) * 1000;
      const paid = Math.max(1, Math.round(amount / 36_000));
      dayTotal += amount; dayPaid += paid;
      const known = hours.get(hour) ?? { paidCount: 0, collected: 0 };
      hours.set(hour, { paidCount: known.paidCount + paid, collected: known.collected + amount });
    }
    if (dayTotal <= 0) continue;
    const key = bucket === "month" ? `${local.toISOString().slice(0, 7)}-01` : local.toISOString().slice(0, 10);
    const known = series.get(key) ?? { orderCount: 0, paidCount: 0, collected: 0 };
    series.set(key, { orderCount: known.orderCount + dayPaid + 1, paidCount: known.paidCount + dayPaid, collected: known.collected + dayTotal });
    collected += dayTotal; paidCount += dayPaid;
  }
  const weight = [86, 74, 61, 48, 37, 33, 27, 22, 16, 12, 3, 2, 1, 1];
  const scale = collected / 2_600_000;
  const items = MENUS.map(([name, price], index) => ({ name, quantity: Math.round(weight[index] * scale), amount: Math.round(weight[index] * scale) * price })).filter(item => item.quantity > 0);
  const hourItems = [...hours.entries()].flatMap(([hour, row]) => {
    const list = MENUS.slice(0, hour === 12 ? 13 : 7).map(([name, price], index) => {
      const quantity = Math.max(1, Math.round(weight[(index + hour) % 10] * row.collected / 2_600_000));
      return { hour, name, quantity, amount: quantity * price, itemCount: hour === 12 ? 13 : 7 };
    });
    return list.sort((left, right) => right.quantity - left.quantity);
  });
  const part = (share: number) => Math.round(collected * share / 1000) * 1000;
  return {
    totals: { orderCount: paidCount + Math.ceil(paidCount * 0.08), paidCount, collected, cancelledCount: Math.round(paidCount * 0.04), cancelledAmount: Math.round(paidCount * 0.04) * 18_000, unpaidCount: empty ? 0 : 2, unpaidAmount: empty ? 0 : 41_000 },
    series: [...series.entries()].map(([key, row]) => ({ bucket: key, ...row })),
    hours: [...hours.entries()].map(([hour, row]) => ({ hour, ...row })),
    methods: collected ? [
      { method: "manual_card", paidCount: Math.round(paidCount * 0.68), collected: collected - part(0.18) - part(0.11) },
      { method: "manual_cash", paidCount: Math.round(paidCount * 0.2), collected: part(0.18) }, { method: "pg", paidCount: Math.round(paidCount * 0.12), collected: part(0.11) },
    ] : [],
    modes: collected ? [
      { mode: "table", paidCount: Math.round(paidCount * 0.6), collected: collected - part(0.14) - part(0.24) },
      { mode: "here", paidCount: Math.round(paidCount * 0.15), collected: part(0.14) }, { mode: "takeout", paidCount: Math.round(paidCount * 0.25), collected: part(0.24) },
    ] : [],
    items, hourItems,
  };
}

function sampleReport(period: SalesPeriod, factor: number, empty: boolean, menuNames: string[] | null) {
  return buildSalesReport({
    period, now: NOW, menuNames,
    current: sampleRows(period.startIso, period.endIso, period.bucket, factor, empty),
    previous: sampleRows(period.compare.startIso, period.compare.endIso, period.bucket, factor * 0.9, empty),
    previousPartial: period.compare.partialEndIso ? sampleRows(period.compare.startIso, period.compare.partialEndIso, period.bucket, factor * 0.9, empty) : null,
  });
}

/**
 * Local sample data only: the 매출 screen with periods (2026-12-30). ?period=day|week|month|year|custom (&date / &from&to as on
 * the real page), ?empty=1 for a period without sales, ?all=1 for 전체 메뉴판. "Now" is fixed at 2026-12-30 14:20.
 */
export default async function SalesFixture({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const query = await searchParams;
  const empty = query.empty === "1";
  const period = resolveSalesPeriod(query, NOW);
  const basePath = "/__qa/ops-sales";
  const hourNow = period.kind === "day" && period.current ? 14 : null;
  const bar = <SalesPeriodBar key={period.query} basePath={basePath} kind={period.kind} label={period.label} sub={period.sub} previousQuery={period.previousQuery} nextQuery={period.nextQuery}
    from={period.from} to={period.to} limits={salesDateLimits(NOW)} quick={salesQuickRanges(NOW)} />;
  if (query.all === "1") {
    const combined = combineSalesReports(empty ? [] : [
      { site: { id: SITE, name: "메종 마레 성수" }, report: sampleReport(period, 1, false, null) },
      { site: { id: "00000000-0000-4000-8000-0000000000c2", name: "썸머블루 한남" }, report: sampleReport(period, 0.42, false, null) },
      { site: { id: "00000000-0000-4000-8000-0000000000c3", name: "리얼 말차" }, report: sampleReport(period, 0.16, false, null) },
    ]);
    const allItems: AmOpsNavItem[] = [
      { key: "home", label: "요약", group: "home", href: "#" },
      { key: "sales", label: "매출", group: "manage", href: "#", active: true },
    ];
    return <AmOpsShell canvas="muted" look="editorial" title="매출" items={allItems}
      brand={<AmOpsBrandMark name="전체 메뉴판" colorKey={null} />} meta={bar}
      tools={combined ? <SalesExportTools exportHref="/api/sales/export?site=all"><SalesPrintSheet report={combined.report} period={period} name="전체 메뉴판" now={NOW} hourNow={hourNow}
        scope={{ stores: combined.stores, skipped: [{ id: "d", name: "디스플레이 성수", reason: "주문을 받지 않는 메뉴판이에요" }] }} /></SalesExportTools> : undefined}
      selector={<span className="am-ops-site-name">전체 메뉴판</span>}>
      {combined ? <StoreSalesReport report={combined.report} period={period} basePath={basePath} ordersAvailable={false} hourNow={hourNow}
        scope={{ stores: combined.stores, skipped: [{ id: "d", name: "디스플레이 성수", reason: "주문을 받지 않는 메뉴판이에요" }] }} />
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
    brand={<AmOpsBrandMark name="메종 마레 성수" colorKey={SITE} />} meta={bar}
    tools={<SalesExportTools exportHref={`/api/sales/export?site=${SITE}&${period.query}`} ordersHref="#"><SalesPrintSheet report={sampleReport(period, 1, empty, MENU_NAMES)} period={period} name="메종 마레 성수" now={NOW} hourNow={hourNow} /></SalesExportTools>}
    selector={<span className="am-ops-site-name">메종 마레 성수</span>}>
    <StoreSalesReport report={sampleReport(period, 1, empty, MENU_NAMES)} period={period} basePath={basePath} menuId={SITE} ordersAvailable hourNow={hourNow} />
  </AmOpsShell>;
}
