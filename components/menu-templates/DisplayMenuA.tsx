"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { Clock3 } from "lucide-react";
import { useMenuText } from "@/components/menu-templates/shared/MenuLocaleScope";
import MenuViewerPagination from "@/components/menu/MenuViewerPagination";
import { getDisplayCategoryWeight, splitDisplayColumns } from "@/lib/display-menu-columns";
import { getDisplayNativeColors, readDisplayMenuDesign, resolveDisplayStroke, withNativeDisplayLines } from "@/lib/display-menu-design";
import { getDefaultDesignReview } from "@/lib/menu-design-policy";
import { getDisplayTemplateLook } from "@/lib/display-template-keys";
import { getDisplayAlbumLayout } from "@/lib/display-album-layout";
import { useDefaultAlbum, useDefaultDesign } from "@/components/menu-templates/defaults/DefaultDesignScope";
import type { MenuDecorations } from "@/lib/menu-decorations";
import { getDisplayVideoSource } from "@/lib/display-video-variants";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import KoreanFontAssets from "@/components/menu-templates/shared/KoreanFontAssets";
import MenuLanguageSwitcher from "@/components/menu-templates/shared/MenuLanguageSwitcher";
import MenuFullscreenButton from "@/components/menu-templates/shared/MenuFullscreenButton";
import {
  canShowDisplayMenuOptionTimeSale,
  canShowDisplayMenuTimeSale,
  getActiveDisplayMenuTimeSalesByItemId,
  type DisplayMenuTimeSaleMatch,
} from "@/lib/display-menu-time-sales";
import {
  normalizeMenuPageDisplaySettings,
  type MenuPageDisplaySettings,
} from "@/lib/display-page-settings";
import { translateMenuText } from "@/lib/menu-ui-copy";
import { getMenuItemBadgeLabel } from "@/lib/menu-badges";
import { getMenuTimeSaleAuxiliaryLabels } from "@/lib/menu-time-sale-display";
import {
  getReadableTextColorForTimeSaleBadge,
  normalizeTimeSaleBadgeBackgroundColor,
} from "@/lib/menu-time-sales";
import { getBadgeStyleCss, getBadgeStyleForItem, getCustomBadgeStyles, type BadgeStyles } from "@/lib/template-badge-styles";
import { getCustomTypographySettings, getEnglishFontLoadAssets, getFontSizeMultiplier, getHanFontLoadAssets, getKoreanFontLoadAssets, getTypographyCssVariables, mergeTypographySettings } from "@/lib/template-typography-presets";
import { sortMenuPages } from "@/types/menu";
import { DISPLAY_PREVIEW_REQUEST, DISPLAY_PREVIEW_SELECT, DISPLAY_PREVIEW_STATE } from "@/lib/display-preview";

import type { PublicMenuTemplateProps } from "./types";

type DisplayPage = PublicMenuTemplateProps["pages"][number];
type DisplayCategory = PublicMenuTemplateProps["categories"][number];
type DisplayItem = PublicMenuTemplateProps["items"][number];
type DisplayPriceOption = PublicMenuTemplateProps["priceOptions"][number];
type DisplayLocale = PublicMenuTemplateProps["locale"];
type DisplayMenuTimeSaleMap = Map<string, DisplayMenuTimeSaleMatch>;

const DISPLAY_SOLD_OUT_LABELS: Record<DisplayLocale, string> = {
  ko: "품절",
  en: "SOLD OUT",
  zh: "售罄",
  ja: "売り切れ",
};

type DisplayPriceRow = {
  label: string | null;
  price: string;
};
type DisplayOptionHeader = {
  label: string;
};
type DisplayCategoryBlock = {
  category: DisplayCategory;
  items: DisplayItem[];
  optionHeaders?: DisplayOptionHeader[];
};
type DisplayDensity = "spacious" | "default" | "compact" | "dense" | "ultraDense" | "fitAll" | "micro";
type DisplayColumnCount = 1 | 2;
type MenuLayoutPlan = {
  categoryColumns: DisplayColumnCount;
  rowUnits: number;
  rowCqh: number;
  layoutMode: string;
  isSparseFullMenu: boolean;
};
type DisplayRenderPage = {
  id: string;
  page: DisplayPage;
  categoryBlocks: DisplayCategoryBlock[] | null;
};
type DisplayDensityConfig = {
  categoryTitleStyle: CSSProperties;
  categoryHeadingStyle: CSSProperties;
  categoryRuleStyle: CSSProperties;
  categoryItemsStyle: CSSProperties;
  itemStyle: CSSProperties;
  itemGridStyle: CSSProperties;
  titleRowStyle: CSSProperties;
  menuTitleStyle: CSSProperties;
  badgeStyle: CSSProperties;
  metaStyle: CSSProperties;
  timeSaleLabelStyle: CSSProperties;
  optionHeaderStyle: CSSProperties;
  priceStackStyle: CSSProperties;
  priceRowStyle: CSSProperties;
  priceLabelStyle: CSSProperties;
  priceStyle: CSSProperties;
  showMeta: boolean;
  showBadge: boolean;
  gridGapClassName: string;
  columnStackStyle: CSSProperties;
};
type DisplayFitState = {
  key: string;
  scale: number;
  phase: number;
  iteration: number;
  status: "initial" | "fitting" | "filling" | "settled" | "maxed";
};
type DisplayFitMeasurement = {
  hasOverflow: boolean;
  minBottomGap: number;
  maxBottomGap: number;
  maxContentRatio: number;
  minInnerHeight: number;
};

const DISPLAY_MAX_PRICE_OPTIONS = 3;
// The px ceilings are the 1920×1080 values; past that screen size they grow with the screen
// (vw for side padding, vh for price columns), so a larger TV keeps the same proportions.
const DISPLAY_OPTION_GRID_GAP = "clamp(16px, calc(var(--display-row) * 0.4), max(34px, 3.148vh))";
const DisplayDecorationContext = createContext<MenuDecorations>({});
const DisplayTemplateKeyContext = createContext<string>("display_menu_a");
/** 칩 종류별 색 chosen in 메뉴판 구성 › 배지. */
const DisplayBadgeStylesContext = createContext<Partial<BadgeStyles> | null>(null);
const DISPLAY_SOLD_OUT_CHIP_STYLE: CSSProperties = { backgroundColor: "#EEF0EE", color: "#3F4945", boxShadow: "inset 0 0 0 1px #C7CCC8" };
const DISPLAY_FIT_MAX_ITERATIONS = 10;
/** The last step may have grown past the screen: an overflowing page keeps shrinking, never growing, this many more times. */
const DISPLAY_FIT_EXTRA_SHRINKS = 12;
const DISPLAY_FIT_MAX_PHASE = 4;
const DISPLAY_FIT_MIN_SCALE = 0.08;
const DISPLAY_COOL_ACCENT_SOFT_COLOR = "#D7F4F3";
const DISPLAY_KOREAN_TEXT_FONT_STYLE: CSSProperties = {
  fontFamily: "var(--menu-font-ko), var(--menu-font-en), system-ui, sans-serif",
};
const DISPLAY_ENGLISH_TEXT_FONT_STYLE: CSSProperties = {
  fontFamily: "var(--menu-font-en), var(--menu-font-ko), system-ui, sans-serif",
};
const HANGUL_TEXT_PATTERN = /([\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]+)/g;
const HANGUL_CHAR_PATTERN = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/;
const DISPLAY_FIT_INITIAL_STATE: DisplayFitState = {
  key: "",
  scale: 1,
  phase: 0,
  iteration: 0,
  status: "initial",
};

