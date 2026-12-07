import { DESIGN_MENU_FOCUS_POLICY } from "@/lib/product-focus-policy";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * 대기번호 is open to every store (2026-12-07, user: Basic, Dining and Display alike). The old
 * `PICKUP_QUEUE_ENABLED` / `PICKUP_QUEUE_ALLOWED_SITE_IDS` pilot gate is no longer read; the product flag
 * `DESIGN_MENU_FOCUS_POLICY.pickupQueue` stays the one switch that can close it again.
 */
export function isPickupQueueRuntimeEnabledForSite(menuSiteId: string) {
  return DESIGN_MENU_FOCUS_POLICY.pickupQueue && UUID_PATTERN.test(menuSiteId);
}

export function isPickupQueueTemplate(templateKey: string | null | undefined) {
  return DESIGN_MENU_FOCUS_POLICY.pickupQueue
    && (templateKey?.trim().toLowerCase().startsWith("display_") ?? false);
}
