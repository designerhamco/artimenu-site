import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { isAubeTableTemplate } from "./aube-table";
import { buildCafeAStarterResetSnapshot } from "./cafe-a-starter-reset";
import { normalizeMenuPageDisplaySettings } from "./display-page-settings";
import { buildStarterSampleResetDrafts } from "./starter-sample-reset";
import { DEFAULT_DESIGN_REVIEWS } from "./menu-design-policy";
import { createStarterMenuData, getStarterPreset } from "./menu-starter-presets";
import { buildStarterResetSample } from "./template-starter-preview";
import { getTemplateCapabilities } from "./template-capabilities";
import { getAvailableTemplatesForService, getTemplatesForService } from "./templates";

type Row = Record<string, unknown>;

/** Records what a newly purchased menu would store. */
function provisioningClient() {
  const tables = new Map<string, Row[]>();
  return { tables, from: (table: string) => ({
    select: (_columns: string, options?: { head?: boolean }) => options?.head
      ? { eq: async () => ({ error: null, count: 0 }) }
      : { eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) },
    update: (patch: Row) => ({ eq: async (column: string, value: unknown) => {
      tables.get(table)?.filter(row => row[column] === value).forEach(row => Object.assign(row, patch));
      return { error: null };
    } }),
    insert: (payload: Row | Row[]) => {
      const saved = tables.get(table) ?? [];
      const rows: Row[] = (Array.isArray(payload) ? payload : [payload]).map((row, index) => ({ ...row, id: `${table}-${saved.length + index + 1}` }));
      tables.set(table, [...saved, ...rows]);
      const done = Promise.resolve({ data: rows, error: null });
      return { then: done.then.bind(done), select: () => Object.assign(Promise.resolve({ data: rows, error: null }), { single: async () => ({ data: rows[0], error: null }) }) };
    },
  }) };
}

const keys = getTemplatesForService("basic").map(template => template.key).filter(key => key.startsWith("dining_") && isAubeTableTemplate(key));
const neutral = [["dining_aube_table_a", "dining-full-page"], ["dining_aube_table_b", "dining-sidebar"], ["dining_aube_table_a", "dining-full-page-album"], ["dining_aube_table_b", "dining-sidebar-album"]] as const;
const display = [["display_menu_a", undefined], ["display_menu_a", "display-screen"], ["display_menu_a", "display-screen-album"], ["display_burger_a", undefined], ["display_bakery_a", undefined]] as const;
const orNull = (value: unknown) => (value === "" || value === undefined ? null : value);
const number = (value: string) => (value === "" ? null : Number(value));

test("every Dining template is covered", () => assert.equal(keys.length, 7));

