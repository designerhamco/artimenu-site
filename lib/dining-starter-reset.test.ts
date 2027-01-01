import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { isAubeTableTemplate } from "./aube-table";
import { buildDiningStarterResetDrafts } from "./dining-starter-reset";
import { createStarterMenuData } from "./menu-starter-presets";
import { buildDiningStarterSample } from "./template-starter-preview";
import { getTemplateCapabilities } from "./template-capabilities";
import { getTemplatesForService } from "./templates";

type Row = Record<string, unknown>;

/** Records what a newly purchased menu would store. */
function provisioningClient() {
  const tables = new Map<string, Row[]>();
  return { tables, from: (table: string) => ({
    select: (_columns: string, options?: { head?: boolean }) => options?.head
      ? { eq: async () => ({ error: null, count: 0 }) }
      : { eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) },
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
const orNull = (value: unknown) => (value === "" || value === undefined ? null : value);
const number = (value: string) => (value === "" ? null : Number(value));

test("every Dining template is covered", () => assert.equal(keys.length, 7));

for (const [key, design] of [...keys.map(key => [key, undefined] as const), ...neutral]) {
  test(`${design ?? key}: 템플릿 샘플로 되돌리기 gives what a newly purchased menu stores`, async () => {
    const client = provisioningClient();
    await createStarterMenuData(client as never, "menu", key, null, null, "basic", { applySiteDefaults: false, includeAuxiliaryContent: false, designId: design });
    const rows = (table: string) => client.tables.get(table) ?? [];
    const now = new Date("2027-01-01T00:00:00Z");
    let widgetCount = 0;
    const drafts = buildDiningStarterResetDrafts(buildDiningStarterSample(key, design), {
      templateKey: key, seed: "seed", now, createWidgetId: () => `widget-${++widgetCount}`, maxPriceOptions: getTemplateCapabilities(key).maxPriceOptionsPerItem!,
    });
    const at = (ids: string[], id: unknown) => ids.indexOf(String(id));
    const pageIds = Object.keys(drafts.pages), categoryIds = Object.keys(drafts.categories), itemIds = Object.keys(drafts.items);
    const savedPages = rows("menu_pages").map(row => String(row.id)), savedCategories = rows("menu_categories").map(row => String(row.id)), savedItems = rows("menu_items").map(row => String(row.id));

    assert.ok(savedPages.length > 0 && savedCategories.length > 0 && savedItems.length > 0);
    assert.ok([...pageIds, ...categoryIds, ...itemIds].every(id => id.startsWith("temp-")), "the save action inserts temp- rows");

    assert.deepEqual(
      Object.values(drafts.pages).map(page => [page.title, orNull(page.description), page.descriptionVisible, page.visible, page.sortOrder, page.layoutColumns, page.textAlignment]),
      rows("menu_pages").map(row => [row.title, orNull(row.description), row.description_visible, row.visible, row.sort_order, row.layout_columns, row.text_alignment]));

    assert.deepEqual(
      Object.values(drafts.categories).map(category => [at(pageIds, category.pageId), category.name, orNull(category.description), category.descriptionVisible, category.visible, category.sortOrder,
        number(category.coursePrice), orNull(category.coursePriceLabel), category.coursePriceVisible, orNull(category.coursePriceDescription), category.coursePriceDescriptionVisible, category.courseOrderGroups, category.allowCourseOrderRequest]),
      rows("menu_categories").map(row => [at(savedPages, row.menu_page_id), row.name, orNull(row.description), row.description_visible, row.visible, row.sort_order,
        row.course_price, orNull(row.course_price_label), row.course_price_visible, orNull(row.course_price_description), row.course_price_description_visible, row.course_order_groups ?? [], row.allow_course_order_request ?? false]));

    assert.deepEqual(
      Object.values(drafts.items).map(item => [at(pageIds, item.pageId), at(categoryIds, item.categoryId), item.name, orNull(item.setName), orNull(item.description), number(item.price), orNull(item.priceLabel), item.priceVisible,
        orNull(item.badgeLabel), item.isSoldOut, item.visible, item.sortOrder, item.imageUrl, orNull(item.portionLabel), item.orderCustomization ?? null]),
      rows("menu_items").map(row => [at(savedPages, row.menu_page_id), at(savedCategories, row.category_id), row.name, orNull(row.set_name), orNull(row.description), row.price, orNull(row.price_label), row.price_visible,
        orNull(row.badge_label), row.is_sold_out, row.visible, row.sort_order, row.image_url, orNull(row.portion_label), row.order_customization ?? null]));

    assert.deepEqual(
      Object.values(drafts.items).flatMap((item, index) => (item.priceOptions ?? []).map(option => [index, option.label, number(option.price), orNull(option.priceLabel), option.sortOrder])),
      rows("menu_item_price_options").map(row => [at(savedItems, row.menu_item_id), row.label, row.price, orNull(row.price_label), row.sort_order]));
    for (const item of Object.values(drafts.items)) {
      const columns = drafts.categories[item.categoryId!].priceOptionLabels;
      assert.ok(columns.length <= 3 && (item.priceOptions ?? []).every(option => columns.includes(option.label)), "the save action drops options outside the category's columns");
    }

    const widgets = Object.values(drafts.widgetDraftsById);
    assert.deepEqual(
      widgets.map(widget => [at(pageIds, widget.menuPageId), widget.type, orNull(widget.title), orNull(widget.description), widget.imageUrl, widget.visible]),
      rows("menu_widgets").map(row => [at(savedPages, row.menu_page_id), row.widget_type, orNull(row.title), orNull(row.description), row.image_url, row.visible]));
    assert.equal(Object.values(drafts.contentBlockDraftsByPageId).flat().length, categoryIds.length + widgets.length);

    assert.deepEqual(
      drafts.timeSales.map(sale => [sale.name, at(itemIds, sale.ownerItemId), sale.scheduleType, sale.items.map(target => [at(itemIds, target.menuItemId), target.salePrice])]),
      rows("menu_promotions").map(row => {
        const targets = rows("menu_promotion_items").filter(target => target.promotion_id === row.id).map(target => [at(savedItems, target.menu_item_id), target.sale_price]);
        return [row.name, targets[0][0], row.schedule_type, targets];
      }));
    const settings = rows("menu_promotions")[0].settings as Row;
    const [sale] = drafts.timeSales;
    assert.deepEqual([sale.badgeText, sale.badgeBackgroundColor, sale.displayText, sale.timeDisplayMode],
      [settings.badge_text, settings.badge_background_color, settings.time_display_text, settings.time_display_mode]);
    assert.deepEqual([sale.startsAt, sale.endsAt], ["2027-01-01T00:00:00.000Z", "2027-01-31T00:00:00.000Z"]);
  });
}

test("the editor picks the restored sample by template, never by a shared pricing feature", () => {
  const source = readFileSync("components/mypage/menu-editor/MenuManagementSection.tsx", "utf8");
  const reset = source.slice(source.indexOf("function resetMenuManagementToStarterDraft()"), source.indexOf("setIsSampleResetApplying(true)", source.indexOf("function resetMenuManagementToStarterDraft()")));
  assert.match(reset, /if \(isAubeTable\) \{\s*resetDiningToStarterDraft\(\);\s*return;/);
  assert.match(reset, /if \(templateKey === "display_menu_a"\) \{\s*resetDisplayMenuAToPreviewDraft\(\);/);
  assert.doesNotMatch(reset, /usesLegacyCategoryPriceOptionColumns/);
});
