import Link from "next/link";
import { ChevronLeft, ChevronRight } from "@/app/components/ui/site-arrow";
import InfoTooltip from "@/components/ui/InfoTooltip";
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
/** Top items shown before 모두 보기 (2026-12-17, canvas SalesE ②). */
const TOP_VISIBLE = 6;

/** Strength step 1–4 of a day's collected amount against the month's best day (0 = no sales). */
export function salesDayLevel(amount: number, max: number) {
  if (amount <= 0 || max <= 0) return 0;
  const ratio = amount / max;
  return ratio < 0.25 ? 1 : ratio < 0.5 ? 2 : ratio < 0.75 ? 3 : 4;
}

/**
 * Daily collected amount as a month calendar (editorial, canvas SalesO): soft orange steps, the one best day strong orange,
 * today has a 2px black edge, days still to come are light. Each cell keeps the full figure as its title and for
 * screen readers.
 */
function DailyCalendar({ days, todayDate }: { days: SalesMonthSummary["days"]; todayDate: string | null }) {
  const max = Math.max(1, ...days.map(day => day.collectedAmount));
  // The one strong orange cell: the best day, only when a single day holds the month's highest amount.
  const bestDays = days.filter(day => day.collectedAmount > 0 && day.collectedAmount === max);
  const bestDate = bestDays.length === 1 && (todayDate === null || bestDays[0].date <= todayDate) ? bestDays[0].date : null;
  const lead = days.length ? new Date(`${days[0].date}T00:00:00Z`).getUTCDay() : 0;
  return <div className="am-sl-cal">
    <div className="am-sl-wk" aria-hidden="true">{WEEKDAYS.map(day => <span key={day}>{day}</span>)}</div>
    <ol aria-label={`일별 결제 완료액 ${days.length}일`}>
      {Array.from({ length: lead }, (_, index) => <li key={`lead-${index}`} aria-hidden="true" data-blank="" />)}
      {days.map(day => {
        const date = Number(day.date.slice(-2));
        const future = todayDate !== null && day.date > todayDate;
        const detail = `${date}일 · ${formatSalesAmount(day.collectedAmount)} · 접수 ${count(day.orderCount)}건 · 결제 완료 ${count(day.paidOrderCount)}건`;
        return <li key={day.date} title={future ? `${date}일` : detail} data-today={day.date === todayDate ? "" : undefined}
          data-future={future ? "" : undefined} data-level={future ? undefined : salesDayLevel(day.collectedAmount, max)} data-best={day.date === bestDate ? "" : undefined}>
          <b aria-hidden="true">{date}</b>
          {!future ? <em aria-hidden="true">{formatCalendarAmount(day.collectedAmount) || "–"}</em> : null}
          <span className="sr-only">{future ? `${date}일 · 아직` : `${detail}${day.date === bestDate ? " · 이달 최고" : ""}`}</span>
        </li>;
      })}
    </ol>
  </div>;
}

/** Payment method colours: the first method in soft orange, the rest gray (2026-12-17 orange refinement). */
const METHOD_TONES = ["#ffa070", "#ffd2bc", "#e2e2e2", "#f0f0f0"];

/** ‹ 2026년 12월 › beside the page title (StoreOperationsShell titleMeta). */
export function SalesMonthNav({ navigation }: { navigation: SalesMonthNavigation }) {
  return <nav className="am-sl-month" aria-label="조회 월">
    {navigation.previousHref ? <Link href={navigation.previousHref} className="am-sl-mbtn" aria-label="지난달"><ChevronLeft aria-hidden="true" /></Link>
      : <span className="am-sl-mbtn" aria-disabled="true"><ChevronLeft aria-hidden="true" /></span>}
    <b aria-current="date">{navigation.label}</b>
    {navigation.nextHref ? <Link href={navigation.nextHref} className="am-sl-mbtn" aria-label="다음 달"><ChevronRight aria-hidden="true" /></Link>
      : <span className="am-sl-mbtn" aria-disabled="true"><ChevronRight aria-hidden="true" /></span>}
  </nav>;
}

