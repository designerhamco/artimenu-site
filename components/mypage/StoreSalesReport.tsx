import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronDown, ChevronRight } from "@/app/components/ui/site-arrow";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { AmOpsBrandMark } from "@/components/renewal/AmOpsShell";
import { SalesRankTabs, SalesViewSwitch } from "@/components/mypage/SalesReportParts";
import { formatCalendarAmount, formatSalesAmount, SalesCalendar } from "@/components/mypage/StoreSalesSummary";
import type { SalesPeriod } from "@/lib/sales-period";
import type { SalesReport, SalesReportItem, SalesReportStore } from "@/lib/sales-report";

const count = (value: number) => value.toLocaleString("ko-KR");
const METHODS = { manual_card: "카드", manual_cash: "현금", pg: "온라인 결제", other: "기타" } as const;
const MODES = { table: "테이블", here: "매장 · 자리 미정", takeout: "포장" } as const;
/** First share in soft orange, the rest gray (2026-12-17 orange refinement). */
const TONES = ["var(--ds-accent-5)", "var(--ds-accent-3)", "#e2e2e2", "#f0f0f0"];
/** Rows shown before 모두 보기. */
const TOP_VISIBLE = 6;
const RANK_MAX = 10;
const HOUR_ITEMS_VISIBLE = 10;
const UNSOLD_VISIBLE = 30;
/** Orders before this day have no 매장 · 포장 mark and count as 테이블. */
const SERVICE_MODE_SINCE = "2026-12-18";

/** Axis steps: three even lines that reach the tallest bar (1 · 2 · 2.5 · 5 × 10ⁿ). */
export function salesChartTicks(max: number) {
  if (max <= 0) return [];
  const rough = max / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map(unit => unit * power).find(value => value >= rough) ?? 10 * power;
  return [step, step * 2, step * 3];
}

type ChartBar = { key: string; label: string; name: string; value: number; previous: number | null; now: boolean; future: boolean; href: string | null };

/**
 * Bars of the chosen period beside gray bars of the period before (canvas SalesP 01): soft orange, the single best
 * bar strong orange, the bar holding now with a black edge. Each bar keeps its figures as title and for screen readers.
 */
function SalesChart({ bars, legend, compareLegend, label }: { bars: ChartBar[]; legend: string; compareLegend: string; label: string }) {
  const values = bars.flatMap(bar => [bar.value, bar.previous ?? 0]);
  const max = Math.max(0, ...values);
  if (max <= 0) return <p className="am-sl-empty">이 기간에는 결제 완료가 없어요</p>;
  const ticks = salesChartTicks(max);
  const top = Math.max(ticks[ticks.length - 1] ?? 0, max * 1.12);
  const bestValue = Math.max(0, ...bars.filter(bar => !bar.future).map(bar => bar.value));
  const best = bars.filter(bar => !bar.future && bar.value > 0 && bar.value === bestValue);
  const bestKey = best.length === 1 ? best[0].key : null;
  const dense = bars.length > 16;
  const height = (value: number) => `${Math.max(value > 0 ? 1 : 0, Math.round(value / top * 1000) / 10)}%`;
  return <div className="am-sl-chart" data-dense={dense ? "" : undefined}>
    <div className="am-sl-grid" aria-hidden="true">
      {ticks.map(tick => <i key={tick} style={{ bottom: `${tick / top * 100}%` }}><span>{formatCalendarAmount(tick)}</span></i>)}
      <i data-zero="" style={{ bottom: 0 }}><span>0</span></i>
    </div>
    <ol aria-label={label}>
      {bars.map(bar => {
        const detail = bar.future ? `${bar.name} · 아직` : `${bar.name} · ${legend} ${formatSalesAmount(bar.value)}${bar.previous !== null ? ` · ${compareLegend} ${formatSalesAmount(bar.previous)}` : ""}${bar.key === bestKey ? " · 가장 많이 판 곳" : ""}`;
        const body = <>
          <span className="am-sl-pair" aria-hidden="true">
            {bar.previous !== null ? <u style={{ height: height(bar.previous) }} /> : null}
            <b style={{ height: bar.future ? 0 : height(bar.value) }}>{!bar.future && bar.value > 0 && (!dense || bar.key === bestKey || bar.now) ? <em>{formatCalendarAmount(bar.value)}</em> : null}</b>
          </span>
          <span className="am-sl-x" aria-hidden="true">{bar.label}</span>
          <span className="sr-only">{detail}</span>
        </>;
        return <li key={bar.key} title={detail} data-best={bar.key === bestKey ? "" : undefined} data-now={bar.now ? "" : undefined} data-future={bar.future ? "" : undefined}>
          {bar.href ? <Link href={bar.href}>{body}</Link> : <span>{body}</span>}
        </li>;
      })}
    </ol>
  </div>;
}

