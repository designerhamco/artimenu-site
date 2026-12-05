import { applyStarterPreviewLocalization } from "./template-demo-data/starter-preview-localization";
import { buildStarterPreviewData } from "./template-starter-preview";
import type { TemplateKey } from "./templates";
import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import MenuPreviewOptionsPanel from "../components/menu/MenuPreviewOptionsPanel";
import MenuPreviewDeviceFrame from "../components/menu/MenuPreviewDeviceFrame";
import { DEFAULT_DESIGN_OPTION_KEYS, withoutTemplatePreviewFeatureOverrides } from "./default-design-options";
import { DEFAULT_DESIGN_REVIEWS } from "./menu-design-policy";
import type { MenuPageData } from "./menu-page-data";
import { getTemplatePreviewOptionGroups, getTemplatePreviewOptions } from "./template-preview-options";
import { applyTemplatePreviewOptions } from "./template-preview-data";
import { getDefaultPageSettings } from "../types/menu";

function fixture(): MenuPageData {
  return {
    menuSite: { id: "preview", template_key: "cafe_design_a", name: "Native brand", restaurant_name: "Native brand", brand_description: "Native description", logo_url: null, cover_image_url: "/native-cover.jpg", brand_color: "#654321", page_settings: { design: { backgroundColor: "#123456" } }, settings: { typography: { korean_font_key: "native-font" }, footer_notice_1: "Native notice" } },
    locale: "ko", initialNowMs: Date.UTC(2026, 9, 20),
    pageSettings: { ...getDefaultPageSettings(), menu_cover_enabled: true, featured_item_enabled: true, featured_item_id: "one" },
    pages: [{ id: "page", sort_order: 0, visible: true }],
    categories: [
      { id: "category", name: "Category", description: "Category description", description_visible: true, priceColumns: [{ id: "hot", key: "hot", categoryId: "category", label: "HOT", sortOrder: 0, visible: true }] },
      { id: "course", name: "Course", course_price: 120000, priceColumns: [] },
    ],
    items: ["one", "two", "course-item"].map((id, index) => ({ id, category_id: index === 2 ? "course" : "category", name: id, set_name: "SECONDARY", description: "Item description", price: 5000, priceNote: "ICE ONLY", image_url: "/native-item.jpg", badge: "BEST", badge_label: "BEST", recommended: true, is_best: true, is_sold_out: index === 1, visible: true, priceColumnValues: [{ id: `${id}-hot`, priceColumnId: "hot", price: 5000, visible: true }] })),
    priceOptions: [{ id: "option", menu_item_id: "one", label: "HOT", price: 5000, visible: true, sort_order: 0 }],
    widgets: [{ id: "widget", visible: true, type: "image_text", title: "Native widget", description: "Native body", imageUrl: "/native-widget.jpg", settings: { aspectRatio: "3:1", objectFit: "contain", objectPosition: "bottom-right", textAlign: "right", placement: "bottom" } }],
    featuredSlides: [{ id: "cover", imageUrl: "/native-cover.jpg", featuredItemId: "one", sortOrder: 0 }],
    timeSales: [{ id: "sale", items: [{ id: "sale-item", menuItemId: "one", priceColumnId: "hot", salePrice: 4000, visible: true }] }],
    nextTimeSaleStartAt: null,
  } as unknown as MenuPageData;
}

test("unmodified designer previews retain the exact native data and ignore unrelated query values", () => {
  const source = fixture();
  assert.equal(applyTemplatePreviewOptions(source, {}), source);
  assert.equal(applyTemplatePreviewOptions(source, { lang: "en", logoPreview: "invalid" }), source);
  const options = getTemplatePreviewOptions(source, {});
  assert.equal(options.logoPreview, false);
  assert.equal(options.imagesPreview, true);
  assert.equal(options.soldOutPreview, true);
  assert.equal(options.popupPreview, false);
  assert.equal(options.widgetsPreview, true);
  assert.equal(getTemplatePreviewOptions(source, { widgetsPreview: "on" }).widgetsPreview, true);
  assert.equal(source.widgets?.length, 1, "the preview default never removes stored starter content");
});

