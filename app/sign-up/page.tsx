import Link from "next/link";

import Footer from "@/app/components/layout/Footer";
import { signUpAction } from "@/app/auth/actions";
import OAuthButtons from "@/components/auth/OAuthButtons";
import SignUpAgreementFields from "@/components/auth/SignUpAgreementFields";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import { getSafeAuthRedirectPath } from "@/lib/auth-redirect";
import { getSignUpErrorMessage } from "@/lib/auth-sign-up-errors";

type SearchParams = Promise<{
  error?: string;
  next?: string;
}>;

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { error, next } = await searchParams;
  const errorMessage = getSignUpErrorMessage(error);
  const safeNext = getSafeAuthRedirectPath(next);

  return (
    <>
      <OfficialSiteNavbar />
      <main className="site-gutter site-auth-page bg-white text-zinc-950">
        <section className="site-auth-content site-auth-content-wide">
          <div className="site-auth-header">
            <h1 className="type-page-title">아티메뉴 회원가입</h1>
          </div>

          {errorMessage ? (
            <div className="site-notice site-notice-error mt-6 px-4 py-3 text-copy font-semibold">
              {errorMessage}
            </div>
          ) : null}

          <div className="mt-7">
            <OAuthButtons next={safeNext} buttonLabel="카카오로 시작하기" showDivider={false} />
          </div>

          <div className="my-7 flex items-center gap-3">
            <div className="h-px flex-1 bg-zinc-200" />
            <span className="text-support font-medium text-zinc-600">또는</span>
            <div className="h-px flex-1 bg-zinc-200" />
          </div>

          <SignUpAgreementFields action={signUpAction} safeNext={safeNext} />

          <p className="type-body-sm mt-6 text-center font-medium text-zinc-500">
            이미 계정이 있나요?{" "}
            <Link
              href={`/sign-in?next=${encodeURIComponent(safeNext)}`}
              className="font-bold text-zinc-950 hover:underline"
            >
              아티메뉴 로그인
            </Link>
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
