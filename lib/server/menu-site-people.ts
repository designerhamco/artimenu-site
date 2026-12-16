import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import { resolvePermissionsForAccessRole, type MenuSitePermission } from "@/lib/menu-site-permissions";
import { STAFF_INVITATION_ROLE_LABELS } from "@/lib/staff-invitations";
import { resolveStaffDisplayName } from "@/lib/staff-nickname";
import { loadAccountEmails } from "@/lib/server/staff-emails";

export type MenuSiteStaffPerson = { userId: string; name: string | null; email: string | null; role: string; roleLabel: string; permissions: ReadonlySet<MenuSitePermission> };

/** Active staff per menu site (oldest first) with their e-mail from the accepted invitation, the role label and the
 *  effective permissions. Appearance only: a failed read returns an empty map, so the avatar stack simply hides. */
export async function loadMenuSiteStaff(supabase: SupabaseClient<Database>, menuSiteIds: readonly string[]): Promise<Map<string, MenuSiteStaffPerson[]>> {
  const people = new Map<string, MenuSiteStaffPerson[]>();
  if (!menuSiteIds.length) return people;
  const ids = [...menuSiteIds];
  const [members, invitations] = await Promise.all([
    supabase.from("menu_site_members").select("menu_site_id, user_id, role, display_name, permission_overrides, accepted_at").in("menu_site_id", ids).eq("status", "active"),
    supabase.from("menu_site_invitations").select("menu_site_id, accepted_by, email_normalized, display_name").in("menu_site_id", ids).eq("status", "accepted").not("accepted_by", "is", null),
  ]);
  if (members.error || !members.data) return people;
  const emails = new Map<string, string>();
  const invitedNames = new Map<string, string>();
  for (const invitation of invitations.error ? [] : invitations.data ?? []) {
    if (!invitation.accepted_by) continue;
    emails.set(`${invitation.menu_site_id}:${invitation.accepted_by}`, invitation.email_normalized);
    if (invitation.display_name) invitedNames.set(invitation.accepted_by, invitation.display_name);
  }
  // 직원 별명 (2026-12-07): the owner names a person once for all menus, so any membership's name counts.
  const memberNames = new Map<string, string>();
  for (const row of members.data) if (row.display_name && !memberNames.has(row.user_id)) memberNames.set(row.user_id, row.display_name);
  // One e-mail per person: any accepted invitation, else the account itself (메뉴판 추가 leaves no invitation).
  const emailByUser = new Map<string, string>();
  for (const [key, email] of emails) { const userId = key.slice(key.indexOf(":") + 1); if (!emailByUser.has(userId)) emailByUser.set(userId, email); }
  const missing = members.data.map(row => row.user_id).filter(id => !emailByUser.has(id));
  if (missing.length) for (const [id, email] of await loadAccountEmails(missing)) emailByUser.set(id, email);
  // 직원 이름 (2026-12-16, user: "왜 햄빵이로 안나오지"): a menu added with 메뉴판 추가 has no invitation of its own,
  // so also read the person's nickname and invited name on the owner's other menus.
  const unnamed = [...new Set(members.data.map(row => row.user_id))].filter(id => !memberNames.has(id) && !invitedNames.has(id));
  if (unnamed.length) {
    const owners = await supabase.from("menu_sites").select("user_id").in("id", ids);
    const ownerIds = [...new Set((owners.data ?? []).map(site => site.user_id))];
    const ownerSites = ownerIds.length ? await supabase.from("menu_sites").select("id").in("user_id", ownerIds) : null;
    const siteIds = (ownerSites?.data ?? []).map(site => site.id);
    if (siteIds.length) {
      const [otherMembers, otherInvites] = await Promise.all([
        supabase.from("menu_site_members").select("user_id, display_name").in("user_id", unnamed).in("menu_site_id", siteIds).not("display_name", "is", null),
        supabase.from("menu_site_invitations").select("accepted_by, display_name").in("accepted_by", unnamed).in("menu_site_id", siteIds).eq("status", "accepted").not("display_name", "is", null),
      ]);
      for (const row of otherMembers.data ?? []) if (row.display_name && !memberNames.has(row.user_id)) memberNames.set(row.user_id, row.display_name);
      for (const row of otherInvites.data ?? []) if (row.accepted_by && row.display_name && !invitedNames.has(row.accepted_by)) invitedNames.set(row.accepted_by, row.display_name);
    }
  }
  const rows = [...members.data].sort((a, b) => (a.accepted_at ?? "").localeCompare(b.accepted_at ?? ""));
  for (const row of rows) {
    const list = people.get(row.menu_site_id) ?? [];
    list.push({
      userId: row.user_id,
      name: resolveStaffDisplayName(memberNames.get(row.user_id), invitedNames.get(row.user_id)),
      email: emails.get(`${row.menu_site_id}:${row.user_id}`) ?? emailByUser.get(row.user_id) ?? null,
      role: row.role,
      roleLabel: (STAFF_INVITATION_ROLE_LABELS as Record<string, string>)[row.role] ?? "직원",
      permissions: resolvePermissionsForAccessRole(row.role, row.permission_overrides),
    });
    people.set(row.menu_site_id, list);
  }
  return people;
}
