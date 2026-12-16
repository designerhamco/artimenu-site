import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

/*
 * 받은 초대 찾기 (2026-12-16, user: "재전송 눌렀는데 계속 만료되었다고"): the invitation link only leaves a 30-minute
 * cookie in the browser that opened it, so signing up, confirming the e-mail in another app or taking longer lost it
 * and the invitee could never accept. A signed-in account with a confirmed e-mail may now find the newest pending
 * invitation sent to that same address. Acceptance still goes through accept_menu_site_invitation, which checks the
 * e-mail, expiry and status itself.
 */
export type PendingStaffInvitation = {
  tokenHash: string;
  menuNames: string[];
  role: string;
  expiresAt: string;
};

export async function findPendingStaffInvitation(email: string | null | undefined): Promise<PendingStaffInvitation | null> {
  const normalized = email?.trim().toLowerCase();
  if (!normalized) return null;
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.from("menu_site_invitations")
      .select("token_hash, invite_batch_id, role, expires_at, created_at, menu_site_id")
      .eq("email_normalized", normalized).eq("status", "pending").is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false }).limit(20);
    if (error || !data?.length) return null;
    const first = data[0];
    const batch = data.filter(row => row.invite_batch_id === first.invite_batch_id && row.token_hash === first.token_hash);
    const sites = await admin.from("menu_sites").select("id, name").in("id", batch.map(row => row.menu_site_id));
    const names = new Map((sites.data ?? []).map(site => [site.id, site.name as string]));
    return {
      tokenHash: first.token_hash,
      role: first.role,
      expiresAt: first.expires_at,
      menuNames: batch.map(row => names.get(row.menu_site_id)).filter((name): name is string => Boolean(name)),
    };
  } catch (error) {
    console.error("[staff-invitation] pending lookup failed", error instanceof Error ? error.message : error);
    return null;
  }
}

/**
 * 초대 수락 거절 이유 (2026-12-16, user: "초대 수락 오류 원인 찾아서 고쳐줘"): accept_menu_site_invitation answers
 * 42501 for four different reasons (e-mail differs, e-mail not confirmed, the account owns one of the menus, the menu
 * changed owner since the invitation). Read the same rows with the service role and name the actual one.
 */
export async function explainStaffInvitationRefusal({ tokenHash, userId, email, emailConfirmed }: {
  tokenHash: string;
  userId: string;
  email: string | null | undefined;
  emailConfirmed: boolean;
}): Promise<string | null> {
  try {
    const admin = createAdminClient();
    const { data: rows, error } = await admin.from("menu_site_invitations")
      .select("menu_site_id, email_normalized, invited_by, status")
      .eq("token_hash", tokenHash).eq("status", "pending");
    if (error || !rows?.length) return null;
    if (!emailConfirmed) return "이메일 확인을 마친 뒤 다시 눌러 주세요. 가입할 때 받은 확인 메일의 링크를 열면 돼요.";
    const normalized = email?.trim().toLowerCase() ?? "";
    if (rows.some(row => row.email_normalized !== normalized)) {
      return `이 초대는 ${maskEmail(rows[0].email_normalized)}(으)로 보냈어요. 그 이메일로 로그인해 주세요.`;
    }
    const sites = await admin.from("menu_sites").select("id, name, user_id").in("id", rows.map(row => row.menu_site_id));
    if (sites.error) return null;
    const owned = (sites.data ?? []).filter(site => site.user_id === userId);
    if (owned.length) {
      return `${owned.map(site => site.name).join(", ")}은(는) 이 계정이 사장인 메뉴판이라 직원으로 들어갈 수 없어요. 직원으로 쓸 다른 계정으로 초대받아 주세요.`;
    }
    const inviter = new Map(rows.map(row => [row.menu_site_id, row.invited_by]));
    const moved = (sites.data ?? []).filter(site => site.user_id !== inviter.get(site.id));
    if (moved.length) {
      return `${moved.map(site => site.name).join(", ")}의 사장 계정이 초대한 뒤에 바뀌어 이 초대는 쓸 수 없어요. 지금 사장님께 다시 초대해 달라고 해 주세요.`;
    }
    return null;
  } catch (error) {
    console.error("[staff-invitation] refusal lookup failed", error instanceof Error ? error.message : error);
    return null;
  }
}

function maskEmail(value: string) {
  const [local, domain] = value.split("@");
  if (!domain) return value;
  const shown = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  return `${shown}${"•".repeat(Math.max(1, local.length - shown.length))}@${domain}`;
}
