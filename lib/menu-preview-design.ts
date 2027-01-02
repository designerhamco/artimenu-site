import { getNativePatternBand, resolveMenuPatternBands } from "./menu-pattern-bands";
import { getDefaultDesignReview } from "./menu-design-policy";
import { REPRESENTATIVE_ALIGNMENTS, type RepresentativeAlignment } from "./menu-design-surfaces";
import type { MenuPageData } from "./menu-page-data";
import { isKoreanFontValue, isEnglishFontValue, getSafeEnglishFontValueForTemplate, type KoreanFontValue, type EnglishFontValue } from "./font-options";
import { ALBUM_IMAGE_RATIOS, CHIP_SHAPES, IMAGE_RADIUS_KEYS, MAX_IMAGE_RADIUS, readMenuAppearance, resolveMenuAppearance, type MenuAppearance } from "./menu-appearance";
import { getCustomTypographySettings, mergeTypographySettings, withCommonTypographyFonts, type FontSizeScaleKey, type TypographyRoleKey } from "./template-typography-presets";
import { getMenuDesignBackgrounds, getResolvedBackgroundColor, normalizeBackgroundColor } from "./template-background-colors";
import { getCustomBadgeStyles, mergeBadgeStyles } from "./template-badge-styles";
import { DEFAULT_TIME_SALE_BADGE_BACKGROUND_COLOR, getTemplateTimeSaleBadgeTextColor } from "./menu-time-sales";
import { readPreviewChipColors, type PreviewChipColors } from "./menu-preview-chip-colors";
import { getDiningTextColorDefaults, normalizeMenuTextColors, resolvedMenuTextColors, type MenuTextColors } from "./menu-text-colors";
import { getDiningNativeColors, isAubeTableTemplate, normalizeAubeTableCoverBackgroundOpacity } from "./aube-table";
import { MOCHA_FOREST_PANEL_COLORS } from "./mocha-forest-panels";
import { MENU_DECORATION_LINES, nativeMenuDecorationVisible, normalizeMenuDecorations, readMenuDecorations, supportsMenuDecorations, type MenuDecorationLine, type MenuDecorations } from "./menu-decorations";
import { getMenuPatternBands, supportsMenuPatternBands } from "./menu-pattern-bands";
import { applyDisplayDesignDraft, getDisplayNativeColors, isDisplayMenuTemplate, readDisplayMenuDesign } from "./display-menu-design";
import { getSidebarAutoInk } from "./menu-interaction-theme";

