"use server";

import { redirect } from "next/navigation";

import { getSafeAuthRedirectPath } from "@/lib/auth-redirect";
import { CONSENT_PATH, CONSENT_POLICY_VERSION } from "@/lib/consent-records";
import { markCurrentConsent, recordConsents } from "@/lib/server/consent-records";
import { createClient } from "@/lib/supabase/server";

/** 6단계 (2026-12-10): 현재 버전 약관·처리방침 동의 (카카오 가입자, 약관 개정 후 기존 회원). */
export async function agreeToCurrentPoliciesAction(formData: FormData) {
  const next = getSafeAuthRedirectPath(typeof formData.get("next") === "string" ? String(formData.get("next")) : null);
  const back = `${CONSENT_PATH}?next=${encodeURIComponent(next)}`;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(back)}`);

  if (formData.get("termsAccepted") !== "on" || formData.get("privacyAccepted") !== "on") {
    redirect(`${back}&error=consent-required`);
  }

  const askedMarketing = formData.get("marketingAsked") === "1";
  const marketingAccepted = askedMarketing && formData.get("marketingAccepted") === "on";

  try {
    await recordConsents(user.id, [
      { type: "terms", agreed: true },
      { type: "privacy", agreed: true },
      ...(askedMarketing ? [{ type: "marketing" as const, agreed: marketingAccepted }] : []),
    ], "reconsent");
    if (askedMarketing) {
      const now = new Date().toISOString();
      await supabase.auth.updateUser({
        data: {
          marketing_accepted: marketingAccepted,
          marketing_channels: { email: marketingAccepted, sms: marketingAccepted, kakao: marketingAccepted },
          marketing_consented_at: marketingAccepted ? now : null,
          marketing_withdrawn_at: null,
          marketing_consent_version: { ...CONSENT_POLICY_VERSION },
        },
      });
    }
    await markCurrentConsent(user.id);
    // 동의 표시가 세션 토큰에 실리도록 새로 고친다.
    await supabase.auth.refreshSession();
  } catch (error) {
    console.error("[consent] save failed", { message: error instanceof Error ? error.message : "unknown" });
    redirect(`${back}&error=save-failed`);
  }

  redirect(next);
}

export async function signOutFromConsentAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
