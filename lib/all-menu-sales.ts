import type { SalesMonthSummary } from "./sales-summary";

/** A menu's own month summary, as read for its own 매출 page. */
export type AllMenuSalesEntry = { site: { id: string; name: string }; summary: SalesMonthSummary };

/** One row of 매장별 on 전체 메뉴판 매출. */
export type AllMenuSalesStore = {
  id: string;
  name: string;
  collectedAmount: number;
  paidOrderCount: number;
  todayAmount: number;
  unpaidOrderCount: number;
  /** Whole-number percent of the combined collected amount (0 when nothing was collected). */
  share: number;
};

/** Top item of the combined month: counted per menu (menus sell different things), with the menu it belongs to. */
export type AllMenuTopItem = SalesMonthSummary["topItems"][number] & { store: { id: string; name: string } };

const METHOD_ORDER = ["manual_card", "manual_cash", "pg", "other"] as const;

/**
 * 전체 메뉴판 매출 (2026-12-17, canvas RestE2 04): adds up the months the person may read. Nothing new is counted:
 * every figure is the sum of the menus' own summaries; top items stay per menu and are ranked together.
 */
export function combineSalesSummaries(entries: readonly AllMenuSalesEntry[]): {
  summary: Omit<SalesMonthSummary, "topItems"> & { topItems: AllMenuTopItem[] };
  stores: AllMenuSalesStore[];
} | null {
  const [first] = entries;
  if (!first) return null;
  const add = <T extends Record<string, number>>(values: T[]): T => values.reduce((sum, value) => {
    const next = { ...sum };
    for (const key of Object.keys(value) as Array<keyof T>) next[key] = ((sum[key] ?? 0) as number) + (value[key] as number) as T[keyof T];
    return next;
  }, {} as T);
  const summaries = entries.map(entry => entry.summary);

  const dayByDate = new Map<string, SalesMonthSummary["days"][number]>();
  for (const day of summaries.flatMap(summary => summary.days)) {
    const known = dayByDate.get(day.date);
    dayByDate.set(day.date, known ? {
      date: day.date,
      orderCount: known.orderCount + day.orderCount,
      paidOrderCount: known.paidOrderCount + day.paidOrderCount,
      collectedAmount: known.collectedAmount + day.collectedAmount,
    } : { ...day });
  }

  const methodTotals = new Map<SalesMonthSummary["paymentMethods"][number]["method"], { orderCount: number; collectedAmount: number }>();
  for (const method of summaries.flatMap(summary => summary.paymentMethods)) {
    const known = methodTotals.get(method.method) ?? { orderCount: 0, collectedAmount: 0 };
    methodTotals.set(method.method, { orderCount: known.orderCount + method.orderCount, collectedAmount: known.collectedAmount + method.collectedAmount });
  }

  const topItems: AllMenuTopItem[] = entries
    .flatMap(entry => entry.summary.topItems.map(item => ({ ...item, store: { id: entry.site.id, name: entry.site.name } })))
    .sort((left, right) => right.quantity - left.quantity || right.collectedAmount - left.collectedAmount
      || left.name.localeCompare(right.name, "ko") || left.store.name.localeCompare(right.store.name, "ko"))
    .slice(0, 10);

  const monthTotals = add(summaries.map(summary => ({ ...summary.monthTotals })));
  const stores = entries.map(entry => ({
    id: entry.site.id,
    name: entry.site.name,
    collectedAmount: entry.summary.monthTotals.collectedAmount,
    paidOrderCount: entry.summary.monthTotals.paidOrderCount,
    todayAmount: entry.summary.today.collectedAmount,
    unpaidOrderCount: entry.summary.orderStates.unpaidOrderCount,
    share: monthTotals.collectedAmount > 0 ? Math.round(entry.summary.monthTotals.collectedAmount / monthTotals.collectedAmount * 100) : 0,
  })).sort((left, right) => right.collectedAmount - left.collectedAmount || left.name.localeCompare(right.name, "ko"));

  return {
    summary: {
      year: first.summary.year,
      month: first.summary.month,
      startIso: first.summary.startIso,
      endIso: first.summary.endIso,
      today: { date: first.summary.today.date, ...add(summaries.map(({ today }) => ({ orderCount: today.orderCount, paidOrderCount: today.paidOrderCount, collectedAmount: today.collectedAmount }))) },
      receivedOrderPayments: add(summaries.map(summary => ({ ...summary.receivedOrderPayments }))),
      monthTotals,
      paymentMethods: METHOD_ORDER.flatMap(method => {
        const totals = methodTotals.get(method);
        return totals ? [{ method, ...totals }] : [];
      }),
      orderStates: add(summaries.map(summary => ({ ...summary.orderStates }))),
      topItems,
      days: [...dayByDate.values()].sort((left, right) => left.date.localeCompare(right.date)),
    },
    stores,
  };
}