function clampNumber(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function getDisplayDensityFromRowCqh(rowCqh: number): DisplayDensity {
  if (rowCqh >= 6) return "spacious";
  if (rowCqh >= 4.4) return "default";
  if (rowCqh >= 3.2) return "compact";
  if (rowCqh >= 2.2) return "dense";
  if (rowCqh >= 1.45) return "ultraDense";
  if (rowCqh >= 0.85) return "fitAll";
  return "micro";
}

function getDisplayRowCqhFromUnits(rowUnits: number) {
  const baseRowCqh = 100 / Math.max(rowUnits, 1);
  const maxRowCqh = 8.75;

  if (baseRowCqh >= 12) return Math.min(baseRowCqh, maxRowCqh);
  if (baseRowCqh >= 5.6) return Math.min(baseRowCqh * 1.03, maxRowCqh);
  if (baseRowCqh >= 4.5) return Math.min(baseRowCqh * 1.1, maxRowCqh);
  if (baseRowCqh >= 4) return baseRowCqh * 1.18;
  if (baseRowCqh >= 3.2) return baseRowCqh * 1.21;
  if (baseRowCqh >= 2) return baseRowCqh * 1.35;
  if (baseRowCqh >= 1.15) return baseRowCqh * 1.55;
  if (baseRowCqh >= 0.85) return baseRowCqh * 1.75;
  return baseRowCqh;
}

function getDisplayRhythmAirScale(rowCqh: number, fitPhase: number) {
  if (fitPhase > 0) return 1;
  return 1 + 0.08 * clampNumber((rowCqh - 3) / 2.4, 0, 1);
}

function getRowBudgetConfig(rowCqh: number, fontSizeScale: number, fitPhase = 0): DisplayDensityConfig {
  const showMeta = fitPhase < 2;
  const showBadge = fitPhase < 4;
  const fontScale = Math.min(Math.max(fontSizeScale, 0.9), 1.2);
  const phaseGapScale = fitPhase >= 4 ? 0.72 : fitPhase >= 3 ? 0.84 : 1;
  const phaseMetaScale = fitPhase >= 1 ? 0.72 : 1;
  const phaseBadgeScale = fitPhase >= 3 ? 0.72 : 1;
  const gapScale = (0.96 + (fontScale - 1) * 0.45) * phaseGapScale;
  const spaciousFillScale = Math.min(Math.max((rowCqh - 3.2) / 2.8, 0), 1);
  const verticalFillScale = Math.min(Math.max((rowCqh - 5.2) / 2.4, 0), 1);
  const menuTitleScale = 0.354 + 0.06 * spaciousFillScale + 0.0185 * verticalFillScale;
  const categoryTitleScale = menuTitleScale * 1.21;
  const categoryRuleGapScale = 0.12 + 0.02 * spaciousFillScale + 0.01 * verticalFillScale;
  const itemGapScale = 0.255 + 0.105 * spaciousFillScale + 0.05 * verticalFillScale;
  // The category heading-to-first-item rhythm follows the same row budget as item-to-item spacing.
  const categoryHeadingGapScale = itemGapScale;
  const titleGapScale = 0.18 + 0.03 * spaciousFillScale + 0.012 * verticalFillScale;
  const titleRowGapScale = 0.06 + 0.02 * spaciousFillScale;
  const badgeFontScale = 0.205 + 0.022 * spaciousFillScale;
  // 1.15 (2026-12-29): about 16px at 1080p with ten menus a column, level with the badge and half the name.
  const metaFontScale = (0.17 + 0.018 * spaciousFillScale + 0.006 * verticalFillScale) * 1.15;
  const optionHeaderScale = 0.235 + 0.04 * spaciousFillScale + 0.01 * verticalFillScale;
  const priceScale = 0.344 + 0.058 * spaciousFillScale + 0.0185 * verticalFillScale;
  const columnGapScale = 0.75 + 0.18 * spaciousFillScale + 0.095 * verticalFillScale;
  const rhythmAirScale = getDisplayRhythmAirScale(rowCqh, fitPhase);
  const categoryHeadingAirScale = 1 + (rhythmAirScale - 1) * 0.75;
  const categoryStackAirScale = 1 + (rhythmAirScale - 1) * 0.5;

  return {
    categoryTitleStyle: { fontSize: `calc(var(--display-row) * ${categoryTitleScale * fontScale})`, lineHeight: 1.05 },
    categoryHeadingStyle: { marginBottom: `calc(var(--display-row) * ${categoryHeadingGapScale * gapScale * categoryHeadingAirScale})` },
    categoryRuleStyle: rowCqh > 1.2 ? { marginTop: `calc(var(--display-row) * ${categoryRuleGapScale})` } : { display: "none" },
    categoryItemsStyle: { rowGap: `calc(var(--display-row) * ${itemGapScale * gapScale * rhythmAirScale})` },
    itemStyle: {
      paddingTop: 0,
      paddingBottom: 0,
    },
    itemGridStyle: { columnGap: "calc(var(--display-row) * 0.4)" },
    titleRowStyle: { columnGap: `calc(var(--display-row) * ${titleGapScale * gapScale})`, rowGap: `calc(var(--display-row) * ${titleRowGapScale * gapScale})` },
    menuTitleStyle: { fontSize: `calc(var(--display-row) * ${menuTitleScale * fontScale})`, lineHeight: 1.14 },
    badgeStyle: showBadge
      ? { fontSize: `calc(var(--display-row) * ${badgeFontScale * fontScale * phaseBadgeScale})`, padding: `calc(var(--display-row) * ${0.07 * gapScale * phaseBadgeScale}) calc(var(--display-row) * ${0.155 * gapScale * phaseBadgeScale})`, borderRadius: "var(--menu-chip-radius, 0px)" }
      : { display: "none" },
    metaStyle: showMeta ? { fontSize: `calc(var(--display-row) * ${metaFontScale * fontScale * phaseMetaScale})`, lineHeight: 1.2 } : { display: "none" },
    timeSaleLabelStyle: {
      marginTop: `calc(var(--display-row) * ${0.13 * gapScale})`,
      fontSize: `calc(var(--display-row) * ${0.3 * fontScale * phaseBadgeScale})`,
      lineHeight: 1.24,
    },
    optionHeaderStyle: { fontSize: `calc(var(--display-row) * ${optionHeaderScale * fontScale})`, lineHeight: 1.05 },
    priceStackStyle: { rowGap: `calc(var(--display-row) * ${0.035 * gapScale})` },
    priceRowStyle: { columnGap: `calc(var(--display-row) * ${0.14 * gapScale})` },
    priceLabelStyle: { fontSize: `calc(var(--display-row) * ${0.16 * fontScale})`, lineHeight: 1.05 },
    priceStyle: { fontSize: `calc(var(--display-row) * ${priceScale * fontScale})`, lineHeight: 1 },
    showMeta,
    showBadge,
    gridGapClassName: "",
    columnStackStyle: { rowGap: `calc(var(--display-row) * ${columnGapScale * gapScale * categoryStackAirScale})` },
  };
}


function sortByOrder<T extends { sort_order: number }>(rows: T[]) {
  return [...rows].sort((left, right) => left.sort_order - right.sort_order);
}

function normalizeDisplayText(value: string | null | undefined) {
  return value?.trim() || null;
}

function renderDisplayTypographyText(text: string) {
  const parts = text.split(HANGUL_TEXT_PATTERN).filter(Boolean);

  return parts.map((part, index) => (
    <span
      key={`${part}-${index}`}
      style={HANGUL_CHAR_PATTERN.test(part) ? DISPLAY_KOREAN_TEXT_FONT_STYLE : DISPLAY_ENGLISH_TEXT_FONT_STYLE}
    >
      {part}
    </span>
  ));
}

function formatDisplayMenuAKrwPrice(price: number) {
  return (price / 1000).toFixed(1);
}

function parseDisplayMenuAPriceLabel(priceLabel: string) {
  const trimmedLabel = priceLabel.trim();
  if (!trimmedLabel) return "";

  const numericText = trimmedLabel.replace(/[,\s₩원]/g, "");
  if (!/^\d+(\.\d+)?$/.test(numericText)) return trimmedLabel;

  const numericValue = Number(numericText);
  if (!Number.isFinite(numericValue)) return trimmedLabel;

  return numericValue >= 100 ? formatDisplayMenuAKrwPrice(numericValue) : numericValue.toFixed(1);
}

function formatDisplayMenuAPrice(price: number | null | undefined, priceLabel?: string | null) {
  if (typeof price === "number" && Number.isFinite(price)) return formatDisplayMenuAKrwPrice(price);
  if (priceLabel) return parseDisplayMenuAPriceLabel(priceLabel);
  return "";
}

function getDisplayTimeSaleBadgeStyle(timeSale: DisplayMenuTimeSaleMatch["promotion"]): CSSProperties {
  const backgroundColor = normalizeTimeSaleBadgeBackgroundColor(timeSale.badgeBackgroundColor);
  return {
    backgroundColor,
    borderColor: backgroundColor,
    color: timeSale.badgeTextColor ?? getReadableTextColorForTimeSaleBadge(backgroundColor),
  };
}

/** The chosen 기간할인 텍스트칩 배경색 also paints the sale words and price (same rule as Basic). */
const displaySaleInk = (native: string) => `var(--menu-preview-sale-chip-bg, ${native})`;

/** Dots like Basic's: diameter = width, clear gap = 2 × width. */
function displayLineStyle(stroke: NonNullable<ReturnType<typeof resolveDisplayStroke>>, ink: string): CSSProperties {
  const color = stroke.color ?? ink;
  if (stroke.style !== "dotted") return { borderBottomWidth: stroke.width, borderBottomStyle: stroke.style, borderBottomColor: color };
  return {
    borderBottomWidth: 0,
    height: stroke.width,
    backgroundImage: `radial-gradient(circle closest-side at calc(${stroke.width} / 2) 50%, ${color} 92%, transparent 100%)`,
    backgroundSize: `calc(${stroke.width} * 3) 100%`,
    backgroundRepeat: "repeat-x",
  };
}

/** 열 사이 구분선: the same strokes as displayLineStyle, drawn downwards and centred on its left edge. */
function displayColumnLineStyle(stroke: NonNullable<ReturnType<typeof resolveDisplayStroke>>, ink: string): CSSProperties {
  const color = stroke.color ?? ink;
  const base: CSSProperties = { position: "absolute", pointerEvents: "none", transform: "translateX(-50%)" };
  if (stroke.style !== "dotted") return { ...base, width: 0, borderLeftWidth: stroke.width, borderLeftStyle: stroke.style, borderLeftColor: color };
  return {
    ...base,
    width: stroke.width,
    backgroundImage: `radial-gradient(circle closest-side at 50% calc(${stroke.width} / 2), ${color} 92%, transparent 100%)`,
    backgroundSize: `100% calc(${stroke.width} * 3)`,
    backgroundRepeat: "repeat-y",
  };
}

function DisplayTimeSalePrice({
  originalPrice,
  salePrice,
  densityConfig,
  accentColor,
}: {
  originalPrice: string;
  salePrice: string;
  densityConfig: DisplayDensityConfig;
  accentColor: string;
}) {
  return (
    <span
      className="cafe-a-menu-price inline-flex items-baseline justify-end whitespace-nowrap font-bold leading-none"
      style={{ ...densityConfig.priceStyle, columnGap: "calc(var(--display-row) * 0.12)" }}
      data-display-time-sale-price=""
    >
      <span className="text-[0.62em] font-bold line-through decoration-1 text-[var(--display-muted-text-color)]">
        {originalPrice}
      </span>
      <span className="font-black" style={{ color: displaySaleInk(accentColor) }}>
        {salePrice}
      </span>
    </span>
  );
}

function getPriceOptionRow(option: DisplayPriceOption): DisplayPriceRow | null {
  const label = normalizeDisplayText(option.label);
  const price = formatDisplayMenuAPrice(option.price, option.price_label);

  if (!label && !price) return null;
  if (!price && label) return { label: null, price: label };

  return {
    label,
    price,
  };
}

function getItemPriceRows(item: DisplayItem, priceOptions: DisplayPriceOption[]): DisplayPriceRow[] {
  if (item.price_visible === false) return [];

  const options = sortByOrder(priceOptions.filter((option) => option.menu_item_id === item.id && option.visible)).slice(0, DISPLAY_MAX_PRICE_OPTIONS);
  if (options.length > 0) return options.map(getPriceOptionRow).filter((row): row is DisplayPriceRow => Boolean(row));

  const price = formatDisplayMenuAPrice(item.price, item.price_label);
  if (!price) return [];

  return [
    {
      label: null,
      price,
    },
  ];
}

function getCategoryOptionHeaders(items: DisplayItem[], priceOptions: DisplayPriceOption[]): DisplayOptionHeader[] {
  const itemIds = new Set(items.map((item) => item.id));
  const options = sortByOrder(priceOptions.filter((option) => itemIds.has(option.menu_item_id) && option.visible));
  const labels = new Map<string, { label: string; count: number; firstSortOrder: number }>();

  for (const option of options) {
    const label = normalizeDisplayText(option.label);
    if (!label) continue;

    const current = labels.get(label);
    if (current) {
      current.count += 1;
      current.firstSortOrder = Math.min(current.firstSortOrder, option.sort_order);
    } else {
      labels.set(label, { label, count: 1, firstSortOrder: option.sort_order });
    }
  }

  if (labels.size === 0) return [];

  return Array.from(labels.values())
    .sort((left, right) => left.firstSortOrder - right.firstSortOrder || right.count - left.count)
    .slice(0, DISPLAY_MAX_PRICE_OPTIONS)
    .map((option) => ({ label: option.label }));
}

function getOptionGridStyle(optionHeaders: DisplayOptionHeader[]): CSSProperties {
  const optionCount = Math.max(optionHeaders.length, 1);

  return {
    "--display-option-col-width": "clamp(52px, calc(var(--display-row) * 1.24), max(112px, 10.37vh))",
    "--display-option-grid-gap": DISPLAY_OPTION_GRID_GAP,
    gridTemplateColumns: `repeat(${optionCount}, var(--display-option-col-width))`,
    columnGap: "var(--display-option-grid-gap)",
    justifyContent: "end",
  } as CSSProperties;
}

function getItemPriceByOptionLabel(item: DisplayItem, priceOptions: DisplayPriceOption[]) {
  const options = sortByOrder(priceOptions.filter((option) => option.menu_item_id === item.id && option.visible)).slice(0, DISPLAY_MAX_PRICE_OPTIONS);

  return options.reduce<Map<string, string>>((prices, option) => {
    const row = getPriceOptionRow(option);
    if (row?.label && row.price) prices.set(row.label, row.price);
    return prices;
  }, new Map());
}

function getYouTubeEmbedUrl(url: string) {
  try {
    const parsed = new URL(url);
    const videoId = parsed.hostname.includes("youtu.be")
      ? parsed.pathname.replace("/", "")
      : parsed.hostname.includes("youtube.com")
        ? parsed.searchParams.get("v")
        : null;

    return videoId ? `https://www.youtube.com/embed/${videoId}?mute=1&playsinline=1&loop=1&playlist=${videoId}` : null;
  } catch {
    return null;
  }
}

function isDirectVideoUrl(url: string) {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
}

function getCategoryRowUnits({
  group,
  priceOptions,
  categoryGapWeight,
  fontSizeScale,
}: {
  group: DisplayCategoryBlock;
  priceOptions: DisplayPriceOption[];
  categoryGapWeight: number;
  fontSizeScale: number;
}) {
  const optionHeaders = group.optionHeaders ?? getCategoryOptionHeaders(group.items, priceOptions);
  const extraRows = group.items.reduce((itemSum, item) => {
    const priceRowCount = getItemPriceRows(item, priceOptions).length;
    const optionWeight = optionHeaders.length > 0 ? 0 : Math.max(0, priceRowCount - 1) * 0.12;
    const metaWeight = item.set_name ? 0.06 : 0;

    return itemSum + optionWeight + metaWeight;
  }, 0);

  return getDisplayCategoryWeight({ itemCount: group.items.length, extraRows, categoryGapWeight, fontSizeScale });
}

function getMaxCategoryItemCount(categoryBlocks: DisplayCategoryBlock[]) {
  return Math.max(0, ...categoryBlocks.map((group) => group.items.length));
}

function getCategoryBlocksForPage(page: DisplayPage, categories: DisplayCategory[], items: DisplayItem[], priceOptions: DisplayPriceOption[]) {
  return sortByOrder(categories.filter((category) => category.menu_page_id === page.id && category.visible))
    .map((category) => {
      const categoryItems = sortByOrder(items.filter((item) => item.category_id === category.id && item.visible));

      return {
        category,
        items: categoryItems,
        optionHeaders: getCategoryOptionHeaders(categoryItems, priceOptions),
      };
    })
    .filter((group) => group.items.length > 0);
}

function getRenderedItemCount(categoryBlocks: DisplayCategoryBlock[]) {
  return categoryBlocks.reduce((sum, group) => sum + group.items.length, 0);
}

function getVisiblePriceOptionCount(categoryBlocks: DisplayCategoryBlock[], priceOptions: DisplayPriceOption[]) {
  return priceOptions.filter((option) => option.visible && categoryBlocks.some((group) => group.items.some((item) => item.id === option.menu_item_id))).length;
}

function distributeCategoryBlocks({
  categoryBlocks,
  priceOptions,
  categoryGapWeight,
  fontSizeScale,
}: {
  categoryBlocks: DisplayCategoryBlock[];
  priceOptions: DisplayPriceOption[];
  categoryGapWeight: number;
  fontSizeScale: number;
}) {
  return splitDisplayColumns(categoryBlocks.map((group) => ({
    group,
    itemCount: group.items.length,
    weight: getCategoryRowUnits({ group, priceOptions, categoryGapWeight, fontSizeScale }),
  }))).map((column) => column.map((block) => block.group));
}

function getMenuRowUnits({
  columns,
  categoryColumns,
  categoryBlocks,
  priceOptions,
  fontSizeScale,
}: {
  columns: "auto" | "single";
  categoryColumns: DisplayColumnCount;
  categoryBlocks: DisplayCategoryBlock[];
  priceOptions: DisplayPriceOption[];
  fontSizeScale: number;
}) {
  const categoryGapWeight = columns === "single" ? 0.16 : 0.12;

  if (columns === "auto" && categoryColumns === 2 && categoryBlocks.length > 1) {
    const columnUnits = distributeCategoryBlocks({ categoryBlocks, priceOptions, categoryGapWeight, fontSizeScale }).map((column) =>
      column.reduce((sum, group) => sum + getCategoryRowUnits({ group, priceOptions, categoryGapWeight, fontSizeScale }), 0)
    );
    return Math.max(...columnUnits, 1);
  }

  return categoryBlocks.reduce(
    (sum, group) => sum + getCategoryRowUnits({ group, priceOptions, categoryGapWeight, fontSizeScale }),
    0
  );
}

function getLayoutModeName(categoryColumns: DisplayColumnCount) {
  return categoryColumns === 2 ? "pageCategoryGrid" : "singleCategoryFlow";
}

function isSparseFullMenuData(visibleCategoryCount: number, renderedItemCount: number) {
  return visibleCategoryCount === 1 && renderedItemCount <= 8;
}

function getMenuLayoutCandidates({
  columns,
  categoryBlocks,
  priceOptions,
  visibleCategoryCount,
  renderedItemCount,
  fontSizeScale,
}: {
  columns: "auto" | "single";
  categoryBlocks: DisplayCategoryBlock[];
  priceOptions: DisplayPriceOption[];
  visibleCategoryCount: number;
  renderedItemCount: number;
  fontSizeScale: number;
}) {
  const sparseFullMenu = columns === "auto" && isSparseFullMenuData(visibleCategoryCount, renderedItemCount);
  const categoryColumnCandidates: DisplayColumnCount[] = columns === "single" || sparseFullMenu ? [1] : [2];

  return categoryColumnCandidates.map((categoryColumns) => {
    const rowUnits = getMenuRowUnits({ columns, categoryColumns, categoryBlocks, priceOptions, fontSizeScale });
    const baseRowCqh = getDisplayRowCqhFromUnits(rowUnits);
    const maxCategoryItemCount = getMaxCategoryItemCount(categoryBlocks);
    const longCategoryFillBoost = columns === "single" && renderedItemCount <= 28 && maxCategoryItemCount >= 13
      ? 1.13
      : 1;
    const rowCqh = Math.min(baseRowCqh * longCategoryFillBoost, 8.75);
    const isSparseFullMenu = Boolean(sparseFullMenu && categoryColumns === 1);

    return {
      categoryColumns,
      rowUnits,
      rowCqh,
      layoutMode: isSparseFullMenu ? "sparseFullMenu" : getLayoutModeName(categoryColumns),
      isSparseFullMenu,
    };
  });
}

function getMenuLayoutScore({
  candidate,
  categoryCount,
  itemCount,
  priceOptionCount,
  columns,
}: {
  candidate: MenuLayoutPlan;
  categoryCount: number;
  itemCount: number;
  priceOptionCount: number;
  columns: "auto" | "single";
}) {
  const sparse = itemCount <= 10 && categoryCount <= 3 && priceOptionCount <= 2;
  const dense = itemCount >= (columns === "single" ? 14 : 16) || categoryCount >= (columns === "single" ? 4 : 5) || priceOptionCount >= 5;
  const targetRowCqh = columns === "single" ? 3.6 : dense ? 4.8 : 5.2;
  const rowFitPenalty = Math.abs(candidate.rowCqh - targetRowCqh);
  const tinyTextPenalty = candidate.rowCqh < 1.2 ? (1.2 - candidate.rowCqh) * 8 : candidate.rowCqh < 2.1 ? (2.1 - candidate.rowCqh) * 2.5 : 0;
  const emptySpacePenalty = candidate.rowCqh > 7 ? (candidate.rowCqh - 7) * 0.7 : 0;
  const categoryColumnPenalty = candidate.categoryColumns === 2
    ? sparse ? 4 : 0.55
    : columns === "auto" && dense && candidate.rowCqh < 3.4
      ? 1.45
      : 0;
  const denseCategoryGridReward = dense && candidate.categoryColumns === 2 && candidate.rowCqh >= 2.2 ? -0.55 : 0;
  const readableSizeReward = dense && candidate.rowCqh >= 3.2 && candidate.rowCqh <= 5.2 ? -0.35 : 0;

  return rowFitPenalty + tinyTextPenalty + emptySpacePenalty + categoryColumnPenalty + denseCategoryGridReward + readableSizeReward;
}

function selectMenuLayoutPlan({
  columns,
  categoryBlocks,
  priceOptions,
  visibleCategoryCount,
  renderedItemCount,
  priceOptionCount,
  fontSizeScale,
}: {
  columns: "auto" | "single";
  categoryBlocks: DisplayCategoryBlock[];
  priceOptions: DisplayPriceOption[];
  visibleCategoryCount: number;
  renderedItemCount: number;
  priceOptionCount: number;
  fontSizeScale: number;
}) {
  const candidates = getMenuLayoutCandidates({ columns, categoryBlocks, priceOptions, visibleCategoryCount, renderedItemCount, fontSizeScale });

  return candidates.reduce((best, candidate) => {
    const bestScore = getMenuLayoutScore({
      candidate: best,
      categoryCount: categoryBlocks.length,
      itemCount: renderedItemCount,
      priceOptionCount,
      columns,
    });
    const candidateScore = getMenuLayoutScore({
      candidate,
      categoryCount: categoryBlocks.length,
      itemCount: renderedItemCount,
      priceOptionCount,
      columns,
    });

    return candidateScore < bestScore ? candidate : best;
  }, candidates[0]);
}

function getDisplayFitTargetGap(renderedItemCount: number, innerHeight: number) {
  if (renderedItemCount <= 2) return innerHeight * 0.22;
  if (renderedItemCount <= 6) return innerHeight * 0.1;
  if (renderedItemCount <= 12) return clampNumber(innerHeight * 0.016, 8, 16);
  return clampNumber(innerHeight * 0.014, 6, 14);
}

function measureDisplayFit(root: HTMLDivElement | null): DisplayFitMeasurement | null {
  if (!root) return null;

  const columns = Array.from(root.querySelectorAll<HTMLElement>("[data-display-menu-column]"));
  if (columns.length === 0) return null;

  const measurements = columns.map((column) => {
    const viewport = column.querySelector<HTMLElement>("[data-display-menu-column-content]");
    const inner = column.querySelector<HTMLElement>("[data-display-menu-column-content-inner]");
    const items = Array.from(column.querySelectorAll<HTMLElement>("[data-display-menu-item]"));
    const categories = Array.from(column.querySelectorAll<HTMLElement>("[data-display-category-block]"));
    const lastMeasuredElement = items.at(-1) ?? categories.at(-1) ?? inner;

    if (!viewport || !inner || !lastMeasuredElement) return null;

    const viewportRect = viewport.getBoundingClientRect();
    const innerRect = inner.getBoundingClientRect();
    const lastRect = lastMeasuredElement.getBoundingClientRect();
    const innerHeight = Math.max(viewport.clientHeight, viewportRect.height, 1);
    const contentHeight = Math.max(inner.scrollHeight, innerRect.height, lastRect.bottom - innerRect.top, 1);
    const bottomGap = viewportRect.bottom - lastRect.bottom;
    const hasOverflow = contentHeight > innerHeight + 1 || bottomGap < -1;

    if (!viewport.dataset.displayFitInitialClientHeight) {
      viewport.dataset.displayFitInitialClientHeight = String(Math.round(innerHeight));
      viewport.dataset.displayFitInitialScrollHeight = String(Math.round(contentHeight));
      viewport.dataset.displayFitInitialBottomGap = String(Math.round(bottomGap));
      viewport.dataset.displayFitInitialOverflow = hasOverflow ? "true" : "false";
    }

    viewport.dataset.displayFitClientHeight = String(Math.round(innerHeight));
    viewport.dataset.displayFitScrollHeight = String(Math.round(contentHeight));
    viewport.dataset.displayFitBottomGap = String(Math.round(bottomGap));
    viewport.dataset.displayFitOverflow = hasOverflow ? "true" : "false";

    return {
      innerHeight,
      contentHeight,
      bottomGap,
      hasOverflow,
      contentRatio: contentHeight / innerHeight,
    };
  }).filter((measurement): measurement is NonNullable<typeof measurement> => Boolean(measurement));

  if (measurements.length === 0) return null;

  return {
    hasOverflow: measurements.some((measurement) => measurement.hasOverflow),
    minBottomGap: Math.min(...measurements.map((measurement) => measurement.bottomGap)),
    maxBottomGap: Math.max(...measurements.map((measurement) => measurement.bottomGap)),
    maxContentRatio: Math.max(...measurements.map((measurement) => measurement.contentRatio)),
    minInnerHeight: Math.min(...measurements.map((measurement) => measurement.innerHeight)),
  };
}

function getNextDisplayFitState({
  current,
  measurement,
  renderedItemCount,
}: {
  current: DisplayFitState;
  measurement: DisplayFitMeasurement;
  renderedItemCount: number;
}): DisplayFitState | null {
  if (current.iteration >= DISPLAY_FIT_MAX_ITERATIONS) {
    if (!measurement.hasOverflow && measurement.minBottomGap >= -1) {
      return current.status === "settled" ? null : { ...current, status: "settled" };
    }

    if (current.iteration >= DISPLAY_FIT_MAX_ITERATIONS + DISPLAY_FIT_EXTRA_SHRINKS) {
      return current.status === "maxed" ? null : { ...current, status: "maxed" };
    }
  }

  if (measurement.hasOverflow || measurement.minBottomGap < 0) {
    if (current.scale <= 0.24 && current.phase < DISPLAY_FIT_MAX_PHASE) {
      return {
        key: current.key,
        scale: current.scale,
        phase: current.phase + 1,
        iteration: current.iteration + 1,
        status: "fitting",
      };
    }

    const shrinkFactor = clampNumber((1 / Math.max(measurement.maxContentRatio, 1.01)) * 0.985, 0.62, 0.96);

    return {
      key: current.key,
      scale: clampNumber(current.scale * shrinkFactor, DISPLAY_FIT_MIN_SCALE, 1.85),
      phase: current.phase,
      iteration: current.iteration + 1,
      status: "fitting",
    };
  }

  const targetGap = getDisplayFitTargetGap(renderedItemCount, measurement.minInnerHeight);
  const isVerySparse = renderedItemCount <= 2;
  const safetyGap = clampNumber(measurement.minInnerHeight * 0.006, 4, 8);
  const fillReferenceGap = measurement.minBottomGap > targetGap
    ? measurement.minBottomGap
    : measurement.minBottomGap > safetyGap
      ? measurement.maxBottomGap
      : measurement.minBottomGap;
  const fillRoom = (fillReferenceGap - targetGap) / Math.max(measurement.minInnerHeight, 1);
  const maxFillScale = renderedItemCount <= 6 ? 1.55 : renderedItemCount <= 12 ? 1.36 : renderedItemCount <= 24 ? 1.3 : 1.85;

  if (!isVerySparse && fillRoom > 0.012 && current.scale < maxFillScale) {
    const growFactor = 1 + clampNumber(fillRoom * 0.38, 0.01, 0.055);

    return {
      key: current.key,
      scale: Math.min(current.scale * growFactor, maxFillScale),
      phase: current.phase,
      iteration: current.iteration + 1,
      status: "filling",
    };
  }

  return current.status === "settled" ? null : { ...current, status: "settled" };
}

function buildDisplayRenderPages({
  pages,
  categories,
  items,
  priceOptions,
}: {
  pages: DisplayPage[];
  categories: DisplayCategory[];
  items: DisplayItem[];
  priceOptions: DisplayPriceOption[];
}): DisplayRenderPage[] {
  return pages.map<DisplayRenderPage>((page) => {
    const settings = normalizeMenuPageDisplaySettings(page.display_settings);

    if (settings.pageType !== "menu") {
      return {
        id: page.id,
        page,
        categoryBlocks: null,
      };
    }

    const categoryBlocks = getCategoryBlocksForPage(page, categories, items, priceOptions);

    return {
      id: page.id,
      page,
      categoryBlocks,
    };
  });
}

function resolveDisplayPriceOptions({
  categories,
  items,
  legacyPriceOptions,
}: {
  categories: DisplayCategory[];
  items: DisplayItem[];
  legacyPriceOptions: DisplayPriceOption[];
}) {
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const modernItemIds = new Set(
    items.filter((item) => item.priceColumnValues.some((value) => value.visible !== false)).map((item) => item.id),
  );
  const resolved = legacyPriceOptions.filter((option) => !modernItemIds.has(option.menu_item_id));

  for (const item of items) {
    if (!modernItemIds.has(item.id) || !item.category_id) continue;
    const category = categoryById.get(item.category_id);
    if (!category) continue;
    const columnById = new Map(category.priceColumns.filter((column) => column.visible !== false).map((column) => [column.id, column]));

    for (const value of item.priceColumnValues) {
      const column = columnById.get(value.priceColumnId);
      if (!column || value.visible === false || value.price == null) continue;
      resolved.push({
        id: column.id,
        menu_item_id: item.id,
        label: column.label,
        price: value.price,
        price_label: value.priceLabel,
        visible: true,
        sort_order: column.sortOrder,
      });
    }
  }

  return resolved;
}

function EmptyDisplayPage() {
  return (
    <div
      className="h-full border border-[#DDE8E7] bg-white"
      aria-hidden="true"
    />
  );
}

function MenuItemRow({
  item,
  priceOptions,
  densityConfig,
  optionHeaders,
  locale,
  timeSale,
  nowMs,
}: {
  item: DisplayItem;
  priceOptions: DisplayPriceOption[];
  densityConfig: DisplayDensityConfig;
  optionHeaders: DisplayOptionHeader[];
  locale: DisplayLocale;
  timeSale?: DisplayMenuTimeSaleMatch;
  nowMs: number;
}) {
  const standard = useDefaultDesign();
  const badge = getMenuItemBadgeLabel(item, locale);
  const isSoldOut = item.is_sold_out === true;
  const itemName = normalizeDisplayText(item.name) || "";
  const itemPriceOptions = priceOptions.filter((option) => option.menu_item_id === item.id && option.visible);
  const priceRows = getItemPriceRows(item, priceOptions);
  const customBadgeStyles = useContext(DisplayBadgeStylesContext);
  const templateKey = useContext(DisplayTemplateKeyContext);
  const badgeStyle = badge ? getBadgeStyleForItem(item, templateKey, customBadgeStyles) : null;
  const optionPriceByLabel = optionHeaders.length > 0 ? getItemPriceByOptionLabel(item, priceOptions) : null;
  const optionGridStyle = optionHeaders.length > 0 ? getOptionGridStyle(optionHeaders) : null;
  const baseTimeSaleTarget = timeSale && canShowDisplayMenuTimeSale({
    item,
    target: timeSale.item,
    priceOptionCount: itemPriceOptions.length,
  })
    ? timeSale.item
    : null;
  const optionTimeSaleTargetById = new Map(
    itemPriceOptions.flatMap((option) => {
      const target = timeSale?.optionItemsByPriceColumnId.get(option.id);
      return canShowDisplayMenuOptionTimeSale({ item, target, originalPrice: option.price }) && target
        ? [[option.id, target] as const]
        : [];
    }),
  );
  const leader = resolveDisplayStroke(useContext(DisplayDecorationContext), "priceLeader");
  const hasPrice = optionHeaders.length > 0 ? Boolean(optionPriceByLabel?.size || priceRows[0]?.price) : priceRows.length > 0;
  const showLeader = Boolean(leader) && hasPrice;
  // With a leader the name column is only as wide as its words; the line takes what is left before the price.
  // The middle track keeps the ordinary name–price gap, so long names wrap exactly where they did.
  const leaderLabelStyle: CSSProperties = showLeader ? { gridColumn: "1 / 3", gridRow: 2 } : {};
  const showTimeSale = Boolean(baseTimeSaleTarget || optionTimeSaleTargetById.size > 0);
  const timeSaleAccentColor = showTimeSale && timeSale
    ? normalizeTimeSaleBadgeBackgroundColor(timeSale.promotion.badgeBackgroundColor)
    : null;
  const timeSaleAuxiliaryLabel = showTimeSale && timeSale
    ? getMenuTimeSaleAuxiliaryLabels(timeSale.promotion, nowMs, locale).join(" · ")
    : "";
  const isLiveCountdown = timeSale?.promotion.timeDisplayMode === "countdown" || timeSale?.promotion.timeDisplayMode === "message_and_countdown";
  const timeSaleSpokenLabel = timeSaleAuxiliaryLabel && isLiveCountdown && timeSale
    ? getMenuTimeSaleAuxiliaryLabels(timeSale.promotion, nowMs, locale, "words").join(" · ")
    : undefined;

  return (
    <article
      className="cafe-a-menu-item min-w-0 px-0"
      style={densityConfig.itemStyle}
      data-display-menu-item=""
      data-display-sold-out={isSoldOut ? "true" : undefined}
    >
      <div
        className={`grid min-w-0 items-start overflow-visible ${showLeader ? "" : "grid-cols-[minmax(0,1fr)_auto]"}`}
        style={showLeader
          ? { gridTemplateColumns: `minmax(0, max-content) minmax(${densityConfig.itemGridStyle.columnGap}, 1fr) auto`, gridTemplateRows: "auto 1fr" }
          : densityConfig.itemGridStyle}
      >
        <div className={showLeader ? "contents" : "min-w-0"}>
          <div className="cafe-a-menu-title-row flex min-w-0 flex-wrap items-center" style={densityConfig.titleRowStyle}>
            <span className="cafe-a-menu-title-badge inline-flex max-w-full shrink-0 items-center" style={{ columnGap: densityConfig.titleRowStyle.columnGap }}>
              <h4
                className="cafe-a-menu-title min-w-0 break-keep font-bold tracking-normal text-[var(--display-text-color)]"
                style={densityConfig.menuTitleStyle}
              >
                {renderDisplayTypographyText(itemName)}
              </h4>
              {densityConfig.showBadge && (isSoldOut || showTimeSale || badge) && (
                <span
                  className={`menu-badge cafe-a-menu-badge inline-flex shrink-0 rounded-none font-black uppercase leading-none tracking-normal ${isSoldOut ? "cafe-a-sold-out-chip" : showTimeSale ? "cafe-a-time-sale-badge" : ""}`}
                  style={{
                    ...densityConfig.badgeStyle,
                    ...(isSoldOut
                      ? DISPLAY_SOLD_OUT_CHIP_STYLE
                      : showTimeSale && timeSale
                        ? getDisplayTimeSaleBadgeStyle(timeSale.promotion)
                        : badgeStyle
                          ? getBadgeStyleCss(badgeStyle)
                          : {}),
                  }}
                  data-display-time-sale-badge={showTimeSale ? "" : undefined}
                >
                  {isSoldOut
                    ? DISPLAY_SOLD_OUT_LABELS[locale]
                    : showTimeSale && timeSale
                      ? translateMenuText(timeSale.promotion.badgeText, locale)
                      : badge}
                </span>
              )}
            </span>
            {densityConfig.showMeta && item.set_name && (
              <span className={`menu-font-en cafe-a-menu-meta min-w-0 ${showLeader ? "" : "max-w-[52%]"} break-words font-semibold uppercase tracking-normal text-[var(--display-muted-text-color)]`} style={densityConfig.metaStyle}>
                {item.set_name}
              </span>
            )}
          </div>
          {timeSaleAuxiliaryLabel && timeSaleAccentColor ? (
            <span
              className="menu-font-en flex min-w-0 items-center gap-[0.28em] truncate font-black uppercase tabular-nums"
              style={{ ...densityConfig.timeSaleLabelStyle, ...leaderLabelStyle, color: displaySaleInk(timeSaleAccentColor) }}
              data-display-time-sale-label=""
              role={timeSaleSpokenLabel ? "timer" : undefined}
              aria-label={timeSaleSpokenLabel}
            >
              <Clock3 aria-hidden="true" className="h-[1.08em] w-[1.08em] shrink-0" strokeWidth={2.05} />
              <span className="truncate tracking-normal">{timeSaleAuxiliaryLabel}</span>
            </span>
          ) : null}
        </div>
        {showLeader && leader ? (
          <span aria-hidden="true" className="block" data-display-price-leader=""
            style={{ gridColumn: 2, gridRow: 1, fontSize: densityConfig.menuTitleStyle.fontSize, margin: "0.64em calc(var(--display-row) * 0.2) 0" }}>
            <span className="block" style={displayLineStyle(leader, "var(--display-muted-text-color)")} />
          </span>
        ) : null}
        {optionHeaders.length > 0 && optionGridStyle ? (
          <div className="menu-price cafe-a-price-options-grid grid shrink-0 justify-items-center text-center text-[var(--display-price-color)]" style={{ ...optionGridStyle, ...(showLeader ? { gridColumn: 3, gridRow: "1 / 3" } : {}) }}>
            {optionPriceByLabel && optionPriceByLabel.size > 0 ? (
              optionHeaders.map((header) => {
                const originalPrice = optionPriceByLabel.get(header.label) ?? "";
                const option = itemPriceOptions.find((candidate) => normalizeDisplayText(candidate.label) === header.label);
                const optionTimeSaleTarget = option ? optionTimeSaleTargetById.get(option.id) : null;
                const optionTimeSalePrice = optionTimeSaleTarget
                  ? formatDisplayMenuAPrice(optionTimeSaleTarget.salePrice, optionTimeSaleTarget.salePriceLabel)
                  : "";

                return optionTimeSalePrice && timeSaleAccentColor ? (
                  <DisplayTimeSalePrice
                    key={header.label}
                    originalPrice={originalPrice}
                    salePrice={optionTimeSalePrice}
                    densityConfig={densityConfig}
                    accentColor={timeSaleAccentColor}
                  />
                ) : (
                  <span key={header.label} className="cafe-a-menu-price block w-full whitespace-nowrap text-center font-bold leading-none text-[var(--display-price-color)]" style={densityConfig.priceStyle}>
                    {originalPrice || "-"}
                  </span>
                );
              })
            ) : priceRows[0]?.price ? (
              baseTimeSaleTarget && timeSaleAccentColor ? (
                <span className="block w-full text-center" style={{ gridColumn: "1 / -1" }}>
                  <DisplayTimeSalePrice
                    originalPrice={priceRows[0].price}
                    salePrice={formatDisplayMenuAPrice(baseTimeSaleTarget.salePrice, baseTimeSaleTarget.salePriceLabel)}
                    densityConfig={densityConfig}
                    accentColor={timeSaleAccentColor}
                  />
                </span>
              ) : (
                <span className="cafe-a-menu-price block w-full whitespace-nowrap text-center font-bold leading-none text-[var(--display-price-color)]" style={{ ...densityConfig.priceStyle, gridColumn: "1 / -1" }}>
                  {priceRows[0].price}
                </span>
              )
            ) : null}
          </div>
        ) : priceRows.length > 0 ? (
          <div className="menu-price cafe-a-price-stack grid shrink-0 justify-items-end text-right text-[var(--display-price-color)]" style={{ ...densityConfig.priceStackStyle, ...(showLeader ? { gridColumn: 3, gridRow: "1 / 3" } : {}) }}>
            {priceRows.map((row, index) => (
              <div key={`${row.label ?? "price"}-${row.price}-${index}`} className={`cafe-a-price-row grid items-baseline ${standard && !row.label ? "grid-cols-[auto]" : "grid-cols-[auto_auto]"}`} style={densityConfig.priceRowStyle}>
                {row.label ? (
                  <span className="cafe-a-price-label whitespace-nowrap font-bold uppercase leading-none tracking-normal text-[var(--display-price-color)]" style={densityConfig.priceLabelStyle}>
                    {row.label}
                  </span>
                ) : null}
                {baseTimeSaleTarget && index === 0 && timeSaleAccentColor ? (
                  <DisplayTimeSalePrice
                    originalPrice={row.price}
                    salePrice={formatDisplayMenuAPrice(baseTimeSaleTarget.salePrice, baseTimeSaleTarget.salePriceLabel)}
                    densityConfig={densityConfig}
                    accentColor={timeSaleAccentColor}
                  />
                ) : (
                  <span className="cafe-a-menu-price whitespace-nowrap font-bold leading-none text-[var(--display-price-color)]" style={densityConfig.priceStyle}>
                    {row.price}
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}

function CategoryBlock({
  category,
  items,
  optionHeaders: providedOptionHeaders,
  priceOptions,
  densityConfig,
  locale,
  timeSaleByItemId,
  nowMs,
}: {
  category: DisplayCategory;
  items: DisplayItem[];
  optionHeaders?: DisplayOptionHeader[];
  priceOptions: DisplayPriceOption[];
  densityConfig: DisplayDensityConfig;
  locale: DisplayLocale;
  timeSaleByItemId: DisplayMenuTimeSaleMap;
  nowMs: number;
}) {
  const optionHeaders = providedOptionHeaders ?? getCategoryOptionHeaders(items, priceOptions);
  const optionGridStyle = optionHeaders.length > 0 ? getOptionGridStyle(optionHeaders) : null;
  const categoryName = normalizeDisplayText(category.name) || "";
  const underline = resolveDisplayStroke(useContext(DisplayDecorationContext), "categoryUnderline");

  return (
    <section className="min-w-0" data-display-category-section="" data-display-category-block="">
      <div className="cafe-a-category-heading" style={densityConfig.categoryHeadingStyle}>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-end" style={densityConfig.itemGridStyle}>
          <h3
            className="cafe-a-category-title break-keep font-black uppercase leading-tight tracking-normal text-[var(--display-accent-color)]"
            style={densityConfig.categoryTitleStyle}
          >
            {renderDisplayTypographyText(categoryName)}
          </h3>
          {optionHeaders.length > 0 && optionGridStyle ? (
            <div className="menu-font-en cafe-a-option-header-grid grid shrink-0 justify-items-center text-center" style={optionGridStyle}>
              {optionHeaders.map((header) => (
                <span key={header.label} className="block w-full whitespace-nowrap text-center font-black uppercase tracking-normal text-[var(--display-accent-color)]" style={densityConfig.optionHeaderStyle}>
                  {header.label}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        {underline ? <div className="cafe-a-category-rule" style={{ ...displayLineStyle(underline, "var(--display-accent-color)"), ...densityConfig.categoryRuleStyle }} /> : null}
      </div>
      <div
        className="cafe-a-category-items grid grid-cols-1"
        style={densityConfig.categoryItemsStyle}
        data-display-category-item-grid="1"
      >
        {items.map((item) => (
          <MenuItemRow
            key={item.id}
            item={item}
            priceOptions={priceOptions}
            densityConfig={densityConfig}
            optionHeaders={optionHeaders}
            locale={locale}
            timeSale={timeSaleByItemId.get(item.id)}
            nowMs={nowMs}
          />
        ))}
      </div>
    </section>
  );
}

function DisplayMenuColumn({
  groups,
  priceOptions,
  densityConfig,
  rowCqh,
  locale,
  timeSaleByItemId,
  nowMs,
}: {
  groups: DisplayCategoryBlock[];
  priceOptions: DisplayPriceOption[];
  densityConfig: DisplayDensityConfig;
  rowCqh: number;
  locale: DisplayLocale;
  timeSaleByItemId: DisplayMenuTimeSaleMap;
  nowMs: number;
}) {
  return (
    <div
      className="h-full min-h-0 overflow-hidden bg-[var(--display-surface-color)] px-[var(--display-column-padding-x)] py-[var(--display-column-padding-y)]"
      style={{
        "--display-column-padding-x": "clamp(33px, 3.45vw, max(62px, 3.229vw))",
        "--display-column-padding-y": "clamp(24px, 2.5vw, max(46px, 2.396vw))",
        containerType: "size",
      } as CSSProperties}
      data-display-menu-column=""
      data-display-column-padding="preserved"
    >
      <div
        className="h-full min-h-0 overflow-hidden"
        style={{
          "--display-row": `${rowCqh}cqh`,
        } as CSSProperties}
        data-display-menu-column-content=""
      >
        <div
          className="grid min-h-0 content-start"
          style={densityConfig.columnStackStyle}
          data-display-menu-column-content-inner=""
        >
          {groups.map((group) => (
            <CategoryBlock
              key={group.category.id}
              category={group.category}
              items={group.items}
              optionHeaders={group.optionHeaders}
              priceOptions={priceOptions}
              densityConfig={densityConfig}
              locale={locale}
              timeSaleByItemId={timeSaleByItemId}
              nowMs={nowMs}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function MenuList({
  page,
  categories,
  items,
  priceOptions,
  categoryBlocks: providedCategoryBlocks,
  columns = "auto",
  fontSizeScale,
  locale,
  timeSaleByItemId,
  nowMs,
}: {
  page: DisplayPage;
  categories: DisplayCategory[];
  items: DisplayItem[];
  priceOptions: DisplayPriceOption[];
  categoryBlocks?: DisplayCategoryBlock[];
  columns?: "auto" | "single";
  fontSizeScale: number;
  locale: DisplayLocale;
  timeSaleByItemId: DisplayMenuTimeSaleMap;
  nowMs: number;
}) {
  const categoryBlocks = providedCategoryBlocks ?? getCategoryBlocksForPage(page, categories, items, priceOptions);
  const renderedItemCount = getRenderedItemCount(categoryBlocks);
  const priceOptionCount = getVisiblePriceOptionCount(categoryBlocks, priceOptions);
  const fitRootRef = useRef<HTMLDivElement | null>(null);
  const columnDivider = resolveDisplayStroke(useContext(DisplayDecorationContext), "columnDivider");
  const [refitCount, setRefitCount] = useState(0);
  const fitInputKey = useMemo(() => [
    page.id,
    refitCount,
    locale,
    columns,
    fontSizeScale,
    categoryBlocks.map((group) => `${group.category.id}:${group.items.map((item) => item.id).join(",")}:${group.optionHeaders?.map((header) => header.label).join(",") ?? ""}`).join("|"),
    categoryBlocks.flatMap((group) => group.items).map((item) => {
      const match = timeSaleByItemId.get(item.id);
      return match ? `${item.id}:${match.promotion.id}` : "";
    }).filter(Boolean).join("|"),
    priceOptionCount,
  ].join("::"), [categoryBlocks, columns, fontSizeScale, locale, page.id, priceOptionCount, refitCount, timeSaleByItemId]);
  const [storedFitState, setStoredFitState] = useState<DisplayFitState>(DISPLAY_FIT_INITIAL_STATE);
  const fitState = storedFitState.key === fitInputKey
    ? storedFitState
    : { ...DISPLAY_FIT_INITIAL_STATE, key: fitInputKey };
  const layoutPlan = selectMenuLayoutPlan({
    columns,
    categoryBlocks,
    priceOptions,
    visibleCategoryCount: categoryBlocks.length,
    renderedItemCount,
    priceOptionCount,
    fontSizeScale,
  });
  const { categoryColumns, layoutMode, rowUnits, rowCqh, isSparseFullMenu } = layoutPlan;
  const effectiveRowCqh = rowCqh * fitState.scale;
  const density = getDisplayDensityFromRowCqh(effectiveRowCqh);
  const densityConfig = getRowBudgetConfig(effectiveRowCqh, fontSizeScale, fitState.phase);

  useLayoutEffect(() => {
    if (categoryBlocks.length === 0) return undefined;

    const frameId = window.requestAnimationFrame(() => {
      const measurement = measureDisplayFit(fitRootRef.current);
      if (!measurement) return;

      setStoredFitState((current) => {
        const currentForKey = current.key === fitInputKey
          ? current
          : { ...DISPLAY_FIT_INITIAL_STATE, key: fitInputKey };
        const next = getNextDisplayFitState({
          current: currentForKey,
          measurement,
          renderedItemCount,
        });

        if (!next) return currentForKey;
        if (
          next.scale === currentForKey.scale &&
          next.phase === currentForKey.phase &&
          next.iteration === currentForKey.iteration &&
          next.status === currentForKey.status
        ) {
          return currentForKey;
        }

        return next;
      });
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [categoryBlocks.length, fitInputKey, fitState.iteration, fitState.phase, fitState.scale, fitState.status, renderedItemCount]);

  // A font that arrives or is changed after the fit can be taller and push the last menu off the screen: fit once more.
  // Only a settled page that now overflows is fitted again, so pages that fit keep their size.
  const isFitSettled = fitState.status === "settled";
  useEffect(() => {
    const root = fitRootRef.current;
    if (!root || !isFitSettled) return undefined;
    const observer = new ResizeObserver(() => {
      if (measureDisplayFit(root)?.hasOverflow) setRefitCount((count) => count + 1);
    });
    root.querySelectorAll("[data-display-menu-item], [data-display-menu-column-content]").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [fitInputKey, isFitSettled]);

  if (categoryBlocks.length === 0) {
    return <EmptyDisplayPage />;
  }

  const gridClassName = categoryColumns === 2 ? "grid-cols-2" : "grid-cols-1";
  const gridGapClassName = columns === "single"
    ? ""
    : densityConfig.gridGapClassName;
  const categoryColumnGroups: DisplayCategoryBlock[][] = categoryColumns === 2
    ? distributeCategoryBlocks({
      categoryBlocks,
      priceOptions,
      categoryGapWeight: columns === "single" ? 0.16 : 0.12,
      fontSizeScale,
    })
    : [categoryBlocks];
  const menuGridStyle = {
    columnGap: 0,
    rowGap: 0,
    "--display-fit-scale": fitState.scale.toFixed(4),
    "--display-fit-phase": fitState.phase,
  } as CSSProperties;

  return (
    <div className="relative h-full w-full min-h-0 overflow-hidden" data-display-row-fit-container="" data-display-menu-area="">
      <div
        ref={fitRootRef}
        className={`grid h-full min-h-0 overflow-visible ${gridClassName} ${gridGapClassName}`}
        style={menuGridStyle}
        data-display-menu-content=""
        data-display-column-policy={columns === "single" ? "single" : "max-2"}
        data-display-density={density}
        data-display-layout-mode={layoutMode}
        data-display-sparse-full-menu={isSparseFullMenu ? "true" : "false"}
        data-display-category-columns={categoryColumns}
        data-display-item-columns="1"
        data-display-row-units={rowUnits.toFixed(2)}
        data-display-row-cqh={rowCqh.toFixed(3)}
        data-display-effective-row-cqh={effectiveRowCqh.toFixed(3)}
        data-display-fit-scale={fitState.scale.toFixed(4)}
        data-display-fit-phase={fitState.phase}
        data-display-fit-iteration={fitState.iteration}
        data-display-fit-status={fitState.status}
        data-display-secondary-hidden={densityConfig.showMeta ? "false" : "true"}
        data-display-badge-hidden={densityConfig.showBadge ? "false" : "true"}
        data-display-rendered-category-count={categoryBlocks.length}
        data-display-rendered-item-count={renderedItemCount}
      >
        {categoryColumnGroups.map((columnGroups, columnIndex) => (
          <DisplayMenuColumn
            key={`display-menu-column-${columnIndex}`}
            groups={columnGroups}
            priceOptions={priceOptions}
            densityConfig={densityConfig}
            rowCqh={effectiveRowCqh}
            locale={locale}
            timeSaleByItemId={timeSaleByItemId}
            nowMs={nowMs}
          />
        ))}
      </div>
      {columnDivider && categoryColumns === 2 ? (
        <span aria-hidden="true" data-menu-column-divider="" style={{ ...displayColumnLineStyle(columnDivider, "var(--display-accent-color)"), left: "50%", insetBlock: "clamp(24px, 2.5vw, max(46px, 2.396vw))" }} />
      ) : null}
    </div>
  );
}

function useElementAspect(fallback: number) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [aspect, setAspect] = useState(fallback);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => {
      if (element.clientHeight > 0) setAspect(Number((element.clientWidth / element.clientHeight).toFixed(3)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, aspect] as const;
}

/** 앨범형 카드: 사진이 남는 높이를 채우고, 아래에 메뉴명·가격을 크게 보여 준다. */
function AlbumCard({ item, priceOptions, nameSize, startsRow, bottomGap, locale, timeSale, nowMs }: {
  item: DisplayItem;
  priceOptions: DisplayPriceOption[];
  nameSize: number;
  startsRow: boolean;
  /** cqh; 0 on the last row */
  bottomGap: number;
  locale: DisplayLocale;
  timeSale?: DisplayMenuTimeSaleMatch;
  nowMs: number;
}) {
  const badge = getMenuItemBadgeLabel(item, locale);
  const customBadgeStyles = useContext(DisplayBadgeStylesContext);
  const templateKey = useContext(DisplayTemplateKeyContext);
  const badgeStyle = badge ? getBadgeStyleForItem(item, templateKey, customBadgeStyles) : null;
  const isSoldOut = item.is_sold_out === true;
  const options = item.price_visible === false ? [] : sortByOrder(priceOptions.filter((option) => option.menu_item_id === item.id && option.visible)).slice(0, DISPLAY_MAX_PRICE_OPTIONS);
  const priceRows = getItemPriceRows(item, priceOptions);
  const baseSale = timeSale && canShowDisplayMenuTimeSale({ item, target: timeSale.item, priceOptionCount: options.length }) ? timeSale.item : null;
  const optionSales = options.map((option) => {
    const target = timeSale?.optionItemsByPriceColumnId.get(option.id);
    return target && canShowDisplayMenuOptionTimeSale({ item, target, originalPrice: option.price }) ? target : null;
  });
  const onSale = Boolean(timeSale && (baseSale || optionSales.some(Boolean)));
  const saleColor = onSale && timeSale ? normalizeTimeSaleBadgeBackgroundColor(timeSale.promotion.badgeBackgroundColor) : null;
  const saleLabel = onSale && timeSale ? getMenuTimeSaleAuxiliaryLabels(timeSale.promotion, nowMs, locale).join(" · ") : "";
  const isLiveCountdown = timeSale?.promotion.timeDisplayMode === "countdown" || timeSale?.promotion.timeDisplayMode === "message_and_countdown";
  const chip = isSoldOut ? DISPLAY_SOLD_OUT_LABELS[locale] : onSale && timeSale ? translateMenuText(timeSale.promotion.badgeText, locale) : badge;
  const chipStyle = isSoldOut ? DISPLAY_SOLD_OUT_CHIP_STYLE : onSale && timeSale ? getDisplayTimeSaleBadgeStyle(timeSale.promotion) : badgeStyle ? getBadgeStyleCss(badgeStyle) : {};
  const priceText = (row: DisplayPriceRow, sale: { salePrice: number | null; salePriceLabel: string | null } | null) => sale && saleColor ? (
    <span className="inline-flex items-baseline gap-[0.25em] whitespace-nowrap">
      <span className="text-[0.66em] line-through decoration-1 text-[var(--display-muted-text-color)]">{row.price}</span>
      <span style={{ color: displaySaleInk(saleColor) }}>{formatDisplayMenuAPrice(sale.salePrice, sale.salePriceLabel)}</span>
    </span>
  ) : <span className="whitespace-nowrap">{row.price}</span>;
  // One price stands beside the name; HOT · ICE style prices get their own line under it.
  const single = options.length === 0 ? priceRows[0] : undefined;

  return (
    <article className="grid min-h-0 min-w-0 grid-rows-subgrid" data-display-menu-item="" data-display-album-card="" data-display-sold-out={isSoldOut ? "true" : undefined} style={{ fontSize: `${nameSize}cqh`, gridRow: "span 2", gridColumnStart: startsRow ? 1 : undefined }}>
      <div className="relative min-h-0 min-w-0 overflow-hidden bg-[#F4F4F5]" style={{ borderRadius: "var(--menu-image-item-radius, 0px)" }} data-display-album-photo="">
        {item.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image_url} alt="" className={`absolute inset-0 h-full w-full object-cover ${isSoldOut ? "opacity-45" : ""}`} />
        ) : null}
        {chip ? (
          <span className="menu-badge absolute left-[0.6em] top-[0.6em] inline-flex max-w-[calc(100%-1.2em)] font-bold uppercase leading-none" style={{ fontSize: "0.62em", padding: "0.42em 0.7em", borderRadius: "var(--menu-chip-radius, 0px)", ...chipStyle }}>
            {chip}
          </span>
        ) : null}
      </div>
      <div className="min-w-0 pt-[0.55em]" style={{ marginBottom: `${bottomGap}cqh` }} data-display-album-copy="">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-[0.6em]">
          <h4 className="line-clamp-2 min-w-0 break-keep font-semibold leading-[1.18] text-[var(--display-text-color)]">{renderDisplayTypographyText(normalizeDisplayText(item.name) ?? "")}</h4>
          {single ? <span className="menu-price font-semibold leading-[1.18] text-[var(--display-price-color)]">{priceText(single, baseSale)}</span> : null}
        </div>
        {options.length > 0 ? (
          <div className="menu-price mt-[0.2em] flex flex-wrap items-baseline gap-x-[0.9em] font-semibold leading-[1.2] text-[var(--display-price-color)]">
            {options.map((option, index) => {
              const row = getPriceOptionRow(option);
              return row ? (
                <span key={option.id} className="inline-flex items-baseline gap-[0.3em]">
                  {row.label ? <span className="menu-font-en text-[0.6em] uppercase text-[var(--display-muted-text-color)]">{row.label}</span> : null}
                  {priceText(row, optionSales[index])}
                </span>
              ) : null;
            })}
          </div>
        ) : null}
        {item.set_name ? <p className="menu-font-en mt-[0.35em] truncate text-[0.54em] font-semibold uppercase leading-[1.2] text-[var(--display-muted-text-color)]">{item.set_name}</p> : null}
        {saleLabel && saleColor && timeSale ? (
          <p className="menu-font-en mt-[0.35em] flex min-w-0 items-center gap-[0.28em] text-[0.62em] font-black uppercase leading-[1.2] tabular-nums" style={{ color: displaySaleInk(saleColor) }}
            role={isLiveCountdown ? "timer" : undefined} aria-label={isLiveCountdown ? getMenuTimeSaleAuxiliaryLabels(timeSale.promotion, nowMs, locale, "words").join(" · ") : undefined}>
            <Clock3 aria-hidden="true" className="h-[1.08em] w-[1.08em] shrink-0" strokeWidth={2.05} />
            <span className="truncate">{saleLabel}</span>
          </p>
        ) : null}
      </div>
    </article>
  );
}

function AlbumList({ categoryBlocks, priceOptions, locale, timeSaleByItemId, nowMs, split = false }: {
  categoryBlocks: DisplayCategoryBlock[];
  priceOptions: DisplayPriceOption[];
  locale: DisplayLocale;
  timeSaleByItemId: DisplayMenuTimeSaleMap;
  nowMs: number;
  split?: boolean;
}) {
  const [ref, aspect] = useElementAspect(split ? 0.85 : 1.82);
  const underline = resolveDisplayStroke(useContext(DisplayDecorationContext), "categoryUnderline");
  if (categoryBlocks.length === 0) return <EmptyDisplayPage />;
  const layout = getDisplayAlbumLayout(categoryBlocks.map((group) => group.items.length), aspect);
  // Photo and copy are separate rows, so every photo on the page keeps one size however long the words are.
  const gridTemplateRows = categoryBlocks.map((group) => `auto repeat(${Math.ceil(group.items.length / layout.columns)}, minmax(0, 1fr) auto)`).join(" ");
  const lastGroup = categoryBlocks.at(-1);

  return (
    <div className="h-full min-h-0 overflow-hidden bg-[var(--display-surface-color)]" data-display-menu-area=""
      style={{ padding: "clamp(24px, 2.5vw, max(46px, 2.396vw)) clamp(33px, 3.45vw, max(62px, 3.229vw))" }}>
      <div ref={ref} className="h-full min-h-0" style={{ containerType: "size" }}>
        <div className="grid h-full min-h-0" data-display-album-grid="" data-display-item-columns={layout.columns}
          style={{ gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))`, gridTemplateRows, columnGap: `${layout.columnGap}cqh` }}>
          {categoryBlocks.map((group) => (
            <section key={group.category.id} className="contents" data-display-category-section="">
              <div style={{ gridColumn: "1 / -1", marginBottom: `${layout.rowGap * 0.6}cqh` }}>
                <h3 className="cafe-a-category-title break-keep font-black uppercase leading-[1.1] text-[var(--display-accent-color)]" style={{ fontSize: `${layout.headingSize}cqh` }}>
                  {renderDisplayTypographyText(normalizeDisplayText(group.category.name) ?? "")}
                </h3>
                {underline ? <div style={{ ...displayLineStyle(underline, "var(--display-accent-color)"), marginTop: `${layout.headingSize * 0.3}cqh` }} /> : null}
              </div>
              {group.items.map((item, index) => (
                <AlbumCard key={item.id} item={item} priceOptions={priceOptions} nameSize={layout.nameSize} startsRow={index % layout.columns === 0}
                  bottomGap={group === lastGroup && index >= Math.floor((group.items.length - 1) / layout.columns) * layout.columns ? 0 : layout.rowGap}
                  locale={locale} timeSale={timeSaleByItemId.get(item.id)} nowMs={nowMs} />
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

function SplitImagePanel({ settings }: { settings: MenuPageDisplaySettings }) {
  const { splitImage } = settings;

  return (
    <aside className="relative min-h-0 overflow-hidden bg-[#EFF7F6]" data-display-split-image-panel="">
      {splitImage.url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={splitImage.url} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 bg-[linear-gradient(135deg,#F5FFFE_0%,#DFF6F4_45%,#FFFFFF_100%)]" aria-hidden="true" />
      )}
    </aside>
  );
}

function FullMenuPageView(props: {
  page: DisplayPage;
  categories: DisplayCategory[];
  items: DisplayItem[];
  priceOptions: DisplayPriceOption[];
  categoryBlocks?: DisplayCategoryBlock[];
  fontSizeScale: number;
  locale: DisplayLocale;
  timeSaleByItemId: DisplayMenuTimeSaleMap;
  nowMs: number;
}) {
  const album = useDefaultAlbum();
  return (
    <section className="h-full min-h-0">
      {album ? <AlbumList {...props} categoryBlocks={props.categoryBlocks ?? []} /> : <MenuList {...props} />}
    </section>
  );
}

function SplitMenuPageView(props: {
  page: DisplayPage;
  settings: MenuPageDisplaySettings;
  categories: DisplayCategory[];
  items: DisplayItem[];
  priceOptions: DisplayPriceOption[];
  categoryBlocks?: DisplayCategoryBlock[];
  fontSizeScale: number;
  locale: DisplayLocale;
  timeSaleByItemId: DisplayMenuTimeSaleMap;
  nowMs: number;
}) {
  const album = useDefaultAlbum();
  const imageFirst = props.settings.splitImagePosition !== "right";
  const menuPanel = (
    <div className="min-h-0 bg-[var(--display-surface-color)]" data-display-split-menu-panel="">
      {album ? <AlbumList {...props} categoryBlocks={props.categoryBlocks ?? []} split /> : <MenuList {...props} columns="single" />}
    </div>
  );
  const imagePanel = <SplitImagePanel settings={props.settings} />;

  return (
    <section className="grid h-full min-h-0 grid-cols-2" data-display-split-ratio="50-50">
      {imageFirst ? (
        <>
          {imagePanel}
          {menuPanel}
        </>
      ) : (
        <>
          {menuPanel}
          {imagePanel}
        </>
      )}
    </section>
  );
}

/*
 * A video file. The saved address is a 1080p file every screen can decode; a screen with 4K pixels gets the larger
 * file when one exists (lib/display-video-variants.ts). The file is chosen after mount, when the screen is known, so
 * a small screen never starts downloading the 4K file. If the larger file cannot be played, go back to the saved one.
 */
const subscribeToNothing = () => () => undefined;
const getScreenPixelWidth = () => window.screen.width * (window.devicePixelRatio || 1);
const getUnknownScreenWidth = () => null;

function DirectVideoPromotion({ videoUrl }: { videoUrl: string }) {
  const screenWidth = useSyncExternalStore<number | null>(subscribeToNothing, getScreenPixelWidth, getUnknownScreenWidth);
  const [failedSource, setFailedSource] = useState<string | null>(null);

  if (screenWidth === null) return <div className="pointer-events-none absolute inset-0 bg-zinc-950" aria-hidden="true" />;

  const preferred = getDisplayVideoSource(videoUrl, screenWidth);
  const source = preferred === failedSource ? videoUrl : preferred;

  return (
    <video
      key={source}
      src={source}
      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      autoPlay
      muted
      loop
      playsInline
      onError={() => { if (source !== videoUrl) setFailedSource(source); }}
    />
  );
}

function VideoPromotion({ videoUrl }: { videoUrl: string }) {
  const t = useMenuText();
  const embedUrl = getYouTubeEmbedUrl(videoUrl);

  if (isDirectVideoUrl(videoUrl)) return <DirectVideoPromotion videoUrl={videoUrl} />;

  if (embedUrl) {
    // TODO: YouTube/Vimeo autoplay loop behavior depends on the provider's iframe policy.
    return (
      <iframe
        src={embedUrl}
        title={t("프로모션 영상")}
        className="pointer-events-none absolute inset-0 h-full w-full"
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
      />
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-zinc-950">
      <span className="sr-only">{videoUrl}</span>
    </div>
  );
}

function PromotionPageView({ settings }: { settings: MenuPageDisplaySettings }) {
  const { promotion } = settings;
  const hasImage = promotion.mediaType === "image" && Boolean(promotion.mediaUrl);
  const hasVideo = promotion.mediaType === "video" && Boolean(promotion.videoUrl);

  return (
    <section className="relative h-full w-full overflow-hidden bg-zinc-950">
      {hasImage && promotion.mediaUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={promotion.mediaUrl} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      ) : hasVideo && promotion.videoUrl ? (
        <VideoPromotion videoUrl={promotion.videoUrl} />
      ) : (
        <div className="pointer-events-none absolute inset-0 bg-zinc-950" aria-hidden="true" />
      )}
    </section>
  );
}

function DisplayPageView({
  renderPage,
  data,
  fontSizeScale,
  timeSaleByItemId,
  nowMs,
}: {
  renderPage: DisplayRenderPage;
  data: PublicMenuTemplateProps;
  fontSizeScale: number;
  timeSaleByItemId: DisplayMenuTimeSaleMap;
  nowMs: number;
}) {
  const { page, categoryBlocks } = renderPage;
  const settings = normalizeMenuPageDisplaySettings(page.display_settings);

  if (settings.pageType === "promotion") {
    return <PromotionPageView settings={settings} />;
  }

  if (settings.menuLayoutType === "split_image_menu") {
    return (
      <SplitMenuPageView
        page={page}
        settings={settings}
        categories={data.categories}
        items={data.items}
        priceOptions={data.priceOptions}
        categoryBlocks={categoryBlocks ?? undefined}
        fontSizeScale={fontSizeScale}
        locale={data.locale}
        timeSaleByItemId={timeSaleByItemId}
        nowMs={nowMs}
      />
    );
  }

  return (
    <FullMenuPageView
      page={page}
      categories={data.categories}
      items={data.items}
      priceOptions={data.priceOptions}
      categoryBlocks={categoryBlocks ?? undefined}
      fontSizeScale={fontSizeScale}
      locale={data.locale}
      timeSaleByItemId={timeSaleByItemId}
      nowMs={nowMs}
    />
  );
}

function DisplayPageIndicator({
  pages,
  activePageId,
  onSelect,
}: {
  pages: DisplayRenderPage[];
  activePageId: string | null | undefined;
  onSelect: (pageId: string) => void;
}) {
  const index = pages.findIndex(page => page.id === activePageId);
  return <MenuViewerPagination page={index + 1} count={pages.length}
    onPrevious={() => onSelect(pages[index - 1].id)} onNext={() => onSelect(pages[index + 1].id)} />;
}

/** Lifting a finger counts as leaving the screen, so a touch keeps the controls long enough to press them. */
const DISPLAY_TOUCH_CONTROLS_MS = 5_000;

function useDisplayBottomControls() {
  const [visible, setVisible] = useState(false);
  const hideTimerRef = useRef<number | null>(null);

  const cancelHide = useCallback(() => {
    if (hideTimerRef.current === null) return;
    window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = null;
  }, []);

  const reveal = useCallback(() => {
    cancelHide();
    setVisible(true);
  }, [cancelHide]);

  const hide = useCallback(() => {
    cancelHide();
    setVisible(false);
  }, [cancelHide]);

  const hideLater = useCallback(() => {
    cancelHide();
    hideTimerRef.current = window.setTimeout(hide, DISPLAY_TOUCH_CONTROLS_MS);
  }, [cancelHide, hide]);

  const leave = useCallback((event: ReactPointerEvent) => {
    if (event.pointerType === "touch") hideLater();
    else hide();
  }, [hide, hideLater]);

  // A tapped button takes focus after the finger has left: restart that wait instead of showing the controls for good.
  const focus = useCallback(() => {
    if (hideTimerRef.current === null) reveal();
    else hideLater();
  }, [hideLater, reveal]);

  useEffect(() => cancelHide, [cancelHide]);

  return { visible, reveal, hide, leave, focus };
}

function useDisplayTimeSaleNowMs(
  timeSales: PublicMenuTemplateProps["timeSales"],
  initialNowMs: number,
) {
  const [nowMs, setNowMs] = useState(() => Number.isFinite(initialNowMs) ? initialNowMs : Date.now());

  useEffect(() => {
    if (timeSales.length === 0) return undefined;

    const refreshNow = () => setNowMs(Date.now());
    const needsLiveCountdown = timeSales.some(
      (timeSale) => timeSale.timeDisplayMode === "countdown" || timeSale.timeDisplayMode === "message_and_countdown",
    );
    const intervalId = window.setInterval(refreshNow, needsLiveCountdown ? 1_000 : 30_000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") refreshNow();
    };

    refreshNow();
    window.addEventListener("focus", refreshNow);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshNow);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [timeSales]);

  return nowMs;
}

function useDisplayNextTimeSaleStartRefresh(
  nextTimeSaleStartAt: string | null | undefined,
  enabled: boolean,
) {
  const router = useRouter();
  const handledBoundaryRef = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled || !nextTimeSaleStartAt) return undefined;

    const boundaryMs = Date.parse(nextTimeSaleStartAt);
    if (!Number.isFinite(boundaryMs)) return undefined;

    let timeoutId: number | null = null;
    const refreshAtBoundary = () => {
      if (handledBoundaryRef.current === nextTimeSaleStartAt) return;
      handledBoundaryRef.current = nextTimeSaleStartAt;
      router.refresh();
    };
    const scheduleRefresh = () => {
      if (timeoutId != null) window.clearTimeout(timeoutId);
      const delayMs = boundaryMs - Date.now();
      if (delayMs <= 0) {
        refreshAtBoundary();
        timeoutId = null;
        return;
      }
      timeoutId = window.setTimeout(refreshAtBoundary, Math.min(delayMs + 25, 2_147_483_647));
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") scheduleRefresh();
    };

    scheduleRefresh();
    window.addEventListener("focus", scheduleRefresh);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (timeoutId != null) window.clearTimeout(timeoutId);
      window.removeEventListener("focus", scheduleRefresh);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [enabled, nextTimeSaleStartAt, router]);
}

export default function DisplayMenuA(props: PublicMenuTemplateProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pages = useMemo(
    () => sortMenuPages(props.pages.filter((page) => page.visible)),
    [props.pages]
  );
  const customTypography = getCustomTypographySettings(props.menuSite.settings, props.menuSite.page_settings);
  const typographySettings = mergeTypographySettings(props.menuSite.template_key, customTypography);
  const koreanFontAssets = getKoreanFontLoadAssets(typographySettings.korean_font_key);
  const hanFontAssets = getHanFontLoadAssets(typographySettings, props.locale);
  const englishFontAssets = getEnglishFontLoadAssets(typographySettings.english_font_key);
  const displayDesign = useMemo(() => readDisplayMenuDesign(props.menuSite.page_settings), [props.menuSite.page_settings]);
  // 기본 디자인 shares this renderer with 썸머블루 and only starts from neutral colours.
  const templateKey = props.menuSite.template_key ?? "display_menu_a";
  const savedDesignId = (props.menuSite.settings as Record<string, unknown> | null)?.menu_design_id;
  const standard = Boolean(getDefaultDesignReview(typeof savedDesignId === "string" ? savedDesignId : undefined, templateKey));
  const nativeColors = getDisplayNativeColors(templateKey, standard);
  const nativeWeight = standard ? undefined : getDisplayTemplateLook(templateKey).fontWeight;
  const decorations = useMemo(() => withNativeDisplayLines(displayDesign.decorations, templateKey, standard), [displayDesign.decorations, templateKey, standard]);
  const typographyStyle = {
    ...getTypographyCssVariables(typographySettings, props.menuSite.template_key, props.locale),
    "--display-surface-color": displayDesign.pageBackground ?? nativeColors.page,
    "--display-text-color": displayDesign.textColors.product ?? nativeColors.product,
    // An unset price follows 메뉴명, as in Basic.
    "--display-price-color": displayDesign.textColors.price ?? displayDesign.textColors.product ?? nativeColors.price,
    "--display-muted-text-color": displayDesign.textColors.supporting ?? nativeColors.supporting,
    "--display-accent-color": displayDesign.textColors.category ?? nativeColors.category,
    "--display-accent-soft-color": DISPLAY_COOL_ACCENT_SOFT_COLOR,
  } as CSSProperties;
  const fontSizeScale = getFontSizeMultiplier(typographySettings.font_size_scale_key, props.menuSite.template_key);
  const timeSaleNowMs = useDisplayTimeSaleNowMs(props.timeSales, props.initialNowMs);
  const timeSaleByItemId = useMemo(
    () => getActiveDisplayMenuTimeSalesByItemId(props.timeSales, timeSaleNowMs),
    [props.timeSales, timeSaleNowMs],
  );
  const resolvedPriceOptions = useMemo(
    () => resolveDisplayPriceOptions({
      categories: props.categories,
      items: props.items,
      legacyPriceOptions: props.priceOptions,
    }),
    [props.categories, props.items, props.priceOptions],
  );
  const resolvedData = useMemo(
    () => ({ ...props, priceOptions: resolvedPriceOptions }),
    [props, resolvedPriceOptions],
  );
  useDisplayNextTimeSaleStartRefresh(props.nextTimeSaleStartAt, props.mode === "public");
  const displayPages = useMemo(
    () => buildDisplayRenderPages({
      pages,
      categories: props.categories,
      items: props.items,
      priceOptions: resolvedPriceOptions,
    }),
    [pages, props.categories, props.items, resolvedPriceOptions]
  );
  const initialSelectedPageId =
    props.initialPreviewPageId &&
    displayPages.some((page) => page.id === props.initialPreviewPageId)
      ? props.initialPreviewPageId
      : displayPages[0]?.id ?? "";
  const [selectedPageId, setSelectedPageId] = useState(initialSelectedPageId);
  const effectiveSelectedPageId = displayPages.some((page) => page.id === selectedPageId)
    ? selectedPageId
    : initialSelectedPageId;
  const activeRenderPage = displayPages.find((page) => page.id === effectiveSelectedPageId) ?? displayPages[0] ?? null;
  const activePage = activeRenderPage?.page ?? null;
  const activePageIndex = activeRenderPage ? displayPages.findIndex((page) => page.id === activeRenderPage.id) : -1;
  const activePageParam = activePageIndex >= 0 ? String(activePageIndex + 1) : null;
  const isFramedPreview = props.mode === "preview" && searchParams.get("embedded") === "1" && searchParams.get("detached") !== "1";
  // 2026-12-07 (user): public displays show the same bottom page/language controls as the preview and stay on the
  // chosen page (no automatic rotation); the page is kept in ?page= so a reload reopens it.
  const showPreviewSelector = displayPages.length > 1;
  const activeSettings = activePage ? normalizeMenuPageDisplaySettings(activePage.display_settings) : null;
  const isPromotionPage = activeSettings?.pageType === "promotion";
  const isSplitMenuPage = activeSettings?.pageType !== "promotion" && activeSettings?.menuLayoutType === "split_image_menu";
  const displayTitle = props.menuSite.restaurant_name || props.menuSite.name || "ArtiMenu Display";
  const displayControls = useDisplayBottomControls();

  function syncDisplayControlsToPointer(clientY: number, target: EventTarget) {
    if ((target instanceof Element && target.closest("[data-display-bottom-controls]")) || clientY >= window.innerHeight * 0.82) {
      displayControls.reveal();
      return;
    }
    displayControls.hide();
  }

  function selectDisplayPage(pageId: string) {
    setSelectedPageId(pageId);

    const nextPageIndex = displayPages.findIndex((page) => page.id === pageId);
    if (nextPageIndex < 0) return;

    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(nextPageIndex + 1));
    const queryString = params.toString();
    const hash = window.location.hash;
    window.history.replaceState(null, "", `${pathname}${queryString ? `?${queryString}` : ""}${hash}`);
  }

  useEffect(() => {
    if (!isFramedPreview || window.parent === window) return;
    const report = () => window.parent.postMessage({ type: DISPLAY_PREVIEW_STATE, pageId: effectiveSelectedPageId, locale: props.locale }, window.location.origin);
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (event.data?.type === DISPLAY_PREVIEW_REQUEST) report();
      if (event.data?.type !== DISPLAY_PREVIEW_SELECT || !displayPages.some(page => page.id === event.data.pageId)) return;
      setSelectedPageId(event.data.pageId);
      const url = new URL(window.location.href);
      url.searchParams.set("page", String(displayPages.findIndex(page => page.id === event.data.pageId) + 1));
      window.history.replaceState(null, "", url);
    };
    window.addEventListener("message", receive);
    report();
    return () => window.removeEventListener("message", receive);
  }, [isFramedPreview, displayPages, effectiveSelectedPageId, props.locale]);

  if (!activeRenderPage || !activePage) {
    return (
      <>
        <KoreanFontAssets assets={[koreanFontAssets, englishFontAssets, ...hanFontAssets]} />
        <main className="flex min-h-screen items-center justify-center bg-white p-8 text-[var(--display-text-color)]" style={typographyStyle}>
          <h1 className="sr-only">{displayTitle}</h1>
          <div className="aspect-video w-full max-w-6xl">
            <EmptyDisplayPage />
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <KoreanFontAssets assets={[koreanFontAssets, englishFontAssets, ...hanFontAssets]} />
      <main
        className="menu-typography relative h-screen w-screen overflow-hidden bg-[var(--display-surface-color)] text-[var(--display-text-color)]"
        style={typographyStyle}
        onPointerMove={(event) => syncDisplayControlsToPointer(event.clientY, event.target)}
        onPointerDown={(event) => syncDisplayControlsToPointer(event.clientY, event.target)}
        onPointerLeave={displayControls.leave}
        onFocusCapture={displayControls.focus}
        onKeyDown={displayControls.reveal}
        data-display-preview-controls-visible={displayControls.visible ? "true" : "false"}
        data-display-active-page={activePageParam}
        data-display-weight={nativeWeight}
        data-spacing-contract="canvas-fit"
      >
        {nativeWeight ? <style>{`[data-display-weight="${nativeWeight}"] [data-display-category-section] * { font-weight: ${nativeWeight} !important; }`}</style> : null}
        <h1 className="sr-only">{displayTitle}</h1>
        <h2 className="sr-only">{activePage.title}</h2>
        {showPreviewSelector && (
          <div
            data-display-preview-pagination=""
            data-display-bottom-controls=""
            className={`absolute bottom-5 left-4 z-30 transition-opacity duration-300 sm:left-1/2 sm:-translate-x-1/2 ${
              displayControls.visible ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            <DisplayPageIndicator pages={displayPages} activePageId={activeRenderPage?.id} onSelect={selectDisplayPage} />
          </div>
        )}
        <div
          data-display-bottom-controls=""
          className={`absolute bottom-5 right-5 z-30 flex items-center gap-2 transition-opacity duration-300 ${
            displayControls.visible ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <MenuFullscreenButton variant="viewer" />
          <MenuLanguageSwitcher
            currentLocale={props.locale}
            enabledLocales={props.enabledLocales}
            compact
            menuPlacement="top"
            extraSearchParams={{ page: activePageParam }}
            triggerVariant="viewer"
          />
        </div>
        <section className={`relative h-screen w-screen overflow-hidden ${
          isPromotionPage ? "bg-zinc-950" : isSplitMenuPage ? "bg-[var(--display-surface-color)]" : "bg-[var(--display-surface-color)]"
        }`}>
          <div className="relative flex h-full min-h-0 flex-col">
            <div className="min-h-0 flex-1">
              <DisplayTemplateKeyContext value={templateKey}>
              <DisplayBadgeStylesContext value={getCustomBadgeStyles(props.menuSite.settings, props.menuSite.page_settings)}>
              <DisplayDecorationContext value={decorations}>
                <DisplayPageView
                  renderPage={activeRenderPage}
                  data={resolvedData}
                  fontSizeScale={fontSizeScale}
                  timeSaleByItemId={timeSaleByItemId}
                  nowMs={timeSaleNowMs}
                />
              </DisplayDecorationContext>
              </DisplayBadgeStylesContext>
              </DisplayTemplateKeyContext>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
