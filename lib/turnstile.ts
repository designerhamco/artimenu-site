/*
 * Cloudflare Turnstile (2026-12-07, security step 3): a bot check on sign-up, sign-in, password-reset mail and the
 * reset-password confirmation. The widget writes its one-time token into a hidden field of the form; the server
 * passes it to Supabase Auth as `captchaToken`, and Supabase checks it with Cloudflare (Attack Protection setting).
 *
 * Without NEXT_PUBLIC_TURNSTILE_SITE_KEY nothing is drawn and no token is sent, so local work and Previews keep
 * working until the key exists. Supabase ignores the token while its CAPTCHA setting is off, so the code can ship
 * before the setting is turned on (never the other way round, or every sign-in fails).
 */

/** The hidden field the Turnstile widget adds to its form. */
export const TURNSTILE_RESPONSE_FIELD = "cf-turnstile-response";

export function getTurnstileSiteKey() {
  const key = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  return key ? key : null;
}

/** The token for Supabase, or undefined when the form has none (no site key, or the check has not finished). */
export function getCaptchaToken(formData: FormData) {
  const value = formData.get(TURNSTILE_RESPONSE_FIELD);
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export type CaptchaErrorLike = { code?: string | null; message?: string | null };

/** Supabase answers a missing, expired or rejected token with captcha_failed. */
export function isCaptchaError(error: CaptchaErrorLike) {
  const code = error.code?.toLowerCase() ?? "";
  const message = error.message?.toLowerCase() ?? "";
  return code === "captcha_failed" || message.includes("captcha");
}

export const CAPTCHA_FAILED_MESSAGE = "보안 확인이 끝나지 않았어요. 잠시 기다린 뒤 다시 시도해 주세요.";
