import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import ProfileAvatar from "@/components/account/ProfileAvatar";
import AccountPageContent from "@/components/mypage/AccountPageContent";
import { MypageAccountCard, MypageNavigation, MypageSignOut } from "@/components/mypage/MypageSidebar";
import { AmButton } from "@/components/renewal";
import { AmPill, AmScope, AmSectionTitle } from "@/components/renewal/account";
import StaffInvitationForm from "@/app/mypage/staff/StaffInvitationForm";
import StaffNicknameDialog from "@/app/mypage/staff/StaffNicknameDialog";
import StaffPermissionDialog from "@/app/mypage/staff/StaffPermissionDialog";
import AcceptInvitationForm from "@/app/staff/invitations/review/AcceptInvitationForm";
import { MENU_SITE_MEMBER_ROLES, MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS, describeMenuSiteStaffPermissionChanges, resolvePermissionsForAccessRole, type MenuSiteMemberRole } from "@/lib/menu-site-permissions";
import { buildStaffInvitationEmail } from "@/lib/staff-invitations";

export const metadata = { title: "Staff fixture", robots: { index: false, follow: false } };

const STAFF = { email: "minji@example.com", nickname: "홀 민지" };
const MENUS = [{ id: "menu-1", name: "REAL MATCHA", slug: "real-matcha" }];
const customizable = (role: string) => MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS.filter(permission => resolvePermissionsForAccessRole(role).has(permission));
const ROLE_DEFAULTS = Object.fromEntries(MENU_SITE_MEMBER_ROLES.map(role => [role, customizable(role)])) as unknown as Record<MenuSiteMemberRole, readonly string[]>;
/** 저장하지 않는다. */
async function saveNothing() { "use server"; }
const columns = (value: string) => ({ "--am-rows-columns": value }) as CSSProperties;

/** 로컬 예시 화면만: 직원 관리와 초대 메일 · 초대 수락. 저장하거나 보내지 않는다. 모양은 app/mypage/staff, app/staff/invitations/review와 같게 둔다.
 *  ?view=empty|sent|joined|adjusted|mail|review */
