import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { NEW_MENU_TABLE_ORDER_SETTINGS, readMenuOrderSettings } from "./menu-order-settings";

const read = (path: string) => readFileSync(path, "utf8");

test("새 메뉴판은 자동 접수 꺼짐 · 다시 알리기 3분으로 시작하고, 예전 메뉴판은 그대로 자동 접수다", () => {
  assert.deepEqual(NEW_MENU_TABLE_ORDER_SETTINGS, { autoAccept: false, acceptReminderMinutes: 3 });
  const fresh = readMenuOrderSettings({ table_order: { ...NEW_MENU_TABLE_ORDER_SETTINGS } });
  assert.equal(fresh.autoAccept, false);
  assert.equal(fresh.acceptReminderMinutes, 3);
  assert.equal(readMenuOrderSettings({}).autoAccept, true);
  for (const route of ["app/api/business-subscriptions/start/route.ts", "app/api/payment/complete/route.ts"])
    assert.match(read(route), /table_order: \{ \.\.\.NEW_MENU_TABLE_ORDER_SETTINGS \}/);
});

test("주방: 메뉴 필터 중에는 단계 이동을 막고, 깃발을 다 누르면 조리 완료를 띠로 묻고, 완료 칸 드래그는 먼저 묻는다", () => {
  const kitchen = read("app/mypage/menus/[menuId]/kitchen/KitchenDashboard.tsx");
  assert.match(kitchen, /function move\(orderIds: string\[\], action: KitchenStageAction\) \{\n    if \(filterBlocks\(orderIds, action\)\) return;/);
  assert.match(kitchen, /if \(selectedMenus\) setNote\(\{ kind: "filter" \}\); else setDraggedId\(id\);/);
  assert.match(kitchen, /메뉴 필터를 풀어야 주문을 옮길 수 있어요/);
  assert.match(kitchen, /order\.items\.every\(item => item\.done \|\| item\.id === itemId\)/);
  assert.match(kitchen, /모든 메뉴가 완료됐어요/);
  assert.match(kitchen, /if \(asksFirst\) setFinishId\(dragged\.id\);/);
});
