/**
 * 직원 관리 list (2026-12-04): one person can work on several menus, each with its own role.
 * Rows of the same person are shown together, in the order the person first appears.
 */
export function groupStaffMemberships<T extends { user_id: string }>(memberships: readonly T[]): { userId: string; memberships: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const membership of memberships) {
    const rows = groups.get(membership.user_id);
    if (rows) rows.push(membership);
    else groups.set(membership.user_id, [membership]);
  }
  return [...groups].map(([userId, rows]) => ({ userId, memberships: rows }));
}
