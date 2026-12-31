import assert from "node:assert/strict";
import test from "node:test";

import { getStarterPreset } from "./menu-starter-presets";
import { MAX_TIME_SALES_PER_MENU_SITE } from "./menu-time-sale-validation";
import { getMaxTimeSalesForTemplate, isTimeSaleTemplate } from "./menu-time-sales";
import { getCoverDescription, getCoverTabLabel, getCoverToggleLabel, getTemplateCapabilities, type TemplateMenuCoverMode } from "./template-capabilities";
import { mergeTypographySettings } from "./template-typography-presets";
import { getTemplateByKey } from "./templates";

const BASIC_FEATURE_EXPECTATIONS = {

  cafe_design_a: { widgets: true, images: true, starterImages: false, starterBadges: true, priceOptions: true, cover: "section", timeSales: 2, soldOut: 0 },
  cafe_mocha_forest_a: { widgets: true, images: true, starterImages: false, starterBadges: true, priceOptions: true, cover: "section", timeSales: 2, soldOut: 0 },
  cafe_sunday_line_a: { widgets: true, images: true, starterImages: false, starterBadges: true, priceOptions: true, cover: "section", timeSales: 2, soldOut: 0 },
  cafe_van_gogh_a: { widgets: true, images: true, starterImages: true, starterBadges: false, priceOptions: true, cover: "section", timeSales: 2, soldOut: 0 },
  cafe_round_focus_a: { widgets: true, images: true, starterImages: true, starterBadges: true, priceOptions: true, cover: "section", timeSales: 2, soldOut: 0 },
  fast_food_loop_bagel_a: { widgets: true, images: true, starterImages: true, starterBadges: true, priceOptions: true, cover: "section", timeSales: 2, soldOut: 0 },
  cafe_brew_chapter_a: { widgets: false, images: true, starterImages: true, starterBadges: true, priceOptions: true, cover: "page", timeSales: 1, soldOut: 1 },
  cafe_noir_a: { widgets: false, images: false, starterImages: false, starterBadges: true, priceOptions: false, cover: "none", timeSales: 0, soldOut: 0 },
} as const satisfies Record<string, {
  widgets: boolean;
  images: boolean;
  starterImages: boolean;
  starterBadges: boolean;
  priceOptions: boolean;
  cover: TemplateMenuCoverMode;
  timeSales: number;
  soldOut: number;
}>;

test("Basic launch templates keep their approved feature capability matrix", () => {
  for (const [templateKey, expected] of Object.entries(BASIC_FEATURE_EXPECTATIONS)) {
    const capabilities = getTemplateCapabilities(templateKey);
    assert.equal(capabilities.menuWidgets.enabled, expected.widgets, `${templateKey}: widgets`);
    assert.equal(capabilities.menuItemImages, expected.images, `${templateKey}: images`);
    assert.equal(capabilities.itemBadges, true, `${templateKey}: badges`);
    assert.equal(capabilities.priceOptions, expected.priceOptions, `${templateKey}: price options`);
    assert.equal(capabilities.menuCover.coverMode, expected.cover, `${templateKey}: cover`);
  }
});

test("Basic launch starters retain the fixture evidence used by feature QA", () => {
  for (const [templateKey, expected] of Object.entries(BASIC_FEATURE_EXPECTATIONS)) {
    const template = getTemplateByKey(templateKey);
    const preset = getStarterPreset(templateKey, template.categoryLabel, template.template_category);
    const items = preset.pages.flatMap((page) => page.categories.flatMap((category) => category.items));

    assert.ok(items.length > 0, `${templateKey}: menu items`);
    assert.equal(preset.time_sales?.length ?? 0, expected.timeSales, `${templateKey}: time sales`);
    assert.equal(items.filter((item) => item.is_sold_out).length, expected.soldOut, `${templateKey}: sold out`);
    assert.equal(items.some((item) => item.badge_label), expected.starterBadges, `${templateKey}: badge`);
    assert.equal(items.some((item) => item.image_url), expected.starterImages, `${templateKey}: starter images`);
    assert.equal(Boolean(preset.site.cover_image_url), expected.cover !== "none" && !["cafe_round_focus_a", "cafe_van_gogh_a", "cafe_mocha_forest_a"].includes(templateKey), `${templateKey}: cover image`);
  }
});