for (const [key, design] of [...keys.map(key => [key, undefined] as const), ...neutral, ...display]) {
  test(`${design ?? key}: 템플릿 샘플로 되돌리기 gives what a newly purchased menu stores`, async () => {
    const client = provisioningClient();
    await createStarterMenuData(client as never, "menu", key, null, null, key.startsWith("display_") ? "display" : "basic", { applySiteDefaults: false, includeAuxiliaryContent: false, designId: design });
    const rows = (table: string) => client.tables.get(table) ?? [];
    const now = new Date("2027-01-01T00:00:00Z");
    let widgetCount = 0;
    const drafts = buildStarterSampleResetDrafts(buildStarterResetSample(key, design), {
      templateKey: key, seed: "seed", now, createWidgetId: () => `widget-${++widgetCount}`, maxPriceOptions: getTemplateCapabilities(key).maxPriceOptionsPerItem!,
    });
    const at = (ids: string[], id: unknown) => ids.indexOf(String(id));
    const pageIds = Object.keys(drafts.pages), categoryIds = Object.keys(drafts.categories), itemIds = Object.keys(drafts.items);
    const savedPages = rows("menu_pages").map(row => String(row.id)), savedCategories = rows("menu_categories").map(row => String(row.id)), savedItems = rows("menu_items").map(row => String(row.id));

    assert.ok(savedPages.length > 0 && savedCategories.length > 0 && savedItems.length > 0);
    assert.ok([...pageIds, ...categoryIds, ...itemIds].every(id => id.startsWith("temp-")), "the save action inserts temp- rows");

    assert.deepEqual(
      Object.values(drafts.pages).map(page => [page.title, orNull(page.description), page.descriptionVisible, page.visible, page.sortOrder, page.layoutColumns, page.textAlignment]),
      rows("menu_pages").map(row => [row.title, orNull(row.description), row.description_visible, row.visible, row.sort_order, row.layout_columns ?? 1, row.text_alignment ?? "left"]));
    assert.deepEqual(Object.values(drafts.pages).map(page => normalizeMenuPageDisplaySettings(page.displaySettings)), rows("menu_pages").map(row => normalizeMenuPageDisplaySettings(row.display_settings)));

    assert.deepEqual(
      Object.values(drafts.categories).map(category => [at(pageIds, category.pageId), category.name, orNull(category.description), category.descriptionVisible, category.visible, category.sortOrder,
        number(category.coursePrice), orNull(category.coursePriceLabel), category.coursePriceVisible, orNull(category.coursePriceDescription), category.coursePriceDescriptionVisible, category.courseOrderGroups, category.allowCourseOrderRequest]),
      rows("menu_categories").map(row => [at(savedPages, row.menu_page_id), row.name, orNull(row.description), row.description_visible, row.visible, row.sort_order,
        row.course_price ?? null, orNull(row.course_price_label), row.course_price_visible ?? true, orNull(row.course_price_description), row.course_price_description_visible ?? true, row.course_order_groups ?? [], row.allow_course_order_request ?? false]));

    assert.deepEqual(
      Object.values(drafts.items).map(item => [at(pageIds, item.pageId), at(categoryIds, item.categoryId), item.name, orNull(item.setName), orNull(item.description), number(item.price), orNull(item.priceLabel), item.priceVisible,
        orNull(item.badgeLabel), item.isSoldOut, item.visible, item.sortOrder, item.imageUrl, orNull(item.portionLabel), item.orderCustomization ?? null]),
      rows("menu_items").map(row => [at(savedPages, row.menu_page_id ?? rows("menu_categories").find(category => category.id === row.category_id)?.menu_page_id), at(savedCategories, row.category_id), row.name, orNull(row.set_name), orNull(row.description), row.price, orNull(row.price_label), row.price_visible,
        orNull(row.badge_label), row.is_sold_out ?? false, row.visible, row.sort_order, row.image_url, orNull(row.portion_label), row.order_customization ?? null]));

    assert.deepEqual(
      Object.values(drafts.items).flatMap((item, index) => (item.priceOptions ?? []).map(option => [index, option.label, number(option.price), orNull(option.priceLabel), option.sortOrder])),
      rows("menu_item_price_options").map(row => [at(savedItems, row.menu_item_id), row.label, row.price, orNull(row.price_label), row.sort_order]));
    for (const item of Object.values(drafts.items)) {
      const columns = drafts.categories[item.categoryId!].priceOptionLabels;
      assert.ok(columns.length <= 3 && (item.priceOptions ?? []).every(option => columns.includes(option.label)), "the save action drops options outside the category's columns");
    }

    const columns = Object.values(drafts.categories).flatMap((category, index) => category.priceColumns.map(column => ({ ...column, index })));
    const savedColumns = rows("menu_category_price_columns");
    assert.deepEqual(columns.map(column => [column.index, column.key, column.label, column.visible]), savedColumns.map(row => [at(savedCategories, row.category_id), row.key, row.label, row.visible]));
    const columnIds = columns.map(column => column.id), savedColumnIds = savedColumns.map(row => String(row.id));
    assert.deepEqual(
      Object.values(drafts.items).flatMap((item, index) => item.priceColumnValues.map(value => [index, at(columnIds, value.priceColumnId), number(value.price), value.visible])),
      rows("menu_item_price_column_values").map(row => [at(savedItems, row.menu_item_id), at(savedColumnIds, row.price_column_id), row.price, row.visible]));

    const widgets = Object.values(drafts.widgetDraftsById);
    assert.deepEqual(
      widgets.map(widget => [at(pageIds, widget.menuPageId), widget.type, orNull(widget.title), orNull(widget.description), widget.imageUrl, widget.visible]),
      rows("menu_widgets").map(row => [at(savedPages, row.menu_page_id), row.widget_type, orNull(row.title), orNull(row.description), row.image_url, row.visible]));
    assert.equal(Object.values(drafts.contentBlockDraftsByPageId).flat().length, categoryIds.length + widgets.length);

    assert.deepEqual(
      drafts.timeSales.map(sale => [sale.name, at(itemIds, sale.ownerItemId), sale.scheduleType, sale.items.map(target => [at(itemIds, target.menuItemId), at(columnIds, target.priceColumnId), target.salePrice])]),
      rows("menu_promotions").map(row => {
        const targets = rows("menu_promotion_items").filter(target => target.promotion_id === row.id).map(target => [at(savedItems, target.menu_item_id), at(savedColumnIds, target.price_column_id), target.sale_price]);
        return [row.name, targets[0][0], row.schedule_type, targets];
      }));
    drafts.timeSales.forEach((sale, index) => {
      const row = rows("menu_promotions")[index], settings = row.settings as Row;
      assert.deepEqual([sale.badgeText, sale.badgeBackgroundColor, orNull(sale.displayText), sale.timeDisplayMode],
        [settings.badge_text, settings.badge_background_color, orNull(settings.time_display_text), settings.time_display_mode]);
      assert.equal(sale.startsAt, now.toISOString());
      const minutes = (range: { start: unknown; end: unknown }) => Math.round((Date.parse(String(range.end)) - Date.parse(String(range.start))) / 60_000);
      assert.equal(minutes({ start: sale.startsAt, end: sale.endsAt }), minutes({ start: row.starts_at, end: row.ends_at }), "the sale lasts as long as in a new menu");
    });
  });
}