function ItemName({ item }: { item: SalesReportItem }) {
  return <span className="am-sl-nm">{item.store ? <span className="am-sl-tmk"><AmOpsBrandMark name={item.store.name} colorKey={item.store.id} /><span className="sr-only">{item.store.name} · </span></span> : null}{item.name}</span>;
}

/** Six rows, then the rest behind 모두 보기 (same pattern as the 2026-12-17 box). Bars follow the first list's scale. */
function Ranked({ items, empty }: { items: SalesReportItem[]; empty: string }) {
  if (!items.length) return <p className="am-sl-empty">{empty}</p>;
  const max = Math.max(1, ...items.map(item => item.quantity));
  const row = (item: SalesReportItem, index: number) => <li key={`${item.store?.id ?? ""}:${item.name}`} title={`${item.store ? `${item.store.name} · ` : ""}${count(item.quantity)}개 · ${formatSalesAmount(item.amount)}`}>
    <i>{index + 1}</i>
    <ItemName item={item} />
    <span className="am-sl-q">{count(item.quantity)}개</span>
    <b>{count(item.amount)}<span className="sr-only">원</span></b>
    <span className="am-sl-bar" aria-hidden="true"><u style={{ width: `${Math.max(2, Math.round(item.quantity / max * 100))}%` }} /></span>
  </li>;
  return <>
    <ol className="am-sl-top">{items.slice(0, TOP_VISIBLE).map(row)}</ol>
    {items.length > TOP_VISIBLE ? <details className="am-sl-more">
      <summary>{`${items.length}위까지 모두 보기`}</summary>
      <ol className="am-sl-top" start={TOP_VISIBLE + 1}>{items.slice(TOP_VISIBLE).map((item, index) => row(item, index + TOP_VISIBLE))}</ol>
    </details> : null}
  </>;
}

function SplitBox({ title, rows, empty, note }: { title: string; rows: Array<{ key: string; name: string; paidCount: number; collected: number }>; empty: string; note?: string }) {
  const total = rows.reduce((sum, row) => sum + row.collected, 0);
  return <section className="am-sl-box" aria-label={title}>
    <h2>{title}</h2>
    {!rows.length ? <p className="am-sl-empty">{empty}</p> : <>
      <div className="am-sl-split" aria-hidden="true">
        {rows.map((row, index) => <i key={row.key} style={{ flexGrow: Math.max(row.collected, 1), background: TONES[index % TONES.length] }} />)}
      </div>
      <ul className="am-sl-leg">
        {rows.map((row, index) => <li key={row.key}>
          <i aria-hidden="true" style={{ background: TONES[index % TONES.length] }} />
          <span className="am-sl-nm">{row.name}</span>
          <span className="am-sl-q">{count(row.paidCount)}건{total > 0 ? ` · ${Math.round(row.collected / total * 100)}%` : ""}</span>
          <b>{formatSalesAmount(row.collected)}</b>
        </li>)}
      </ul>
    </>}
    {note ? <p className="am-sl-note">{note}</p> : null}
  </section>;
}

