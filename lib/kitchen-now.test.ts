import assert from "node:assert/strict";
import test from "node:test";
import { getKitchenNowRows, type KitchenOrder } from "./kitchen-order";

const order = (id: string, status: KitchenOrder["status"], minute: number, items: [string, number, boolean][]): KitchenOrder => ({
  id, orderNumber: minute, tableId: `t-${id}`, tableLabel: `T${id}`, totalAmount: 0, paymentStatus: "unpaid", status,
  createdAt: `2026-12-07T10:${String(minute).padStart(2, "0")}:00Z`, requestText: null,
  items: items.map(([name, quantity, done], index) => ({ id: `${id}-${index}`, name, quantity, done, options: [], lineTotal: 0 })),
});

test("지금 만들 것은 조리 전·조리 중 주문만 메뉴별로 묶고 가장 먼저 들어온 조리 중 줄을 깃발 대상으로 삼는다", () => {
  const rows = getKitchenNowRows([
    order("2", "cooking", 5, [["샐러드", 1, false], ["스테이크", 1, true]]),
    order("1", "accepted", 1, [["샐러드", 2, false], ["파스타", 2, false]]),
    order("3", "cooking", 3, [["샐러드", 1, false]]),
    order("4", "ready", 0, [["샐러드", 9, true]]),
    order("5", "served", 0, [["샐러드", 9, true]]),
  ]);
  assert.deepEqual(rows.map(row => row.name), ["샐러드", "파스타", "스테이크"]);
  const salad = rows[0];
  assert.deepEqual([salad.total, salad.done, salad.cooking, salad.before], [4, 0, 2, 2]);
  assert.equal(salad.next?.orderId, "3");
  assert.equal(rows[1].next, null);
  assert.deepEqual([rows[2].total, rows[2].done], [1, 1]);
});

test("지금 만들 것은 메뉴 필터를 따른다", () => {
  const rows = getKitchenNowRows([order("1", "cooking", 1, [["샐러드", 1, false], ["파스타", 1, false]])], new Set(["name:파스타"]));
  assert.deepEqual(rows.map(row => row.name), ["파스타"]);
});
