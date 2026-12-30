import { formatCalendarAmount, formatSalesAmount } from "@/components/mypage/StoreSalesSummary";
import { salesChartTicks, salesHeroStats } from "@/components/mypage/StoreSalesReport";
import { SALES_METHOD_NAMES, SALES_MODE_NAMES, salesExportRange, salesExportStamp, type SalesExportScope } from "@/lib/sales-export";
import type { SalesPeriod } from "@/lib/sales-period";
import type { SalesReport, SalesReportItem } from "@/lib/sales-report";

const count = (value: number) => value.toLocaleString("ko-KR");
const RANK_MAX = 10;
const UNSOLD_MAX = 40;

function Rank({ title, items, scope }: { title: string; items: SalesReportItem[]; scope: boolean }) {
  return <section>
    <p className="am-sl-print-h">{title}</p>
    {items.length ? <table>
      <thead><tr><th scope="col">순위</th><th scope="col">메뉴</th><th scope="col" data-num>수량</th><th scope="col" data-num>금액</th></tr></thead>
      <tbody>{items.map((item, index) => <tr key={`${item.store?.id ?? ""}:${item.name}`}>
        <td>{index + 1}</td><td>{item.name}{scope && item.store ? <small> · {item.store.name}</small> : null}</td><td data-num>{count(item.quantity)}개</td><td data-num>{formatSalesAmount(item.amount)}</td>
      </tr>)}</tbody>
    </table> : <p className="am-sl-print-none">결제된 메뉴가 없어요</p>}
  </section>;
}

function Split({ title, rows }: { title: string; rows: Array<{ key: string; name: string; paidCount: number; collected: number }> }) {
  const total = rows.reduce((sum, row) => sum + row.collected, 0);
  return <section>
    <p className="am-sl-print-h">{title}</p>
    {rows.length ? <table>
      <tbody>{rows.map(row => <tr key={row.key}>
        <td>{row.name}</td><td data-num>{count(row.paidCount)}건{total > 0 ? ` · ${Math.round(row.collected / total * 100)}%` : ""}</td><td data-num>{formatSalesAmount(row.collected)}</td>
      </tr>)}</tbody>
    </table> : <p className="am-sl-print-none">결제 내역이 없어요</p>}
  </section>;
}

/**
 * 매출 출력 (2026-12-30): the chosen period as an A4 portrait report — summary numbers, the collected-amount chart with
 * its figures, hours, menu ranks, 매장 · 포장, 결제 수단 and 취소 · 미결제. Built from the same `SalesReport` as the
 * screen. Shown only on paper (SalesExportTools mounts it into body while printing); black on white, the single best
 * bar orange. Not related to the receipt sheet (ReceiptPrintSheet).
 */
