import assert from "node:assert/strict";
import { test } from "node:test";

import {
  STEP_UP_MAX_SENDS,
  STEP_UP_RESEND_COOLDOWN_MS,
  STEP_UP_SEND_WINDOW_MS,
  isSixDigitCode,
  nextSendAllowedAt,
  normalizeCodeInput,
  parseVerifyOutcome,
  verifyOutcomeMessage,
} from "./account-step-up";
import { mfaGateFor, needsMfaVerification } from "./mfa-gate";

test("코드는 숫자 6자리만 받는다", () => {
  assert.equal(isSixDigitCode("012345"), true);
  assert.equal(isSixDigitCode("12345"), false);
  assert.equal(isSixDigitCode("12345a"), false);
  assert.equal(isSixDigitCode(123456), false);
  assert.equal(normalizeCodeInput("123 456"), "123456");
  assert.equal(normalizeCodeInput("12-34-56-78"), "123456");
});

test("확인 결과를 읽고 남은 횟수를 알려 준다", () => {
  assert.deepEqual(parseVerifyOutcome("verified"), { kind: "verified" });
  assert.deepEqual(parseVerifyOutcome("wrong:4"), { kind: "wrong", remaining: 4 });
  assert.deepEqual(parseVerifyOutcome("locked"), { kind: "locked" });
  assert.deepEqual(parseVerifyOutcome(null), { kind: "missing" });
  assert.equal(verifyOutcomeMessage({ kind: "wrong", remaining: 4 }), "코드가 맞지 않아요. 4번 더 넣을 수 있어요.");
  assert.match(verifyOutcomeMessage({ kind: "wrong", remaining: 0 }) ?? "", /새 코드/);
  assert.equal(verifyOutcomeMessage({ kind: "verified" }), null);
});

test("다시 보내기는 60초 뒤, 30분에 5번까지", () => {
  const now = 10_000_000;
  assert.equal(nextSendAllowedAt([], now), null);
  assert.equal(nextSendAllowedAt([now - 10_000], now), now - 10_000 + STEP_UP_RESEND_COOLDOWN_MS);
  assert.equal(nextSendAllowedAt([now - 61_000], now), null);
  const five = Array.from({ length: STEP_UP_MAX_SENDS }, (_, index) => now - 120_000 * (index + 1));
  assert.equal(nextSendAllowedAt(five, now), five[STEP_UP_MAX_SENDS - 1] + STEP_UP_SEND_WINDOW_MS);
  assert.equal(nextSendAllowedAt([now - STEP_UP_SEND_WINDOW_MS - 1], now), null);
});

test("인증 앱 코드 전에는 계정 화면과 계정 API만 막는다", () => {
  assert.equal(mfaGateFor("/mypage"), "page");
  assert.equal(mfaGateFor("/mypage/menus/abc/orders"), "page");
  assert.equal(mfaGateFor("/apply/basic"), "page");
  assert.equal(mfaGateFor("/api/account/delete"), "api");
  assert.equal(mfaGateFor("/api/business-subscriptions/refund/confirm"), "api");
  assert.equal(mfaGateFor("/login/verify"), null);
  assert.equal(mfaGateFor("/menu/real-matcha"), null);
  assert.equal(mfaGateFor("/api/public-menu/x"), null);
  assert.equal(mfaGateFor("/api/cron/renew"), null);
  assert.equal(mfaGateFor("/mypages"), null);
  assert.equal(needsMfaVerification({ currentLevel: "aal1", nextLevel: "aal2" }), true);
  assert.equal(needsMfaVerification({ currentLevel: "aal2", nextLevel: "aal2" }), false);
  assert.equal(needsMfaVerification({ currentLevel: "aal1", nextLevel: "aal1" }), false);
  assert.equal(needsMfaVerification(null), false);
});
