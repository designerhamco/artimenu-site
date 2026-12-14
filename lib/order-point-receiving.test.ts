import assert from "node:assert/strict";
import test from "node:test";
import { orderPointReceives } from "./order-point-policy";
import { operationFeatureBlockedReason, operationFeatureToggleState } from "./operation-feature-toggle-state";
import { mergeMenuOrderSettingsSection, readMenuOrderSettings } from "./menu-order-settings";

const row = (extra: Record<string, unknown>) => ({ status: "active", point_kind: "table", customer_order_enabled: false, customer_call_enabled: false,
  terminal_order_enabled: false, terminal_call_enabled: false, ...extra });

test("주문을 받는 곳: QR 스위치, 또는 연결된 태블릿의 태블릿 스위치 (2026-12-14)", () => {
  assert.equal(orderPointReceives(row({ customer_order_enabled: true }), false, "orders"), true);
  assert.equal(orderPointReceives(row({ terminal_order_enabled: true }), false, "orders"), false);
  assert.equal(orderPointReceives(row({ terminal_order_enabled: true }), true, "orders"), true);
  assert.equal(orderPointReceives(row({ point_kind: "kiosk", customer_order_enabled: true }), false, "orders"), false);
  assert.equal(orderPointReceives(row({ status: "disabled", customer_order_enabled: true }), false, "orders"), false);
  assert.equal(orderPointReceives(row({ customer_call_enabled: true }), false, "orders"), false);
  assert.equal(orderPointReceives(row({ customer_call_enabled: true }), false, "calls"), true);
});

test("받는 테이블이 없으면 스위치는 꺼짐·잠김, 이유는 원인 + 고치는 곳", () => {
  const state = operationFeatureToggleState({ enabled: true, published: true, activeTablesReady: true, receivingReady: false, canEnable: true });
  assert.deepEqual([state.checked, state.disabled], [false, true]);
  assert.deepEqual(operationFeatureBlockedReason({ feature: "orders", published: true, activeTablesReady: true, receivingReady: false, canEnable: true }),
    { text: "주문을 받는 테이블이 없어서 켤 수 없어요. 테이블 배치에서 테이블별 주문 받기를 켜면 켤 수 있어요.", link: "tables" });
  assert.equal(operationFeatureBlockedReason({ feature: "orders", published: false, activeTablesReady: true, canEnable: true })?.link, "publish");
  assert.match(operationFeatureBlockedReason({ feature: "calls", published: true, activeTablesReady: false, canEnable: true })!.text, /등록된 테이블이 없어서/);
  assert.equal(operationFeatureBlockedReason({ feature: "orders", published: true, activeTablesReady: true, receivingReady: true, canEnable: true }), null);
});

test("태블릿·키오스크 번호 받기는 없으면 받지 않음, 다시 켜면 저절로 꺼짐 기록이 지워짐", () => {
  assert.equal(readMenuOrderSettings({ table_order: {} }).terminalPhone, "hidden");
  assert.equal(readMenuOrderSettings({ table_order: { terminalPhone: "required" } }).terminalPhone, "required");
  const current = readMenuOrderSettings({ table_order: { receptionAutoOff: { orders: "2026-12-14T00:00:00.000Z", calls: "2026-12-14T00:00:00.000Z" } } });
  const next = mergeMenuOrderSettingsSection(current, { ...current, orderEnabled: true }, "orders");
  assert.deepEqual(next.receptionAutoOff, { calls: "2026-12-14T00:00:00.000Z" });
});
