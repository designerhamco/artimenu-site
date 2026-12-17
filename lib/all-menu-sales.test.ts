import assert from "node:assert/strict";
import test from "node:test";
import { combineSalesSummaries } from "./all-menu-sales";
import type { SalesMonthSummary } from "./sales-summary";

function month(collected: number[], top: Array<[string, number, number]>, extra: Partial<SalesMonthSummary> = {}): SalesMonthSummary {
  const days = collected.map((amount, index) => ({ date: `2026-12-${String(index + 1).padStart(2, "0")}`, orderCount: amount ? 1 : 0, paidOrderCount: amount ? 1 : 0, collectedAmount: amount }));
  const total = collected.reduce((sum, value) => sum + value, 0);
  return {
    year: 2026, month: 12, startIso: "2026-11-30T15:00:00.000Z", endIso: "2026-12-31T15:00:00.000Z",
    today: days[days.length - 1],
    receivedOrderPayments: { orderCount: days.length, paidOrderCount: days.length },
    monthTotals: { orderCount: days.length, paidOrderCount: days.filter(day => day.paidOrderCount).length, collectedAmount: total },
    paymentMethods: [{ method: "manual_card", orderCount: 1, collectedAmount: total }],
    orderStates: { cancelledOrderCount: 1, cancelledOrderAmount: 1000, unpaidOrderCount: 2, unpaidOrderAmount: 3000 },
    topItems: top.map(([name, quantity, collectedAmount]) => ({ name, quantity, collectedAmount })),
    days,
    ...extra,
  };
}

test("전체 메뉴판 매출은 메뉴판마다의 값을 더하기만 한다", () => {
  const combined = combineSalesSummaries([
    { site: { id: "a", name: "성수" }, summary: month([1000, 0, 5000], [["라떼", 3, 15000], ["빙수", 1, 9000]]) },
    { site: { id: "b", name: "한남" }, summary: month([2000, 12000, 0], [["라떼", 5, 25000]], { paymentMethods: [{ method: "manual_cash", orderCount: 2, collectedAmount: 14000 }] }) },
  ]);
  assert.ok(combined);
  const { summary, stores } = combined;
  assert.equal(summary.monthTotals.collectedAmount, 20000);
  assert.deepEqual(summary.days.map(day => day.collectedAmount), [3000, 12000, 5000]);
  assert.equal(summary.today.collectedAmount, 5000);
  assert.deepEqual(summary.paymentMethods.map(method => [method.method, method.collectedAmount]), [["manual_card", 6000], ["manual_cash", 14000]]);
  assert.equal(summary.orderStates.unpaidOrderCount, 4);
  // Same name in two menus stays two rows, ranked by quantity, each with its menu.
  assert.deepEqual(summary.topItems.map(item => `${item.store.name}:${item.name}`), ["한남:라떼", "성수:라떼", "성수:빙수"]);
  // Stores by collected amount, biggest first, with their share of the total.
  assert.deepEqual(stores.map(store => [store.id, store.collectedAmount, store.share]), [["b", 14000, 70], ["a", 6000, 30]]);
});

test("메뉴판이 하나도 없으면 합계를 만들지 않는다", () => {
  assert.equal(combineSalesSummaries([]), null);
});
