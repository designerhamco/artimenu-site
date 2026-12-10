import assert from "node:assert/strict";
import test from "node:test";
import { EMPTY_MENU_ORDER_CUSTOMIZATION } from "./menu-order-customization";
import { manualItemNeedsOptions } from "./manual-order";

const base = { id: "item-1", name: "아메리카노", price: 4500, optionGroups: [] };

test("주문 받기: 고를 것이 없는 메뉴는 한 번 눌러 바로 담고, 고를 것이 있으면 옵션 카드를 연다", () => {
  assert.equal(manualItemNeedsOptions(base), false);
  assert.equal(manualItemNeedsOptions({ ...base, customization: EMPTY_MENU_ORDER_CUSTOMIZATION }), false);
  assert.equal(manualItemNeedsOptions({ ...base, customization: { ...EMPTY_MENU_ORDER_CUSTOMIZATION, choices: ["순한맛", "매운맛"] } }), true);
  assert.equal(manualItemNeedsOptions({ ...base, customization: { ...EMPTY_MENU_ORDER_CUSTOMIZATION, allowRequest: true } }), true);
  assert.equal(manualItemNeedsOptions({ ...base, optionGroups: [{ id: "g", name: "온도", isRequired: true, minSelections: 1, maxSelections: 1, values: [{ id: "v", name: "HOT", priceDelta: 0 }] }] }), true);
});

test("주문 받기: 주문 전체 요청사항은 새 직원 주문 함수로 넘기고, 마이그레이션은 손님 주문과 같은 검사 함수를 쓴다", async () => {
  const { readFileSync } = await import("node:fs");
  const action = readFileSync(new URL("../app/mypage/menus/[menuId]/orders/manual-order-actions.ts", import.meta.url), "utf8");
  assert.match(action, /rpc\("submit_manual_staff_order_v2"/);
  assert.match(action, /requestText: input\.requestText/);
  assert.match(action, /p_request_text: \(payload\.requestText \|\| null\)/);
  const migration = readFileSync(new URL("../supabase/migrations/20261207190000_manual_staff_order_request_text.sql", import.meta.url), "utf8");
  assert.match(migration, /p_menu_site_id, null, p_client_request_id, p_request_text, p_lines,/);
  assert.match(migration, /revoke all on function public\.submit_manual_staff_order_v2[\s\S]*from public, anon, authenticated/);
  assert.match(migration, /grant execute on function public\.submit_manual_staff_order_v2[\s\S]*to service_role/);
});

test("주문 받기: 접수 검사는 직원 주문에서 손님 방문 기록만 건너뛰고 공개 · 테이블 · 주문 받기는 그대로 본다", async () => {
  const { readFileSync } = await import("node:fs");
  const migration = readFileSync(new URL("../supabase/migrations/20261210200000_allow_staff_orders_through_reception_guard.sql", import.meta.url), "utf8");
  const staffAt = migration.indexOf("if v_staff then");
  const sessionAt = migration.indexOf("select * into v_session");
  assert.ok(staffAt > 0 && sessionAt > staffAt);
  // The published-menu and active-table checks come before the staff path.
  assert.ok(migration.indexOf("v_site.status<>'published'") < staffAt);
  assert.ok(migration.indexOf("v_point.status<>'active'") < staffAt);
  assert.match(migration, /v_staff := new\.staff_created_by is not null and new\.table_visit_session_id is null/);
  assert.match(migration.slice(staffAt, sessionAt), /orderEnabled\}' is distinct from 'true'::jsonb/);
  assert.match(migration, /revoke all on function private\.guard_order_point_reception\(\) from public, anon, authenticated/);
});
