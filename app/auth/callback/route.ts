import { NextResponse, type NextRequest } from "next/server";

import { isDeletedAccountStatus } from "@/lib/account-status";
import { getSafeAuthRedirectPath } from "@/lib/auth-redirect";
import {
  PASSWORD_RECOVERY_COOKIE,
  PASSWORD_RECOVERY_COOKIE_MAX_AGE_SECONDS,
} from "@/lib/password-reset-recovery";
import { CONSENT_PATH, hasCurrentConsent } from "@/lib/consent-records";
import { carrySignUpConsent } from "@/lib/server/consent-records";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const requestUrl = request.nextUrl;
  const origin = requestUrl.origin;
  const code = requestUrl.searchParams.get("code");
  const next = getSafeAuthRedirectPath(requestUrl.searchParams.get("next"));
  const authError = requestUrl.searchParams.get("error");
  const authErrorDescription = requestUrl.searchParams.get("error_description");
  const isRecoveryFlow = requestUrl.searchParams.get("flow") === "recovery";
  // Adding Kakao to a signed-in account (계정 정보 › 카카오 연결): a failure returns to the account tab, still signed in.
  const isLinkFlow = requestUrl.searchParams.get("flow") === "link";

  function getFailureRedirect() {
    if (isRecoveryFlow) {
      return new URL("/reset-password?error=invalid-link", origin);
    }

    if (isLinkFlow) {
      return new URL("/mypage?tab=account&kakao=failed", origin);
    }

    const signInUrl = new URL("/sign-in", origin);
    signInUrl.searchParams.set("error", "sign-in-failed");
    signInUrl.searchParams.set("next", next);
    return signInUrl;
  }

  if (authError) {
    console.error("[auth] callback returned an authentication error", {
      authError,
      authErrorDescription,
      isRecoveryFlow,
    });
    return NextResponse.redirect(getFailureRedirect());
  }

  // 6단계 (2026-12-10): 현재 버전 약관에 동의한 기록이 없으면 동의 화면을 먼저 거친다 (카카오 가입, 약관 개정).
  let destination = next;

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      console.error("[auth] code exchange failed", {
        code: error.code,
        isRecoveryFlow,
        message: error.message,
      });
      return NextResponse.redirect(getFailureRedirect());
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (isDeletedAccountStatus(user?.app_metadata)) {
      await supabase.auth.signOut();
      const signInUrl = new URL("/sign-in", origin);
      signInUrl.searchParams.set("error", "탈퇴 처리된 계정입니다.");

      return NextResponse.redirect(signInUrl);
    }

    if (user && !isRecoveryFlow && !isLinkFlow) {
      let consented = hasCurrentConsent(user.app_metadata);
      if (!consented) {
        try {
          // 이메일 가입자는 가입 화면에서 동의한 기록을 옮기고 세션을 새로 고친다.
          if (await carrySignUpConsent(user)) {
            await supabase.auth.refreshSession();
            consented = true;
          }
        } catch (consentError) {
          console.error("[auth] sign-up consent carry failed", {
            message: consentError instanceof Error ? consentError.message : "unknown",
          });
        }
      }
      if (!consented) destination = `${CONSENT_PATH}?next=${encodeURIComponent(next)}`;
    }
  }

  const response = NextResponse.redirect(new URL(destination, origin));

  if (isRecoveryFlow && code) {
    response.cookies.set(PASSWORD_RECOVERY_COOKIE, "verified", {
      httpOnly: true,
      maxAge: PASSWORD_RECOVERY_COOKIE_MAX_AGE_SECONDS,
      path: "/reset-password",
      sameSite: "lax",
      secure: requestUrl.protocol === "https:",
    });
  }

  return response;
}