export const PREVIEW_FONT_GROUPS = ["brand", "category", "other"] as const;
export type PreviewFontGroup = typeof PREVIEW_FONT_GROUPS[number];
export type PreviewFontChoice = { color?: string; ko?: KoreanFontValue; en?: EnglishFontValue };
export type PreviewDesign = {
  decorations?: MenuDecorations;
  hidePatternBands?: true;
  textColors?: MenuTextColors;
  textColorGroupsVersion?: 2;
  diningTextColorGroupsVersion?: 1 | 2 | 3;
  pageBackground?: string;
  auxiliaryBackground?: string;
  coverBackground?: string;
  /** Dining design editor (2026-12-03): 커버 배경색 진하기, moved from the 커버 페이지 tab (0–100). */
  coverBackgroundOpacity?: number;
  sidebarBackground?: string;
  /** Left-navigation Dining (2026-12-04): 메뉴 버튼 색 (PC active row + phone tab underline) and 메뉴열 글자색. */
  sidebarActive?: string;
  sidebarText?: string;
  coverDescriptionColor?: string;
  representativeAlignment?: RepresentativeAlignment;
  fontFamily?: Omit<PreviewFontChoice, "color">;
  fonts?: Partial<Record<PreviewFontGroup, PreviewFontChoice>>;
  imageRadii?: MenuAppearance["imageRadii"];
  chipShape?: MenuAppearance["chipShape"];
  chipColors?: PreviewChipColors;
  albumImageRatio?: MenuAppearance["albumImageRatio"];
  /** Decode-only: older Display drafts carried the S/M/L text size, which is no longer offered. */
  fontSizeScale?: FontSizeScaleKey;
};
const record = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
export function readPreviewDesign(raw: unknown): PreviewDesign {
  let source: Record<string, unknown>;
  try { source = record(typeof raw === "string" && raw.length <= 4000 ? JSON.parse(raw) : raw); } catch { return {}; }
  const result: PreviewDesign = {};
  // An explicit empty snapshot clears saved overrides; an absent key preserves them.
  if (source.decorations && typeof source.decorations === "object" && !Array.isArray(source.decorations)) result.decorations = normalizeMenuDecorations(source.decorations);
  if (source.hidePatternBands === true) result.hidePatternBands = true;
  if (source.textColorGroupsVersion === 2) result.textColorGroupsVersion = 2;
  if (source.diningTextColorGroupsVersion === 1 || source.diningTextColorGroupsVersion === 2 || source.diningTextColorGroupsVersion === 3) result.diningTextColorGroupsVersion = source.diningTextColorGroupsVersion;
  for (const key of ["pageBackground", "auxiliaryBackground", "coverBackground", "sidebarBackground", "sidebarActive", "sidebarText", "coverDescriptionColor"] as const) {
    const color = normalizeBackgroundColor(source[key]); if (color) result[key] = color;
  }
  if (typeof source.coverBackgroundOpacity === "number" && Number.isInteger(source.coverBackgroundOpacity) && source.coverBackgroundOpacity >= 0 && source.coverBackgroundOpacity <= 100) result.coverBackgroundOpacity = source.coverBackgroundOpacity;
  if (REPRESENTATIVE_ALIGNMENTS.includes(source.representativeAlignment as RepresentativeAlignment)) result.representativeAlignment = source.representativeAlignment as RepresentativeAlignment;
  const fonts = record(source.fonts);
  const shared = record(source.fontFamily), family: Omit<PreviewFontChoice, "color"> = {};
  for (const script of ["ko", "en"] as const) {
    const candidate = shared[script] ?? record(fonts.other)[script] ?? record(fonts.brand)[script] ?? record(fonts.category)[script];
    if (script === "ko" && isKoreanFontValue(candidate)) family.ko = candidate;
    if (script === "en" && isEnglishFontValue(candidate)) family.en = candidate;
  }
  if (Object.keys(family).length) result.fontFamily = family;
  for (const group of PREVIEW_FONT_GROUPS) {
    const input = record(fonts[group]), choice: PreviewFontChoice = {};
    const color = normalizeBackgroundColor(input.color); if (color) choice.color = color;

    if (Object.keys(choice).length) (result.fonts ??= {})[group] = choice;
  }
  const textColors = normalizeMenuTextColors(source.textColors);
  if (Object.keys(textColors).length) result.textColors = textColors;
  const chipColors = readPreviewChipColors(source.chipColors);
  if (Object.keys(chipColors).length) result.chipColors = chipColors;
  const radii = record(source.imageRadii);
  for (const key of IMAGE_RADIUS_KEYS) if (typeof radii[key] === "number" && Number.isInteger(radii[key]) && radii[key] >= 0 && radii[key] <= MAX_IMAGE_RADIUS) (result.imageRadii ??= {})[key] = radii[key];
  if (CHIP_SHAPES.includes(source.chipShape as MenuAppearance["chipShape"])) result.chipShape = source.chipShape as MenuAppearance["chipShape"];
  if (ALBUM_IMAGE_RATIOS.includes(source.albumImageRatio as MenuAppearance["albumImageRatio"])) result.albumImageRatio = source.albumImageRatio as MenuAppearance["albumImageRatio"];
  if (source.fontSizeScale === "s" || source.fontSizeScale === "m" || source.fontSizeScale === "l") result.fontSizeScale = source.fontSizeScale;
  return result;
}
export function serializePreviewDesign(value: PreviewDesign) { const clean = readPreviewDesign(value); return Object.keys(clean).length ? JSON.stringify(clean) : undefined; }
export function previewDesignDefaults(data: MenuPageData) {
  const key = data.menuSite.template_key;
  const dining = isAubeTableTemplate(key), native = getDiningNativeColors(key);
  const display = isDisplayMenuTemplate(key) ? readDisplayMenuDesign(data.menuSite.page_settings) : undefined;
  const typography = mergeTypographySettings(key, getCustomTypographySettings(data.menuSite.settings, data.menuSite.page_settings));
  const backgrounds = getMenuDesignBackgrounds(key, data.menuSite.page_settings);
  const savedDesignId = record(data.menuSite.settings).menu_design_id;
  const neutral = data.menuSite.id.startsWith("default-design-preview-") || Boolean(getDefaultDesignReview(typeof savedDesignId === "string" ? savedDesignId : undefined, key ?? ""));
  const displayNative = getDisplayNativeColors(key, neutral);
  const page = display ? display.pageBackground ?? displayNative.page : backgrounds.page ?? (key === "cafe_mocha_forest_a" ? MOCHA_FOREST_PANEL_COLORS.ivory : !neutral && dining ? native.page : getResolvedBackgroundColor(key, data.menuSite.page_settings));
  const badge = mergeBadgeStyles(key, getCustomBadgeStyles(data.menuSite.settings, data.menuSite.page_settings))[display ? "best" : "default"];
  const savedChips = readPreviewChipColors(record(record(data.menuSite.page_settings).design).chipColors);
  const saleBackground = savedChips.saleBackground ?? data.timeSales?.[0]?.badgeBackgroundColor ?? DEFAULT_TIME_SALE_BADGE_BACKGROUND_COLOR;
  const nativeDecorationPage = { ...record(data.menuSite.page_settings), design: { ...record(record(data.menuSite.page_settings).design), decorations: undefined } };
  return {
    textColors: display ? display.textColors : resolvedMenuTextColors(data.menuSite.page_settings, dining),
    textColorDefaults: {
      brand: typography.typography_roles.brand.color ?? normalizeBackgroundColor(data.menuSite.brand_color) ?? "#191C1B",
      pageTitle: typography.typography_roles.category.color ?? (dining ? getDiningTextColorDefaults(key, neutral).pageTitle : normalizeBackgroundColor(data.menuSite.brand_color) ?? "#191C1B"),
      sectionDescription: typography.typography_roles.supporting.color ?? (dining ? getDiningTextColorDefaults(key, neutral).sectionDescription : "#191C1B"),
      category: typography.typography_roles.category.color ?? normalizeBackgroundColor(data.menuSite.brand_color) ?? "#191C1B",
      price: dining ? typography.typography_roles.price.color ?? getDiningTextColorDefaults(key, neutral).price
        // Basic: an unset price follows 메뉴명 (saved product ink first).
        : resolvedMenuTextColors(data.menuSite.page_settings).product ?? typography.typography_roles.price.color ?? typography.typography_roles.itemName.color ?? "#191C1B",
      product: typography.typography_roles.itemName.color ?? (!dining ? typography.typography_roles.price.color : undefined) ?? "#191C1B",
      representative: typography.typography_roles.supporting.color ?? "#191C1B",
      supporting: typography.typography_roles.supporting.color ?? "#191C1B",
      information: typography.typography_roles.supporting.color ?? "#191C1B",
      ...(display ? { category: displayNative.category, product: displayNative.product, price: display.textColors.product ?? displayNative.price, supporting: displayNative.supporting } : {}),
    },
    fontFamily: { ko: typography.korean_font_key, en: typography.english_font_key },
    chipColors: { generalBackground: savedChips.generalBackground ?? badge.background_color, generalText: savedChips.generalText ?? badge.text_color, saleBackground, saleText: savedChips.saleText ?? getTemplateTimeSaleBadgeTextColor(key, saleBackground) },
    fonts: Object.fromEntries(PREVIEW_FONT_GROUPS.map(group => {
      const role = typography.typography_roles[group === "other" ? "supporting" : group];
      return [group, { ko: role.font_ko_key ?? typography.korean_font_key, en: role.font_en_key ?? typography.english_font_key,
        color: role.color ?? (group === "other" ? "#191C1B" : normalizeBackgroundColor(data.menuSite.brand_color) ?? "#191C1B") }];
    })) as Record<PreviewFontGroup, Required<PreviewFontChoice>>,
    colors: { page, auxiliary: backgrounds.auxiliary ?? (key === "cafe_mocha_forest_a" ? MOCHA_FOREST_PANEL_COLORS.brown : key === "cafe_round_focus_a" ? page : null),
      cover: normalizeBackgroundColor(data.pageSettings.multi_page_cover_background_color) ?? "#FFFFFF",
      coverOpacity: normalizeAubeTableCoverBackgroundOpacity(data.pageSettings.multi_page_cover_background_opacity),
      sidebar: backgrounds.sidebar ?? (neutral ? "#F4F5F3" : native.sidebar),
      sidebarActive: backgrounds.sidebarActive ?? (neutral ? "#191C1B" : native.sidebarActive),
      // Without a saved colour the text follows a custom background automatically (same rule as the renderer).
      sidebarText: backgrounds.sidebarText ?? (backgrounds.sidebar ? getSidebarAutoInk(backgrounds.sidebar) : neutral ? "#191C1B" : native.sidebarText),
      coverDescription: normalizeBackgroundColor(record(record(data.menuSite.page_settings).design).coverDescriptionColor) ?? (neutral ? "#606561" : native.coverDescription) },
    ...(resolveMenuPatternBands(key, data.menuSite.settings, data.menuSite.page_settings, data.pagePresentation) ? { patternBandsAvailable: true } : {}),
    appearance: resolveMenuAppearance(data.menuSite.page_settings, key, typeof savedDesignId === "string" ? savedDesignId : undefined),
    ...(supportsMenuDecorations(key, data.pagePresentation) ? {
      decorations: display ? display.decorations : readMenuDecorations(data.menuSite.page_settings),
      decorationVisibilityDefaults: {
        ...Object.fromEntries(MENU_DECORATION_LINES.map(line => [line, nativeMenuDecorationVisible(line, key ?? "", neutral)])) as Record<MenuDecorationLine, boolean>,
        patternBands: Boolean(resolveMenuPatternBands(key, data.menuSite.settings, nativeDecorationPage, data.pagePresentation)),
      },
      patternBandsSupported: supportsMenuPatternBands(key, data.menuSite.settings, data.pagePresentation),
      patternBandsAssetAvailable: Boolean(getMenuPatternBands(key, data.menuSite.page_settings).image || getNativePatternBand(key)),
    } : {}),
  };
}
export type PreviewDesignDefaults = ReturnType<typeof previewDesignDefaults>;

