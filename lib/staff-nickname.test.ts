import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { describeMenuSiteStaffPermissions, resolvePermissionsForAccessRole } from "./menu-site-permissions";
import { normalizeStaffNickname, resolveStaffDisplayName, StaffNicknameInputError } from "./staff-nickname";

const migration = readFileSync(new URL("../supabase/migrations/20261207130000_add_staff_display_names.sql", import.meta.url), "utf8");
const service = readFileSync(new URL("./server/staff-nickname-service.ts", import.meta.url), "utf8");

test("별명은 앞뒤·겹친 공백을 정리하고 비우면 없음, 20자 넘으면 거부한다", () => {
  assert.equal(normalizeStaffNickname("  홀   민지 "), "홀 민지");
  assert.equal(normalizeStaffNickname("   "), null);
  assert.equal(normalizeStaffNickname(undefined), null);
  assert.equal(normalizeStaffNickname("가".repeat(20)), "가".repeat(20));
  assert.throws(() => normalizeStaffNickname("가".repeat(21)), StaffNicknameInputError);
  assert.throws(() => normalizeStaffNickname(42), StaffNicknameInputError);
});

test("표시 이름은 사장이 고친 별명 → 초대 때 별명 순서이고, 없으면 이메일로 대신한다", () => {
  assert.equal(resolveStaffDisplayName("홀 민지", "민지"), "홀 민지");
  assert.equal(resolveStaffDisplayName(null, "민지"), "민지");
  assert.equal(resolveStaffDisplayName(null, undefined), null);
});

test("안내 창 권한 줄은 체크 목록 순서의 이름이다", () => {
  assert.deepEqual(describeMenuSiteStaffPermissions(resolvePermissionsForAccessRole("kitchen_staff")), ["주문 보기", "조리 단계 변경"]);
  assert.deepEqual(describeMenuSiteStaffPermissions(resolvePermissionsForAccessRole("viewer")), []);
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
