import type { MenuPageData } from "./menu-page-data";
import { getDesignStarterPhoto, getStarterSamplePhoto } from "./starter-sample-photos";

/** The capture run answers these addresses itself with posters made of the template's own photos. */
export const CAPTURE_AD_IMAGE = "/template-capture/ad-";

/** Whether the sample menu has a price per option; without one there is no 가격 옵션 screen to show. */
export const hasOptionPrices = (data: MenuPageData) => data.priceOptions.length > 0 || data.categories.some(category => category.priceColumns.length > 0);

/** The dish's own photo, also when the sample starts with its photos off; null when it has none. */
export function capturePhoto(templateKey: string, item: { name: string; image_url?: string | null } | undefined) {
  const url = !item ? null : item.image_url && !item.image_url.includes("placeholder") ? item.image_url : getDesignStarterPhoto(templateKey, item.name) ?? getStarterSamplePhoto(item.name);
  return url?.includes("placeholder") ? null : url;
}

/**
 * Used only by `npm run capture:template-details` (the server runs with TEMPLATE_CAPTURE=1, never in production):
 * brings the part to photograph to the front of the template's own menu. It never changes names, prices or photos.
 */
export function prepareTemplateCapture(data: MenuPageData, query: Record<string, string | string[] | undefined>): MenuPageData {
  const photo = (item?: MenuPageData["items"][number]) => capturePhoto(data.menuSite.template_key ?? "", item);
  const settings = { ...(data.menuSite.settings as Record<string, unknown> | null) };
  if (query.popupPreview === "on") settings.advertisementPopup = { enabled: true, images: [1, 2, 3].map(n => ({ imageUrl: `${CAPTURE_AD_IMAGE}${n}.jpg`, imagePath: null })) };

  const onSale = new Set(data.timeSales.flatMap(sale => sale.items.map(item => item.menuItemId)));
  const wanted = (category: MenuPageData["categories"][number]) => query.capture === "prices" ? Boolean(category.priceColumns?.length)
    : query.capture === "sale" && data.items.some(item => item.category_id === category.id && onSale.has(item.id));
  const categories = [...data.categories.filter(wanted), ...data.categories.filter(category => !wanted(category))].map((category, index) => ({ ...category, sort_order: index }));

  let widgets = data.widgets;
  const page = data.pages[0];
  if (query.capture === "widget" && page) {
    const own = data.widgets?.find(widget => widget.imageUrl && !widget.imageUrl.includes("placeholder"));
    const item = data.items.filter(photo)[2];
    const first = Math.min(...categories.filter(category => category.menu_page_id === page.id).map(category => category.sort_order));
    const shown = own ?? (item ? { ...data.widgets?.[0], id: "capture-widget", menuSiteId: data.menuSite.id, type: "image_text" as const, title: `이번 달 추천, ${item.name}`, description: item.description || "이번 달에 꼭 드셔 보세요.",
      imageUrl: photo(item), imagePath: null, visible: true, settings: { schemaVersion: 1, placement: "flow", textAlign: "left", aspectRatio: "3:1", objectFit: "cover", objectPosition: "center", altText: "" } } : undefined);
    if (shown) widgets = [{ ...shown, menuPageId: page.id, sortOrder: query.captureTop ? first - 1 : first }] as unknown as typeof widgets;
  }
  // Standard designs start with neutral pictures: show the dishes of the sample menu instead.
  const featuredSlides = data.featuredSlides?.map((slide, index) => slide.imageUrl.includes("placeholder") ? { ...slide, imageUrl: photo(data.items.find(item => item.id === slide.featuredItemId)) ?? photo(data.items[index]) ?? slide.imageUrl } : slide);
  const dish = data.items.map(photo).filter(Boolean)[1];
  const pages = dish ? data.pages.map(entry => ({ ...entry, display_settings: JSON.parse(JSON.stringify(entry.display_settings ?? null).replace(/"\/placeholders\/[^"]+"/g, JSON.stringify(dish))) as typeof entry.display_settings })) : data.pages;
  return { ...data, pages, categories, featuredSlides, widgets, menuSite: { ...data.menuSite, settings: settings as typeof data.menuSite.settings } };
}
