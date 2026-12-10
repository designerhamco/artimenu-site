import type { Metadata } from "next";
import { redirect } from "next/navigation";

import ConsentForm from "@/components/auth/ConsentForm";
import SitePage from "@/components/layout/SitePage";
import { getSafeAuthRedirectPath } from "@/lib/auth-redirect";
import { CONSENT_PATH, hasAnyPreviousConsent } from "@/lib/consent-records";
import { POLICY_EFFECTIVE_DATE_LABEL } from "@/lib/policy-dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "약관 동의 | ArtiMenu",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<{ next?: string; error?: string }>;

const ERRORS: Record<string, string> = {
  "consent-required": "필수 항목에 모두 동의해 주세요.",
  "save-failed": "동의를 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.",
};

/** 6단계 (2026-12-10): 현재 버전 약관에 동의한 기록이 없는 회원이 계정 화면 전에 한 번 보는 화면. */
export default async function ConsentPage({ searchParams }: { searchParams: SearchParams }) {
  const { next, error } = await searchParams;
  const safeNext = getSafeAuthRedirectPath(next);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(`${CONSENT_PATH}?next=${safeNext}`)}`);

  const changed = hasAnyPreviousConsent(user.app_metadata, user.user_metadata);
  // 광고 수신은 한 번도 묻지 않은 사람(카카오 가입 등)에게만 묻는다. 이미 고른 사람은 계정 정보에서 바꾼다.
  const askMarketing = typeof user.user_metadata?.marketing_accepted !== "boolean";

  return (
    <SitePage
      title={changed ? "이용약관과 개인정보 처리방침이 바뀌었어요" : "아티메뉴 이용약관에 동의해 주세요"}
      description={changed
        ? `${POLICY_EFFECTIVE_DATE_LABEL}부터 이용 범위, 매장 운영, 직원 계정, 알림톡, 손님 정보 처리 내용이 더해졌어요. 계속 쓰려면 동의해 주세요.`
        : "아티메뉴를 쓰려면 아래 필수 항목에 동의해 주세요."}
      descriptionPurpose="state"
    >
      <ConsentForm next={safeNext} askMarketing={askMarketing} errorMessage={error ? ERRORS[error] ?? null : null} />
    </SitePage>
  );
}
