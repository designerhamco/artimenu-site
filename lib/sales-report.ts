/**
 * 매출 기간 보기의 화면용 자료 (2026-12-30, canvas SalesP · SalesP2). The database function
 * `get_menu_sales_report` returns sums; this file lines them up with the period's slots, the period before and
 * the hours of the day. 매출 = orders recorded as paid, at the time the payment was completed (Korean time).
 */
import type { SalesPeriod } from "./sales-period";

export type SalesMethod = "manual_card" | "manual_cash" | "pg" | "other";
export type SalesMode = "table" | "here" | "takeout";

/** One call of the database function. */
export type SalesReportRows = {
  totals: { orderCount: number; paidCount: number; collected: number; cancelledCount: number; cancelledAmount: number; unpaidCount: number; unpaidAmount: number };
  series: Array<{ bucket: string; orderCount: number; paidCount: number; collected: number }>;
  hours: Array<{ hour: number; paidCount: number; collected: number }>;
  methods: Array<{ method: string; paidCount: number; collected: number }>;
  modes: Array<{ mode: string; paidCount: number; collected: number }>;
  items: Array<{ name: string; quantity: number; amount: number }>;
  hourItems: Array<{ hour: number; name: string; quantity: number; amount: number; itemCount: number }>;
};

const number = (value: unknown) => { const parsed = Number(value); return Number.isFinite(parsed) ? parsed : 0; };
const list = (value: unknown): Array<Record<string, unknown>> => Array.isArray(value) ? value.filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === "object") : [];

/** Reads the function's JSON defensively (numbers may arrive as strings). */
export function parseSalesReportRows(value: unknown): SalesReportRows {
  const root = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const totals = root.totals && typeof root.totals === "object" ? root.totals as Record<string, unknown> : {};
  return {
    totals: {
      orderCount: number(totals.orderCount), paidCount: number(totals.paidCount), collected: number(totals.collected),
      cancelledCount: number(totals.cancelledCount), cancelledAmount: number(totals.cancelledAmount),
      unpaidCount: number(totals.unpaidCount), unpaidAmount: number(totals.unpaidAmount),
    },
    series: list(root.series).map(row => ({ bucket: String(row.bucket ?? ""), orderCount: number(row.orderCount), paidCount: number(row.paidCount), collected: number(row.collected) })),
    hours: list(root.hours).map(row => ({ hour: number(row.hour), paidCount: number(row.paidCount), collected: number(row.collected) })),
    methods: list(root.methods).map(row => ({ method: String(row.method ?? "other"), paidCount: number(row.paidCount), collected: number(row.collected) })),
    modes: list(root.modes).map(row => ({ mode: String(row.mode ?? "table"), paidCount: number(row.paidCount), collected: number(row.collected) })),
    items: list(root.items).map(row => ({ name: String(row.name ?? ""), quantity: number(row.quantity), amount: number(row.amount) })),
    hourItems: list(root.hourItems).map(row => ({ hour: number(row.hour), name: String(row.name ?? ""), quantity: number(row.quantity), amount: number(row.amount), itemCount: number(row.itemCount) })),
  };
}

export type SalesStoreMark = { id: string; name: string };
export type SalesReportItem = { name: string; quantity: number; amount: number; store?: SalesStoreMark };

export type SalesReport = {
  totals: SalesReportRows["totals"];
  /** Collected amount of the period before, up to the same elapsed time when this period is still running. */
  previousCollected: number;
  /** Whole-number percent against previousCollected; null when there is nothing to compare with. */
  change: number | null;
  /** One bar per slot of the period (days or months); previous is the bar of the period before (null = none). */
  bars: Array<{ key: string; collected: number; paidCount: number; orderCount: number; previous: number | null }>;
  /** Hours of the day, from the first to the last hour with a payment in either period (at least 9–21 when anything sold). */
  hours: Array<{ hour: number; collected: number; paidCount: number; previous: number | null }>;
  /** The slot holding today, when the period does (오늘 결제 완료). */
  today: { collected: number; paidCount: number; orderCount: number } | null;
  methods: Array<{ method: SalesMethod; paidCount: number; collected: number }>;
  modes: Array<{ mode: SalesMode; paidCount: number; collected: number }>;
  /** Every sold menu, most sold first. */
  items: SalesReportItem[];
  /** Menus on the menu now that were not sold in the period; null when not known (전체 메뉴판). */
  unsold: string[] | null;
  /** Menus sold in each hour (most sold first, 50 at most), with the real number of menus. */
  hourItems: Array<{ hour: number; itemCount: number; items: SalesReportItem[] }>;
};

const METHOD_ORDER: readonly SalesMethod[] = ["manual_card", "manual_cash", "pg", "other"];
const MODE_ORDER: readonly SalesMode[] = ["table", "here", "takeout"];
const DEFAULT_HOURS: readonly [number, number] = [9, 21];
const byQuantity = (left: SalesReportItem, right: SalesReportItem) => right.quantity - left.quantity || right.amount - left.amount
  || left.name.localeCompare(right.name, "ko") || (left.store?.name ?? "").localeCompare(right.store?.name ?? "", "ko");

