import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { isPrintDeviceId, printStationsOffline, PRINT_STATION_FORGET_MS } from "@/lib/print-station";
import { requireMenuSitePermission } from "@/lib/server/menu-site-access-service";

/**
 * 자동 인쇄 기기 (2026-12-14, migration 20261214160000_menu_print_stations.sql). Best effort everywhere: before the
 * migration is applied, or on any database error, nothing is recorded and no warning is shown.
 */

/** Called after the caller's access was already checked (the kitchen read in loadTakenOrdersAction). */
export async function touchPrintStation(menuSiteId: string, deviceId: unknown) {
  if (!isPrintDeviceId(deviceId)) return;
  try {
    await createAdminClient().from("menu_print_stations" as never)
      .upsert({ menu_site_id: menuSiteId, device_id: deviceId, last_seen_at: new Date().toISOString() } as never, { onConflict: "menu_site_id,device_id" });
  } catch { /* table missing or database unavailable */ }
}

/** Turning 자동 인쇄 off on a device: forget it, so the dashboard stops expecting it. */
export async function removePrintStation(menuSiteId: string, deviceId: unknown) {
  if (!isPrintDeviceId(deviceId)) return;
  try {
    await requireMenuSitePermission(menuSiteId, "order.read");
    await createAdminClient().from("menu_print_stations" as never).delete().eq("menu_site_id" as never, menuSiteId as never).eq("device_id" as never, deviceId as never);
  } catch { /* no access, table missing or database unavailable */ }
}

/** For the dashboard: whether every 자동 인쇄 device of the menu has gone quiet. The caller already read the menu. */
export async function loadPrintStationStatus(menuSiteId: string, now = Date.now()) {
  try {
    const since = new Date(now - PRINT_STATION_FORGET_MS).toISOString();
    const { data, error } = await createAdminClient().from("menu_print_stations" as never)
      .select("last_seen_at").eq("menu_site_id" as never, menuSiteId as never).gte("last_seen_at" as never, since as never);
    if (error || !data) return null;
    return printStationsOffline((data as { last_seen_at: string }[]).map(row => String(row.last_seen_at)), now);
  } catch {
    return null;
  }
}
