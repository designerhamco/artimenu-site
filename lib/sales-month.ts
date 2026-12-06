/** 매출 month navigation (renewal B, 2026-12-07): `?month=YYYY-MM`, KST, from 24 months back up to the current month. */
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
export const SALES_MONTHS_BACK = 24;

function kstYearMonth(value: Date) {
  const shifted = new Date(value.getTime() + KST_OFFSET_MS);
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1 };
}
const index = ({ year, month }: { year: number; month: number }) => year * 12 + (month - 1);
const fromIndex = (value: number) => ({ year: Math.floor(value / 12), month: (value % 12) + 1 });
const key = ({ year, month }: { year: number; month: number }) => `${year}-${String(month).padStart(2, "0")}`;

export type SalesMonthSelection = {
  /** A moment inside the chosen month to pass to the summary (now for the current month, the last KST day at noon otherwise). */
  at: Date;
  current: boolean;
  label: string;
  previousMonth: string | null;
  nextMonth: string | null;
};

export function resolveSalesMonth(value: unknown, now = new Date()): SalesMonthSelection {
  const today = kstYearMonth(now);
  const latest = index(today), earliest = latest - (SALES_MONTHS_BACK - 1);
  const match = typeof value === "string" ? /^(\d{4})-(\d{2})$/.exec(value) : null;
  let chosen = latest;
  if (match) {
    const requested = index({ year: Number(match[1]), month: Number(match[2]) });
    if (Number(match[2]) >= 1 && Number(match[2]) <= 12 && requested >= earliest && requested <= latest) chosen = requested;
  }
  const { year, month } = fromIndex(chosen);
  const current = chosen === latest;
  const at = current ? now : new Date(Date.UTC(year, month, 0, 12) - KST_OFFSET_MS);
  return {
    at,
    current,
    label: `${year}년 ${month}월`,
    previousMonth: chosen > earliest ? key(fromIndex(chosen - 1)) : null,
    nextMonth: chosen < latest ? key(fromIndex(chosen + 1)) : null,
  };
}