function hourRange(current: SalesReportRows["hours"], previous: SalesReportRows["hours"] | null) {
  const used = [...current, ...(previous ?? [])].filter(row => row.collected > 0 || row.paidCount > 0).map(row => row.hour);
  if (!used.length) return null;
  return [Math.min(DEFAULT_HOURS[0], ...used), Math.max(DEFAULT_HOURS[1], ...used)] as const;
}

export function buildSalesReport({ period, current, previous, previousPartial, menuNames, now = new Date() }: {
  period: SalesPeriod;
  current: SalesReportRows;
  /** The whole period before (bars). */
  previous: SalesReportRows | null;
  /** The period before up to the same elapsed time; only for a period that is still running. */
  previousPartial: SalesReportRows | null;
  /** Names of the menus shown on the menu now, for 한 번도 안 팔린 메뉴; null to leave it out. */
  menuNames: readonly string[] | null;
  now?: Date;
}): SalesReport {
  const currentByKey = new Map(current.series.map(row => [row.bucket, row]));
  const previousByKey = new Map((previous?.series ?? []).map(row => [row.bucket, row]));
  const bars = period.slots.map((slot, index) => {
    const row = currentByKey.get(slot.key);
    const beforeKey = period.compare.slotKeys[index];
    return {
      key: slot.key, collected: row?.collected ?? 0, paidCount: row?.paidCount ?? 0, orderCount: row?.orderCount ?? 0,
      previous: previous && beforeKey ? previousByKey.get(beforeKey)?.collected ?? 0 : null,
    };
  });

  const range = hourRange(current.hours, previous?.hours ?? null);
  const hourNow = period.kind === "day" && period.current ? new Date(now.getTime() + 9 * 60 * 60 * 1000).getUTCHours() : null;
  const hours: SalesReport["hours"] = [];
  if (range) {
    const currentHours = new Map(current.hours.map(row => [row.hour, row]));
    const previousHours = new Map((previous?.hours ?? []).map(row => [row.hour, row]));
    for (let hour = range[0]; hour <= Math.max(range[1], hourNow ?? 0); hour += 1) {
      hours.push({ hour, collected: currentHours.get(hour)?.collected ?? 0, paidCount: currentHours.get(hour)?.paidCount ?? 0, previous: previous ? previousHours.get(hour)?.collected ?? 0 : null });
    }
  }

  const previousCollected = (period.current ? previousPartial ?? previous : previous)?.totals.collected ?? 0;
  const todayIndex = period.slots.findIndex(slot => slot.today);
  const sold = new Set(current.items.map(item => item.name));
  const hourGroups = new Map<number, { itemCount: number; items: SalesReportItem[] }>();
  for (const row of current.hourItems) {
    const group = hourGroups.get(row.hour) ?? { itemCount: row.itemCount, items: [] };
    group.items.push({ name: row.name, quantity: row.quantity, amount: row.amount });
    hourGroups.set(row.hour, group);
  }

  return {
    totals: current.totals,
    previousCollected,
    change: previousCollected > 0 ? Math.round((current.totals.collected - previousCollected) / previousCollected * 100) : null,
    bars, hours,
    today: todayIndex >= 0 && period.bucket === "day" ? { collected: bars[todayIndex].collected, paidCount: bars[todayIndex].paidCount, orderCount: bars[todayIndex].orderCount } : null,
    methods: METHOD_ORDER.flatMap(method => {
      const rows = current.methods.filter(row => (METHOD_ORDER.includes(row.method as SalesMethod) ? row.method : "other") === method);
      return rows.length ? [{ method, paidCount: rows.reduce((sum, row) => sum + row.paidCount, 0), collected: rows.reduce((sum, row) => sum + row.collected, 0) }] : [];
    }),
    modes: MODE_ORDER.flatMap(mode => {
      const rows = current.modes.filter(row => (MODE_ORDER.includes(row.mode as SalesMode) ? row.mode : "table") === mode);
      return rows.length ? [{ mode, paidCount: rows.reduce((sum, row) => sum + row.paidCount, 0), collected: rows.reduce((sum, row) => sum + row.collected, 0) }] : [];
    }),
    items: [...current.items].sort(byQuantity),
    unsold: menuNames ? [...new Set(menuNames.map(name => name.trim()).filter(Boolean))].filter(name => !sold.has(name)).sort((left, right) => left.localeCompare(right, "ko")) : null,
    hourItems: [...hourGroups.entries()].sort(([left], [right]) => left - right).map(([hour, group]) => ({ hour, ...group })),
  };
}

/** One row of 매장별 on 전체 메뉴판 매출. */
export type SalesReportStore = { id: string; name: string; collected: number; paidCount: number; todayCollected: number; unpaidCount: number; share: number };