const basic = [
  ...getAvailableTemplatesForService("basic").map(template => template.key).filter(key => !isAubeTableTemplate(key)).map(key => [key, undefined] as const),
  ...DEFAULT_DESIGN_REVIEWS.filter(design => design.renderer === "cafe_design_a").map(design => ["cafe_design_a", design.id] as const),
];
for (const [key, design] of basic) {
  test(`${design ?? key}: Basic reset keeps the order options, sales and widgets of a newly purchased menu`, async () => {
    const client = provisioningClient();
    await createStarterMenuData(client as never, "menu", key, null, null, "basic", { applySiteDefaults: false, includeAuxiliaryContent: false, designId: design });
    const rows = (table: string) => client.tables.get(table) ?? [];
    const result = buildCafeAStarterResetSnapshot({ preset: getStarterPreset(key, null, null, design) });
    assert.ok(result.ok, JSON.stringify(result.errors));
    const { items, categories, widgets, timeSales, mixedContentOrder } = result.snapshot;
    // Column ids differ between the two menus; compare the columns they point at.
    const withKeys = (value: unknown, keyOf: (id: string) => unknown) => value ? JSON.parse(JSON.stringify(value), (field, inner) => field === "priceColumnIds" ? inner.map(keyOf) : inner) : null;
    const columns = new Map(categories.flatMap(category => category.priceColumns.map(column => [column.id, column.key])));
    const savedColumns = new Map(rows("menu_category_price_columns").map(row => [row.id, row.key]));
    assert.deepEqual(
      items.map(item => [item.name, item.isSoldOut, withKeys(item.orderCustomization, id => columns.get(id))]),
      rows("menu_items").map(row => [row.name, row.is_sold_out ?? false, withKeys(row.order_customization, id => savedColumns.get(id))]));
    assert.ok(items.some(item => item.orderCustomization), "every Basic sample has order options");
    assert.deepEqual(widgets.map(widget => [widget.type, orNull(widget.title), orNull(widget.description), widget.visible]),
      rows("menu_widgets").map(row => [row.widget_type, orNull(row.title), orNull(row.description), row.visible]));
    assert.equal(Object.values(mixedContentOrder).flat().length, categories.length + widgets.length);
    assert.deepEqual(timeSales.map(sale => sale.name), rows("menu_promotions").map(row => row.name));
  });
}

test("the editor picks the restored sample by template, never by a shared pricing feature", () => {
  const source = readFileSync("components/mypage/menu-editor/MenuManagementSection.tsx", "utf8");
  const start = source.indexOf("function resetMenuManagementToStarterDraft()");
  const reset = source.slice(start, source.indexOf("setIsSampleResetApplying(true)", start));
  assert.match(reset, /if \(isAubeTable \|\| isDisplayMenuTemplate\(templateKey\)\) \{\s*resetToStarterSampleDraft\(\);\s*return;/);
  assert.doesNotMatch(reset, /usesLegacyCategoryPriceOptionColumns/);
  // ONUE restores without the snapshot; its order options and widget must come back too.
  const direct = source.slice(start, source.indexOf("function resetToStarterSampleDraft()"));
  assert.match(direct, /orderCustomization: getStarterItemOrderCustomization\(/);
  assert.match(direct, /createStarterWidgetDraft\(/);
});
