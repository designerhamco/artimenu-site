import AccountPageContent from "@/components/mypage/AccountPageContent";
import { loadAccountEmails } from "@/lib/server/staff-emails";
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { redirect } from "next/navigation";
import { countMyMenus } from "@/lib/server/my-menu-count";

import Footer from "@/app/components/layout/Footer";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import { MypageAccountCard, MypageNavigation, MypageSignOut } from "@/components/mypage/MypageSidebar";
import { getAccountAvatarUrl } from "@/lib/account-profile";
import ProfileAvatar from "@/components/account/ProfileAvatar";
import { getAiCreditBalanceForUser } from "@/lib/server/ai-credits-service";
import { isDeletedAccountStatus } from "@/lib/account-status";
import { isStaffManagementAvailable } from "@/lib/product-focus-policy";
import {
  describeMenuSiteStaffPermissionChanges,
  MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS,
  resolvePermissionsForAccessRole,
} from "@/lib/menu-site-permissions";
import { isStaffInvitationCreationEnabled } from "@/lib/server/staff-invitation-service";
import {
  isStaffInvitationRole,
  STAFF_INVITATION_ROLE_LABELS,
  STAFF_INVITATION_ROLES,
} from "@/lib/staff-invitations";
import { groupStaffMemberships } from "@/lib/staff-membership-groups";
import { resolveStaffDisplayName } from "@/lib/staff-nickname";
import { createClient } from "@/lib/supabase/server";

import { AmButton, AmNotice } from "@/components/renewal";
import AmConfirmAction from "@/components/renewal/AmConfirmAction";
import { AmPill, AmPoints, AmScope, AmSectionTitle } from "@/components/renewal/account";

import StaffAddMenuDialog, { type StaffAddMenuPerson } from "./StaffAddMenuDialog";
import StaffInvitationForm from "./StaffInvitationForm";
import StaffNicknameDialog from "./StaffNicknameDialog";
import StaffPermissionDialog from "./StaffPermissionDialog";
import { resolveAccountName } from "@/lib/account-name";
import {
  cancelStaffInvitationAction,
  resendStaffInvitationAction,
  revokeStaffMembershipAction,
  updateStaffMembershipPermissionsAction,
  updateStaffMembershipRoleAction,
} from "./actions";

export const metadata: Metadata = {
  title: "직원 관리 | 아티메뉴",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<{ result?: string | string[] }>;

function formatExpiry(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "-";
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Seoul",
  }).format(date);
}

const STAFF_MENU_COUNT = (count: number) => `메뉴판 ${count}곳`;

function getRoleLabel(value: string) {
  return isStaffInvitationRole(value) ? STAFF_INVITATION_ROLE_LABELS[value] : "알 수 없음";
}

function getResultNotice(value: string | string[] | undefined) {
  const result = Array.isArray(value) ? value[0] : value;
  if (result === "resent") return { tone: "success", message: "초대 링크를 새로 만들어 이메일을 다시 보냈어요." } as const;
  if (result === "cancelled") return { tone: "success", message: "대기 중인 초대를 취소했어요." } as const;
  if (result === "role-updated") return { tone: "success", message: "직원 역할 프리셋을 변경하고 개별 권한을 초기화했어요." } as const;
  if (result === "permissions-updated") return { tone: "success", message: "직원의 개별 권한을 저장했어요." } as const;
  if (result === "access-revoked") return { tone: "success", message: "직원의 메뉴판 접근을 회수했어요." } as const;
  if (result === "delivery-disabled") return { tone: "warning", message: "실제 이메일 환경 검증 전에는 재전송할 수 없어요." } as const;
  if (result === "rate-limited") return { tone: "error", message: "초대 요청이 너무 많아요. 1시간 뒤 다시 시도해 주세요." } as const;
  if (result === "invitation-changed") return { tone: "error", message: "초대 상태가 변경됐어요. 목록을 새로 확인해 주세요." } as const;
  if (result === "member-changed") return { tone: "error", message: "직원 상태가 변경됐어요. 목록을 새로 확인해 주세요." } as const;
  if (result === "invalid-role") return { tone: "error", message: "올바른 직원 역할을 선택해 주세요." } as const;
  if (result === "invalid-permissions") return { tone: "error", message: "변경할 수 없는 직원 권한이 포함되어 있어요." } as const;
  if (result === "menu-unavailable") return { tone: "error", message: "보관된 메뉴판의 초대는 다시 보낼 수 없어요." } as const;
  if (result === "access-denied") return { tone: "error", message: "이 초대를 관리할 사장 권한이 없어요." } as const;
  if (result === "step-up-required") return { tone: "error", message: "본인 확인이 필요해요. 다시 눌러 본인 확인을 마쳐 주세요." } as const;
  if (result === "auth-required") return { tone: "error", message: "로그인 정보를 다시 확인해 주세요." } as const;
  if (result === "operation-failed" || result === "unexpected") return { tone: "error", message: "초대 작업을 완료하지 못했어요. 잠시 후 다시 시도해 주세요." } as const;
  return null;
}

