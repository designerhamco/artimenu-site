import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

/**
 * 직원 이메일 (2026-12-16, user: "왜 담당 직원 선택할 때 직원이라고만 뜨는거야?"): a menu added with 메뉴판 추가 has
 * no accepted invitation, so the e-mail of that membership was unknown and screens showed "직원" or "직원 98e83f0a".
 * Read the account e-mail itself (service role) for the people still missing one. A failed read leaves them out.
 */
export async function loadAccountEmails(userIds: Iterable<string>): Promise<Map<string, string>> {
  const ids = [...new Set(userIds)].slice(0, 100);
  const emails = new Map<string, string>();
  if (!ids.length) return emails;
  const admin = createAdminClient();
  await Promise.all(ids.map(async id => {
    try {
      const { data } = await admin.auth.admin.getUserById(id);
      const email = data.user?.email?.trim().toLowerCase();
      if (email) emails.set(id, email);
    } catch {
      // appearance only
    }
  }));
  return emails;
}