/**
 * 전체 메뉴판 매출: adds up the menus' own reports of the same period. Nothing new is counted. Menus are ranked per
 * menu (they sell different things) and keep the menu they belong to; 안 팔린 메뉴 is left out.
 */
export function combineSalesReports(entries: ReadonlyArray<{ site: SalesStoreMark; report: SalesReport }>): { report: SalesReport; stores: SalesReportStore[] } | null {
  const [first] = entries;
  if (!first) return null;
  const sum = (pick: (report: SalesReport) => number) => entries.reduce((total, entry) => total + pick(entry.report), 0);
  const totals: SalesReport["totals"] = {
    orderCount: sum(r => r.totals.orderCount), paidCount: sum(r => r.totals.paidCount), collected: sum(r => r.totals.collected),
    cancelledCount: sum(r => r.totals.cancelledCount), cancelledAmount: sum(r => r.totals.cancelledAmount),
    unpaidCount: sum(r => r.totals.unpaidCount), unpaidAmount: sum(r => r.totals.unpaidAmount),
  };
  const previousCollected = sum(r => r.previousCollected);
  const bars = first.report.bars.map((bar, index) => {
    const all = entries.map(entry => entry.report.bars[index]).filter(Boolean);
    const before = all.filter(row => row.previous !== null);
    return {
      key: bar.key, collected: all.reduce((t, row) => t + row.collected, 0), paidCount: all.reduce((t, row) => t + row.paidCount, 0),
      orderCount: all.reduce((t, row) => t + row.orderCount, 0), previous: before.length ? before.reduce((t, row) => t + (row.previous ?? 0), 0) : null,
    };
  });
  const hourKeys = [...new Set(entries.flatMap(entry => entry.report.hours.map(row => row.hour)))].sort((a, b) => a - b);
  const hours = hourKeys.length ? Array.from({ length: hourKeys[hourKeys.length - 1] - hourKeys[0] + 1 }, (_, offset) => {
    const hour = hourKeys[0] + offset;
    const rows = entries.flatMap(entry => entry.report.hours.filter(row => row.hour === hour));
    const before = rows.filter(row => row.previous !== null);
    return { hour, collected: rows.reduce((t, row) => t + row.collected, 0), paidCount: rows.reduce((t, row) => t + row.paidCount, 0), previous: before.length ? before.reduce((t, row) => t + (row.previous ?? 0), 0) : null };
  }) : [];
  const todays = entries.flatMap(entry => entry.report.today ? [entry.report.today] : []);
  const hourGroups = new Map<number, { itemCount: number; items: SalesReportItem[] }>();
  for (const entry of entries) for (const group of entry.report.hourItems) {
    const known = hourGroups.get(group.hour) ?? { itemCount: 0, items: [] };
    known.itemCount += group.itemCount;
    known.items.push(...group.items.map(item => ({ ...item, store: entry.site })));
    hourGroups.set(group.hour, known);
  }
  const stores = entries.map(entry => ({
    id: entry.site.id, name: entry.site.name, collected: entry.report.totals.collected, paidCount: entry.report.totals.paidCount,
    todayCollected: entry.report.today?.collected ?? 0, unpaidCount: entry.report.totals.unpaidCount,
    share: totals.collected > 0 ? Math.round(entry.report.totals.collected / totals.collected * 100) : 0,
  })).sort((left, right) => right.collected - left.collected || left.name.localeCompare(right.name, "ko"));
  return {
    report: {
      totals, previousCollected,
      change: previousCollected > 0 ? Math.round((totals.collected - previousCollected) / previousCollected * 100) : null,
      bars, hours,
      today: todays.length ? { collected: todays.reduce((t, row) => t + row.collected, 0), paidCount: todays.reduce((t, row) => t + row.paidCount, 0), orderCount: todays.reduce((t, row) => t + row.orderCount, 0) } : null,
      methods: METHOD_ORDER.flatMap(method => {
        const rows = entries.flatMap(entry => entry.report.methods.filter(row => row.method === method));
        return rows.length ? [{ method, paidCount: rows.reduce((t, row) => t + row.paidCount, 0), collected: rows.reduce((t, row) => t + row.collected, 0) }] : [];
      }),
      modes: MODE_ORDER.flatMap(mode => {
        const rows = entries.flatMap(entry => entry.report.modes.filter(row => row.mode === mode));
        return rows.length ? [{ mode, paidCount: rows.reduce((t, row) => t + row.paidCount, 0), collected: rows.reduce((t, row) => t + row.collected, 0) }] : [];
      }),
      items: entries.flatMap(entry => entry.report.items.map(item => ({ ...item, store: entry.site }))).sort(byQuantity),
      unsold: null,
      hourItems: [...hourGroups.entries()].sort(([left], [right]) => left - right)
        .map(([hour, group]) => ({ hour, itemCount: group.itemCount, items: group.items.sort(byQuantity).slice(0, 50) })),
    },
    stores,
  };
}