test("launch template typography defaults and Display-only size control stay explicit", () => {
  for (const templateKey of Object.keys(BASIC_FEATURE_EXPECTATIONS)) {
    const typography = mergeTypographySettings(templateKey);
    const expectedKoreanFont = "pretendard";
    assert.equal(typography.korean_font_key, expectedKoreanFont, `${templateKey}: Korean font`);
    const expectedEnglishFont = {
      cafe_design_a: "oswald",
      cafe_mocha_forest_a: "poetsen-one",
      cafe_sunday_line_a: "alata",
      cafe_van_gogh_a: "belleza",
      cafe_round_focus_a: "aboreto",
      fast_food_loop_bagel_a: "bagel-fat-one",
      cafe_brew_chapter_a: "alata",
      cafe_noir_a: "cutive-mono",
    }[templateKey];
    assert.equal(typography.english_font_key, expectedEnglishFont, `${templateKey}: English font`);
    assert.equal(getTemplateCapabilities(templateKey).typographyFontSizeControl, "hidden", `${templateKey}: size control`);
  }

  const displayCapabilities = getTemplateCapabilities("display_menu_a");
  const displayTypography = mergeTypographySettings("display_menu_a");
  assert.equal(displayCapabilities.typographyFontSizeControl, "simple");
  assert.equal(displayCapabilities.menuItemImages, true);
  assert.equal(displayCapabilities.itemBadges, true);
  assert.equal(displayCapabilities.priceOptions, true);
  assert.equal(displayCapabilities.menuCover.coverMode, "none");
  assert.equal(isTimeSaleTemplate("display_menu_a"), true);
  assert.equal(getMaxTimeSalesForTemplate("display_menu_a"), MAX_TIME_SALES_PER_MENU_SITE);
  assert.equal(displayTypography.korean_font_key, "pretendard");
  assert.equal(displayTypography.english_font_key, "alata");
});

test("active time-sale templates share the same menu-level limit", () => {
  for (const templateKey of ["display_menu_a", "dining_aube_table_a", "dining_aube_table_b", ...Object.keys(BASIC_FEATURE_EXPECTATIONS)]) {
    const maxTimeSales = getMaxTimeSalesForTemplate(templateKey);
    if (isTimeSaleTemplate(templateKey)) {
      assert.equal(maxTimeSales, MAX_TIME_SALES_PER_MENU_SITE, `${templateKey}: time-sale limit`);
    }
  }
});

test("single-page cover controls describe the representative area instead of overlapping image toggles", () => {
  assert.equal(getCoverTabLabel("section"), "대표 영역");
  assert.equal(getCoverToggleLabel("section"), "대표 영역 사용");
  assert.match(getCoverDescription("section"), /이미지만 보여주거나/);
  assert.equal(getCoverTabLabel("page"), "커버 이미지");
  assert.equal(getCoverToggleLabel("page"), "커버 페이지 사용");
});

test("active single-page representative areas allow up to five image slides", () => {
  for (const templateKey of ["cafe_design_a", "cafe_mocha_forest_a", "cafe_sunday_line_a", "cafe_van_gogh_a", "cafe_round_focus_a", "fast_food_loop_bagel_a"]) {
    const capabilities = getTemplateCapabilities(templateKey);
    assert.equal(capabilities.featuredItemCarousel, true, `${templateKey}: representative image carousel`);
    assert.equal(capabilities.featuredItemMaxSlides, 5, `${templateKey}: representative image limit`);
  }
});
