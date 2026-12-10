import assert from "node:assert/strict";
import test from "node:test";

import { getSignInErrorCode, getSignInErrorMessage } from "./auth-login-errors";
import { getSignUpErrorCode, getSignUpErrorMessage } from "./auth-sign-up-errors";
import { CAPTCHA_FAILED_MESSAGE, getCaptchaToken, isCaptchaError, TURNSTILE_RESPONSE_FIELD } from "./turnstile";

test("Turnstile 토큰은 폼의 숨은 칸에서 읽고, 비어 있으면 보내지 않는다", () => {
  const form = new FormData();
  assert.equal(getCaptchaToken(form), undefined);
  form.set(TURNSTILE_RESPONSE_FIELD, "   ");
  assert.equal(getCaptchaToken(form), undefined);
  form.set(TURNSTILE_RESPONSE_FIELD, " token-123 ");
  assert.equal(getCaptchaToken(form), "token-123");
});

test("Supabase의 보안 확인 실패는 로그인·가입 모두 같은 안내로 바뀐다", () => {
  const captcha = { code: "captcha_failed", message: "captcha protection: request disallowed (no-captcha-token)" };
  assert.equal(isCaptchaError(captcha), true);
  assert.equal(isCaptchaError({ code: "invalid_credentials", message: "Invalid login credentials" }), false);

  assert.equal(getSignInErrorCode(captcha), "captcha-failed");
  assert.equal(getSignInErrorMessage("captcha-failed"), CAPTCHA_FAILED_MESSAGE);
  assert.equal(getSignUpErrorCode(captcha), "captcha-failed");
  assert.equal(getSignUpErrorMessage("captcha-failed"), CAPTCHA_FAILED_MESSAGE);
});