/** 시간대별로 팔린 메뉴 (canvas SalesP2 07): three menus a row; pressing a row opens every menu of that hour, one row at a time. */
function HourMenus({ report, period, hourNow }: { report: SalesReport; period: SalesPeriod; hourNow: number | null }) {
  const rows = report.hours.filter(row => hourNow === null || row.hour <= hourNow);
  const max = Math.max(0, ...rows.map(row => row.collected));
  if (max <= 0) return null;
  const bestRows = rows.filter(row => row.collected === max);
  const best = bestRows.length === 1 ? bestRows[0].hour : null;
  const groups = new Map(report.hourItems.map(group => [group.hour, group]));
  const item = (entry: SalesReportItem, index: number) => <li key={`${entry.store?.id ?? ""}:${entry.name}`}>
    <i>{index + 1}</i><ItemName item={entry} /><span className="am-sl-q">{count(entry.quantity)}개</span><b>{count(entry.amount)}<span className="sr-only">원</span></b>
  </li>;
  return <section className="am-sl-hours" aria-label="시간대별로 팔린 메뉴">
    <h2>시간대별로 팔린 메뉴 <small>{period.title} · 시간마다 많이 팔린 메뉴 3개 · 줄을 누르면 모두 보여요</small></h2>
    {rows.map(row => {
      const group = groups.get(row.hour);
      const cells = <>
        <span className="am-sl-ht">{row.hour}시</span>
        <span className="am-sl-hbar" aria-hidden="true">{row.collected > 0 ? <u style={{ width: `${Math.max(3, Math.round(row.collected / max * 100))}%` }} /> : null}</span>
        <span className="am-sl-ham">{row.collected > 0 ? formatSalesAmount(row.collected) : "–"}</span>
      </>;
      if (!group || !group.items.length) return <div key={row.hour} className="am-sl-hr" data-none="">{cells}<span className="am-sl-hmn">결제가 없었어요</span><span /></div>;
      const rest = group.itemCount - Math.min(3, group.items.length);
      return <details key={row.hour} name="am-sl-hour" className="am-sl-hd" data-best={row.hour === best ? "" : undefined}>
        <summary className="am-sl-hr">
          {cells}
          <span className="am-sl-hmn">
            {group.items.slice(0, 3).map((entry, index) => <span key={`${entry.store?.id ?? ""}:${entry.name}`}>{index ? <em aria-hidden="true">|</em> : null}{entry.store ? <span className="am-sl-tmk"><AmOpsBrandMark name={entry.store.name} colorKey={entry.store.id} /></span> : null}<b>{entry.name}</b> <i>{count(entry.quantity)}</i></span>)}
            {rest > 0 ? <span><em aria-hidden="true">|</em><i>그 밖에 {count(rest)}개 메뉴</i></span> : null}
          </span>
          <ChevronDown aria-hidden="true" />
        </summary>
        <div className="am-sl-all">
          <p><b>{row.hour}시에 팔린 메뉴 {count(group.itemCount)}개</b>수량 많은 순 · 결제 완료 기준</p>
          <ol>{group.items.slice(0, HOUR_ITEMS_VISIBLE).map(item)}</ol>
          {group.items.length > HOUR_ITEMS_VISIBLE ? <details className="am-sl-more">
            <summary>{`${count(group.itemCount)}개 모두 보기`}</summary>
            <ol start={HOUR_ITEMS_VISIBLE + 1}>{group.items.slice(HOUR_ITEMS_VISIBLE).map((entry, index) => item(entry, index + HOUR_ITEMS_VISIBLE))}</ol>
            {group.itemCount > group.items.length ? <p className="am-sl-note">많이 팔린 {count(group.items.length)}개까지 보여요.</p> : null}
          </details> : null}
        </div>
      </details>;
    })}
  </section>;
}

/** The three numbers beside the amount (결제 1건 평균 · 접수 주문 · 오늘 / 가장 바쁜 시간 / 평균); shared with the print sheet. */
export function salesHeroStats(report: SalesReport, period: SalesPeriod) {
  const { totals } = report;
  const average = totals.paidCount > 0 ? Math.round(totals.collected / totals.paidCount / 100) * 100 : 0;
  const busiest = report.hours.reduce<{ hour: number; collected: number } | null>((bestHour, row) => row.collected > (bestHour?.collected ?? 0) ? row : bestHour, null);
  const passedSlots = Math.max(1, period.slots.filter(slot => !slot.future).length);
  const third = period.kind === "day" ? { label: "가장 바쁜 시간", value: busiest ? `${busiest.hour}시` : "–", foot: busiest ? formatSalesAmount(busiest.collected) : "결제가 없었어요" }
    : period.current && report.today ? { label: "오늘 결제 완료", value: formatSalesAmount(report.today.collected), foot: `결제 완료 ${count(report.today.paidCount)}건` }
      : period.bucket === "month" ? { label: "한 달 평균", value: formatSalesAmount(Math.round(totals.collected / passedSlots / 1000) * 1000), foot: `${count(passedSlots)}달 기준` }
        : { label: "하루 평균", value: formatSalesAmount(Math.round(totals.collected / passedSlots / 1000) * 1000), foot: `${count(passedSlots)}일 기준` };
  return [
    { label: "결제 1건 평균", value: totals.paidCount > 0 ? formatSalesAmount(average) : "–", foot: `결제 완료 ${count(totals.paidCount)}건` },
    { label: "접수 주문", value: `${count(totals.orderCount)}건`, foot: "취소 포함" },
    third,
  ];
}