test("catalog visibility overrides preserve source, native styles, content identity and course pricing", () => {
  const source = fixture(), before = structuredClone(source);
  const query = Object.fromEntries(getTemplatePreviewOptionGroups("cafe_design_a").flatMap(group => group.choices.map(([key]) => [key, "off"])));
  const data = applyTemplatePreviewOptions(source, query);
  assert.deepEqual(source, before);
  assert.deepEqual(data.items.map(item => [item.id, item.name, item.price]), source.items.map(item => [item.id, item.name, item.price]));
  assert.equal(data.categories[1].course_price, 120000);
  assert.deepEqual((data.menuSite.settings as Record<string, unknown>).typography, (source.menuSite.settings as Record<string, unknown>).typography);
  assert.deepEqual((data.menuSite.page_settings as Record<string, unknown>).design, (source.menuSite.page_settings as Record<string, unknown>).design);
  assert.equal(data.pageSettings.menu_cover_enabled, false);
  assert.equal(data.pageSettings.featured_item_enabled, false);
  assert.ok(data.items.every(item => !item.image_url && !item.set_name && !item.description && !item.badge_label && !item.is_sold_out && !item.priceNote));
  assert.equal(data.priceOptions.length + data.widgets!.length + data.timeSales.length, 0);
  assert.ok(data.categories.every(category => !category.description && !category.priceColumns.length));
});

test("ordinary text chips never switch off sale or sold-out states", () => {
  const source = fixture();
  const data = applyTemplatePreviewOptions(source, { badgesPreview: "off" });
  assert.deepEqual(data.timeSales, source.timeSales);
  assert.equal(data.items[1].is_sold_out, true);
  assert.ok(data.items.every(item => !item.badge_label && !item.recommended && !item.is_best));
});

test("hiding price options retains the independently enabled promotion", () => {
  const data = applyTemplatePreviewOptions(fixture(), { priceOptionsPreview: "off" });
  assert.equal(data.priceOptions.length, 0);
  assert.equal(data.timeSales[0].items[0].priceColumnId, null);
  assert.equal(data.timeSales[0].items[0].salePrice, 4000);
  assert.equal(data.timeSales[0].items[0].menuItemId, "one");
});

test("explicit opt-ins demonstrate missing features without adding images to configured-price courses", () => {
  const source = fixture();
  source.items.forEach(item => { item.image_url = null; item.is_sold_out = false; });
  source.widgets = []; source.timeSales = []; source.priceOptions = [];
  source.categories.forEach(category => { category.priceColumns = []; });
  source.items.forEach(item => { item.priceColumnValues = []; });
  const data = applyTemplatePreviewOptions(source, { imagesPreview: "on", widgetsPreview: "on", logoPreview: "on", popupPreview: "on", soldOutPreview: "on", priceOptionsPreview: "on", timeSalesPreview: "on" });
  assert.ok(data.menuSite.logo_url);
  assert.ok(data.items[0].image_url);
  assert.equal(data.items[2].image_url, null);
  assert.ok(data.items[1].is_sold_out);
  assert.equal(data.widgets?.length, 1);
  assert.equal(data.categories[0].priceColumns.length, 2);
  assert.equal(data.timeSales.length, 1);
  const popup = (data.menuSite.settings as Record<string, unknown>).advertisementPopup as { enabled: boolean; images: unknown[] };
  assert.equal(popup.enabled, true); assert.equal(popup.images.length, 3);
});

test("supported options match each native engine and preserve neutral album exclusions", () => {
  const basic = getTemplatePreviewOptionGroups("cafe_sunday_line_a").flatMap(group => group.choices.map(([key]) => key));
  const dining = getTemplatePreviewOptionGroups("dining_aube_table_a").flatMap(group => group.choices.map(([key]) => key));
  assert.equal(basic.length, 14); assert.ok(basic.includes("widgetsPreview"));
  assert.equal(dining.length, 12); assert.ok(dining.includes("pageDescriptionsPreview")); assert.ok(!basic.includes("pageDescriptionsPreview")); assert.ok(dining.includes("coverImagesPreview"));
  assert.ok(!dining.includes("featuredPreview") && !dining.includes("timeSalesPreview"));
  assert.deepEqual(getTemplatePreviewOptionGroups("display_menu_a").flatMap(group => group.choices.map(([key]) => key)), ["secondaryNamesPreview", "badgesPreview", "priceOptionsPreview", "timeSalesPreview", "soldOutPreview"]);
  for (const design of DEFAULT_DESIGN_REVIEWS.filter(design => design.itemLayout === "album" && design.layout.startsWith("basic-"))) {
    assert.ok(!getTemplatePreviewOptionGroups(design.renderer, design).flatMap(group => group.choices).some(([key]) => key === "priceOptionsPreview"));
  }
});

