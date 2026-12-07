import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { describeMenuSiteStaffPermissionChanges, resolvePermissionsForAccessRole } from "./menu-site-permissions";
import { normalizeStaffNickname, resolveStaffDisplayName, StaffNicknameInputError } from "./staff-nickname";

const migration = readFileSync(new URL("../supabase/migrations/20261207033202_add_staff_display_names.sql", import.meta.url), "utf8");
const service = readFileSync(new URL("./server/staff-nickname-service.ts", import.meta.url), "utf8");

test("별명은 앞뒤·겹친 공백을 정리하고 비우면 없음, 6자 넘으면 거부한다", () => {
  assert.equal(normalizeStaffNickname("  홀   민지 "), "홀 민지");
  assert.equal(normalizeStaffNickname("   "), null);
  assert.equal(normalizeStaffNickname(undefined), null);
  assert.equal(normalizeStaffNickname("주방 김준호"), "주방 김준호");
  assert.throws(() => normalizeStaffNickname("홀 매니저 지수"), StaffNicknameInputError);
  assert.throws(() => normalizeStaffNickname(42), StaffNicknameInputError);
});

test("표시 이름은 사장이 고친 별명 → 초대 때 별명 순서이고, 없으면 이메일로 대신한다", () => {
  assert.equal(resolveStaffDisplayName("홀 민지", "민지"), "홀 민지");
  assert.equal(resolveStaffDisplayName(null, "민지"), "민지");
  assert.equal(resolveStaffDisplayName(null, undefined), null);
});

test("안내 창은 역할 기본값과 다른 부분만 한 줄로 보여 준다", () => {
  assert.equal(describeMenuSiteStaffPermissionChanges("kitchen_staff", resolvePermissionsForAccessRole("kitchen_staff")), null);
  assert.equal(
    describeMenuSiteStaffPermissionChanges("order_staff", resolvePermissionsForAccessRole("order_staff", { allow: ["sales.read"], deny: ["payment.manual", "order.cancel_unpaid"] })),
    "결제·주문 취소 빼고 · 매출 보기 더함",
  );
  assert.equal(
    describeMenuSiteStaffPermissionChanges("order_staff", resolvePermissionsForAccessRole("order_staff", { allow: [], deny: ["call.manage", "pickup.manage"] })),
    "호출 관리, 대기번호 관리 빼고",
  );
});

test("6자 제한 마이그레이션은 두 제약을 모두 바꾸고 기존 행은 고치지 않는다", () => {
  const shorten = readFileSync(new URL("../supabase/migrations/20261207140000_shorten_staff_display_names.sql", import.meta.url), "utf8");
  assert.equal((shorten.match(/char_length\(display_name\) between 1 and 6/g) ?? []).length, 2);
  assert.doesNotMatch(shorten, /\bupdate public\./);
});

test("별명 칸은 직원·초대 모두 20자 이하로 정리된 값만 받고 기존 행은 고치지 않는다", () => {
  for (const table of ["menu_site_members", "menu_site_invitations"]) {
    assert.match(migration, new RegExp(`alter table public\\.${table}\\s+add column if not exists display_name text`));
  }
  assert.equal((migration.match(/display_name = btrim\(display_name\) and char_length\(display_name\) between 1 and 20/g) ?? []).length, 2);
  assert.doesNotMatch(migration, /\bupdate public\./);
});

test("별명 저장은 사장 본인의 메뉴판 행만 바꾼다", () => {
  assert.match(service, /from\("menu_sites"\)\.select\("id"\)\.eq\("user_id", actorUserId\)/);
  assert.equal((service.match(/\.in\("menu_site_id", menuSiteIds\)/g) ?? []).length, 2);
});
