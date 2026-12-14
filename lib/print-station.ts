/**
 * 자동 인쇄 기기 (2026-12-14): each browser with 주문이 접수되면 자동 인쇄 on reports itself while a store-operations
 * page is open, and the dashboard warns when every such device has gone quiet. A device id is random per browser.
 */
export const PRINT_STATION_STALE_MS = 2 * 60_000;
/** A device not seen for a day is forgotten, so a retired computer stops warning by itself. */
export const PRINT_STATION_FORGET_MS = 24 * 60 * 60_000;
export const PRINT_DEVICE_KEY = "artimenu:print-device";

export function isPrintDeviceId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(value);
}

/** The warning: some device printed within the last day, and none of them reported in the last two minutes. */
export function printStationsOffline(lastSeen: readonly string[], now: number): { offline: boolean; minutes: number } {
  const recent = lastSeen.map(value => Date.parse(value)).filter(at => Number.isFinite(at) && now - at < PRINT_STATION_FORGET_MS);
  if (!recent.length) return { offline: false, minutes: 0 };
  const latest = Math.max(...recent);
  return { offline: now - latest >= PRINT_STATION_STALE_MS, minutes: Math.max(0, Math.floor((now - latest) / 60_000)) };
}
