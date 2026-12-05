import assert from "node:assert/strict";
import test from "node:test";
import { catalogDesigns } from "./catalog-designs";
import { createStarterMenuData, getStarterPreset } from "./menu-starter-presets";
import { parseCourseOrderGroups, parseMenuOrderCustomization } from "./menu-order-customization";
import { buildMenuPreviewOrderCatalog } from "./menu-preview-experience";
import { getStarterCourseOrderOptions, getStarterItemOrderCustomization } from "./starter-order-options";
import { buildStarterPreviewData, buildStarterPreviewOrderCustomization } from "./template-starter-preview";
import { getTemplateByKey, type TemplateKey } from "./templates";
import { StarterClient } from "./test-support/starter-provisioning-client";

const orderable = catalogDesigns.filter(design => design.templateKey !== "display_menu_a");

for (const design of orderable) test(`${design.id}: starter order options are valid and match the preview`, () => {
  const templateKey = design.templateKey as TemplateKey;
  const template = getTemplateByKey(templateKey);
  const preset = getStarterPreset(templateKey, template.categoryLabel, template.template_category, design.id);
  const data = buildStarterPreviewData(templateKey, null, design.id);
  const preview = buildStarterPreviewOrderCustomization(templateKey, design.id);
  assert.ok(preview.size > 0, "every orderable starter shows at least one order option");
  const ids = new Set([...data.items.map(item => item.id), ...data.categories.map(category => "course:" + category.id)]);
  const columnIds = new Set(data.categories.flatMap(category => category.priceColumns.map(column => column.id)));
  for (const [id, customization] of preview) {
    assert.ok(ids.has(id), id);
    assert.deepEqual(parseMenuOrderCustomization(customization), customization);
    for (const group of customization.groups ?? []) for (const columnId of group.priceColumnIds ?? []) assert.ok(columnIds.has(columnId), columnId);
  }
  // Every item with options is orderable in the preview, and no item inside a priced course carries its own.
  const catalog = new Set(buildMenuPreviewOrderCatalog(data.items, data.categories, data.priceOptions, data.timeSales, data.initialNowMs, preview).map(item => item.id));
  for (const id of preview.keys()) assert.ok(catalog.has(id), id + " is in the order catalog");
  for (const page of preset.pages) for (const category of page.categories) {
    const course = getStarterCourseOrderOptions(preset.template_key ?? templateKey, category);
    if (course) assert.deepEqual(parseCourseOrderGroups(course.groups), course.groups);
    if (category.course_price) for (const item of category.items) assert.equal(getStarterItemOrderCustomization(preset.template_key ?? templateKey, category, item), null);
  }
});

for (const design of orderable) test(`${design.id}: a new menu is created with the same order options`, async () => {
  const client = new StarterClient();
  client.site = { ...client.site, template_key: design.templateKey, settings: { menu_design_id: design.id } };
  await createStarterMenuData(client as never, "purchased-menu", design.templateKey, null, null,
    design.service === "dining" ? "business_basic_multi_monthly" : "business_basic_single_monthly", { designId: design.id });
  const rows = (table: string) => client.rows.get(table) ?? [];
  const preview = buildStarterPreviewOrderCustomization(design.templateKey as TemplateKey, design.id);
  const strip = (value: unknown) => JSON.parse(JSON.stringify(value, (key, entry) => key === "priceColumnIds" ? (entry as string[]).length : entry));
  const savedItems = rows("menu_items").filter(row => row.order_customization).map(row => strip(row.order_customization));
  const savedCourses = rows("menu_categories").filter(row => Array.isArray(row.course_order_groups) && row.course_order_groups.length > 0);
  const previewItems = [...preview].filter(([id]) => !id.startsWith("course:")).map(([, value]) => strip(value));
  const previewCourses = [...preview].filter(([id]) => id.startsWith("course:")).map(([, value]) => value);
  const sort = (list: unknown[]) => list.map(entry => JSON.stringify(entry)).sort();
  assert.deepEqual(sort(savedItems), sort(previewItems));
  assert.deepEqual(sort(savedCourses.map(row => ({ groups: row.course_order_groups, allowRequest: row.allow_course_order_request }))),
    sort(previewCourses.map(value => ({ groups: value.groups ?? [], allowRequest: value.allowRequest }))));
  for (const row of rows("menu_items")) for (const group of ((row.order_customization as { groups?: { priceColumnIds?: string[] }[] } | null)?.groups ?? []))
    for (const id of group.priceColumnIds ?? []) assert.ok(rows("menu_category_price_columns").some(column => column.id === id), id);
});
