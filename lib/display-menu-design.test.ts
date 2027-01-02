import assert from "node:assert/strict";
import test from "node:test";
import { applyBasicEditorPreviewDesign } from "./basic-editor-preview-design";
import { DISPLAY_NATIVE_COLORS, displayStrokeWidth, readDisplayMenuDesign, resolveDisplayStroke } from "./display-menu-design";
import { buildMenuDesignReset } from "./menu-design-mutation";
import { applyPreviewDesign, previewDesignDefaults, type PreviewDesign } from "./menu-preview-design";
import { buildStarterPreviewData } from "./template-starter-preview";

const KEY = "display_menu_a";
const draft: PreviewDesign = {
  pageBackground: "#101820", textColors: { category: "#FFAA00", product: "#FFFFFF", supporting: "#CCCCCC", brand: "#123456" }, textColorGroupsVersion: 2,
  chipColors: { generalBackground: "#222222", saleBackground: "#D90000" }, chipShape: "pill",
  decorations: { priceLeader: { visible: true, width: 3 }, columnDivider: { visible: true }, itemDivider: { visible: true } },
};

test("an untouched or older Display menu keeps the 썸머블루 look, including colours the renderer never used", () => {
  const old = { design: { backgroundColor: "#FF0000", textColors: { product: "#FF0000" }, decorations: { categoryUnderline: { visible: false } } } };
  assert.deepEqual(readDisplayMenuDesign(old), { textColors: {}, decorations: {} });
  assert.deepEqual(resolveDisplayStroke({}, "categoryUnderline"), { width: "max(2px, 0.18519vh)", style: "solid", color: undefined });
  assert.equal(resolveDisplayStroke({}, "priceLeader"), undefined);
  assert.equal(resolveDisplayStroke({}, "columnDivider"), undefined);
  const defaults = previewDesignDefaults(buildStarterPreviewData(KEY));
  assert.equal(defaults.colors.page, "#EFF9F9");
  assert.equal(defaults.textColorDefaults.price, DISPLAY_NATIVE_COLORS.product);
  assert.deepEqual(defaults.decorations, {});
  assert.equal(defaults.decorationVisibilityDefaults?.categoryUnderline, true);
  assert.equal(defaults.decorationVisibilityDefaults?.priceLeader, false);
});

test("the first new edit drops stale colours but keeps fonts and unrelated settings", () => {
  const page = { menu_cover_enabled: true, design: { backgroundColor: "#FF0000", textColors: { product: "#FF0000" }, koreanFont: "noto-serif-kr" } };
  const saved = applyBasicEditorPreviewDesign(page, {}, KEY, { textColors: { category: "#00AA00" } }, false) as { menu_cover_enabled: boolean; design: Record<string, unknown> };
  assert.equal(saved.menu_cover_enabled, true);
  assert.equal(saved.design.koreanFont, "noto-serif-kr");
  assert.deepEqual(readDisplayMenuDesign(saved), { pageBackground: undefined, textColors: { category: "#00AA00" }, decorations: {} });
});

test("the preview and the saved editor store the same Display design and only supported items", () => {
  const source = buildStarterPreviewData(KEY), before = structuredClone(source);
  const preview = applyPreviewDesign(source, draft, false).menuSite.page_settings;
  assert.deepEqual(source, before);
  // Chip colours are a preview-only trial; the design editor saves everything else the same way.
  assert.deepEqual(applyPreviewDesign(source, { ...draft, chipColors: undefined }, false).menuSite.page_settings, applyBasicEditorPreviewDesign(source.menuSite.page_settings, {}, KEY, draft, false));
  const design = readDisplayMenuDesign(preview);
  assert.equal(design.pageBackground, "#101820");
  assert.deepEqual(design.textColors, { category: "#FFAA00", product: "#FFFFFF", supporting: "#CCCCCC" });
  assert.deepEqual(design.decorations, { columnDivider: { visible: true }, priceLeader: { visible: true, width: 3 } });
  // A later edit of one group keeps the others; an empty decoration snapshot restores the native lines.
  const later = readDisplayMenuDesign(applyBasicEditorPreviewDesign(preview, {}, KEY, { textColors: { price: "#00FF00" }, decorations: {} }, false));
  assert.deepEqual(later.textColors, { category: "#FFAA00", product: "#FFFFFF", price: "#00FF00", supporting: "#CCCCCC" });
  assert.deepEqual(later.decorations, {});
  assert.deepEqual(readDisplayMenuDesign(buildMenuDesignReset(KEY, {}, preview).pageSettings), { pageBackground: "#EFF9F9", textColors: {}, decorations: {} });
});

test("line widths are 1080p values that grow with the TV", () => {
  assert.deepEqual([1, 2, 3].map(displayStrokeWidth), ["max(1px, 0.09259vh)", "max(2px, 0.18519vh)", "max(3px, 0.27778vh)"]);
  assert.deepEqual(resolveDisplayStroke({ priceLeader: { visible: true } }, "priceLeader"), { width: displayStrokeWidth(2), style: "dotted", color: undefined });
  assert.deepEqual(resolveDisplayStroke({ columnDivider: { visible: true } }, "columnDivider"), { width: displayStrokeWidth(2), style: "solid", color: undefined });
  assert.equal(resolveDisplayStroke({ categoryUnderline: { visible: false } }, "categoryUnderline"), undefined);
});
