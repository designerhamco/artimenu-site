/**
 * Template release dates (2026-12-06, user: show NEW on newly released templates).
 * Add one line `"<catalog design id>": "YYYY-MM-DD"` (Korean date) when a template goes on sale — the id is the
 * `data-catalog-design` value, e.g. `cafe_design_a` for REAL MATCHA, not the address name; the catalog card then
 * comes first in the list (on the same day the lower line comes first) and shows the orange NEW band for TEMPLATE_NEW_DAYS days and it disappears on its own. Templates released before this
 * list existed are not listed, so they never show NEW.
 */
export const TEMPLATE_RELEASE_DATES: Readonly<Record<string, string>> = {
  "restaurant_aonami_a": "2026-12-30",
  "restaurant_hanago_a": "2026-12-30",
  "fast_food_pauls_burger_a": "2026-12-30",
  "restaurant_gnq_a": "2026-12-30",
  "restaurant_toriclub_a": "2026-12-30",
  "restaurant_aged_hanwoo_a": "2026-12-30",
  "dining_saladia_a": "2026-12-30",
  "dining_suachu_a": "2026-12-30",
  "display-screen-album": "2026-12-30",
  "display-screen": "2026-12-30",
  "dining_artiplate_a": "2026-12-31",
  "dining_maison_hazel_a": "2026-12-31",
  "dining_wild_crust_a": "2026-12-31",
  "display_bakery_a": "2027-01-03",
  "display_burger_a": "2027-01-03",
};

export const TEMPLATE_NEW_DAYS = 30;

const DAY_MS = 86_400_000;

/** True from the release day (00:00 KST) until TEMPLATE_NEW_DAYS days later. Unknown or malformed dates are never new. */
export function isTemplateNew(designId: string, now: number = Date.now(), releases: Readonly<Record<string, string>> = TEMPLATE_RELEASE_DATES) {
  const date = releases[designId];
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const start = Date.parse(`${date}T00:00:00+09:00`);
  if (!Number.isFinite(start)) return false;
  return now >= start && now < start + TEMPLATE_NEW_DAYS * DAY_MS;
}
