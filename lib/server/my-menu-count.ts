import "server-only";

import { pickEntitlementBySite, resolveMenuCardSection } from "@/lib/menu-card-section";
import { getAccessibleStaffMenuSiteListForAuthenticatedActor } from "@/lib/server/menu-site-access-service";
import { createAdminClient } from "@/lib/supabase/admin";
import type { createClient } from "@/lib/supabase/server";

/**
 * The "내 메뉴판" number outside /mypage (직원 관리, the header account menu): 이용 중 + 복구 가능 + menus joined as staff,
 * by the same rule as the My Menu tab. null = could not be read, so the caller shows no number instead of a wrong one.
 */
export async function countMyMenus(supabase: Awaited<ReturnType<typeof createClient>>, userId: string, joinedMenuCount?: number): Promise<number | null> {
  try {
    const { data: sites, error } = await supabase.from("menu_sites").select("id, status, settings").eq("user_id", userId);
    if (error) return null;
    const ids = sites.map(site => site.id);
    const [entitlements, subscriptions, joined] = await Promise.all([
      ids.length ? supabase.from("service_entitlements")
        .select("menu_site_id, subscription_id, plan_type, status, access_expires_at, data_retention_until, deleted_scheduled_at").in("menu_site_id", ids) : { data: [], error: null },
      createAdminClient().from("business_subscriptions")
        .select("id, menu_site_id, plan_type, status, cancel_at_period_end, current_period_end, next_billing_at, renewal_grace_ends_at")
        .eq("user_id", userId).order("created_at", { ascending: false }),
      joinedMenuCount ?? getAccessibleStaffMenuSiteListForAuthenticatedActor({ supabase, actorUserId: userId, ownedMenuSiteIds: ids }).then(list => list.length),
    ]);
    if (entitlements.error || subscriptions.error) return null;
    const bySite = pickEntitlementBySite(entitlements.data);
    const own = sites.filter(site => resolveMenuCardSection({ site, entitlement: bySite.get(site.id), subscriptions: subscriptions.data }) !== "deleted");
    return own.length + joined;
  } catch {
    return null;
  }
}
