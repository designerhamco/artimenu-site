import assert from "node:assert/strict";
import test from "node:test";
import { diningChipBorder, getDiningChipEditorColors, readDiningChipStyles, readSharedSaleChip, resolveDiningChipStyle, resolveSavedBadgeStyles, saveBadgeStyleDrafts, withSharedSaleChip, withoutSharedSaleChip } from "./menu-chip-colors";
import { DISPLAY_STARTER_CHIP_COLORS } from "./display-menu-design";
import { buildMenuDesignReset, getNeutralDesignAppearance } from "./menu-design-mutation";
import { BADGE_STYLE_KEYS, getDefaultBadgeStyles } from "./template-badge-styles";
import { buildStarterPreviewData } from "./template-starter-preview";

const red = { styleKey: "best" as const, backgroundColor: "#d90000", textColor: "#ffffff" };

test("썸머블루 starter: every ordinary chip is one mint, sale chips keep their own blue", () => {
  const data = buildStarterPreviewData("display_menu_a");
  const styles = resolveSavedBadgeStyles("display_menu_a", data.menuSite.settings, data.menuSite.page_settings);
  for (const key of BADGE_STYLE_KEYS) assert.deepEqual(styles[key], { background_color: "#B8F1EA", text_color: "#064E52" });
  assert.deepEqual([...new Set(data.timeSales?.map(sale => sale.badgeBackgroundColor))], ["#126CA8"]);
  assert.deepEqual(readSharedSaleChip(data.menuSite.page_settings), {});
  assert.deepEqual((buildMenuDesignReset("display_menu_a", {}, {}).pageSettings.design as { chipColors: unknown }).chipColors, DISPLAY_STARTER_CHIP_COLORS);
});

test("changing one kind leaves the others as they looked under the shared colour", () => {
  const page = { menu_cover_enabled: true, design: { koreanFont: "pretendard", chipColors: { generalBackground: "#B8F1EA", generalText: "#064E52", saleBackground: "#126CA8" } } };
  for (const key of ["display_menu_a", "cafe_design_a"]) {
    const settings = { order: true, badge_styles: { new: { background_color: "#111111", text_color: "#FFFFFF" } } }, before = structuredClone({ settings, page });
    const saved = saveBadgeStyleDrafts({ templateKey: key, settings, pageSettings: page, drafts: [red] });
    assert.deepEqual({ settings, page }, before);
    assert.equal(saved.pageChanged, true);
    assert.equal(saved.settings.order, true);
    assert.deepEqual(saved.pageSettings, { menu_cover_enabled: true, design: { koreanFont: "pretendard", chipColors: { saleBackground: "#126CA8" } } });
    const styles = resolveSavedBadgeStyles(key, saved.settings, saved.pageSettings);
    assert.deepEqual(styles.best, { background_color: "#D90000", text_color: "#FFFFFF" });
    assert.deepEqual(styles.new, { background_color: "#B8F1EA", text_color: "#064E52" });
  }
});

test("without a shared colour only the chosen kind is written", () => {
  const saved = saveBadgeStyleDrafts({ templateKey: "cafe_design_a", settings: {}, pageSettings: { design: {} }, drafts: [red] });
  assert.equal(saved.pageChanged, false);
  assert.deepEqual(saved.settings.badge_styles, { best: { background_color: "#D90000", text_color: "#FFFFFF" } });
  assert.deepEqual(resolveSavedBadgeStyles("cafe_design_a", saved.settings, {}).new, getDefaultBadgeStyles("cafe_design_a").new);
});

test("Dining chips: a standard design's filled colours are not chip choices, a chosen kind is", () => {
  assert.deepEqual(readDiningChipStyles(getNeutralDesignAppearance()), {});
  const page = { design: { chipColors: { generalBackground: "#40201A" } } };
  const saved = saveBadgeStyleDrafts({ templateKey: "dining_aube_table_b", settings: {}, pageSettings: page, drafts: [{ styleKey: "recommended", backgroundColor: "", textColor: "#a66d52", borderColor: "#dbc0b2" }] });
  const styles = readDiningChipStyles(saved.settings);
  assert.deepEqual(styles.recommended, { text_color: "#A66D52", border_color: "#DBC0B2" });
  assert.deepEqual(resolveDiningChipStyle(styles.best!), { background_color: "#40201A", text_color: "#FFF8EA", border_color: "#40201A" });
  assert.deepEqual(saved.pageSettings, { design: {} });
  const editor = getDiningChipEditorColors("dining_aube_table_a", {}, {});
  assert.deepEqual(editor.styles, {});
  assert.match(diningChipBorder(editor.ink, editor.page), /^#[0-9A-F]{6}$/);
});

test("a sale colour shared by every sale moves to each sale without changing its look", () => {
  const page = { design: { chipColors: { saleBackground: "#C8191F", generalText: "#FFFFFF" } } };
  const shared = readSharedSaleChip(page);
  assert.deepEqual(shared, { background: "#C8191F", text: "#FFF8EA" });
  assert.deepEqual(withSharedSaleChip({ badge_text: "LUNCH", badge_background_color: "#000000" }, shared), { badge_text: "LUNCH", badge_background_color: "#C8191F", badge_text_color: "#FFF8EA" });
  assert.deepEqual(withoutSharedSaleChip(page), { design: { chipColors: { generalText: "#FFFFFF" } } });
});

test("a new preview background picks readable text instead of the starter's text", async () => {
  const { applyPreviewDesign } = await import("./menu-preview-design");
  const chips = (draft: object) => (applyPreviewDesign(buildStarterPreviewData("display_menu_a"), { chipColors: draft }, false).menuSite.page_settings as { design: { chipColors: unknown } }).design.chipColors;
  assert.deepEqual(chips({ generalBackground: "#101820" }), { generalBackground: "#101820" });
  assert.deepEqual(chips({ generalText: "#000000" }), { generalBackground: "#B8F1EA", generalText: "#000000" });
});

test("a colour chosen for a typed label applies even when the sample item carries the 추천 flag", async () => {
  const { getBadgeStyleForItem } = await import("./template-badge-styles");
  const item = { badge_label: "시그니처", recommended: true };
  const chosen = { background_color: "#D90000", text_color: "#FFFFFF" };
  assert.deepEqual(getBadgeStyleForItem(item, "cafe_design_a", { default: chosen }), chosen);
  assert.deepEqual(getBadgeStyleForItem(item, "display_menu_a"), getDefaultBadgeStyles("display_menu_a").recommended);
});
