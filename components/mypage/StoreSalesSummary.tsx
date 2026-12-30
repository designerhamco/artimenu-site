/**
 * 매출 달력과 금액 표기 (2026-12-17 editorial). The page itself is StoreSalesReport (2026-12-30, 기간 보기); the month
 * view keeps this calendar as one of its views.
 */
import type { SalesSummaryDay } from "@/lib/sales-summary";

export const formatSalesAmount = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;
const count = (value: number) => value.toLocaleString("ko-KR");

/** Short amount for a calendar cell: 1.4백만, 35만, 8,000원; nothing for a day without sales. */
export function formatCalendarAmount(amount: number) {
  if (amount <= 0) return "";
  if (amount >= 1_000_000) return `${(Math.round(amount / 100_000) / 10).toLocaleString("ko-KR")}백만`;
  if (amount >= 10_000) return `${Math.round(amount / 10_000).toLocaleString("ko-KR")}만`;
  return formatSalesAmount(amount);
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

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
export function SalesCalendar({ days, todayDate }: { days: SalesSummaryDay[]; todayDate: string | null }) {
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