test("the real catalog toolbar exposes grouped options and preserves selections in device and detached links", () => {
  const html = renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: { push() {} } as never },
    createElement(MenuPreviewDeviceFrame, { templateKey: "cafe_sunday_line_a", device: "tablet", orientation: "landscape", query: { imagesPreview: "off", secondaryNamesPreview: "off" }, previewDisplayOptions: getTemplatePreviewOptions(fixture(), { imagesPreview: "off", secondaryNamesPreview: "off" }) })));
  for (const label of ["보기 옵션", "영역·이미지", "메뉴 정보", "가격·판매 상태", "로고 보기", "품절 보기", "일반 텍스트칩 보기"]) assert.ok(html.includes(label), label);
  assert.match(html, /imagesPreview=off&amp;secondaryNamesPreview=off/);
  assert.match(html, /view=actual&amp;embedded=1/);
  assert.equal((html.match(/aria-label="광고 보기"/g) ?? []).length, 1);
});

test("explicit secondary-name previews use existing translations and OFF also removes alternate-locale copy", () => {
  const source = fixture();
  source.menuSite.id = "template-preview-cafe_mocha_forest_a";
  source.menuSite.template_key = "cafe_mocha_forest_a";
  source.items[0].id = `${source.menuSite.id}-item-0-0-0`;
  source.items[0].name = "포레스트 모카";
  source.items.forEach(item => { item.set_name = null; });
  const enabled = applyTemplatePreviewOptions(source, { secondaryNamesPreview: "on" });
  assert.equal(enabled.items[0].set_name, "FOREST MOCHA");
  enabled.locale = "en";
  enabled.items[0].default_name = "포레스트 모카";
  const disabled = applyTemplatePreviewOptions(enabled, { secondaryNamesPreview: "off" });
  assert.ok(disabled.items.every(item => !item.set_name && !item.default_name));
});


test("ON fills partially missing fields for every eligible item and category", () => {
  const source = fixture();
  source.items[0].image_url = "/original.jpg";
  source.items[1].image_url = null;
  source.items[1].description = null;
  source.categories[0].description = "Original category copy";
  const data = applyTemplatePreviewOptions(source, { imagesPreview: "on", descriptionsPreview: "on", categoryDescriptionsPreview: "on", widgetsPreview: "on" });
  assert.equal(data.items[0].image_url, "/original.jpg");
  assert.ok(data.items[1].image_url && data.items[1].description);
  assert.equal(data.items[2].image_url, source.items[2].image_url, "priced-course media remains registered but is excluded by the course renderer");
  assert.ok(data.categories.every(category => category.description && category.description_visible));
  assert.ok(data.widgets?.every(widget => widget.type === "image_text" && widget.imageUrl && widget.title && widget.description));
  assert.equal(source.items[1].image_url, null, "preview does not rewrite the source");
});

test("an empty representative ON receives a real image slot and optional featured product", () => {
  const source = fixture();
  source.featuredSlides = []; source.menuSite.cover_image_url = null;
  source.pageSettings.menu_cover_enabled = false;
  source.pageSettings.featured_item_id = null;
  const data = applyTemplatePreviewOptions(source, { coverPreview: "on", featuredPreview: "on" });
  assert.ok(data.featuredSlides?.[0].imageUrl);
  assert.equal(data.featuredSlides?.[0].featuredItemId, source.items[0].id);
  assert.equal(data.pageSettings.menu_cover_enabled, true);
  assert.equal(source.menuSite.cover_image_url, null);
});


test("generated sold-out samples do not conceal independently enabled promotions", () => {
  const source = fixture();
  source.items.forEach(item => { item.is_sold_out = false; });
  source.items.push({ ...source.items[0], id: "ordinary-without-sale" });
  source.timeSales[0].items.push({ ...source.timeSales[0].items[0], id: "second-sale-target", menuItemId: "two" });
  const data = applyTemplatePreviewOptions(source, { soldOutPreview: "on", timeSalesPreview: "on" });
  assert.deepEqual(data.items.filter(item => item.is_sold_out).map(item => item.id), ["ordinary-without-sale"]);
  assert.deepEqual(data.timeSales, source.timeSales);
});

