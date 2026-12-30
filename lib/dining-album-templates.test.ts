import test from "node:test";
import assert from "node:assert/strict";
import { getDiningNativeColors, getDiningStarterCoverOpacity, isDiningSidebarTemplate } from "./aube-table";
import { getStarterPageSettings, getStarterPreset } from "./menu-starter-presets";
import { buildMenuDesignReset } from "./menu-design-mutation";
import { isAlbumMenuDesign } from "./menu-design-policy";
import { getMenuNoticeRows } from "./menu-notices";
import { applyTemplatePreviewOptions } from "./template-preview-data";
import { buildStarterPreviewData } from "./template-starter-preview";

test("SALADIA is a left-navigation album and SUACHU a full-page album", () => {
  assert.deepEqual(["dining_saladia_a", "dining_suachu_a"].map(isDiningSidebarTemplate), [true, false]);
  for (const key of ["dining_saladia_a", "dining_suachu_a"]) assert.equal(isAlbumMenuDesign(key, key), true);
  assert.equal(getDiningNativeColors("dining_saladia_a").sidebarActive, "#DDE650");
});

test("the cover text switch is off only where the cover picture carries the words", () => {
  const settings = (key: string) => getStarterPageSettings(getStarterPreset(key, null)) as Record<string, unknown>;
  assert.equal(settings("dining_saladia_a").cover_text_visible, false);
  for (const key of ["dining_suachu_a", "dining_aube_table_a", "dining_aube_table_b"]) assert.notEqual(settings(key).cover_text_visible, false, key);
});

test("resetting the design brings back the starter cover tint", () => {
  for (const [key, opacity] of [["dining_saladia_a", 0], ["dining_suachu_a", 0], ["dining_aube_table_a", 75]] as const) {
    assert.equal(getDiningStarterCoverOpacity(key), opacity);
    const reset = buildMenuDesignReset(key, {}, { multi_page_cover_background_opacity: 40, cover_text_visible: false });
    assert.equal(reset.pageSettings.multi_page_cover_background_opacity, opacity);
    assert.equal(reset.pageSettings.cover_text_visible, false, "a design reset keeps the owner's cover text choice");
  }
});

test("SUACHU centres its course page and never looks limited to four menus", () => {
  const pages = getStarterPreset("dining_suachu_a", null).pages;
  const course = pages.find(page => page.categories.some(category => category.course_price != null));
  assert.equal(course?.text_alignment, "center");
  assert.deepEqual(pages.filter(page => page !== course).map(page => page.categories.map(category => category.items.length)), [[8], [8, 4], [4]]);
});

test("SALADIA food pages hold six menus and its drinks page four", () => {
  assert.deepEqual(getStarterPreset("dining_saladia_a", null).pages.map(page => page.categories.map(category => category.items.length)), [[6], [6], [6], [4]]);
});

test("a Dining cover without its picture still has a title, a description and three notices", () => {
  for (const key of ["dining_aube_table_a", "dining_aube_table_b", "dining_suachu_a", "dining_saladia_a", "dining_artiplate_a", "dining_maison_hazel_a", "dining_wild_crust_a"] as const) {
    const site = applyTemplatePreviewOptions(buildStarterPreviewData(key), { coverImagesPreview: "off" }).menuSite;
    assert.ok(site.menu_cover_title && site.menu_cover_description, key);
    assert.equal(getMenuNoticeRows(site).length, 3, key);
  }
  assert.deepEqual(getMenuNoticeRows(buildStarterPreviewData("dining_artiplate_a").menuSite), [], "the notices stay off while the picture shows");
});
