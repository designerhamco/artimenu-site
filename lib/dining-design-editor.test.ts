import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import MenuAppearanceScope from "../components/menu-templates/shared/MenuAppearanceScope";
import { applyBasicEditorPreviewDesign } from "./basic-editor-preview-design";
import { buildMenuDesignReset } from "./menu-design-mutation";
import { readPreviewDesign, serializePreviewDesign } from "./menu-preview-design";
import { readMenuSurfaceSettings } from "./menu-design-surfaces";
import { DINING_PAGE_NAV_INK, getDiningPageNavInk, menuColorContrast } from "./menu-interaction-theme";

// Dining 디자인 편집 (2026-12-03): the design editor window saves the same keys as the old Dining 디자인 form,
// plus 커버 배경색 진하기 moved from the 커버 페이지 tab.
test("Dining editor draft keeps cover opacity as a 0–100 integer", () => {
  assert.equal(readPreviewDesign({ coverBackgroundOpacity: 40 }).coverBackgroundOpacity, 40);
  assert.equal(readPreviewDesign({ coverBackgroundOpacity: 0 }).coverBackgroundOpacity, 0);
  assert.equal(readPreviewDesign({ coverBackgroundOpacity: 101 }).coverBackgroundOpacity, undefined);
  assert.equal(readPreviewDesign({ coverBackgroundOpacity: 12.5 }).coverBackgroundOpacity, undefined);
  assert.equal(serializePreviewDesign({ coverBackgroundOpacity: 0 }), JSON.stringify({ coverBackgroundOpacity: 0 }));
});

test("Dining editor save writes surfaces, cover opacity and text colours to the saved keys", () => {
  const page = { multi_page_cover_background_color: "#401E24", multi_page_cover_background_opacity: 75, cover_image_visible: true, design: { appearance: { chipShape: "soft" } } };
  const saved = applyBasicEditorPreviewDesign(page, {}, "dining_aube_table_b", {
    pageBackground: "#FAF7F2", coverBackground: "#102030", sidebarBackground: "#302010", coverBackgroundOpacity: 40,
    textColors: { category: "#AA0011", price: "#112233" },
  }, false) as Record<string, unknown>;
  assert.equal(saved.multi_page_cover_background_opacity, 40);
  assert.equal(saved.cover_image_visible, true);
  assert.deepEqual(readMenuSurfaceSettings(saved), { pageBackground: "#FAF7F2", sidebarBackground: "#302010", coverBackground: "#102030" });
  const design = saved.design as Record<string, unknown>;
  assert.equal((design.textColors as Record<string, string>).category, "#AA0011");
  assert.equal(design.diningTextColorGroupsVersion, 3);
  assert.equal(design.chipColors, undefined);
  assert.deepEqual(design.appearance, { chipShape: "soft" });
});

test("Dining editor save without a cover opacity keeps the saved value", () => {
  const saved = applyBasicEditorPreviewDesign({ multi_page_cover_background_opacity: 61 }, {}, "dining_aube_table_a", { fontFamily: { ko: "pretendard" } }, false) as Record<string, unknown>;
  assert.equal(saved.multi_page_cover_background_opacity, 61);
});

test("Dining design reset restores the starter cover opacity with the colours", () => {
  assert.equal(buildMenuDesignReset("dining_aube_table_a", {}, { multi_page_cover_background_opacity: 20 }).pageSettings.multi_page_cover_background_opacity, 75);
  assert.equal(buildMenuDesignReset("dining_aube_table_a", { menu_design_id: "dining-full-page" }, { multi_page_cover_background_opacity: 20 }).pageSettings.multi_page_cover_background_opacity, 90);
  assert.equal(buildMenuDesignReset("cafe_design_a", {}, { multi_page_cover_background_opacity: 20 }).pageSettings.multi_page_cover_background_opacity, 20);
});

test("Left-navigation colours: 메뉴 버튼 색 and 글자색 save beside the background and reset with the template", () => {
  const saved = applyBasicEditorPreviewDesign({ design: { sidebarBackgroundColor: "#302010" } }, {}, "dining_aube_table_b", { sidebarActive: "#c0a080", sidebarText: "#fff8ee" }, false);
  assert.deepEqual(readMenuSurfaceSettings(saved), { sidebarBackground: "#302010", sidebarActive: "#C0A080", sidebarText: "#FFF8EE", coverBackground: "#401E24" });
  // The paged layout has no navigation, so it never stores these colours.
  const paged = applyBasicEditorPreviewDesign({}, {}, "dining_aube_table_a", { pageBackground: "#FAF7F2", sidebarActive: "#c0a080" }, false);
  assert.equal(readMenuSurfaceSettings(paged).sidebarActive, undefined);
});

test("The design editor never saves 텍스트칩 colours (2026-12-29); a colour saved before stays", () => {
  for (const key of ["dining_aube_table_a", "cafe_design_a", "display_menu_a"]) {
    assert.deepEqual(applyBasicEditorPreviewDesign({}, {}, key, { chipColors: { generalBackground: "#0d172a", saleBackground: "#ff0000" } }, false), {});
    const old = { design: { chipColors: { generalBackground: "#0D172A" } } };
    assert.deepEqual(applyBasicEditorPreviewDesign(old, {}, key, { chipColors: { generalBackground: "#ffffff" } }, false), old);
  }
});

test("the paged Dining bottom fade follows the saved page background and stays white without one", async () => {
  const css = await readFile(new URL("../components/menu-templates/DiningAubeTableA.css", import.meta.url), "utf8");
  const fade = css.split("\n").find((line) => line.startsWith(".aube-table-bottom-fade {") && line.includes("background:"));
  assert.ok(fade);
  assert.equal(fade.match(/var\(--menu-design-page-rgb, 255, 255, 255\)/g)?.length, 3);
  assert.doesNotMatch(fade.replaceAll("var(--menu-design-page-rgb, 255, 255, 255)", ""), /255|#fff/i);

  const channels = (pageSettings: unknown) => {
    const props = { pageSettings, templateKey: "dining_aube_table_a", children: null };
    return renderToStaticMarkup(createElement(MenuAppearanceScope, props)).match(/--menu-design-page-rgb:([^;"]+)/)?.[1];
  };
  const saved = applyBasicEditorPreviewDesign({}, {}, "dining_aube_table_a", { pageBackground: "#1E2B26" }, false);
  assert.equal(channels(saved), "30, 43, 38");
  assert.equal(channels({}), undefined);
});

test("Dining PREV · NEXT keep their gray where it reads and switch only on backgrounds where it is too faint", () => {
  assert.equal(getDiningPageNavInk("#FFFFFF"), undefined);
  assert.equal(getDiningPageNavInk("#FAF7F2"), undefined);
  assert.equal(getDiningPageNavInk("#1E2B26"), "#ffffff");
  for (const page of ["#1E2B26", "#F3D9C6", "#401E24", "#C5A165"]) {
    assert.ok(menuColorContrast(getDiningPageNavInk(page) ?? DINING_PAGE_NAV_INK, page) >= 4.5, page);
  }
});
