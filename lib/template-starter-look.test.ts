import test from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { catalogDesigns } from "./catalog-designs";
import { isAubeTableTemplate } from "./aube-table";
import { getDiningChipEditorColors, readSharedSaleChip, resolveSavedBadgeStyles } from "./menu-chip-colors";
import { buildMenuDesignMutation, buildMenuDesignReset } from "./menu-design-mutation";
import { readMenuDecorations } from "./menu-decorations";
import { resolveMenuAppearance } from "./menu-appearance";
import { getMenuDesignBackgrounds } from "./template-background-colors";
import { getCustomTypographySettings, mergeTypographySettings } from "./template-typography-presets";
import { resolvedMenuTextColors } from "./menu-text-colors";
import { buildStarterPreviewData } from "./template-starter-preview";
import { getTemplateStarterLook } from "./template-starter-look";
import { TEMPLATE_CATEGORIES, type TemplateKey } from "./templates";

const record = (value: unknown) => (value ?? {}) as Record<string, unknown>;
/** Everything the owner can set in the design editor, as the menu shows it. */
function look(key: string, settings: unknown, page: unknown) {
  return JSON.parse(JSON.stringify({
    chips: isAubeTableTemplate(key) ? getDiningChipEditorColors(key, settings, page) : resolveSavedBadgeStyles(key, settings, page),
    sale: readSharedSaleChip(page),
    backgrounds: getMenuDesignBackgrounds(key, page),
    fonts: mergeTypographySettings(key, getCustomTypographySettings(settings, page)),
    text: resolvedMenuTextColors(page, isAubeTableTemplate(key)),
    decorations: readMenuDecorations(page),
    shapes: resolveMenuAppearance(page, key),
    cover: isAubeTableTemplate(key) ? record(page).multi_page_cover_background_color ?? null : null,
    coverText: record(record(page).design).coverDescriptionColor ?? null,
  }));
}

const designers = catalogDesigns.filter(design => design.kind === "designer");

test("템플릿을 교체하거나 디자인을 초기화하면 새로 산 메뉴판(미리보기)과 같은 색·글꼴·장식이다", () => {
  for (const design of designers) {
    const key = design.templateKey, site = buildStarterPreviewData(key as TemplateKey).menuSite;
    const bought = look(key, { ...record(site.settings), menu_design_id: design.id }, site.page_settings);
    const from = designers.find(other => other.service === design.service && other.id !== design.id)!;
    const other = buildStarterPreviewData(from.templateKey as TemplateKey).menuSite;
    const swapped = buildMenuDesignMutation({ settings: { ...record(other.settings), menu_design_id: from.id }, pageSettings: other.page_settings, templateKey: from.templateKey, brandColor: null, targetId: design.id });
    assert.deepEqual(look(key, swapped.settings, swapped.pageSettings), bought, `${design.id} 교체`);
    if (isAubeTableTemplate(key)) assert.equal(record(swapped.pageSettings).multi_page_cover_background_opacity, record(site.page_settings).multi_page_cover_background_opacity, `${design.id} 교체 커버 진하기`);
    const messy = { ...record(site.page_settings), multi_page_cover_background_color: "#123456", multi_page_cover_background_opacity: 33, design: { backgroundColor: "#123456", chipColors: { generalBackground: "#FF0000" }, textColors: { category: "#00FF00" } } };
    const reset = buildMenuDesignReset(key, { menu_design_id: design.id, badge_styles: { best: { background_color: "#FF0000", text_color: "#00FF00" } } }, messy);
    assert.deepEqual(look(key, reset.settings, reset.pageSettings), bought, `${design.id} 초기화`);
    if (isAubeTableTemplate(key)) assert.equal(record(reset.pageSettings).multi_page_cover_background_opacity, record(site.page_settings).multi_page_cover_background_opacity, `${design.id} 커버 진하기`);
  }
});

test("직접 고른 색은 다른 템플릿에 다녀와도 그대로다", () => {
  const mine = { design: { backgroundColor: "#123456", chipColors: { generalBackground: "#FF0000", generalText: "#FFFFFF" } } };
  const away = buildMenuDesignMutation({ settings: { menu_design_id: "display_menu_a" }, pageSettings: mine, templateKey: "display_menu_a", brandColor: null, targetId: "display_burger_a" });
  const back = buildMenuDesignMutation({ settings: away.settings, pageSettings: away.pageSettings, templateKey: "display_burger_a", brandColor: away.brandColor, targetId: "display_menu_a" });
  assert.deepEqual(back.pageSettings.design, mine.design);
});

test("다이닝 커버 배경 진하기는 템플릿마다 따로 기억한다", () => {
  const swap = (from: { settings: unknown; pageSettings: unknown }, templateKey: string, targetId: string) => buildMenuDesignMutation({ ...from, templateKey, brandColor: null, targetId });
  const opacity = (value: { pageSettings: unknown }) => record(value.pageSettings).multi_page_cover_background_opacity;
  const start = { settings: { menu_design_id: "dining_aube_table_a" }, pageSettings: { multi_page_cover_background_color: "#0D172A", multi_page_cover_background_opacity: 30 } };
  const away = swap(start, "dining_aube_table_a", "dining_aube_table_b");
  assert.equal(opacity(away), 100);
  assert.equal(opacity(swap(away, "dining_aube_table_b", "dining_aube_table_a")), 30);
  // A design saved before the strength was kept starts from its own default, not the previous template's.
  const old = { settings: { menu_design_id: "dining_aube_table_b", menu_design_snapshots: { dining_aube_table_a: { design: {}, typography: null, badge_styles: null, brand_color: null, cover_background_color: "#0D172A" } } }, pageSettings: { multi_page_cover_background_opacity: 100 } };
  assert.equal(opacity(swap(old, "dining_aube_table_b", "dining_aube_table_a")), 75);
  const plain = swap(start, "dining_aube_table_a", "dining-full-page");
  assert.equal(opacity(plain), 90);
});

test("예전 템플릿 이름이어도 기본 색을 읽을 때 멈추지 않는다", () => {
  for (const key of TEMPLATE_CATEGORIES.flatMap(category => category.templates.map(template => template.key))) assert.ok(getTemplateStarterLook(key).design, key);
});

test("베이직·다이닝·디스플레이 모두 디자인 초기화 버튼이 저장으로 이어진다", () => {
  const page = readFileSync("app/mypage/menus/[menuId]/edit/page.tsx", "utf8");
  assert.match(page, /const usesDesignEditor = useBasicEditorLayout \|\| isAubeTable \|\| isDisplayMenuTemplate\(site\.template_key\);/);
  // Every tab form passes the pending reset on to its save action.
  assert.equal(page.match(/pendingDesignReset && <input type="hidden" name="basic_design_reset"/g)?.length, page.match(/<form id="design-settings-form"/g)?.length);
});
