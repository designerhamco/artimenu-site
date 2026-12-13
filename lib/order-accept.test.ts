import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { readMenuOrderSettings, mergeMenuOrderSettingsSection, DEFAULT_MENU_ORDER_SETTINGS } from "./menu-order-settings";
import { acceptReminderDue, isAwaitingAccept, orderAcceptStage } from "./order-accept";
import { orderMatchesStage } from "./order-management-list";

test("자동 접수는 저장값이 없으면 켜져 있어 지금 매장은 그대로다", () => {
  assert.equal(readMenuOrderSettings({}).autoAccept, true);
  assert.equal(readMenuOrderSettings({ table_order: { autoAccept: false } }).autoAccept, false);
  assert.equal(readMenuOrderSettings({ table_order: { acceptReminderMinutes: 4 } }).acceptReminderMinutes, 0);
  assert.equal(readMenuOrderSettings({ table_order: { acceptReminderMinutes: 5 } }).acceptReminderMinutes, 5);
  const merged = mergeMenuOrderSettingsSection({ ...DEFAULT_MENU_ORDER_SETTINGS, autoAccept: false, acceptReminderMinutes: 3 },
    { ...DEFAULT_MENU_ORDER_SETTINGS }, "orders");
  assert.equal(merged.autoAccept, false, "a save without the card keeps the stored choice");
  assert.equal(merged.acceptReminderMinutes, 3);
});

test("자동 접수를 끄면 손님 주문만 접수 전이고 직원 주문은 바로 조리 전이다", () => {
  assert.equal(isAwaitingAccept({ status: "received" }, true), false);
  assert.equal(isAwaitingAccept({ status: "received" }, false), true);
  assert.equal(isAwaitingAccept({ status: "received", staffCreated: true }, false), false);
  assert.equal(orderAcceptStage({ status: "received" }, false), "waiting");
  assert.equal(orderAcceptStage({ status: "accepted" }, false), "accepted");
  assert.equal(orderAcceptStage({ status: "cooking" }, false), undefined);
  assert.equal(orderAcceptStage({ status: "received" }, true), undefined);
});

test("단계 버튼: 접수 전은 접수를 기다리는 주문, 접수한 주문은 조리 전 버튼", () => {
  const order = (status: string, acceptStage?: "waiting" | "accepted") => ({ status, paymentStatus: "unpaid", acceptStage });
  assert.equal(orderMatchesStage(order("received", "waiting"), "before"), true);
  assert.equal(orderMatchesStage(order("accepted", "accepted"), "before"), false);
  assert.equal(orderMatchesStage(order("accepted", "accepted"), "cooking"), false);
  assert.equal(orderMatchesStage(order("accepted", "accepted"), "accepted"), true);
  assert.equal(orderMatchesStage(order("accepted"), "before"), true, "자동 접수 켜짐은 예전 그대로");
});

test("다시 알리기는 정한 분만큼 기다린 주문이 있을 때만, 마지막 알림 뒤 같은 간격으로 울린다", () => {
  const now = Date.parse("2026-12-07T10:10:00Z");
  const waited = ["2026-12-07T10:06:00Z"];
  assert.equal(acceptReminderDue(waited, 0, 0, now), false);
  assert.equal(acceptReminderDue(waited, 3, 0, now), true);
  assert.equal(acceptReminderDue(waited, 5, 0, now), false);
  assert.equal(acceptReminderDue(waited, 3, now - 60_000, now), false);
  assert.equal(acceptReminderDue([], 3, 0, now), false);
});

test("주방은 접수 전 주문을 보이지 않고 조리 시작도 서버에서 막는다", () => {
  const source = readFileSync("lib/server/order-management-service.ts", "utf8");
  assert.match(source, /if \(!status \|\| order\.acceptStage === "waiting"\) return \[\];/);
  assert.match(source, /if \(action === "start"\) await assertKitchenOrdersAccepted\(menuSiteId, orderIds\);/);
  assert.match(source, /카운터에서 접수한 주문만 조리를 시작할 수 있어요/);
});
