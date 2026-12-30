/**
 * What a customer screen may receive from menu_sites.
 *
 * The menu renderer gets only the settings it draws with (2026-12-30).
 * Add a key here only when a customer screen needs it. Never pass the whole settings object.
 */
export const CUSTOMER_MENU_SETTING_KEYS = [
  "advertisementPopup",
  "badge_styles",
  "enabled_locales",
  "footer_note",
  "footer_notice_1",
  "footer_notice_1_visible",
  "footer_notice_2",
  "footer_notice_2_visible",
  "footer_notice_3",
  "footer_notice_3_visible",
  "footer_sns_text",
  "locales",
  "logo_replaces_name",
  "menu_design_id",
  "price_display_mode",
  "typography",
] as const;

export function pickCustomerMenuSettings(settings: unknown): Record<string, unknown> {
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) return {};
  const source = settings as Record<string, unknown>;
  return Object.fromEntries(CUSTOMER_MENU_SETTING_KEYS.flatMap((key) => (source[key] === undefined ? [] : [[key, source[key]]])));
}

export function toCustomerMenuSite<T extends { settings: unknown; user_id: string }>(site: T): T {
  return { ...site, user_id: "", settings: pickCustomerMenuSettings(site.settings) };
}
