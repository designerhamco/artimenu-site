import assert from "node:assert/strict";
import test from "node:test";

import { getSignUpErrorCode, getSignUpErrorMessage } from "./auth-sign-up-errors";
import { checkPasswordPolicy, getPasswordPolicyMessage } from "./password-policy";

test("비밀번호는 영문과 숫자를 섞어 8~72바이트, 이메일 앞부분을 담지 않는다", () => {
  assert.equal(checkPasswordPolicy("abc1234"), "too-short");
  assert.equal(checkPasswordPolicy("abcdefgh"), "needs-number");
  assert.equal(checkPasswordPolicy("12345678"), "needs-letter");
  assert.equal(checkPasswordPolicy("한글비밀번호1234"), "needs-letter");
  assert.equal(checkPasswordPolicy("a1".repeat(37)), "too-long");
  assert.equal(checkPasswordPolicy("가".repeat(24) + "a1"), "too-long");
  assert.equal(checkPasswordPolicy("Matcha2026!"), null);
  assert.equal(checkPasswordPolicy("owner2026", "Owner@example.com"), "contains-email");
  assert.equal(checkPasswordPolicy("abc12345", "ab@example.com"), null);
  assert.equal(getPasswordPolicyMessage("Matcha2026"), null);
  assert.match(getPasswordPolicyMessage("short1") ?? "", /8자 이상/);
});

test("가입 오류는 정해진 코드로만 보여 주고, 이미 있는 이메일은 새 가입과 똑같이 답한다", () => {
  assert.equal(getSignUpErrorCode({ code: "user_already_exists", message: "User already registered" }), "exists");
  assert.equal(getSignUpErrorCode({ code: "weak_password" }), "password-needs-number");
  assert.equal(getSignUpErrorCode({ code: "over_email_send_rate_limit", status: 429 }), "rate-limited");
  assert.equal(getSignUpErrorCode({ message: "Something odd" }), "sign-up-failed");
  assert.equal(getSignUpErrorMessage("consent-required"), "필수 약관에 동의해 주세요.");
  assert.match(getSignUpErrorMessage("password-needs-number") ?? "", /숫자/);
  // A crafted link cannot print its own text on the page.
  assert.equal(getSignUpErrorMessage("고객센터 010-0000-0000으로 연락하세요"), "가입을 마치지 못했어요. 잠시 후 다시 시도해 주세요.");
  assert.equal(getSignUpErrorMessage(undefined), null);
});
