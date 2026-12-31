import { DEFAULT_MENU_PAGE_DISPLAY_SETTINGS, DEFAULT_PROMOTION_PAGE_DISPLAY_SETTINGS, serializeMenuPageDisplaySettings } from "../display-page-settings";
import type { DefaultDesignReview } from "../menu-design-policy";
import { getNeutralDesignAppearance } from "../menu-design-mutation";
import type { MenuPageData } from "../menu-page-data";
import { getTemplateMenuAppearance } from "../menu-appearance";
import { getDisplayStandardPages } from "../display-standard-sample";
import { STARTER_PHOTO_PLACEHOLDER } from "../starter-sample-photos";
import { buildDisplayMenuAPreviewData, type DisplayMenuAQaCase, DISPLAY_STARTER_COUNTDOWN_MINUTES } from "./display-menu-a";

const COVER_IMAGE = "/placeholders/starter/default-cover.svg";
const CHIP_COLOR = "#191C1B";

export function buildDisplayStandardPreviewData(design: DefaultDesignReview, qaCase: DisplayMenuAQaCase | null = null): MenuPageData {
  const base = buildDisplayMenuAPreviewData(qaCase);
  const siteId = `template-preview-${design.id}`;
  const album = design.itemLayout === "album";
  const pageSettings = { ...base.pageSettings, design: { appearance: getTemplateMenuAppearance("display_menu_a", design.id) } } as MenuPageData["pageSettings"];
  const menuSite: MenuPageData["menuSite"] = {
    ...base.menuSite, id: siteId, name: "ARTIMENU", restaurant_name: "ARTIMENU", business_name: "ARTIMENU", restaurant_category: "음식점", restaurant_type: "restaurant",
    slug: `preview-${design.id}`, brand_color: CHIP_COLOR, brand_description: null, page_settings: pageSettings,
    settings: { ...getNeutralDesignAppearance(), menu_design_id: design.id } as MenuPageData["menuSite"]["settings"],
  };
  // Layout checks reuse the 썸머블루 quantity cases with this design's look.
  if (qaCase) return { ...base, menuSite, pageSettings, items: base.items.map((item) => ({ ...item, image_url: album ? STARTER_PHOTO_PLACEHOLDER : null })) };
  const pages: MenuPageData["pages"] = [], categories: MenuPageData["categories"] = [], items: MenuPageData["items"] = [];
  const itemIdByKey = new Map<string, string>();

  getDisplayStandardPages(album).forEach((page, pageIndex) => {
    const pageId = `${siteId}-page-${pageIndex}`;
    pages.push({
      ...base.pages[0], id: pageId, title: page.title, sort_order: pageIndex,
      display_settings: serializeMenuPageDisplaySettings(page.type === "promotion"
        ? { ...DEFAULT_PROMOTION_PAGE_DISPLAY_SETTINGS, promotion: { ...DEFAULT_PROMOTION_PAGE_DISPLAY_SETTINGS.promotion, mediaUrl: COVER_IMAGE } }
        : page.type === "split"
          ? { ...DEFAULT_MENU_PAGE_DISPLAY_SETTINGS, menuLayoutType: "split_image_menu", splitImage: { ...DEFAULT_MENU_PAGE_DISPLAY_SETTINGS.splitImage, url: COVER_IMAGE } }
          : DEFAULT_MENU_PAGE_DISPLAY_SETTINGS),
    });
    page.categories.forEach((category, categoryIndex) => {
      const categoryId = `${siteId}-category-${pageIndex}-${categoryIndex}`;
      const columnId = (key: string) => `${categoryId}-price-column-${key}`;
      categories.push({
        ...base.categories[0], id: categoryId, menu_page_id: pageId, name: category.name, sort_order: categoryIndex + 1,
        priceColumns: (category.price_columns ?? []).map((column, index) => ({ id: columnId(column.key), categoryId, key: column.key, label: column.label, sortOrder: index + 1, visible: true })),
      });
      category.items.forEach((item, itemIndex) => {
        const id = `${siteId}-item-${pageIndex}-${categoryIndex}-${itemIndex}`;
        if (item.key && !itemIdByKey.has(item.key)) itemIdByKey.set(item.key, id);
        const badge = item.badge_label ?? null;
        items.push({
          ...base.items[0], id, category_id: categoryId, name: item.name, set_name: item.set_name ?? null, price: item.price ?? null, price_label: null,
          image_url: album ? item.image_url ?? null : null, badge, badge_label: badge, recommended: false, is_best: false, is_sold_out: false, sort_order: itemIndex + 1,
          priceColumnValues: (item.price_column_values ?? []).map((value) => ({ id: `${id}-value-${value.key}`, priceColumnId: columnId(value.key), price: value.price ?? null, priceLabel: null, visible: true })),
        });
      });
    });
  });

  const sale = (key: string, name: string, itemKey: string, salePrice: number, countdown: boolean): MenuPageData["timeSales"][number] => ({
    ...base.timeSales[0], id: `${siteId}-time-sale-${key}`, name: `${name} 특별가`, badgeText: "특별가", badgeBackgroundColor: CHIP_COLOR,
    timeDisplayMode: countdown ? "countdown" : "message", displayText: countdown ? null : "매일 오전 11시부터 오후 2시까지",
    ...(countdown ? { startsAt: new Date(base.initialNowMs).toISOString(), endsAt: new Date(base.initialNowMs + DISPLAY_STARTER_COUNTDOWN_MINUTES * 60_000).toISOString() } : {}),
    items: [{ id: `${siteId}-time-sale-${key}-target`, menuItemId: itemIdByKey.get(itemKey)!, priceColumnId: null, salePrice, salePriceLabel: null, visible: true }],
  });

  return {
    ...base,
    menuSite, pageSettings, pages, categories, items,
    timeSales: [sale("salad", "그린 샐러드", "green-salad", 5000, false), sale("brownie", "초콜릿 브라우니", "chocolate-brownie", 4000, true)],
  };
}
