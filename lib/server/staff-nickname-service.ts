import "server-only";

import { normalizeStaffNickname } from "@/lib/staff-nickname";
import { createAdminClient } from "@/lib/supabase/admin";

export class StaffNicknameError extends Error {
  constructor(
    public readonly code: "NOT_FOUND" | "UPDATE_FAILED",
    message: string,
  ) {
    super(message);
    this.name = "StaffNicknameError";
  }
}

export type StaffNicknameTarget = { kind: "member"; userId: string } | { kind: "invitation"; inviteBatchId: string };

/**
 * Saves the owner's nickname for one staff person on every menu the owner has (or for every row of one pending
 * invitation). Only rows on menus owned by `actorUserId` are touched, so another owner's staff can never be renamed.
 */
export async function updateStaffNickname({ actorUserId, target, nickname }: {
  actorUserId: string;
  target: StaffNicknameTarget;
  nickname: unknown;
}) {
  const displayName = normalizeStaffNickname(nickname);
  const targetId = target.kind === "member" ? target.userId.trim() : target.inviteBatchId.trim();
  if (!actorUserId || !/^[0-9a-f-]{36}$/i.test(targetId)) throw new StaffNicknameError("NOT_FOUND", "직원을 찾을 수 없어요.");

  const admin = createAdminClient();
  const { data: menuSites, error: menuSitesError } = await admin.from("menu_sites").select("id").eq("user_id", actorUserId);
  if (menuSitesError) throw new StaffNicknameError("UPDATE_FAILED", "별명을 저장하지 못했어요.");
  const menuSiteIds = (menuSites ?? []).map(({ id }) => id);
  if (!menuSiteIds.length) throw new StaffNicknameError("NOT_FOUND", "직원을 찾을 수 없어요.");

  const { data, error } = target.kind === "member"
    ? await admin.from("menu_site_members").update({ display_name: displayName })
      .eq("user_id", targetId).eq("status", "active").in("menu_site_id", menuSiteIds).select("id")
    : await admin.from("menu_site_invitations").update({ display_name: displayName })
      .eq("invite_batch_id", targetId).eq("status", "pending").in("menu_site_id", menuSiteIds).select("id");
  if (error) throw new StaffNicknameError("UPDATE_FAILED", "별명을 저장하지 못했어요.");
  if (!data?.length) throw new StaffNicknameError("NOT_FOUND", "직원 상태가 바뀌었어요. 목록을 새로 확인해 주세요.");
  return { displayName, count: data.length };
}
