import assert from "node:assert/strict";
import test from "node:test";
import { applyBasicEditorPreviewDesign } from "./basic-editor-preview-design";
import { buildMenuDesignReset } from "./menu-design-mutation";
import { readPreviewDesign, serializePreviewDesign } from "./menu-preview-design";
import { readMenuSurfaceSettings } from "./menu-design-surfaces";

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

test("Dining 텍스트칩 colours: background, border and text are saved; sale colours are not", () => {
  const saved = applyBasicEditorPreviewDesign({}, {}, "dining_aube_table_a", { chipColors: { generalBackground: "#0d172a", generalBorder: "#c5a165", generalText: "#c5a165", saleBackground: "#ff0000" } }, false) as { design: { chipColors: unknown } };
  assert.deepEqual(saved.design.chipColors, { generalBackground: "#0D172A", generalText: "#C5A165", generalBorder: "#C5A165" });
  const basic = applyBasicEditorPreviewDesign({}, {}, "cafe_design_a", { chipColors: { generalBackground: "#0d172a", generalBorder: "#c5a165" } }, false) as { design: { chipColors: unknown } };
  assert.deepEqual(basic.design.chipColors, { generalBackground: "#0D172A" });
});
