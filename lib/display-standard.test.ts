import assert from "node:assert/strict";
import test from "node:test";
import { getCatalogDesign } from "./catalog-designs";
import { getDisplayMenuPageQuality, getDisplayMenuQualityCopy } from "./display-menu-quality";
import { normalizeMenuPageDisplaySettings } from "./display-page-settings";
import { getDisplayStarterDesignId } from "./display-starter-design";
import { getDefaultDesignReview } from "./menu-design-policy";
import { buildMenuDesignMutation, buildMenuDesignReset } from "./menu-design-mutation";
import { getMenuDesignDisplayName } from "./menu-design-identity";
import { createStarterMenuData, getStarterPreset } from "./menu-starter-presets";
import { applyStarterPreviewLocalization } from "./template-demo-data/starter-preview-localization";
import { getTemplatePreviewOptionGroups } from "./template-preview-options";
import { buildStarterPreviewData } from "./template-starter-preview";
import { StarterClient } from "./test-support/starter-provisioning-client";

const IDS = ["display-screen", "display-screen-album"] as const;

for (const id of IDS) {
  const album = id === "display-screen-album";
  test(`${id}: a new menu starts with its own neutral pages and keeps the merchant's name`, async () => {
    const client = new StarterClient();
    client.site = { ...client.site, template_key: "display_menu_a", settings: {} };
    const result = await createStarterMenuData(client as never, "new-display", "display_menu_a", null, null, "business_display_monthly", { designId: id });
    assert.equal(result.created, true);
    assert.equal(client.site.restaurant_name, "고객 매장");
    assert.equal((client.site.settings as Record<string, unknown>).menu_design_id, id);
    const items = client.rows.get("menu_items") ?? [];
    assert.ok(items.length > 0 && items.every(item => album ? String(item.image_url).startsWith("/menu-templates/standard/") : item.image_url === null));
    assert.deepEqual((client.rows.get("menu_pages") ?? []).map(page => normalizeMenuPageDisplaySettings(page.display_settings).pageType === "promotion"), album ? [false, false, false, true] : [false, false, true]);
    assert.match(getMenuDesignDisplayName("display_menu_a", null, { menu_design_id: id }), /^기본 디자인/);
  });

  test(`${id}: every sample word is translated`, () => {
    const source = buildStarterPreviewData("display_menu_a", null, id);
    for (const locale of ["en", "zh", "ja"] as const) {
      const data = applyStarterPreviewLocalization(source, locale);
      const words = [...data.pages.map(page => page.title), ...data.categories.flatMap(category => [category.name, ...category.priceColumns.map(column => column.label)]),
        ...data.items.flatMap(item => [item.name, item.badge_label]), ...data.timeSales.flatMap(sale => [sale.badgeText, sale.displayText])];
      for (const word of words) assert.doesNotMatch(word ?? "", /[가-힣]/, `${locale}: ${word}`);
    }
  });

  test(`${id}: editor sample, purchase link and design reset stay on this design`, () => {
    const preset = getStarterPreset("display_menu_a", null, null, id);
    assert.equal(preset.design_id, id);
    assert.deepEqual(preset.pages.map(page => page.title), album ? ["식사 메뉴", "디저트·음료"] : ["전체 메뉴"]);
    assert.equal(getCatalogDesign(id)?.startHref, `/apply/display?template=display_menu_a&design=${id}`);
    assert.equal(getDisplayStarterDesignId(id, "display_menu_a"), id);
    const reset = buildMenuDesignReset("display_menu_a", { menu_design_id: id }, { design: { chipColors: { generalBackground: "#FF0000" } } });
    assert.equal((reset.pageSettings.design as Record<string, unknown> | undefined)?.chipColors, undefined);
    assert.ok(reset.settings.badge_styles);
    const swapped = buildMenuDesignMutation({ settings: {}, pageSettings: { design: { chipColors: { generalBackground: "#0E7C86" } } }, templateKey: "display_menu_a", brandColor: null, targetId: id });
    assert.equal(swapped.settings.menu_design_id, id);
    const back = buildMenuDesignMutation({ settings: swapped.settings, pageSettings: swapped.pageSettings, templateKey: "display_menu_a", brandColor: swapped.brandColor, targetId: "display_menu_a" });
    assert.deepEqual((back.pageSettings.design as Record<string, unknown>).chipColors, { generalBackground: "#0E7C86" });
  });
}

test("a Display order accepts only Display designs and defaults to the template itself", () => {
  assert.equal(getDisplayStarterDesignId("", "display_menu_a"), "display_menu_a");
  assert.equal(getDisplayStarterDesignId("display_menu_a", "display_menu_a"), "display_menu_a");
  assert.equal(getDisplayStarterDesignId("basic-first-column", "display_menu_a"), null);
  assert.equal(getDisplayStarterDesignId("unknown", "display_menu_a"), null);
});

test("only the album offers the photo choice", () => {
  const keys = (id?: string) => getTemplatePreviewOptionGroups("display_menu_a", getDefaultDesignReview(id, "display_menu_a")).flatMap(group => group.choices.map(([key]) => key));
  assert.ok(keys("display-screen-album").includes("imagesPreview"));
  assert.ok(!keys("display-screen").includes("imagesPreview") && !keys().includes("imagesPreview"));
});

test("the album quantity notice counts photos on the whole screen", () => {
  const quality = (count: number, layoutType: "full_menu" | "split_image_menu" = "full_menu") => getDisplayMenuPageQuality({
    album: true, layoutType, categories: [{ id: "a" }], items: Array.from({ length: count }, () => ({ category_id: "a" })) });
  assert.deepEqual([8, 9, 17].map(count => quality(count).level), ["ok", "many", "tooMany"]);
  assert.deepEqual([4, 5, 9].map(count => quality(count, "split_image_menu").level), ["ok", "many", "tooMany"]);
  assert.match(getDisplayMenuQualityCopy(quality(9))!.body, /8개까지/);
});
