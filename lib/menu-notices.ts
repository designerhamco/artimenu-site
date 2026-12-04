type NoticeSource = {
  settings?: unknown;
  opening_hours?: string | null;
  restaurant_address?: string | null;
};

export const MENU_NOTICE_KEYS = ["footer_notice_1", "footer_notice_2", "footer_notice_3"] as const;
export type MenuNoticeKey = (typeof MENU_NOTICE_KEYS)[number];

/** Settings key of the 사용 switch for one notice (2026-12-04). */
export function getMenuNoticeVisibleKey(key: MenuNoticeKey) {
  return `${key}_visible` as const;
}

function getSettingsRecord(settings: unknown) {
  return settings && typeof settings === "object" && !Array.isArray(settings) ? settings as Record<string, unknown> : {};
}

/** Notice copy as the editor shows it: an explicit field wins, legacy contact fields apply only when it is absent. */
export function getMenuNoticeTexts(site: NoticeSource): [string, string, string] {
  const settings = getSettingsRecord(site.settings);
  const text = (key: string) => typeof settings[key] === "string" ? settings[key].trim() : "";
  const own = (key: string) => Object.prototype.hasOwnProperty.call(settings, key);
  return [
    own("footer_notice_1") ? text("footer_notice_1") : site.opening_hours?.trim() ?? "",
    own("footer_notice_2") ? text("footer_notice_2") : site.restaurant_address?.trim() ?? "",
    own("footer_notice_3") ? text("footer_notice_3") : text("footer_sns_text") || text("footer_note"),
  ];
}

/**
 * Whether a notice is switched on. A saved switch wins; menus saved before the switch existed count a notice
 * with copy as on and an empty one as off, so nothing changes for customers until the owner saves a switch.
 */
export function isMenuNoticeVisible(settings: unknown, key: MenuNoticeKey, text: string | null | undefined) {
  const saved = getSettingsRecord(settings)[getMenuNoticeVisibleKey(key)];
  return typeof saved === "boolean" ? saved : Boolean(text?.trim());
}

/**
 * Customer-facing settings: a notice switched off is passed on as an explicit empty field, so every renderer
 * (and its legacy contact fallback) leaves it out. The stored copy itself is never changed.
 */
export function hideSwitchedOffMenuNotices<T extends NoticeSource>(site: T): T {
  const settings = getSettingsRecord(site.settings);
  const hidden = MENU_NOTICE_KEYS.filter((key) => settings[getMenuNoticeVisibleKey(key)] === false);
  if (hidden.length === 0) return site;
  const next: Record<string, unknown> = { ...settings };
  for (const key of hidden) next[key] = "";
  return { ...site, settings: next } as T;
}

/** Explicit empty fields stay empty; legacy contact fallbacks apply only when absent. */
export function getMenuNoticeRows(site: NoticeSource): string[] {
  return getMenuNoticeTexts(hideSwitchedOffMenuNotices(site)).filter(Boolean);
}
