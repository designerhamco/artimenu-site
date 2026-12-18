import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { orderPointReceives } from "@/lib/order-point-policy";

export type ReceivingReadiness = { orders: boolean; calls: boolean };

/**
 * Per menu: does at least one active table/kiosk take orders / calls right now (customer QR switch, or the tablet
 * switch with a live tablet session)? Null when the read failed. Callers must have checked access already.
 */
export async function loadReceivingReadiness(menuSiteIds: readonly string[]): Promise<Map<string, ReceivingReadiness> | null> {
  const ids = [...new Set(menuSiteIds)];
  const result = new Map<string, ReceivingReadiness>(ids.map(id => [id, { orders: false, calls: false }]));
  if (!ids.length) return result;
  const db = createAdminClient();
  const [points, sessions] = await Promise.all([
    db.from("menu_tables").select("id,menu_site_id,point_kind,status,customer_order_enabled,customer_call_enabled,terminal_order_enabled,terminal_call_enabled")
      .in("menu_site_id", ids).eq("status", "active").neq("point_kind", "counter").limit(5000),
    db.from("table_visit_sessions").select("menu_table_id").in("menu_site_id", ids).eq("access_channel", "terminal")
      .is("revoked_at", null).gt("expires_at", new Date().toISOString()).limit(5000),
  ]);
  if (points.error || sessions.error) return null;
  const live = new Set((sessions.data ?? []).map(row => row.menu_table_id as string));
  for (const row of points.data ?? []) {
    const site = result.get(row.menu_site_id as string);
    if (!site) continue;
    site.orders ||= orderPointReceives(row, live.has(row.id as string), "orders");
    site.calls ||= orderPointReceives(row, live.has(row.id as string), "calls");
  }
  return result;
}
