import "server-only";

import { STAFF_INVITATION_ROLE_LABELS, STAFF_SELECTABLE_ROLES } from "@/lib/staff-invitations";
import type { MenuSiteMemberRole } from "@/lib/menu-site-permissions";
import { createInAppNotificationOnce } from "@/lib/server/in-app-notification-service";
import { createAdminClient } from "@/lib/supabase/admin";

/*
 * 메뉴판 추가 (2026-12-16, canvas StaffAddMenu; user: "추천대로 만들기"): a person who already works on one of the
 * owner's menus can be put on more of the owner's menus at once, with one role, without a new invitation e-mail.
 * They already accepted this owner once, so the rows are created directly and the person gets an in-app notice.
 * Checks here: every menu belongs to the owner and is not archived, the person is active staff on at least one other
 * menu of the same owner, and is not already active on a chosen menu. Pending invitations of that person's e-mail on
 * those menus are withdrawn so they cannot be accepted twice.
 */

export class StaffAddMenuError extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message);
    this.name = "StaffAddMenuError";
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isStaffAddRole(value: unknown): value is MenuSiteMemberRole {
  return typeof value === "string" && (STAFF_SELECTABLE_ROLES as readonly string[]).includes(value);
}

export async function addStaffMemberToMenus({ actorUserId, staffUserId, menuSiteIds, role }: {
  actorUserId: string;
  staffUserId: string;
  menuSiteIds: string[];
  role: string;
}) {
  if (!isStaffAddRole(role)) throw new StaffAddMenuError("올바른 직원 역할을 골라 주세요.");
  const ids = [...new Set(menuSiteIds.map(value => value.trim()).filter(Boolean))];
  if (!UUID.test(actorUserId) || !UUID.test(staffUserId) || staffUserId === actorUserId) throw new StaffAddMenuError("직원을 찾을 수 없어요.", 404);
  if (!ids.length) throw new StaffAddMenuError("추가할 메뉴판을 골라 주세요.");
  if (ids.length > 50 || !ids.every(id => UUID.test(id))) throw new StaffAddMenuError("메뉴판을 다시 골라 주세요.");

  const admin = createAdminClient();
  const sites = await admin.from("menu_sites").select("id, name").eq("user_id", actorUserId).neq("status", "archived");
  if (sites.error) throw new StaffAddMenuError("메뉴판을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  const owned = new Map((sites.data ?? []).map(site => [site.id as string, site.name as string]));
  if (!ids.every(id => owned.has(id))) throw new StaffAddMenuError("직원을 추가할 수 있는 메뉴판이 아니에요.", 403);

  const memberships = await admin.from("menu_site_members").select("menu_site_id, status, display_name")
    .eq("user_id", staffUserId).in("menu_site_id", [...owned.keys()]);
  if (memberships.error) throw new StaffAddMenuError("직원 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  const active = (memberships.data ?? []).filter(row => row.status === "active");
  if (!active.length) throw new StaffAddMenuError("이미 함께 일하는 직원만 메일 없이 추가할 수 있어요. 새 직원은 초대해 주세요.", 403);
  const already = ids.filter(id => active.some(row => row.menu_site_id === id));
  if (already.length) throw new StaffAddMenuError(`${already.map(id => owned.get(id)).join(", ")}에는 이미 함께하고 있어요.`, 409);
  // The person's name: the owner's nickname on any menu, else the name typed when they were invited (2026-12-16).
  let nickname = active.map(row => row.display_name).find(Boolean) ?? null;
  if (!nickname) {
    const invited = await admin.from("menu_site_invitations").select("display_name, accepted_at")
      .eq("accepted_by", staffUserId).in("menu_site_id", [...owned.keys()]).not("display_name", "is", null)
      .order("accepted_at", { ascending: false }).limit(1);
    nickname = invited.data?.[0]?.display_name ?? null;
  }

  const now = new Date().toISOString();
  const upserted = await admin.from("menu_site_members").upsert(ids.map(id => ({
    menu_site_id: id,
    user_id: staffUserId,
    role,
    status: "active",
    invited_by: actorUserId,
    accepted_at: now,
    revoked_at: null,
    permission_overrides: { allow: [], deny: [] },
    display_name: nickname,
    updated_at: now,
  })), { onConflict: "menu_site_id,user_id" }).select("id, menu_site_id");
  if (upserted.error) throw new StaffAddMenuError("메뉴판을 추가하지 못했어요. 잠시 후 다시 시도해 주세요.", 500);

  const rows = upserted.data ?? [];
  const audit = await admin.from("menu_site_audit_logs").insert(rows.map(row => ({
    menu_site_id: row.menu_site_id,
    actor_user_id: actorUserId,
    actor_role: "owner",
    action: "staff.member_added",
    target_type: "menu_site_member",
    target_id: row.id,
    metadata: { role, staff_user_id: staffUserId, via: "add_menu" },
  })));
  if (audit.error) console.error("[staff-add-menu] audit insert failed", audit.error.message);

  // Pending invitations of the same person on these menus would only fail later; withdraw them.
  try {
    const staff = await admin.auth.admin.getUserById(staffUserId);
    const email = staff.data.user?.email?.trim().toLowerCase();
    if (email) {
      await admin.from("menu_site_invitations").update({ status: "revoked", revoked_at: now, updated_at: now })
        .eq("email_normalized", email).eq("status", "pending").in("menu_site_id", ids);
    }
  } catch (error) {
    console.error("[staff-add-menu] pending invitation cleanup failed", error instanceof Error ? error.message : error);
  }

  const names = ids.map(id => owned.get(id) ?? "메뉴판");
  const roleLabel = STAFF_INVITATION_ROLE_LABELS[role];
  const notice = await createInAppNotificationOnce({
    userId: staffUserId,
    eventType: "security_notice",
    title: "메뉴판에 추가됐어요",
    message: `${names.join(" · ")}에 ${roleLabel}(으)로 함께해요.`,
    href: "/mypage?tab=menus",
    periodKey: `staff-added:${rows.map(row => row.id).sort().join(",")}:${now}`,
    metadata: { menu_site_ids: ids, role },
  }).catch(error => ({ ok: false as const, error: error instanceof Error ? error.message : "notice failed" }));
  if (!notice.ok) console.error("[staff-add-menu] notice failed", "error" in notice ? notice.error : "");

  return { count: rows.length, names };
}
