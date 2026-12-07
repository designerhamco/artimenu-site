import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import { resolvePermissionsForAccessRole, type MenuSitePermission } from "@/lib/menu-site-permissions";
import { STAFF_INVITATION_ROLE_LABELS } from "@/lib/staff-invitations";

export type MenuSiteStaffPerson = { userId: string; email: string | null; roleLabel: string; permissions: ReadonlySet<MenuSitePermission> };

/** Active staff per menu site (oldest first) with their e-mail from the accepted invitation, the role label and the
 *  effective permissions. Appearance only: a failed read returns an empty map, so the avatar stack simply hides. */
export async function loadMenuSiteStaff(supabase: SupabaseClient<Database>, menuSiteIds: readonly string[]): Promise<Map<string, MenuSiteStaffPerson[]>> {
  const people = new Map<string, MenuSiteStaffPerson[]>();
  if (!menuSiteIds.length) return people;
  const ids = [...menuSiteIds];
  const [members, invitations] = await Promise.all([
    supabase.from("menu_site_members").select("menu_site_id, user_id, role, permission_overrides, accepted_at").in("menu_site_id", ids).eq("status", "active"),
    supabase.from("menu_site_invitations").select("menu_site_id, accepted_by, email_normalized").in("menu_site_id", ids).eq("status", "accepted").not("accepted_by", "is", null),
  ]);
  if (members.error || !members.data) return people;
  const emails = new Map<string, string>();
  for (const invitation of invitations.error ? [] : invitations.data ?? []) {
    if (invitation.accepted_by) emails.set(`${invitation.menu_site_id}:${invitation.accepted_by}`, invitation.email_normalized);
  }
  const rows = [...members.data].sort((a, b) => (a.accepted_at ?? "").localeCompare(b.accepted_at ?? ""));
  for (const row of rows) {
    const list = people.get(row.menu_site_id) ?? [];
    list.push({
      userId: row.user_id,
      email: emails.get(`${row.menu_site_id}:${row.user_id}`) ?? null,
      roleLabel: (STAFF_INVITATION_ROLE_LABELS as Record<string, string>)[row.role] ?? "직원",
      permissions: resolvePermissionsForAccessRole(row.role, row.permission_overrides),
    });
    people.set(row.menu_site_id, list);
  }
  return people;
}