test("Basic preview completes whole-category examples without changing independent items", () => {
  const source = fixture();
  source.items[0].priceColumnValues = [];
  source.items[1].priceNote = null as unknown as string;
  source.categories.push({ id: "note-category", name: "Cold drinks", priceColumns: [] } as unknown as MenuPageData["categories"][number]);
  source.items.push(...["three", "four"].map(id => ({ ...source.items[0], id, category_id: "note-category", priceNote: id === "three" ? "ICE ONLY" : null, priceColumnValues: [] })) as unknown as MenuPageData["items"]);
  const data = applyTemplatePreviewOptions(source, { priceOptionsPreview: "on", priceNotesPreview: "on" });
  assert.ok(data.items.filter(item => item.category_id === "category").every(item => item.priceColumnValues.length === 1));
  assert.ok(data.items.filter(item => item.category_id === "note-category").every(item => item.priceNote === "ICE ONLY"));
  assert.equal(data.items.find(item => item.id === "course-item")?.priceColumnValues.length, source.items.find(item => item.id === "course-item")?.priceColumnValues.length);
  assert.equal(source.items.find(item => item.id === "four")?.priceNote, null);
});


test("Mocha alone defaults widgets ON and explicit OFF wins", () => {
  for (const key of ["cafe_design_a", "cafe_sunday_line_a", "cafe_van_gogh_a", "cafe_round_focus_a", "fast_food_loop_bagel_a", "restaurant_onue_a", "dining_aube_table_a", "dining_aube_table_b", "cafe_mocha_forest_a"]) {
    const source = buildStarterPreviewData(key as TemplateKey);
    assert.equal(getTemplatePreviewOptions(source, {}).widgetsPreview, key === "cafe_mocha_forest_a");
    assert.equal(getTemplatePreviewOptions(source, { widgetsPreview: "off" }).widgetsPreview, false);
  }
});

test("widget opt-in preserves type and every editor image/text setting", () => {
  const source = fixture();
  for (const type of ["image", "text", "image_text"] as const) {
    source.widgets![0].type = type;
    const original = structuredClone(source.widgets![0]);
    assert.deepEqual(applyTemplatePreviewOptions(source, { widgetsPreview: "on" }).widgets![0], original);
    assert.deepEqual(source.widgets![0], original);
  }
});

test("Van Gogh starts cover OFF but keeps the representative-area control available", () => {
  const source = buildStarterPreviewData("cafe_van_gogh_a");
  const original = structuredClone(source);
  const groups = getTemplatePreviewOptionGroups("cafe_van_gogh_a");
  assert.ok(groups.flatMap(group => group.choices).some(([key]) => key === "coverPreview"));
  assert.equal(getTemplatePreviewOptions(source, {}).coverPreview, false);
  for (const enabled of [false, true]) {
    const values = getTemplatePreviewOptions(source, { coverPreview: enabled ? "on" : "off" });
    const html = renderToStaticMarkup(createElement(MenuPreviewOptionsPanel, {
      open: true, onToggle: () => {}, tab: "features", onTabChange: () => {}, groups, values,
      onFeatureChange: () => {}, onFeatureReset: () => {}, canResetFeatures: false, pending: false, templateKey: "cafe_van_gogh_a", design: {}, onDesignChange: () => {}, album: false,
    }));
    const input = (label: string) => html.match(new RegExp(`<input[^>]*aria-label="${label} 보기"[^>]*>`))?.[0] ?? "";
    assert.ok(input("대표 영역"));
    assert.doesNotMatch(input("대표 영역"), /disabled/);
    if (enabled) assert.doesNotMatch(input("대표 상품"), /disabled/);
    else assert.match(input("대표 상품"), /disabled/);
  }
  const enabled = applyTemplatePreviewOptions(source, { coverPreview: "on" });
  assert.equal(enabled.pageSettings.menu_cover_enabled, true);
  for (const device of ["pc", "tablet", "mobile"] as const) assert.equal(enabled.pageSettings[`menu_cover_visible_${device}`], true);
  assert.deepEqual(source, original, "starter OFF and source data remain unchanged");
});

test("Dining page-description visibility is independent of category descriptions and preserves source copy", () => {
  const source=fixture();source.menuSite.template_key="dining_aube_table_a";
  source.pages[0].description="페이지 소개";source.pages[0].description_visible=true;
  const hidden=applyTemplatePreviewOptions(source,{pageDescriptionsPreview:"off"});
  assert.equal(hidden.pages[0].description,"페이지 소개");assert.equal(hidden.pages[0].description_visible,false);
  assert.equal(hidden.categories[0].description_visible,true);
  const shown=applyTemplatePreviewOptions(hidden,{pageDescriptionsPreview:"on",categoryDescriptionsPreview:"off"});
  assert.equal(shown.pages[0].description_visible,true);assert.equal(shown.pages[0].description,"페이지 소개");
  assert.equal(shown.categories[0].description_visible,false);
  assert.equal(source.pages[0].description_visible,true);assert.equal(source.categories[0].description_visible,true);
  source.pages[0].description=null;
  assert.ok(applyTemplatePreviewOptions(source,{pageDescriptionsPreview:"on"}).pages[0].description);
});


