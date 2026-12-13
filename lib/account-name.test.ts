import assert from "node:assert/strict";
import test from "node:test";

import {
  getSignUpName,
  normalizeAccountName,
  resolveAccountName,
  shouldFillAccountNameFromBusiness,
  shouldFillAccountNameFromInvite,
  validateAccountName,
} from "./account-name";

test("계정 이름은 저장한 이름 → 상호 → 가입 때 이름 순서", () => {
  assert.equal(resolveAccountName({ appMetadata: { account_name: "햄코" }, userMetadata: { display_name: "모카 테스트" }, businessName: "디앤디커머스" }), "햄코");
  assert.equal(resolveAccountName({ appMetadata: {}, userMetadata: { display_name: "모카 테스트" }, businessName: "디앤디커머스" }), "디앤디커머스");
  assert.equal(resolveAccountName({ appMetadata: {}, userMetadata: { display_name: "모카 테스트" }, businessName: " " }), "모카 테스트");
  assert.equal(resolveAccountName({ appMetadata: null, userMetadata: null }), null);
});

test("카카오 닉네임도 가입 때 이름으로 읽는다", () => {
  assert.equal(getSignUpName({ name: "카카오닉", nickname: "카카오닉" }), "카카오닉");
  assert.equal(getSignUpName({ full_name: "" }), null);
});

test("계정 이름 검사", () => {
  assert.equal(normalizeAccountName("  김   준호 "), "김 준호");
  assert.equal(validateAccountName(""), "계정 이름을 입력해 주세요.");
  assert.equal(validateAccountName("가".repeat(20)), null);
  assert.match(validateAccountName("가".repeat(21)) ?? "", /20자/);
  assert.match(validateAccountName("a\u0007b") ?? "", /쓸 수 없는/);
});

test("본인이 바꾼 이름은 사업자 인증 때 덮어쓰지 않는다", () => {
  assert.equal(shouldFillAccountNameFromBusiness({ account_name: "햄코", account_name_source: "user" }), false);
  assert.equal(shouldFillAccountNameFromBusiness({ account_name: "옛 상호", account_name_source: "business" }), true);
  assert.equal(shouldFillAccountNameFromBusiness({}), true);
});

test("초대로 처음 가입한 직원만 사장님 별명으로 채운다", () => {
  const base = { appMetadata: {}, invitationCreatedAt: "2026-12-13T01:00:00Z", nickname: "주방 김준호" };
  assert.equal(shouldFillAccountNameFromInvite({ ...base, userCreatedAt: "2026-12-13T02:00:00Z" }), true);
  assert.equal(shouldFillAccountNameFromInvite({ ...base, userCreatedAt: "2026-11-01T00:00:00Z" }), false);
  assert.equal(shouldFillAccountNameFromInvite({ ...base, userCreatedAt: "2026-12-13T02:00:00Z", appMetadata: { account_name: "준호" } }), false);
  assert.equal(shouldFillAccountNameFromInvite({ ...base, userCreatedAt: "2026-12-13T02:00:00Z", nickname: null }), false);
});