export default function SalesPrintSheet({ report, period, name, now, hourNow = null, scope }: {
  report: SalesReport;
  period: SalesPeriod;
  /** The menu's name, or 전체 메뉴판. */
  name: string;
  now: Date;
  hourNow?: number | null;
  scope?: SalesExportScope;
}) {
  const { totals } = report;
  const stats = salesHeroStats(report, period);
  const difference = totals.collected - report.previousCollected;
  const up = difference >= 0;
  const byHour = period.kind === "day";
  const bars = byHour
    ? report.hours.filter(row => hourNow === null || row.hour <= hourNow).map(row => ({ key: String(row.hour), label: `${row.hour}시`, value: row.collected }))
    : period.slots.flatMap((slot, index) => slot.future ? [] : [{ key: slot.key, label: slot.label, value: report.bars[index]?.collected ?? 0 }]);
  const max = Math.max(0, ...bars.map(bar => bar.value));
  const ticks = salesChartTicks(max);
  const top = Math.max(ticks[ticks.length - 1] ?? 0, max * 1.12);
  const best = bars.filter(bar => bar.value > 0 && bar.value === max);
  const bestKey = best.length === 1 ? best[0].key : null;
  const dense = bars.length > 16;
  const unit = byHour ? "시간대별" : period.bucket === "month" ? "월별" : period.kind === "week" ? "요일별" : "일별";
  const slotRows = byHour ? [] : period.slots.flatMap((slot, index) => slot.future ? [] : [{ key: slot.key, name: slot.name, bar: report.bars[index] }]);
  const hours = report.hours.filter(row => hourNow === null || row.hour <= hourNow);
  const groups = new Map(report.hourItems.map(group => [group.hour, group]));
  const sold = report.items.filter(item => item.quantity >= 1);
  const worst = [...sold].sort((left, right) => left.quantity - right.quantity || left.amount - right.amount || left.name.localeCompare(right.name, "ko")).slice(0, RANK_MAX);
  const unsold = report.unsold ?? [];

  return <article className="am-sl-print-sheet">
    <header>
      <p className="am-sl-print-title">매출 보고서 <span>{name}</span></p>
      <p><b>{period.label}</b> ({salesExportRange(period)}) · 뽑은 때 {salesExportStamp(now)}</p>
    </header>

    <section className="am-sl-print-hero">
      <div>
        <p>{period.title} 결제 완료{scope ? ` · 메뉴판 ${count(scope.stores.length)}곳 합계` : ""}</p>
        <b>{formatSalesAmount(totals.collected)}</b>
        <small>결제 완료 {count(totals.paidCount)}건{report.change !== null ? ` · ${period.compare.phrase} ${up ? "+" : "−"}${count(Math.abs(report.change))}% (${up ? "+" : "−"}${formatSalesAmount(Math.abs(difference))})` : ""}</small>
      </div>
      <dl>{stats.map(stat => <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd><dd>{stat.foot}</dd></div>)}</dl>
    </section>

    {scope ? <section>
      <p className="am-sl-print-h">매장별</p>
      <table>
        <thead><tr><th scope="col">매장</th><th scope="col" data-num>결제 완료</th><th scope="col" data-num>비율</th><th scope="col" data-num>결제 건수</th><th scope="col" data-num>미결제</th></tr></thead>
        <tbody>
          {scope.stores.map(store => <tr key={store.id}><td>{store.name}</td><td data-num>{formatSalesAmount(store.collected)}</td><td data-num>{store.share}%</td><td data-num>{count(store.paidCount)}건</td><td data-num>{count(store.unpaidCount)}건</td></tr>)}
          {scope.skipped.map(store => <tr key={store.id}><td>{store.name}</td><td colSpan={4}>{store.reason}</td></tr>)}
        </tbody>
      </table>
    </section> : null}

    <section>
      <p className="am-sl-print-h">{unit} 결제 완료액</p>
      {max > 0 ? <div className="am-sl-print-chart" data-dense={dense ? "" : undefined}>
        <div className="am-sl-print-grid">
          {ticks.map(tick => <i key={tick} style={{ bottom: `${tick / top * 100}%` }}><span>{formatCalendarAmount(tick)}</span></i>)}
          <i style={{ bottom: 0 }}><span>0</span></i>
        </div>
        <ol>{bars.map(bar => <li key={bar.key} data-best={bar.key === bestKey ? "" : undefined}>
          <span><b style={{ height: `${Math.max(bar.value > 0 ? 1 : 0, Math.round(bar.value / top * 1000) / 10)}%` }}>{bar.value > 0 && (!dense || bar.key === bestKey) ? <em>{formatCalendarAmount(bar.value)}</em> : null}</b></span>
          <small>{bar.label}</small>
        </li>)}</ol>
      </div> : <p className="am-sl-print-none">이 기간에는 결제 완료가 없어요</p>}
      {max > 0 && slotRows.length > 1 ? <table className="am-sl-print-days" data-months={period.bucket === "month" ? "" : undefined}>
        <tbody>{slotRows.map(row => <tr key={row.key} data-best={row.key === bestKey ? "" : undefined}>
          <td>{row.name}</td><td data-num>{formatSalesAmount(row.bar?.collected ?? 0)}</td><td data-num>{count(row.bar?.paidCount ?? 0)}건</td>
        </tr>)}</tbody>
      </table> : null}
    </section>

    {hours.some(row => row.collected > 0) ? <section>
      <p className="am-sl-print-h">시간대별</p>
      <table>
        <thead><tr><th scope="col">시간</th><th scope="col" data-num>결제 완료</th><th scope="col" data-num>건수</th><th scope="col">많이 팔린 메뉴</th></tr></thead>
        <tbody>{hours.map(row => {
          const items = groups.get(row.hour)?.items ?? [];
          return <tr key={row.hour}>
            <td>{row.hour}시</td><td data-num>{row.collected > 0 ? formatSalesAmount(row.collected) : "–"}</td><td data-num>{row.paidCount > 0 ? `${count(row.paidCount)}건` : "–"}</td>
            <td>{items.slice(0, 3).map(item => `${item.name}${scope && item.store ? ` (${item.store.name})` : ""} ${count(item.quantity)}`).join(" · ")}</td>
          </tr>;
        })}</tbody>
      </table>
    </section> : null}

    <div className="am-sl-print-two">
      <Rank title="많이 팔린 메뉴" items={sold.slice(0, RANK_MAX)} scope={Boolean(scope)} />
      <Rank title="적게 팔린 메뉴" items={worst} scope={Boolean(scope)} />
    </div>
    {unsold.length ? <p className="am-sl-print-note"><b>한 번도 안 팔린 메뉴 {count(unsold.length)}개</b> {unsold.slice(0, UNSOLD_MAX).join(" · ")}{unsold.length > UNSOLD_MAX ? ` 외 ${count(unsold.length - UNSOLD_MAX)}개` : ""}</p> : null}

    <div className="am-sl-print-three">
      <Split title="매장 · 포장" rows={report.modes.map(row => ({ key: row.mode, name: SALES_MODE_NAMES[row.mode], paidCount: row.paidCount, collected: row.collected }))} />
      <Split title="결제 수단" rows={report.methods.map(row => ({ key: row.method, name: SALES_METHOD_NAMES[row.method], paidCount: row.paidCount, collected: row.collected }))} />
      <section>
        <p className="am-sl-print-h">취소 · 미결제</p>
        <table><tbody>
          <tr><td>취소 주문</td><td data-num>{count(totals.cancelledCount)}건</td><td data-num>{formatSalesAmount(totals.cancelledAmount)}</td></tr>
          <tr><td>{period.current ? "아직 결제 안 됨" : "미결제로 남은 주문"}</td><td data-num>{count(totals.unpaidCount)}건</td><td data-num>{formatSalesAmount(totals.unpaidAmount)}</td></tr>
        </tbody></table>
      </section>
    </div>

    <footer>매출은 결제 완료로 처리한 주문을 결제를 마친 때(한국 시간)로 세요. 취소 · 환불 · 미결제 주문은 빼고, 정산 금액이나 수수료는 반영하지 않아요. · 아티메뉴</footer>
  </article>;
}
