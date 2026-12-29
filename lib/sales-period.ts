/**
 * 매출 기간 (2026-12-30, canvas SalesP · SalesP2): 일간 · 주간 · 월간 · 연간 · 기간 선택. Days are Korean time; a week runs
 * Monday to Sunday. Every period has the same-length period right before it for comparison (a day compares with the
 * same weekday one week earlier). Reaches back as far as the old month navigation (SALES_MONTHS_BACK months).
 */
import { SALES_MONTHS_BACK } from "./sales-month";

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
export const SALES_CUSTOM_MAX_DAYS = 366;
/** A custom range longer than this is drawn month by month. */
export const SALES_CUSTOM_DAILY_MAX_DAYS = 62;
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export type SalesPeriodKind = "day" | "week" | "month" | "year" | "custom";
export const SALES_PERIOD_KINDS: readonly SalesPeriodKind[] = ["day", "week", "month", "year", "custom"];
export const SALES_PERIOD_LABELS: Record<SalesPeriodKind, string> = { day: "일간", week: "주간", month: "월간", year: "연간", custom: "기간 선택" };

/** A calendar day in Korean time, as a day number (days since 1970-01-01). */
type DayNumber = number;
const dayNumber = (year: number, month: number, day: number): DayNumber => Math.round(Date.UTC(year, month - 1, day) / DAY_MS);
const parts = (value: DayNumber) => {
  const date = new Date(value * DAY_MS);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate(), weekday: date.getUTCDay() };
};
const pad = (value: number) => String(value).padStart(2, "0");
export const salesDateKey = (value: DayNumber) => { const { year, month, day } = parts(value); return `${year}-${pad(month)}-${pad(day)}`; };
const startIso = (value: DayNumber) => new Date(value * DAY_MS - KST_OFFSET_MS).toISOString();
const todayNumber = (now: Date): DayNumber => Math.floor((now.getTime() + KST_OFFSET_MS) / DAY_MS);

function parseDate(value: unknown): DayNumber | null {
  const match = typeof value === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (!match) return null;
  const number = dayNumber(Number(match[1]), Number(match[2]), Number(match[3]));
  return salesDateKey(number) === value ? number : null;
}

export type SalesPeriodQuery = { period?: unknown; date?: unknown; month?: unknown; from?: unknown; to?: unknown };

export type SalesSlot = {
  /** Bucket key as the report returns it: YYYY-MM-DD (the day, or the first day of the month). */
  key: string;
  /** Short axis label: 월 28 · 1 · 3월. */
  label: string;
  /** Full wording for titles and screen readers. */
  name: string;
  today: boolean;
  future: boolean;
  /** Query of the smaller period this bar opens (a day, or a month in the year view). */
  query: string | null;
};

export type SalesPeriod = {
  kind: SalesPeriodKind;
  /** First and last day, YYYY-MM-DD (inclusive). */
  from: string;
  to: string;
  days: number;
  startIso: string;
  endIso: string;
  /** The period holds today (Korean time). */
  current: boolean;
  label: string;
  /** 오늘 · 이번 주 · 이번 달 · 올해, or the day count of a custom range. */
  sub: string | null;
  /** Hero title: 오늘 · 이번 주 · 12월 · 2026년 · 고른 기간. */
  title: string;
  bucket: "day" | "month";
  slots: SalesSlot[];
  /** Canonical query string (without ?), and the neighbours; null at the limits. */
  query: string;
  previousQuery: string | null;
  nextQuery: string | null;
  /** The same-length period right before. */
  compare: {
    startIso: string;
    endIso: string;
    /** End of the part that has passed in the current period (same elapsed time); null for a finished period. */
    partialEndIso: string | null;
    /** Legend: 지난주 · 지난주 수요일 · 11월 · 2025년 · 11.17 – 11.30. */
    label: string;
    /** "지난주 같은 때보다" … */
    phrase: string;
    slotKeys: Array<string | null>;
  };
  /** Legend for this period's bars. */
  legend: string;
};