export default async function StaffFixture({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view = "empty" } = await searchParams;

  if (view === "mail") {
    const mail = buildStaffInvitationEmail({ menuSiteNames: ["REAL MATCHA"], inviterEmail: "owner@example.com", role: "order_staff", expiresAt: new Date("2027-01-09T03:00:00Z"), inviteUrl: "https://artimenu.kr/staff/invitations/accept" });
    return <main className="bg-white"><p style={{ padding: "20px 32px 0", fontSize: 19, fontWeight: 700 }}>{mail.subject}</p><div dangerouslySetInnerHTML={{ __html: mail.html }} /></main>;
  }
  if (view === "review") return (
    <main className="site-gutter flex min-h-screen items-center justify-center bg-white py-12 text-zinc-950">
      <section className="site-section w-full max-w-lg p-7 md:p-10">
        <p className="text-support font-medium uppercase tracking-[0.18em] text-emerald-700">ArtiMenu staff</p>
        <h1 className="type-subsection-title mt-4">직원 초대 확인</h1>
        <div className="site-notice site-notice-success mt-5 px-4 py-4">
          <p className="text-support font-medium uppercase tracking-[0.12em] text-emerald-700">로그인 계정</p>
          <p className="mt-2 break-all text-copy font-medium text-emerald-950">{STAFF.email}</p>
        </div>
        <p className="mt-5 break-keep text-copy font-semibold leading-relaxed text-zinc-600">
          수락하면 초대된 메뉴판이 마이페이지에 표시돼요. 저장된 초대 이메일과 현재 계정 이메일이 정확히 일치해야 해요.
        </p>
        <AcceptInvitationForm />
      </section>
    </main>
  );

  const adjusted = view === "adjusted", joined = adjusted || view === "joined", sent = view === "sent";
  return (
    <>
      <OfficialSiteNavbar showSupportLauncher={false} />
      <main className="site-management-scope site-account-page site-page-spacing-compact min-h-screen bg-white text-zinc-950" data-page-canvas="muted">
        <AccountPageContent sidebar={<>
          <MypageAccountCard userId="guide-owner" name="리얼말차" email="owner@example.com" role="사장" aiCredits={30} staffCount={joined ? 1 : 0} />
          <MypageNavigation active="staff" totalMenuCount={1} canShowOwnerCommerce />
          <MypageSignOut />
        </>} title="직원 관리" actions={<StaffInvitationForm enabled menuSites={MENUS} />}>
          <AmScope>
            <section className="am-card" data-flush="">
              <div className="am-row-between am-card-bar"><AmSectionTitle>활동 중인 직원<span className="am-count">{joined ? 1 : 0}</span></AmSectionTitle></div>
              {joined ? (
                <div className="am-rows" style={columns("minmax(0, 1.4fr) minmax(0, 1fr) 110px minmax(0, 1fr) 196px")}>
                  <div className="am-rows-head" aria-hidden="true"><span>직원</span><span>메뉴판</span><span data-center="">역할</span><span>권한</span><span /></div>
                  <article className="am-rows-item">
                    <div className="am-who" data-cell="wide">
                      <ProfileAvatar userId="guide-staff" email={STAFF.email} name={STAFF.nickname} />
                      <div className="am-two"><div className="am-name-line"><b>{STAFF.nickname}</b><StaffNicknameDialog userId="guide-staff" email={STAFF.email} nickname={STAFF.nickname} /></div><span>{STAFF.email}</span></div>
                    </div>
                    <span data-cell="hide-narrow">REAL MATCHA</span>
                    <span data-center=""><AmPill>홀 직원</AmPill></span>
                    <span className="am-count am-staff-perm">{adjusted ? describeMenuSiteStaffPermissionChanges("order_staff", new Set([...resolvePermissionsForAccessRole("order_staff"), "sales.read" as const])) : "역할 기본값"}</span>
                    <div className="am-row-actions"><StaffPermissionDialog membershipId="guide" subject={`${STAFF.nickname} · REAL MATCHA`} role="order_staff" effectivePermissions={ROLE_DEFAULTS.order_staff} roleDefaults={ROLE_DEFAULTS} roleAction={saveNothing} permissionsAction={saveNothing} /><AmButton size="sm" variant="danger">접근 회수</AmButton></div>
                  </article>
                </div>
              ) : <div className="am-blank"><b>아직 함께 관리하는 직원이 없어요</b><span>이메일로 초대하면 메뉴 편집이나 매장 운영을 나눠 맡길 수 있어요.</span></div>}
            </section>
            <section className="am-card" data-flush="">
              <div className="am-row-between am-card-bar"><AmSectionTitle>대기 중인 초대<span className="am-count">{sent ? 1 : 0}</span></AmSectionTitle><span className="am-fine">초대는 7일 동안 유효해요</span></div>
              {sent ? (
                <div className="am-rows" style={columns("minmax(0, 1.8fr) 110px 170px 196px")}>
                  <div className="am-rows-head" aria-hidden="true"><span>초대한 이메일</span><span data-center="">역할</span><span>만료</span><span /></div>
                  <article className="am-rows-item">
                    <div className="am-two" data-cell="wide"><div className="am-name-line"><b>{STAFF.nickname}</b><StaffNicknameDialog inviteBatchId="guide" email={STAFF.email} nickname={STAFF.nickname} /></div><span>{STAFF.email} · REAL MATCHA</span></div>
                    <span data-center=""><AmPill>홀 직원</AmPill></span>
                    <span className="am-date">2027년 1월 9일 만료</span>
                    <div className="am-row-actions"><AmButton size="sm">재전송</AmButton><AmButton size="sm" variant="danger">초대 취소</AmButton></div>
                  </article>
                </div>
              ) : <div className="am-blank"><span>대기 중인 초대가 없어요.</span></div>}
            </section>
          </AmScope>
        </AccountPageContent>
      </main>
    </>
  );
}