/**
 * 매출, editorial look (canvas SalesE, 2026-12-17, user: "여기서 추천대로 만들어줘"): a white box with the month's
 * collected amount (34px) and three numbers, then the daily calendar in soft orange steps (the best day strong orange); beside it 많이 팔린 메뉴 (6 then
 * 모두 보기), 결제 수단 and 취소 · 미결제. Values are the existing monthly summary; nothing new is computed.
 */
export default function StoreSalesSummary({ summary, menuId, ordersAvailable, navigation }: {
  summary: SalesMonthSummary; menuId: string; ordersAvailable: boolean; navigation: SalesMonthNavigation;
}) {
  const month = `${summary.month}월`;
  const visibleDays = navigation.current ? summary.days.slice(0, Number(summary.today.date.slice(-2))) : summary.days;
  const paidDays = visibleDays.filter(day => day.paidOrderCount > 0).length;
  // Ranked by quantity (lib/sales-summary.ts), so the bar follows quantity too and shrinks with the rank.
  const topMax = Math.max(1, ...summary.topItems.map(item => item.quantity));
  const methodTotal = summary.paymentMethods.reduce((sum, method) => sum + method.collectedAmount, 0);
  const stats = navigation.current ? [
    { label: "오늘 결제 완료", value: formatSalesAmount(summary.today.collectedAmount), foot: `결제 완료 ${count(summary.today.paidOrderCount)}건` },
    { label: "오늘 접수 주문", value: `${count(summary.today.orderCount)}건`, foot: "취소 포함" },
    { label: `${month} 접수 주문`, value: `${count(summary.monthTotals.orderCount)}건`, foot: "취소 포함" },
  ] : [
    { label: "결제 완료 건수", value: `${count(summary.monthTotals.paidOrderCount)}건`, foot: `결제가 있던 날 ${count(paidDays)}일` },
    { label: "취소 주문", value: `${count(summary.orderStates.cancelledOrderCount)}건`, foot: formatSalesAmount(summary.orderStates.cancelledOrderAmount) },
    { label: "접수 주문", value: `${count(summary.monthTotals.orderCount)}건`, foot: "취소 포함" },
  ];
  const unpaidLink = navigation.current && ordersAvailable && summary.orderStates.unpaidOrderCount > 0;
  const topRows = summary.topItems.map((item, index) => <li key={item.name} title={`${count(item.quantity)}개 · ${formatSalesAmount(item.collectedAmount)}`}>
    <i>{index + 1}</i>
    <span className="am-sl-nm">{item.name}</span>
    <span className="am-sl-q">{count(item.quantity)}개</span>
    <b>{count(item.collectedAmount)}<span className="sr-only">원</span></b>
    <span className="am-sl-bar" aria-hidden="true"><u style={{ width: `${Math.max(2, Math.round(item.quantity / topMax * 100))}%` }} /></span>
  </li>);
  return <div className="am-sl">
    <section className="am-sl-main" aria-label="매출 요약">
      <div className="am-sl-hero">
        <div className="am-sl-total">
          <p>{month} 결제 완료<InfoTooltip label="결제 완료액 안내"><p>매장에서 결제 완료로 처리한 카드·현금 주문과 온라인 결제 주문을 더해요. 취소·환불·미결제 주문은 빼고, 정산 금액이나 수수료는 반영하지 않아요.</p><p>주문 수는 주문이 들어온 날, 결제 완료액은 결제를 마친 날을 기준으로 세고, 날짜는 한국 시간이에요.</p></InfoTooltip></p>
          <b>{formatSalesAmount(summary.monthTotals.collectedAmount)}</b>
          <small>{summary.monthTotals.paidOrderCount > 0 ? `결제 완료 ${count(summary.monthTotals.paidOrderCount)}건` : "아직 결제된 주문이 없어요"}</small>
          {navigation.current && summary.today.collectedAmount > 0 ? <span className="am-sl-today">오늘 <b>+{formatSalesAmount(summary.today.collectedAmount)}</b></span> : null}
        </div>
        <dl className="am-sl-stats">
          {stats.map(stat => <div key={stat.label} title={stat.foot}><dt>{stat.label}</dt><dd>{stat.value}</dd><dd className="sr-only">{stat.foot}</dd></div>)}
        </dl>
      </div>
      <div className="am-sl-calh">
        <h2>날마다 결제 완료액</h2>
        <span>진할수록 많이 판 날{navigation.current ? " · 오늘은 굵은 테두리" : ""}</span>
        <span className="am-sl-key" aria-hidden="true">적음<i data-level="1" /><i data-level="2" /><i data-level="3" /><i data-level="4" />많음</span>
      </div>
      <DailyCalendar days={summary.days} todayDate={navigation.current ? summary.today.date : null} />
    </section>
    <div className="am-sl-side">
      <section className="am-sl-box" aria-label="많이 팔린 메뉴">
        <h2>많이 팔린 메뉴 <small>10위까지</small></h2>
        {!summary.topItems.length ? <p className="am-sl-empty">아직 결제된 메뉴가 없어요</p> : <>
          <ol className="am-sl-top">{topRows.slice(0, TOP_VISIBLE)}</ol>
          {topRows.length > TOP_VISIBLE ? <details className="am-sl-more">
            <summary>{`${topRows.length}위까지 모두 보기`}</summary>
            <ol className="am-sl-top" start={TOP_VISIBLE + 1}>{topRows.slice(TOP_VISIBLE)}</ol>
          </details> : null}
        </>}
      </section>
      <section className="am-sl-box" aria-label="결제 수단">
        <h2>결제 수단</h2>
        {!summary.paymentMethods.length ? <p className="am-sl-empty">아직 결제 내역이 없어요</p> : <>
          <div className="am-sl-split" aria-hidden="true">
            {summary.paymentMethods.map((method, index) => <i key={method.method} style={{ flexGrow: Math.max(method.collectedAmount, 1), background: METHOD_TONES[index % METHOD_TONES.length] }} />)}
          </div>
          <ul className="am-sl-leg">
            {summary.paymentMethods.map((method, index) => {
              const share = `${count(method.orderCount)}건${methodTotal > 0 ? ` · ${Math.round(method.collectedAmount / methodTotal * 100)}%` : ""}`;
              return <li key={method.method}>
                <i aria-hidden="true" style={{ background: METHOD_TONES[index % METHOD_TONES.length] }} />
                <span className="am-sl-nm">{METHODS[method.method]}</span>
                <span className="am-sl-q">{share}</span>
                <b>{formatSalesAmount(method.collectedAmount)}</b>
              </li>;
            })}
          </ul>
        </>}
      </section>
      <section className="am-sl-box" aria-label="취소 · 미결제">
        <h2>취소 · 미결제</h2>
        <ul className="am-sl-st">
          <li><span className="am-sl-nm">취소 주문</span><b>{count(summary.orderStates.cancelledOrderCount)}건 · {formatSalesAmount(summary.orderStates.cancelledOrderAmount)}</b></li>
          <li data-alert={summary.orderStates.unpaidOrderCount > 0 ? "" : undefined}>
            <span className="am-sl-nm">{navigation.current ? "아직 결제 안 됨" : "미결제로 남은 주문"}</span>
            <b>{count(summary.orderStates.unpaidOrderCount)}건 · {formatSalesAmount(summary.orderStates.unpaidOrderAmount)}</b>
            {unpaidLink ? <Link href={`/mypage/menus/${menuId}/orders?stage=unpaid`} className="am-sl-link">카운터에서 보기<ChevronRight aria-hidden="true" /></Link> : null}
          </li>
        </ul>
      </section>
    </div>
  </div>;
}
