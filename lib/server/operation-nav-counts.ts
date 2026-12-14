import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { readMenuOrderSettings } from "@/lib/menu-order-settings";
import { koreanDate } from "@/lib/order-history-query";

export type OperationNavCounts = Partial<Record<"orders" | "calls" | "kitchen" | "pickup", number>>;

/**
 * Numbers beside the store-operations menu (renewal C top bar): 주문 = new orders nobody has taken yet (접수 전 when the
 * counter accepts by hand), 호출 = calls still waiting, 주방 = orders the kitchen has to make (조리 전 + 조리 중),
 * 대기번호 = today's numbers not picked up yet. Only for features the person may open (the caller passes `access`,
 * already permission-checked). Look only: a failed count shows no number, never an error.
 */
export async function loadOperationNavCounts(menuSiteId: string, access: { orders: boolean; calls: boolean; pickup: boolean }): Promise<OperationNavCounts> {
  const counts: OperationNavCounts = {};
  try {
    const supabase = createAdminClient();
    const orders = () => supabase.from("menu_customer_orders").select("id", { count: "exact", head: true }).eq("menu_site_id", menuSiteId);
    const jobs: Array<PromiseLike<void>> = [];
    if (access.orders) {
      const site = await supabase.from("menu_sites").select("settings").eq("id", menuSiteId).maybeSingle();
      const autoAccept = readMenuOrderSettings(site.data?.settings).autoAccept !== false;
      // 자동 접수 off: only customer orders wait at the counter; staff-entered ones are already the kitchen's.
      const waiting = autoAccept ? orders().eq("status", "received") : orders().eq("status", "received").is("staff_created_by", null);
      const kitchen = autoAccept ? orders().in("status", ["received", "accepted", "cooking"])
        : orders().or("status.in.(accepted,cooking),and(status.eq.received,staff_created_by.not.is.null)");
      jobs.push(waiting.then(result => { if (!result.error && typeof result.count === "number") counts.orders = result.count; }));
      jobs.push(kitchen.then(result => { if (!result.error && typeof result.count === "number") counts.kitchen = result.count; }));
    }
    if (access.calls) jobs.push(supabase.from("menu_customer_calls").select("id", { count: "exact", head: true }).eq("menu_site_id", menuSiteId).eq("status", "pending")
      .then(result => { if (!result.error && typeof result.count === "number") counts.calls = result.count; }));
    if (access.pickup) jobs.push(supabase.from("menu_pickup_queue_entries").select("id", { count: "exact", head: true }).eq("menu_site_id", menuSiteId)
      .eq("business_date", koreanDate()).in("status", ["waiting", "ready"])
      .then(result => { if (!result.error && typeof result.count === "number") counts.pickup = result.count; }));
    await Promise.all(jobs);
  } catch { /* numbers are optional */ }
  return counts;
}

/**
 * 처리할 주문 for the 카운터 tab while 주문 이력 is open (2026-12-14 카운터 검토): the same rule as `isCurrentOrder`
 * (not cancelled; not served, or served but unpaid). Undefined when it cannot be read.
 */
export async function countCurrentOrders(menuSiteId: string): Promise<number | undefined> {
  try {
    const result = await createAdminClient().from("menu_customer_orders").select("id", { count: "exact", head: true })
      .eq("menu_site_id", menuSiteId).neq("status", "cancelled").or("status.neq.served,payment_status.eq.unpaid");
    return !result.error && typeof result.count === "number" ? result.count : undefined;
  } catch { return undefined; }
}