const monthStart = (year: number, month: number) => dayNumber(year, month, 1);
const addMonths = (year: number, month: number, delta: number) => { const index = year * 12 + (month - 1) + delta; return { year: Math.floor(index / 12), month: (index % 12) + 1 }; };
const shortDay = (value: DayNumber) => { const { month, day } = parts(value); return `${month}.${day}`; };
const longDay = (value: DayNumber) => { const { month, day } = parts(value); return `${month}월 ${day}일`; };

export function resolveSalesPeriod(query: SalesPeriodQuery, now = new Date()): SalesPeriod {
  const today = todayNumber(now);
  const todayParts = parts(today);
  const earliestMonth = addMonths(todayParts.year, todayParts.month, -(SALES_MONTHS_BACK - 1));
  const earliest = monthStart(earliestMonth.year, earliestMonth.month);
  const clamp = (value: DayNumber) => Math.min(today, Math.max(earliest, value));

  let kind: SalesPeriodKind = SALES_PERIOD_KINDS.includes(query.period as SalesPeriodKind) ? query.period as SalesPeriodKind : "month";
  // Old links: ?month=YYYY-MM.
  const monthMatch = typeof query.month === "string" ? /^(\d{4})-(\d{2})$/.exec(query.month) : null;
  const dateText = typeof query.date === "string" ? query.date : "";
  let anchor = today;
  if (kind === "month") {
    const match = /^(\d{4})-(\d{2})$/.exec(dateText) ?? monthMatch;
    if (match && Number(match[2]) >= 1 && Number(match[2]) <= 12) anchor = monthStart(Number(match[1]), Number(match[2]));
    else anchor = parseDate(dateText) ?? today;
  } else if (kind === "year") {
    const match = /^(\d{4})$/.exec(dateText);
    anchor = match ? dayNumber(Number(match[1]), 1, 1) : parseDate(dateText) ?? today;
    // A year that only partly reaches back still shows (its early months are simply empty).
    if (parts(anchor).year < parts(earliest).year || parts(anchor).year > todayParts.year) anchor = today;
  } else if (kind !== "custom") anchor = parseDate(dateText) ?? today;
  if (kind !== "year" && (anchor < earliest || anchor > today)) anchor = kind === "month" && anchor > today ? today : clamp(anchor);

  let from: DayNumber, to: DayNumber;
  if (kind === "custom") {
    const start = parseDate(query.from), end = parseDate(query.to);
    if (start === null || end === null || start > end) { kind = "month"; from = to = today; }
    else {
      from = clamp(start); to = clamp(end);
      if (to - from + 1 > SALES_CUSTOM_MAX_DAYS) from = to - SALES_CUSTOM_MAX_DAYS + 1;
    }
  } else from = to = anchor;
  const anchorParts = parts(anchor);
  if (kind === "week") { from = anchor - ((anchorParts.weekday + 6) % 7); to = from + 6; }
  else if (kind === "month") { from = monthStart(anchorParts.year, anchorParts.month); const next = addMonths(anchorParts.year, anchorParts.month, 1); to = monthStart(next.year, next.month) - 1; }
  else if (kind === "year") { from = dayNumber(anchorParts.year, 1, 1); to = dayNumber(anchorParts.year + 1, 1, 1) - 1; }

  const days = to - from + 1;
  const current = today >= from && today <= to;
  const fromParts = parts(from), toParts = parts(to);
  const bucket: "day" | "month" = kind === "year" || (kind === "custom" && days > SALES_CUSTOM_DAILY_MAX_DAYS) ? "month" : "day";

  // The period before: same length; a day compares with the same weekday a week earlier.
  let previousFrom: DayNumber, previousTo: DayNumber;
  if (kind === "day") previousFrom = previousTo = from - 7;
  else if (kind === "month") { const before = addMonths(fromParts.year, fromParts.month, -1); previousFrom = monthStart(before.year, before.month); previousTo = from - 1; }
  else if (kind === "year") { previousFrom = dayNumber(fromParts.year - 1, 1, 1); previousTo = from - 1; }
  else { previousFrom = from - days; previousTo = from - 1; }
  const elapsed = Math.min(now.getTime() - (from * DAY_MS - KST_OFFSET_MS), (previousTo + 1 - previousFrom) * DAY_MS);

  const dayQuery = (value: DayNumber) => `period=day&date=${salesDateKey(value)}`;
  const slots: SalesSlot[] = [];
  const slotKeys: Array<string | null> = [];
  if (bucket === "day") {
    for (let value = from; value <= to; value += 1) {
      const { month, day, weekday } = parts(value);
      slots.push({
        key: salesDateKey(value),
        label: kind === "week" ? `${WEEKDAYS[weekday]} ${day}` : kind === "custom" && (value === from || day === 1) ? `${month}.${day}` : String(day),
        name: `${month}월 ${day}일 (${WEEKDAYS[weekday]})`,
        today: value === today, future: value > today,
        query: value > today || value < earliest ? null : dayQuery(value),
      });
      const before = kind === "month" ? previousFrom + (value - from) : value - (from - previousFrom);
      slotKeys.push(kind !== "day" && before <= previousTo ? salesDateKey(before) : null);
    }
  } else {
    let cursor = { year: fromParts.year, month: fromParts.month };
    const last = toParts.year * 12 + toParts.month;
    const span = last - (fromParts.year * 12 + fromParts.month) + 1;
    while (cursor.year * 12 + cursor.month <= last) {
      const start = monthStart(cursor.year, cursor.month);
      const isToday = cursor.year === todayParts.year && cursor.month === todayParts.month;
      slots.push({
        key: salesDateKey(start), label: `${cursor.month}월`, name: `${cursor.year}년 ${cursor.month}월`,
        today: isToday, future: start > today,
        query: start > today || start < earliest ? null : `period=month&date=${cursor.year}-${pad(cursor.month)}`,
      });
      const before = addMonths(cursor.year, cursor.month, kind === "year" ? -12 : -span);
      slotKeys.push(salesDateKey(monthStart(before.year, before.month)));
      cursor = addMonths(cursor.year, cursor.month, 1);
    }
  }

  const sameYear = fromParts.year === todayParts.year && toParts.year === todayParts.year;
  const range = (start: DayNumber, end: DayNumber) => `${longDay(start)} – ${longDay(end)}`;
  let label: string, sub: string | null = null, title: string, legend: string, compareLabel: string, phrase: string, canonical: string;
  let previousQuery: string | null = null, nextQuery: string | null = null;
  if (kind === "day") {
    label = `${sameYear ? "" : `${fromParts.year}년 `}${longDay(from)} (${WEEKDAYS[fromParts.weekday]})`;
    sub = current ? "오늘" : from === today - 1 ? "어제" : null;
    title = current ? "오늘" : longDay(from); legend = current ? "오늘" : shortDay(from);
    compareLabel = current || from === today - 1 || today - from < 7 ? `지난주 ${WEEKDAYS[fromParts.weekday]}요일` : `${shortDay(previousFrom)} (${WEEKDAYS[fromParts.weekday]})`;
    phrase = current ? `지난주 ${WEEKDAYS[fromParts.weekday]}요일 이 시간보다` : `한 주 전 ${WEEKDAYS[fromParts.weekday]}요일보다`;
    canonical = dayQuery(from);
    previousQuery = from - 1 >= earliest ? dayQuery(from - 1) : null;
    nextQuery = from + 1 <= today ? dayQuery(from + 1) : null;
  } else if (kind === "week") {
    label = range(from, to); sub = current ? "이번 주" : to === today - ((todayParts.weekday + 6) % 7) - 1 ? "지난주" : null;
    title = current ? "이번 주" : `${shortDay(from)} – ${shortDay(to)}`; legend = current ? "이번 주" : `${shortDay(from)} – ${shortDay(to)}`;
    compareLabel = current ? "지난주" : "그 전 주"; phrase = current ? "지난주 같은 때보다" : "그 전 주보다";
    canonical = `period=week&date=${salesDateKey(from)}`;
    previousQuery = to - 7 >= earliest ? `period=week&date=${salesDateKey(from - 7)}` : null;
    nextQuery = from + 7 <= today ? `period=week&date=${salesDateKey(from + 7)}` : null;
  } else if (kind === "month") {
    const before = parts(previousFrom);
    label = `${fromParts.year}년 ${fromParts.month}월`; sub = current ? "이번 달" : null;
    title = `${fromParts.month}월`; legend = `${fromParts.month}월`;
    compareLabel = `${before.month}월`; phrase = current ? "지난달 같은 날까지보다" : `${before.month}월보다`;
    canonical = `period=month&date=${fromParts.year}-${pad(fromParts.month)}`;
    previousQuery = previousFrom >= earliest ? `period=month&date=${before.year}-${pad(before.month)}` : null;
    const next = addMonths(fromParts.year, fromParts.month, 1);
    nextQuery = monthStart(next.year, next.month) <= today ? `period=month&date=${next.year}-${pad(next.month)}` : null;
  } else if (kind === "year") {
    label = `${fromParts.year}년`; sub = current ? "올해" : null;
    title = `${fromParts.year}년`; legend = `${fromParts.year}년`;
    compareLabel = `${fromParts.year - 1}년`; phrase = current ? "작년 같은 날까지보다" : `${fromParts.year - 1}년보다`;
    canonical = `period=year&date=${fromParts.year}`;
    previousQuery = fromParts.year - 1 >= parts(earliest).year ? `period=year&date=${fromParts.year - 1}` : null;
    nextQuery = fromParts.year + 1 <= todayParts.year ? `period=year&date=${fromParts.year + 1}` : null;
  } else {
    label = range(from, to); sub = `${days}일`;
    title = "고른 기간"; legend = `${shortDay(from)} – ${shortDay(to)}`;
    compareLabel = `${shortDay(previousFrom)} – ${shortDay(previousTo)}`; phrase = `바로 앞 ${days}일보다`;
    canonical = `period=custom&from=${salesDateKey(from)}&to=${salesDateKey(to)}`;
  }

  return {
    kind, from: salesDateKey(from), to: salesDateKey(to), days,
    startIso: startIso(from), endIso: startIso(to + 1), current, label, sub, title, bucket, slots,
    query: canonical, previousQuery, nextQuery, legend,
    compare: {
      startIso: startIso(previousFrom), endIso: startIso(previousTo + 1),
      partialEndIso: current && elapsed > 0 ? new Date(previousFrom * DAY_MS - KST_OFFSET_MS + elapsed).toISOString() : null,
      label: compareLabel, phrase, slotKeys,
    },
  };
}

/** Quick picks of the 기간 선택 popover, as query strings. */
export function salesQuickRanges(now = new Date()) {
  const today = todayNumber(now);
  const { year, month } = parts(today);
  const before = addMonths(year, month, -1);
  const custom = (from: DayNumber, to: DayNumber) => `period=custom&from=${salesDateKey(from)}&to=${salesDateKey(to)}`;
  return [
    { label: "오늘", query: `period=day&date=${salesDateKey(today)}` },
    { label: "어제", query: `period=day&date=${salesDateKey(today - 1)}` },
    { label: "최근 7일", query: custom(today - 6, today) },
    { label: "최근 30일", query: custom(today - 29, today) },
    { label: "지난달", query: `period=month&date=${before.year}-${pad(before.month)}` },
  ];
}

/** The earliest and latest day a custom range may use (YYYY-MM-DD), for the date fields. */
export function salesDateLimits(now = new Date()) {
  const today = todayNumber(now);
  const { year, month } = parts(today);
  const earliest = addMonths(year, month, -(SALES_MONTHS_BACK - 1));
  return { min: salesDateKey(monthStart(earliest.year, earliest.month)), max: salesDateKey(today) };
}
