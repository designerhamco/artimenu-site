import { normalizeMenuPageDisplaySettings } from "./display-page-settings";
import type { MenuPageData } from "./menu-page-data";
import type { MenuOrderCustomization } from "./menu-order-customization";
import type { MenuWidgetDraft } from "./menu-widgets";
import { createInitialMenuWidgetEditorDraft, type MenuEditorContentBlockDraftsByPageId } from "./menu-widget-editor-draft";

/**
 * What the Dining and Display 메뉴판 구성 '템플릿 샘플로 되돌리기' restores. It is the catalog preview's own data
 * (buildStarterPreviewData), so the editor cannot end up with a different sample than the preview shows.
 */
export type StarterResetSample = Pick<MenuPageData, "pages" | "categories" | "items" | "priceOptions" | "timeSales"> & {
  widgets: NonNullable<MenuPageData["widgets"]>;
  /** By preview item id, and "course:" + preview category id for a priced course. */
  orderCustomization: Record<string, MenuOrderCustomization>;
};

/** A new menu's sample sale lasts 30 days at most; the Display preview uses an open-ended one. */
const MAX_SALE_MS = 30 * 24 * 60 * 60 * 1000;

const text = (value: number | null | undefined) => (value == null ? "" : String(value));

/** Turns the sample into unsaved editor drafts. Every row is new; the caller marks the saved rows as deleted. */
export function buildStarterSampleResetDrafts(
  sample: StarterResetSample,
  { templateKey, seed, createWidgetId, now, maxPriceOptions }: { templateKey: string; seed: string; createWidgetId: () => string; now: Date; maxPriceOptions: number },
) {
  const ids = new Map<string, string>();
  const register = (kind: "page" | "category" | "item", rows: readonly { id: string }[]) =>
    rows.forEach((row, index) => ids.set(row.id, `temp-${kind}-sample-${seed}-${index + 1}`));
  register("page", sample.pages);
  register("category", sample.categories);
  register("item", sample.items);
  const idOf = (id: string | null | undefined) => {
    const next = id ? ids.get(id) : undefined;
    if (!next) throw new Error("샘플 데이터의 연결을 찾을 수 없어요.");
    return next;
  };

  const pages = Object.fromEntries(sample.pages.map(page => [idOf(page.id), {
    isNew: true,
    title: page.title,
    description: page.description ?? "",
    descriptionVisible: page.description_visible,
    visible: page.visible,
    sortOrder: page.sort_order,
    layoutColumns: page.layout_columns === 2 ? 2 as const : 1 as const,
    ...(page.display_settings ? { displaySettings: normalizeMenuPageDisplaySettings(page.display_settings) } : {}),
    textAlignment: page.text_alignment === "center" ? "center" as const : "left" as const,
  }]));

  const columns = new Map(sample.categories.flatMap(category => category.priceColumns.map((column, index) =>
    [column.id, { id: `temp-price-column-sample-${seed}-${ids.get(category.id)}-${index + 1}`, key: column.key, label: column.label, visible: column.visible, sortOrder: index }] as const)));
  const columnIdOf = (id: string) => {
    const column = columns.get(id);
    if (!column) throw new Error("샘플 데이터의 가격 열을 찾을 수 없어요.");
    return column.id;
  };
  const categoryPageIds = new Map(sample.categories.map(category => [category.id, category.menu_page_id]));

  const optionsOf = (itemId: string) => sample.priceOptions
    .filter(option => option.menu_item_id === itemId)
    .sort((left, right) => left.sort_order - right.sort_order)
    .slice(0, maxPriceOptions);

  const categories = Object.fromEntries(sample.categories.map(category => {
    const course = sample.orderCustomization[`course:${category.id}`];
    // An item option is saved only when its category lists the same option column.
    const labels = [...new Set(sample.items.filter(item => item.category_id === category.id).flatMap(item => optionsOf(item.id).map(option => option.label)))];
    return [idOf(category.id), {
      isNew: true,
      pageId: idOf(category.menu_page_id),
      name: category.name,
      description: category.description ?? "",
      descriptionVisible: category.description_visible,
      visible: category.visible,
      sortOrder: category.sort_order,
      priceColumns: category.priceColumns.map(column => columns.get(column.id)!),
      priceOptionLabels: labels,
      coursePrice: text(category.course_price),
      coursePriceLabel: category.course_price_label ?? "",
      coursePriceVisible: category.course_price_visible ?? true,
      coursePriceDescription: category.course_price_description ?? "",
      coursePriceDescriptionVisible: category.course_price_description_visible ?? true,
      allowCourseOrderRequest: course?.allowRequest ?? false,
      courseOrderGroups: course?.groups ?? [],
    }];
  }));

  const items = Object.fromEntries(sample.items.map(item => {
    const options = optionsOf(item.id);
    return [idOf(item.id), {
      isNew: true,
      categoryId: item.category_id ? idOf(item.category_id) : undefined,
      pageId: idOf(item.menu_page_id ?? categoryPageIds.get(item.category_id ?? "")),
      imageUrl: item.image_url,
      imagePath: null,
      imageAction: "keep" as const,
      name: item.name,
      setName: item.set_name ?? "",
      description: item.description ?? "",
      originInfo: "",
      price: text(item.price),
      priceLabel: item.price_label ?? "",
      singlePriceInputMode: "number" as const,
      badgeLabel: item.badge_label ?? "",
      visible: item.visible,
      sortOrder: item.sort_order,
      priceVisible: item.price_visible,
      portionLabel: item.portion_label ?? "",
      portionVisible: item.portion_visible,
      traitsVisible: item.traits_visible,
      traitDrafts: [],
      isSoldOut: item.is_sold_out,
      orderCustomization: sample.orderCustomization[item.id],
      priceColumnValues: item.priceColumnValues.map((value, index) => ({
        id: `temp-price-column-value-sample-${seed}-${ids.get(item.id)}-${index + 1}`,
        priceColumnId: columnIdOf(value.priceColumnId),
        price: text(value.price),
        priceLabel: value.priceLabel ?? "",
        visible: value.visible,
        sortOrder: index,
      })),
      priceOptions: options.length > 0 ? options.map((option, index) => ({
        id: `temp-price-option-sample-${seed}-${ids.get(item.id)}-${index + 1}`,
        label: option.label,
        price: text(option.price),
        priceLabel: option.price_label ?? "",
        visible: true,
        sortOrder: option.sort_order,
      })) : undefined,
    }];
  }));

  const timeSales = sample.timeSales.map(sale => ({
    ...sale,
    ownerItemId: idOf(sale.items[0]?.menuItemId),
    // The sale starts when the owner restores the sample, and lasts as long as in a new menu.
    startsAt: now.toISOString(),
    endsAt: new Date(now.getTime() + Math.min(Date.parse(sale.endsAt!) - Date.parse(sale.startsAt!), MAX_SALE_MS)).toISOString(),
    items: sale.items.map(target => ({ ...target, menuItemId: idOf(target.menuItemId), priceColumnId: target.priceColumnId ? columnIdOf(target.priceColumnId) : null })),
  }));

  const blocks: { widgetDraftsById: Record<string, MenuWidgetDraft>; contentBlockDraftsByPageId: MenuEditorContentBlockDraftsByPageId } =
    createInitialMenuWidgetEditorDraft({
      pages: sample.pages.map(page => ({ id: idOf(page.id) })),
      categories: sample.categories.map(category => ({ ...category, id: idOf(category.id), menu_page_id: idOf(category.menu_page_id) })),
      widgets: sample.widgets.map(widget => ({ ...widget, id: createWidgetId(), menuPageId: idOf(widget.menuPageId) })),
      templateKey,
    });

  return { pages, categories, items, timeSales, ...blocks };
}
