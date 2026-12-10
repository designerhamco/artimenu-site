import { CAPTCHA_FAILED_MESSAGE, isCaptchaError } from "@/lib/turnstile";
import { PASSWORD_POLICY_MESSAGES, type PasswordPolicyIssue } from "@/lib/password-policy";

/*
 * Sign-up errors travel in the URL as fixed codes only. The page never prints a raw query value or a raw
 * Supabase message: a crafted link could otherwise show any text on our sign-up page.
 */

type SignUpErrorCode =
  | "missing-fields"
  | "consent-required"
  | "invalid-email"
  | "rate-limited"
  | "captcha-failed"
  | "sign-up-failed"
  | `password-${PasswordPolicyIssue}`;

const SIGN_UP_ERROR_MESSAGES: Record<SignUpErrorCode, string> = {
  "missing-fields": "이메일과 비밀번호를 입력해 주세요.",
  "consent-required": "필수 약관에 동의해 주세요.",
  "invalid-email": "이메일 주소를 다시 확인해 주세요.",
  "rate-limited": "요청이 많아 잠시 막혔어요. 몇 분 뒤 다시 시도해 주세요.",
  "captcha-failed": CAPTCHA_FAILED_MESSAGE,
  "sign-up-failed": "가입을 마치지 못했어요. 잠시 후 다시 시도해 주세요.",
  "password-too-short": PASSWORD_POLICY_MESSAGES["too-short"],
  "password-too-long": PASSWORD_POLICY_MESSAGES["too-long"],
  "password-needs-letter": PASSWORD_POLICY_MESSAGES["needs-letter"],
  "password-needs-number": PASSWORD_POLICY_MESSAGES["needs-number"],
  "password-contains-email": PASSWORD_POLICY_MESSAGES["contains-email"],
};

export type SupabaseSignUpErrorLike = { code?: string | null; message?: string | null; status?: number | null };

/** "exists" = the e-mail already has an account; callers answer exactly like a new sign-up so nobody can probe addresses. */
export function getSignUpErrorCode(error: SupabaseSignUpErrorLike): SignUpErrorCode | "exists" {
  const code = error.code?.toLowerCase() ?? "";
  const message = error.message?.toLowerCase() ?? "";

  if (code === "user_already_exists" || code === "email_exists" || message.includes("already registered")) return "exists";
  if (code === "weak_password" || message.includes("password should")) return "password-needs-number";
  if (isCaptchaError(error)) return "captcha-failed";
  if (code.startsWith("over_") || error.status === 429 || message.includes("rate limit")) return "rate-limited";
  if (code === "email_address_invalid" || message.includes("invalid format")) return "invalid-email";
  return "sign-up-failed";
}

export function getSignUpErrorMessage(error?: string | null) {
  if (!error) return null;
  return SIGN_UP_ERROR_MESSAGES[error as SignUpErrorCode] ?? SIGN_UP_ERROR_MESSAGES["sign-up-failed"];
}
