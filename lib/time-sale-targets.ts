import type { PublicMenuCategory, PublicMenuItem, PublicMenuItemPriceOption, PublicMenuTimeSale } from "@/components/menu-templates/types";
import { isMenuTimeSaleActive } from "@/lib/menu-time-sale-display";

const isPrice = (price: number | null | undefined): price is number => typeof price === "number" && Number.isFinite(price) && price > 0;

/**
 * A sale target names one price of a menu. In app code `priceColumnId` carries either a Basic price column or a
 * Dining price option (R / L, Glass / Bottle); the database keeps them apart as price_column_id and price_option_id.
 */
export function getTimeSaleTargetPriceId(row: { price_column_id: string | null; price_option_id?: string | null }) {
  return row.price_column_id ?? row.price_option_id ?? null;
}

/** The prices of each menu a sale may lower: null is the single price, the rest are price column or option ids. */
export function getTimeSaleTargetIds({ items, priceOptions, categories, dining }: {
  items: readonly Pick<PublicMenuItem, "id" | "category_id" | "price" | "price_label" | "price_visible" | "priceColumnValues">[];
  priceOptions: readonly Pick<PublicMenuItemPriceOption, "id" | "menu_item_id" | "price" | "price_label" | "visible">[];
  categories: readonly Pick<PublicMenuCategory, "id" | "course_price" | "course_price_label">[];
  dining: boolean;
}) {
  // Menus inside a priced 코스 are ordered through the course price, so they carry no sale of their own.
  const pricedCourseIds = new Set(dining ? categories.filter(category => category.course_price != null || category.course_price_label?.trim()).map(category => category.id) : []);
  const optionsByItem = new Map<string, (typeof priceOptions)[number][]>();
  for (const option of priceOptions) optionsByItem.set(option.menu_item_id, [...(optionsByItem.get(option.menu_item_id) ?? []), option]);

  const targets = new Map<string, Set<string | null>>();
  for (const item of items) {
    if (item.price_visible === false || pricedCourseIds.has(item.category_id ?? "")) continue;
    const ids = new Set<string | null>(item.priceColumnValues.filter(value => value.visible !== false && isPrice(value.price)).map(value => value.priceColumnId));
    const options = optionsByItem.get(item.id) ?? [];
    if (ids.size === 0 && options.length > 0) {
      // An option with its own words ("시가") shows those words, so there is no number to strike through.
      if (dining) for (const option of options) if (option.visible !== false && isPrice(option.price) && !option.price_label?.trim()) ids.add(option.id);
    } else if (ids.size === 0 && isPrice(item.price) && !(dining && item.price_label?.trim())) ids.add(null);
    if (ids.size > 0) targets.set(item.id, ids);
  }
  return targets;
}

/** The sale that lowers one price right now. The first sale wins, in the same order the order writer uses. */
export function findActiveTimeSale(timeSales: readonly PublicMenuTimeSale[], menuItemId: string, priceId: string | null, regularPrice: number | null | undefined, nowMs: number) {
  if (!isPrice(regularPrice)) return null;
  for (const sale of timeSales) {
    const target = sale.items.find(item => item.menuItemId === menuItemId && item.priceColumnId === priceId && item.visible !== false && isPrice(item.salePrice) && item.salePrice < regularPrice);
    if (target?.salePrice && isMenuTimeSaleActive(sale, nowMs)) return { sale, salePrice: target.salePrice };
  }
  return null;
}
