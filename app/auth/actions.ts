"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { isDeletedAccountStatus } from "@/lib/account-status";
import { getSignInErrorCode } from "@/lib/auth-login-errors";
import { getSafeAuthRedirectPath } from "@/lib/auth-redirect";
import { getSignUpErrorCode } from "@/lib/auth-sign-up-errors";
import { CONSENT_POLICY_VERSION } from "@/lib/consent-records";
import { checkPasswordPolicy } from "@/lib/password-policy";
import {
  PASSWORD_RECOVERY_COOKIE,
  PASSWORD_RECOVERY_COOKIE_MAX_AGE_SECONDS,
} from "@/lib/password-reset-recovery";
import { createClient } from "@/lib/supabase/server";
import { getCaptchaToken, isCaptchaError } from "@/lib/turnstile";

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

async function getOrigin() {
  const headerStore = await headers();
  const origin = headerStore.get("origin");

  if (origin) {
    return origin;
  }

  const host = headerStore.get("host");
  const protocol = process.env.NODE_ENV === "production" ? "https" : "http";

  return host ? `${protocol}://${host}` : "http://localhost:3000";
}

async function getPublicOrigin() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");

  if (siteUrl?.startsWith("http://") || siteUrl?.startsWith("https://")) {
    return siteUrl;
  }

  return getOrigin();
}

export async function signUpAction(formData: FormData) {
  const email = getString(formData, "email");
  const password = getString(formData, "password");
  const displayName = getString(formData, "displayName");
  const termsAccepted = formData.get("termsAccepted") === "on";
  const privacyAccepted = formData.get("privacyAccepted") === "on";
  const marketingAccepted = formData.get("marketingAccepted") === "on";
  const next = getSafeAuthRedirectPath(getString(formData, "next"));
  const encodedNext = encodeURIComponent(next);

  if (!email || !password) {
    redirect(`/sign-up?error=missing-fields&next=${encodedNext}`);
  }

  if (!termsAccepted || !privacyAccepted) {
    redirect(`/sign-up?error=consent-required&next=${encodedNext}`);
  }

  const passwordIssue = checkPasswordPolicy(password, email);
  if (passwordIssue) {
    redirect(`/sign-up?error=password-${passwordIssue}&next=${encodedNext}`);
  }

  const supabase = await createClient();
  const origin = await getOrigin();
  const consentAgreedAt = new Date().toISOString();
  const captchaToken = getCaptchaToken(formData);

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        display_name: displayName,
        terms_accepted: termsAccepted,
        privacy_accepted: privacyAccepted,
        marketing_accepted: marketingAccepted,
        consent_agreed_at: consentAgreedAt,
        consent_context: "sign_up",
        terms_version: CONSENT_POLICY_VERSION.terms,
        privacy_version: CONSENT_POLICY_VERSION.privacy,
      },
      emailRedirectTo: `${origin}/auth/callback?next=${encodedNext}`,
      captchaToken,
    },
  });

  if (error) {
    const errorCode = getSignUpErrorCode(error);
    if (errorCode !== "exists") {
      redirect(`/sign-up?error=${errorCode}&next=${encodedNext}`);
    }
  }

  redirect(`/sign-in?message=check-email&next=${encodedNext}`);
}

export async function signInAction(formData: FormData) {
  const email = getString(formData, "email");
  const password = getString(formData, "password");
  const next = getSafeAuthRedirectPath(getString(formData, "next"));
  const encodedNext = encodeURIComponent(next);

  if (!email || !password) {
    redirect(`/sign-in?error=missing-fields&next=${encodedNext}`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
    options: { captchaToken: getCaptchaToken(formData) },
  });

  if (error) {
    const errorCode = getSignInErrorCode(error);
    redirect(`/sign-in?error=${errorCode}&next=${encodedNext}`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isDeletedAccountStatus(user?.app_metadata)) {
    await supabase.auth.signOut();
    redirect("/sign-in?error=account-deleted");
  }

  redirect(next);
}

export async function requestPasswordResetAction(formData: FormData) {
  const email = getString(formData, "email");

  if (!email) {
    redirect("/forgot-password?error=missing-email");
  }

  const supabase = await createClient();
  const publicOrigin = await getPublicOrigin();
  const callbackUrl = new URL("/auth/callback", publicOrigin);
  callbackUrl.searchParams.set("flow", "recovery");
  callbackUrl.searchParams.set("next", "/reset-password");
  const redirectTo = callbackUrl.toString();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo,
    captchaToken: getCaptchaToken(formData),
  });

  if (error && isCaptchaError(error)) {
    redirect("/forgot-password?error=captcha-failed");
  }

  if (error) {
    console.error("[auth] resetPasswordForEmail failed", {
      name: error.name,
      message: error.message,
      status: error.status,
      redirectTo,
      hasNextPublicSiteUrl: Boolean(process.env.NEXT_PUBLIC_SITE_URL?.trim()),
    });
    redirect("/forgot-password?error=send-failed");
  }

  redirect("/forgot-password?message=sent");
}

export async function verifyPasswordRecoveryAction(formData: FormData) {
  const tokenHash = getString(formData, "tokenHash");
  const type = getString(formData, "type");

  if (!tokenHash || type !== "recovery") {
    redirect("/reset-password?error=invalid-link");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: "recovery",
  });

  if (error) {
    console.error("[auth] recovery token verification failed", {
      code: error.code,
      message: error.message,
      status: error.status,
    });
    redirect("/reset-password?error=invalid-link");
  }

  const cookieStore = await cookies();
  const headerStore = await headers();
  const forwardedProtocol = headerStore.get("x-forwarded-proto");
  cookieStore.set(PASSWORD_RECOVERY_COOKIE, "verified", {
    httpOnly: true,
    maxAge: PASSWORD_RECOVERY_COOKIE_MAX_AGE_SECONDS,
    path: "/reset-password",
    sameSite: "lax",
    secure: forwardedProtocol === "https" || process.env.NODE_ENV === "production",
  });

  redirect("/reset-password");
}

export async function signOutAction() {
  const supabase = await createClient();

  await supabase.auth.signOut();

  redirect("/");
}