/**
 * 매출 기간 보기 (2026-12-30, canvas SalesP · SalesP2; user: "추천대로 진행"): the chosen period's collected amount with
 * the change against the period before, three numbers, a bar chart (days or months | hours | the month calendar),
 * 시간대별로 팔린 메뉴, and beside it 메뉴 순위 (많이 · 적게 + 안 팔린 메뉴), 매장 · 포장, 결제 수단, 취소 · 미결제.
 * 매출 = orders recorded as paid, as before.
 */
export default function StoreSalesReport({ report, period, basePath, menuId, ordersAvailable, hourNow = null, scope }: {
  report: SalesReport;
  period: SalesPeriod;
  /** The page's own path; period links are this path plus a query. */
  basePath: string;
  /** The menu of a one-menu page; 전체 메뉴판 has none (no 카운터 link). */
  menuId?: string;
  ordersAvailable: boolean;
  /** The hour now (Korean time) when the period is today, so later hours are not drawn as empty. */
  hourNow?: number | null;
  /** 전체 메뉴판 매출: the menus added up, one row each, plus the ones left out. */
  scope?: { stores: SalesReportStore[]; skipped: Array<{ id: string; name: string; reason: string }> };
}) {
  const { totals } = report;
  const stats = salesHeroStats(report, period);
  const difference = totals.collected - report.previousCollected;
  const up = difference >= 0;

  const query = (value: string | null) => value ? `${basePath}?${value}` : null;
  const slotBars: ChartBar[] = period.slots.map((slot, index) => ({
    key: slot.key, label: slot.label, name: slot.name, value: report.bars[index]?.collected ?? 0, previous: report.bars[index]?.previous ?? null,
    now: slot.today && period.current, future: slot.future, href: query(slot.query),
  }));
  const hourBars: ChartBar[] = report.hours.map(row => ({
    key: String(row.hour), label: `${row.hour}시`, name: `${row.hour}시`, value: row.collected, previous: row.previous,
    now: hourNow === row.hour, future: hourNow !== null && row.hour > hourNow, href: null,
  }));
  const legend = (compare: boolean) => <>
    <span><i style={{ background: "var(--ds-accent-4)" }} aria-hidden="true" />{period.legend}</span>
    {compare ? <span><i style={{ background: "#e2e2e2" }} aria-hidden="true" />{period.compare.label}</span> : null}
  </>;
  const unit = period.bucket === "month" ? "월별" : period.kind === "week" ? "요일별" : "일별";
  const hourView = {
    key: "hours", label: "시간대별", title: period.kind === "day" ? "시간대별 결제 완료액" : "결제 완료액", legend: legend(true),
    panel: <SalesChart bars={hourBars} legend={period.legend} compareLegend={period.compare.label} label={`시간대별 결제 완료액 ${hourBars.length}시간`} />,
  };
  const slotView = {
    key: "slots", label: unit, title: "결제 완료액", legend: legend(true),
    panel: <SalesChart bars={slotBars} legend={period.legend} compareLegend={period.compare.label} label={`${unit} 결제 완료액 ${slotBars.length}칸`} />,
  };
  const calendarView = period.kind === "month" ? {
    key: "calendar", label: "달력", title: "날마다 결제 완료액",
    legend: <><span>진할수록 많이 판 날{period.current ? " · 오늘은 굵은 테두리" : ""}</span><span className="am-sl-key" aria-hidden="true">적음<i data-level="1" /><i data-level="2" /><i data-level="3" /><i data-level="4" />많음</span></>,
    panel: <SalesCalendar days={report.bars.map(bar => ({ date: bar.key, orderCount: bar.orderCount, paidOrderCount: bar.paidCount, collectedAmount: bar.collected }))}
      todayDate={period.current ? period.slots.find(slot => slot.today)?.key ?? null : null} />,
  } : null;
  const views = period.kind === "day" ? [hourView] : [slotView, hourView, ...(calendarView ? [calendarView] : [])];

  const sold = report.items.filter(item => item.quantity >= 1);
  const worst = [...sold].sort((left, right) => left.quantity - right.quantity || left.amount - right.amount || left.name.localeCompare(right.name, "ko")).slice(0, RANK_MAX);
  const unsold = report.unsold ?? [];
  const unpaidLink = Boolean(menuId) && period.current && ordersAvailable && totals.unpaidCount > 0;
  const unpaidBy = scope ? scope.stores.filter(store => store.unpaidCount > 0).map(store => `${store.name} ${count(store.unpaidCount)}`).join(" · ") : "";
  const showToday = Boolean(scope) && period.current && period.bucket === "day" && period.kind !== "day";
  const storeHref = (id: string) => `/mypage/menus/${id}/sales?${period.query}`;
  let foot: ReactNode = null;
  if (period.kind !== "day") foot = <p className="am-sl-foot">진한 주황은 이 기간에 가장 많이 판 {period.bucket === "month" ? "달" : "날"}{period.current ? `, 검은 테두리는 ${period.bucket === "month" ? "이번 달" : "오늘"}` : ""}이에요. 막대를 누르면 그 {period.bucket === "month" ? "달" : "날"} 매출로 가요.</p>;
  else if (period.current) foot = <p className="am-sl-foot">검은 테두리는 지금 시간이에요. 시간은 결제를 마친 때를 기준으로 해요.</p>;

  return <div className="am-sl">
    <div className="am-sl-col">
      <section className="am-sl-main" aria-label="매출 요약">
        <div className="am-sl-hero">
          <div className="am-sl-total">
            <p>{period.title} 결제 완료{scope ? <small className="am-sl-scope"> · 메뉴판 {count(scope.stores.length)}곳 합계</small> : null}<InfoTooltip label="결제 완료액 안내">{scope ? <p>매출을 볼 수 있는 메뉴판의 결제 완료액을 더했어요. 메뉴판마다의 값은 매장별 표에서, 자세한 내용은 그 메뉴판의 매출에서 봐요.</p> : null}<p>매장에서 결제 완료로 처리한 카드·현금 주문과 온라인 결제 주문을 더해요. 취소·환불·미결제 주문은 빼고, 정산 금액이나 수수료는 반영하지 않아요.</p><p>주문 수는 주문이 들어온 때, 결제 완료액은 결제를 마친 때를 기준으로 세고, 날짜와 시간은 한국 시간이에요.</p><p>회색 막대는 같은 길이의 바로 앞 기간이에요. 아직 끝나지 않은 기간은 지난번 같은 때까지와 견줘요.</p></InfoTooltip></p>
            <b>{formatSalesAmount(totals.collected)}</b>
            <small>{totals.paidCount > 0 ? `결제 완료 ${count(totals.paidCount)}건` : "아직 결제된 주문이 없어요"}</small>
            {report.change !== null ? <span className="am-sl-delta">{period.compare.phrase} <b data-down={up ? undefined : ""}>{up ? "▲ +" : "▼ −"}{count(Math.abs(report.change))}% · {up ? "+" : "−"}{formatSalesAmount(Math.abs(difference))}</b></span> : null}
          </div>
          <dl className="am-sl-stats">
            {stats.map(stat => <div key={stat.label} title={stat.foot}><dt>{stat.label}</dt><dd>{stat.value}</dd><dd className="sr-only">{stat.foot}</dd></div>)}
          </dl>
        </div>
        {scope ? <>
          <div className="am-sl-calh"><h2>매장별</h2><span>{period.title} 결제 완료가 많은 순</span></div>
          <table className="am-sl-stores">
            <thead><tr>
              <th scope="col">매장</th><th scope="col" data-num>결제 완료</th><th scope="col">비율</th>
              {showToday ? <th scope="col" data-num data-wide>오늘</th> : null}
              <th scope="col" data-num data-wide>결제 건수</th><th scope="col"><span className="sr-only">매출 보기</span></th>
            </tr></thead>
            <tbody>
              {scope.stores.map(store => <tr key={store.id}>
                <th scope="row"><Link href={storeHref(store.id)} className="am-sl-store"><AmOpsBrandMark name={store.name} colorKey={store.id} /><span>{store.name}</span></Link></th>
                <td data-num><b>{formatSalesAmount(store.collected)}</b></td>
                <td><span className="am-sl-share"><i aria-hidden="true"><u style={{ width: `${Math.max(store.share ? 2 : 0, store.share)}%` }} /></i><small>{store.share}%</small></span></td>
                {showToday ? <td data-num data-wide>{formatSalesAmount(store.todayCollected)}</td> : null}
                <td data-num data-wide>{count(store.paidCount)}건</td>
                <td data-link aria-hidden="true"><Link tabIndex={-1} href={storeHref(store.id)} className="am-sl-link">매출 보기<ChevronRight aria-hidden="true" /></Link></td>
              </tr>)}
              {scope.skipped.map(store => <tr key={store.id} data-off="">
                <th scope="row"><span className="am-sl-store"><span className="am-sl-store-off" aria-hidden="true">{store.name.slice(0, 1)}</span><span>{store.name}</span></span></th>
                <td colSpan={showToday ? 5 : 4}>{store.reason}</td>
              </tr>)}
            </tbody>
          </table>
        </> : null}
        <SalesViewSwitch key={period.query} views={views} />
        {foot}
      </section>
      <HourMenus report={report} period={period} hourNow={hourNow} />
    </div>
    <div className="am-sl-side">
      <section className="am-sl-box" aria-label="메뉴 순위">
        <SalesRankTabs note={scope ? "메뉴판별 · 수량 기준" : "수량 기준"}
          best={<Ranked items={sold.slice(0, RANK_MAX)} empty="아직 결제된 메뉴가 없어요" />}
          worst={<>
            <Ranked items={worst} empty="아직 결제된 메뉴가 없어요" />
            {unsold.length ? <div className="am-sl-zero">
              <b>한 번도 안 팔린 메뉴 {count(unsold.length)}개</b>
              {unsold.slice(0, UNSOLD_VISIBLE).join(" · ")}{unsold.length > UNSOLD_VISIBLE ? ` 외 ${count(unsold.length - UNSOLD_VISIBLE)}개` : ""}
            </div> : null}
            {report.unsold ? <p className="am-sl-note">{unsold.length ? "지금 메뉴판에 보이는 메뉴 가운데 이 기간에 결제가 없는 메뉴예요. 숨긴 메뉴와 지운 메뉴는 빼요." : sold.length ? "지금 메뉴판에 보이는 메뉴는 이 기간에 모두 한 번 이상 팔렸어요." : ""}</p> : null}
          </>} />
      </section>
      <SplitBox title="매장 · 포장" empty="아직 결제 내역이 없어요"
        rows={report.modes.map(row => ({ key: row.mode, name: MODES[row.mode], paidCount: row.paidCount, collected: row.collected }))}
        note={report.modes.length && period.from < SERVICE_MODE_SINCE ? "2026년 12월 18일 전 주문은 모두 ‘테이블’로 세요." : undefined} />
      <SplitBox title="결제 수단" empty="아직 결제 내역이 없어요"
        rows={report.methods.map(row => ({ key: row.method, name: METHODS[row.method], paidCount: row.paidCount, collected: row.collected }))} />
      <section className="am-sl-box" aria-label="취소 · 미결제">
        <h2>취소 · 미결제</h2>
        <ul className="am-sl-st">
          <li><span className="am-sl-nm">취소 주문</span><b>{count(totals.cancelledCount)}건 · {formatSalesAmount(totals.cancelledAmount)}</b></li>
          <li data-alert={totals.unpaidCount > 0 ? "" : undefined}>
            <span className="am-sl-nm">{period.current ? "아직 결제 안 됨" : "미결제로 남은 주문"}</span>
            <b>{count(totals.unpaidCount)}건 · {formatSalesAmount(totals.unpaidAmount)}</b>
            {unpaidBy ? <small className="am-sl-by">{unpaidBy}</small> : null}
            {unpaidLink ? <Link href={`/mypage/menus/${menuId}/orders?stage=unpaid`} className="am-sl-link">카운터에서 보기<ChevronRight aria-hidden="true" /></Link> : null}
          </li>
        </ul>
      </section>
    </div>
  </div>;
}
