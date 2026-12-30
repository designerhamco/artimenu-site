import assert from "node:assert/strict";
import { test } from "node:test";

import { resolveSalesPeriod, SALES_CUSTOM_MAX_DAYS, salesDateLimits, salesQuickRanges } from "./sales-period";
import { buildSalesReport, combineSalesReports, parseSalesReportRows, type SalesReportRows } from "./sales-report";

const now = new Date("2026-12-30T05:20:00.000Z"); // 2026-12-30 (수) 14:20 KST

test("매출 기간은 기본이 이번 달이고 옛 ?month 주소도 받는다", () => {
  const month = resolveSalesPeriod({}, now);
  assert.equal(month.kind, "month");
  assert.equal(month.from, "2026-12-01");
  assert.equal(month.to, "2026-12-31");
  assert.equal(month.current, true);
  assert.equal(month.nextQuery, null);
  assert.equal(month.slots.length, 31);
  assert.equal(month.startIso, "2026-11-30T15:00:00.000Z");
  assert.equal(month.endIso, "2026-12-31T15:00:00.000Z");
  const old = resolveSalesPeriod({ month: "2026-10" }, now);
  assert.equal(old.kind, "month");
  assert.equal(old.from, "2026-10-01");
  assert.equal(old.current, false);
  assert.equal(old.compare.partialEndIso, null);
});

test("주간은 월요일에 시작하고 지난주와 견준다", () => {
  const week = resolveSalesPeriod({ period: "week" }, now);
  assert.equal(week.from, "2026-12-28");
  assert.equal(week.to, "2027-01-03");
  assert.equal(week.slots.length, 7);
  assert.deepEqual(week.slots.map(slot => slot.future), [false, false, false, true, true, true, true]);
  assert.equal(week.slots[2].today, true);
  assert.equal(week.compare.startIso, "2026-12-20T15:00:00.000Z");
  assert.ok(week.compare.partialEndIso);
  // any day of a week resolves to that week's Monday
  assert.equal(resolveSalesPeriod({ period: "week", date: "2026-12-17" }, now).from, "2026-12-14");
});

test("일간은 지난주 같은 요일과, 연간은 달마다 묶어 작년과 견준다", () => {
  const day = resolveSalesPeriod({ period: "day" }, now);
  assert.equal(day.from, "2026-12-30");
  assert.equal(day.days, 1);
  assert.equal(day.compare.startIso, "2026-12-22T15:00:00.000Z");
  const year = resolveSalesPeriod({ period: "year" }, now);
  assert.equal(year.bucket, "month");
  assert.equal(year.slots.length, 12);
  assert.equal(year.from, "2026-01-01");
  assert.equal(year.compare.startIso, "2024-12-31T15:00:00.000Z");
});

test("기간 선택은 366일까지, 오늘까지, 2년 전까지로 맞춘다", () => {
  const custom = resolveSalesPeriod({ period: "custom", from: "2026-12-01", to: "2026-12-14" }, now);
  assert.equal(custom.kind, "custom");
  assert.equal(custom.days, 14);
  assert.equal(custom.compare.startIso, "2026-11-16T15:00:00.000Z");
  assert.equal(custom.compare.endIso, custom.startIso);
  const limits = salesDateLimits(now);
  const long = resolveSalesPeriod({ period: "custom", from: "2020-01-01", to: "2030-01-01" }, now);
  assert.ok(long.days <= SALES_CUSTOM_MAX_DAYS);
  assert.ok(long.from >= limits.min);
  assert.ok(long.to <= limits.max);
  assert.equal(resolveSalesPeriod({ period: "custom", from: "x", to: "y" }, now).kind, "month");
  for (const quick of salesQuickRanges(now)) assert.match(quick.query, /^period=/);
});

const rows = (collected: number, extra: Partial<SalesReportRows> = {}): SalesReportRows => ({
  totals: { orderCount: 3, paidCount: 2, collected, cancelledCount: 1, cancelledAmount: 5000, unpaidCount: 1, unpaidAmount: 7000 },
  series: [{ bucket: "2026-12-29", orderCount: 2, paidCount: 1, collected: collected - 10_000 }, { bucket: "2026-12-30", orderCount: 1, paidCount: 1, collected: 10_000 }],
  hours: [{ hour: 12, paidCount: 2, collected }],
  methods: [{ method: "manual_card", paidCount: 2, collected }],
  modes: [{ mode: "table", paidCount: 1, collected: collected - 10_000 }, { mode: "takeout", paidCount: 1, collected: 10_000 }],
  items: [{ name: "말차 라떼", quantity: 3, amount: 19_500 }, { name: "소금빵", quantity: 1, amount: 3_800 }],
  hourItems: [{ hour: 12, name: "말차 라떼", quantity: 3, amount: 19_500, itemCount: 2 }, { hour: 12, name: "소금빵", quantity: 1, amount: 3_800, itemCount: 2 }],
  ...extra,
});

test("매출 보고서는 칸마다 값을 채우고 앞 기간과 견준다", () => {
  const period = resolveSalesPeriod({ period: "week" }, now);
  const report = buildSalesReport({ period, current: rows(40_000), previous: rows(80_000), previousPartial: rows(32_000), menuNames: ["말차 라떼", "소금빵", "유자차"], now });
  assert.equal(report.bars.length, 7);
  assert.equal(report.bars[1].collected, 30_000);
  assert.equal(report.bars[2].collected, 10_000);
  assert.equal(report.totals.collected, 40_000);
  assert.equal(report.previousCollected, 32_000); // a running week is compared up to the same time last week
  assert.equal(report.change, 25);
  assert.deepEqual(report.unsold, ["유자차"]);
  assert.equal(report.today?.collected, 10_000);
  assert.ok(report.hours.some(hour => hour.hour === 12 && hour.collected === 40_000));
  assert.equal(report.hourItems[0].itemCount, 2);
});

test("전체 메뉴판 보고서는 메뉴판 값을 더하고 메뉴는 메뉴판마다 따로 센다", () => {
  const period = resolveSalesPeriod({ period: "week" }, now);
  const one = buildSalesReport({ period, current: rows(40_000), previous: rows(80_000), previousPartial: rows(32_000), menuNames: null, now });
  const two = buildSalesReport({ period, current: rows(60_000), previous: rows(80_000), previousPartial: rows(48_000), menuNames: null, now });
  assert.equal(combineSalesReports([]), null);
  const combined = combineSalesReports([{ site: { id: "a", name: "가" }, report: one }, { site: { id: "b", name: "나" }, report: two }]);
  assert.ok(combined);
  assert.equal(combined.report.totals.collected, 100_000);
  assert.equal(combined.report.previousCollected, 80_000);
  assert.equal(combined.report.unsold, null);
  assert.deepEqual(combined.stores.map(store => [store.id, store.share]), [["b", 60], ["a", 40]]);
  assert.equal(combined.report.items.filter(item => item.name === "말차 라떼").length, 2);
  assert.ok(combined.report.items.every(item => item.store));
});

test("DB에서 온 값이 깨져 있어도 빈 보고서로 읽는다", () => {
  const empty = parseSalesReportRows(null);
  assert.equal(empty.totals.collected, 0);
  assert.deepEqual(empty.series, []);
  const odd = parseSalesReportRows({ totals: { collected: "12000" }, methods: [{ method: "nope", paidCount: 1, collected: 5 }] });
  assert.equal(odd.totals.collected, 12000);
});