/** In-memory preview overrides only. Never saves settings or changes the source data. */
export function applyPreviewDesign(source: MenuPageData, value: unknown, album: boolean): MenuPageData {
  const overrides = readPreviewDesign(value);
  if (!Object.keys(overrides).length) return source;
  if (isDisplayMenuTemplate(source.menuSite.template_key)) {
    // The catalog preview and the saved design editor share one rule; Display drops the options it does not have.
    const data = structuredClone(source);
    data.menuSite.page_settings = applyDisplayDesignDraft(data.menuSite.page_settings, overrides) as typeof data.menuSite.page_settings;
    return data;
  }
  const data = structuredClone(source), page = record(data.menuSite.page_settings), design = record(page.design);
  if (overrides.decorations && supportsMenuDecorations(data.menuSite.template_key, data.pagePresentation)) design.decorations = overrides.decorations;
  if (overrides.hidePatternBands) {
    const pattern = resolveMenuPatternBands(data.menuSite.template_key, data.menuSite.settings, page, data.pagePresentation);
    if (pattern) {
      design.patternBands = { ...pattern, enabled: false };
      // The saved-preview visibility control takes precedence over a saved ON.
      const decorations = readMenuDecorations(page);
      if (decorations.patternBands === true) design.decorations = { ...decorations, patternBands: false };
    }
  }
  if (overrides.textColors) {
    // Resolve the previous combined group before entering the independent scheme.
    design.textColors = { ...resolvedMenuTextColors(page, isAubeTableTemplate(data.menuSite.template_key)), ...overrides.textColors };
    if (overrides.diningTextColorGroupsVersion === 1 || overrides.diningTextColorGroupsVersion === 2 || overrides.diningTextColorGroupsVersion === 3) design.diningTextColorGroupsVersion = overrides.diningTextColorGroupsVersion;
    if (overrides.textColorGroupsVersion === 2) design.textColorGroupsVersion = 2;
  }
  if (overrides.diningTextColorGroupsVersion === 2 || overrides.diningTextColorGroupsVersion === 3) {
    design.diningTextColorGroupsVersion = overrides.diningTextColorGroupsVersion;
    // An absent price after a new independent edit means native/reset, not legacy product ink.
    if (!overrides.textColors?.price && design.textColors) delete (design.textColors as MenuTextColors).price;
  }
  if (isAubeTableTemplate(data.menuSite.template_key) && overrides.diningTextColorGroupsVersion === 3) {
    const colors = (design.textColors ??= {}) as MenuTextColors;
    delete colors.sectionDescription;
    if (!overrides.textColors?.supporting) delete colors.supporting;
  }
  if (overrides.chipColors) design.previewChipColors = overrides.chipColors;
  if (overrides.representativeAlignment) design.representativeAlignment = overrides.representativeAlignment;
  if (overrides.coverDescriptionColor) design.coverDescriptionColor = overrides.coverDescriptionColor;
  if (overrides.pageBackground) design.backgroundColor = overrides.pageBackground;
  if (overrides.auxiliaryBackground) design.auxiliaryBackgroundColor = overrides.auxiliaryBackground;
  if (overrides.sidebarBackground) design.sidebarBackgroundColor = overrides.sidebarBackground;
  if (overrides.sidebarActive) design.sidebarActiveColor = overrides.sidebarActive;
  if (overrides.sidebarText) design.sidebarTextColor = overrides.sidebarText;
  if (overrides.coverBackground) { data.pageSettings.multi_page_cover_background_color = overrides.coverBackground; page.multi_page_cover_background_color = overrides.coverBackground; }
  if (overrides.coverBackgroundOpacity !== undefined) { data.pageSettings.multi_page_cover_background_opacity = overrides.coverBackgroundOpacity; page.multi_page_cover_background_opacity = overrides.coverBackgroundOpacity; }
  const typography = mergeTypographySettings(data.menuSite.template_key, getCustomTypographySettings(data.menuSite.settings, data.menuSite.page_settings));
  const roles = overrides.fontFamily ? withCommonTypographyFonts(typography.typography_roles) : typography.typography_roles;
  if (overrides.fontFamily) {
    design.commonFonts = true;
    if (overrides.fontFamily.ko) design.koreanFont = overrides.fontFamily.ko;
    if (overrides.fontFamily.en) design.englishFont = getSafeEnglishFontValueForTemplate(data.menuSite.template_key, overrides.fontFamily.en);
  }
  for (const group of PREVIEW_FONT_GROUPS) {
    const choice = overrides.fonts?.[group]; if (!choice) continue;
    const targets: TypographyRoleKey[] = group === "other" ? ["itemName", "supporting", "price"] : [group];
    for (const target of targets) roles[target] = { ...roles[target], ...(choice.color ? { color: choice.color } : {}) };
  }
  if (overrides.fonts || overrides.fontFamily) {
    design.typographyRoles = roles;
    // Copied neutral/native title colors are defaults, not explicit ink edits.
    design.previewTitleColorRoles = (["brand","category"] as const).filter(role=>overrides.fonts?.[role]?.color);
  }
  const appearance = readMenuAppearance(page);
  if (overrides.imageRadii) appearance.imageRadii = { ...appearance.imageRadii, ...overrides.imageRadii };
  if (overrides.chipShape) appearance.chipShape = overrides.chipShape;
  if (album && overrides.albumImageRatio) appearance.albumImageRatio = overrides.albumImageRatio;
  if (overrides.imageRadii || overrides.chipShape || (album && overrides.albumImageRatio)) design.appearance = appearance;
  data.menuSite.page_settings = { ...page, design } as typeof data.menuSite.page_settings;
  return data;
}