export default async function StaffManagementPage({ searchParams }: { searchParams: SearchParams }) {
  if (!isStaffManagementAvailable()) redirect("/mypage?tab=menus");

  const { result } = await searchParams;
  const resultNotice = getResultNotice(result);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/sign-in?next=/mypage/staff");
  if (isDeletedAccountStatus(user.app_metadata)) {
    await supabase.auth.signOut();
    redirect(`/sign-in?error=${encodeURIComponent("탈퇴 처리된 계정이에요.")}`);
  }

  const { data: menuSitesData, error: menuSitesError } = await supabase
    .from("menu_sites")
    .select("id, name, slug, status")
    .eq("user_id", user.id)
    .neq("status", "archived")
    .order("updated_at", { ascending: false });
  const menuSites = menuSitesData ?? [];
  if (!menuSitesError && menuSites.length === 0) {
    redirect("/mypage?tab=menus&message=staff-management-permission-required");
  }
  const menuSiteIds = menuSites.map((menuSite) => menuSite.id);
  const [invitationResult, membershipResult, acceptedInvitationResult] = menuSiteIds.length > 0
    ? await Promise.all([
        supabase
          .from("menu_site_invitations")
          .select("id, invite_batch_id, menu_site_id, email_normalized, role, display_name, expires_at, created_at")
          .in("menu_site_id", menuSiteIds)
          .eq("status", "pending")
          .order("created_at", { ascending: false }),
        supabase
          .from("menu_site_members")
          .select("id, menu_site_id, user_id, role, display_name, permission_overrides, accepted_at, updated_at")
          .in("menu_site_id", menuSiteIds)
          .eq("status", "active")
          .order("updated_at", { ascending: false }),
        supabase
          .from("menu_site_invitations")
          .select("menu_site_id, accepted_by, email_normalized, display_name, accepted_at")
          .in("menu_site_id", menuSiteIds)
          .eq("status", "accepted")
          .not("accepted_by", "is", null)
          .order("accepted_at", { ascending: false }),
      ])
    : [
        { data: [], error: null },
        { data: [], error: null },
        { data: [], error: null },
      ];
  const pendingInvitations = invitationResult.data ?? [];
  const activeMemberships = membershipResult.data ?? [];
  const staffGroups = groupStaffMemberships(activeMemberships);
  const menuSiteNameById = new Map(menuSites.map((menuSite) => [menuSite.id, menuSite.name]));
  const memberEmailBySiteAndUser = new Map<string, string>();
  const invitedNameByUser = new Map<string, string>();
  for (const invitation of acceptedInvitationResult.data ?? []) {
    if (!invitation.accepted_by) continue;
    const key = `${invitation.menu_site_id}:${invitation.accepted_by}`;
    if (!memberEmailBySiteAndUser.has(key)) memberEmailBySiteAndUser.set(key, invitation.email_normalized);
    if (invitation.display_name && !invitedNameByUser.has(invitation.accepted_by)) invitedNameByUser.set(invitation.accepted_by, invitation.display_name);
  }
  // 직원 이메일 (2026-12-16): one e-mail per person — any accepted invitation, else the account itself.
  const emailByUser = new Map<string, string>();
  for (const [key, email] of memberEmailBySiteAndUser) { const userId = key.slice(key.indexOf(":") + 1); if (!emailByUser.has(userId)) emailByUser.set(userId, email); }
  const missingEmailUsers = staffGroups.map(group => group.userId).filter(id => !emailByUser.has(id));
  if (missingEmailUsers.length) for (const [id, email] of await loadAccountEmails(missingEmailUsers)) emailByUser.set(id, email);
  // 직원 별명 (2026-12-07): one name per person — the owner's edit on any membership, then the name typed when inviting.
  const nicknameByUser = new Map(staffGroups.map(group => [group.userId,
    resolveStaffDisplayName(...group.memberships.map(membership => membership.display_name), invitedNameByUser.get(group.userId))]));
  const pendingInvitationBatches = [...pendingInvitations.reduce((batches, invitation) => {
    const current = batches.get(invitation.invite_batch_id) ?? {
      inviteBatchId: invitation.invite_batch_id,
      email: invitation.email_normalized,
      role: invitation.role,
      nickname: invitation.display_name,
      expiresAt: invitation.expires_at,
      menuSiteNames: [] as string[],
    };
    current.menuSiteNames.push(menuSiteNameById.get(invitation.menu_site_id) ?? "메뉴판");
    if (Date.parse(invitation.expires_at) < Date.parse(current.expiresAt)) current.expiresAt = invitation.expires_at;
    batches.set(invitation.invite_batch_id, current);
    return batches;
  }, new Map<string, {
    inviteBatchId: string;
    email: string;
    role: string;
    nickname: string | null;
    expiresAt: string;
    menuSiteNames: string[];
  }>()).values()];
  const invitationDeliveryEnabled = isStaffInvitationCreationEnabled();

  // Sidebar account summary, the same card as every other My Page tab (2026-12-04). A failed read only hides its value.
  const [businessNameResult, aiCreditBalance, menuCount] = await Promise.all([
    supabase.from("business_profiles").select("business_name").eq("user_id", user.id).eq("verification_status", "verified")
      .order("last_verified_at", { ascending: false }).limit(1),
    getAiCreditBalanceForUser(user.id).catch(() => null),
    countMyMenus(supabase, user.id),
  ]);
  const accountName = resolveAccountName({ appMetadata: user.app_metadata, userMetadata: user.user_metadata, businessName: businessNameResult.data?.[0]?.business_name }) || "내 계정";
  const accountStaffCount = membershipResult.error ? undefined : new Set(activeMemberships.map(({ user_id }) => user_id).filter(id => id !== user.id)).size;

  const roleDefaults = Object.fromEntries(STAFF_INVITATION_ROLES.map(role => [
    role,
    MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS.filter(permission => resolvePermissionsForAccessRole(role, null).has(permission)),
  ])) as unknown as Record<(typeof STAFF_INVITATION_ROLES)[number], string[]>;
  // 메뉴판 추가 (2026-12-16): one entry per staff person for the "+ 메뉴판 추가" dialog and the invite-dialog hint.
  const addMenuSites = menuSites.map(menuSite => ({ id: menuSite.id, name: menuSite.name }));
  const addPeople = new Map<string, StaffAddMenuPerson>(staffGroups.map(group => {
    const email = emailByUser.get(group.userId) ?? null;
    return [group.userId, {
      userId: group.userId,
      name: nicknameByUser.get(group.userId) ?? email ?? `직원 ${group.userId.slice(0, 8)}`,
      email,
      current: group.memberships.map(membership => ({ menuSiteId: membership.menu_site_id, roleLabel: getRoleLabel(membership.role) })),
      defaultRole: group.memberships[0]?.role ?? "order_staff",
    }];
  }));
  const invitationForm = (
    <StaffInvitationForm
      existingStaff={[...addPeople.values()].filter(person => person.email)}
      enabled={invitationDeliveryEnabled}
      menuSites={menuSites.map((menuSite) => ({
        id: menuSite.id,
        name: menuSite.name,
        slug: menuSite.slug,
      }))}
    />
  );

  // 2026-12-04 renewal (Staff canvas): the page is two lists; inviting, permissions and the two destructive actions open dialogs.
  return (
    <>
      <OfficialSiteNavbar />
      <main className="site-management-scope site-account-page site-page-spacing-compact min-h-screen bg-white text-zinc-950" data-page-canvas="muted">
        <AccountPageContent sidebar={<>
            <MypageAccountCard userId={user.id} avatarUrl={getAccountAvatarUrl(user.id, user.user_metadata)} name={accountName} email={user.email}
              role="사장" aiCredits={aiCreditBalance?.totalRemainingCredits} staffCount={accountStaffCount} />
            <MypageNavigation active="staff" totalMenuCount={menuCount} canShowOwnerCommerce />
            <MypageSignOut />
          </>} title="직원 관리" actions={invitationForm}>
        <ActionFeedbackToast
          message={resultNotice?.message}
          tone={resultNotice?.tone ?? "success"}
          eventKey={resultNotice ?? undefined}
        />
        <AmScope>
        {menuSitesError ? (
          <AmNotice tone="error" role="alert">메뉴판 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</AmNotice>
        ) : null}

        {resultNotice && resultNotice.tone !== "success" ? (
          <AmNotice tone={resultNotice.tone} role="status">{resultNotice.message}</AmNotice>
        ) : null}

        <section className="am-card" data-flush="" aria-labelledby="staff-active-title">
          <div className="am-row-between am-card-bar">
            <AmSectionTitle id="staff-active-title">활동 중인 직원<span className="am-count">{staffGroups.length}</span></AmSectionTitle>
          </div>

          {membershipResult.error || acceptedInvitationResult.error ? (
            <div className="am-blank"><b>직원 목록을 불러오지 못했어요.</b></div>
          ) : activeMemberships.length === 0 ? (
            <div className="am-blank">
              <b>아직 함께 관리하는 직원이 없어요</b>
              <span>이메일로 초대하면 메뉴 편집이나 매장 운영을 나눠 맡길 수 있어요.</span>
            </div>
          ) : (
            <div className="am-rows" style={{ "--am-rows-columns": "minmax(0, 1.4fr) minmax(0, 1fr) 110px minmax(0, 1fr) 196px" } as CSSProperties}>
              <div className="am-rows-head" aria-hidden="true">
                <span>직원</span><span>메뉴판</span><span data-center="">역할</span><span>권한</span><span />
              </div>
              {staffGroups.flatMap(group => group.memberships.map((membership, index) => {
                const grouped = group.memberships.length > 1;
                const email = emailByUser.get(membership.user_id);
                const nickname = nicknameByUser.get(membership.user_id) ?? null;
                const staffEmail = email ?? `직원 ${membership.user_id.slice(0, 8)}`;
                const staffName = nickname ?? staffEmail;
                const menuName = menuSiteNameById.get(membership.menu_site_id) ?? "메뉴판";
                const effectivePermissions = resolvePermissionsForAccessRole(
                  membership.role,
                  membership.permission_overrides,
                );
                const customizable = MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS.filter(permission => effectivePermissions.has(permission));
                return (
                  <article key={membership.id} className="am-rows-item" data-continued={index > 0 || undefined}>
                    {index === 0 ? (
                      <div className="am-who" data-cell="wide">
                        <ProfileAvatar userId={membership.user_id} email={email} name={nickname ?? (email ? null : "직원")} />
                        <div className="am-two">
                          <div className="am-name-line"><b>{staffName}</b><StaffNicknameDialog userId={membership.user_id} email={staffEmail} nickname={nickname} /></div>
                          {nickname ? <span>{staffEmail}</span> : null}
                          {grouped ? <span>{STAFF_MENU_COUNT(group.memberships.length)}</span> : <span className="am-only-narrow">{menuName}</span>}
                          {addPeople.get(group.userId) ? <StaffAddMenuDialog person={addPeople.get(group.userId)!} menuSites={addMenuSites} /> : null}
                        </div>
                      </div>
                    ) : <span data-cell="hide-narrow" aria-hidden="true" />}
                    <span data-cell={grouped ? "wide" : "hide-narrow"} className={grouped ? "am-staff-menu" : undefined}>{menuName}</span>
                    <span data-center=""><AmPill>{getRoleLabel(membership.role)}</AmPill></span>
                    <span className="am-count am-staff-perm">{describeMenuSiteStaffPermissionChanges(membership.role, effectivePermissions) ?? "역할 기본값"}</span>
                    <div className="am-row-actions">
                      <StaffPermissionDialog
                        key={`${membership.id}:${membership.updated_at}`}
                        membershipId={membership.id}
                        subject={`${staffName} · ${menuName}`}
                        role={membership.role}
                        effectivePermissions={customizable}
                        roleDefaults={roleDefaults}
                        roleAction={updateStaffMembershipRoleAction}
                        permissionsAction={updateStaffMembershipPermissionsAction}
                      />
                      <AmConfirmAction
                        label="접근 회수"
                        tone="danger"
                        title="접근을 회수할까요?"
                        subject={`${staffName} · ${menuName}`}
                        confirmLabel="접근 회수"
                        action={revokeStaffMembershipAction}
                        fields={{ membershipId: membership.id }}
                      >
                        <AmPoints>
                          <li>이 직원은 <strong>즉시</strong> 이 메뉴판을 볼 수도, 고칠 수도 없게 돼요.</li>
                          <li>직원이 만든 메뉴·디자인 변경은 그대로 남아요.</li>
                          <li>다시 함께하려면 새로 초대해야 해요.</li>
                        </AmPoints>
                      </AmConfirmAction>
                    </div>
                  </article>
                );
              }))}
            </div>
          )}
        </section>

        <section className="am-card" data-flush="" aria-labelledby="staff-pending-title">
          <div className="am-row-between am-card-bar">
            <AmSectionTitle id="staff-pending-title">대기 중인 초대<span className="am-count">{pendingInvitationBatches.length}</span></AmSectionTitle>
            <span className="am-fine">초대는 7일 동안 유효해요</span>
          </div>

          {invitationResult.error ? (
            <div className="am-blank"><b>초대 목록을 불러오지 못했어요.</b></div>
          ) : pendingInvitationBatches.length === 0 ? (
            <div className="am-blank"><span>대기 중인 초대가 없어요.</span></div>
          ) : (
            <div className="am-rows" style={{ "--am-rows-columns": "minmax(0, 1.8fr) 110px 170px 196px" } as CSSProperties}>
              <div className="am-rows-head" aria-hidden="true">
                <span>초대한 이메일</span><span data-center="">역할</span><span>만료</span><span />
              </div>
              {pendingInvitationBatches.map((invitation) => (
                <article key={invitation.inviteBatchId} className="am-rows-item">
                  <div className="am-two" data-cell="wide">
                    <div className="am-name-line"><b>{invitation.nickname ?? invitation.email}</b><StaffNicknameDialog inviteBatchId={invitation.inviteBatchId} email={invitation.email} nickname={invitation.nickname} /></div>
                    <span>{invitation.nickname ? `${invitation.email} · ` : ""}{invitation.menuSiteNames.join(" · ")}</span>
                  </div>
                  <span data-center=""><AmPill>{getRoleLabel(invitation.role)}</AmPill></span>
                  <span className="am-date">{formatExpiry(invitation.expiresAt)} 만료</span>
                  <div className="am-row-actions">
                    <form action={resendStaffInvitationAction}>
                      <input type="hidden" name="inviteBatchId" value={invitation.inviteBatchId} />
                      <AmButton type="submit" size="sm" disabled={!invitationDeliveryEnabled}>재전송</AmButton>
                    </form>
                    <AmConfirmAction
                      label="초대 취소"
                      title="초대를 취소할까요?"
                      subject={`${invitation.email} · 메뉴판 ${invitation.menuSiteNames.length}곳`}
                      confirmLabel="초대 취소"
                      cancelLabel="돌아가기"
                      action={cancelStaffInvitationAction}
                      fields={{ inviteBatchId: invitation.inviteBatchId }}
                    >
                      <AmPoints>
                        <li>보낸 메일의 초대 링크는 더 이상 쓸 수 없어요.</li>
                        <li>필요하면 언제든 다시 초대할 수 있어요.</li>
                      </AmPoints>
                    </AmConfirmAction>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
        </AmScope>
          </AccountPageContent>
      </main>
      <Footer />
    </>
  );
}
