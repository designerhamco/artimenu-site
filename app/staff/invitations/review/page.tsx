import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import { isDeletedAccountStatus } from "@/lib/account-status";
import { isStaffManagementAvailable } from "@/lib/product-focus-policy";
import {
  isValidStaffInvitationToken,
  STAFF_INVITATION_INTENT_COOKIE,
} from "@/lib/staff-invitation-token";
import { createClient } from "@/lib/supabase/server";

import { findPendingStaffInvitation } from "@/lib/server/staff-invitation-inbox";
import { STAFF_INVITATION_ROLE_LABELS } from "@/lib/staff-invitations";

import AcceptInvitationForm from "./AcceptInvitationForm";

export const metadata: Metadata = {
  title: "직원 초대 수락 | 아티메뉴",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type SearchParams = Promise<{ error?: string | string[] }>;

export default async function StaffInvitationReviewPage({ searchParams }: { searchParams: SearchParams }) {
  if (!isStaffManagementAvailable()) redirect("/mypage?tab=menus");

  const { error } = await searchParams;
  const cookieStore = await cookies();
  const token = cookieStore.get(STAFF_INVITATION_INTENT_COOKIE)?.value;
  const hasInvitationIntent = isValidStaffInvitationToken(token) && error !== "invalid";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const canAccept = Boolean(
    hasInvitationIntent
    && user?.email
    && user.email_confirmed_at
    && !isDeletedAccountStatus(user.app_metadata),
  );
  const returnPath = "/staff/invitations/review";
  // Without the link's cookie a signed-in, confirmed account can still find an invitation sent to its own e-mail
  // (2026-12-16, user: "재전송 눌렀는데 계속 만료되었다고 로그인이 안돼").
  const pending = !hasInvitationIntent && user?.email && user.email_confirmed_at && !isDeletedAccountStatus(user.app_metadata)
    ? await findPendingStaffInvitation(user.email) : null;

  return (
    <main className="site-gutter flex min-h-screen items-center justify-center bg-white py-12 text-zinc-950">
      <section className="site-section w-full max-w-lg p-7 md:p-10">
        <p className="text-support font-medium uppercase tracking-[0.18em] text-emerald-700">ArtiMenu staff</p>
        <h1 className="type-subsection-title mt-4">직원 초대 확인</h1>

        {pending && user?.email ? (
          <>
            <div className="site-notice site-notice-success mt-5 px-4 py-4">
              <p className="text-support font-medium uppercase tracking-[0.12em] text-emerald-700">로그인 계정</p>
              <p className="mt-2 break-all text-copy font-medium text-emerald-950">{user.email}</p>
            </div>
            <p className="mt-5 break-keep text-copy font-semibold leading-relaxed text-zinc-600">
              이 이메일로 받은 초대가 있어요{pending.menuNames.length ? ` · ${pending.menuNames.join(", ")}` : ""}
              {STAFF_INVITATION_ROLE_LABELS[pending.role as keyof typeof STAFF_INVITATION_ROLE_LABELS] ? ` (${STAFF_INVITATION_ROLE_LABELS[pending.role as keyof typeof STAFF_INVITATION_ROLE_LABELS]})` : ""}. 수락하면 내 메뉴판에 보여요.
            </p>
            <AcceptInvitationForm />
          </>
        ) : !hasInvitationIntent && user ? (
          <>
            <p className="mt-5 break-keep text-copy font-semibold leading-relaxed text-zinc-600">
              {user.email_confirmed_at
                ? `${user.email ?? "이 계정"}으로 받은 초대를 찾지 못했어요. 초대받은 이메일 계정으로 로그인했는지, 초대가 취소되거나 만료되지 않았는지 확인해 주세요.`
                : "이메일 확인을 마친 뒤 이 화면으로 돌아오면 받은 초대를 찾을 수 있어요."}
            </p>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <Link href={`/sign-in?next=${encodeURIComponent(returnPath)}`} className="site-button site-button-outline inline-flex items-center justify-center">
                다른 계정으로 로그인
              </Link>
              <Link href="/" className="site-button site-button-outline inline-flex items-center justify-center">
                홈으로 이동
              </Link>
            </div>
          </>
        ) : !user ? (
          <>
            <p className="mt-5 break-keep text-copy font-semibold leading-relaxed text-zinc-600">
              초대받은 이메일 계정으로 로그인하거나 새 계정을 만들면 받은 초대를 바로 찾아 드려요.
            </p>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <Link href={`/sign-in?next=${encodeURIComponent(returnPath)}`} className="site-button site-button-primary inline-flex items-center justify-center">
                로그인
              </Link>
              <Link href={`/sign-up?next=${encodeURIComponent(returnPath)}`} className="site-button site-button-secondary inline-flex items-center justify-center">
                회원가입
              </Link>
            </div>
          </>
        ) : !canAccept ? (
          <>
            <p className="mt-5 break-keep text-copy font-semibold leading-relaxed text-zinc-600">
              이메일 확인을 마친 활성 계정만 초대를 수락할 수 있습니다.
            </p>
            <Link href={`/sign-in?next=${encodeURIComponent(returnPath)}`} className="site-button site-button-outline mt-7">
              다른 계정으로 로그인
            </Link>
          </>
        ) : (
          <>
            <div className="site-notice site-notice-success mt-5 px-4 py-4">
              <p className="text-support font-medium uppercase tracking-[0.12em] text-emerald-700">로그인 계정</p>
              <p className="mt-2 break-all text-copy font-medium text-emerald-950">{user.email}</p>
            </div>
            <p className="mt-5 break-keep text-copy font-semibold leading-relaxed text-zinc-600">
              수락하면 초대된 메뉴판이 마이페이지에 표시됩니다. 저장된 초대 이메일과 현재 계정 이메일이 정확히 일치해야 합니다.
            </p>
            <AcceptInvitationForm />
          </>
        )}
      </section>
    </main>
  );
}
