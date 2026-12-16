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
