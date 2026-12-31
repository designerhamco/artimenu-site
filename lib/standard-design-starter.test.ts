import { getBasicStandardCategories, BASIC_STANDARD_SET_COPY } from "./basic-standard-sample";
import { BASIC_STANDARD_INTRO } from "./menu-ui-copy";
import { getStandardDesignSampleTemplateKey } from "./standard-design-copy";
import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_DESIGN_REVIEWS } from "./menu-design-policy";
import { createStarterMenuData, getStarterPreset } from "./menu-starter-presets";
import { getStarterTranslationCopy } from "./standard-design-starter";
import { getMenuDesignDisplayName, getSavedMenuDesign } from "./menu-design-identity";
import { applyTemplatePreviewOptions } from "./template-preview-data";
import { getTemplatePreviewOptions } from "./template-preview-options";
import { buildStarterPreviewData } from "./template-starter-preview";
import { ensurePurchasedMenuStarter } from "./server/purchased-menu-provisioning";

import { StarterClient } from "./test-support/starter-provisioning-client";

// Display saves its own pages and sample; see display-standard.test.ts.
for (const design of DEFAULT_DESIGN_REVIEWS.filter(design => design.renderer !== "display_menu_a")) {
  test(`${design.id}: purchased starter is neutral, keeps stable links and merchant fields`, async () => {
    const native = structuredClone(getStarterPreset(design.renderer));
    const preset = getStarterPreset(design.renderer, null, null, design.id);
    const sample = getStarterPreset(getStandardDesignSampleTemplateKey(design));
    assert.deepEqual(getStarterPreset(design.renderer), native);
    assert.equal(preset.design_id, design.id);
    assert.match(preset.site.cover_image_url, /^\/placeholders\/starter\//);
    assert.equal(preset.site.settings?.footer_notice_2, "알레르기가 있다면 주문 전 알려주세요.");
    assert.equal(preset.pages.length, native.pages.length);
    assert.deepEqual(preset.pages.flatMap(p => p.categories.flatMap(c => c.items.map(i => i.key))), design.renderer === "cafe_design_a" ? getBasicStandardCategories(design.itemLayout !== "album").flatMap(c => c.items.map(i => i.key)) : sample.pages.flatMap(p => p.categories.flatMap(c => c.items.map(i => i.key))));
    const client = new StarterClient();
    const result = await createStarterMenuData(client as never, "new-menu", design.renderer, null, null, "business_basic_single_monthly", {designId: design.id});
    assert.equal(result.created, true);
    assert.equal(client.site.restaurant_name, "고객 매장");
    assert.equal(client.site.restaurant_address, "고객 주소");
    assert.equal(client.site.restaurant_phone, "고객 전화");
    assert.deepEqual((client.site.settings as Record<string, unknown>).table_order, {orderEnabled: true});
    const rows = client.rows.get("menu_items") ?? [];
    assert.equal(rows.length, preset.pages.reduce((n, p) => n + p.categories.reduce((m, c) => m + c.items.length, 0) + (p.direct_items?.length ?? 0), 0));
    assert.ok(rows.every(row => !/리얼 맛차|REAL MATCHA|오브 테이블/.test(String(row.name))));
    assert.ok(rows.every(row => row.image_url === null || /^\/menu-templates\/standard\/[a-z-]+\.webp$/.test(String(row.image_url))));
    assert.match(getMenuDesignDisplayName(design.renderer, null, {menu_design_id: design.id}), /^기본 디자인/);
    const snapshot = structuredClone([...client.rows]);
    assert.equal((await createStarterMenuData(client as never, "new-menu", design.renderer, null, null, "business_basic_single_monthly", {designId: design.id})).created, false);
    assert.deepEqual([...client.rows], snapshot);
    if (design.renderer === "cafe_design_a") {
      const isAlbum = design.itemLayout === "album";
      const preview = buildStarterPreviewData(design.renderer, null, design.id);
      const defaults = getTemplatePreviewOptions(preview, {});
      assert.equal(defaults.imagesPreview, isAlbum);
      assert.equal(defaults.categoryDescriptionsPreview, isAlbum);
      const withOptionsOn = applyTemplatePreviewOptions(preview, { imagesPreview: "on", categoryDescriptionsPreview: "on" });
      assert.ok(withOptionsOn.items.some(item => item.image_url));
      assert.ok(withOptionsOn.categories.every(category => category.description_visible && category.description));
      assert.doesNotMatch(BASIC_STANDARD_INTRO, /[\r\n]/);
      assert.equal(client.site.brand_description, BASIC_STANDARD_INTRO);
      assert.equal(preview.menuSite.brand_description, BASIC_STANDARD_INTRO);
      const fallbackItem = preset.pages.flatMap(page => page.categories.flatMap(category => category.items))
        .find(item => item.key === preset.featured_item_key);
      assert.equal(fallbackItem?.name, "그릴 치킨 플레이트");
      const categories = client.rows.get("menu_categories") ?? [];
      assert.deepEqual(categories.map(row => row.name), ["MAIN", "SIDES", "DESSERTS", "DRINKS"]);
      assert.ok(categories.every(row => row.description_visible === isAlbum && row.description));
      assert.equal(rows.some(row => Boolean(row.image_url)), isAlbum);
      assert.equal(rows[0].name, "그릴 치킨 플레이트");
      assert.equal(rows.length, 16);
      assert.ok(rows.every(row => !String(row.name).includes("단품/세트")));
      const columns = client.rows.get("menu_category_price_columns") ?? [];
      assert.equal(columns.length, design.itemLayout === "album" ? 0 : 2);
      for (const category of categories) {
        const items = rows.filter(row => row.category_id === category.id);
        const labels = columns.filter(column => column.category_id === category.id).map(column => column.label);
        const main: boolean = category.name === "MAIN" && design.itemLayout !== "album";
        assert.deepEqual(labels, main ? ["단품", "세트"] : []);
        for (const item of items) {
          const values = (client.rows.get("menu_item_price_column_values") ?? []).filter(value => value.menu_item_id === item.id);
          assert.equal(values.length, main ? 2 : 0);
          if (main) {
            assert.deepEqual(values.map(value => value.price), [item.price, Number(item.price) + 3000]);
            assert.ok(String(item.description).endsWith(BASIC_STANDARD_SET_COPY));
          }
          assert.equal(item.price_note, category.name === "DRINKS" ? "ICE ONLY" : null);
          assert.equal((client.rows.get("menu_item_price_options") ?? []).filter(value => value.menu_item_id === item.id).length, 0);
        }
      }
      if (["basic-top-row", "basic-top-row-left-logo"].includes(design.id)) assert.equal(preset.menu_cover_enabled, false);
      assert.ok((client.rows.get("menu_site_translations") ?? []).every(row => row.restaurant_name === null));
      const translations = getStarterTranslationCopy(preset)!;
      const localizedCategoryNames = {
        en: ["MAIN", "SIDES", "DESSERTS", "DRINKS"],
        zh: ["主食", "配菜", "甜点", "饮品"],
        ja: ["メイン", "サイド", "デザート", "ドリンク"],
      };
      for (const locale of ["en", "zh", "ja"] as const) {
        const intro = translations[locale].site.brandDescription;
        assert.doesNotMatch(intro, /[\r\n]/);
        assert.doesNotMatch(intro, /[가-힣]/);
        assert.deepEqual(Object.values(translations[locale].categoryNames), localizedCategoryNames[locale]);
        assert.doesNotMatch(JSON.stringify(translations[locale].site), /REAL.?MATCHA|real\.matcha|济州|済州/);
        assert.doesNotMatch(JSON.stringify(translations[locale].items), /Real Matcha|真抹茶|リアル抹茶|[가-힣]/);
        assert.equal(Object.keys(translations[locale].items).length, 16);
      }
    }
  });
}

test("designer selection and legacy label keep native sample assets", () => {
  const native = getStarterPreset("cafe_design_a");
  assert.deepEqual(getStarterPreset("cafe_design_a", null, null, "cafe_design_a"), native);
  assert.match(native.site.cover_image_url, /real-matcha/);
  assert.match(getMenuDesignDisplayName("cafe_design_a"), /REAL MATCHA/);
  assert.equal(getSavedMenuDesign("cafe_design_a", {menu_design_id: "dining-full-page"}), null);
  assert.throws(() => getStarterPreset("cafe_design_a", null, null, "dining-full-page"), /일치하지/);
});

test("payment recovery forwards the purchased design instead of the shared renderer sample", async () => {
  const client = new StarterClient();
  await ensurePurchasedMenuStarter(client as never, {menuSiteId: "recovered", templateKey: "cafe_design_a", productKey: "business_basic_single_monthly", designId: "basic-first-column"});
  assert.equal(client.rows.get("menu_items")?.[0].name, "그릴 치킨 플레이트");
  assert.equal(client.site.brand_description, BASIC_STANDARD_INTRO);
});
