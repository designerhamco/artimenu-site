import type { MenuPageData } from "./menu-page-data";

/** One example sale (10% off, an hour left) for previews whose sample menu has none. */
export function buildPreviewTimeSale(data: MenuPageData, sample: MenuPageData["items"][number], badgeBackgroundColor: string): MenuPageData["timeSales"][number] {
  const options = data.priceOptions.filter(option => option.menu_item_id === sample.id && option.visible !== false && option.price && !option.price_label);
  const column = sample.priceColumnValues[0];
  const targets = options.length ? options.map(option => ({ priceColumnId: option.id, price: option.price! })) : [{ priceColumnId: column?.priceColumnId ?? null, price: column?.price ?? sample.price ?? 0 }];
  return {
    id: "catalog-preview-sale", name: "TIME SALE", scheduleType: "once", startsAt: new Date(data.initialNowMs - 1000).toISOString(), endsAt: new Date(data.initialNowMs + 3600000).toISOString(), dailyStartTime: null, dailyEndTime: null, timezone: "Asia/Seoul", timeDisplayMode: "countdown", displayText: null, badgeText: "TIME SALE", badgeBackgroundColor,
    items: targets.map(({ priceColumnId, price }, index) => ({ id: `catalog-preview-sale-item${index || ""}`, menuItemId: sample.id, priceColumnId, salePrice: Math.round(price * 0.9 / 100) * 100, salePriceLabel: null, visible: true })),
  };
}