test("MELLOW opt-ins connect the empty-cover example to an existing localized featured item", () => {
  const starter = buildStarterPreviewData("cafe_mocha_forest_a");
  const original = structuredClone(starter);
  assert.equal(getTemplatePreviewOptions(starter, {}).coverPreview, false);
  assert.equal(getTemplatePreviewOptions(starter, {}).featuredPreview, true);
  assert.ok(!starter.menuSite.cover_image_url && !starter.featuredSlides?.length);
  for (const locale of ["ko", "en", "zh", "ja"] as const) {
    const source = applyStarterPreviewLocalization(starter, locale);
    const before = structuredClone(source);
    const coverOnly = applyTemplatePreviewOptions(source, { coverPreview: "on" });
    assert.equal(coverOnly.featuredSlides?.[0].imageUrl, "/placeholders/starter/default-basic-cover.svg");
    assert.equal(coverOnly.featuredSlides?.[0].featuredItemId, source.items[0].id);
    const enabled = applyTemplatePreviewOptions(source, { coverPreview: "on", featuredPreview: "on" });
    const item = enabled.items.find(item => item.id === enabled.featuredSlides?.[0].featuredItemId);
    assert.ok(item?.name && item.description && item.price && item.badge_label, locale);
    assert.equal(item.id, source.items[0].id, "use existing translated starter copy, not an unrelated product");
    const hidden = applyTemplatePreviewOptions(source, { coverPreview: "on", featuredPreview: "off" });
    assert.equal(hidden.pageSettings.featured_item_enabled, false);
    assert.deepEqual(source, before);
  }
  assert.deepEqual(starter, original, "opt-ins never mutate starter/purchased content");
});


test("feature reset restores starter defaults while preserving other preview state and source data", () => {
  const source = fixture();
  source.pageSettings.menu_cover_enabled = false;
  source.pageSettings.featured_item_enabled = false;
  source.menuSite.logo_url = null;
  const original = structuredClone(source);
  const baseline = getTemplatePreviewOptions(source, {});
  const designPreview = JSON.stringify({ pageBackground: "#123456" });
  const retained = { design: "basic-top-row", device: "tablet", orientation: "portrait", lang: "en", page: "2", previewOptions: "features", designPreview, callPreview: "on", orderPreview: "on", layoutMode: "orderedFit" };
  const query = { ...retained, ...Object.fromEntries(DEFAULT_DESIGN_OPTION_KEYS.map(key => [key, [baseline[key] ? "off" : "on"]])) };
  const before = structuredClone(query);
  assert.notDeepEqual(getTemplatePreviewOptions(source, query), baseline);
  const reset = withoutTemplatePreviewFeatureOverrides(query);
  assert.deepEqual(reset, retained);
  assert.deepEqual(query, before);
  assert.deepEqual(getTemplatePreviewOptions(source, reset), baseline);
  assert.equal(getTemplatePreviewOptions(source, reset).coverPreview, false);
  assert.equal(getTemplatePreviewOptions(source, reset).logoPreview, false);
  assert.deepEqual(source, original);
});

test("feature reset is available only for changed catalog options and is disabled while pending", () => {
  for (const [canResetFeatures, pending, disabled] of [[false, false, true], [true, false, false], [true, true, true]] as const) {
    const html = renderToStaticMarkup(createElement(MenuPreviewOptionsPanel, {
      open: true, onToggle() {}, tab: "features", onTabChange() {}, groups: getTemplatePreviewOptionGroups("cafe_design_a"), values: getTemplatePreviewOptions(fixture(), {}),
      onFeatureChange() {}, onFeatureReset() {}, canResetFeatures, pending, templateKey: "cafe_design_a", design: {}, onDesignChange() {}, album: false,
    }));
    const reset = html.match(/<button[^>]*data-preview-feature-reset[^>]*>(?:<svg[\s\S]*?<\/svg>)?기능 초기화<\/button>/)?.[0];
    assert.ok(reset);
    assert.equal(/ disabled=""/.test(reset), disabled);
    assert.doesNotMatch(html, /체험해 보세요|저장되지 않습니다/);
  }
});
