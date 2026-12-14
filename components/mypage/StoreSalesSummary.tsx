import Link from "next/link";
import type { CSSProperties } from "react";
import { ChevronLeft, ChevronRight } from "@/app/components/ui/site-arrow";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { AmOpsTitlebarTools } from "@/components/renewal/AmOpsWork";
import type { SalesMonthSummary } from "@/lib/sales-summary";

export const formatSalesAmount = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;
const count = (value: number) => value.toLocaleString("ko-KR");
const METHODS = { manual_card: "카드", manual_cash: "현금", pg: "온라인 결제", other: "기타" } as const;

export type SalesMonthNavigation = { label: string; previousHref: string | null; nextHref: string | null; current: boolean };

/** Short amount for a calendar cell: 1.4백만, 35만, 8,000원; nothing for a day without sales. */
export function formatCalendarAmount(amount: number) {
  if (amount <= 0) return "";
  if (amount >= 1_000_000) return `${(Math.round(amount / 100_000) / 10).toLocaleString("ko-KR")}백만`;
  if (amount >= 10_000) return `${Math.round(amount / 10_000).toLocaleString("ko-KR")}만`;
  return formatSalesAmount(amount);
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/**
 * Daily collected amount as a month calendar (renewal C): the more sold, the stronger the orange; today has a black
 * edge and days still to come are gray. Same values as the old daily bars; each cell keeps the full figure for
 * screen readers and as its title.
 */
function DailyCalendar({ days, todayDate }: { days: SalesMonthSummary["days"]; todayDate: string | null }) {
  const max = Math.max(1, ...days.map(day => day.collectedAmount));
  const lead = days.length ? new Date(`${days[0].date}T00:00:00Z`).getUTCDay() : 0;
  return <div className="am-ops-cal">
    <div className="am-ops-cal-week" aria-hidden="true">{WEEKDAYS.map(day => <span key={day}>{day}</span>)}</div>
    <ol className="am-ops-cal-grid" aria-label={`일별 결제 완료액 ${days.length}일`}>
      {Array.from({ length: lead }, (_, index) => <li key={`lead-${index}`} aria-hidden="true" data-blank="" />)}
      {days.map(day => {
        const date = Number(day.date.slice(-2));
        const future = todayDate !== null && day.date > todayDate;
        const ratio = day.collectedAmount / max;
        const detail = `${date}일 · ${formatSalesAmount(day.collectedAmount)} · 접수 ${count(day.orderCount)}건 · 결제 완료 ${count(day.paidOrderCount)}건`;
        return <li key={day.date} title={future ? `${date}일` : detail} data-today={day.date === todayDate ? "" : undefined} data-future={future ? "" : undefined}
          data-sold={!future && day.collectedAmount > 0 ? "" : undefined}
          data-strong={!future && day.collectedAmount > 0 && 0.14 + ratio * 0.6 > 0.5 ? "" : undefined}
          style={!future && day.collectedAmount > 0 ? { "--sold": (0.14 + ratio * 0.6).toFixed(2) } as CSSProperties : undefined}>
          <b aria-hidden="true">{date}</b>
          {!future ? <span className="am-ops-cal-amount" aria-hidden="true">{formatCalendarAmount(day.collectedAmount)}</span> : null}
          <span className="sr-only">{future ? `${date}일 · 아직` : detail}</span>
        </li>;
      })}
    </ol>
  </div>;
}

const METHOD_TONES = ["#000", "#ff4600", "#a3a3a3", "#2457d6"];

/**
 * 매출, store-operations renewal C (OpsSubC2 section 07): month ‹ ›, one hero card with the month's collected amount
 * and three numbers above a daily calendar; beside it Top 10 with bars, payment methods as one split bar, then
 * cancelled/unpaid. Values are the existing monthly summary; nothing new is computed.
 */
export default function StoreSalesSummary({ summary, menuId, ordersAvailable, navigation }: {
  summary: SalesMonthSummary; menuId: string; ordersAvailable: boolean; navigation: SalesMonthNavigation;
}) {
  const month = `${summary.month}월`;
  const visibleDays = navigation.current ? summary.days.slice(0, Number(summary.today.date.slice(-2))) : summary.days;
  const paidDays = visibleDays.filter(day => day.paidOrderCount > 0).length;
  const topMax = Math.max(1, ...summary.topItems.map(item => item.collectedAmount));
  const methodTotal = summary.paymentMethods.reduce((sum, method) => sum + method.collectedAmount, 0);
  const stats = navigation.current ? [
    { label: "오늘 결제 완료", value: formatSalesAmount(summary.today.collectedAmount), foot: `결제 완료 ${count(summary.today.paidOrderCount)}건` },
    { label: "오늘 접수 주문", value: `${count(summary.today.orderCount)}건`, foot: "취소 포함" },
    { label: "이번 달 접수 주문", value: `${count(summary.monthTotals.orderCount)}건`, foot: "취소 포함" },
  ] : [
    { label: `${month} 결제 완료 건수`, value: `${count(summary.monthTotals.paidOrderCount)}건`, foot: `결제가 있던 날 ${count(paidDays)}일` },
    { label: `${month} 취소 주문`, value: `${count(summary.orderStates.cancelledOrderCount)}건`, foot: formatSalesAmount(summary.orderStates.cancelledOrderAmount) },
    { label: `${month} 접수 주문`, value: `${count(summary.monthTotals.orderCount)}건`, foot: "취소 포함" },
  ];
  return <div className="am-ops-page">
    <AmOpsTitlebarTools>
      <span className="am-ops-bar-spacer" aria-hidden="true" />
      <nav className="am-ops-month" aria-label="조회 월">
        {navigation.previousHref ? <Link href={navigation.previousHref} className="am-ops-ibtn" aria-label="지난달"><ChevronLeft aria-hidden="true" /></Link>
          : <span className="am-ops-ibtn" aria-disabled="true"><ChevronLeft aria-hidden="true" /></span>}
        <b aria-current="date">{navigation.label}</b>
        {navigation.nextHref ? <Link href={navigation.nextHref} className="am-ops-ibtn" aria-label="다음 달"><ChevronRight aria-hidden="true" /></Link>
          : <span className="am-ops-ibtn" aria-disabled="true"><ChevronRight aria-hidden="true" /></span>}
      </nav>
      {ordersAvailable ? <Link href={`/mypage/menus/${menuId}/orders`} className="am-ops-plink">주문 내역 보기</Link> : null}
    </AmOpsTitlebarTools>
    <div className="am-ops-sales">
      <section className="am-ops-sales-main" aria-label="매출 요약">
        <div className="am-ops-sales-hero">
          <div className="am-ops-sales-total" title={`결제 완료 ${count(summary.monthTotals.paidOrderCount)}건`}>
            <span>{navigation.current ? "이번 달" : month} 결제 완료<InfoTooltip label="결제 완료액 안내"><p>매장에서 결제 완료로 처리한 카드·현금 주문과 온라인 결제 주문을 더해요. 취소·환불·미결제 주문은 빼고, 정산 금액이나 수수료는 반영하지 않아요.</p><p>주문 수는 주문이 들어온 날, 결제 완료액은 결제를 마친 날을 기준으로 세고, 날짜는 한국 시간이에요.</p></InfoTooltip></span>
            <b>{count(summary.monthTotals.collectedAmount)}<small>원</small></b>
            <span className="sr-only">결제 완료 {count(summary.monthTotals.paidOrderCount)}건</span>
          </div>
          <dl className="am-ops-sales-stats">
            {stats.map(stat => <div key={stat.label} title={stat.foot}><dt>{stat.label}</dt><dd>{stat.value}</dd><dd className="sr-only">{stat.foot}</dd></div>)}
          </dl>
        </div>
        <div className="am-ops-sales-cal-head"><h2 className="am-ops-h-content">날마다 결제 완료액</h2><span>진할수록 많이 팔린 날{navigation.current ? " · 오늘은 테두리" : ""}</span></div>
        <DailyCalendar days={summary.days} todayDate={navigation.current ? summary.today.date : null} />
      </section>
      <div className="am-ops-sales-side">
        <section className="am-ops-sbox" aria-label="많이 팔린 메뉴">
          <h2 className="am-ops-h-content">많이 팔린 메뉴 <small>10위까지</small></h2>
          {!summary.topItems.length ? <p className="am-ops-sales-empty">아직 결제된 메뉴가 없어요</p> : <ol className="am-ops-topmenu">
            {summary.topItems.map((item, index) => <li key={item.name} title={`${count(item.quantity)}개 · ${formatSalesAmount(item.collectedAmount)}`}>
              <i>{index + 1}</i>
              <span>{item.name}<span className="sr-only"> {count(item.quantity)}개</span></span>
              <b>{count(item.collectedAmount)}<span className="sr-only">원</span></b>
              <span className="am-ops-topmenu-bar" aria-hidden="true"><u style={{ width: `${Math.max(2, Math.round(item.collectedAmount / topMax * 100))}%` }} /></span>
            </li>)}
          </ol>}
        </section>
        <section className="am-ops-sbox" aria-label="결제 수단">
          <h2 className="am-ops-h-content">결제 수단</h2>
          {!summary.paymentMethods.length ? <p className="am-ops-sales-empty">아직 결제 내역이 없어요</p> : <>
            <div className="am-ops-split" aria-hidden="true">
              {summary.paymentMethods.map((method, index) => <i key={method.method} style={{ flexGrow: Math.max(method.collectedAmount, 1), background: METHOD_TONES[index % METHOD_TONES.length] }} />)}
            </div>
            <ul className="am-ops-legend">
              {summary.paymentMethods.map((method, index) => {
                const share = `${count(method.orderCount)}건${methodTotal > 0 ? ` · ${Math.round(method.collectedAmount / methodTotal * 100)}%` : ""}`;
                return <li key={method.method} title={share}>
                  <i aria-hidden="true" style={{ background: METHOD_TONES[index % METHOD_TONES.length] }} />
                  <span>{METHODS[method.method]}<span className="sr-only"> {share}</span></span>
                  <b>{formatSalesAmount(method.collectedAmount)}</b>
                </li>;
              })}
            </ul>
          </>}
        </section>
        <dl className="am-ops-sbox am-ops-sales-states">
          <div title={formatSalesAmount(summary.orderStates.cancelledOrderAmount)}><dt>취소 주문</dt><dd>{count(summary.orderStates.cancelledOrderCount)}건</dd><dd className="sr-only">{formatSalesAmount(summary.orderStates.cancelledOrderAmount)}</dd></div>
          <div title={formatSalesAmount(summary.orderStates.unpaidOrderAmount)} data-alert={summary.orderStates.unpaidOrderCount > 0 ? "" : undefined}><dt>{navigation.current ? "아직 결제 안 됨" : "미결제로 남은 주문"}</dt><dd>{navigation.current && ordersAvailable && summary.orderStates.unpaidOrderCount > 0
            ? <Link href={`/mypage/menus/${menuId}/orders?stage=unpaid`} aria-label={`아직 결제 안 된 주문 ${count(summary.orderStates.unpaidOrderCount)}건 카운터에서 보기`}>{count(summary.orderStates.unpaidOrderCount)}건<ChevronRight aria-hidden="true" /></Link>
            : <>{count(summary.orderStates.unpaidOrderCount)}건</>}</dd><dd className="sr-only">{formatSalesAmount(summary.orderStates.unpaidOrderAmount)}</dd></div>
        </dl>
      </div>
    </div>
  </div>;
}
