import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { MENU_SITE_DELEGABLE_PERMISSIONS, MENU_SITE_MEMBER_ROLES } from "./menu-site-permissions";

const migration = readFileSync(
  new URL("../supabase/migrations/20261207120000_add_kitchen_staff_role.sql", import.meta.url),
  "utf8",
);
const orderService = readFileSync(new URL("./server/order-management-service.ts", import.meta.url), "utf8");

test("주방 직원 역할은 직원·초대·감사 기록의 역할 제약에 모두 들어간다", () => {
  for (const constraint of ["menu_site_members_role_check", "menu_site_invitations_role_check", "menu_site_audit_logs_actor_role_check"]) {
    assert.match(migration, new RegExp(`add constraint ${constraint}[\\s\\S]*?'kitchen_staff'`));
  }
  for (const role of MENU_SITE_MEMBER_ROLES) {
    assert.match(migration, new RegExp(`'${role}'`));
  }
});

test("권한 덮어쓰기 검증 함수는 직원에게 줄 수 있는 모든 권한을 받는다", () => {
  for (const permission of MENU_SITE_DELEGABLE_PERMISSIONS.filter(permission => permission !== "menu.read")) {
    assert.match(migration, new RegExp(`'${permission.replace(".", "\\.")}'`), permission);
  }
  assert.doesNotMatch(migration, /'staff\.manage'|'billing\.manage'|'menu\.archive'|'menu\.read'/);
});

test("주방 직원도 실시간 주문 알림을 받고, 기존 데이터는 고치지 않는다", () => {
  assert.match(migration, /member\.role in \('manager', 'order_staff', 'kitchen_staff'\)/);
  assert.doesNotMatch(migration, /\bupdate public\.menu_site_members\b/);
});

test("조리 단계 변경은 kitchen.manage로만 검사한다", () => {
  const body = orderService.slice(orderService.indexOf("export async function updateKitchenOrder"), orderService.indexOf("export async function transitionOrderStatus"));
  assert.match(body, /requireMenuSiteWriteAccess\(menuSiteId, "kitchen\.manage"/);
  assert.doesNotMatch(body, /"order\.manage"/);
});
