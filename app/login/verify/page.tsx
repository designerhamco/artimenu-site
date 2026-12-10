import type { Metadata } from "next";
import { redirect } from "next/navigation";

import SitePage from "@/components/layout/SitePage";
import AmMfaVerify from "@/components/renewal/AmMfaVerify";
import { getSafeAuthRedirectPath } from "@/lib/auth-redirect";
import { MFA_VERIFY_PATH, needsMfaVerification } from "@/lib/mfa-gate";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "인증 앱 코드 | ArtiMenu",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<{ next?: string }>;

/** 로그인 다음 인증 앱 코드 화면 (보안 3단계, 2026-12-10, Reauth 시안 03). 2단계 인증을 켠 사람만. */
export default async function MfaVerifyPage({ searchParams }: { searchParams: SearchParams }) {
  const { next } = await searchParams;
  const safeNext = getSafeAuthRedirectPath(next);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(`${MFA_VERIFY_PATH}?next=${safeNext}`)}`);
  const { data: level } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (!needsMfaVerification(level)) redirect(safeNext);

  return (
    <SitePage title="인증 앱 코드" workspace>
      <AmMfaVerify email={user.email ?? null} next={safeNext} />
    </SitePage>
  );
}
