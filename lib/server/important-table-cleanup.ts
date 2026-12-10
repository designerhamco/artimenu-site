import "server-only";

import { finishedImportantIds } from "@/lib/important-table";
import { createAdminClient } from "@/lib/supabase/admin";

type Db = ReturnType<typeof createAdminClient>;

/** Current orders (not cancelled; not served, or served but unpaid) shown on any of these points. */
export async function openOrdersOn(db: Db, menuSiteId: string, ids: string[]) {
  const list = ids.join(",");
  const result = await db.from("menu_customer_orders").select("menu_table_id, service_table_id")
    .eq("menu_site_id", menuSiteId).neq("status", "cancelled")
    .or("status.neq.served,payment_status.eq.unpaid")
    .or(`menu_table_id.in.(${list}),service_table_id.in.(${list})`)
    .limit(1000);
  if (result.error) throw result.error;
  return result.data ?? [];
}

/**
 * Lazily clears 중요 테이블 marks whose point has no current order left. Best effort: a failure only logs,
 * so reading the screens never breaks because of it.
 */
export async function clearFinishedImportantTables(menuSiteId: string) {
  try {
    const db = createAdminClient();
    const marked = await db.from("menu_tables").select("id").eq("menu_site_id", menuSiteId).not("important_at", "is", null);
    if (marked.error) throw marked.error;
    const ids = (marked.data ?? []).map(row => row.id);
    if (!ids.length) return;
    const done = finishedImportantIds(ids, await openOrdersOn(db, menuSiteId, ids));
    if (!done.length) return;
    const result = await db.from("menu_tables").update({ important_at: null, important_memo: null }).eq("menu_site_id", menuSiteId).in("id", done).not("important_at", "is", null);
    if (result.error) throw result.error;
  } catch (error) {
    console.error("important table cleanup failed", error);
  }
}
