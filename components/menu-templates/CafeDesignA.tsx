/* eslint-disable @next/next/no-img-element */
"use client";
import { menuPatternBandRenderProps } from "@/lib/menu-pattern-bands";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { getMenuImageRadius } from "./shared/menu-image-radius";
import NativeBasicScroll from "./one-page/NativeBasicScroll";
import { Clock3, RefreshCw, X, ZoomIn } from "lucide-react";
import { useRouter } from "next/navigation";
import KoreanFontAssets from "@/components/menu-templates/shared/KoreanFontAssets";
import { getBasicTimeSaleFont } from "@/lib/basic-time-sale-font";
import ScriptAwareText from "@/components/menu-templates/shared/ScriptAwareText";
import CafeAWidgetBlock, { type CafeAWidgetPreview } from "@/components/menu-templates/CafeAWidgetBlock";
import { applyOrderedCanvasLayout, clearOrderedCanvasLayout } from "@/components/menu-templates/one-page/pc-tablet/ordered-canvas-layout";
import MenuLanguageSwitcher from "@/components/menu-templates/shared/MenuLanguageSwitcher";
import MobileNoticeList from "@/components/menu-templates/one-page/mobile/MobileNoticeList";
import headerInformationStyles from "./shared/MenuHeaderInformation.module.css";
import MenuClampedCopy from "./shared/MenuClampedCopy";
import MenuBrandLogo from "@/components/menu-templates/shared/MenuBrandLogo";
import MobileBrandTitle from "@/components/menu-templates/shared/MobileBrandTitle";
import CanvasBrandTitle from "@/components/menu-templates/shared/CanvasBrandTitle";
import { applyOnePageChipLayout, applyOnePageChipLayouts } from "@/components/menu-templates/one-page-chip-layout";
import type { PublicMenuTemplateProps } from "@/components/menu-templates/types";
import MenuOrderAddButton from "@/components/public-menu/order-call/MenuOrderAddButton";
import upperLeftStyles from "./defaults/UpperLeftRepresentative.module.css";
import { useDefaultDesign, useDefaultDesignLayout, useDefaultDesignLogoImage } from "@/components/menu-templates/defaults/DefaultDesignScope";
import { OnePageCallButton, OnePageMobileCallBar, OnePageMobileCallDock, OnePageCallPalette, useOnePageCallActions } from "@/components/menu-templates/one-page/OnePageCallControls";
import { BASIC_RIGHT_EDGE_SAFETY_GAP_PX } from "@/lib/basic-template-constants";
import { getCafeAMenuWrapScaleCandidates, hasCafeAMenuWrapDensityImproved, type CafeAMenuWrapDensityDecision } from "@/lib/cafe-a-wrap-density";
import { DEFAULT_LOCALE } from "@/lib/locales";
import { translateMenuText } from "@/lib/menu-ui-copy";
import { useMenuLocale, useMenuText } from "./shared/MenuLocaleScope";
import { getMenuItemBadgeLabel } from "@/lib/menu-badges";
import { isMenuCoverVisibleOnDevice } from "@/lib/menu-cover-device-visibility";
import { getPcTabletLayoutModeFromPageSettings } from "@/lib/menu-layout-modes";
import type { MenuPreviewDevice } from "@/lib/menu-preview-devices";
import { PANEL_INTRO_KEY, PANEL_FEATURED_IMAGE, PANEL_MOBILE_FEATURED_IMAGE, resolvePanelTextInk, withPanelIntro } from "@/lib/one-page-panel-flow";
import { getOnePageTopRowAlignment, getFixedOnePageLayoutShell, type OnePageLayoutShell } from "@/lib/one-page-layout-shells";
import { getOnePageCategoryOrderTier, inferOnePageCategoryAffinity, getConventionalCategoryRank } from "@/lib/one-page-category-order";
import { getOrderedFlowNextBlockTypes, resolveOrderedFlowBoundary } from "@/lib/one-page-flow-boundaries";
import { getOrderedFlowColumnWidth } from "@/lib/ordered-flow-packing";
import { getOnePageContentSignature } from "@/lib/one-page-content-signature";
import { shouldRelaxOnePageCopyReference } from "@/lib/one-page-copy-reference";
import { getOnePageItemRhythmMultiplier, getOnePageRhythmMode, usesOnePageProportionFitPolicy, usesOnePageProportionPolicy } from "@/lib/one-page-proportion-policy";
import { getOnePageItemNameCeilingRem, getOnePageTypographyProfile } from "@/lib/one-page-typography-profile";
import { shouldPreferActualCopyBeforeRescue, isOnePageCategoryOrderCandidatePreferred, ONE_PAGE_PREFERRED_MAX_MENU_COLUMNS, orderOnePageMenuColumnCandidates, selectOnePageFitTierState } from "@/lib/one-page-fit-policy";
import { formatMenuPriceByMode, getPriceDisplayModeFromSettings } from "@/lib/menu-price-format";
import { getMenuPublicCapabilities } from "@/lib/menu-public-capabilities";
import { formatTimeSaleDigitalCountdownLabel } from "@/lib/menu-time-sale-display";
import { getTemplateTimeSaleBadgeTextColor, normalizeTimeSaleBadgeBackgroundColor } from "@/lib/menu-time-sales";
import { getActiveTimeSaleWindowEndMs, getNextTimeSaleBoundaryMs as getScheduleNextTimeSaleBoundaryMs, isTimeSaleActiveAt, type NormalizedTimeSaleSchedule } from "@/lib/menu-time-sale-schedule";
import { MENU_LIMITS } from "@/lib/menu-starter-presets";
import { getMochaForestPanelRole, MOCHA_FOREST_PANEL_COLORS, type MochaForestPanel } from "@/lib/mocha-forest-panels";
import { getBadgeStyleCss, getBadgeStyleForItem, getCustomBadgeStyles } from "@/lib/template-badge-styles";
import { resolvedMenuTextColors } from "@/lib/menu-text-colors";
import { getMenuDesignBackgrounds, getResolvedBackgroundColor } from "@/lib/template-background-colors";
import { getBasicPricingCapabilities, getTemplateCapabilities, type TemplateCapabilities } from "@/lib/template-capabilities";
import { getTemplateContentSeparatorRules, shouldShowCategoryContentDivider } from "@/lib/template-content-separator-rules";
import { readMenuDecorations, supportsMenuDecorations } from "@/lib/menu-decorations";
import { useMenuDecorations } from "./shared/MenuDecorationContext";
import { getMenuLayoutDensity, getTemplateLayoutRules, type MenuLayoutDensity } from "@/lib/template-layout-rules";
import {
  getCustomTypographySettings,
  getEnglishFontLoadAssets,
  getEnglishFontOpticalSizeScale,
  getHanFontLoadAssets,
  getKoreanFontLoadAssets,
  getTypographyCssVariables,
  getTypographyCustomColorRoles,
  getTypographyRoleFontLoadAssets,
  mergeTypographySettings,
  type TypographySettings,
} from "@/lib/template-typography-presets";
import { formatMenuPrice, shouldShowMenuItemTraits } from "@/types/menu";
import {
  type CafeDesignABalancedBlockMeasurement,
  type CafeDesignABalancedSimulatedColumn,
  type CafeDesignABalancedVariant,
  type CafeDesignACategoryContentBlock,
  type CafeDesignAContentBlock,
  type CafeDesignAContentBlockType,
  type CafeDesignAFeaturedHeroSlide,
  type CafeDesignAFinalFillBoost,
  type CafeDesignAFitMeasurement,
  type CafeDesignAFitPresentationState,
  type CafeDesignAFitState,
  type CafeDesignALayoutMode,
  type CafeDesignALocale,
  type CafeDesignAPriceDisplayMode,
  type CafeDesignAPriceRailColumn,
  type CafeDesignAPriceToken,
  type CafeDesignAProps,
  type CafeDesignASkin,
  type CafeDesignATimeSaleMatch,
  type CafeDesignAWidgetContentBlock,
  type CafeMenuImagePreview,
  type MenuCategory,
  type MenuGroup,
  type MenuItem,
  type MenuPageGroup,
  type PublicFeaturedSlide,
  type PublicMenuWidget,
  type PublicTimeSale,
  type PublicTimeSaleItem,
} from "@/components/menu-templates/shared/cafe-template-types";
import { formatPriceOption, getItemPriceColumnTokens, getItemPriceOptions, getItemPriceTokensForCategory, getVisibleCategoryPriceColumns } from "@/components/menu-templates/shared/cafe-menu-pricing";
import { getDisplayName, getMenuDescriptionSizeClassName, hasVisibleMenuItemImage, shouldUseBrandLogo } from "@/components/menu-templates/shared/cafe-template-content";
import {
  BALANCED_FAILED_GAP,
  BALANCED_LAYOUT_VARIANTS,
  BALANCED_MIN_QUALITY_FONT_SCALE,
  BALANCED_TARGET_MAX_GAP,
  BALANCED_TARGET_MIN_GAP,
  BALANCED_VISIBLE_GAP,
  CAFE_A_FOOTER_INFO_TABLET_TOP_SAFETY_GAP_PX,
  CAFE_A_FOOTER_INFO_TOP_SAFETY_GAP_PX,
  CAFE_A_VISIBLE_CONTENT_SELECTOR,
  DEFAULT_BALANCED_VARIANT,
  DEFAULT_FIT_STATE,
  DEFAULT_ORDERED_BALANCED_FINAL_FILL_BOOST,
  DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION,
  FIT_FONT_SCALE_CANDIDATES,
  FIT_PRESENTATION_FAILURE_GRACE_MS,
  FIT_PRESENTATION_FONT_WAIT_MS,
  FIT_PRESENTATION_MIN_SAFETY_SCALE,
  FIT_PRESENTATION_STABLE_MS,
  FIT_WARNING_FONT_SCALE,
  ORDERED_BALANCED_CROP_TOLERANCE,
  ORDERED_BALANCED_FINAL_FILL_BOOST_LEVELS,
  ORDERED_BALANCED_FINAL_FILL_BOOST_MIN_GAP,
  ORDERED_BALANCED_FINAL_FILL_BOOST_TRIGGER_GAP,
  ORDERED_BALANCED_FIT_FONT_SCALE_CANDIDATES,
  ORDERED_BALANCED_GAP_IMPROVEMENT_EPSILON,
  ORDERED_BALANCED_MAX_EXHAUSTIVE_COLUMNS,
  ORDERED_BALANCED_MIN_QUALITY_FONT_SCALE,
  ORDERED_BALANCED_SAFE_CONVERGENCE_LIMIT,
  ORDERED_BALANCED_SCALE_EPSILON,
  ORDERED_BALANCED_SIZE_BUCKET,
  ORDERED_BALANCED_TARGET_MAX_VISIBLE_GAP,
  ORDERED_BALANCED_TARGET_MIN_VISIBLE_GAP,
  ORDERED_BALANCED_TARGET_VISIBLE_GAP,
  ORDERED_BALANCED_VIEWPORT_BUCKET,
  ORDERED_FIT_ACCEPTABLE_MAX_GAP,
  ORDERED_FIT_BASE_MENU_VISUAL_SCALE,
  ORDERED_FIT_COLUMN_EXPANSION_FONT_FLOOR,
  ORDERED_FIT_EMERGENCY_FONT_SCALE_MENU_WIDTH_PX,
  ORDERED_FIT_FINAL_FILL_COMPENSATION_LEVELS,
  ORDERED_FIT_FINAL_FILL_MIN_GAP,
  ORDERED_FIT_FINAL_FILL_TARGET_GAP,
  ORDERED_FIT_FINAL_FILL_TRIGGER_GAP,
  ORDERED_FIT_FONT_SCALE_CANDIDATES,
  ORDERED_FIT_LOOSE_GAP,
  ORDERED_FIT_MIN_READABLE_COLUMN_WIDTH_PX,
  ORDERED_FIT_MIN_SAFETY_GAP,
  ORDERED_FIT_MIN_STANDARD_FONT_SCALE,
  ORDERED_FIT_TARGET_GAP,
  ORDERED_FIT_TARGET_MAX_GAP,
  ORDERED_FIT_TARGET_MIN_GAP,
  areFinalFillBoostsEqual,
  areFitStatesEqual,
  beginCafeAThreePartReference,
  createBalancedSimulatedColumns,
  createOrderedBalancedColumnsFromBreakIndices,
  estimateContentBlockHeight,
  findHighestSafeFitPresentationScale,
  getBalancedBlockMeasurements,
  getBalancedFitColumnCandidates,
  getBalancedFitGapScale,
  getBalancedMeasurementFromColumns,
  getBalancedMenuColumns,
  getBoostedFitState,
  getCafeAActualDomCropMeasurement,
  getCafeAClippingBottom,
  getCafeAFooterInfo,
  getCategoryItems,
  getCenterRailContentColumns,
  getFitGapStyle,
  getFitStyle,
  getFlatContentBlocks,
  getImageMenuColumnCandidates,
  getItemTraits,
  getMenuItemMetaText,
  getMenuSiteSettingString,
  getOrderedBalancedBreaksFromColumns,
  getOrderedBalancedBucketedMetric,
  getOrderedBalancedCandidateKey,
  getOrderedBalancedCandidateKeyFromParts,
  getOrderedBalancedColumnFillMetrics,
  getOrderedBalancedColumnTargetHeights,
  getOrderedBalancedContiguousColumnCandidates,
  getOrderedBalancedContiguousColumns,
  getOrderedBalancedFitColumnCandidates,
  getOrderedBalancedFitFontScaleCandidates,
  getOrderedBalancedFitGapScale,
  getOrderedBalancedMenuColumns,
  getOrderedBalancedWidgetFitColumnCandidates,
  getOrderedFitColumnCandidates,
  getOrderedFitCycleStateKey,
  getOrderedFitGapScale,
  getPreviewFitFontScaleCandidates,
  getVisibleElementBottom,
  hasMenuSiteSetting,
  hasOrderedBalancedAtomicBlockOverflow,
  isDenseOrderedBalancedMenu,
  isOrderedBalancedCandidateBetter,
  measureCafeABalancedFit,
  measureCafeAMenuWrapDensity,
  measureCafeAOrderedFit,
  roundFitMetric,
  roundFitScale,
  shouldKeepOrderedBalancedCurrentState,
  shouldKeepOrderedBalancedSettledCandidate,
} from "@/components/menu-templates/one-page/pc-tablet/cafe-fit-engine";


const CafeATimeSaleInitialNowContext = createContext(0);


function normalizeInitialNowMs(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}


function useCafeATimeSaleInitialNowMs() {
  return useContext(CafeATimeSaleInitialNowContext);
}


function getMenuDeviceForViewportWidth(width: number): MenuPreviewDevice {
  if (width < 768) return "mobile";
  if (width < 1280) return "tablet";
  return "pc";
}


function useMenuCoverRenderDevice(previewDevice: MenuPreviewDevice | undefined) {
  const [viewportDevice, setViewportDevice] = useState<MenuPreviewDevice>(previewDevice ?? "pc");

  useEffect(() => {
    if (previewDevice) return;

    const updateViewportDevice = () => setViewportDevice(getMenuDeviceForViewportWidth(window.innerWidth));
    updateViewportDevice();
    window.addEventListener("resize", updateViewportDevice);
    return () => window.removeEventListener("resize", updateViewportDevice);
  }, [previewDevice]);

  return previewDevice ?? viewportDevice;
}

const CAFE_A_TIME_SALE_ACCENT = "#C62828";

const CAFE_A_SOLD_OUT_LABELS: Record<CafeDesignALocale, string> = {
  ko: "품절",
  en: "SOLD OUT",
  zh: "售罄",
  ja: "売り切れ",
};

const FEATURED_CAROUSEL_INTERVAL_MS = 5000;

const FEATURED_CAROUSEL_DRAG_START_THRESHOLD_PX = 6;

const FEATURED_CAROUSEL_SWIPE_THRESHOLD_PX = 40;


function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}


function stripFeaturedPriceOptionLabel(price: string, label?: string | null) {
  const trimmedPrice = price.trim();
  const trimmedLabel = label?.trim();
  if (trimmedLabel) {
    return trimmedPrice.replace(new RegExp(`^${escapeRegExp(trimmedLabel)}[\\s:·/-]+`, "i"), "").trim();
  }

  return trimmedPrice.replace(/^(HOT|ICE)[\s:·/-]+/i, "").trim();
}


function getItemPriceDisplay(
  item: MenuItem,
  priceOptions: PublicMenuTemplateProps["priceOptions"],
  capabilities: TemplateCapabilities,
  options: { showOptionLabel?: boolean; dedupeSamePrices?: boolean } = {},
  priceDisplayMode: CafeDesignAPriceDisplayMode = null,
) {
  if (item.price_visible === false) return null;

  const showOptionLabel = options.showOptionLabel ?? true;
  const dedupeSamePrices = options.dedupeSamePrices ?? false;
  const maxOptions = capabilities.maxPriceOptionsPerItem ?? MENU_LIMITS.maxPriceOptionsPerItem;
  const visibleOptions = capabilities.priceOptions ? getItemPriceOptions(priceOptions, item.id, maxOptions) : [];
  if (visibleOptions.length > 0) {
    const optionPrices = visibleOptions
      .map((option) => {
        const optionPrice = formatPriceOption(option, priceDisplayMode);
        if (showOptionLabel) return optionPrice ? `${option.label} ${optionPrice}` : option.label;
        return optionPrice ? stripFeaturedPriceOptionLabel(optionPrice, option.label) : "";
      })
      .filter(Boolean);
    const displayPrices = dedupeSamePrices ? Array.from(new Set(optionPrices)) : optionPrices;

    return displayPrices.join(" / ");
  }

  if (item.price_label?.trim()) {
    return showOptionLabel ? item.price_label.trim() : stripFeaturedPriceOptionLabel(item.price_label);
  }

  if (priceDisplayMode) {
    return formatMenuPriceByMode(item.price, priceDisplayMode);
  }

  return formatMenuPrice(item);
}


function getColumnTimeSalePrice({
  item,
  token,
  timeSale,
  templateKey,
  priceDisplayMode,
  nowMs,
}: {
  item: MenuItem;
  token: CafeDesignAPriceToken;
  timeSale?: CafeDesignATimeSaleMatch;
  templateKey: string | null | undefined;
  priceDisplayMode: CafeDesignAPriceDisplayMode;
  nowMs: number;
}) {
  const originalPrice = token.originalPrice;
  const saleTarget = token.priceColumnId ? timeSale?.optionItemsByPriceColumnId.get(token.priceColumnId) : undefined;
  const salePrice = saleTarget?.salePrice;
  const canShowSale =
    item.is_sold_out !== true &&
    isCafeDesignATimeSaleTemplate(templateKey) &&
    Boolean(timeSale && isTimeSaleCurrentlyActive(timeSale.promotion, nowMs)) &&
    saleTarget?.visible !== false &&
    typeof originalPrice === "number" &&
    Number.isFinite(originalPrice) &&
    originalPrice > 0 &&
    typeof salePrice === "number" &&
    Number.isFinite(salePrice) &&
    salePrice > 0 &&
    salePrice < originalPrice;

  return canShowSale && saleTarget ? getTimeSalePriceDisplay(saleTarget, priceDisplayMode) : "";
}


/** The linked product's selling price while its time sale runs, in the same order as its regular price text. */
function getFeaturedTimeSalePrice({
  item,
  category,
  data,
  capabilities,
  priceDisplayMode = null,
  nowMs,
}: {
  item: MenuItem;
  category: MenuCategory | null;
  data: PublicMenuTemplateProps;
  capabilities: TemplateCapabilities;
  priceDisplayMode?: CafeDesignAPriceDisplayMode;
  nowMs: number;
}) {
  const templateKey = data.menuSite.template_key;
  if (!category || item.is_sold_out === true || item.price_visible === false) return "";
  const timeSale = getTimeSaleByItemId(data.timeSales, templateKey, nowMs).get(item.id);
  if (!timeSale) return "";

  const { priceTokens, usesPriceColumns } = getItemPriceTokensForCategory(item, category, data.priceOptions, capabilities, priceDisplayMode);
  if (usesPriceColumns) {
    const columns = priceTokens.filter((token) => token.price).map((token) => ({
      price: token.price,
      salePrice: getColumnTimeSalePrice({ item, token, timeSale, templateKey, priceDisplayMode, nowMs }),
    }));
    return columns.some((column) => column.salePrice) ? columns.map((column) => column.salePrice || column.price).join(" / ") : "";
  }

  // Same conditions as the menu row: one plain price and a saved sale price.
  return timeSale.item && priceTokens.length === 1 && !item.price_label?.trim() ? getTimeSalePriceDisplay(timeSale.item, priceDisplayMode) : "";
}


function getCategoryPriceRailColumns({
  category,
  items,
  timeSaleByItemId,
  templateKey,
  priceDisplayMode,
  nowMs,
}: {
  category: MenuCategory;
  items: MenuItem[];
  timeSaleByItemId: Map<string, CafeDesignATimeSaleMatch>;
  templateKey: string | null | undefined;
  priceDisplayMode: CafeDesignAPriceDisplayMode;
  nowMs: number;
}): CafeDesignAPriceRailColumn[] {
  const columns = getVisibleCategoryPriceColumns(category);
  if (columns.length === 0) return [];

  const candidatesByColumnId = new Map(columns.map((column) => [column.id, new Set<string>()]));
  for (const item of items) {
    const timeSale = timeSaleByItemId.get(item.id);
    for (const token of getItemPriceColumnTokens(item, category, priceDisplayMode)) {
      if (!token.priceColumnId) continue;
      const candidates = candidatesByColumnId.get(token.priceColumnId);
      if (!candidates) continue;

      const regularPrice = token.price.trim();
      if (regularPrice) candidates.add(regularPrice);
      const salePrice = getColumnTimeSalePrice({ item, token, timeSale, templateKey, priceDisplayMode, nowMs }).trim();
      if (salePrice) candidates.add(salePrice);
    }
  }

  const hasAnyPrice = Array.from(candidatesByColumnId.values()).some((candidates) => candidates.size > 0);
  if (!hasAnyPrice) return [];

  return columns.map((column) => ({
    id: column.id,
    label: column.label.trim(),
    widthCandidates: Array.from(candidatesByColumnId.get(column.id) ?? []).sort((a, b) => a.localeCompare(b, "ko")),
  }));
}


function getItemPriceColumnDisplay(
  item: MenuItem,
  category: MenuCategory,
  options: { showOptionLabel?: boolean } = {},
  priceDisplayMode: CafeDesignAPriceDisplayMode = null,
) {
  const showOptionLabel = options.showOptionLabel ?? true;
  const tokens = getItemPriceColumnTokens(item, category, priceDisplayMode).filter((token) => token.price);
  if (tokens.length === 0) return null;

  return tokens.map((token) => (showOptionLabel && token.label ? `${token.label} ${token.price}` : token.price)).join(" / ");
}


function isCafeDesignATimeSaleTemplate(templateKey?: string | null) {
  return templateKey === "restaurant_onue_a" || templateKey === "cafe_design_a" || templateKey === "cafe_mocha_forest_a" || templateKey === "cafe_sunday_line_a" || templateKey === "cafe_van_gogh_a" || templateKey === "restaurant_aonami_a" || templateKey === "restaurant_hanago_a" || templateKey === "fast_food_pauls_burger_a" || templateKey === "restaurant_gnq_a" || templateKey === "restaurant_toriclub_a" || templateKey === "restaurant_aged_hanwoo_a" || templateKey === "cafe_round_focus_a" || templateKey === "fast_food_loop_bagel_a";
}


function getCafeASoldOutLabel(locale: CafeDesignALocale) {
  return CAFE_A_SOLD_OUT_LABELS[locale] ?? CAFE_A_SOLD_OUT_LABELS[DEFAULT_LOCALE];
}


function getSafeDateMs(value: string | null | undefined) {
  if (!value) return NaN;
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : NaN;
}


function getTimeSaleSchedule(timeSale: PublicTimeSale): NormalizedTimeSaleSchedule {
  return {
    active: true,
    scheduleType: timeSale.scheduleType,
    startsAt: timeSale.startsAt,
    endsAt: timeSale.endsAt,
    dailyStartTime: timeSale.dailyStartTime,
    dailyEndTime: timeSale.dailyEndTime,
    timeZone: "Asia/Seoul",
  };
}


function isTimeSaleCurrentlyActive(timeSale: PublicTimeSale, nowMs: number) {
  return isTimeSaleActiveAt(getTimeSaleSchedule(timeSale), nowMs);
}


function getTimeSaleByItemId(timeSales: PublicMenuTemplateProps["timeSales"], templateKey: string | null | undefined, nowMs: number) {
  const map = new Map<string, CafeDesignATimeSaleMatch>();
  if (!isCafeDesignATimeSaleTemplate(templateKey)) return map;

  for (const promotion of timeSales) {
    if (!isTimeSaleCurrentlyActive(promotion, nowMs)) continue;

    for (const item of promotion.items) {
      if (item.visible === false || item.salePrice == null || !Number.isFinite(item.salePrice) || item.salePrice <= 0) continue;

      let match = map.get(item.menuItemId);
      if (!match) {
        match = {
          promotion,
          optionItemsByPriceColumnId: new Map<string, PublicTimeSaleItem>(),
        };
        map.set(item.menuItemId, match);
      }

      if (match.promotion.id !== promotion.id) continue;

      if (item.priceColumnId === null) {
        match.item ??= item;
        continue;
      }

      if (!match.optionItemsByPriceColumnId.has(item.priceColumnId)) {
        match.optionItemsByPriceColumnId.set(item.priceColumnId, item);
      }
    }
  }

  return map;
}


function getNextTimeSaleBoundaryMs(
  timeSales: PublicMenuTemplateProps["timeSales"],
  templateKey: string | null | undefined,
  nowMs: number,
) {
  if (!isCafeDesignATimeSaleTemplate(templateKey)) return null;

  let nextBoundaryMs = Number.POSITIVE_INFINITY;
  for (const promotion of timeSales) {
    const boundaryMs = getScheduleNextTimeSaleBoundaryMs(getTimeSaleSchedule(promotion), nowMs);
    if (boundaryMs != null) nextBoundaryMs = Math.min(nextBoundaryMs, boundaryMs);
  }

  return Number.isFinite(nextBoundaryMs) ? nextBoundaryMs : null;
}


function useTimeSaleBoundaryNowMs(timeSales: PublicMenuTemplateProps["timeSales"], templateKey: string | null | undefined, initialNowMs: number) {
  const [nowMs, setNowMs] = useState(() => normalizeInitialNowMs(initialNowMs));

  useEffect(() => {
    if (!isCafeDesignATimeSaleTemplate(templateKey)) return;

    const refreshNow = () => setNowMs(Date.now());
    const nextBoundaryMs = getNextTimeSaleBoundaryMs(timeSales, templateKey, Date.now());
    const timeoutDelayMs = nextBoundaryMs == null
      ? null
      : Math.min(Math.max(0, nextBoundaryMs - Date.now() + 25), 2_147_483_647);
    const timeoutId = timeoutDelayMs == null ? null : window.setTimeout(refreshNow, timeoutDelayMs);
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") refreshNow();
    };

    window.addEventListener("focus", refreshNow);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (timeoutId != null) window.clearTimeout(timeoutId);
      window.removeEventListener("focus", refreshNow);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [templateKey, timeSales, nowMs]);

  return nowMs;
}


export function useNextTimeSaleStartRefresh(nextTimeSaleStartAt: string | null | undefined, enabled: boolean) {
  const router = useRouter();
  const handledBoundaryRef = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled || !nextTimeSaleStartAt) return;

    const boundaryMs = getSafeDateMs(nextTimeSaleStartAt);
    if (!Number.isFinite(boundaryMs)) return;

    const refreshForBoundary = () => {
      if (handledBoundaryRef.current === nextTimeSaleStartAt) return;

      handledBoundaryRef.current = nextTimeSaleStartAt;
      router.refresh();
    };
    const scheduleFromNow = () => {
      const nowMs = Date.now();

      if (boundaryMs <= nowMs) {
        refreshForBoundary();
        return null;
      }

      return window.setTimeout(refreshForBoundary, Math.min(boundaryMs - nowMs + 100, 2_147_483_647));
    };
    let timeoutId = scheduleFromNow();
    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;

      if (timeoutId != null) {
        window.clearTimeout(timeoutId);
      }

      timeoutId = scheduleFromNow();
    };
    const handleFocus = () => {
      if (timeoutId != null) {
        window.clearTimeout(timeoutId);
      }

      timeoutId = scheduleFromNow();
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (timeoutId != null) window.clearTimeout(timeoutId);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [enabled, nextTimeSaleStartAt, router]);
}


function formatTimeSalePrice(price: number | null, priceDisplayMode: CafeDesignAPriceDisplayMode = null) {
  if (typeof price !== "number" || !Number.isFinite(price)) return "";
  if (priceDisplayMode) return formatMenuPriceByMode(price, priceDisplayMode);

  return new Intl.NumberFormat("ko-KR", {
    style: "currency",
    currency: "KRW",
    maximumFractionDigits: 0,
  }).format(price);
}


function getTimeSalePriceDisplay(item: PublicTimeSaleItem, priceDisplayMode: CafeDesignAPriceDisplayMode = null) {
  if (priceDisplayMode) return formatTimeSalePrice(item.salePrice, priceDisplayMode);

  const label = item.salePriceLabel?.trim();
  if (label) return label;
  return formatTimeSalePrice(item.salePrice, priceDisplayMode);
}


function getDatePartsInTimeZone(value: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat("ko-KR", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(value));

  const getPart = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  return {
    year: getPart("year"),
    month: getPart("month"),
    day: getPart("day"),
    hour: getPart("hour"),
    minute: getPart("minute"),
  };
}


function formatTwoDigit(value: number) {
  return String(value).padStart(2, "0");
}


function formatTimeSaleDateLabel(target: ReturnType<typeof getDatePartsInTimeZone>, today: ReturnType<typeof getDatePartsInTimeZone>, timeText: string, locale: CafeDesignALocale) {
  if (locale === "en") {
    if (target.year === today.year && target.month === today.month && target.day === today.day) return `Until today ${timeText}`;
    if (target.year === today.year && target.month === today.month) return `Until ${target.day} ${timeText}`;
    if (target.year === today.year) return `Until ${target.month}/${target.day} ${timeText}`;
    return `Until ${target.year}/${target.month}/${target.day} ${timeText}`;
  }

  if (locale === "zh") {
    if (target.year === today.year && target.month === today.month && target.day === today.day) return `今天${timeText}截止`;
    if (target.year === today.year && target.month === today.month) return `${target.day}日${timeText}截止`;
    if (target.year === today.year) return `${target.month}月${target.day}日${timeText}截止`;
    return `${target.year}年${target.month}月${target.day}日${timeText}截止`;
  }

  if (locale === "ja") {
    if (target.year === today.year && target.month === today.month && target.day === today.day) return `本日${timeText}まで`;
    if (target.year === today.year && target.month === today.month) return `${target.day}日${timeText}まで`;
    if (target.year === today.year) return `${target.month}月${target.day}日${timeText}まで`;
    return `${target.year}年${target.month}月${target.day}日${timeText}まで`;
  }

  if (target.year === today.year && target.month === today.month && target.day === today.day) {
    return `오늘 ${timeText}까지`;
  }

  if (target.year === today.year && target.month === today.month) {
    return `${target.day}일 ${timeText}까지`;
  }

  if (target.year === today.year) {
    return `${target.month}월 ${target.day}일 ${timeText}까지`;
  }

  return `${target.year}년 ${target.month}월 ${target.day}일 ${timeText}까지`;
}


function formatTimeSaleDeadlineLabel(endsAt: string, timezone: string, nowMs: number, locale: CafeDesignALocale) {
  const timeZone = timezone || "Asia/Seoul";
  const target = getDatePartsInTimeZone(endsAt, timeZone);
  const today = getDatePartsInTimeZone(new Date(nowMs).toISOString(), timeZone);

  if (![target.year, target.month, target.day, target.hour, target.minute].every(Number.isFinite)) {
    if (locale === "en") return "Until closing time";
    if (locale === "zh") return "截止时间前";
    if (locale === "ja") return "終了時間まで";
    return "마감 시간까지";
  }

  const timeText = `${formatTwoDigit(target.hour)}:${formatTwoDigit(target.minute)}`;
  return formatTimeSaleDateLabel(target, today, timeText, locale);
}


function formatCountdownLabel(endsAtMs: number, nowMs: number, locale: CafeDesignALocale) {
  const remainingMs = Math.max(0, endsAtMs - nowMs);
  const totalMinutes = Math.max(1, Math.ceil(remainingMs / 60_000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  if (locale === "en") {
    if (days > 0) return hours > 0 ? `${days}d ${hours}h left` : `${days}d left`;
    if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m left` : `${hours}h left`;
    return `${minutes}m left`;
  }

  if (locale === "zh") {
    if (days > 0) return hours > 0 ? `剩余${days}天${hours}小时` : `剩余${days}天`;
    if (hours > 0) return minutes > 0 ? `剩余${hours}小时${minutes}分钟` : `剩余${hours}小时`;
    return `剩余${minutes}分钟`;
  }

  if (locale === "ja") {
    if (days > 0) return hours > 0 ? `残り${days}日${hours}時間` : `残り${days}日`;
    if (hours > 0) return minutes > 0 ? `残り${hours}時間${minutes}分` : `残り${hours}時間`;
    return `残り${minutes}分`;
  }

  if (days > 0) return hours > 0 ? `${days}일 ${hours}시간 남음` : `${days}일 남음`;
  if (hours > 0) return minutes > 0 ? `${hours}시간 ${minutes}분 남음` : `${hours}시간 남음`;
  return `${minutes}분 남음`;
}


function getActiveTimeSaleEndMs(timeSale: PublicTimeSale, nowMs: number) {
  return getActiveTimeSaleWindowEndMs(getTimeSaleSchedule(timeSale), nowMs);
}


function TimeSalePriceBlock({
  timeSale,
  originalPrice,
  salePrice,
  priceClassName,
  stacked = false,
}: {
  timeSale: PublicTimeSale;
  originalPrice: string;
  salePrice: string;
  priceClassName: string;
  stacked?: boolean;
}) {
  const [nowMs, setNowMs] = useState<number | null>(null);
  const accentColor = getCafeATimeSaleAccentColor(timeSale.badgeBackgroundColor);

  useEffect(() => {
    const updateNow = () => setNowMs(Date.now());
    updateNow();
    if (timeSale.timeDisplayMode !== "countdown") return;

    const intervalId = window.setInterval(updateNow, 1000);
    return () => window.clearInterval(intervalId);
  }, [timeSale.timeDisplayMode]);

  if (nowMs != null && !isTimeSaleCurrentlyActive(timeSale, nowMs)) {
    return (
      <span className={`cafe-a-menu-price whitespace-nowrap font-bold leading-none ${priceClassName}`}>
        <ScriptAwareText text={originalPrice} />
      </span>
    );
  }

  return (
    <span
      className={`cafe-a-time-sale-price-block ${stacked ? "cafe-a-time-sale-price-block-stacked" : "cafe-a-time-sale-price-block-inline"} inline-flex whitespace-nowrap text-right`}
      style={{ "--cafe-a-time-sale-accent": accentColor } as CSSProperties}
      data-cafe-a-time-sale-price=""
    >
      {stacked ? (
        <>
          <span className={`cafe-a-menu-price cafe-a-time-sale-price whitespace-nowrap font-black leading-none ${priceClassName}`}>
            <ScriptAwareText text={salePrice} />
          </span>
          <span className="cafe-a-time-sale-regular-price whitespace-nowrap text-[0.72em] font-bold leading-none line-through decoration-1">
            <ScriptAwareText text={originalPrice} />
          </span>
        </>
      ) : (
        <>
          <span className="cafe-a-time-sale-regular-price whitespace-nowrap text-[0.72em] font-bold leading-none line-through decoration-1">
            <ScriptAwareText text={originalPrice} />
          </span>
          <span className={`cafe-a-menu-price cafe-a-time-sale-price whitespace-nowrap font-black leading-none ${priceClassName}`}>
            <ScriptAwareText text={salePrice} />
          </span>
        </>
      )}
    </span>
  );
}


function getCafeATimeSaleAccentColor(backgroundColor: PublicTimeSale["badgeBackgroundColor"]) {
  return normalizeTimeSaleBadgeBackgroundColor(backgroundColor || CAFE_A_TIME_SALE_ACCENT);
}


function getTimeSaleBadgeStyle(backgroundColor: PublicTimeSale["badgeBackgroundColor"], templateKey?: string | null, textColor?: string): CSSProperties {
  const normalizedBackgroundColor = getCafeATimeSaleAccentColor(backgroundColor);
  return {
    backgroundColor: normalizedBackgroundColor,
    borderColor: normalizedBackgroundColor,
    color: textColor ?? getTemplateTimeSaleBadgeTextColor(templateKey, normalizedBackgroundColor),
  };
}


function TimeSaleBadge({ timeSale, templateKey, className = "" }: { timeSale: PublicTimeSale; templateKey?: string | null; className?: string }) {
  const locale = useMenuLocale();
  return (
    <span
      className={`menu-badge cafe-a-menu-badge cafe-a-time-sale-badge inline-flex rounded-none border px-1.5 py-1 font-black uppercase leading-none ${className}`}
      style={getTimeSaleBadgeStyle(timeSale.badgeBackgroundColor, templateKey, timeSale.badgeTextColor)}
    >
      <ScriptAwareText text={translateMenuText(timeSale.badgeText, locale)} />
    </span>
  );
}


function TimeSaleMenuBadge({ timeSale, locale }: { timeSale: PublicTimeSale; locale: CafeDesignALocale }) {
  const initialNowMs = useCafeATimeSaleInitialNowMs();
  const [nowMs, setNowMs] = useState(() => initialNowMs);

  useEffect(() => {
    const updateNow = () => setNowMs(Date.now());
    updateNow();

    if (timeSale.timeDisplayMode !== "countdown" && timeSale.timeDisplayMode !== "message_and_countdown") return;
    const intervalId = window.setInterval(updateNow, 1000);
    return () => window.clearInterval(intervalId);
  }, [timeSale.timeDisplayMode]);

  if (!isTimeSaleCurrentlyActive(timeSale, nowMs)) {
    return null;
  }

  const activeEndsAtMs = getActiveTimeSaleEndMs(timeSale, nowMs);
  const displayText = timeSale.displayText?.trim() ?? "";
  let label = "";
  let accessibleLabel = "";
  const isDigitalOnly = timeSale.timeDisplayMode === "countdown";
  const isDigitalCountdown = isDigitalOnly || timeSale.timeDisplayMode === "message_and_countdown";

  if (timeSale.timeDisplayMode === "message") {
    label = displayText;
  } else if (timeSale.timeDisplayMode === "message_and_countdown") {
    if (displayText && activeEndsAtMs != null && activeEndsAtMs > nowMs) {
      label = `${displayText} · ${formatTimeSaleDigitalCountdownLabel(activeEndsAtMs, nowMs)}`;
      accessibleLabel = `${displayText} · ${formatCountdownLabel(activeEndsAtMs, nowMs, locale)}`;
    }
  } else if (timeSale.timeDisplayMode === "countdown") {
    if (activeEndsAtMs != null && activeEndsAtMs > nowMs) {
      label = formatTimeSaleDigitalCountdownLabel(activeEndsAtMs, nowMs);
      accessibleLabel = formatCountdownLabel(activeEndsAtMs, nowMs, locale);
    }
  } else if (activeEndsAtMs != null && activeEndsAtMs > nowMs) {
    label = formatTimeSaleDeadlineLabel(new Date(activeEndsAtMs).toISOString(), timeSale.timezone, nowMs, locale);
  }

  if (!label) return null;

  return (
    <span
      className={`cafe-a-time-sale-time-text menu-font-en mb-0.5 mt-[0.3125rem] flex w-fit items-center gap-[0.25rem] font-black uppercase leading-snug tracking-[0.08em] tabular-nums ${isDigitalCountdown ? "cafe-a-time-sale-digital-timer" : ""}`}
      style={{ color: getCafeATimeSaleAccentColor(timeSale.badgeBackgroundColor) }}
      data-cafe-a-time-sale-digital-timer={isDigitalCountdown ? "" : undefined}
      role={isDigitalCountdown ? "timer" : undefined}
      aria-label={isDigitalCountdown ? accessibleLabel : undefined}
    >
      <Clock3 aria-hidden="true" focusable="false" className="cafe-a-time-sale-time-icon" strokeWidth={2} />
      <span className={`tracking-normal ${isDigitalOnly ? "cafe-a-time-sale-digital-value" : ""}`} aria-hidden={isDigitalCountdown ? true : undefined}>
        <ScriptAwareText text={label} />
      </span>
    </span>
  );
}


function getLegacyFeaturedItem(data: PublicMenuTemplateProps) {
  const featuredItem = data.pageSettings.featured_item_id
    ? data.items.find((item) => item.id === data.pageSettings.featured_item_id)
    : null;
  if (featuredItem && featuredItem.visible !== false) return featuredItem;

  return (
    data.items.find((item) => item.visible !== false && item.recommended === true && Boolean(item.image_url)) ??
    data.items.find((item) => item.visible !== false && item.recommended === true) ??
    null
  );
}


function getFeaturedHeroSlides(data: PublicMenuTemplateProps, capabilities: TemplateCapabilities): CafeDesignAFeaturedHeroSlide[] {
  if (!capabilities.featuredItemHero) return [];

  if (data.featuredSlides !== undefined) {
    const slides = data.featuredSlides.flatMap((slide: PublicFeaturedSlide) => {
      if (!slide.imageUrl) return [];
      const slideItem = data.pageSettings.featured_item_enabled && slide.featuredItemId
        ? data.items.find((item) => item.id === slide.featuredItemId && item.visible !== false) ?? null
        : null;
      return [{ id: slide.id, imageUrl: slide.imageUrl, item: slideItem }];
    });
    return slides.length || data.pageSettings.menu_cover_enabled === false ? slides
      : [{ id: "empty-representative-frame", imageUrl: null, item: null }];
  }

  const featuredItem = data.pageSettings.featured_item_enabled ? getLegacyFeaturedItem(data) : null;
  const coverImageUrl = data.menuSite.cover_image_url ?? null;
  if (!coverImageUrl) return [];

  return [{ id: "legacy-featured-slide", imageUrl: coverImageUrl, item: featuredItem }];
}


function getVisibleMenuPageGroups(data: PublicMenuTemplateProps): MenuPageGroup[] {
  const visiblePages = data.pages
    .filter((page) => page.visible !== false)
    .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
  const shouldRenderWidgets = getTemplateCapabilities(data.menuSite.template_key).menuWidgets.enabled;
  const separatorRules = getTemplateContentSeparatorRules(data.menuSite.template_key);
  const categoryDivider = supportsMenuDecorations(data.menuSite.template_key, data.pagePresentation) ? readMenuDecorations(data.menuSite.page_settings).categoryDivider?.visible : undefined;
  const widgets = shouldRenderWidgets ? data.widgets ?? [] : [];

  return visiblePages
    .map((page) => {
    const pageCategories = data.categories
      .filter((category) => category.visible !== false && category.menu_page_id === page.id)
      .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, "ko"));

      const groups = pageCategories
        .map((category) => ({
        page,
        category,
        items: getCategoryItems(data.items, category.id),
      }))
      .filter((group) => group.items.length > 0);

      const categoryBlocks: CafeDesignACategoryContentBlock[] = groups.map((group) => ({
        ...group,
        blockType: "category",
        key: getMenuGroupKey(group),
        sortOrder: group.category.sort_order,
        previousVisibleBlockType: null,
        nextVisibleBlockType: null,
        showDividerBeforeCategory: false,
      }));
      const widgetBlocks: CafeDesignAWidgetContentBlock[] = widgets
        .filter((widget) => widget.visible && widget.menuPageId === page.id)
        .map((widget): CafeDesignAWidgetContentBlock | null => {
          const previewWidget = getCafeAWidgetPreview(widget);
          if (!previewWidget) return null;

          return {
            blockType: "widget" as const,
            key: `${page.id}:widget:${widget.id}`,
            page,
            widget: previewWidget,
            sortOrder: widget.sortOrder,
            previousVisibleBlockType: null,
            nextVisibleBlockType: null,
          };
        })
        .filter((block): block is CafeDesignAWidgetContentBlock => Boolean(block));
      const sortedBlocks = [...categoryBlocks, ...widgetBlocks]
        .map((block, index) => ({ block, index }))
        .sort((left, right) => left.block.sortOrder - right.block.sortOrder || left.index - right.index)
        .map(({ block }) => block);
      const placementOrderedBlocks = sortedBlocks;
      const blocks = placementOrderedBlocks.map((block, blockIndex): CafeDesignAContentBlock => {
        const previousVisibleBlockType = placementOrderedBlocks[blockIndex - 1]?.blockType ?? null;
        const nextVisibleBlockType = placementOrderedBlocks[blockIndex + 1]?.blockType ?? null;

        return block.blockType === "category"
          ? {
              ...block,
              previousVisibleBlockType,
              nextVisibleBlockType,
              showDividerBeforeCategory: categoryDivider === undefined ? shouldShowCategoryContentDivider(separatorRules, previousVisibleBlockType !== null) : categoryDivider && previousVisibleBlockType === "category",
            }
          : {
              ...block,
              previousVisibleBlockType,
              nextVisibleBlockType,
            };
      });

      return { page, groups, blocks };
    })
    .filter((pageGroup) => pageGroup.blocks.length > 0);
}


function getFlatMenuGroups(pageGroups: MenuPageGroup[]) {
  return pageGroups.flatMap((pageGroup) => pageGroup.groups);
}


function getMenuGroupKey(group: MenuGroup) {
  return `${group.page.id}:${group.category.id}`;
}


function getCafeAWidgetPreview(widget: PublicMenuWidget): CafeAWidgetPreview | null {
  if (!widget.visible) return null;
  const altText = widget.settings.altText?.trim() || widget.title?.trim() || "메뉴 이미지";

  if (widget.type === "image") {
    return {
      id: widget.id,
      type: "image",
      visible: widget.visible,
      imageUrl: widget.imageUrl,
      altText,
      aspectRatio: widget.settings.aspectRatio,
      objectFit: widget.settings.objectFit,
      objectPosition: widget.settings.objectPosition,
      placement: "flow",
    };
  }

  if (widget.type === "text") {
    return {
      id: widget.id,
      type: "text",
      visible: widget.visible,
      title: widget.title ?? "",
      body: widget.description,
      textAlign: widget.settings.textAlign,
      placement: "flow",
    };
  }

  return {
    id: widget.id,
    type: "image_text",
    visible: widget.visible,
    imageUrl: widget.imageUrl,
    altText,
    title: widget.title ?? "",
    body: widget.description,
    aspectRatio: widget.settings.aspectRatio,
    objectFit: widget.settings.objectFit,
    objectPosition: widget.settings.objectPosition,
    textAlign: widget.settings.textAlign,
    placement: "flow",
  };
}


function getCategoryBlockClassName() {
  return "cafe-a-menu-category-block min-w-0";
}


function isMochaForestSkin(templateSkin: CafeDesignASkin | undefined): templateSkin is "mocha_forest" {
  return templateSkin === "mocha_forest";
}


function isSundayLineSkin(templateSkin: CafeDesignASkin | undefined): templateSkin is "sunday_line" {
  return templateSkin === "sunday_line";
}


function isRoundFocusSkin(templateSkin: CafeDesignASkin | undefined): templateSkin is "round_focus" {
  return templateSkin === "round_focus";
}


function getCafeASkinAttribute(templateSkin: CafeDesignASkin | undefined) {
  if (isMochaForestSkin(templateSkin)) return "mocha_forest";
  if (isSundayLineSkin(templateSkin)) return "sunday_line";
  if (isRoundFocusSkin(templateSkin)) return "round_focus";
  return undefined;
}


function getMochaForestMenuPanelRole(menuColumnIndex: number, menuColumnCount: number) {
  return getMochaForestPanelRole(menuColumnIndex + 1, menuColumnCount + 1);
}


function getMochaForestPanelAttributes(
  panel: MochaForestPanel,
  columnIndex: number,
  columnCount: number,
) {
  return {
    "data-mocha-panel": panel,
    "data-mocha-column-index": String(columnIndex),
    "data-mocha-column-count": String(columnCount),
  };
}


function clearMochaForestPanelAttributes(element: HTMLElement) {
  element.removeAttribute("data-mocha-panel");
  element.removeAttribute("data-mocha-column-index");
  element.removeAttribute("data-mocha-column-count");
}


const CAFE_A_COLUMN_START_TOLERANCE_PX = 3;


function getCafeAColumnKey(columns: number[], left: number) {
  const existingLeft = columns.find((columnLeft) => Math.abs(columnLeft - left) <= CAFE_A_COLUMN_START_TOLERANCE_PX);
  if (existingLeft != null) return existingLeft;

  columns.push(left);
  return left;
}


function syncOrderedFitColumnStartCategoryDividers(menuElement: HTMLElement, templateSkin: CafeDesignASkin = "default") {
  const categoryElements = Array.from(menuElement.querySelectorAll<HTMLElement>("[data-cafe-a-category-block]"));
  const suppressedCategoryElements = new Set<HTMLElement>();

  const blockElements = Array.from(menuElement.querySelectorAll<HTMLElement>("[data-cafe-a-block-type]"))
    .map((element, index) => {
      const rect = element.getBoundingClientRect();
      return {
        element,
        index,
        rect,
        type: element.dataset.cafeABlockType,
      };
    })
    .filter(({ rect }) => rect.width > 0 && rect.height > 0);
  if (blockElements.length === 0) return;

  const columnLefts: number[] = [];
  const columns = new Map<number, typeof blockElements>();
  blockElements.forEach((block) => {
    const columnKey = getCafeAColumnKey(columnLefts, block.rect.left);
    const columnBlocks = columns.get(columnKey) ?? [];
    columnBlocks.push(block);
    columns.set(columnKey, columnBlocks);
  });

  const visualNextBlockTypes = getOrderedFlowNextBlockTypes(blockElements.flatMap(block =>
    Array.from(block.element.getClientRects()).filter(rect => rect.width > 0 && rect.height > 0).map(rect => ({
      block: block.element, type: block.type, left: rect.left, top: rect.top, order: block.index,
    })),
  ));
  const sortedColumns = Array.from(columns.entries()).sort(([left], [right]) => left - right);
  sortedColumns.forEach(([, columnBlocks], columnIndex) => {
    const sortedColumnBlocks = columnBlocks
      .slice()
      .sort((left, right) => left.rect.top - right.rect.top || left.rect.left - right.rect.left || left.index - right.index);
    const firstBlock = sortedColumnBlocks[0];

    if (firstBlock?.type === "category") {
      suppressedCategoryElements.add(firstBlock.element);
    }

    sortedColumnBlocks.forEach((block) => {
      if (isMochaForestSkin(templateSkin)) {
        const visualColumnIndex = columnIndex + 1;
        const visualColumnCount = sortedColumns.length + 1;
        const panel = getMochaForestPanelRole(visualColumnIndex, visualColumnCount);
        block.element.setAttribute("data-mocha-panel", panel);
        block.element.setAttribute("data-mocha-column-index", String(visualColumnIndex));
        block.element.setAttribute("data-mocha-column-count", String(visualColumnCount));
      } else {
        clearMochaForestPanelAttributes(block.element);
      }
    });
  });

  if (!isMochaForestSkin(templateSkin)) {
    blockElements.forEach(({ element }) => clearMochaForestPanelAttributes(element));
  }

  blockElements.forEach(({ element }) => {
    // Ordered flow has a known next content block. Keep its boundary spacing
    // even when that very spacing pushes the follower into the next column.
    // Toggling the gap from post-layout geometry can otherwise alternate two
    // different column breaks without ever settling. Physical fragments still
    // determine column decorations and boundaries without a registered follower.
    const visualNextBlockType = resolveOrderedFlowBoundary(element.dataset.cafeANextBlockType, visualNextBlockTypes.get(element));
    if (visualNextBlockType) {
      element.setAttribute("data-cafe-a-visual-next-block-type", visualNextBlockType);
      return;
    }

    element.removeAttribute("data-cafe-a-visual-next-block-type");
  });

  categoryElements.forEach((element) => {
    if (suppressedCategoryElements.has(element)) {
      element.setAttribute("data-cafe-a-category-divider-desktop-suppressed", "true");
      return;
    }

    element.removeAttribute("data-cafe-a-category-divider-desktop-suppressed");
  });
}


// -----------------------------------------------------------------------------
// CafeA skin candidate: component class names, cover rail, and menu row visuals
// -----------------------------------------------------------------------------

function getCategoryTitleSpacing(density: MenuLayoutDensity) {
  return {
    spacious: "cafe-a-rhythm-spacious",
    default: "cafe-a-rhythm-default",
    compact: "cafe-a-rhythm-compact",
    ultraCompact: "cafe-a-rhythm-ultra-compact",
  }[density];
}


function getItemStackSpacing(density: MenuLayoutDensity) {
  return {
    spacious: "cafe-a-rhythm-spacious",
    default: "cafe-a-rhythm-default",
    compact: "cafe-a-rhythm-compact",
    ultraCompact: "cafe-a-rhythm-ultra-compact",
  }[density];
}


function getMenuAreaClassName(hasCoverSection: boolean, shell: OnePageLayoutShell = "brand_left_rail") {
  if (shell === "brand_top_band") return "lg:col-span-full";
  if (shell === "brand_center_rail" || shell === "brand_center_column") return "lg:col-span-2";
  return hasCoverSection ? "lg:col-span-1" : "lg:col-span-1";
}


function getOuterGridGapClassName(density: MenuLayoutDensity) {
  return {
    spacious: "gap-y-12 md:gap-x-8 lg:gap-x-[clamp(28px,3vw,56px)] lg:gap-y-[clamp(32px,3vh,48px)]",
    default: "gap-y-10 md:gap-x-8 lg:gap-x-[clamp(24px,2.6vw,48px)] lg:gap-y-[clamp(24px,2.6vh,40px)]",
    compact: "gap-y-9 md:gap-x-7 lg:gap-x-[clamp(22px,2.3vw,40px)] lg:gap-y-[clamp(22px,2.3vh,34px)]",
    ultraCompact: "gap-y-8 md:gap-x-6 lg:gap-x-[clamp(20px,2vw,34px)] lg:gap-y-[clamp(20px,2vh,30px)]",
  }[density];
}


function getDesktopGridClassName(hasCoverSection: boolean, shell: OnePageLayoutShell = "brand_left_rail") {
  if (shell === "brand_top_band") {
    return "lg:grid-cols-[minmax(0,1fr)]";
  }

  if (shell === "brand_center_rail" || shell === "brand_center_column") {
    return "lg:grid-cols-[minmax(0,1fr)_minmax(190px,0.48fr)_minmax(0,1fr)]";
  }

  return hasCoverSection
    ? "lg:grid-cols-[minmax(170px,0.42fr)_minmax(0,2.8fr)] xl:grid-cols-[minmax(220px,0.55fr)_minmax(0,2.8fr)] 2xl:grid-cols-[minmax(260px,0.55fr)_minmax(0,4fr)]"
    : "lg:grid-cols-1";
}


function getMenuTitleSizeClassName(density: MenuLayoutDensity) {
  return {
    spacious: "cafe-a-menu-title-size-spacious",
    default: "cafe-a-menu-title-size-default",
    compact: "cafe-a-menu-title-size-compact",
    ultraCompact: "cafe-a-menu-title-size-ultra-compact",
  }[density];
}


function getMenuPriceSizeClassName(density: MenuLayoutDensity) {
  return {
    spacious: "cafe-a-menu-price-size-spacious",
    default: "cafe-a-menu-price-size-default",
    compact: "cafe-a-menu-price-size-compact",
    ultraCompact: "cafe-a-menu-price-size-ultra-compact",
  }[density];
}


function CategoryTitle({
  category,
  density,
  priceRailColumns,
}: {
  category: MenuCategory;
  density: MenuLayoutDensity;
  priceRailColumns?: CafeDesignAPriceRailColumn[];
}) {
  const spacingClassName = getCategoryTitleSpacing(density);
  const titleClassName = {
    spacious: "cafe-a-category-title-size-spacious",
    default: "cafe-a-category-title-size-default",
    compact: "cafe-a-category-title-size-compact",
    ultraCompact: "cafe-a-category-title-size-ultra-compact",
  }[density];
  const descriptionClassName = getMenuDescriptionSizeClassName(density);
  const description = category.description_visible && category.description ? (
    <p className={`cafe-a-description-text cafe-a-menu-description mt-2 break-keep text-[#3f4945] ${descriptionClassName}`} data-cafe-a-category-description="">
      <ScriptAwareText text={category.description} />
    </p>
  ) : null;

  return (
    <div className={`cafe-a-category-heading ${spacingClassName}`} data-cafe-a-category-heading="">
      <div className="cafe-a-category-heading-row">
        <h2
          className={`cafe-a-category-title min-w-0 break-words font-black uppercase leading-tight text-[#191c1b] ${titleClassName}`}
          data-cafe-a-category-title-text=""
        >
          <ScriptAwareText text={category.name} />
        </h2>
        {priceRailColumns && priceRailColumns.length > 0 ? (
          <div className="cafe-a-category-price-column-slot">
            <CategoryPriceColumnHeader columns={priceRailColumns} density={density} />
          </div>
        ) : null}
      </div>
      {description}
    </div>
  );
}


function CategoryPriceColumnHeader({
  columns,
  density,
}: {
  columns: CafeDesignAPriceRailColumn[];
  density: MenuLayoutDensity;
}) {
  const t = useMenuText();
  const priceClassName = getMenuPriceSizeClassName(density);

  return (
    <div
      className="menu-font-en cafe-a-price-column-header"
      style={{ "--cafe-a-price-column-count": columns.length } as CSSProperties}
      aria-label={t("가격 옵션")}
    >
      {columns.map((column) => (
        <span key={column.id} className="cafe-a-price-column-heading">
          <PriceColumnWidthSizer candidates={column.widthCandidates} priceClassName={priceClassName} />
          <span className="cafe-a-price-column-heading-label">
            <ScriptAwareText text={column.label} />
          </span>
        </span>
      ))}
    </div>
  );
}


function PriceColumnWidthSizer({
  candidates,
  priceClassName,
}: {
  candidates: string[];
  priceClassName: string;
}) {
  const sizingCandidates = candidates.length > 0 ? candidates : ["0.0"];

  return (
    <span aria-hidden="true" className={`cafe-a-price-column-sizer cafe-a-menu-price ${priceClassName}`} data-cafe-a-price-column-sizer="">
      {sizingCandidates.map((candidate) => (
        <span key={candidate}>
          <ScriptAwareText text={candidate} />
        </span>
      ))}
    </span>
  );
}


function Badge({
  item,
  capabilities,
  templateKey,
  customBadgeStyles,
  className = "",
}: {
  item: MenuItem;
  capabilities: TemplateCapabilities;
  templateKey: string | null;
  customBadgeStyles: unknown;
  className?: string;
}) {
  const locale = useMenuLocale();
  if (!capabilities.itemBadges) return null;

  const label = getMenuItemBadgeLabel(item, locale);
  if (!label) return null;

  const badgeStyle = getBadgeStyleForItem(item, templateKey, customBadgeStyles);

  return (
    <span
      className={`menu-badge cafe-a-menu-badge inline-flex rounded-none px-1.5 py-1 font-black uppercase leading-none ${className}`}
      style={getBadgeStyleCss(badgeStyle)}
      data-cafe-a-menu-badge=""
    >
      <ScriptAwareText text={label} />
    </span>
  );
}


function SoldOutBadge({ locale, className = "" }: { locale: CafeDesignALocale; className?: string }) {
  return (
    <span className={`menu-badge cafe-a-menu-badge cafe-a-sold-out-chip inline-flex rounded-none px-1.5 py-1 font-black uppercase leading-none ${className}`}>
      <ScriptAwareText text={getCafeASoldOutLabel(locale)} />
    </span>
  );
}


function HeroOverlayBadge({
  item,
  capabilities,
  templateKey,
  customBadgeStyles,
  className = "",
}: {
  item: MenuItem;
  capabilities: TemplateCapabilities;
  templateKey: string | null;
  customBadgeStyles: unknown;
  className?: string;
}) {
  const locale = useMenuLocale();
  if (!capabilities.itemBadges) return null;

  const label = getMenuItemBadgeLabel(item, locale);
  if (!label) return null;

  const badgeStyle = getBadgeStyleForItem(item, templateKey, customBadgeStyles);

  return (
    <span
      className={`menu-badge cafe-a-menu-badge cafe-a-featured-badge inline-flex rounded-none px-1.5 py-1 font-black uppercase leading-none ${className}`}
      style={getBadgeStyleCss(badgeStyle)}
      data-cafe-a-featured-badge=""
    >
      <ScriptAwareText text={label} />
    </span>
  );
}


function isCafeATabletPricePresentation(previewDevice: MenuPreviewDevice | undefined) {
  if (previewDevice) return previewDevice === "tablet";
  return getMenuDeviceForViewportWidth(window.innerWidth) === "tablet";
}


function useAdaptiveTabletPriceOptionLayout({
  hasSingleLabeledPriceOption,
  previewDevice,
}: {
  hasSingleLabeledPriceOption: boolean;
  previewDevice: MenuPreviewDevice | undefined;
}) {
  const itemRef = useRef<HTMLElement | null>(null);
  const [stackPriceOption, setStackPriceOption] = useState(false);

  useLayoutEffect(() => {
    const itemElement = itemRef.current;
    if (!itemElement || !hasSingleLabeledPriceOption || previewDevice === "mobile" || previewDevice === "pc") return;

    let frameId = 0;
    let disposed = false;

    const measure = () => {
      if (disposed) return;

      if (!hasSingleLabeledPriceOption || !isCafeATabletPricePresentation(previewDevice)) {
        setStackPriceOption((current) => (current ? false : current));
        return;
      }

      const previousLayout = itemElement.getAttribute("data-cafe-a-tablet-price-layout");
      itemElement.removeAttribute("data-cafe-a-tablet-price-layout");

      const titleElement = itemElement.querySelector<HTMLElement>("[data-cafe-a-menu-name]");
      const titleRowElement = itemElement.querySelector<HTMLElement>(".cafe-a-menu-title-row");
      const badgeElements = titleRowElement
        ? Array.from(titleRowElement.querySelectorAll<HTMLElement>(".cafe-a-menu-badge"))
        : [];
      const titleRect = titleElement?.getBoundingClientRect();
      const badgeWrapsBelowTitle = Boolean(
        titleRect &&
          titleRect.width > 0 &&
          titleRect.height > 0 &&
          badgeElements.some((badgeElement) => {
            const badgeRect = badgeElement.getBoundingClientRect();
            return badgeRect.width > 0 && badgeRect.height > 0 && badgeRect.top >= titleRect.bottom + 0.5;
          }),
      );

      if (previousLayout) {
        itemElement.setAttribute("data-cafe-a-tablet-price-layout", previousLayout);
      }

      setStackPriceOption((current) => (current === badgeWrapsBelowTitle ? current : badgeWrapsBelowTitle));
    };

    const scheduleMeasure = () => {
      if (disposed) return;
      window.cancelAnimationFrame(frameId);
      frameId = window.requestAnimationFrame(measure);
    };

    scheduleMeasure();
    const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(scheduleMeasure);
    resizeObserver?.observe(itemElement);
    window.addEventListener("resize", scheduleMeasure);
    void document.fonts.ready.then(scheduleMeasure);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", scheduleMeasure);
    };
  }, [hasSingleLabeledPriceOption, previewDevice]);

  return { itemRef, stackPriceOption };
}


function MenuItemRow({
  item,
  category,
  priceOptions,
  traits,
  capabilities,
  density,
  templateKey,
  timeSale,
  customBadgeStyles,
  locale,
  priceDisplayMode,
  priceRailColumns,
  previewDevice,
  pagePresentation,
  onOpenImage,
}: {
  item: MenuItem;
  category: MenuCategory;
  priceOptions: PublicMenuTemplateProps["priceOptions"];
  traits: PublicMenuTemplateProps["traits"];
  capabilities: TemplateCapabilities;
  density: MenuLayoutDensity;
  templateKey: string | null;
  timeSale?: CafeDesignATimeSaleMatch;
  customBadgeStyles: unknown;
  locale: PublicMenuTemplateProps["locale"];
  priceDisplayMode?: CafeDesignAPriceDisplayMode;
  priceRailColumns?: CafeDesignAPriceRailColumn[];
  previewDevice?: MenuPreviewDevice;
  pagePresentation?: PublicMenuTemplateProps["pagePresentation"];
  onOpenImage?: (preview: CafeMenuImagePreview, trigger: HTMLElement) => void;
}) {
  const initialNowMs = useCafeATimeSaleInitialNowMs();
  const t = useMenuText();
  const { decorations, album } = useMenuDecorations();
  const referenceDevice = useMenuCoverRenderDevice(previewDevice);
  const isSoldOut = item.is_sold_out === true;
  const { priceTokens, usesPriceColumns } = getItemPriceTokensForCategory(item, category, priceOptions, capabilities, priceDisplayMode);
  const singleTimeSaleItem = timeSale?.item;
  const showTimeSale =
    !isSoldOut &&
    !usesPriceColumns &&
    isCafeDesignATimeSaleTemplate(templateKey) &&
    item.price_visible !== false &&
    !item.price_label?.trim() &&
    priceTokens.length === 1 &&
    timeSale &&
    singleTimeSaleItem &&
    singleTimeSaleItem.visible !== false &&
    singleTimeSaleItem.salePrice != null &&
    Number.isFinite(singleTimeSaleItem.salePrice) &&
    isTimeSaleCurrentlyActive(timeSale.promotion, initialNowMs);
  const timeSalePrice = showTimeSale && singleTimeSaleItem ? getTimeSalePriceDisplay(singleTimeSaleItem, priceDisplayMode) : "";
  const priceTokensWithColumnTimeSale = usesPriceColumns
    ? priceTokens.map((token) => {
        return {
          ...token,
          salePrice: getColumnTimeSalePrice({
            item,
            token,
            timeSale,
            templateKey,
            priceDisplayMode: priceDisplayMode ?? null,
            nowMs: initialNowMs,
          }),
        };
      })
    : priceTokens;
  const showColumnTimeSale = usesPriceColumns && priceTokensWithColumnTimeSale.some((token) => Boolean(token.salePrice));
  const showMenuTimeSale = Boolean(timeSale && ((showTimeSale && timeSalePrice) || showColumnTimeSale));
  const visibleTraits = capabilities.itemTraits && shouldShowMenuItemTraits(item, traits) ? traits.filter((trait) => trait.visible) : [];
  const titleClassName = getMenuTitleSizeClassName(density);
  const descriptionClassName = "cafe-a-menu-description-wrap";
  const priceClassName = getMenuPriceSizeClassName(density);
  const itemGridClassName = {
    spacious: "grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(3.75rem,auto)] sm:gap-4 lg:grid-cols-[minmax(0,1fr)_auto]",
    default: "grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(3.25rem,auto)] sm:gap-3 lg:grid-cols-[minmax(0,1fr)_auto]",
    compact: "grid-cols-[minmax(0,1fr)_auto] gap-x-2.5 gap-y-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(3rem,auto)] sm:gap-2.5 lg:grid-cols-[minmax(0,1fr)_auto]",
    ultraCompact: "grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(2.75rem,auto)] sm:gap-2 lg:grid-cols-[minmax(0,1fr)_auto]",
  }[density];
  const metaClassName = {
    spacious: "cafe-a-menu-meta-size-spacious",
    default: "cafe-a-menu-meta-size-default",
    compact: "cafe-a-menu-meta-size-compact",
    ultraCompact: "cafe-a-menu-meta-size-ultra-compact",
  }[density];
  const descriptionTextClassName = {
    spacious: "cafe-a-menu-description-size-spacious",
    default: "cafe-a-menu-description-size-default",
    compact: "cafe-a-menu-description-size-compact",
    ultraCompact: "cafe-a-menu-description-size-ultra-compact",
  }[density];
  const metaText = getMenuItemMetaText(item, locale);
  const trimmedMetaText = metaText.trim();
  const descriptionText = item.description?.trim() ?? "";
  const hasSecondaryText = Boolean(trimmedMetaText);
  const hasDescriptionText = Boolean(descriptionText);
  const priceCountClassName = `cafe-a-menu-item-price-count-${Math.min(priceTokens.length, 3)}${usesPriceColumns ? " cafe-a-menu-item-has-price-columns" : ""}`;
  const priceNote = "";
  const imageUrl = item.image_url?.trim() ?? "";
  const hasItemImage = Boolean(imageUrl);
  const hasOriginInfo = capabilities.originInfo && Boolean(item.origin_info?.trim());
  const contentVariant = hasSecondaryText && hasDescriptionText
    ? "full"
    : hasSecondaryText
      ? "secondary-only"
      : hasDescriptionText
        ? "description-only"
        : "title-only";
  const hasContentAfterTitle = hasSecondaryText || showMenuTimeSale || hasDescriptionText || visibleTraits.length > 0 || hasOriginInfo;
  const hasContentAfterMeta = showMenuTimeSale || hasDescriptionText || visibleTraits.length > 0 || hasOriginInfo;
  const canCenterSparseContent = !hasItemImage && contentVariant !== "full" && !usesPriceColumns && !showMenuTimeSale && visibleTraits.length === 0 && !hasOriginInfo;
  const titleRowSpacingClassName = !hasContentAfterTitle ? "mb-0" : showMenuTimeSale && timeSale && !hasSecondaryText ? "mb-0" : "mb-0.5";
  const metaSpacingClassName = !hasContentAfterMeta ? "mb-0" : showMenuTimeSale && timeSale ? "mb-0" : "mb-0.5";
  const handleOpenImage = useCallback((event: ReactMouseEvent<HTMLButtonElement>) => {
    if (!imageUrl || !onOpenImage) return;

    onOpenImage(
      {
        src: imageUrl,
        title: item.name,
        secondaryTitle: trimmedMetaText || null,
        borderRadius: getMenuImageRadius(event.currentTarget),
      },
      event.currentTarget,
    );
  }, [imageUrl, item.name, onOpenImage, trimmedMetaText]);
  const titleTextColorClassName = isSoldOut ? "cafe-a-sold-out-text" : "text-[#191c1b]";
  const metaTextColorClassName = isSoldOut ? "cafe-a-sold-out-muted" : "text-[#333333]";
  const descriptionTextColorClassName = isSoldOut ? "cafe-a-sold-out-muted" : "text-[#3f4945]";
  const priceTextColorClassName = isSoldOut ? "cafe-a-sold-out-text" : "text-[#191c1b]";
  const priceMutedColorClassName = isSoldOut ? "cafe-a-sold-out-muted" : "text-[#191c1b]/45";
  const showSoldOutBadge = isSoldOut;
  const showRegularBadge = !isSoldOut && !showMenuTimeSale;
  const hasSingleLabeledPriceOption =
    templateKey === "cafe_mocha_forest_a" &&
    !usesPriceColumns &&
    priceTokens.length === 1 &&
    Boolean(priceTokens[0]?.label.trim());
  const { itemRef, stackPriceOption } = useAdaptiveTabletPriceOptionLayout({
    hasSingleLabeledPriceOption,
    previewDevice,
  });

  useLayoutEffect(() => {
    if (!usesOnePageProportionFitPolicy(templateKey, referenceDevice, pagePresentation)) return;
    const row = itemRef.current?.querySelector<HTMLElement>(".cafe-a-menu-title-row");
    if (row) applyOnePageChipLayout(row);
  }, [item, itemRef, referenceDevice, templateKey, pagePresentation, showSoldOutBadge, showMenuTimeSale]);

  const menuCopyElement = (
    <div className="cafe-a-menu-copy min-w-0">
      <div className={`cafe-a-menu-title-row ${titleRowSpacingClassName} flex flex-wrap items-center gap-1.5`}>
        <h3 className={`cafe-a-menu-title break-words font-bold leading-snug ${titleTextColorClassName} ${titleClassName}`} data-cafe-a-menu-name="">
          <ScriptAwareText text={item.name} />
        </h3>
        {usesOnePageProportionFitPolicy(templateKey, referenceDevice, pagePresentation) ? (
          (showSoldOutBadge || (showRegularBadge && capabilities.itemBadges && getMenuItemBadgeLabel(item)) || (showMenuTimeSale && timeSale)) ? (
            <span className="cafe-a-title-chips inline-flex shrink-0 flex-wrap items-center gap-1.5">
              {showSoldOutBadge ? <SoldOutBadge locale={locale} className={titleClassName} /> : null}
              {showRegularBadge ? <Badge item={item} capabilities={capabilities} templateKey={templateKey} customBadgeStyles={customBadgeStyles} className={titleClassName} /> : null}
              {showMenuTimeSale && timeSale ? <TimeSaleBadge templateKey={templateKey} timeSale={timeSale.promotion} className={titleClassName} /> : null}
            </span>
          ) : null
        ) : <>
          {showSoldOutBadge ? <SoldOutBadge locale={locale} className={titleClassName} /> : null}
          {showRegularBadge ? <Badge item={item} capabilities={capabilities} templateKey={templateKey} customBadgeStyles={customBadgeStyles} className={titleClassName} /> : null}
          {showMenuTimeSale && timeSale ? <TimeSaleBadge templateKey={templateKey} timeSale={timeSale.promotion} className={titleClassName} /> : null}
        </>}
        <span className="cafe-a-round-focus-price-leader" aria-hidden="true" />
      </div>
      {hasSecondaryText && (
        <p className={`menu-font-en cafe-a-menu-meta ${metaSpacingClassName} break-words font-medium uppercase leading-snug ${metaTextColorClassName} ${metaClassName}`}>
          <ScriptAwareText text={trimmedMetaText} />
        </p>
      )}
      {showMenuTimeSale && timeSale ? <TimeSaleMenuBadge timeSale={timeSale.promotion} locale={locale} /> : null}
      {hasDescriptionText && (
        <p
          className={`cafe-a-description-text cafe-a-menu-description break-keep ${descriptionTextColorClassName} ${descriptionTextClassName} ${descriptionClassName}`}
          data-cafe-a-menu-description=""
        >
          <ScriptAwareText text={descriptionText} />
        </p>
      )}
      {usesOnePageProportionFitPolicy(templateKey, referenceDevice) ? <>
        <p aria-hidden="true" data-cafe-a-reference-copy="secondary" className={`menu-font-en cafe-a-menu-meta font-medium uppercase leading-snug ${metaClassName}`}><ScriptAwareText text="Ag" /></p>
        <p aria-hidden="true" data-cafe-a-reference-copy="description" className={`cafe-a-description-text cafe-a-menu-description ${descriptionTextClassName} ${descriptionClassName}`}><ScriptAwareText text="가" /></p>
      </> : null}
      {visibleTraits.length > 0 && (
        <div className="cafe-a-trait-list mt-2 flex flex-wrap gap-1.5">
          {visibleTraits.map((trait) => (
            <span key={trait.id} className={`menu-chip cafe-a-menu-chip border border-[#bfc9c4] px-1.5 py-1 font-black ${descriptionTextColorClassName}`}>
              {usesOnePageProportionPolicy(templateKey, pagePresentation)
                ? <ScriptAwareText text={`${trait.label} ${trait.value}/${trait.max_value}`} />
                : <>{trait.label} {trait.value}/{trait.max_value}</>}
            </span>
          ))}
        </div>
      )}
      {hasOriginInfo && (
        <p className={`cafe-a-description-text cafe-a-menu-description cafe-a-menu-description-size-default mt-2 line-clamp-2 break-words ${isSoldOut ? "cafe-a-sold-out-muted" : "text-[#707975]"}`}>
          <ScriptAwareText text={`원산지 ${item.origin_info?.trim() ?? ""}`} />
        </p>
      )}
    </div>
  );
  const priceAreaElement = (
    <>
      {priceTokens.length === 0 ? <div className="cafe-a-price-area" data-cafe-a-menu-price=""><MenuOrderAddButton itemId={item.id} itemName={item.name} className="cafe-a-price-order-add" /></div> : null}
      {priceTokens.length > 0 && usesPriceColumns && (
        <div className={`menu-price cafe-a-price-area shrink-0 text-right ${priceTextColorClassName} lg:justify-self-end`} data-cafe-a-menu-price="">
          <div
            className="cafe-a-price-columns-grid"
            style={{ "--cafe-a-price-column-count": priceTokens.length } as CSSProperties}
            data-cafe-a-price-columns=""
          >
            {priceTokensWithColumnTimeSale.map((token, index) => (
              <span key={`${token.label}-${token.price}-${index}`} className="cafe-a-price-column-cell">
                <PriceColumnWidthSizer
                  candidates={priceRailColumns?.[index]?.widthCandidates ?? [token.price, token.salePrice ?? ""].filter(Boolean)}
                  priceClassName={priceClassName}
                />
                <span aria-hidden="true" className="cafe-a-price-column-label-sizer">
                  <ScriptAwareText text={priceRailColumns?.[index]?.label ?? token.label} />
                </span>
                <span className="cafe-a-mobile-option-label"><ScriptAwareText text={priceRailColumns?.[index]?.label ?? token.label} /></span>
                {token.price && token.salePrice && timeSale ? (
                  <TimeSalePriceBlock
                    timeSale={timeSale.promotion}
                    originalPrice={token.price}
                    salePrice={token.salePrice}
                    priceClassName={priceClassName}
                    stacked
                  />
                ) : token.price ? (
                  <span className={`cafe-a-menu-price whitespace-nowrap font-bold leading-none ${priceTextColorClassName} ${priceClassName}`}>
                    <ScriptAwareText text={token.price} />
                  </span>
                ) : (
                  <span aria-hidden="true">&nbsp;</span>
                )}
              </span>
            ))}
          </div>
          <MenuOrderAddButton itemId={item.id} itemName={item.name} className="cafe-a-price-order-add" />
          {priceNote && (
            <p className={`cafe-a-price-note mt-1 break-keep text-right font-bold leading-snug ${isSoldOut ? "cafe-a-sold-out-muted" : "text-[#65706b]"}`}>
              <ScriptAwareText text={priceNote} />
            </p>
          )}
        </div>
      )}
      {priceTokens.length > 0 && !usesPriceColumns && (
        <div className={`menu-price cafe-a-price-area shrink-0 text-right ${priceTextColorClassName} lg:justify-self-end`} data-cafe-a-menu-price="">
          <div className="cafe-a-price-stack cafe-a-price-inline flex flex-wrap items-baseline justify-end">
            {priceTokens.map((token, index) => (
              <span key={`${token.label}-${token.price}-${index}`} className="cafe-a-price-token inline-flex items-baseline whitespace-nowrap">
                {index > 0 && <span className={`cafe-a-price-separator font-bold ${priceMutedColorClassName}`}>/</span>}
                <span className={`cafe-a-price-pair inline-flex whitespace-nowrap ${token.label ? "cafe-a-price-pair-with-note" : ""} ${showTimeSale && timeSalePrice && index === 0 ? "items-baseline gap-x-1" : "items-baseline"}`}>
                  {token.label && (
                    <span data-cafe-a-price-label-kind={token.labelKind} className={`cafe-a-price-label whitespace-nowrap font-bold uppercase leading-none ${priceTextColorClassName}`}>
                      <ScriptAwareText text={token.label} />
                    </span>
                  )}
                  {showTimeSale && timeSalePrice && index === 0 ? (
                    <TimeSalePriceBlock
                      timeSale={timeSale.promotion}
                      originalPrice={token.price}
                      salePrice={timeSalePrice}
                      priceClassName={priceClassName}
                    />
                  ) : (
                    <span className={`cafe-a-menu-price whitespace-nowrap font-bold leading-none ${priceTextColorClassName} ${priceClassName}`}>
                      <ScriptAwareText text={token.price} />
                    </span>
                  )}
                </span>
              </span>
            ))}
          </div>
          <MenuOrderAddButton itemId={item.id} itemName={item.name} className="cafe-a-price-order-add" />
          {priceNote && (
            <p className={`cafe-a-price-note mt-1 break-keep text-right font-bold leading-snug ${isSoldOut ? "cafe-a-sold-out-muted" : "text-[#65706b]"}`}>
              <ScriptAwareText text={priceNote} />
            </p>
          )}
        </div>
      )}
    </>
  );

  return (
    <article
      ref={itemRef}
      className={`cafe-a-menu-item grid items-start ${canCenterSparseContent ? "cafe-a-menu-item-align-center" : ""} ${hasItemImage ? "cafe-a-menu-item-with-image" : ""} ${priceCountClassName} ${hasItemImage && usesPriceColumns && priceTokens.length === 3 ? "cafe-a-mobile-price-stack" : ""} ${itemGridClassName}`}
      data-cafe-a-content-variant={contentVariant}
      data-cafe-a-image-title-only={hasItemImage && !hasContentAfterTitle ? "" : undefined}
      data-cafe-a-item-rhythm={usesOnePageProportionFitPolicy(templateKey, previewDevice) ? getOnePageItemRhythmMultiplier(hasSecondaryText, hasDescriptionText, showMenuTimeSale || visibleTraits.length > 0 || hasOriginInfo) : undefined}
      data-cafe-a-menu-item=""
      data-menu-leader-eligible={priceTokens.length > 0 && item.price_visible !== false && !stackPriceOption && !(referenceDevice === "mobile" && hasItemImage && usesPriceColumns && priceTokens.length === 3) ? "" : undefined}
      data-menu-item-separator={!album && pagePresentation === "one" && (decorations.itemDivider?.visible ?? getTemplateContentSeparatorRules(templateKey).itemDivider === "between-items") ? "" : undefined}
      data-cafe-a-sold-out={isSoldOut ? "true" : undefined}
      data-cafe-a-tablet-price-layout={stackPriceOption ? "stacked" : undefined}
    >
      {hasItemImage && (
        <button
          type="button"
          className="cafe-a-menu-item-image-slot"
          onClick={handleOpenImage}
          aria-label={t("{0} 이미지 크게 보기", item.name)}
        >
          <img
            src={imageUrl}
            alt={t("{0} 이미지", item.name)}
            className="cafe-a-menu-item-image"
            loading="lazy"
            decoding="async"
          />
          <span className="cafe-a-menu-item-image-zoom" aria-hidden="true">
            <ZoomIn className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
        </button>
      )}
      {hasItemImage ? (
        <div className="cafe-a-menu-item-content-shell">
          {menuCopyElement}
          {priceAreaElement}
        </div>
      ) : (
        <>
          {menuCopyElement}
          {priceAreaElement}
        </>
      )}
    </article>
  );
}


function CafeMenuImageLightbox({
  preview,
  onClose,
  templateKey,
  zIndex = 80,
}: {
  preview: CafeMenuImagePreview | null;
  onClose: () => void;
  templateKey: string;
  zIndex?: number;
}) {
  const t = useMenuText();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!preview) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusFrameId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus({ preventScroll: true });
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "Tab") {
        const focusableElements = Array.from(
          dialogRef.current?.querySelectorAll<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
          ) ?? [],
        ).filter((element) => !element.hasAttribute("disabled") && element.getAttribute("aria-hidden") !== "true");
        const firstFocusable = focusableElements[0];
        const lastFocusable = focusableElements[focusableElements.length - 1];
        if (!firstFocusable || !lastFocusable) return;

        if (event.shiftKey && document.activeElement === firstFocusable) {
          event.preventDefault();
          lastFocusable.focus();
        } else if (!event.shiftKey && document.activeElement === lastFocusable) {
          event.preventDefault();
          firstFocusable.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrameId);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, preview]);

  if (!preview) return null;

  return (
    <div
      ref={dialogRef}
      className="cafe-a-image-lightbox fixed inset-0 z-[80] flex items-center justify-center bg-black/78 px-[max(1rem,env(safe-area-inset-left))] py-[max(1rem,env(safe-area-inset-top))] text-white"
      style={{ zIndex }}
      data-template-key={templateKey}
      role="dialog"
      aria-modal="true"
      aria-label={t("{0} 이미지 크게 보기", preview.title)}
      onClick={onClose}
    >
      <div className="relative flex max-h-[85vh] w-fit max-w-[90vw] flex-col items-center gap-3" onClick={(event) => event.stopPropagation()}>
        <button
          ref={closeButtonRef}
          type="button"
          className="cafe-a-image-lightbox-close fixed right-[max(1rem,env(safe-area-inset-right))] top-[max(1rem,env(safe-area-inset-top))] z-10 inline-flex h-11 w-11 items-center justify-center bg-transparent text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)] transition-[opacity,transform] hover:opacity-75 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent md:absolute md:right-[-3.75rem] md:top-[-0.75rem]"
          onClick={onClose}
          aria-label={t("이미지 크게 보기 닫기")}
        >
          <X aria-hidden="true" className="h-6 w-6" strokeWidth={1.9} />
        </button>
        <img
          src={preview.src}
          style={{ borderRadius: preview.borderRadius ?? "0px" }}
          alt={t("{0} 이미지", preview.title)}
          className="max-h-[78vh] max-w-full object-contain"
          decoding="async"
        />
        <div className="max-w-full text-center">
          <p className="break-keep text-sm font-black leading-tight">{preview.title}</p>
          {preview.secondaryTitle ? (
            <p className="menu-font-en mt-1 text-[0.68rem] font-semibold uppercase leading-tight text-white/72">{preview.secondaryTitle}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}


function CoverHero({
  data,
  featuredSlides,
  capabilities,
  density,
  customBadgeStyles,
  priceDisplayMode,
  desktopClassName = "",
  identity,
}: {
  data: PublicMenuTemplateProps;
  featuredSlides: CafeDesignAFeaturedHeroSlide[];
  capabilities: TemplateCapabilities;
  density: MenuLayoutDensity;
  customBadgeStyles: unknown;
  priceDisplayMode?: CafeDesignAPriceDisplayMode;
  desktopClassName?: string;
  identity?: ReactNode;
}) {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isFocusPaused, setIsFocusPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isDocumentHidden, setIsDocumentHidden] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const t = useMenuText();
  const [carouselProgress, setCarouselProgress] = useState(0);
  const progressElapsedMsRef = useRef(0);
  const progressFrameRef = useRef<number | null>(null);
  const dragStartXRef = useRef<number | null>(null);
  const dragStartYRef = useRef<number | null>(null);
  const dragDeltaXRef = useRef(0);
  const dragDeltaYRef = useRef(0);
  const dragIntentActiveRef = useRef(false);
  const dragPointerIdRef = useRef<number | null>(null);
  const hasCarousel = featuredSlides.length > 1;
  const safeActiveSlideIndex = featuredSlides.length === 0 ? 0 : Math.min(activeSlideIndex, featuredSlides.length - 1);
  const activeSlide = featuredSlides[safeActiveSlideIndex] ?? featuredSlides[0] ?? null;
  const featuredItem = activeSlide?.item ?? null;
  const featuredItemSoldOut = featuredItem?.is_sold_out === true;
  const featuredCategory = featuredItem ? data.categories.find((category) => category.id === featuredItem.category_id) ?? null : null;
  const price = featuredItem
    ? featuredCategory
      ? getItemPriceColumnDisplay(featuredItem, featuredCategory, { showOptionLabel: false }, priceDisplayMode) ??
        getItemPriceDisplay(featuredItem, data.priceOptions, capabilities, { showOptionLabel: false, dedupeSamePrices: true }, priceDisplayMode)
      : getItemPriceDisplay(featuredItem, data.priceOptions, capabilities, { showOptionLabel: false, dedupeSamePrices: true }, priceDisplayMode)
    : null;
  // The latest of the server time and this browser's last sale start/end, so the price changes with the sale.
  const initialSaleNowMs = useCafeATimeSaleInitialNowMs();
  const saleNowMs = Math.max(initialSaleNowMs, useTimeSaleBoundaryNowMs(data.timeSales, data.menuSite.template_key, initialSaleNowMs));
  const salePrice = featuredItem && price
    ? getFeaturedTimeSalePrice({ item: featuredItem, category: featuredCategory, data, capabilities, priceDisplayMode, nowMs: saleNowMs })
    : "";
  const featuredBadgeLabel = featuredItem && !featuredItemSoldOut && capabilities.itemBadges ? getMenuItemBadgeLabel(featuredItem) : "";
  const heroMinHeightClassName = {
    spacious: "min-h-[400px]",
    default: "min-h-[380px]",
    compact: "min-h-[340px]",
    ultraCompact: "min-h-[320px]",
  }[density];
  const carouselPaused = isFocusPaused || isDragging || isDocumentHidden;
  const canAutoAdvance = hasCarousel && !prefersReducedMotion && !carouselPaused;
  const progressCircumference = 2 * Math.PI * 5;

  const goToSlide = useCallback(
    (nextIndex: number) => {
      if (featuredSlides.length === 0) return;
      progressElapsedMsRef.current = 0;
      setCarouselProgress(0);
      setActiveSlideIndex(((nextIndex % featuredSlides.length) + featuredSlides.length) % featuredSlides.length);
    },
    [featuredSlides.length],
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateReducedMotionPreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updateReducedMotionPreference();

    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", updateReducedMotionPreference);
      return () => mediaQuery.removeEventListener("change", updateReducedMotionPreference);
    }

    mediaQuery.addListener(updateReducedMotionPreference);
    return () => mediaQuery.removeListener(updateReducedMotionPreference);
  }, []);

  useEffect(() => {
    const updateVisibility = () => setIsDocumentHidden(document.hidden);
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  useEffect(() => {
    if (!canAutoAdvance) {
      if (progressFrameRef.current != null) {
        window.cancelAnimationFrame(progressFrameRef.current);
        progressFrameRef.current = null;
      }
      return;
    }

    let startedAtMs: number | null = null;
    const tick = (nowMs: number) => {
      if (startedAtMs == null) {
        startedAtMs = nowMs - progressElapsedMsRef.current;
      }

      const elapsedMs = nowMs - startedAtMs;
      progressElapsedMsRef.current = elapsedMs;
      const nextProgress = Math.min(elapsedMs / FEATURED_CAROUSEL_INTERVAL_MS, 1);
      setCarouselProgress(nextProgress);

      if (nextProgress >= 1) {
        progressElapsedMsRef.current = 0;
        setCarouselProgress(0);
        setActiveSlideIndex((currentIndex) => (currentIndex + 1) % featuredSlides.length);
        return;
      }

      progressFrameRef.current = window.requestAnimationFrame(tick);
    };

    progressFrameRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (progressFrameRef.current != null) {
        window.cancelAnimationFrame(progressFrameRef.current);
        progressFrameRef.current = null;
      }
    };
  }, [safeActiveSlideIndex, canAutoAdvance, featuredSlides.length]);

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragPointerIdRef.current === event.pointerId && event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (dragIntentActiveRef.current && Math.abs(dragDeltaXRef.current) >= FEATURED_CAROUSEL_SWIPE_THRESHOLD_PX) {
      goToSlide(safeActiveSlideIndex + (dragDeltaXRef.current < 0 ? 1 : -1));
    } else if (dragIntentActiveRef.current) {
      goToSlide(safeActiveSlideIndex);
    }

    dragStartXRef.current = null;
    dragStartYRef.current = null;
    dragDeltaXRef.current = 0;
    dragDeltaYRef.current = 0;
    dragIntentActiveRef.current = false;
    dragPointerIdRef.current = null;
    setIsDragging(false);
  };

  return (
    <section
      className={`cafe-a-cover-hero flex min-w-0 ${heroMinHeightClassName} flex-col bg-[#eceeec] md:col-span-2 lg:col-span-1 lg:row-span-2 lg:min-h-0 ${desktopClassName}`}
      data-cafe-a-active-hero-index={safeActiveSlideIndex}
      data-cafe-a-cover-has-image={activeSlide?.imageUrl ? "true" : "false"}
      onFocusCapture={() => setIsFocusPaused(true)}
      onBlurCapture={(event) => {
        const nextFocusedElement = event.relatedTarget instanceof Node ? event.relatedTarget : null;
        if (!event.currentTarget.contains(nextFocusedElement)) {
          setIsFocusPaused(false);
        }
      }}
    >
      <div
        className={`cafe-a-cover-frame relative h-full ${heroMinHeightClassName} flex-1 touch-pan-y overflow-hidden lg:min-h-0`}
        onPointerDown={(event) => {
          if (!hasCarousel || (event.pointerType === "mouse" && event.button !== 0)) return;
          // Keep slide controls clickable instead of retargeting their click to the drag frame.
          if (event.target instanceof Element && event.target.closest("button")) return;
          dragStartXRef.current = event.clientX;
          dragStartYRef.current = event.clientY;
          dragDeltaXRef.current = 0;
          dragDeltaYRef.current = 0;
          dragIntentActiveRef.current = false;
          dragPointerIdRef.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (dragStartXRef.current == null || dragStartYRef.current == null || dragPointerIdRef.current !== event.pointerId) return;
          dragDeltaXRef.current = event.clientX - dragStartXRef.current;
          dragDeltaYRef.current = event.clientY - dragStartYRef.current;

          if (!dragIntentActiveRef.current) {
            const absoluteX = Math.abs(dragDeltaXRef.current);
            const absoluteY = Math.abs(dragDeltaYRef.current);
            if (absoluteX >= FEATURED_CAROUSEL_DRAG_START_THRESHOLD_PX && absoluteX > absoluteY) {
              dragIntentActiveRef.current = true;
              setIsDragging(true);
            }
          }
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={() => {
          dragStartXRef.current = null;
          dragStartYRef.current = null;
          dragDeltaXRef.current = 0;
          dragDeltaYRef.current = 0;
          dragIntentActiveRef.current = false;
          dragPointerIdRef.current = null;
          setIsDragging(false);
        }}
      >
        <div
          className="absolute inset-0 bg-[linear-gradient(135deg,#eef1ef_0%,#dfe6e2_42%,#f7f8f6_100%)]"
          data-cafe-a-cover-placeholder=""
        />
        {featuredSlides.map((slide, index) =>
          slide.imageUrl ? (
            <img
              key={slide.id}
              src={slide.imageUrl}
              alt=""
              className={`absolute inset-0 h-full w-full select-none object-cover transition-opacity duration-500 ${
                index === safeActiveSlideIndex ? "opacity-100" : "opacity-0"
              }`}
              data-cafe-a-cover-image=""
              draggable={false}
            />
          ) : null,
        )}
        {featuredItem ? (
          <div className="absolute inset-x-0 bottom-0 h-[72%] bg-[linear-gradient(to_top,rgba(0,0,0,0.68)_0%,rgba(0,0,0,0.46)_38%,rgba(0,0,0,0.18)_72%,rgba(0,0,0,0)_100%)]" />
        ) : null}
        {hasCarousel && (
          <div data-cafe-a-cover-indicators className="absolute right-4 top-4 z-10 flex items-center gap-2">
            {featuredSlides.map((slide, index) => {
              const isActive = index === safeActiveSlideIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  className="relative h-4 w-4 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  aria-label={t("{0}번째 대표 슬라이드 보기", index + 1)}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => goToSlide(index)}
                >
                  <span className={`absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${isActive ? "bg-white" : "bg-white/55"}`} />
                  {isActive && (
                    <svg className="absolute inset-0 h-4 w-4 -rotate-90" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
                      <circle cx="7" cy="7" r="5" fill="none" stroke="rgba(255,255,255,0.34)" strokeWidth="1.5" />
                      <circle
                        cx="7"
                        cy="7"
                        r="5"
                        fill="none"
                        stroke="white"
                        strokeLinecap="round"
                        strokeWidth="1.5"
                        strokeDasharray={progressCircumference}
                        strokeDashoffset={progressCircumference * (1 - carouselProgress)}
                      />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        )}
        {identity}
        {featuredItem && (
          <div
            className="cafe-a-featured-copy absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4 text-white"
            data-cafe-a-sold-out={featuredItemSoldOut ? "true" : undefined}
            data-cafe-a-featured-description-only={!getMenuItemMetaText(featuredItem, data.locale).trim() && Boolean(featuredItem.description?.trim()) ? "true" : undefined}
          >
            <div className="min-w-0 cafe-a-featured-caption" data-featured-product-copy>
              {featuredItemSoldOut ? (
                <div className="cafe-a-featured-badges mb-2 flex max-w-full flex-wrap gap-2">
                  <SoldOutBadge locale={data.locale} className={`cafe-a-featured-badge ${getMenuTitleSizeClassName(density)}`} />
                </div>
              ) : featuredBadgeLabel ? (
                <div className="cafe-a-featured-badges mb-2 flex max-w-full flex-wrap gap-2">
                  <HeroOverlayBadge item={featuredItem} capabilities={capabilities} templateKey={data.menuSite.template_key} customBadgeStyles={customBadgeStyles} className={getMenuTitleSizeClassName(density)} />
                </div>
              ) : null}
              <h2 className={`cafe-a-featured-title ${getMenuTitleSizeClassName(density)} break-words font-bold leading-tight ${featuredItemSoldOut ? "cafe-a-featured-sold-out-text" : ""}`} data-cafe-a-featured-title="">
                <ScriptAwareText text={featuredItem.name} />
              </h2>
              {featuredItem.description && (
                <p className={`cafe-a-description-text cafe-a-menu-description cafe-a-featured-description mt-2 break-keep lg:line-clamp-2 ${getMenuDescriptionSizeClassName(density)} ${featuredItemSoldOut ? "cafe-a-featured-sold-out-muted" : "text-white/82"}`} data-cafe-a-featured-description="">
                  <ScriptAwareText text={featuredItem.description} />
                </p>
              )}
            </div>
            {price && (
              <p
                className={`menu-price cafe-a-featured-price ${getMenuPriceSizeClassName(density)} shrink-0 whitespace-nowrap font-bold leading-none ${featuredItemSoldOut ? "cafe-a-featured-sold-out-text" : ""}`}
                data-cafe-a-featured-price=""
              >
                {salePrice ? (
                  // The regular price sits above so the caption keeps its width.
                  <span className="flex flex-col items-end gap-1" data-cafe-a-featured-sale-price="">
                    <span className="cafe-a-time-sale-regular-price text-[0.72em] font-bold leading-none line-through decoration-1"><ScriptAwareText text={price} /></span>
                    <span className="cafe-a-time-sale-price leading-none"><ScriptAwareText text={salePrice} /></span>
                  </span>
                ) : <ScriptAwareText text={price} />}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}


function StoreIdentity({
  data,
  capabilities,
  titleClassName,
  logoClassName,
  mobileAutoFit = false,
  layoutShell,
}: {
  data: PublicMenuTemplateProps;
  capabilities: TemplateCapabilities;
  titleClassName: string;
  logoClassName: string;
  mobileAutoFit?: boolean;
  layoutShell?: ReturnType<typeof getFixedOnePageLayoutShell>;
}) {
  const title = getDisplayName(data.menuSite) || "ArtiMenu";
  const [logoFailed, setLogoFailed] = useState(false);
  const device = useMenuCoverRenderDevice(data.previewDevice);
  const useLogo = shouldUseBrandLogo(data.menuSite, capabilities) && !logoFailed;
  const defaultDesign = useDefaultDesign();
  const defaultLayout = useDefaultDesignLayout();
  const logoImageRef = useDefaultDesignLogoImage(data.menuSite.logo_url, () => setLogoFailed(true));
  const t = useMenuText();

  if (useLogo) {
    return (
      <MenuBrandLogo src={data.menuSite.logo_url ?? ""} alt={t("{0} 로고", title)} mobile={device === "mobile"}
        topRow={(layoutShell ?? getFixedOnePageLayoutShell(data.menuSite.template_key)) === "brand_top_band"}
        leftAligned={getOnePageTopRowAlignment(data.menuSite.template_key) === "left" || defaultLayout === "basic-top-row-left-logo"}
        className={logoClassName} defaultDesign={defaultDesign} imageRef={logoImageRef} onError={() => setLogoFailed(true)}>
        <span className="sr-only">{title}</span>
        <span hidden aria-hidden="true" className={titleClassName} data-cafe-a-brand-color-probe="" />
      </MenuBrandLogo>
    );
  }

  if (mobileAutoFit) {
    const typography = mergeTypographySettings(data.menuSite.template_key, getCustomTypographySettings(data.menuSite.settings, data.menuSite.page_settings));
    const fontSignature = JSON.stringify([typography.korean_font_key, typography.english_font_key, typography.typography_roles.brand]);
    const brandEnglishFontKey = typography.typography_roles.brand.font_en_key ?? typography.english_font_key;
    return (
      <MobileBrandTitle
        title={title}
        className={titleClassName}
        fontSignature={fontSignature}
        opticalScale={getEnglishFontOpticalSizeScale(brandEnglishFontKey, "brand")}
      />
    );
  }
  if (device !== "mobile" && usesOnePageProportionPolicy(data.menuSite.template_key, data.pagePresentation)) {
    const typography = mergeTypographySettings(data.menuSite.template_key, getCustomTypographySettings(data.menuSite.settings, data.menuSite.page_settings));
    const fontSignature = JSON.stringify([typography.korean_font_key, typography.english_font_key, typography.typography_roles.brand]);
    const brandEnglishFontKey = typography.typography_roles.brand.font_en_key ?? typography.english_font_key;
    return (
      <CanvasBrandTitle
        title={title}
        className={titleClassName}
        fontSignature={fontSignature}
        device={device}
        layoutShell={layoutShell ?? getFixedOnePageLayoutShell(data.menuSite.template_key)}
        opticalScale={getEnglishFontOpticalSizeScale(brandEnglishFontKey, "brand")}
      />
    );
  }
  return <h1 className={titleClassName} data-cafe-a-store-title=""><ScriptAwareText text={title} /></h1>;
}



function CafeAFooterInfo({
  data,
  capabilities,
  density,
  placement = "desktop",
  mobileReading = false,
  callOnly = false,
}: {
  data: PublicMenuTemplateProps;
  capabilities: TemplateCapabilities;
  density: MenuLayoutDensity;
  placement?: "desktop" | "mobile";
  mobileReading?: boolean;
  callOnly?: boolean;
}) {
  const call = useOnePageCallActions();
  const showCall = placement === "desktop" && call.enabled;
  const infoRows = callOnly ? [] : getCafeAFooterInfo(data, capabilities);
  const descriptionSizeClassName = getMenuDescriptionSizeClassName(density);
  if (infoRows.length === 0 && !showCall) return null;

  return (
    <aside
      className={`cafe-a-footer-info break-inside-avoid text-right text-[#3f4945] ${
        placement === "desktop" ? "cafe-a-footer-info-anchor hidden lg:block" : "mt-6 md:col-span-2 lg:hidden"
      }`}
      data-cafe-a-footer-info=""
      data-cafe-a-footer-placement={placement}
      data-one-page-call-footer={showCall ? "" : undefined}
      data-one-page-call-footer-only={showCall && callOnly ? "" : undefined}
    >
      {showCall ? <div className="cafe-a-call-footer-action"><OnePageCallButton /></div> : null}
      {infoRows.length > 0 ? mobileReading ? <MobileNoticeList rows={infoRows} density={density} /> : <p
        className={`cafe-a-description-text cafe-a-menu-description cafe-a-store-description cafe-a-rail-description whitespace-pre-line break-keep ${descriptionSizeClassName}`}
        data-cafe-a-store-description=""
      >
        <ScriptAwareText text={infoRows.join("\n")} />
      </p> : null}
      {showCall && callOnly && getFixedOnePageLayoutShell(data.menuSite.template_key) === "brand_top_band" ? <CafeLanguageHoverControl data={data} menuPlacement="top" /> : null}
    </aside>
  );
}


type CafeADebugCounters = {
  layoutEpoch: number;
  resizeObserverCallbackCount: number;
  stateUpdateCount: number;
};


type CafeADebugPanelProps = {
  boardRef: RefObject<HTMLDivElement | null>;
  countersRef: RefObject<CafeADebugCounters>;
  data: PublicMenuTemplateProps;
  density: MenuLayoutDensity;
  fitState: CafeDesignAFitState;
  layoutInputSignature: string;
  layoutMode: CafeDesignALayoutMode;
  orderedBalancedFinalFillBoost: CafeDesignAFinalFillBoost;
  orderedFitFinalFillCompensation: number;
  typographySizeSetting: string;
  visibleCategoryCount: number;
  visibleItemCount: number;
  visibleWidgetCount: number;
};


type CafeADebugRect = {
  bottom: number;
  height: number;
  left: number;
  right: number;
  top: number;
  width: number;
};


type CafeADebugMetrics = {
  computedCss: Record<string, string>;
  input: Record<string, string | number | boolean>;
  layout: Record<string, string | number | boolean>;
  parentChain: Array<Record<string, string | number>>;
  rects: Record<string, CafeADebugRect | number | null>;
  routeKind: string;
  safety: Record<string, string | number | boolean>;
  selectorCounts: Record<string, number>;
  widgetToCategoryTransition: Record<string, string | number | boolean | null>;
  viewport: Record<string, number>;
};


function getCafeADebugRect(element: Element | null | undefined): CafeADebugRect | null {
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  return {
    bottom: roundFitMetric(rect.bottom),
    height: roundFitMetric(rect.height),
    left: roundFitMetric(rect.left),
    right: roundFitMetric(rect.right),
    top: roundFitMetric(rect.top),
    width: roundFitMetric(rect.width),
  };
}


function getCafeADebugRouteKind() {
  const pathname = window.location.pathname;
  if (pathname.includes("/__qa/menu-preview/")) return "qa-preview";
  if (pathname.includes("/mypage/menus/") && pathname.endsWith("/preview")) return "owner-preview";
  if (pathname.includes("/templates/")) return "template-preview";
  if (pathname.startsWith("/m/") || pathname.startsWith("/menu/")) return "public";
  return "unknown";
}


function getCafeADebugClassIdentifier(element: HTMLElement) {
  return Array.from(element.classList)
    .filter((className) => className.startsWith("cafe-a") || className.startsWith("menu-") || className.startsWith("lg:") || className.startsWith("md:"))
    .slice(0, 4)
    .join(".");
}


function getCafeADebugParentChain(rootElement: HTMLElement, widgetElement: HTMLElement | null) {
  if (!widgetElement) return [];

  const chain: Array<Record<string, string | number>> = [];
  let element: HTMLElement | null = widgetElement;

  while (element) {
    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    chain.push({
      tag: element.tagName.toLowerCase(),
      class: getCafeADebugClassIdentifier(element) || "-",
      bottom: roundFitMetric(rect.bottom),
      height: roundFitMetric(rect.height),
      overflow: style.overflow,
      overflowY: style.overflowY,
      heightCss: style.height,
      minHeight: style.minHeight,
      maxHeight: style.maxHeight,
      position: style.position,
      transform: style.transform === "none" ? "none" : "set",
      contain: style.contain,
      columnCount: style.columnCount,
      columnFill: style.columnFill,
    });

    if (element === rootElement || element === document.body) break;
    element = element.parentElement;
  }

  return chain.slice(0, 12);
}


function getCafeADebugClippingByAncestor(widgetElement: HTMLElement | null) {
  if (!widgetElement) return false;
  const widgetRect = widgetElement.getBoundingClientRect();
  let element = widgetElement.parentElement;

  while (element && element !== document.body) {
    const style = window.getComputedStyle(element);
    const clipsY = /(hidden|clip|auto|scroll)/.test(style.overflowY) || /(hidden|clip|auto|scroll)/.test(style.overflow);
    if (clipsY && widgetRect.bottom > element.getBoundingClientRect().bottom + 1) return true;
    element = element.parentElement;
  }

  return false;
}


function getCafeADebugComputedSpacing(element: HTMLElement | null | undefined) {
  if (!element) {
    return {
      display: "-",
      marginBottom: "-",
      marginTop: "-",
      paddingBottom: "-",
      paddingTop: "-",
    };
  }

  const style = window.getComputedStyle(element);
  return {
    display: style.display,
    marginBottom: style.marginBottom,
    marginTop: style.marginTop,
    paddingBottom: style.paddingBottom,
    paddingTop: style.paddingTop,
  };
}


function getCafeADebugStyleValue(element: HTMLElement | null | undefined, propertyName: string) {
  if (!element) return "";
  return window.getComputedStyle(element).getPropertyValue(propertyName).trim();
}


function getCafeADebugCssPixelValue(value: string) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
}


function getCafeADebugLineHeightPx(style: CSSStyleDeclaration, elementRect: DOMRect) {
  const parsedLineHeight = getCafeADebugCssPixelValue(style.lineHeight);
  if (parsedLineHeight != null) return parsedLineHeight;

  const parsedFontSize = getCafeADebugCssPixelValue(style.fontSize);
  if (parsedFontSize != null) return parsedFontSize * 1.2;

  return elementRect.height;
}


function getCafeADebugTitleTextMetrics(titleElement: HTMLElement | null | undefined) {
  if (!titleElement) {
    return {
      actualBoundingBoxAscent: null,
      actualBoundingBoxDescent: null,
      estimatedInkTop: null,
      fontBoundingBoxAscent: null,
      fontBoundingBoxDescent: null,
      lineBoxTopLeading: null,
    };
  }

  const titleRect = titleElement.getBoundingClientRect();
  const titleStyle = window.getComputedStyle(titleElement);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    return {
      actualBoundingBoxAscent: null,
      actualBoundingBoxDescent: null,
      estimatedInkTop: null,
      fontBoundingBoxAscent: null,
      fontBoundingBoxDescent: null,
      lineBoxTopLeading: null,
    };
  }

  context.font = titleStyle.font;
  const text = titleElement.textContent?.trim() || "CATEGORY";
  const metrics = context.measureText(text);
  const actualAscent = metrics.actualBoundingBoxAscent;
  const actualDescent = metrics.actualBoundingBoxDescent;
  const fontAscent = metrics.fontBoundingBoxAscent;
  const fontDescent = metrics.fontBoundingBoxDescent;
  const hasActualMetrics = Number.isFinite(actualAscent) && Number.isFinite(actualDescent);

  const lineHeightPx = getCafeADebugLineHeightPx(titleStyle, titleRect);
  const inkHeight = hasActualMetrics ? actualAscent + actualDescent : titleRect.height;
  const lineBoxTopLeading = Math.max(0, (lineHeightPx - inkHeight) / 2);
  const estimatedInkTop = titleRect.top + lineBoxTopLeading;

  return {
    actualBoundingBoxAscent: hasActualMetrics ? roundFitMetric(actualAscent) : null,
    actualBoundingBoxDescent: hasActualMetrics ? roundFitMetric(actualDescent) : null,
    estimatedInkTop: roundFitMetric(estimatedInkTop),
    fontBoundingBoxAscent: Number.isFinite(fontAscent) ? roundFitMetric(fontAscent) : null,
    fontBoundingBoxDescent: Number.isFinite(fontDescent) ? roundFitMetric(fontDescent) : null,
    lineBoxTopLeading: roundFitMetric(lineBoxTopLeading),
  };
}


function getCafeADebugSafeDataAttributes(element: HTMLElement | null | undefined) {
  if (!element) return "";

  return Array.from(element.attributes)
    .filter((attribute) => attribute.name.startsWith("data-cafe-a-") || attribute.name.startsWith("data-fit-"))
    .map((attribute) => `${attribute.name}=${attribute.value || "true"}`)
    .filter((attribute) => !/id|key|signature|fingerprint|path|url|src/i.test(attribute))
    .slice(0, 16)
    .join(" | ");
}


type CafeADebugBlockElement = {
  element: HTMLElement;
  index: number;
  rect: DOMRect;
  type: string | undefined;
};


type CafeADebugWidgetToCategoryTarget = {
  categoryElement: HTMLElement;
  columnIndex: number;
  indexInVisualColumn: number;
  isLastBlockInVisualColumn: boolean;
  widgetElement: HTMLElement;
};


function getCafeADebugWidgetToCategoryTarget(columns: Map<number, CafeADebugBlockElement[]>) {
  const sortedColumns = Array.from(columns.entries()).sort((left, right) => left[0] - right[0]);

  for (let columnIndex = 0; columnIndex < sortedColumns.length; columnIndex += 1) {
    const [, columnBlocks] = sortedColumns[columnIndex];
    const sortedColumnBlocks = columnBlocks
      .slice()
      .sort((left, right) => left.rect.top - right.rect.top || left.rect.left - right.rect.left || left.index - right.index);

    for (let blockIndex = 0; blockIndex < sortedColumnBlocks.length - 1; blockIndex += 1) {
      const block = sortedColumnBlocks[blockIndex];
      const nextBlock = sortedColumnBlocks[blockIndex + 1];
      if (block.type === "widget" && nextBlock?.type === "category") {
        return {
          categoryElement: nextBlock.element,
          columnIndex,
          indexInVisualColumn: blockIndex,
          isLastBlockInVisualColumn: blockIndex === sortedColumnBlocks.length - 1,
          widgetElement: block.element,
        } satisfies CafeADebugWidgetToCategoryTarget;
      }
    }
  }

  return null;
}


function getCafeADebugWidgetToCategoryTransition(boardElement: HTMLElement) {
  const blockElements: CafeADebugBlockElement[] = Array.from(boardElement.querySelectorAll<HTMLElement>("[data-cafe-a-block-type]"))
    .map((element, index) => ({
      element,
      index,
      rect: element.getBoundingClientRect(),
      type: element.dataset.cafeABlockType,
    }))
    .filter(({ rect }) => rect.width > 0 && rect.height > 0);
  const columnLefts: number[] = [];
  const columns = new Map<number, CafeADebugBlockElement[]>();

  blockElements.forEach((block) => {
    const columnKey = getCafeAColumnKey(columnLefts, block.rect.left);
    const columnBlocks = columns.get(columnKey) ?? [];
    columnBlocks.push(block);
    columns.set(columnKey, columnBlocks);
  });

  const target = getCafeADebugWidgetToCategoryTarget(columns);

  if (!target) {
    return {
      categoryBlockExists: false,
      categoryData: null,
      categoryMarginTop: "-",
      categoryPaddingTop: "-",
      categoryTitleToFirstItemGap: null,
      categoryVisualColumnIndex: null,
      categoryVisualIndex: null,
      categoryWrapperTop: null,
      dividerDisplay: "-",
      dividerExists: false,
      dividerHiddenByColumnStart: false,
      dividerMarginBottom: "-",
      dividerMarginTop: "-",
      dividerLeft: null,
      dividerRight: null,
      dividerToCategoryGap: null,
      dividerToEstimatedInkGap: null,
      firstItemTop: null,
      glyphActualAscent: null,
      glyphActualDescent: null,
      glyphFontAscent: null,
      glyphFontDescent: null,
      lineBoxTopLeading: null,
      parentColumnGap: "-",
      parentRowGap: "-",
      semanticGap: getCafeADebugStyleValue(boardElement, "--cafe-a-category-title-to-items-gap"),
      titleFontFamily: "-",
      titleFontSize: "-",
      titleFontWeight: "-",
      titleLineBoxBottom: null,
      titleLineBoxHeight: null,
      titleLineBoxLeft: null,
      titleLineBoxRight: null,
      titleLineBoxTop: null,
      titleLineBoxWidth: null,
      titleLineHeight: "-",
      titleLetterSpacing: "-",
      titleTransform: "-",
      titleZoom: "-",
      estimatedInkTop: null,
      widgetOuterBottom: null,
      widgetOuterLeft: null,
      widgetOuterRight: null,
      dividerBottom: null,
      dividerTop: null,
      widgetBlockExists: blockElements.some((block) => block.type === "widget"),
      widgetData: null,
      widgetIsLastBlockInVisualColumn: false,
      widgetMarginBottom: "-",
      widgetPaddingBottom: "-",
      widgetToDividerGap: null,
      widgetVisualColumnIndex: null,
      widgetVisualIndex: null,
      widgetVisualNext: null,
    };
  }

  const { categoryElement, columnIndex, indexInVisualColumn, isLastBlockInVisualColumn, widgetElement } = target;
  const dividerElement = categoryElement.querySelector<HTMLElement>(":scope > .cafe-a-menu-category-top-divider");
  const categoryHeadingElement = categoryElement.querySelector<HTMLElement>("[data-cafe-a-category-heading]");
  const categoryTitleElement = categoryElement.querySelector<HTMLElement>("[data-cafe-a-category-title-text]");
  const firstItemElement = categoryElement.querySelector<HTMLElement>("[data-cafe-a-item-stack]");
  const widgetRect = widgetElement.getBoundingClientRect();
  const dividerRect = dividerElement?.getBoundingClientRect();
  const categoryHeadingRect = categoryHeadingElement?.getBoundingClientRect();
  const categoryTitleRect = categoryTitleElement?.getBoundingClientRect();
  const firstItemRect = firstItemElement?.getBoundingClientRect();
  const widgetStyle = getCafeADebugComputedSpacing(widgetElement);
  const categoryStyle = getCafeADebugComputedSpacing(categoryElement);
  const dividerStyle = getCafeADebugComputedSpacing(dividerElement);
  const titleStyle = categoryTitleElement ? window.getComputedStyle(categoryTitleElement) : null;
  const titleMetrics = getCafeADebugTitleTextMetrics(categoryTitleElement);
  const menuElement = boardElement.querySelector<HTMLElement>("[data-cafe-a-fit-menu]") ?? boardElement;
  const menuStyle = window.getComputedStyle(menuElement);

  return {
    categoryBlockExists: true,
    categoryData: getCafeADebugSafeDataAttributes(categoryElement),
    categoryMarginTop: categoryStyle.marginTop,
    categoryPaddingTop: categoryStyle.paddingTop,
    categoryTitleToFirstItemGap:
      categoryHeadingRect && firstItemRect ? roundFitMetric(firstItemRect.top - categoryHeadingRect.bottom) : null,
    categoryVisualColumnIndex: columnIndex,
    categoryVisualIndex: indexInVisualColumn + 1,
    categoryWrapperTop: roundFitMetric(categoryElement.getBoundingClientRect().top),
    dividerDisplay: dividerStyle.display,
    dividerBottom: dividerRect ? roundFitMetric(dividerRect.bottom) : null,
    dividerExists: Boolean(dividerElement),
    dividerHiddenByColumnStart: categoryElement.dataset.cafeACategoryDividerDesktopSuppressed === "true",
    dividerMarginBottom: dividerStyle.marginBottom,
    dividerMarginTop: dividerStyle.marginTop,
    dividerLeft: dividerRect ? roundFitMetric(dividerRect.left) : null,
    dividerRight: dividerRect ? roundFitMetric(dividerRect.right) : null,
    dividerTop: dividerRect ? roundFitMetric(dividerRect.top) : null,
    dividerToCategoryGap:
      dividerRect && categoryHeadingRect ? roundFitMetric(categoryHeadingRect.top - dividerRect.bottom) : null,
    dividerToEstimatedInkGap:
      dividerRect && titleMetrics.estimatedInkTop != null ? roundFitMetric(titleMetrics.estimatedInkTop - dividerRect.bottom) : null,
    firstItemTop: firstItemRect ? roundFitMetric(firstItemRect.top) : null,
    glyphActualAscent: titleMetrics.actualBoundingBoxAscent,
    glyphActualDescent: titleMetrics.actualBoundingBoxDescent,
    glyphFontAscent: titleMetrics.fontBoundingBoxAscent,
    glyphFontDescent: titleMetrics.fontBoundingBoxDescent,
    lineBoxTopLeading: titleMetrics.lineBoxTopLeading,
    parentColumnGap: menuStyle.columnGap,
    parentRowGap: menuStyle.rowGap,
    semanticGap: getCafeADebugStyleValue(boardElement, "--cafe-a-category-title-to-items-gap"),
    titleFontFamily: titleStyle?.fontFamily ?? "-",
    titleFontSize: titleStyle?.fontSize ?? "-",
    titleFontWeight: titleStyle?.fontWeight ?? "-",
    titleLineBoxBottom: categoryTitleRect ? roundFitMetric(categoryTitleRect.bottom) : null,
    titleLineBoxHeight: categoryTitleRect ? roundFitMetric(categoryTitleRect.height) : null,
    titleLineBoxLeft: categoryTitleRect ? roundFitMetric(categoryTitleRect.left) : null,
    titleLineBoxRight: categoryTitleRect ? roundFitMetric(categoryTitleRect.right) : null,
    titleLineBoxTop: categoryTitleRect ? roundFitMetric(categoryTitleRect.top) : null,
    titleLineBoxWidth: categoryTitleRect ? roundFitMetric(categoryTitleRect.width) : null,
    titleLineHeight: titleStyle?.lineHeight ?? "-",
    titleLetterSpacing: titleStyle?.letterSpacing ?? "-",
    titleTransform: titleStyle?.transform === "none" ? "none" : titleStyle?.transform ?? "-",
    titleZoom: titleStyle?.getPropertyValue("zoom") || "-",
    estimatedInkTop: titleMetrics.estimatedInkTop,
    widgetBlockExists: true,
    widgetData: getCafeADebugSafeDataAttributes(widgetElement),
    widgetIsLastBlockInVisualColumn: isLastBlockInVisualColumn,
    widgetMarginBottom: widgetStyle.marginBottom,
    widgetOuterBottom: roundFitMetric(widgetRect.bottom),
    widgetOuterLeft: roundFitMetric(widgetRect.left),
    widgetOuterRight: roundFitMetric(widgetRect.right),
    widgetPaddingBottom: widgetStyle.paddingBottom,
    widgetToDividerGap: dividerRect ? roundFitMetric(dividerRect.top - widgetRect.bottom) : null,
    widgetVisualColumnIndex: columnIndex,
    widgetVisualIndex: indexInVisualColumn,
    widgetVisualNext: widgetElement.dataset.cafeAVisualNextBlockType ?? null,
  };
}


function getCafeADebugMetrics({
  boardElement,
  counters,
  data,
  density,
  fitState,
  layoutInputSignature,
  layoutMode,
  orderedBalancedFinalFillBoost,
  orderedFitFinalFillCompensation,
  typographySizeSetting,
  visibleCategoryCount,
  visibleItemCount,
  visibleWidgetCount,
}: {
  boardElement: HTMLElement;
  counters: CafeADebugCounters;
} & Omit<CafeADebugPanelProps, "boardRef" | "countersRef">): CafeADebugMetrics {
  const menuElement =
    boardElement.querySelector<HTMLElement>("[data-cafe-a-fit-menu]") ??
    boardElement.querySelector<HTMLElement>(".cafe-a-fit-menu-grid");
  const widgetElement = boardElement.querySelector<HTMLElement>("[data-cafe-a-menu-widget-block]");
  const widgetMediaElement = widgetElement?.querySelector<HTMLElement>("[data-cafe-a-widget-media]");
  const widgetCopyElement = widgetElement?.querySelector<HTMLElement>("[data-cafe-a-widget-copy]");
  const widgetTitleElement = widgetElement?.querySelector<HTMLElement>("[data-cafe-a-widget-title]");
  const widgetBodyElement = widgetElement?.querySelector<HTMLElement>("[data-cafe-a-widget-body]");
  const footerElement = boardElement.querySelector<HTMLElement>('[data-cafe-a-footer-info][data-cafe-a-footer-placement="desktop"]');
  const boardRect = boardElement.getBoundingClientRect();
  const menuRect = menuElement?.getBoundingClientRect();
  const widgetRect = widgetElement?.getBoundingClientRect();
  const widgetCopyRect = widgetCopyElement?.getBoundingClientRect();
  const safeBoundary = menuElement ? getCafeAClippingBottom(boardElement, menuElement) : boardRect.bottom;
  const footerRect = footerElement?.getBoundingClientRect();
  const footerVisible = Boolean(footerRect && footerRect.width > 0 && footerRect.height > 0);
  const footerTopSafetyGap =
    footerVisible && boardRect.width < 1120 ? CAFE_A_FOOTER_INFO_TABLET_TOP_SAFETY_GAP_PX : CAFE_A_FOOTER_INFO_TOP_SAFETY_GAP_PX;
  const footerNoGoTop = footerVisible
    ? footerRect!.top - footerTopSafetyGap - Math.max(BASIC_RIGHT_EDGE_SAFETY_GAP_PX, 1)
    : null;
  const widgetStyle = widgetElement ? window.getComputedStyle(widgetElement) : null;
  const menuStyle = menuElement ? window.getComputedStyle(menuElement) : null;
  const activeHeroElement = document.querySelector<HTMLElement>("[data-cafe-a-active-hero-index]");
  const widgetColumnIndex =
    widgetRect && menuRect
      ? Math.max(
          0,
          Math.floor(
            (widgetRect.left - menuRect.left) /
              Math.max(1, ((menuRect.width - (fitState.columns - 1) * (Number.parseFloat(menuStyle?.columnGap ?? "0") || 0)) / Math.max(1, fitState.columns))),
          ),
        )
      : -1;
  const footerOverlap =
    Boolean(widgetRect && footerRect) &&
    widgetRect!.right > footerRect!.left &&
    widgetRect!.left < footerRect!.right &&
    widgetRect!.bottom > footerRect!.top &&
    widgetRect!.top < footerRect!.bottom;
  const horizontalOverflow =
    document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 ||
    Boolean(menuElement && menuElement.scrollWidth > menuElement.clientWidth + 1);
  const pageScroll = document.documentElement.scrollHeight > window.innerHeight + 1 || document.body.scrollHeight > window.innerHeight + 1;
  const widgetScrollHeightOverflow = Boolean(widgetElement && widgetElement.scrollHeight > widgetElement.clientHeight + 1);
  const copyScrollHeightOverflow = Boolean(widgetCopyElement && widgetCopyElement.scrollHeight > widgetCopyElement.clientHeight + 1);
  const widgetOuterSafe = Boolean(widgetRect && widgetRect.bottom <= safeBoundary - 1);
  const widgetCopySafe = Boolean(widgetCopyRect && widgetCopyRect.bottom <= safeBoundary - 1);
  const widgetBodyRect = widgetBodyElement?.getBoundingClientRect();
  const widgetBodySafe = Boolean(widgetBodyRect && widgetBodyRect.bottom <= safeBoundary - 1);
  const rootElement = document.querySelector<HTMLElement>(".cafe-a-typography") ?? boardElement;
  const widgetToCategoryTransition = getCafeADebugWidgetToCategoryTransition(boardElement);

  return {
    routeKind: getCafeADebugRouteKind(),
    viewport: {
      devicePixelRatio: roundFitMetric(window.devicePixelRatio || 1),
      innerHeight: window.innerHeight,
      innerWidth: window.innerWidth,
    },
    input: {
      actualLayoutMode: layoutMode,
      categoryCount: visibleCategoryCount,
      currentDensity: density,
      finalFillScale: layoutMode === "orderedFit" ? orderedFitFinalFillCompensation : orderedBalancedFinalFillBoost.fontScale,
      itemCount: visibleItemCount,
      publicServiceType: data.publicServiceType,
      templateKey: data.menuSite.template_key,
      typographySizeSetting,
      visibleWidgetCount,
      widgetCount: data.widgets?.length ?? 0,
    },
    layout: {
      activeHeroSlideIndex: activeHeroElement?.dataset.cafeAActiveHeroIndex ?? "-",
      columnCount: fitState.columns,
      fitStatus: fitState.status,
      finalGapBoost: orderedBalancedFinalFillBoost.gapScale,
      finalFontBoost: orderedBalancedFinalFillBoost.fontScale,
      fitGapScale: fitState.gapScale,
      fitFontScale: fitState.fontScale,
      layoutEpoch: counters.layoutEpoch,
      layoutInputSignature,
      measuredColumns: fitState.measuredColumns,
      orderedBalancedFingerprint: fitState.orderedBalancedFingerprint ? "set" : "empty",
      orderedFitFinalFillCompensation,
      resizeObserverCallbackCount: counters.resizeObserverCallbackCount,
      stateUpdateCount: counters.stateUpdateCount,
      widgetColumnIndex,
    },
    rects: {
      board: getCafeADebugRect(boardElement),
      contentSafeBoundary: roundFitMetric(safeBoundary),
      footer: getCafeADebugRect(footerElement),
      footerSafeBoundary: footerNoGoTop == null ? null : roundFitMetric(footerNoGoTop),
      widgetBody: getCafeADebugRect(widgetBodyElement),
      widgetCopy: getCafeADebugRect(widgetCopyElement),
      widgetMedia: getCafeADebugRect(widgetMediaElement),
      widgetOuter: getCafeADebugRect(widgetElement),
      widgetTitle: getCafeADebugRect(widgetTitleElement),
    },
    safety: {
      clippedByAncestor: getCafeADebugClippingByAncestor(widgetElement ?? null),
      copyScrollHeightOverflow,
      footerOverlap,
      horizontalOverflow,
      pageScroll,
      widgetBodySafe,
      widgetCopySafe,
      widgetOuterSafe,
      widgetScrollHeightOverflow,
    },
    computedCss: {
      breakInside: widgetStyle?.breakInside ?? "-",
      columnCount: menuStyle?.columnCount ?? "-",
      columnFill: menuStyle?.columnFill ?? "-",
      columnSpan: widgetStyle?.columnSpan ?? "-",
      contain: widgetStyle?.contain ?? "-",
      display: widgetStyle?.display ?? "-",
      overflow: widgetStyle?.overflow ?? "-",
      parentColumnCount: menuStyle?.columnCount ?? "-",
      parentColumnFill: menuStyle?.columnFill ?? "-",
      position: widgetStyle?.position ?? "-",
      transform: widgetStyle?.transform === "none" ? "none" : widgetStyle?.transform ?? "-",
    },
    parentChain: getCafeADebugParentChain(rootElement, widgetElement ?? null),
    selectorCounts: {
      board: 1,
      categoryBlocks: boardElement.querySelectorAll("[data-cafe-a-balanced-category-block]").length,
      itemStacks: boardElement.querySelectorAll("[data-cafe-a-item-stack]").length,
      widgetBlocks: boardElement.querySelectorAll("[data-cafe-a-menu-widget-block]").length,
      widgetBodies: boardElement.querySelectorAll("[data-cafe-a-widget-body]").length,
      widgetCopies: boardElement.querySelectorAll("[data-cafe-a-widget-copy]").length,
      widgetMedia: boardElement.querySelectorAll("[data-cafe-a-widget-media]").length,
      widgetTitles: boardElement.querySelectorAll("[data-cafe-a-widget-title]").length,
    },
    widgetToCategoryTransition,
  };
}


function CafeADebugRectOutline({ className, rect }: { className: string; rect: CafeADebugRect | null | number }) {
  if (!rect || typeof rect === "number") return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed z-[9998] ${className}`}
      style={{
        height: `${rect.height}px`,
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
      }}
    />
  );
}


function getCafeADebugNumber(value: string | number | boolean | null | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}


function CafeADebugHorizontalLine({
  className,
  left,
  right,
  top,
}: {
  className: string;
  left: number | null;
  right: number | null;
  top: number | null;
}) {
  if (left == null || right == null || top == null || right <= left) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed z-[9998] border-t-2 ${className}`}
      style={{
        left: `${left}px`,
        top: `${top}px`,
        width: `${right - left}px`,
      }}
    />
  );
}


function CafeADebugLineBoxFill({
  bottom,
  left,
  right,
  top,
}: {
  bottom: number | null;
  left: number | null;
  right: number | null;
  top: number | null;
}) {
  if (left == null || right == null || top == null || bottom == null || right <= left || bottom <= top) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-[9997] bg-orange-400/25 ring-1 ring-orange-300/80"
      style={{
        height: `${bottom - top}px`,
        left: `${left}px`,
        top: `${top}px`,
        width: `${right - left}px`,
      }}
    />
  );
}


function CafeADebugOverlay({
  boardRef,
  countersRef,
  data,
  density,
  fitState,
  layoutInputSignature,
  layoutMode,
  orderedBalancedFinalFillBoost,
  orderedFitFinalFillCompensation,
  typographySizeSetting,
  visibleCategoryCount,
  visibleItemCount,
  visibleWidgetCount,
}: CafeADebugPanelProps) {
  const [debugEnabled] = useState(
    () =>
      process.env.NODE_ENV !== "production" &&
      data.debugCafeA === true &&
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("debugCafeA") === "1",
  );
  const [metrics, setMetrics] = useState<CafeADebugMetrics | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!debugEnabled) return;

    let frameId = 0;
    const measure = () => {
      const boardElement = boardRef.current;
      if (boardElement) {
        setMetrics(
          getCafeADebugMetrics({
            boardElement,
            counters: countersRef.current,
            data,
            density,
            fitState,
            layoutInputSignature,
            layoutMode,
            orderedBalancedFinalFillBoost,
            orderedFitFinalFillCompensation,
            typographySizeSetting,
            visibleCategoryCount,
            visibleItemCount,
            visibleWidgetCount,
          }),
        );
      }
      frameId = window.requestAnimationFrame(measure);
    };

    frameId = window.requestAnimationFrame(measure);
    return () => window.cancelAnimationFrame(frameId);
  }, [
    boardRef,
    countersRef,
    data,
    debugEnabled,
    density,
    fitState,
    layoutInputSignature,
    layoutMode,
    orderedBalancedFinalFillBoost,
    orderedFitFinalFillCompensation,
    typographySizeSetting,
    visibleCategoryCount,
    visibleItemCount,
    visibleWidgetCount,
  ]);

  const copyMetrics = useCallback(() => {
    if (!metrics) return;
    const payload = JSON.stringify(metrics, null, 2);
    void navigator.clipboard?.writeText(payload).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    });
  }, [metrics]);

  if (process.env.NODE_ENV === "production" || !debugEnabled || !metrics) return null;

  const widgetOuterRect = metrics.rects.widgetOuter;
  const widgetCopyRect = metrics.rects.widgetCopy;
  const contentSafeBoundary = typeof metrics.rects.contentSafeBoundary === "number" ? metrics.rects.contentSafeBoundary : null;
  const footerSafeBoundary = typeof metrics.rects.footerSafeBoundary === "number" ? metrics.rects.footerSafeBoundary : null;
  const transition = metrics.widgetToCategoryTransition;
  const titleLineBoxLeft = getCafeADebugNumber(transition.titleLineBoxLeft);
  const titleLineBoxRight = getCafeADebugNumber(transition.titleLineBoxRight);
  const titleLineBoxTop = getCafeADebugNumber(transition.titleLineBoxTop);
  const titleLineBoxBottom = getCafeADebugNumber(transition.titleLineBoxBottom);
  const dividerLeft = getCafeADebugNumber(transition.dividerLeft);
  const dividerRight = getCafeADebugNumber(transition.dividerRight);
  const widgetGuideLeft = getCafeADebugNumber(transition.widgetOuterLeft);
  const widgetGuideRight = getCafeADebugNumber(transition.widgetOuterRight);

  return (
    <div data-cafe-a-debug-overlay="" className="pointer-events-none fixed inset-0 z-[9999] font-mono text-[11px]">
      <CafeADebugRectOutline rect={widgetOuterRect} className="border-2 border-blue-400/90" />
      <CafeADebugRectOutline rect={widgetCopyRect} className="border-2 border-purple-400/90" />
      <CafeADebugLineBoxFill left={titleLineBoxLeft} right={titleLineBoxRight} top={titleLineBoxTop} bottom={titleLineBoxBottom} />
      <CafeADebugHorizontalLine className="border-blue-300" left={widgetGuideLeft} right={widgetGuideRight} top={getCafeADebugNumber(transition.widgetOuterBottom)} />
      <CafeADebugHorizontalLine className="border-red-400" left={dividerLeft} right={dividerRight} top={getCafeADebugNumber(transition.dividerTop)} />
      <CafeADebugHorizontalLine className="border-red-600" left={dividerLeft} right={dividerRight} top={getCafeADebugNumber(transition.dividerBottom)} />
      <CafeADebugHorizontalLine className="border-emerald-300" left={titleLineBoxLeft} right={titleLineBoxRight} top={getCafeADebugNumber(transition.estimatedInkTop)} />
      <CafeADebugHorizontalLine className="border-fuchsia-300" left={titleLineBoxLeft} right={titleLineBoxRight} top={getCafeADebugNumber(transition.firstItemTop)} />
      {contentSafeBoundary != null && <div aria-hidden="true" className="fixed left-0 right-0 z-[9998] border-t-2 border-emerald-400" style={{ top: `${contentSafeBoundary}px` }} />}
      {footerSafeBoundary != null && <div aria-hidden="true" className="fixed left-0 right-0 z-[9998] border-t-2 border-red-500" style={{ top: `${footerSafeBoundary}px` }} />}
      <div className="pointer-events-auto absolute left-3 top-3 max-h-[calc(100vh-24px)] w-[420px] max-w-[calc(100vw-24px)] overflow-auto rounded bg-black/86 p-3 leading-5 text-white shadow-xl">
        <div className="mb-2 flex items-center justify-between gap-3">
          <strong>CafeA debug</strong>
          <button type="button" className="rounded border border-white/30 px-2 py-1 text-[10px] font-bold hover:bg-white/10" onClick={copyMetrics}>
            {copied ? "복사됨" : "진단값 복사"}
          </button>
        </div>
        <div>route: {metrics.routeKind}</div>
        <div>viewport: {metrics.viewport.innerWidth}x{metrics.viewport.innerHeight} @ {metrics.viewport.devicePixelRatio}</div>
        <div>mode: {metrics.input.actualLayoutMode}</div>
        <div>counts: c{metrics.input.categoryCount} / i{metrics.input.itemCount} / w{metrics.input.visibleWidgetCount}</div>
        <div>density / typo: {metrics.input.currentDensity} / {metrics.input.typographySizeSetting}</div>
        <div>fit: {metrics.layout.fitStatus} · cols {metrics.layout.columnCount} · measured {metrics.layout.measuredColumns}</div>
        <div>scale: {metrics.layout.fitFontScale} / {metrics.layout.fitGapScale} / fill {metrics.layout.orderedFitFinalFillCompensation}</div>
        <div>epoch/state/resize: {metrics.layout.layoutEpoch} / {metrics.layout.stateUpdateCount} / {metrics.layout.resizeObserverCallbackCount}</div>
        <div>hero index: {metrics.layout.activeHeroSlideIndex}</div>
        <div>widget column: {metrics.layout.widgetColumnIndex}</div>
        <div>safe: outer {String(metrics.safety.widgetOuterSafe)} · copy {String(metrics.safety.widgetCopySafe)} · body {String(metrics.safety.widgetBodySafe)}</div>
        <div>overflow: ancestor {String(metrics.safety.clippedByAncestor)} · widgetScroll {String(metrics.safety.widgetScrollHeightOverflow)} · copyScroll {String(metrics.safety.copyScrollHeightOverflow)}</div>
        <div>footer/page/h: {String(metrics.safety.footerOverlap)} / {String(metrics.safety.pageScroll)} / {String(metrics.safety.horizontalOverflow)}</div>
        <div>widget rect: {JSON.stringify(metrics.rects.widgetOuter)}</div>
        <div>copy rect: {JSON.stringify(metrics.rects.widgetCopy)}</div>
        <div>media rect: {JSON.stringify(metrics.rects.widgetMedia)}</div>
        <div>safe lines: content {String(metrics.rects.contentSafeBoundary)} / footer {String(metrics.rects.footerSafeBoundary)}</div>
        <div>css: display {metrics.computedCss.display} · break {metrics.computedCss.breakInside} · overflow {metrics.computedCss.overflow}</div>
        <div>parent columns: {metrics.computedCss.parentColumnCount} / {metrics.computedCss.parentColumnFill}</div>
        <div className="mt-2 border-t border-white/20 pt-2 font-bold">widget → category</div>
        <div>target: w {String(metrics.widgetToCategoryTransition.widgetBlockExists)} · c {String(metrics.widgetToCategoryTransition.categoryBlockExists)} · divider {String(metrics.widgetToCategoryTransition.dividerExists)}</div>
        <div>visual: col {String(metrics.widgetToCategoryTransition.widgetVisualColumnIndex)} · idx {String(metrics.widgetToCategoryTransition.widgetVisualIndex)} → {String(metrics.widgetToCategoryTransition.categoryVisualIndex)} · next {String(metrics.widgetToCategoryTransition.widgetVisualNext)}</div>
        <div>gaps: widget→divider {String(metrics.widgetToCategoryTransition.widgetToDividerGap)} · divider→title {String(metrics.widgetToCategoryTransition.dividerToCategoryGap)} · title→item {String(metrics.widgetToCategoryTransition.categoryTitleToFirstItemGap)}</div>
        <div>ink: divider→ink {String(metrics.widgetToCategoryTransition.dividerToEstimatedInkGap)} · top leading {String(metrics.widgetToCategoryTransition.lineBoxTopLeading)} · ink top {String(metrics.widgetToCategoryTransition.estimatedInkTop)}</div>
        <div>title box: top {String(metrics.widgetToCategoryTransition.titleLineBoxTop)} · bottom {String(metrics.widgetToCategoryTransition.titleLineBoxBottom)} · h {String(metrics.widgetToCategoryTransition.titleLineBoxHeight)}</div>
        <div>title css: fs {String(metrics.widgetToCategoryTransition.titleFontSize)} · lh {String(metrics.widgetToCategoryTransition.titleLineHeight)} · weight {String(metrics.widgetToCategoryTransition.titleFontWeight)}</div>
        <div>semantic: {String(metrics.widgetToCategoryTransition.semanticGap)} · widget mb {String(metrics.widgetToCategoryTransition.widgetMarginBottom)} · divider mb {String(metrics.widgetToCategoryTransition.dividerMarginBottom)}</div>
        <div>category divider hidden: {String(metrics.widgetToCategoryTransition.dividerHiddenByColumnStart)} · display {String(metrics.widgetToCategoryTransition.dividerDisplay)}</div>
        <div>selector counts: {JSON.stringify(metrics.selectorCounts)}</div>
        <details className="mt-2">
          <summary className="cursor-pointer font-bold">parent chain</summary>
          <pre className="mt-1 whitespace-pre-wrap text-[10px] leading-4">{JSON.stringify(metrics.parentChain, null, 2)}</pre>
        </details>
        <details className="mt-2">
          <summary className="cursor-pointer font-bold">widget/category transition</summary>
          <pre className="mt-1 whitespace-pre-wrap text-[10px] leading-4">{JSON.stringify(metrics.widgetToCategoryTransition, null, 2)}</pre>
        </details>
      </div>
    </div>
  );
}


function CafeLanguageHoverControl({
  data,
  className = "",
  menuPlacement = "bottom",
  menuAlign = "right",
  iconOnly = false,
  showCurrentLocale = false,
}: {
  data: CafeDesignAProps;
  className?: string;
  menuPlacement?: "top" | "bottom";
  menuAlign?: "left" | "right";
  iconOnly?: boolean;
  showCurrentLocale?: boolean;
}) {
  const visibleLocaleCount = Array.from(new Set(data.enabledLocales)).length;
  if (visibleLocaleCount <= 1 && !iconOnly && !showCurrentLocale) return null;

  return (
    <div className={`menu-font-en relative shrink-0 text-right text-[#191c1b] ${className}`} data-template-language-control="">
      <div>
        <MenuLanguageSwitcher
          currentLocale={data.locale}
          enabledLocales={data.enabledLocales}
          compact
          triggerVariant="cafe"
          tone={isMochaForestSkin(data.templateSkin) ? "inverse" : "default"}
          scriptAwareLabels
          menuPlacement={menuPlacement}
          menuAlign={menuAlign}
          iconOnly={iconOnly}
          showCurrentLocale={showCurrentLocale}
        />
      </div>
    </div>
  );
}


function getCafeNoirMenuColumns(groups: MenuGroup[]) {
  if (groups.length <= 4) {
    return [
      groups.slice(0, 2),
      groups.slice(2, 3),
      groups.slice(3),
    ];
  }

  const columns: MenuGroup[][] = [[], [], []];
  groups.forEach((group, index) => {
    columns[index % columns.length].push(group);
  });
  return columns;
}


function getCafeNoirColumnBodyClassName(groupCount: number) {
  const baseClassName = "flex h-full min-h-0 flex-col overflow-visible lg:overflow-hidden";

  return groupCount > 1 ? `${baseClassName} justify-between gap-[clamp(1rem,2.35vh,1.8rem)]` : baseClassName;
}


function getCafeNoirGroupClassName() {
  return "break-inside-avoid";
}


function getCafeNoirItemListClassName() {
  return "space-y-[clamp(0.5rem,1.12vh,0.76rem)]";
}


const CAFE_NOIR_DESCRIPTION_TEXT_CLASS_NAME = "text-[10px] leading-relaxed";

const CAFE_NOIR_BRAND_RAIL_TEXT = "cold desserts & coffee";


function getCafeNoirTextFontClassName(value: string) {
  const hasLatinLikeText = /[A-Za-z0-9]/.test(value);
  const hasHangulText = /[가-힣]/.test(value);
  return hasLatinLikeText && !hasHangulText ? "menu-font-en" : "";
}


function getCafeNoirBrandDescription(site: PublicMenuTemplateProps["menuSite"]) {
  return site.brand_description?.trim() || CAFE_NOIR_BRAND_RAIL_TEXT;
}


function getCafeNoirSupportCopySizeClassName(value: string) {
  const length = Array.from(value.trim()).length;
  if (length > 42) {
    return "max-h-full text-[clamp(24px,3.55vh,34px)] leading-[0.9]";
  }
  if (length > 28) {
    return "max-h-full text-[clamp(34px,5.05vh,48px)] leading-[0.8]";
  }
  return "text-[clamp(42px,5.2vh,54px)] leading-[0.72]";
}


function getCafeNoirNoticeTexts(site: PublicMenuTemplateProps["menuSite"]) {
  return {
    intro:
      (hasMenuSiteSetting(site, "footer_notice_1") ? getMenuSiteSettingString(site, "footer_notice_1") : site.opening_hours?.trim()) ||
      "차분한 온도의 커피와 디저트를 전하는 미니멀 카페입니다.",
    address:
      (hasMenuSiteSetting(site, "footer_notice_2") ? getMenuSiteSettingString(site, "footer_notice_2") : site.restaurant_address?.trim()) ||
      "Address · 14, Artimenu-ro, Seoul",
    footer:
      (hasMenuSiteSetting(site, "footer_notice_3") ? getMenuSiteSettingString(site, "footer_notice_3") : site.restaurant_phone?.trim()) ||
      "QUIET SIPS. SOFT FINISH.",
  };
}


function getCafeNoirStoreTitle(site: PublicMenuTemplateProps["menuSite"]) {
  const restaurantName = site.restaurant_name?.trim() || site.name?.trim();
  return restaurantName || "NOIR CAFE";
}


function isCafeNoirStarterPlaceholderLogo(logoUrl: string | null | undefined) {
  return logoUrl?.trim() === "/placeholders/starter/logo.svg";
}


function CafeNoirMonogram({
  logoUrl,
  title,
  onLogoError,
  className = "",
  style,
}: {
  logoUrl: string | null;
  title: string;
  onLogoError: () => void;
  className?: string;
  style?: CSSProperties;
}) {
  if (logoUrl) {
    return (
      <div className={`flex items-start justify-start ${className}`} style={style} data-noir-logo-slot="">
        <img
          src={logoUrl}
          alt={`${title} 로고`}
          className="block"
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            maxWidth: "100%",
            maxHeight: "100%",
            objectFit: "contain",
            objectPosition: "left top",
          }}
          onError={onLogoError}
        />
      </div>
    );
  }

  return <div className={className} style={style} data-noir-logo-slot="" aria-hidden="true" />;
}


function CafeNoirA({ data }: { data: PublicMenuTemplateProps }) {
  const capabilities = getTemplateCapabilities(data.menuSite.template_key);
  const publicCapabilities = getMenuPublicCapabilities(data.publicServiceType);
  const customTypography = getCustomTypographySettings(data.menuSite.settings, data.menuSite.page_settings);
  const typographySettings = mergeTypographySettings(data.menuSite.template_key, customTypography);
  const koreanFontAssets = getKoreanFontLoadAssets(typographySettings.korean_font_key);
  const englishFontAssets = getEnglishFontLoadAssets(typographySettings.english_font_key);
  const typographyStyle = getTypographyCssVariables(typographySettings, data.menuSite.template_key, data.locale);
  const pageGroups = publicCapabilities.menuPages ? getVisibleMenuPageGroups(data) : [];
  const menuGroups = getFlatMenuGroups(pageGroups);
  const menuColumns = getCafeNoirMenuColumns(menuGroups);
  const storeTitle = getCafeNoirStoreTitle(data.menuSite);
  const supportCopy = getCafeNoirBrandDescription(data.menuSite);
  const supportCopySizeClassName = getCafeNoirSupportCopySizeClassName(supportCopy);
  const supportCopyFontClassName = getCafeNoirTextFontClassName(supportCopy);
  const notices = getCafeNoirNoticeTexts(data.menuSite);
  const introNoticeFontClassName = "menu-font-ko";
  const addressNoticeFontClassName = "menu-font-ko";
  const footerNoticeFontClassName = "menu-font-ko";
  const [logoFailed, setLogoFailed] = useState(false);
  const mobileBrandStackRef = useRef<HTMLDivElement>(null);
  const desktopStoreTitleRef = useRef<HTMLHeadingElement>(null);
  const [logoFitSize, setLogoFitSize] = useState({
    mobileHeight: 52,
    mobileWidth: 124,
    desktopHeight: 56,
    desktopWidth: 134,
  });
  const shouldShowLogo = shouldUseBrandLogo(data.menuSite, capabilities);
  const logoUrl = shouldShowLogo && !logoFailed && !isCafeNoirStarterPlaceholderLogo(data.menuSite.logo_url) ? data.menuSite.logo_url : null;

  useLayoutEffect(() => {
    const updateLogoFitSize = () => {
      const mobileRect = mobileBrandStackRef.current?.getBoundingClientRect();
      const desktopRect = desktopStoreTitleRef.current?.getBoundingClientRect();
      const nextMobileHeight = mobileRect ? Math.max(36, Math.round(mobileRect.height)) : 52;
      const nextDesktopHeight = desktopRect ? Math.max(42, Math.round(desktopRect.height)) : 56;
      const nextMobileWidth = mobileRect
        ? Math.max(nextMobileHeight, Math.min(Math.round(mobileRect.width), Math.round(nextMobileHeight * 2.4)))
        : 124;
      const nextDesktopWidth = desktopRect ? Math.max(nextDesktopHeight, Math.min(142, Math.round(nextDesktopHeight * 2.4))) : 134;

      setLogoFitSize((current) => {
        if (
          current.mobileHeight === nextMobileHeight &&
          current.mobileWidth === nextMobileWidth &&
          current.desktopHeight === nextDesktopHeight &&
          current.desktopWidth === nextDesktopWidth
        ) {
          return current;
        }

        return {
          mobileHeight: nextMobileHeight,
          mobileWidth: nextMobileWidth,
          desktopHeight: nextDesktopHeight,
          desktopWidth: nextDesktopWidth,
        };
      });
    };

    updateLogoFitSize();

    const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateLogoFitSize);
    if (resizeObserver) {
      if (mobileBrandStackRef.current) resizeObserver.observe(mobileBrandStackRef.current);
      if (desktopStoreTitleRef.current) resizeObserver.observe(desktopStoreTitleRef.current);
    }
    window.addEventListener("resize", updateLogoFitSize);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", updateLogoFitSize);
    };
  }, [storeTitle, supportCopy]);

  return (
    <>
      <KoreanFontAssets assets={[koreanFontAssets, englishFontAssets, ...getHanFontLoadAssets(typographySettings, data.locale)]} />
      <main
        className="menu-typography menu-font-ko min-h-screen overflow-x-hidden bg-[#f9f9f6] text-[#111111] lg:h-[100dvh] lg:overflow-hidden"
        style={{ ...typographyStyle, backgroundColor: "#f9f9f6", "--noir-top-band-height": "clamp(56px,7vh,76px)" } as CSSProperties}
      >
        <div className="group/cafe-board relative mx-auto w-full max-w-none px-4 py-5 sm:px-7 sm:py-7 md:px-10 lg:h-full lg:p-[clamp(32px,4.2vmin,68px)] lg:pl-[clamp(26px,3.45vmin,56px)]">
          <CafeLanguageHoverControl data={data} className="absolute right-4 top-4 z-20 sm:right-7 sm:top-7 lg:right-[clamp(32px,4.2vmin,68px)] lg:top-[clamp(32px,4.2vmin,68px)]" />

          <section className="grid min-h-0 grid-cols-1 gap-6 bg-[#f9f9f6] lg:h-full lg:grid-cols-[minmax(328px,1.06fr)_minmax(0,3.08fr)] lg:gap-[clamp(28px,2.8vw,46px)]">
            <aside className="relative min-h-0 overflow-visible border-b border-[#d8d8d2] pb-5 lg:border-b-0 lg:pb-0 lg:pl-[clamp(18px,1.7vmin,26px)] lg:pr-[clamp(10px,1.35vmin,20px)]">
              <div className="flex items-center justify-between gap-4 lg:hidden">
                <CafeNoirMonogram
                  logoUrl={logoUrl}
                  title={storeTitle}
                  onLogoError={() => setLogoFailed(true)}
                  className="shrink-0"
                  style={{
                    width: `${logoFitSize.mobileWidth}px`,
                    height: `${logoFitSize.mobileHeight}px`,
                    maxWidth: `${logoFitSize.mobileWidth}px`,
                    maxHeight: `${logoFitSize.mobileHeight}px`,
                  }}
                />
                <div ref={mobileBrandStackRef} className="flex min-w-0 flex-col justify-center text-right" data-noir-mobile-brand-stack="">
                  <p className="menu-font-en text-[34px] font-semibold uppercase leading-[0.92] tracking-normal" data-noir-mobile-store-title="">{storeTitle}</p>
                  <p className={`${supportCopyFontClassName} mt-2 break-keep text-[11px] leading-relaxed text-[#4b4b48]`} data-noir-mobile-store-description="">{supportCopy}</p>
                </div>
              </div>

              <div className="hidden h-full min-h-0 overflow-hidden lg:grid lg:grid-rows-[var(--noir-top-band-height)_minmax(0,1fr)]">
                <div className="menu-font-en relative min-h-0 overflow-visible">
                  <CafeNoirMonogram
                    logoUrl={logoUrl}
                    title={storeTitle}
                    onLogoError={() => setLogoFailed(true)}
                    className="absolute left-0 top-0 h-full max-h-full w-[clamp(104px,14vh,142px)]"
                    style={{
                      width: `${logoFitSize.desktopWidth}px`,
                      height: `${logoFitSize.desktopHeight}px`,
                      maxWidth: `${logoFitSize.desktopWidth}px`,
                      maxHeight: `${logoFitSize.desktopHeight}px`,
                    }}
                  />
                  <span className="menu-font-en absolute right-0 top-1 text-right text-[10px] font-medium uppercase leading-tight tracking-[0.08em] text-[#4b4b48]">
                    Bitter cacao
                    <br />
                    Quiet butter
                    <br />
                    Soft finish
                  </span>
                </div>

                <div className="relative flex min-h-0 flex-1 items-stretch pb-[clamp(5px,0.9vh,10px)] pl-[clamp(3px,0.5vw,8px)] pr-[clamp(48px,4.25vw,70px)] pt-[clamp(10px,1.5vh,16px)]">
                  <div className="flex min-h-0 items-end gap-[clamp(30px,2.45vw,46px)]">
                    <p
                      className="menu-font-en relative max-h-full text-[clamp(150px,26.6vh,244px)] font-light uppercase leading-[0.56] tracking-normal text-[#111111]"
                      style={{
                        left: "clamp(10px,0.85vw,18px)",
                        writingMode: "vertical-rl",
                        transform: "rotate(180deg)",
                      } as CSSProperties}
                      data-noir-menu-lettering=""
                    >
                      MENU
                    </p>
                    <div className="relative h-full max-h-full w-[clamp(74px,6.8vw,106px)] shrink-0 overflow-visible">
                      <p
                        className={`${supportCopyFontClassName} ${supportCopySizeClassName} absolute bottom-0 left-[50%] w-[clamp(450px,54vh,590px)] origin-bottom-left whitespace-nowrap break-keep font-light tracking-normal text-[#202020]`}
                        style={{ transform: "rotate(-90deg)" } as CSSProperties}
                        data-noir-brand-rail=""
                      >
                        {supportCopy}
                      </p>
                    </div>
                  </div>
                  <div className="menu-font-en absolute bottom-[clamp(8px,1.2vh,14px)] right-0 top-[clamp(10px,1.5vh,16px)] flex flex-col items-end justify-between text-right uppercase tracking-[0.08em] text-[#5d5d58]">
                    <p className={CAFE_NOIR_DESCRIPTION_TEXT_CLASS_NAME} style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" } as CSSProperties}>House brew line</p>
                    <p className={CAFE_NOIR_DESCRIPTION_TEXT_CLASS_NAME} style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" } as CSSProperties}>Daily sweet selection</p>
                    <p className={CAFE_NOIR_DESCRIPTION_TEXT_CLASS_NAME} style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" } as CSSProperties}>02 730 0000</p>
                  </div>
                </div>
              </div>
            </aside>

            {menuGroups.length === 0 ? (
              <section>
                <EmptyState>표시할 메뉴 페이지, 카테고리 또는 아이템이 없습니다.</EmptyState>
              </section>
            ) : (
              <section className="min-h-0 overflow-visible lg:flex lg:h-full lg:flex-col lg:overflow-hidden">
                <div className="hidden min-h-0 shrink-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.12fr)] gap-[clamp(28px,2.8vw,46px)] lg:mb-[clamp(14px,1.9vh,21px)] lg:grid lg:h-[var(--noir-top-band-height)] lg:items-start">
	                  <p className={`${introNoticeFontClassName} max-w-[16rem] text-[10px] font-medium leading-relaxed text-[#5b5b55]`}>
	                    {notices.intro}
	                  </p>
	                  <p className={`${addressNoticeFontClassName} max-w-[16rem] text-[10px] font-medium leading-relaxed text-[#5b5b55]`}>{notices.address}</p>
                  <h1 ref={desktopStoreTitleRef} className="menu-font-en w-full whitespace-nowrap text-right text-[clamp(31px,3.05vw,44px)] font-semibold uppercase leading-[0.9] tracking-normal text-[#101010] xl:text-[clamp(45px,3.5vw,54px)] 2xl:text-[clamp(54px,3.9vw,62px)]">
                    {storeTitle}
                  </h1>
                </div>

                <div className="grid min-h-0 grid-cols-1 gap-6 overflow-visible lg:flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.12fr)] lg:gap-[clamp(28px,2.8vw,46px)] lg:overflow-hidden">
                  {menuColumns.map((columnGroups) => (
                    <section key={`noir-column-${columnGroups.map((group) => group.category.id).join("-")}`} className="flex min-h-0 flex-col overflow-visible border-b border-[#deded8] pb-5 last:border-b-0 lg:h-full lg:overflow-hidden lg:border-b-0 lg:pb-0">
                      <div className={getCafeNoirColumnBodyClassName(columnGroups.length)}>
                        {columnGroups.map((group, groupIndex) => {
                          const categoryNumber = String(menuGroups.findIndex((candidate) => candidate.category.id === group.category.id) + 1).padStart(2, "0");
                          const hasMobileGroupDivider = groupIndex > 0;
                          return (
                            <section
                              key={group.category.id}
                              className={`${getCafeNoirGroupClassName()} ${hasMobileGroupDivider ? "border-t border-[#deded8] pt-5 lg:border-t-0 lg:pt-0" : ""}`}
                            >
                              <div className="mb-[clamp(0.52rem,1.05vh,0.72rem)] flex items-baseline gap-2 pb-0">
                                <h2 className="menu-font-en text-[clamp(18px,2.15vh,21px)] font-black uppercase tracking-[0.025em] text-[#111111]">
                                  {categoryNumber} - {group.category.name}
                                </h2>
                              </div>
                              <ul className={getCafeNoirItemListClassName()}>
                                {group.items.map((item) => {
                                  const price =
                                    item.price_visible === false
                                      ? null
                                      : getItemPriceDisplay(item, data.priceOptions, capabilities, {
                                          showOptionLabel: false,
                                          dedupeSamePrices: true,
                                        });
                                  const metaText = getMenuItemMetaText(item, data.locale);
                                  const isSoldOut = item.is_sold_out === true;
                                  const badgeLabel = isSoldOut ? getCafeASoldOutLabel(data.locale) : getMenuItemBadgeLabel(item, data.locale);

                                  return (
                                    <li
                                      key={item.id}
                                      className={isSoldOut ? "text-[#76766f]" : "text-[#161616]"}
                                      data-cafe-a-sold-out={isSoldOut ? "true" : undefined}
                                    >
                                      <div className="flex min-w-0 items-baseline gap-2">
                                        <div className="flex min-w-0 max-w-[72%] flex-wrap items-baseline gap-x-2 gap-y-1">
                                          <p className="menu-font-en min-w-0 max-w-full whitespace-normal break-words text-[clamp(15px,1.68vh,16px)] font-semibold leading-tight tracking-[-0.002em]">{item.name}</p>
                                          {badgeLabel && (
                                            <span className={`menu-font-en shrink-0 rounded-full border px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.08em] ${isSoldOut ? "border-[#8a8a82] text-[#676760]" : "border-[#1f1f1f]"}`}>
                                              {badgeLabel}
                                            </span>
                                          )}
                                        </div>
                                        {price && (
                                          <span
                                            className="mb-[4px] h-px min-w-4 flex-1 opacity-80"
                                            style={{
                                              backgroundImage: "radial-gradient(circle, #8a8a82 1px, transparent 1.35px)",
                                              backgroundPosition: "left center",
                                              backgroundRepeat: "repeat-x",
                                              backgroundSize: "7px 1px",
                                            }}
                                            aria-hidden="true"
                                          />
                                        )}
                                        {price && <p className="menu-font-en shrink-0 pt-[1px] text-right text-[clamp(14px,1.58vh,15px)] font-medium tabular-nums tracking-[-0.002em]">{price}</p>}
                                        <MenuOrderAddButton itemId={item.id} itemName={item.name} className="ml-1" />
                                      </div>
                                      {metaText && <p className="menu-font-en mt-0.5 text-[10px] uppercase tracking-[0.08em] text-[#76766f]">{metaText}</p>}
                                      {item.description && <p className={`mt-0.5 truncate text-[#676760] ${CAFE_NOIR_DESCRIPTION_TEXT_CLASS_NAME}`}>{item.description}</p>}
                                    </li>
                                  );
                                })}
                              </ul>
                            </section>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>

	                <p className={`${footerNoticeFontClassName} hidden shrink-0 pt-[clamp(6px,1vh,10px)] text-right uppercase tracking-[0.08em] text-[#686862] lg:block ${CAFE_NOIR_DESCRIPTION_TEXT_CLASS_NAME}`}>
	                  {notices.footer}
	                </p>
              </section>
            )}
          </section>
        </div>
      </main>
    </>
  );
}


/** Photo overlays and plain identities resolve ink against their own surface. */
function panelIdentityStyle(data: PublicMenuTemplateProps, photo: boolean, plainSurface: string): CSSProperties {
  const typography = mergeTypographySettings(data.menuSite.template_key, getCustomTypographySettings(data.menuSite.settings, data.menuSite.page_settings));
  const colors = resolvedMenuTextColors(data.pageSettings);
  const surface = photo ? "#33221E" : plainSurface;
  const brand = resolvePanelTextInk(colors.brand ?? typography.typography_roles.brand.color, typography.typography_roles.category.color, surface);
  const description = resolvePanelTextInk(colors.representative ?? brand, brand, surface);
  return {
    "--menu-role-brand-color": brand, "--menu-design-brand-ink": brand, "--menu-text-brand": brand,
    "--menu-role-supporting-color": description, "--menu-text-representative": description,
    "--cafe-a-language-trigger-ink": brand, "--cafe-a-call-ink": brand,
  } as CSSProperties;
}

/** Neutral corner identity shares its photo composition on every device. */
export function CafeAUpperLeftIntro({ data, density = "default", mobileReading = false }: { data: PublicMenuTemplateProps; density?: MenuLayoutDensity; mobileReading?: boolean }) {
  const capabilities = getTemplateCapabilities(data.menuSite.template_key);
  const call = useOnePageCallActions();
  const device = mobileReading ? "mobile" : data.previewDevice ?? "pc";
  const showCover = data.pageSettings.menu_cover_enabled !== false && isMenuCoverVisibleOnDevice(data.pageSettings, device);
  const slides = showCover ? getFeaturedHeroSlides(data, capabilities) : [];
  const languageControl = mobileReading
    ? <CafeLanguageHoverControl data={data} iconOnly menuAlign="left" />
    : <CafeLanguageHoverControl data={data} showCurrentLocale menuAlign="right" />;
  const controls = <div className={upperLeftStyles.controls} data-corner-controls>
    {mobileReading && call.enabled ? <OnePageMobileCallBar languageControl={languageControl} /> : languageControl}
  </div>;
  const identity = <div className={upperLeftStyles.identity} data-representative-copy data-corner-identity>
    <StoreIdentity data={data} capabilities={capabilities} titleClassName="cafe-a-store-title cafe-a-panel-brand" logoClassName="cafe-a-store-logo" mobileAutoFit={mobileReading} layoutShell="brand_panel_flow" />
    {(data.menuSite.brand_description || data.menuSite.description) && <p data-menu-store-description className="cafe-a-description-text cafe-a-menu-description cafe-a-store-description"><ScriptAwareText text={data.menuSite.brand_description || data.menuSite.description || ""} /></p>}
  </div>;
  return <div className={upperLeftStyles.intro} data-upper-left-intro data-photo={slides.length ? "true" : "false"} data-carousel={slides.length > 1 ? "true" : undefined} data-mobile-call={mobileReading && call.enabled ? "true" : undefined}
    style={panelIdentityStyle(data, Boolean(slides.length), getResolvedBackgroundColor(data.menuSite.template_key, data.pageSettings))}>
    {slides.length ? <CoverHero data={data} featuredSlides={slides} capabilities={capabilities} density={density}
      customBadgeStyles={getCustomBadgeStyles(data.menuSite.settings, data.menuSite.page_settings)}
      priceDisplayMode={getPriceDisplayModeFromSettings(data.menuSite.settings, data.menuSite.template_key)} identity={<>{controls}{identity}</>} /> : <>{controls}{identity}</>}
  </div>;
}

function PanelFlowIntro({ data, density, mobileReading = false }: { data: PublicMenuTemplateProps; density: MenuLayoutDensity; mobileReading?: boolean }) {
  const capabilities = getTemplateCapabilities(data.menuSite.template_key);
  const call = useOnePageCallActions();
  const controls = <div className="cafe-a-panel-controls" data-cafe-a-panel-controls="">
    {mobileReading && call.enabled ? <OnePageMobileCallBar languageControl={<CafeLanguageHoverControl data={data} iconOnly menuAlign="left" />} /> : <CafeLanguageHoverControl data={data} />}
  </div>;
  const showCover = data.pageSettings.menu_cover_enabled !== false && isMenuCoverVisibleOnDevice(data.pageSettings, mobileReading ? "mobile" : data.previewDevice ?? "pc");
  const slides = showCover ? getFeaturedHeroSlides(data, capabilities) : [];
  const identity = <div className="cafe-a-panel-identity" data-representative-copy>
    <StoreIdentity data={data} capabilities={capabilities} titleClassName="cafe-a-store-title cafe-a-panel-brand" logoClassName="cafe-a-store-logo" mobileAutoFit={mobileReading} />
    {(data.menuSite.brand_description || data.menuSite.description) && <p data-menu-store-description className="cafe-a-description-text cafe-a-menu-description cafe-a-store-description"><ScriptAwareText text={data.menuSite.brand_description || data.menuSite.description || ""} /></p>}
  </div>;
  const identityStyle = panelIdentityStyle(data, Boolean(slides.length), getMenuDesignBackgrounds(data.menuSite.template_key, data.pageSettings).auxiliary ?? "#FFFFFF");
  if (!slides.length) return <div className="cafe-a-panel-plain-intro" style={identityStyle}>{controls}{identity}</div>;
  return <div className="cafe-a-panel-intro" style={{ ...identityStyle, "--panel-featured-ratio": (mobileReading ? PANEL_MOBILE_FEATURED_IMAGE : PANEL_FEATURED_IMAGE).cssRatio } as CSSProperties}>
    <CoverHero data={data} featuredSlides={slides} capabilities={capabilities} density={density}
      customBadgeStyles={getCustomBadgeStyles(data.menuSite.settings, data.menuSite.page_settings)}
      priceDisplayMode={getPriceDisplayModeFromSettings(data.menuSite.settings, data.menuSite.template_key)} identity={<>{controls}{identity}</>} />
  </div>;
}


function HeaderBlock({
  data,
  density,
  className = "",
  mobileReading = false,
  templateSkin,
}: {
  data: PublicMenuTemplateProps;
  density: MenuLayoutDensity;
  className?: string;
  mobileReading?: boolean;
  templateSkin?: CafeDesignASkin;
}) {
  const call = useOnePageCallActions();
  const capabilities = getTemplateCapabilities(data.menuSite.template_key);
  const description = data.menuSite.brand_description || data.menuSite.description;
  const descriptionSizeClassName = getMenuDescriptionSizeClassName(density);
  const descriptionClassName = `cafe-a-description-text cafe-a-menu-description cafe-a-menu-description-wrap cafe-a-store-description mt-2 break-keep text-[#3f4945] ${descriptionSizeClassName}`;
  const hasLanguageSwitcher = Array.from(new Set(data.enabledLocales)).length > 1;

  return (
    <header className={`w-full shrink-0 px-[var(--cafe-a-page-inline)] pt-[var(--cafe-a-page-block-start)] pb-0 lg:border-b lg:border-[#191c1b] lg:px-[var(--board-padding)] lg:py-[var(--board-padding)] ${className}`}>
      {hasLanguageSwitcher || call.enabled ? (
        <div className={`cafe-a-mobile-language-row ${isRoundFocusSkin(templateSkin) ? "cafe-a-corner-language-row" : ""}`} data-cafe-a-mobile-language-row="">
          {call.enabled ? <OnePageMobileCallBar languageControl={<CafeLanguageHoverControl data={data} iconOnly menuAlign={isRoundFocusSkin(templateSkin) ? "left" : "right"} />} /> : <CafeLanguageHoverControl data={data} className="cursor-default" menuAlign={isRoundFocusSkin(templateSkin) ? "left" : "right"} />}
        </div>
      ) : null}
      <div className="cafe-a-mobile-header-copy flex min-w-0 items-start gap-[clamp(16px,2vw,32px)]">
        <div className="min-w-0 max-w-5xl" data-representative-copy>
          <StoreIdentity
            data={data}
            capabilities={capabilities}
            titleClassName="cafe-a-store-title break-words font-black uppercase leading-[1.02] text-[#191c1b] lg:text-[clamp(42px,5.2vh,52px)]"
            logoClassName="max-h-[72px] max-w-[220px] object-contain"
            mobileAutoFit={mobileReading}
          />
          {description && (
            <p className={descriptionClassName} data-cafe-a-store-description="" data-menu-store-description>
              <ScriptAwareText text={description} />
            </p>
          )}
        </div>
      </div>
    </header>
  );
}


function DesktopToplineInformationHeader({
  data,
  capabilities,
  density,
  leftLogo = false,
  languageControl,
}: {
  data: CafeDesignAProps;
  capabilities: TemplateCapabilities;
  density: MenuLayoutDensity;
  leftLogo?: boolean;
  languageControl?: ReactNode;
}) {
  const description = data.menuSite.brand_description || data.menuSite.description;
  const infoRows = getCafeAFooterInfo(data, capabilities);
  const descriptionSizeClassName = getMenuDescriptionSizeClassName(density);

  return (
    <section
      className={`cafe-a-topline-info-header hidden min-w-0 lg:grid ${headerInformationStyles.header}`}
      data-cafe-a-topline-info-header=""
      data-basic-header-align={leftLogo ? "left" : undefined}
      data-menu-header-shared-rows={leftLogo ? undefined : "true"}
    >
      {!leftLogo ? <div className={`cafe-a-topline-description-panel min-w-0 ${headerInformationStyles.description}`} data-cafe-a-topline-description-panel="">
        {description ? <MenuClampedCopy text={description} className={`cafe-a-description-text cafe-a-menu-description cafe-a-topline-description whitespace-pre-line break-keep text-[#3f4945] ${descriptionSizeClassName}`} /> : null}
      </div> : null}
      <div className={`cafe-a-topline-brand-identity min-w-0 ${headerInformationStyles.identity}`} data-cafe-a-topline-brand-identity="">
        <StoreIdentity
          data={data}
          capabilities={capabilities}
          titleClassName="cafe-a-store-title cafe-a-topline-title break-words text-center font-black uppercase leading-[0.96] text-[#191c1b]"
          logoClassName="max-h-[78px] max-w-[240px] object-contain"
          layoutShell="brand_top_band"
        />
      </div>

      <div className={`cafe-a-topline-info-stack ${headerInformationStyles.stack}`} data-menu-header-info-stack>
        {leftLogo ? languageControl : <div className={headerInformationStyles.tools}>{languageControl}</div>}
        {leftLogo && description ? <MenuClampedCopy text={description} className={`cafe-a-description-text cafe-a-menu-description cafe-a-topline-description whitespace-pre-line break-keep ${descriptionSizeClassName}`} /> : null}
        {!leftLogo && infoRows.length ? <MenuClampedCopy text={infoRows.join("\n")} className={`cafe-a-description-text cafe-a-menu-description cafe-a-topline-notices cafe-a-topline-notice-text whitespace-pre-line break-keep text-[#3f4945] ${descriptionSizeClassName}`} /> : null}
      </div>
    </section>
  );
}


function SundayLineDesktopLanguageDock({ data }: { data: CafeDesignAProps }) {
  const visibleLocaleCount = Array.from(new Set(data.enabledLocales)).length;
  if (visibleLocaleCount <= 1) return null;

  return (
    <div
      className="cafe-a-footer-info cafe-a-footer-info-anchor cafe-a-sunday-language-dock hidden lg:block"
      data-cafe-a-footer-info=""
      data-cafe-a-footer-placement="desktop"
      data-cafe-a-sunday-language-dock=""
    >
      <CafeLanguageHoverControl data={data} menuPlacement="top" />
    </div>
  );
}


function SundayLineMobileNotices({
  data,
  capabilities,
  density,
  mobileReading = false,
}: {
  data: CafeDesignAProps;
  capabilities: TemplateCapabilities;
  density: MenuLayoutDensity;
  mobileReading?: boolean;
}) {
  const infoRows = getCafeAFooterInfo(data, capabilities);
  const descriptionSizeClassName = getMenuDescriptionSizeClassName(density);
  if (infoRows.length === 0) return null;

  return (
    <aside className="cafe-a-topline-mobile-notices px-[var(--cafe-a-page-inline)] pt-[var(--cafe-a-copy-block-gap)] text-left text-[#3f4945] md:hidden" data-cafe-a-topline-mobile-notices="">
      {mobileReading ? <MobileNoticeList rows={infoRows} density={density} /> : <p className={`cafe-a-description-text cafe-a-menu-description cafe-a-menu-description-wrap whitespace-pre-line break-keep ${descriptionSizeClassName}`}>
        <ScriptAwareText text={infoRows.join("\n")} />
      </p>}
    </aside>
  );
}


function DesktopToplineFeaturedSlot({
  data,
  featuredSlides,
  capabilities,
  density,
  customBadgeStyles,
  priceDisplayMode,
}: {
  data: CafeDesignAProps;
  featuredSlides: CafeDesignAFeaturedHeroSlide[];
  capabilities: TemplateCapabilities;
  density: MenuLayoutDensity;
  customBadgeStyles: unknown;
  priceDisplayMode: CafeDesignAPriceDisplayMode;
}) {
  return (
    <div className="cafe-a-topline-featured-slot hidden min-w-0 lg:block" data-cafe-a-topline-featured-slot="">
      <CoverHero
        data={data}
        featuredSlides={featuredSlides}
        capabilities={capabilities}
        density={density}
        customBadgeStyles={customBadgeStyles}
        priceDisplayMode={priceDisplayMode}
        desktopClassName="cafe-a-topline-cover-hero"
      />
    </div>
  );
}


export function CafeATypographyFontAssets({ typographySettings }: { typographySettings: TypographySettings }) {
  const layout = useDefaultDesignLayout();
  const timeSaleAsset = layout?.startsWith("basic-") ? getBasicTimeSaleFont(typographySettings.korean_font_key).asset : null;
  const hanFontAssets = getHanFontLoadAssets(typographySettings, useMenuLocale());
  const koreanFontAssets = getKoreanFontLoadAssets(typographySettings.korean_font_key);
  const englishFontAssets = getEnglishFontLoadAssets(typographySettings.english_font_key);
  const noticeFontAssets = getKoreanFontLoadAssets("pretendard");
  const roleFontAssets = getTypographyRoleFontLoadAssets(typographySettings.typography_roles);

  return <>
    <KoreanFontAssets assets={[koreanFontAssets, englishFontAssets, noticeFontAssets, ...roleFontAssets, ...hanFontAssets]} />
    {timeSaleAsset ? <KoreanFontAssets assets={timeSaleAsset} /> : null}
  </>;
}


function DesktopFixedRail({
  data,
  children,
  density,
  variant = "brand_left_rail",
  mochaColumnCount,
  hideLanguageControl = false,
}: {
  data: CafeDesignAProps;
  children: ReactNode;
  density: MenuLayoutDensity;
  variant?: OnePageLayoutShell;
  mochaColumnCount?: number;
  hideLanguageControl?: boolean;
}) {
  const capabilities = getTemplateCapabilities(data.menuSite.template_key);
  const site = data.menuSite;
  const description = site.brand_description || site.description;
  const isCenterColumn = variant === "brand_center_column";
  const isAubeCoffee = data.menuSite.template_key === "cafe_design_a";
  const descriptionSizeClassName = getMenuDescriptionSizeClassName(density);
  const mochaPanelAttributes = isMochaForestSkin(data.templateSkin)
    ? getMochaForestPanelAttributes("brown", 0, Math.max(1, mochaColumnCount ?? 1))
    : {};

  return (
    <aside className="cafe-a-fixed-rail hidden min-w-0 lg:flex lg:flex-col" data-cafe-a-brand-panel={variant} {...mochaPanelAttributes}>
      <div className="cafe-a-fixed-rail-copy min-w-0" data-representative-copy>
        <div className="cafe-a-rail-heading flex min-w-0 flex-col items-stretch gap-[clamp(0.5rem,1.1vmin,0.875rem)]" data-menu-brand-heading>
          {!isCenterColumn && !isAubeCoffee ? (
            <div
              className="cafe-a-rail-language-row flex min-w-0 justify-end"
              data-cafe-a-rail-language-row=""
            >
              <CafeLanguageHoverControl data={data} />
            </div>
          ) : null}
          <StoreIdentity
            data={data}
            capabilities={capabilities}
            titleClassName="cafe-a-store-title cafe-a-rail-title break-words font-black uppercase leading-[0.96] text-[#191c1b]"
            logoClassName="max-h-[84px] max-w-[210px] object-contain"
          />
        </div>
        {description && (
          <p className={`cafe-a-description-text cafe-a-menu-description cafe-a-menu-description-wrap cafe-a-rail-description mt-3 break-keep text-[#3f4945] ${descriptionSizeClassName}`} data-cafe-a-store-description="" data-menu-store-description>
            <ScriptAwareText text={description} />
          </p>
        )}
        {!isCenterColumn && isAubeCoffee ? (
          <div className="cafe-a-rail-language-row cafe-a-rail-language-row-after-description mt-3 flex min-w-0 justify-start" data-cafe-a-rail-language-row="">
            <CafeLanguageHoverControl data={data} menuAlign="left" />
          </div>
        ) : null}
      </div>
      {isCenterColumn ? (
        <div className="cafe-a-round-focus-lower-cluster min-w-0" data-cafe-a-round-focus-lower-cluster="">
          {children ? (
            <div className="cafe-a-round-focus-featured-stack min-w-0" data-cafe-a-round-focus-featured-stack="">
              {children}
            </div>
          ) : null}
          <div className="cafe-a-round-focus-footer-cluster" data-cafe-a-round-focus-footer-cluster="">
            {!hideLanguageControl ? <CafeLanguageHoverControl
              data={data}
              className="cafe-a-round-focus-language-control"
              menuPlacement="top"
              menuAlign="left"
            /> : null}
          </div>
        </div>
      ) : (
        children
      )}
    </aside>
  );
}


function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="border border-dashed border-[#bfc9c4] bg-white p-8 text-sm font-bold leading-relaxed text-[#707975]">
      {children}
    </div>
  );
}


function MenuCategoryContentBlock({
  block,
  density,
  data,
  capabilities,
  customBadgeStyles,
  itemStackSpacing,
  timeSaleByItemId,
  priceDisplayMode,
  onOpenImage,
  suppressDesktopColumnStartDivider,
  visualNextBlockType,
  balancedSourceOrder,
}: {
  block: CafeDesignACategoryContentBlock;
  density: MenuLayoutDensity;
  data: PublicMenuTemplateProps;
  capabilities: TemplateCapabilities;
  customBadgeStyles: unknown;
  itemStackSpacing: string;
  timeSaleByItemId: Map<string, CafeDesignATimeSaleMatch>;
  priceDisplayMode: CafeDesignAPriceDisplayMode;
  onOpenImage?: (preview: CafeMenuImagePreview, trigger: HTMLElement) => void;
  suppressDesktopColumnStartDivider?: boolean;
  visualNextBlockType?: CafeDesignAContentBlockType | null;
  balancedSourceOrder?: number;
}) {
  const groupKey = block.key;
  const initialNowMs = useCafeATimeSaleInitialNowMs();
  const priceRailColumns = getCategoryPriceRailColumns({
    category: block.category,
    items: block.items,
    timeSaleByItemId,
    templateKey: data.menuSite.template_key,
    priceDisplayMode,
    nowMs: initialNowMs,
  });
  const balancedAttributes =
    balancedSourceOrder == null
      ? {}
      : {
          "data-cafe-a-balanced-atomic-block": "",
          "data-cafe-a-balanced-block-type": "category",
          "data-cafe-a-balanced-block-id": groupKey,
          "data-cafe-a-balanced-category-block": groupKey,
          "data-cafe-a-balanced-source-order": balancedSourceOrder,
          "data-cafe-a-category-affinity": usesOnePageProportionFitPolicy(data.menuSite.template_key, data.previewDevice, data.pagePresentation) ? inferOnePageCategoryAffinity(block.category.name, block.items.map((item) => item.name)) : undefined,
          "data-cafe-a-category-rank": getConventionalCategoryRank(block.category.name),
          "data-cafe-a-order-boundary": block.page.id,
          "data-balanced-estimated-height": estimateContentBlockHeight(block, data, capabilities).toFixed(2),
        };

  return (
    <section
      key={groupKey}
      className={`${getCategoryBlockClassName()} ${itemStackSpacing}`}
      data-cafe-a-category-block=""
      data-cafe-a-block-type="category"
      data-cafe-a-category-divider-before={block.showDividerBeforeCategory ? "true" : undefined}
      data-cafe-a-category-divider-desktop-suppressed={suppressDesktopColumnStartDivider ? "true" : undefined}
      data-cafe-a-previous-block-type={block.previousVisibleBlockType ?? undefined}
      data-cafe-a-next-block-type={block.nextVisibleBlockType ?? undefined}
      data-cafe-a-visual-next-block-type={visualNextBlockType ?? undefined}
      {...balancedAttributes}
    >
      {block.showDividerBeforeCategory ? (
        <div
          className="cafe-a-menu-category-top-divider"
          aria-hidden="true"
          data-cafe-a-category-divider=""
          data-cafe-a-category-divider-position="before"
        />
      ) : null}
      <CategoryTitle category={block.category} density={density} priceRailColumns={priceRailColumns} />
      <div className="cafe-a-category-items">
        {block.items.map((item) => (
          <div key={item.id} className={`cafe-a-menu-item-stack break-inside-avoid ${itemStackSpacing}`} data-cafe-a-item-stack="">
            <MenuItemRow
              item={item}
              category={block.category}
              priceOptions={data.priceOptions}
              traits={getItemTraits(data.traits, item.id)}
              capabilities={capabilities}
              density={density}
              templateKey={data.menuSite.template_key}
              timeSale={timeSaleByItemId.get(item.id)}
              customBadgeStyles={customBadgeStyles}
              locale={data.locale}
              priceDisplayMode={priceDisplayMode}
              priceRailColumns={priceRailColumns}
              previewDevice={data.previewDevice}
              pagePresentation={data.pagePresentation}
              onOpenImage={onOpenImage}
            />
          </div>
        ))}
      </div>
    </section>
  );
}


function MenuWidgetContentBlock({
  block,
  data,
  capabilities,
  itemStackSpacing,
  visualNextBlockType,
  balancedSourceOrder,
}: {
  block: CafeDesignAWidgetContentBlock;
  data: PublicMenuTemplateProps;
  capabilities: TemplateCapabilities;
  itemStackSpacing: string;
  visualNextBlockType?: CafeDesignAContentBlockType | null;
  balancedSourceOrder?: number;
}) {
  const balancedAttributes =
    balancedSourceOrder == null
      ? {}
      : {
          "data-cafe-a-balanced-atomic-block": "",
          "data-cafe-a-balanced-block-type": "widget",
          "data-cafe-a-balanced-block-id": block.key,
          "data-cafe-a-balanced-source-order": balancedSourceOrder,
          "data-balanced-estimated-height": estimateContentBlockHeight(block, data, capabilities).toFixed(2),
        };

  return (
    <section
      key={block.key}
      className={`cafe-a-menu-widget-block min-w-0 break-inside-avoid ${itemStackSpacing}`}
      data-cafe-a-menu-widget-block=""
      data-cafe-a-block-type="widget"
      data-cafe-a-previous-block-type={block.previousVisibleBlockType ?? undefined}
      data-cafe-a-next-block-type={block.nextVisibleBlockType ?? undefined}
      data-cafe-a-visual-next-block-type={visualNextBlockType ?? undefined}
      data-cafe-a-widget-placement="flow"
      {...balancedAttributes}
    >
      <CafeAWidgetBlock widget={block.widget} />
    </section>
  );
}


function MenuContentBlock({
  block,
  density,
  data,
  capabilities,
  customBadgeStyles,
  itemStackSpacing,
  timeSaleByItemId,
  priceDisplayMode,
  onOpenImage,
  suppressDesktopColumnStartDivider,
  visualNextBlockType,
  balancedSourceOrder,
}: {
  block: CafeDesignAContentBlock;
  density: MenuLayoutDensity;
  data: PublicMenuTemplateProps;
  capabilities: TemplateCapabilities;
  customBadgeStyles: unknown;
  itemStackSpacing: string;
  timeSaleByItemId: Map<string, CafeDesignATimeSaleMatch>;
  priceDisplayMode: CafeDesignAPriceDisplayMode;
  onOpenImage?: (preview: CafeMenuImagePreview, trigger: HTMLElement) => void;
  suppressDesktopColumnStartDivider?: boolean;
  visualNextBlockType?: CafeDesignAContentBlockType | null;
  balancedSourceOrder?: number;
}) {
  if (block.key === PANEL_INTRO_KEY) {
    return <section className="cafe-a-panel-intro-block" data-cafe-a-panel-intro-block="" data-cafe-a-balanced-atomic-block=""
      data-cafe-a-balanced-block-type="widget" data-cafe-a-balanced-block-id={block.key}
      data-cafe-a-balanced-source-order={balancedSourceOrder ?? 0} data-cafe-a-block-type="widget"
      data-cafe-a-widget-placement="flow" data-cafe-a-order-boundary="panel-intro">
      <PanelFlowIntro data={data} density={density} />
    </section>;
  }
  if (block.blockType === "widget") {
    return (
      <MenuWidgetContentBlock
        block={block}
        data={data}
        capabilities={capabilities}
        itemStackSpacing={itemStackSpacing}
        visualNextBlockType={visualNextBlockType}
        balancedSourceOrder={balancedSourceOrder}
      />
    );
  }

  return (
    <MenuCategoryContentBlock
      block={block}
      density={density}
      data={data}
      capabilities={capabilities}
      customBadgeStyles={customBadgeStyles}
      itemStackSpacing={itemStackSpacing}
      timeSaleByItemId={timeSaleByItemId}
      priceDisplayMode={priceDisplayMode}
      onOpenImage={onOpenImage}
      suppressDesktopColumnStartDivider={suppressDesktopColumnStartDivider}
      visualNextBlockType={visualNextBlockType}
      balancedSourceOrder={balancedSourceOrder}
    />
  );
}


// -----------------------------------------------------------------------------
// Basic engine candidate: layout mode renderers for ordered and grouped flows
// -----------------------------------------------------------------------------

function MenuGroupsGrid({
  pageGroups,
  density,
  data,
  capabilities,
  customBadgeStyles,
  itemStackSpacing,
  outerGridGapClassName,
  menuAreaClassName,
  timeSaleByItemId,
  priceDisplayMode,
  onOpenImage,
  fitRef,
  footerInfo,
  templateSkin = "default",
}: {
  pageGroups: MenuPageGroup[];
  density: MenuLayoutDensity;
  data: PublicMenuTemplateProps;
  capabilities: TemplateCapabilities;
  customBadgeStyles: unknown;
  itemStackSpacing: string;
  outerGridGapClassName: string;
  menuAreaClassName: string;
  timeSaleByItemId: Map<string, CafeDesignATimeSaleMatch>;
  priceDisplayMode: CafeDesignAPriceDisplayMode;
  onOpenImage?: (preview: CafeMenuImagePreview, trigger: HTMLElement) => void;
  fitRef?: RefObject<HTMLElement | null>;
  footerInfo?: ReactNode;
  templateSkin?: CafeDesignASkin;
}) {
  return (
    <section
      ref={fitRef}
      className={`cafe-a-fit-menu-grid cafe-a-ordered-menu-flow min-w-0 content-start md:col-span-2 lg:min-h-0 lg:max-h-full lg:overflow-hidden lg:pr-0 ${outerGridGapClassName} ${menuAreaClassName}`}
      data-cafe-a-fit-menu=""
      data-cafe-a-flow-mode="ordered"
      data-cafe-a-skin={isMochaForestSkin(templateSkin) ? "mocha_forest" : undefined}
      // Keep the menu palette owned by the rendered surface. Ordered packing
      // may flatten category wrappers or split a category across columns.
      data-mocha-panel={isMochaForestSkin(templateSkin) ? "ivory" : undefined}
    >
      {pageGroups.flatMap((pageGroup) => pageGroup.blocks).map((block) => (
        <MenuContentBlock
          key={block.key}
          block={block}
          density={density}
          data={data}
          capabilities={capabilities}
          customBadgeStyles={customBadgeStyles}
          itemStackSpacing={itemStackSpacing}
          timeSaleByItemId={timeSaleByItemId}
          priceDisplayMode={priceDisplayMode}
          onOpenImage={onOpenImage}
        />
      ))}
      {footerInfo}
    </section>
  );
}


function BalancedExperimentalMenuGrid({
  pageGroups,
  density,
  data,
  capabilities,
  customBadgeStyles,
  itemStackSpacing,
  outerGridGapClassName,
  menuAreaClassName,
  columns,
  variant,
  timeSaleByItemId,
  priceDisplayMode,
  onOpenImage,
  fitRef,
  footerInfo,
  templateSkin = "default",
}: {
  pageGroups: MenuPageGroup[];
  density: MenuLayoutDensity;
  data: PublicMenuTemplateProps;
  capabilities: TemplateCapabilities;
  customBadgeStyles: unknown;
  itemStackSpacing: string;
  outerGridGapClassName: string;
  menuAreaClassName: string;
  columns: number;
  variant: CafeDesignABalancedVariant;
  timeSaleByItemId: Map<string, CafeDesignATimeSaleMatch>;
  priceDisplayMode: CafeDesignAPriceDisplayMode;
  onOpenImage?: (preview: CafeMenuImagePreview, trigger: HTMLElement) => void;
  fitRef?: RefObject<HTMLElement | null>;
  footerInfo?: ReactNode;
  templateSkin?: CafeDesignASkin;
}) {
  const orderedBlocks = useMemo(() => getFlatContentBlocks(pageGroups), [pageGroups]);
  const blockOrderByKey = useMemo(() => new Map(orderedBlocks.map((block, index) => [block.key, index])), [orderedBlocks]);
  const balancedColumns = useMemo(
    () => getBalancedMenuColumns({ pageGroups, columns, data, capabilities, variant }),
    [capabilities, columns, data, pageGroups, variant]
  );

  return (
    <section
      ref={fitRef}
      className={`cafe-a-fit-menu-grid cafe-a-balanced-menu-grid cafe-a-balanced-experimental-grid min-w-0 content-start md:col-span-2 lg:min-h-0 lg:max-h-full lg:overflow-hidden lg:pr-0 ${outerGridGapClassName} ${menuAreaClassName}`}
      data-cafe-a-fit-menu=""
      data-cafe-a-flow-mode="balanced"
      data-cafe-a-balanced-grid=""
      data-mocha-menu-column-count={isMochaForestSkin(templateSkin) ? balancedColumns.length + 1 : undefined}
    >
      {balancedColumns.map((column, columnIndex) => {
        const mochaPanelAttributes = isMochaForestSkin(templateSkin)
          ? getMochaForestPanelAttributes(getMochaForestMenuPanelRole(columnIndex, balancedColumns.length), columnIndex + 1, balancedColumns.length + 1)
          : {};

        return (
        <div key={column.id} className="cafe-a-balanced-column min-w-0" data-cafe-a-balanced-column="" {...mochaPanelAttributes}>
          {column.blocks.map((block, blockIndex) => {
            return (
              <MenuContentBlock
                key={block.key}
                block={block}
                density={density}
                data={data}
                capabilities={capabilities}
                customBadgeStyles={customBadgeStyles}
                itemStackSpacing={itemStackSpacing}
                timeSaleByItemId={timeSaleByItemId}
                priceDisplayMode={priceDisplayMode}
                onOpenImage={onOpenImage}
                suppressDesktopColumnStartDivider={block.blockType === "category" && blockIndex === 0}
                visualNextBlockType={column.blocks[blockIndex + 1]?.blockType ?? null}
                balancedSourceOrder={blockOrderByKey.get(block.key) ?? 0}
              />
            );
          })}
          {columnIndex === balancedColumns.length - 1 && footerInfo}
        </div>
        );
      })}
    </section>
  );
}


function OrderedBalancedFitMenuGrid({
  pageGroups,
  density,
  data,
  capabilities,
  customBadgeStyles,
  itemStackSpacing,
  outerGridGapClassName,
  menuAreaClassName,
  columns,
  orderedBalancedBreaks,
  timeSaleByItemId,
  priceDisplayMode,
  onOpenImage,
  fitRef,
  footerInfo,
  templateSkin = "default",
}: {
  pageGroups: MenuPageGroup[];
  density: MenuLayoutDensity;
  data: PublicMenuTemplateProps;
  capabilities: TemplateCapabilities;
  customBadgeStyles: unknown;
  itemStackSpacing: string;
  outerGridGapClassName: string;
  menuAreaClassName: string;
  columns: number;
  orderedBalancedBreaks: string;
  timeSaleByItemId: Map<string, CafeDesignATimeSaleMatch>;
  priceDisplayMode: CafeDesignAPriceDisplayMode;
  onOpenImage?: (preview: CafeMenuImagePreview, trigger: HTMLElement) => void;
  fitRef?: RefObject<HTMLElement | null>;
  footerInfo?: ReactNode;
  templateSkin?: CafeDesignASkin;
}) {
  const orderedBlocks = useMemo(() => getFlatContentBlocks(pageGroups), [pageGroups]);
  const blockOrderByKey = useMemo(() => new Map(orderedBlocks.map((block, index) => [block.key, index])), [orderedBlocks]);
  const orderedBalancedColumns = useMemo(
    () => getOrderedBalancedMenuColumns({ pageGroups, columns, data, capabilities, orderedBalancedBreaks }),
    [capabilities, columns, data, orderedBalancedBreaks, pageGroups],
  );

  return (
    <section
      ref={fitRef}
      className={`cafe-a-fit-menu-grid cafe-a-balanced-menu-grid cafe-a-ordered-balanced-fit-grid min-w-0 content-start md:col-span-2 lg:min-h-0 lg:max-h-full lg:overflow-hidden lg:pr-0 ${outerGridGapClassName} ${menuAreaClassName}`}
      data-cafe-a-fit-menu=""
      data-cafe-a-flow-mode="ordered-balanced"
      data-cafe-a-balanced-grid=""
      data-cafe-a-ordered-balanced-breaks={orderedBalancedBreaks}
      data-mocha-menu-column-count={isMochaForestSkin(templateSkin) ? orderedBalancedColumns.length + 1 : undefined}
    >
      {orderedBalancedColumns.map((column, columnIndex) => {
        const mochaPanelAttributes = isMochaForestSkin(templateSkin)
          ? getMochaForestPanelAttributes(getMochaForestMenuPanelRole(columnIndex, orderedBalancedColumns.length), columnIndex + 1, orderedBalancedColumns.length + 1)
          : {};

        return (
        <div key={column.id} className="cafe-a-balanced-column min-w-0" data-cafe-a-balanced-column="" {...mochaPanelAttributes}>
          {column.blocks.map((block, blockIndex) => {
            return (
              <MenuContentBlock
                key={block.key}
                block={block}
                density={density}
                data={data}
                capabilities={capabilities}
                customBadgeStyles={customBadgeStyles}
                itemStackSpacing={itemStackSpacing}
                timeSaleByItemId={timeSaleByItemId}
                priceDisplayMode={priceDisplayMode}
                onOpenImage={onOpenImage}
                suppressDesktopColumnStartDivider={block.blockType === "category" && blockIndex === 0}
                visualNextBlockType={column.blocks[blockIndex + 1]?.blockType ?? null}
                balancedSourceOrder={blockOrderByKey.get(block.key) ?? 0}
              />
            );
          })}
          {columnIndex === orderedBalancedColumns.length - 1 && footerInfo}
          <span aria-hidden="true" className="block h-px w-px opacity-0" data-cafe-a-column-sentinel="" />
        </div>
        );
      })}
    </section>
  );
}


function CenterRailMenuGrid({
  pageGroups,
  density,
  data,
  capabilities,
  customBadgeStyles,
  itemStackSpacing,
  outerGridGapClassName,
  columnsVariant,
  timeSaleByItemId,
  priceDisplayMode,
  onOpenImage,
  fitRef,
  footerInfo,
  columns,
  orderedBalancedBreaks,
}: {
  pageGroups: MenuPageGroup[];
  density: MenuLayoutDensity;
  data: PublicMenuTemplateProps;
  capabilities: TemplateCapabilities;
  customBadgeStyles: unknown;
  itemStackSpacing: string;
  outerGridGapClassName: string;
  columnsVariant: CafeDesignABalancedVariant;
  timeSaleByItemId: Map<string, CafeDesignATimeSaleMatch>;
  priceDisplayMode: CafeDesignAPriceDisplayMode;
  onOpenImage?: (preview: CafeMenuImagePreview, trigger: HTMLElement) => void;
  fitRef?: RefObject<HTMLElement | null>;
  footerInfo?: ReactNode;
  columns: number;
  orderedBalancedBreaks?: string;
}) {
  const orderedBlocks = useMemo(() => getFlatContentBlocks(pageGroups), [pageGroups]);
  const blockOrderByKey = useMemo(() => new Map(orderedBlocks.map((block, index) => [block.key, index])), [orderedBlocks]);
  const centerRailColumns = useMemo(() => {
    if (columnsVariant === "sourceSequential") {
      return getOrderedBalancedMenuColumns({
        pageGroups,
        columns,
        data,
        capabilities,
        orderedBalancedBreaks: orderedBalancedBreaks ?? "",
      }).map((column) => column.blocks);
    }

    return getCenterRailContentColumns({ pageGroups, data, capabilities, variant: columnsVariant });
  }, [capabilities, columns, columnsVariant, data, orderedBalancedBreaks, pageGroups]);

  return (
    <section
      ref={fitRef}
      className={`cafe-a-fit-menu-grid cafe-a-balanced-menu-grid cafe-a-center-rail-menu-grid min-w-0 content-start lg:min-h-0 lg:max-h-full lg:overflow-hidden lg:pr-0 ${outerGridGapClassName}`}
      data-cafe-a-fit-menu=""
      data-cafe-a-flow-mode="center-rail"
      data-cafe-a-balanced-grid=""
    >
      {centerRailColumns.map((column, columnIndex) => (
        <div key={`center-column-${columnIndex}`} className="cafe-a-balanced-column min-w-0" data-cafe-a-balanced-column="">
          {column.map((block, blockIndex) => (
            <MenuContentBlock
              key={block.key}
              block={block}
              density={density}
              data={data}
              capabilities={capabilities}
              customBadgeStyles={customBadgeStyles}
              itemStackSpacing={itemStackSpacing}
              timeSaleByItemId={timeSaleByItemId}
              priceDisplayMode={priceDisplayMode}
              onOpenImage={onOpenImage}
              suppressDesktopColumnStartDivider={block.blockType === "category" && blockIndex === 0}
              visualNextBlockType={column[blockIndex + 1]?.blockType ?? null}
              balancedSourceOrder={blockOrderByKey.get(block.key) ?? 0}
            />
          ))}
          {columnIndex === centerRailColumns.length - 1 && footerInfo}
        </div>
      ))}
    </section>
  );
}


function CafeDesignAClassic(data: CafeDesignAProps) {
  const onePageCall = useOnePageCallActions();
  // Basic engine wiring: capabilities, layout mode, visibility, density, and fit state.
  const capabilities = getTemplateCapabilities(data.menuSite.template_key);
  const basicPricingCapabilities = getBasicPricingCapabilities(data.menuSite.template_key);
  const priceDisplayMode: CafeDesignAPriceDisplayMode =
    basicPricingCapabilities.supportsPriceDisplayMode
      ? getPriceDisplayModeFromSettings(data.menuSite.settings, data.menuSite.template_key)
      : null;
  const publicCapabilities = getMenuPublicCapabilities(data.publicServiceType);
  const customTypography = getCustomTypographySettings(data.menuSite.settings, data.menuSite.page_settings);
  const typographySettings = mergeTypographySettings(data.menuSite.template_key, customTypography);
  const typographySizeScaleKey = typographySettings.font_size_scale_key;
  const customBadgeStyles = getCustomBadgeStyles(data.menuSite.settings, data.menuSite.page_settings);
  const backgroundColor = getResolvedBackgroundColor(data.menuSite.template_key, data.menuSite.page_settings);
  const featuredHeroSlides = getFeaturedHeroSlides(data, capabilities);
  const menuCoverRenderDevice = useMenuCoverRenderDevice(data.previewDevice);
  const onePageRhythmMode = getOnePageRhythmMode(data.menuSite.template_key, menuCoverRenderDevice, data.pagePresentation);
  const isAdaptiveFit = onePageRhythmMode === "fit";
  const onePageTypographyProfile = getOnePageTypographyProfile(data.menuSite.template_key);
  const itemNameCeilingRem = isAdaptiveFit
    ? getOnePageItemNameCeilingRem(menuCoverRenderDevice)
    : undefined;
  const savedLayoutMode = getPcTabletLayoutModeFromPageSettings(data.menuSite.page_settings, data.menuSite.template_key);
  const normalizedPreviewLayoutMode = data.mode === "preview" ? data.previewLayoutMode : undefined;
  const isPanelFlow = getFixedOnePageLayoutShell(data.menuSite.template_key) === "brand_panel_flow";
  const requestedLayoutMode = (normalizedPreviewLayoutMode ?? savedLayoutMode) as CafeDesignALayoutMode;
  const [adaptiveFlowFallback, setAdaptiveFlowFallback] = useState(false);
  const [copyFitBasis, setCopyFitBasis] = useState<"three-field" | "actual">("three-field");
  const [twoFieldBoostEnabled, setTwoFieldBoostEnabled] = useState(true);
  const layoutMode = !isPanelFlow && isAdaptiveFit && adaptiveFlowFallback && requestedLayoutMode === "orderedBalancedFit"
    ? "orderedFit" : requestedLayoutMode;
  const adaptiveFontCeiling = 2;
  const hasBoundedFitSpacing = onePageRhythmMode !== "mobile" && usesOnePageProportionFitPolicy(data.menuSite.template_key, data.previewDevice, data.pagePresentation);
  const canRetainTemplateFitState = useCallback((state: CafeDesignAFitState) =>
    !isAdaptiveFit || state.fontScale <= adaptiveFontCeiling,
  [isAdaptiveFit]);
  const getTemplateFitFontCandidates = useCallback((candidates: readonly number[]) => {
    if (isAdaptiveFit) return [...new Set([2, 1.9, 1.8, 1.7, 1.6, 1.5, 1.4, ...candidates])].filter(scale => scale <= adaptiveFontCeiling).sort((a, b) => b - a);
    return getPreviewFitFontScaleCandidates(candidates, data.previewDevice === "tablet");
  }, [data.previewDevice, isAdaptiveFit]);
  const getTemplateFitGapScale = useCallback((fontScale: number, menuWidth: number) => {
    return layoutMode === "orderedFit"
      ? getOrderedFitGapScale(fontScale, menuWidth)
      : layoutMode === "orderedBalancedFit"
        ? getOrderedBalancedFitGapScale(fontScale, menuWidth)
        : getBalancedFitGapScale(fontScale, menuWidth);
  }, [layoutMode]);
  const visiblePageGroups = useMemo(() => {
    const groups = publicCapabilities.menuPages ? getVisibleMenuPageGroups(data) : [];
    if (isPanelFlow && groups.length === 0 && data.pages[0]) groups.push({ page: data.pages[0], groups: [], blocks: [] });
    return isPanelFlow && onePageRhythmMode !== "mobile" ? withPanelIntro(groups) : groups;
  }, [publicCapabilities.menuPages, data, isPanelFlow, onePageRhythmMode]);
  const visibleMenuGroupCount = visiblePageGroups.reduce((count, pageGroup) => count + pageGroup.groups.length, 0);
  const visibleContentBlockCount = visiblePageGroups.reduce((count, pageGroup) => count + pageGroup.blocks.length, 0);
  const visibleFitBlockCount = Math.max(visibleMenuGroupCount, visibleContentBlockCount);
  const hasVisibleItemImages = visiblePageGroups.some((pageGroup) =>
    pageGroup.groups.some((group) => group.items.some(hasVisibleMenuItemImage)),
  );
  const visibleImageSignature = visiblePageGroups
    .flatMap((pageGroup) =>
      pageGroup.groups.flatMap((group) =>
        group.items
          .filter(hasVisibleMenuItemImage)
          .map((item) => `${group.category.id}:${item.id}:${item.image_url?.trim() ?? ""}`),
      ),
    )
    .sort()
    .join(",");
  const desktopFitBoardRef = useRef<HTMLDivElement | null>(null);
  const desktopFitMenuRef = useRef<HTMLElement | null>(null);
  const [fitState, setFitState] = useState<CafeDesignAFitState>(DEFAULT_FIT_STATE);
  const [fitPresentationState, setFitPresentationState] = useState<CafeDesignAFitPresentationState>("loading");
  const [fitPresentationSafetyScale, setFitPresentationSafetyScale] = useState(1);
  const [fitPresentationRevision, setFitPresentationRevision] = useState(0);
  const [orderedBalancedInitialColumns, setOrderedBalancedInitialColumns] = useState(
    ONE_PAGE_PREFERRED_MAX_MENU_COLUMNS,
  );
  const [orderedBalancedFitRevision, setOrderedBalancedFitRevision] = useState(0);
  const [orderedBalancedValidationRevision, setOrderedBalancedValidationRevision] = useState(0);
  const [orderedBalancedFinalFillBoost, setOrderedBalancedFinalFillBoost] = useState<CafeDesignAFinalFillBoost>(DEFAULT_ORDERED_BALANCED_FINAL_FILL_BOOST);
  const [orderedFitFinalFillCompensation, setOrderedFitFinalFillCompensation] = useState(DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION);
  const [menuImagePreview, setMenuImagePreview] = useState<CafeMenuImagePreview | null>(null);
  const fitStateRef = useRef<CafeDesignAFitState>(DEFAULT_FIT_STATE);
  const hasFitPresentationReadyRef = useRef(false);
  const menuImagePreviewTriggerRef = useRef<HTMLElement | null>(null);
  const orderedBalancedFitCacheRef = useRef<Map<string, CafeDesignAFitState>>(new Map());
  const adaptiveGrowthProbeKeyRef = useRef("");
  const failedAdaptiveRescueSessionRef = useRef("");
  const failedAdaptivePartitionsRef = useRef<Set<string>>(new Set());
  const orderedBalancedRejectedCandidateRef = useRef<Set<string>>(new Set());
  const orderedBalancedRejectedColumnRef = useRef<Set<string>>(new Set());
  const orderedBalancedSeenStateRef = useRef<{ sessionKey: string; keys: Set<string> }>({ sessionKey: "", keys: new Set() });
  const orderedFitRejectedFinalFillRef = useRef<{ sessionKey: string; keys: Set<string> }>({ sessionKey: "", keys: new Set() });
  const orderedFitBackoffLimitRef = useRef<{ sessionKey: string; fontScaleByColumns: Map<number, number> }>({
    sessionKey: "",
    fontScaleByColumns: new Map(),
  });
  const orderedFitSeenStateRef = useRef<{ sessionKey: string; keys: Set<string> }>({ sessionKey: "", keys: new Set() });
  const orderedBalancedRejectedFinalFillRef = useRef<{ sessionKey: string; keys: Set<string> }>({ sessionKey: "", keys: new Set() });
  const orderedBalancedAcceptedFinalFillRef = useRef<{ sessionKey: string; boost: CafeDesignAFinalFillBoost | null }>({
    sessionKey: "",
    boost: null,
  });
  const cafeADebugCountersRef = useRef<CafeADebugCounters>({
    layoutEpoch: 0,
    resizeObserverCallbackCount: 0,
    stateUpdateCount: 0,
  });
  const cafeALastDebugFitSignatureRef = useRef("");
  const visibleItemCount = data.items.filter((item) => item.visible !== false).length;
  const visibleCategoryCount = data.categories.filter((category) => category.visible !== false).length;
  const visibleWidgetCount = data.widgets?.filter((widget) => widget.visible !== false).length ?? 0;
  const isDenseOrderedBalanced = isDenseOrderedBalancedMenu(visibleMenuGroupCount, visibleItemCount);
  const layoutRules = getTemplateLayoutRules(data.menuSite.template_key, data.menuSite.template_category);
  const density = getMenuLayoutDensity(visibleItemCount, layoutRules, "desktop");
  const onePageLayoutShell = getFixedOnePageLayoutShell(data.menuSite.template_key);
  const hasCoverSection =
    publicCapabilities.menuCoverPage &&
    capabilities.menuCover.coverMode === "section" &&
    data.pageSettings.menu_cover_enabled !== false &&
    isMenuCoverVisibleOnDevice(data.pageSettings, menuCoverRenderDevice);
  const shouldRenderMenuCoverSection =
    hasCoverSection;
  const menuAreaClassName = getMenuAreaClassName(hasCoverSection, onePageLayoutShell);
  const desktopGridClassName = getDesktopGridClassName(hasCoverSection, onePageLayoutShell);
  const outerGridGapClassName = getOuterGridGapClassName(density);
  const itemStackSpacing = getItemStackSpacing(density);
  const typographyStyle = getTypographyCssVariables(typographySettings, data.menuSite.template_key, data.locale);
  const brandEnglishFontKey = typographySettings.typography_roles.brand.font_en_key ?? typographySettings.english_font_key;
  const categoryEnglishFontKey = typographySettings.typography_roles.category.font_en_key ?? typographySettings.english_font_key;
  const isMochaForest = isMochaForestSkin(data.templateSkin);
  const isSundayLine = isSundayLineSkin(data.templateSkin);
  const defaultDesignLayout = useDefaultDesignLayout();
  const patternBands = menuPatternBandRenderProps(data.menuSite.template_key, data.menuSite.settings, data.menuSite.page_settings, data.pagePresentation);
  const mobileTopNotices = defaultDesignLayout ? defaultDesignLayout === "basic-top-row" : isSundayLine;
  const isRoundFocus = isRoundFocusSkin(data.templateSkin);
  const cafeASkinAttribute = getCafeASkinAttribute(data.templateSkin);
  const skinStyle = isMochaForest
    ? ({
        "--mocha-forest-brown": MOCHA_FOREST_PANEL_COLORS.brown,
        "--mocha-forest-ivory": MOCHA_FOREST_PANEL_COLORS.ivory,
        "--mocha-forest-green": MOCHA_FOREST_PANEL_COLORS.green,
      } as CSSProperties)
    : {};
  const shouldRenderToplineFeaturedHero = isSundayLine && shouldRenderMenuCoverSection && featuredHeroSlides.length > 0;
  const footerInfo = <CafeAFooterInfo data={data} capabilities={capabilities} density={density} callOnly={isSundayLine} />;
  const initialNowMs = normalizeInitialNowMs(data.initialNowMs);
  const timeSaleBoundaryNowMs = useTimeSaleBoundaryNowMs(data.timeSales, data.menuSite.template_key, initialNowMs);
  useNextTimeSaleStartRefresh(data.nextTimeSaleStartAt, isCafeDesignATimeSaleTemplate(data.menuSite.template_key));
  const fitLayoutDevice = data.previewDevice === "tablet" ? "tablet" : "desktop";
  const imageMenuMaximumColumns = Math.min(
    ORDERED_BALANCED_MAX_EXHAUSTIVE_COLUMNS,
    layoutRules.maxColumns[fitLayoutDevice],
  );

  const timeSaleByItemId = useMemo(
    () => getTimeSaleByItemId(data.timeSales, data.menuSite.template_key, timeSaleBoundaryNowMs),
    [data.menuSite.template_key, data.timeSales, timeSaleBoundaryNowMs],
  );
  const openMenuImagePreview = useCallback((preview: CafeMenuImagePreview, trigger: HTMLElement) => {
    menuImagePreviewTriggerRef.current = trigger;
    setMenuImagePreview(preview);
  }, [setMenuImagePreview]);
  const closeMenuImagePreview = useCallback(() => {
    const trigger = menuImagePreviewTriggerRef.current;
    setMenuImagePreview(null);
    menuImagePreviewTriggerRef.current = null;
    if (trigger) {
      window.requestAnimationFrame(() => {
        trigger.focus({ preventScroll: true });
      });
    }
  }, [setMenuImagePreview]);

  // Basic engine fit state: desktop candidate selection and validation feed these values into the CafeA shell.
  const baseRenderFitState = useMemo<CafeDesignAFitState>(() => {
    const imageModeMaximumColumns = visibleFitBlockCount > 1 ? imageMenuMaximumColumns : 1;
    const imageModeInitialColumns = Math.max(
      1,
      Math.min(
        orderedBalancedInitialColumns,
        imageModeMaximumColumns,
        visibleContentBlockCount || orderedBalancedInitialColumns,
      ),
    );
    const shouldClampImageModeColumns =
      hasVisibleItemImages &&
      !isRoundFocus &&
      (layoutMode !== "orderedBalancedFit" || (fitState.orderedBalancedFingerprint && visibleWidgetCount === 0));
    if (shouldClampImageModeColumns) {
      return {
        ...fitState,
        columns: Math.min(fitState.columns, imageModeMaximumColumns),
      };
    }
    if (layoutMode !== "orderedBalancedFit" || fitState.orderedBalancedFingerprint) return fitState;

    return {
      ...fitState,
      columns: hasVisibleItemImages && visibleWidgetCount === 0
        ? imageModeInitialColumns
        : isDenseOrderedBalanced
        ? 3
        : Math.max(1, Math.min(orderedBalancedInitialColumns, visibleContentBlockCount || orderedBalancedInitialColumns)),
    };
  }, [
    fitState,
    hasVisibleItemImages,
    isDenseOrderedBalanced,
    isRoundFocus,
    imageMenuMaximumColumns,
    layoutMode,
    orderedBalancedInitialColumns,
    visibleContentBlockCount,
    visibleFitBlockCount,
    visibleWidgetCount,
  ]);
  const renderFitState = useMemo<CafeDesignAFitState>(
    () => (layoutMode === "orderedBalancedFit" && !hasBoundedFitSpacing ? getBoostedFitState(baseRenderFitState, orderedBalancedFinalFillBoost) : baseRenderFitState),
    [baseRenderFitState, hasBoundedFitSpacing, layoutMode, orderedBalancedFinalFillBoost],
  );
  const safeRenderFitState = useMemo<CafeDesignAFitState>(
    () =>
      fitPresentationSafetyScale === 1
        ? renderFitState
        : {
            ...renderFitState,
            fontScale: roundFitScale(renderFitState.fontScale * fitPresentationSafetyScale),
            gapScale: roundFitScale(renderFitState.gapScale * fitPresentationSafetyScale),
          },
    [fitPresentationSafetyScale, renderFitState],
  );
  const fitStyle = useMemo(() => getFitStyle(baseRenderFitState, safeRenderFitState), [baseRenderFitState, safeRenderFitState]);
  const orderedFitFillStyle = useMemo<CSSProperties>(
    () =>
      layoutMode === "orderedFit"
        ? ({
            "--ordered-fit-final-fill-compensation": String(hasBoundedFitSpacing ? DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION : orderedFitFinalFillCompensation),
          } as CSSProperties)
        : {},
    [hasBoundedFitSpacing, layoutMode, orderedFitFinalFillCompensation],
  );
  const fitGapStyle = useMemo(() => getFitGapStyle(density), [density]);
  const titleSizeClassName = getMenuTitleSizeClassName(density);
  const descriptionSizeClassName = getMenuDescriptionSizeClassName(density);
  const orderedBalancedPriceOptionSignature = useMemo(
    () =>
      data.priceOptions
        .filter((option) => option.visible !== false)
        .map((option) => JSON.stringify([option.id, option.menu_item_id, option.label, option.price, option.price_label, option.sort_order]))
        .sort()
        .join(","),
    [data.priceOptions],
  );
  const visibleCopySignature = useMemo(() => [getOnePageContentSignature({
    pages: visiblePageGroups,
    priceOptions: data.priceOptions,
    traits: data.traits,
    site: data.menuSite,
    pageSettings: data.pageSettings,
    featuredSlides: data.featuredSlides,
    timeSales: data.timeSales,
    typography: typographySettings,
  }), onePageCall.enabled ? `call:${onePageCall.tableLabel}:order:${Boolean(onePageCall.orderEnabled)}:bell:${onePageCall.callEnabled !== false}` : "call:off"].join("|"), [visiblePageGroups, data.menuSite, data.pageSettings, data.priceOptions, data.traits, data.featuredSlides, data.timeSales, typographySettings, onePageCall.enabled, onePageCall.tableLabel, onePageCall.orderEnabled, onePageCall.callEnabled]);
  const layoutInputSignature = useMemo(
    () =>
      [
        data.mode,
        data.menuSite.template_key,
        data.locale,
        layoutMode,
        visibleCategoryCount,
        visibleItemCount,
        visibleWidgetCount,
        visibleContentBlockCount,
        visibleImageSignature,
        typographySizeScaleKey,
        density,
        menuCoverRenderDevice,
        hasCoverSection,
        data.publicServiceType,
        visibleCopySignature,
        copyFitBasis,
        twoFieldBoostEnabled,
        onePageCall.enabled,
      ].join("|"),
    [
      data.locale,
      data.menuSite.template_key,
      data.mode,
      data.publicServiceType,
      density,
      layoutMode,
      hasCoverSection,
      menuCoverRenderDevice,
      typographySizeScaleKey,
      visibleCategoryCount,
      visibleContentBlockCount,
      visibleImageSignature,
      visibleItemCount,
      visibleWidgetCount,
      visibleCopySignature,
      copyFitBasis,
      twoFieldBoostEnabled,
      onePageCall.enabled,
    ],
  );

  useEffect(() => {
    orderedBalancedFitCacheRef.current.clear();
    failedAdaptiveRescueSessionRef.current = "";
    failedAdaptivePartitionsRef.current.clear();
    orderedBalancedRejectedCandidateRef.current.clear();
    orderedBalancedRejectedColumnRef.current.clear();
    orderedBalancedSeenStateRef.current = { sessionKey: "", keys: new Set() };
    const frame = requestAnimationFrame(() => {
      setAdaptiveFlowFallback(false);
      setCopyFitBasis("three-field");
      setTwoFieldBoostEnabled(true);
      setFitPresentationSafetyScale(1);
    });
    return () => cancelAnimationFrame(frame);
  }, [visibleCopySignature, menuCoverRenderDevice, requestedLayoutMode]);

  useEffect(() => {
    if (!isAdaptiveFit) return;
    let frame = 0;
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setAdaptiveFlowFallback(false);
        setCopyFitBasis("three-field");
      setTwoFieldBoostEnabled(true);
        setFitPresentationSafetyScale(1);
      });
    };
    window.addEventListener("resize", reset);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", reset); };
  }, [isAdaptiveFit]);

  useEffect(() => {
    fitStateRef.current = fitState;
  }, [fitState, layoutMode]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      hasFitPresentationReadyRef.current = false;
      setFitPresentationState("loading");
      setFitPresentationSafetyScale(1);
    });
    return () => {
      cancelled = true;
    };
  }, [layoutInputSignature]);

  useEffect(() => {
    const nextSignature = [
      layoutMode,
      fitState.status,
      fitState.columns,
      fitState.fontScale,
      fitState.gapScale,
      fitState.orderedBalancedFingerprint,
      fitState.orderedBalancedBreaks,
      orderedBalancedFinalFillBoost.fontScale,
      orderedBalancedFinalFillBoost.gapScale,
      orderedFitFinalFillCompensation,
    ].join("|");
    if (cafeALastDebugFitSignatureRef.current === nextSignature) return;
    cafeALastDebugFitSignatureRef.current = nextSignature;
    cafeADebugCountersRef.current.layoutEpoch += 1;
    cafeADebugCountersRef.current.stateUpdateCount += 1;
  }, [fitState, layoutMode, orderedBalancedFinalFillBoost, orderedFitFinalFillCompensation]);

  useLayoutEffect(() => {
    const boardElement = desktopFitBoardRef.current;
    const menuElement = desktopFitMenuRef.current;
    if (!boardElement || onePageRhythmMode === "mobile") return;

    let previousGeometry = "";
    const geometry = () => [boardElement.clientWidth, boardElement.clientHeight,
      menuElement?.clientWidth, menuElement?.clientHeight, boardElement.getAttribute("style")].join("|");
    previousGeometry = geometry();
    let revisionQueued = false;
    const markLayoutUnstable = (force = false) => {
      const nextGeometry = geometry();
      if (!force && nextGeometry === previousGeometry) return;
      previousGeometry = nextGeometry;
      if (!hasFitPresentationReadyRef.current) {
        setFitPresentationState((currentState) => (currentState === "loading" ? currentState : "loading"));
      }
      if (revisionQueued) return;
      revisionQueued = true;
      queueMicrotask(() => {
        revisionQueued = false;
        setFitPresentationRevision((revision) => revision + 1);
      });
    };
    const styleObserver = new MutationObserver(() => markLayoutUnstable());
    const resizeObserver = new ResizeObserver(() => markLayoutUnstable());
    const onResize = () => markLayoutUnstable();
    const onLoad = () => markLayoutUnstable(true);

    styleObserver.observe(boardElement, { attributes: true, attributeFilter: ["style"] });
    resizeObserver.observe(boardElement);
    if (menuElement) resizeObserver.observe(menuElement);
    boardElement.addEventListener("load", onLoad, true);
    window.addEventListener("resize", onResize);
    window.visualViewport?.addEventListener("resize", onResize);

    return () => {
      styleObserver.disconnect();
      resizeObserver.disconnect();
      boardElement.removeEventListener("load", onLoad, true);
      window.removeEventListener("resize", onResize);
      window.visualViewport?.removeEventListener("resize", onResize);
    };
  }, [layoutInputSignature, onePageRhythmMode]);

  useLayoutEffect(() => {
    const boardElement = desktopFitBoardRef.current;
    const menuElement = desktopFitMenuRef.current;
    if (!boardElement) return;

    let cancelled = false;
    let stableTimeoutId = 0;
    let failureTimeoutId = 0;
    let fontTimeoutId = 0;
    let firstFrameId = 0;
    let secondFrameId = 0;
    let verificationScheduled = false;

    queueMicrotask(() => {
      if (!cancelled && !hasFitPresentationReadyRef.current) setFitPresentationState("loading");
    });

    if (visiblePageGroups.length === 0 || onePageRhythmMode === "mobile" || !window.matchMedia(isAdaptiveFit ? "(min-width: 768px)" : "(min-width: 1024px)").matches) {
      queueMicrotask(() => {
        if (!cancelled) {
          hasFitPresentationReadyRef.current = true;
          setFitPresentationState("ready");
        }
      });
      return () => {
        cancelled = true;
      };
    }
    if (!menuElement || fitState.status === "idle") {
      return () => {
        cancelled = true;
      };
    }

    const verifyFinalLayout = () => {
      if (cancelled) return;
      firstFrameId = window.requestAnimationFrame(() => {
        secondFrameId = window.requestAnimationFrame(() => {
          if (cancelled) return;
          const cropTolerance = layoutMode === "orderedBalancedFit" ? ORDERED_BALANCED_CROP_TOLERANCE : 1;
          const cropMeasurement = getCafeAActualDomCropMeasurement(boardElement, menuElement, cropTolerance);

          if (cropMeasurement.overflow && isAdaptiveFit && twoFieldBoostEnabled && menuElement) {
            const minimumName = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
            const name = menuElement.querySelector<HTMLElement>("[data-cafe-a-menu-name]");
            const hasTwoFieldRows = Boolean(menuElement.querySelector('[data-cafe-a-content-variant="secondary-only"], [data-cafe-a-content-variant="description-only"]'));
            if (hasTwoFieldRows && name && parseFloat(getComputedStyle(name).fontSize) <= minimumName + 0.1) {
              // Optional emphasis never takes priority over the one-page floor.
              setTwoFieldBoostEnabled(false);
              orderedBalancedFitCacheRef.current.clear();
              failedAdaptivePartitionsRef.current.clear();
              setFitPresentationSafetyScale(1);
              setFitState(DEFAULT_FIT_STATE);
              return;
            }
          }
          if (!cropMeasurement.overflow && isAdaptiveFit && copyFitBasis === "three-field" && fitState.overflow) {
            // An exhausted reference partition must not remain a warning when
            // actual text is safe. Repack actual copy; final crop checks still own readiness.
            setCopyFitBasis("actual");
            orderedBalancedFitCacheRef.current.clear();
            setFitPresentationSafetyScale(1);
            setFitState(DEFAULT_FIT_STATE);
            return;
          }
          if (!cropMeasurement.overflow) {
            hasFitPresentationReadyRef.current = true;
            setFitPresentationState("ready");
            return;
          }

          failureTimeoutId = window.setTimeout(() => {
            if (cancelled) return;
            const retryMeasurement = getCafeAActualDomCropMeasurement(boardElement, menuElement, cropTolerance);
            if (!retryMeasurement.overflow) {
              hasFitPresentationReadyRef.current = true;
              setFitPresentationState("ready");
              return;
            }
            if (fitPresentationSafetyScale > FIT_PRESENTATION_MIN_SAFETY_SCALE + 0.001) {
              const previousMenuFontScale = boardElement.style.getPropertyValue("--fit-menu-font-scale");
              const previousMenuGapScale = boardElement.style.getPropertyValue("--fit-menu-gap-scale");
              let refinedSafetyScale = FIT_PRESENTATION_MIN_SAFETY_SCALE;
              try {
                refinedSafetyScale = findHighestSafeFitPresentationScale({
                  minimumScale: FIT_PRESENTATION_MIN_SAFETY_SCALE,
                  maximumScale: fitPresentationSafetyScale,
                  isSafe: (candidateScale) => {
                    boardElement.style.setProperty(
                      "--fit-menu-font-scale",
                      String(roundFitScale(renderFitState.fontScale * candidateScale)),
                    );
                    boardElement.style.setProperty(
                      "--fit-menu-gap-scale",
                      String(roundFitScale(renderFitState.gapScale * candidateScale)),
                    );
                    return !getCafeAActualDomCropMeasurement(boardElement, menuElement, cropTolerance).overflow;
                  },
                });
              } finally {
                if (previousMenuFontScale) {
                  boardElement.style.setProperty("--fit-menu-font-scale", previousMenuFontScale);
                } else {
                  boardElement.style.removeProperty("--fit-menu-font-scale");
                }
                if (previousMenuGapScale) {
                  boardElement.style.setProperty("--fit-menu-gap-scale", previousMenuGapScale);
                } else {
                  boardElement.style.removeProperty("--fit-menu-gap-scale");
                }
              }
              setFitPresentationSafetyScale(refinedSafetyScale);
              if (!hasFitPresentationReadyRef.current) setFitPresentationState("loading");
              return;
            }
            if (isAdaptiveFit && copyFitBasis === "actual" && fitState.columns > ONE_PAGE_PREFERRED_MAX_MENU_COLUMNS) {
              // A simulated rescue must not be selected again after its real
              // partition fails even at the readable floor/safety limit.
              failedAdaptiveRescueSessionRef.current = [visibleCopySignature, window.innerWidth, window.innerHeight].join("|");
              orderedBalancedFitCacheRef.current.clear();
              setFitPresentationSafetyScale(1);
              setFitState(DEFAULT_FIT_STATE);
              setOrderedBalancedValidationRevision((revision) => revision + 1);
            } else if (isAdaptiveFit && copyFitBasis === "actual" && fitState.orderedBalancedBreaks &&
              !failedAdaptivePartitionsRef.current.has([visibleCopySignature, window.innerWidth, window.innerHeight, fitState.columns, fitState.orderedBalancedBreaks].join("|"))) {
              failedAdaptivePartitionsRef.current.add([visibleCopySignature, window.innerWidth, window.innerHeight, fitState.columns, fitState.orderedBalancedBreaks].join("|"));
              orderedBalancedFitCacheRef.current.clear();
              setFitPresentationSafetyScale(1);
              setFitState(DEFAULT_FIT_STATE);
              setOrderedBalancedValidationRevision((revision) => revision + 1);
            } else if (isAdaptiveFit && copyFitBasis === "three-field") {
              // Real wrapped copy can exceed a one-line semantic reference.
              // Re-measure actual content before changing the packing structure.
              setCopyFitBasis("actual");
              setFitPresentationSafetyScale(1);
              setFitState(DEFAULT_FIT_STATE);
            } else if (isAdaptiveFit && requestedLayoutMode === "orderedBalancedFit" && !adaptiveFlowFallback) {
              // Atomic category groups cannot always fit at the reading floor.
              // Try ordered item flow, keeping the original single-viewport contract.
              setAdaptiveFlowFallback(true);
              setFitPresentationSafetyScale(1);
              setFitState(DEFAULT_FIT_STATE);
            } else setFitPresentationState("reload");
          }, FIT_PRESENTATION_FAILURE_GRACE_MS);
        });
      });
    };

    const waitForStableLayout = () => {
      if (cancelled || verificationScheduled) return;
      verificationScheduled = true;
      window.clearTimeout(fontTimeoutId);
      stableTimeoutId = window.setTimeout(verifyFinalLayout, FIT_PRESENTATION_STABLE_MS);
    };

    if ("fonts" in document && document.fonts.status !== "loaded") {
      fontTimeoutId = window.setTimeout(waitForStableLayout, FIT_PRESENTATION_FONT_WAIT_MS);
      void document.fonts.ready.then(waitForStableLayout);
    } else {
      waitForStableLayout();
    }

    return () => {
      cancelled = true;
      window.clearTimeout(stableTimeoutId);
      window.clearTimeout(failureTimeoutId);
      window.clearTimeout(fontTimeoutId);
      window.cancelAnimationFrame(firstFrameId);
      window.cancelAnimationFrame(secondFrameId);
    };
  }, [
    fitPresentationRevision,
    fitPresentationSafetyScale,
    isAdaptiveFit,
    copyFitBasis,
    adaptiveFlowFallback,
    requestedLayoutMode,
    fitState.columns,
    fitState.fontScale,
    fitState.gapScale,
    fitState.orderedBalancedBreaks,
    fitState.orderedBalancedFingerprint,
    fitState.overflow,
    fitState.status,
    layoutInputSignature,
    layoutMode,
    orderedBalancedFinalFillBoost.fontScale,
    orderedBalancedFinalFillBoost.gapScale,
    orderedFitFinalFillCompensation,
    renderFitState.fontScale,
    renderFitState.gapScale,
    visiblePageGroups.length,
    onePageRhythmMode,
    visibleCopySignature,
    twoFieldBoostEnabled,
  ]);

  useLayoutEffect(() => {
    if (layoutMode !== "orderedBalancedFit" || onePageRhythmMode === "mobile") return;
    const boardElement = desktopFitBoardRef.current;
    const menuElement = desktopFitMenuRef.current;
    if (!boardElement || !menuElement) return;

    const syncInitialColumns = () => {
      const measuredWidth = menuElement.clientWidth || boardElement.clientWidth;
      const nextColumns = hasVisibleItemImages
        ? getImageMenuColumnCandidates(measuredWidth, visibleFitBlockCount, imageMenuMaximumColumns)[0] ?? 2
        : isDenseOrderedBalanced
          ? 3
          : measuredWidth >= 1100
            ? 3
            : 2;
      setOrderedBalancedInitialColumns((currentColumns) => (currentColumns === nextColumns ? currentColumns : nextColumns));
    };

    syncInitialColumns();
    const resizeObserver = new ResizeObserver(() => {
      cafeADebugCountersRef.current.resizeObserverCallbackCount += 1;
      syncInitialColumns();
    });
    resizeObserver.observe(boardElement);
    resizeObserver.observe(menuElement);

    return () => {
      resizeObserver.disconnect();
    };
  }, [hasVisibleItemImages, imageMenuMaximumColumns, isDenseOrderedBalanced, layoutMode, visibleFitBlockCount, onePageRhythmMode]);

  useLayoutEffect(() => {
    const menuElement = desktopFitMenuRef.current;
    if (!menuElement) return;
    if (layoutMode !== "orderedFit" || onePageRhythmMode === "mobile") { clearOrderedCanvasLayout(menuElement); return; }

    let frameId = 0;
    let cancelled = false;

    const sync = () => {
      if (cancelled) return;
      const board = desktopFitBoardRef.current;
      if (!board || !applyOrderedCanvasLayout(board, menuElement)) syncOrderedFitColumnStartCategoryDividers(menuElement, data.templateSkin);
    };

    const scheduleSync = () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
      frameId = window.requestAnimationFrame(() => {
        sync();
        frameId = window.requestAnimationFrame(sync);
      });
    };

    sync();
    scheduleSync();
    const resizeObserver = new ResizeObserver(scheduleSync);
    resizeObserver.observe(menuElement);
    if (desktopFitBoardRef.current) {
      resizeObserver.observe(desktopFitBoardRef.current);
    }
    // The column container can stay the same size while fitted fonts or wrapped
    // copy move a category boundary. Observe the painted rows as well.
    menuElement.querySelectorAll<HTMLElement>("[data-cafe-a-category-heading], [data-cafe-a-item-stack]").forEach(element => resizeObserver.observe(element));

    return () => {
      cancelled = true;
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
      resizeObserver.disconnect();
      clearOrderedCanvasLayout(menuElement);
    };
  }, [
    layoutMode,
    renderFitState.columns,
    renderFitState.fontScale,
    renderFitState.gapScale,
    safeRenderFitState.fontScale,
    safeRenderFitState.gapScale,
    fitPresentationState,
    copyFitBasis,
    twoFieldBoostEnabled,
    orderedFitFinalFillCompensation,
    layoutInputSignature,
    data.templateSkin,
    onePageRhythmMode,
  ]);

  useEffect(() => {
    if (onePageRhythmMode === "mobile") return;
    const boardElement = desktopFitBoardRef.current;
    const menuElement = desktopFitMenuRef.current;
    if (!boardElement || !menuElement) return;
    const fitBoardElement = boardElement;
    const fitMenuElement = menuElement;

    let frameId = 0;
    let cancelled = false;
    let measurePending = false;
    let isMeasuring = false;
    let fontReadyScheduled = false;

    function updateFitState(nextState: CafeDesignAFitState) {
      setFitState((currentState) => {
        // A previously settled PC/HMR state must not bypass the current pilot ceiling.
        if (!canRetainTemplateFitState(currentState)) {
          fitStateRef.current = nextState;
          return nextState;
        }
        if (layoutMode === "orderedFit") {
          const sessionKey = [
            layoutInputSignature,
            "orderedFit",
            ...(hasBoundedFitSpacing ? [window.innerWidth, window.innerHeight] : []),
          ].join("|");
          if (orderedFitSeenStateRef.current.sessionKey !== sessionKey) {
            orderedFitSeenStateRef.current = { sessionKey, keys: new Set() };
          }
          const seenKeys = orderedFitSeenStateRef.current.keys;
          if (currentState.status !== "idle") {
            seenKeys.add(getOrderedFitCycleStateKey(currentState));
          }
          const nextKey = getOrderedFitCycleStateKey(nextState);
          const isReturningToSeenCandidate =
            currentState.status !== "idle" &&
            !currentState.overflow &&
            getOrderedFitCycleStateKey(currentState) !== nextKey &&
            seenKeys.has(nextKey);

          if (isReturningToSeenCandidate) {
            fitStateRef.current = currentState;
            return currentState;
          }

          seenKeys.add(nextKey);
        }

        if (layoutMode === "orderedBalancedFit") {
          const sessionKey = [
            layoutInputSignature,
            "orderedBalancedFit",
            ...(hasBoundedFitSpacing ? [window.innerWidth, window.innerHeight] : []),
          ].join("|");
          if (orderedBalancedSeenStateRef.current.sessionKey !== sessionKey) {
            orderedBalancedSeenStateRef.current = { sessionKey, keys: new Set() };
          }
          const seenKeys = orderedBalancedSeenStateRef.current.keys;
          const currentKey = getOrderedBalancedCandidateKey(currentState);
          const nextKey = getOrderedBalancedCandidateKey(nextState);
          const isPreferredTierUpgrade =
            currentState.columns > ONE_PAGE_PREFERRED_MAX_MENU_COLUMNS &&
            nextState.columns <= ONE_PAGE_PREFERRED_MAX_MENU_COLUMNS;
          // Convergence may retain a safe layout within one viewport, but must
          // not retain a previous screen's scale after a bounded-rhythm template is resized.
          const hasMatchingFitViewport = !hasBoundedFitSpacing ||
            currentState.orderedBalancedFingerprint.split("|").slice(1, 5).join("|") ===
              nextState.orderedBalancedFingerprint.split("|").slice(1, 5).join("|");
          if (currentState.status !== "idle") seenKeys.add(currentKey);
          const isReturningToSeenSafeCandidate =
            hasMatchingFitViewport &&
            !isPreferredTierUpgrade &&
            currentState.status !== "idle" &&
            !currentState.overflow &&
            !nextState.overflow &&
            currentKey !== nextKey &&
            seenKeys.has(nextKey);

          if (isReturningToSeenSafeCandidate) {
            fitStateRef.current = currentState;
            return currentState;
          }

          seenKeys.add(nextKey);
          const hasValidatedSafeConvergenceCandidate =
            hasMatchingFitViewport &&
            !isPreferredTierUpgrade &&
            seenKeys.size >= ORDERED_BALANCED_SAFE_CONVERGENCE_LIMIT &&
            currentState.status !== "idle" &&
            !currentState.overflow &&
            !nextState.overflow &&
            !orderedBalancedRejectedCandidateRef.current.has(currentKey);
          if (hasValidatedSafeConvergenceCandidate) {
            fitStateRef.current = currentState;
            return currentState;
          }
        }

        const resolvedState =
          areFitStatesEqual(currentState, nextState) ||
          (layoutMode === "orderedBalancedFit" && shouldKeepOrderedBalancedCurrentState(currentState, nextState))
            ? currentState
            : nextState;
        fitStateRef.current = resolvedState;
        return resolvedState;
      });
    }

    function applyFitCandidate(columns: number, fontScale: number) {
      const gapScale = getTemplateFitGapScale(fontScale, fitMenuElement.clientWidth);

      fitBoardElement.style.setProperty("--fit-columns", String(columns));
      fitBoardElement.style.setProperty("--fit-font-scale", String(fontScale));
      fitBoardElement.style.setProperty("--fit-gap-scale", String(gapScale));
      fitBoardElement.style.setProperty("--fit-menu-font-scale", String(fontScale));
      fitBoardElement.style.setProperty("--fit-menu-wrap-scale", "1");
      fitBoardElement.style.setProperty("--fit-menu-gap-scale", String(gapScale));
      if (layoutMode === "orderedFit") {
        fitBoardElement.style.setProperty("--ordered-fit-menu-visual-scale", "1");
        fitBoardElement.style.setProperty("--ordered-fit-final-fill-compensation", "1");
        fitBoardElement.style.setProperty("--ordered-fit-item-rhythm-scale", "1");
        fitBoardElement.style.setProperty("--ordered-fit-category-rhythm-scale", "1");
        fitBoardElement.style.setProperty("--ordered-fit-text-rhythm-scale", "1");
      } else if (layoutMode === "orderedBalancedFit") {
        fitBoardElement.style.setProperty("--ordered-balanced-menu-visual-scale", "1");
      }

      applyOnePageChipLayouts(fitMenuElement);
      const baselineWrapDensity = measureCafeAMenuWrapDensity(fitMenuElement);
      let wrapScale = 1;
      let wrapDensity = baselineWrapDensity;

      for (const candidateScale of isAdaptiveFit ? [1] : getCafeAMenuWrapScaleCandidates(baselineWrapDensity)) {
        wrapScale = candidateScale;
        fitBoardElement.style.setProperty("--fit-menu-wrap-scale", String(candidateScale));
        wrapDensity = measureCafeAMenuWrapDensity(fitMenuElement);
        if (
          candidateScale === 1 ||
          hasCafeAMenuWrapDensityImproved(baselineWrapDensity, wrapDensity)
        ) {
          break;
        }
      }

      return {
        density: wrapDensity,
        scale: wrapScale,
      };
    }

    function getFitStateFromMeasurement(
      columns: number,
      fontScale: number,
      wrapScale: number,
      status: CafeDesignAFitState["status"],
      measurement: CafeDesignAFitMeasurement,
      balancedVariant: CafeDesignABalancedVariant = DEFAULT_BALANCED_VARIANT,
      orderedBalancedBreaks = "",
      orderedBalancedFingerprint = "",
    ): CafeDesignAFitState {
      return {
        columns,
        featuredColumnShare: layoutMode === "orderedFit" && fitBoardElement.dataset.cafeAToplineFeatured === "true" ? parseFloat(fitBoardElement.style.getPropertyValue("--fit-featured-column-share")) || 0.28 : undefined,
        fontScale,
        wrapScale,
        gapScale: getTemplateFitGapScale(fontScale, fitMenuElement.clientWidth),
        balancedVariant,
        orderedBalancedBreaks,
        orderedBalancedFingerprint,
        status,
        measuredColumns: measurement.measuredColumns,
        boardInnerHeight: measurement.boardInnerHeight,
        flowHeight: measurement.flowHeight,
        primaryColumnBottom: measurement.primaryColumnBottom,
        primaryBottomGap: measurement.primaryBottomGap,
        longestColumnBottom: measurement.longestColumnBottom,
        primaryFillRatio: measurement.primaryFillRatio,
        averageFillRatio: measurement.averageFillRatio,
        minFillRatio: measurement.minFillRatio,
        lastColumnFillRatio: measurement.lastColumnFillRatio,
        bottomGap: measurement.bottomGap,
        contentGap: measurement.contentGap,
        itemBoxGap: measurement.itemBoxGap,
        textVisualGap: measurement.textVisualGap,
        categoryBlockGap: measurement.categoryBlockGap,
        visibleItemBottomGap: measurement.visibleItemBottomGap,
        visibleTextBottomGap: measurement.visibleTextBottomGap,
        visiblePriceBottomGap: measurement.visiblePriceBottomGap,
        visibleContentBottomGap: measurement.visibleContentBottomGap,
        visibleAverageFillRatio: measurement.visibleAverageFillRatio,
        visibleMinFillRatio: measurement.visibleMinFillRatio,
        visibleLastColumnFillRatio: measurement.visibleLastColumnFillRatio,
        boardInnerRight: measurement.boardInnerRight,
        rightmostMenuNameRight: measurement.rightmostMenuNameRight,
        rightmostSecondaryRight: measurement.rightmostSecondaryRight,
        rightmostPriceRight: measurement.rightmostPriceRight,
        rightmostChipRight: measurement.rightmostChipRight,
        rightmostCategoryRight: measurement.rightmostCategoryRight,
        rightSafetyGap: measurement.rightSafetyGap,
        overflow: measurement.overflow,
      };
    }

    function getOrderedFitCandidateColumnWidth(columns: number) {
      const menuRect = fitMenuElement.getBoundingClientRect();
      const style = getComputedStyle(fitMenuElement);
      const tracks = columns + (isRoundFocus ? 1 : 0);
      return getOrderedFlowColumnWidth(menuRect.width, parseFloat(style.paddingLeft) || 0, parseFloat(style.paddingRight) || 0, parseFloat(style.columnGap) || 0, tracks);
    }

    function getOrderedFitScore(
      columns: number,
      fontScale: number,
      measurement: CafeDesignAFitMeasurement,
      wrapDensity: CafeAMenuWrapDensityDecision,
    ) {
      if (measurement.measuredColumns === 0) return Number.POSITIVE_INFINITY;

      const footerAwareLastColumnGap = measurement.visibleContentBottomGap;
      const footerAwareLastColumnFillRatio = measurement.visibleLastColumnFillRatio;
      const candidateColumnWidth = getOrderedFitCandidateColumnWidth(columns);
      const hasReadableExtraColumn = columns >= 4 && candidateColumnWidth >= ORDERED_FIT_MIN_READABLE_COLUMN_WIDTH_PX;
      const canUseReadableExtraColumn = fitMenuElement.getBoundingClientRect().width >= 820;
      const targetGapPenalty =
        footerAwareLastColumnGap < ORDERED_FIT_TARGET_MIN_GAP
          ? (ORDERED_FIT_TARGET_MIN_GAP - footerAwareLastColumnGap) * 20
          : footerAwareLastColumnGap > ORDERED_FIT_TARGET_MAX_GAP
            ? (Math.min(footerAwareLastColumnGap, ORDERED_FIT_ACCEPTABLE_MAX_GAP) - ORDERED_FIT_TARGET_MAX_GAP) * 3
            : 0;
      const acceptableGapPenalty = Math.max(0, footerAwareLastColumnGap - ORDERED_FIT_ACCEPTABLE_MAX_GAP) * 3.5;
      const visibleGapPenalty = Math.max(0, footerAwareLastColumnGap - 10) * 3;
      const looseGapPenalty = Math.max(0, footerAwareLastColumnGap - ORDERED_FIT_LOOSE_GAP) * 18;
      const tightGapPenalty = Math.max(0, ORDERED_FIT_MIN_SAFETY_GAP - footerAwareLastColumnGap) * 90;
      const primaryFillPenalty = Math.max(0, 0.982 - measurement.primaryFillRatio) * 22;
      const averageFillPenalty = Math.max(0, 0.88 - measurement.averageFillRatio) * 130;
      const lastColumnPenalty = Math.max(0, 0.82 - footerAwareLastColumnFillRatio) * 520;
      const shortLastColumnPenalty = Math.max(0, 0.68 - footerAwareLastColumnFillRatio) * 420;
      const veryShortLastColumnPenalty = Math.max(0, 0.36 - footerAwareLastColumnFillRatio) * 720;
      const minColumnPenalty = Math.max(0, 0.5 - measurement.minFillRatio) * 160;
      const missingColumnPenalty = Math.max(0, columns - measurement.measuredColumns) * 260;
      const excessiveColumnPenalty = hasReadableExtraColumn && fontScale >= ORDERED_FIT_COLUMN_EXPANSION_FONT_FLOOR
        ? columns * 0.8
        : Math.max(0, columns - 3) * 28 + columns * 1.4;
      const narrowExtraColumnPenalty = columns >= 4 ? Math.max(0, ORDERED_FIT_MIN_READABLE_COLUMN_WIDTH_PX - candidateColumnWidth) * 18 : 0;
      const readableExtraColumnCredit = hasReadableExtraColumn && fontScale >= ORDERED_FIT_COLUMN_EXPANSION_FONT_FLOOR ? 160 : 0;
      const missedReadableExtraColumnPenalty =
        columns < 4 && canUseReadableExtraColumn ? Math.max(0, ORDERED_FIT_COLUMN_EXPANSION_FONT_FLOOR - fontScale) * 1600 : 0;
      const smallTextPenalty = Math.max(0, 0.95 - fontScale) * 110;
      const qualityTextPenalty = Math.max(0, 1.04 - fontScale) * 95;
      const readableTextPenalty = Math.max(0, 0.8 - fontScale) * 600;
      const tinyTextPenalty = Math.max(0, 0.75 - fontScale) * 2400;
      const veryLargeTextPenalty = Math.max(0, fontScale - 1.2) * 14;

      return (
        targetGapPenalty +
        acceptableGapPenalty +
        visibleGapPenalty +
        looseGapPenalty +
        tightGapPenalty +
        primaryFillPenalty +
        averageFillPenalty +
        lastColumnPenalty +
        shortLastColumnPenalty +
        veryShortLastColumnPenalty +
        minColumnPenalty +
        missingColumnPenalty +
        excessiveColumnPenalty +
        narrowExtraColumnPenalty +
        missedReadableExtraColumnPenalty +
        smallTextPenalty +
        qualityTextPenalty +
        readableTextPenalty +
        tinyTextPenalty +
        veryLargeTextPenalty -
        readableExtraColumnCredit +
        wrapDensity.penalty
      );
    }

    function getOrderedFallbackScore(
      columns: number,
      fontScale: number,
      measurement: CafeDesignAFitMeasurement,
      wrapDensity: CafeAMenuWrapDensityDecision,
    ) {
      const footerAwareLastColumnGap = measurement.visibleContentBottomGap;
      const overflowPenalty = measurement.overflow ? 1000 + Math.abs(Math.min(0, footerAwareLastColumnGap)) * 80 : 0;
      const bottomGapPenalty = Math.max(0, footerAwareLastColumnGap - ORDERED_FIT_TARGET_GAP) * 4;
      const missingColumnPenalty = Math.max(0, columns - measurement.measuredColumns) * 24;
      const tinyTextPenalty = Math.max(0, 0.75 - fontScale) * 80;

      return overflowPenalty + bottomGapPenalty + missingColumnPenalty + tinyTextPenalty + wrapDensity.penalty * 0.5;
    }

    function isOrderedFitCandidateSafe(measurement: CafeDesignAFitMeasurement) {
      return (
        !measurement.overflow &&
        measurement.primaryBottomGap >= ORDERED_FIT_MIN_SAFETY_GAP &&
        measurement.visibleContentBottomGap >= ORDERED_FIT_MIN_SAFETY_GAP
      );
    }

    function getOrderedFitState(columnCandidates: number[], featuredShare = 0.28): CafeDesignAFitState | null {
      fitBoardElement.style.setProperty("--fit-featured-column-share", String(featuredShare));
      if (fitBoardElement.dataset.cafeAToplineFeatured === "true") fitBoardElement.style.gridTemplateColumns = `minmax(0, ${featuredShare}fr) minmax(0, ${1 - featuredShare}fr)`;
      let selectedState: CafeDesignAFitState | null = null;
      let selectedScore = Number.POSITIVE_INFINITY;
      let fallbackState: CafeDesignAFitState | null = null;
      let fallbackScore = Number.POSITIVE_INFINITY;
      const canUseEmergencyFontScale = fitMenuElement.clientWidth < ORDERED_FIT_EMERGENCY_FONT_SCALE_MENU_WIDTH_PX;
      const unsafeCandidateKeys = new Set<string>();

      for (const columns of columnCandidates) {
        // Fourth-column rescue must not displace a readable, safe preferred layout.
        if (columns > ONE_PAGE_PREFERRED_MAX_MENU_COLUMNS && selectedState) break;
        for (const fontScale of getTemplateFitFontCandidates(ORDERED_FIT_FONT_SCALE_CANDIDATES)) {
          const candidateKey = `${columns}:${fontScale}`;
          if (unsafeCandidateKeys.has(candidateKey)) continue;
          const maxBackoffFontScale = orderedFitBackoffLimitRef.current.fontScaleByColumns.get(columns);
          if (maxBackoffFontScale !== undefined && fontScale > maxBackoffFontScale + 0.001) continue;

          const canUseAsPrimaryCandidate = canUseEmergencyFontScale || fontScale >= ORDERED_FIT_MIN_STANDARD_FONT_SCALE;

          const wrapCandidate = applyFitCandidate(columns, fontScale);
          const measurement = measureCafeAOrderedFit(fitBoardElement, fitMenuElement, columns);
          const candidateState = getFitStateFromMeasurement(
            columns,
            fontScale,
            wrapCandidate.scale,
            fontScale <= FIT_WARNING_FONT_SCALE || fontScale < ORDERED_FIT_MIN_STANDARD_FONT_SCALE ? "warning" : "fit",
            measurement,
          );
          const candidateSafe = isOrderedFitCandidateSafe(measurement);

          if (!candidateSafe) {
            unsafeCandidateKeys.add(candidateKey);
            continue;
          }

          const nextFallbackScore = getOrderedFallbackScore(columns, fontScale, measurement, wrapCandidate.density);

          if (nextFallbackScore < fallbackScore) {
            fallbackScore = nextFallbackScore;
            fallbackState = {
              ...candidateState,
              status: fontScale <= FIT_WARNING_FONT_SCALE || fontScale < ORDERED_FIT_MIN_STANDARD_FONT_SCALE ? "warning" : "fit",
            };
          }

          if (!canUseAsPrimaryCandidate) continue;

          const score = getOrderedFitScore(columns, fontScale, measurement, wrapCandidate.density);
          if (score < selectedScore) {
            selectedScore = score;
            selectedState = candidateState;
          }
        }
      }

      const result = selectedState ?? fallbackState;
      // A side image may yield some width before readable text or ordered rows
      // are sacrificed. This is a bounded shell-level rescue, never mobile.
      if (!result && isAdaptiveFit && fitBoardElement.dataset.cafeAToplineFeatured === "true" && featuredShare > 0.20) {
        return getOrderedFitState(columnCandidates, featuredShare > 0.24 ? 0.24 : 0.20);
      }
      return result;
    }

    function getBalancedFitScore(
      columns: number,
      fontScale: number,
      variant: CafeDesignABalancedVariant,
      measurement: CafeDesignAFitMeasurement,
      blockCount: number,
      wrapDensity: CafeAMenuWrapDensityDecision,
    ) {
      if (measurement.measuredColumns === 0) return Number.POSITIVE_INFINITY;

      const longestBottomGap = measurement.visibleContentBottomGap;
      const visibleItemBottomGap = measurement.visibleItemBottomGap;
      const visibleTextBottomGap = measurement.visibleTextBottomGap;
      const categoryBlockGap = measurement.categoryBlockGap;
      const tightGapPenalty = longestBottomGap < BALANCED_TARGET_MIN_GAP ? (BALANCED_TARGET_MIN_GAP - longestBottomGap) * 220 : 0;
      const targetGapPenalty =
        visibleItemBottomGap > 8
          ? Math.min(visibleItemBottomGap - 8, 180) * 42
          : 0;
      const visibleGapPenalty = Math.max(0, visibleItemBottomGap - BALANCED_VISIBLE_GAP) * 96;
      const textGapPenalty = Math.max(0, visibleTextBottomGap - 12) * 34;
      const failedCandidatePenalty = Math.max(0, visibleItemBottomGap - BALANCED_FAILED_GAP) * 150 + Math.max(0, visibleTextBottomGap - 25) * 180;
      const wrapperOnlyPenalty = categoryBlockGap <= BALANCED_TARGET_MAX_GAP && visibleItemBottomGap >= 20 ? 900 + (visibleItemBottomGap - 20) * 90 : 0;
      const looseGapPenalty = Math.max(0, visibleItemBottomGap - 24) * 44;
      const failedGapPenalty = Math.max(0, visibleItemBottomGap - 50) * 60;
      const longestFillRatio = measurement.flowHeight > 0 ? measurement.longestColumnBottom / measurement.flowHeight : 0;
      const longestFillPenalty = Math.max(0, 0.97 - longestFillRatio) * 900;
      const averageFillPenalty = Math.max(0, 0.84 - measurement.visibleAverageFillRatio) * 900;
      const minFillPenalty = Math.max(0, 0.76 - measurement.visibleMinFillRatio) * 1800;
      const verySparseColumnPenalty = Math.max(0, 0.58 - measurement.visibleMinFillRatio) * 3200;
      const lastColumnPenalty = Math.max(0, 0.8 - measurement.visibleLastColumnFillRatio) * 720;
      const veryShortLastColumnPenalty = Math.max(0, 0.72 - measurement.visibleLastColumnFillRatio) * 1200;
      const emptyColumnPenalty = Math.max(0, columns - measurement.measuredColumns) * 360;
      const sparseColumnPenalty = Math.max(0, 2 - blockCount / columns) * 95;
      const excessiveColumnPenalty = Math.max(0, columns - 3) * 34 + columns * 1.2;
      const tinyTextPenalty = Math.max(0, BALANCED_MIN_QUALITY_FONT_SCALE - fontScale) * 1800;
      const readableTextPenalty = Math.max(0, 0.88 - fontScale) * 460;
      const qualityTextPenalty = Math.max(0, 0.98 - fontScale) * 95;
      const veryLargeTextPenalty = Math.max(0, fontScale - 1.24) * 22;
      const sourceOrderPenalty = variant === "sourceRoundRobin" ? 10 : variant === "sourceSequential" ? 5 : 0;

      return (
        tightGapPenalty +
        targetGapPenalty +
        visibleGapPenalty +
        textGapPenalty +
        failedCandidatePenalty +
        wrapperOnlyPenalty +
        looseGapPenalty +
        failedGapPenalty +
        longestFillPenalty +
        averageFillPenalty +
        minFillPenalty +
        verySparseColumnPenalty +
        lastColumnPenalty +
        veryShortLastColumnPenalty +
        emptyColumnPenalty +
        sparseColumnPenalty +
        excessiveColumnPenalty +
        tinyTextPenalty +
        readableTextPenalty +
        qualityTextPenalty +
        veryLargeTextPenalty +
        sourceOrderPenalty +
        wrapDensity.penalty
      );
    }

    function getBalancedFallbackScore(
      columns: number,
      fontScale: number,
      measurement: CafeDesignAFitMeasurement,
      blockCount: number,
      wrapDensity: CafeAMenuWrapDensityDecision,
    ) {
      const overflowPenalty = measurement.overflow ? 1800 + Math.abs(Math.min(0, measurement.visibleContentBottomGap)) * 120 : 0;
      const visibleGapPenalty = Math.max(0, measurement.visibleItemBottomGap - 12) * 60;
      const readableTextPenalty = Math.max(0, BALANCED_MIN_QUALITY_FONT_SCALE - fontScale) * 520;
      const lastColumnPenalty = Math.max(0, 0.72 - measurement.visibleLastColumnFillRatio) * 180;
      const sparseColumnPenalty = Math.max(0, 2 - blockCount / columns) * 60;

      return overflowPenalty + visibleGapPenalty + readableTextPenalty + lastColumnPenalty + sparseColumnPenalty + columns * 1.5 + wrapDensity.penalty * 0.5;
    }

    function getBalancedFitState(columnCandidates: number[]) {
      let selectedState: CafeDesignAFitState | null = null;
      let selectedScore = Number.POSITIVE_INFINITY;
      let fallbackState: CafeDesignAFitState | null = null;
      let fallbackScore = Number.POSITIVE_INFINITY;
      const layoutVariants: readonly CafeDesignABalancedVariant[] = isRoundFocus
        ? ["sourceSequential"]
        : BALANCED_LAYOUT_VARIANTS;

      for (const columns of columnCandidates) {
        for (const fontScale of getTemplateFitFontCandidates(FIT_FONT_SCALE_CANDIDATES)) {
          const wrapCandidate = applyFitCandidate(columns, fontScale);
          const blockMeasurements = getBalancedBlockMeasurements(fitMenuElement);
          if (blockMeasurements.length === 0) continue;
          const fitsWidth = fitMenuElement.scrollWidth <= fitMenuElement.clientWidth + 1;

          for (const variant of layoutVariants) {
            const simulatedColumns = createBalancedSimulatedColumns(blockMeasurements, columns, variant);
            const measurement = getBalancedMeasurementFromColumns({
              boardElement: fitBoardElement,
              menuElement: fitMenuElement,
              columns: simulatedColumns,
              expectedColumns: columns,
              includeDomOverflow: false,
            });
            const candidateState = getFitStateFromMeasurement(
              columns,
              fontScale,
              wrapCandidate.scale,
              measurement.overflow || fontScale < BALANCED_MIN_QUALITY_FONT_SCALE ? "warning" : "fit",
              measurement,
              variant,
            );
            const nextFallbackScore = getBalancedFallbackScore(
              columns,
              fontScale,
              measurement,
              blockMeasurements.length,
              wrapCandidate.density,
            );

            if (fitsWidth && nextFallbackScore < fallbackScore) {
              fallbackScore = nextFallbackScore;
              fallbackState = candidateState;
            }

            if (!fitsWidth || measurement.overflow || fontScale < BALANCED_MIN_QUALITY_FONT_SCALE) continue;
            if (measurement.visibleAverageFillRatio < 0.78 || measurement.visibleMinFillRatio < 0.7) continue;

            const score = getBalancedFitScore(
              columns,
              fontScale,
              variant,
              measurement,
              blockMeasurements.length,
              wrapCandidate.density,
            );
            if (score < selectedScore) {
              selectedScore = score;
              selectedState = candidateState;
            }
          }
        }
      }

      return selectedState ?? fallbackState;
    }

    function getOrderedBalancedFitScore(
      columns: number,
      fontScale: number,
      measurement: CafeDesignAFitMeasurement,
      simulatedColumns: CafeDesignABalancedSimulatedColumn[],
      blockCount: number,
      wrapDensity: CafeAMenuWrapDensityDecision,
    ) {
      if (measurement.measuredColumns === 0) return Number.POSITIVE_INFINITY;

      const columnFillMetrics = getOrderedBalancedColumnFillMetrics(simulatedColumns, measurement.flowHeight);
      const longestVisibleGap = measurement.visibleContentBottomGap;
      const tightGapPenalty =
        longestVisibleGap < ORDERED_BALANCED_TARGET_MIN_VISIBLE_GAP
          ? (ORDERED_BALANCED_TARGET_MIN_VISIBLE_GAP - longestVisibleGap) * 1800
          : 0;
      const targetGapPenalty =
        longestVisibleGap > ORDERED_BALANCED_TARGET_MAX_VISIBLE_GAP
          ? Math.max(0, longestVisibleGap - ORDERED_BALANCED_TARGET_MAX_VISIBLE_GAP) * 6 +
            Math.max(0, longestVisibleGap - 48) * 8 +
            Math.max(0, longestVisibleGap - 120) * 12
          : Math.abs(longestVisibleGap - ORDERED_BALANCED_TARGET_VISIBLE_GAP) * 36;
      // Item, text, and price gaps describe the same longest-column empty area.
      // Keep them as gentle scale tie-breakers so they cannot overpower the
      // cross-column balance and create a nearly empty final column.
      const itemGapPenalty = Math.max(0, measurement.visibleItemBottomGap - 24) * 12;
      const textGapPenalty = Math.max(0, measurement.visibleTextBottomGap - 24) * 6;
      const priceGapPenalty = Math.max(0, measurement.visiblePriceBottomGap - 24) * 4;
      const averageFillPenalty = Math.max(0, 0.88 - measurement.visibleAverageFillRatio) * 1650;
      const minFillPenalty =
        Math.max(0, 0.72 - measurement.visibleMinFillRatio) * 2400 +
        Math.max(0, 0.52 - measurement.visibleMinFillRatio) * 12000 +
        Math.max(0, 0.34 - measurement.visibleMinFillRatio) * 24000;
      const firstColumnFillPenalty =
        Math.max(0, 0.82 - measurement.primaryFillRatio) * 3600 +
        Math.max(0, 0.9 - measurement.primaryFillRatio) * 1400 +
        Math.max(0, measurement.primaryBottomGap - 28) * 26;
      const secondColumnFillPenalty =
        columns >= 3
          ? Math.max(0, 0.58 - columnFillMetrics.secondFillRatio) * 1600 +
            Math.max(0, 0.68 - columnFillMetrics.secondFillRatio) * 600 +
            Math.max(0, columnFillMetrics.secondGap - 96) * 4 +
            Math.max(0, columnFillMetrics.secondGap - 180) * 6
          : Math.max(0, 0.74 - columnFillMetrics.secondFillRatio) * 1350 + Math.max(0, columnFillMetrics.secondGap - 96) * 8;
      const firstColumnIsShortestPenalty =
        columnFillMetrics.firstHeight <= columnFillMetrics.minHeight + 1 &&
        columnFillMetrics.maxHeight - columnFillMetrics.firstHeight > 40 &&
        columnFillMetrics.firstFillRatio < 0.42
          ? 14000 + (columnFillMetrics.maxHeight - columnFillMetrics.firstHeight) * 48
          : 0;
      const leftRhythmPenalty =
        Math.max(0, columnFillMetrics.secondHeight - columnFillMetrics.firstHeight - 40) * 26 +
        Math.max(0, columnFillMetrics.lastHeight - columnFillMetrics.firstHeight - 70) * 14;
      const singletonMiddlePenalty =
        columns >= 3 && columnFillMetrics.secondBlockCount <= 1 && columnFillMetrics.secondFillRatio < 0.42
          ? 1900 + Math.max(0, 0.42 - columnFillMetrics.secondFillRatio) * 2600 + Math.max(0, columnFillMetrics.secondGap - 40) * 18
          : 0;
      const fillVariancePenalty = columnFillMetrics.fillVariance * 3600;
      const lastColumnPenalty =
        Math.max(0, 0.76 - measurement.visibleLastColumnFillRatio) * 2200 +
        Math.max(0, 0.52 - measurement.visibleLastColumnFillRatio) * 12000;
      const veryShortLastColumnPenalty =
        Math.max(0, 0.62 - measurement.visibleLastColumnFillRatio) * 6000 +
        Math.max(0, 0.4 - measurement.visibleLastColumnFillRatio) * 5000;
      const emptyColumnPenalty = Math.max(0, columns - measurement.measuredColumns) * 420;
      const sparseColumnPenalty = Math.max(0, 1.6 - blockCount / columns) * 120;
      const excessiveColumnPenalty = Math.max(0, columns - 3) * 120 + columns * 1.4;
      const tinyTextPenalty = Math.max(0, ORDERED_BALANCED_MIN_QUALITY_FONT_SCALE - fontScale) * 2200;
      const readableTextPenalty = Math.max(0, 0.84 - fontScale) * 360;
      const qualityTextPenalty = Math.max(0, 0.92 - fontScale) * 70;
      const veryLargeTextPenalty = Math.max(0, fontScale - 1.24) * 24;
      const gapScale = getTemplateFitGapScale(fontScale, fitMenuElement.clientWidth);
      const crampedGapPenalty = Math.max(0, 0.64 - gapScale) * 1200;

      return (
        tightGapPenalty +
        targetGapPenalty +
        itemGapPenalty +
        textGapPenalty +
        priceGapPenalty +
        averageFillPenalty +
        minFillPenalty +
        firstColumnFillPenalty +
        secondColumnFillPenalty +
        firstColumnIsShortestPenalty +
        leftRhythmPenalty +
        singletonMiddlePenalty +
        fillVariancePenalty +
        lastColumnPenalty +
        veryShortLastColumnPenalty +
        emptyColumnPenalty +
        sparseColumnPenalty +
        excessiveColumnPenalty +
        tinyTextPenalty +
        readableTextPenalty +
        qualityTextPenalty +
        veryLargeTextPenalty +
        crampedGapPenalty +
        wrapDensity.penalty
      );
    }

    function getOrderedBalancedFallbackScore(
      columns: number,
      fontScale: number,
      measurement: CafeDesignAFitMeasurement,
      blockCount: number,
      wrapDensity: CafeAMenuWrapDensityDecision,
    ) {
      const overflowPenalty = measurement.overflow ? 100000 + Math.abs(Math.min(0, measurement.visibleContentBottomGap)) * 500 : 0;
      const visibleGapPenalty = Math.max(0, measurement.visibleContentBottomGap - 12) * 72;
      const readableTextPenalty = Math.max(0, ORDERED_BALANCED_MIN_QUALITY_FONT_SCALE - fontScale) * 650;
      const lastColumnPenalty = Math.max(0, 0.62 - measurement.visibleLastColumnFillRatio) * 260;
      const sparseColumnPenalty = Math.max(0, 1.6 - blockCount / columns) * 80;

      return overflowPenalty + visibleGapPenalty + readableTextPenalty + lastColumnPenalty + sparseColumnPenalty + columns * 2 + wrapDensity.penalty * 0.5;
    }

    function getOrderedBalancedFingerprint(blockMeasurements: CafeDesignABalancedBlockMeasurement[]) {
      const fontStatus = "fonts" in document ? document.fonts.status : "unsupported";
      const categorySignature = blockMeasurements.map((block) => block.key).join(",");
      const boardRect = fitBoardElement.getBoundingClientRect();
      const menuRect = fitMenuElement.getBoundingClientRect();
      const visualViewport = window.visualViewport;

      return [
        layoutMode,
        getOrderedBalancedBucketedMetric(window.innerWidth, ORDERED_BALANCED_VIEWPORT_BUCKET),
        getOrderedBalancedBucketedMetric(window.innerHeight, ORDERED_BALANCED_VIEWPORT_BUCKET),
        getOrderedBalancedBucketedMetric(visualViewport?.width ?? window.innerWidth, ORDERED_BALANCED_VIEWPORT_BUCKET),
        getOrderedBalancedBucketedMetric(visualViewport?.height ?? window.innerHeight, ORDERED_BALANCED_VIEWPORT_BUCKET),
        Math.round((window.devicePixelRatio || 1) * 20) / 20,
        Math.round((visualViewport?.scale ?? 1) * 20) / 20,
        getOrderedBalancedBucketedMetric(boardRect.width, ORDERED_BALANCED_SIZE_BUCKET),
        getOrderedBalancedBucketedMetric(boardRect.height, ORDERED_BALANCED_SIZE_BUCKET),
        getOrderedBalancedBucketedMetric(menuRect.width, ORDERED_BALANCED_SIZE_BUCKET),
        density,
        visibleItemCount,
        visibleFitBlockCount,
        hasVisibleItemImages ? "image-menu" : "text-menu",
        visibleImageSignature,
        categorySignature,
        visibleCopySignature,
        copyFitBasis,
        twoFieldBoostEnabled,
        orderedBalancedPriceOptionSignature,
        fontStatus,
      ].join("|");
    }

    function getOrderedBalancedViewportColumnRejectKey(columns: number) {
      const boardRect = fitBoardElement.getBoundingClientRect();
      const menuRect = fitMenuElement.getBoundingClientRect();
      const visualViewport = window.visualViewport;

      return [
        "viewport",
        layoutMode,
        getOrderedBalancedBucketedMetric(window.innerWidth, ORDERED_BALANCED_VIEWPORT_BUCKET),
        getOrderedBalancedBucketedMetric(window.innerHeight, ORDERED_BALANCED_VIEWPORT_BUCKET),
        getOrderedBalancedBucketedMetric(visualViewport?.width ?? window.innerWidth, ORDERED_BALANCED_VIEWPORT_BUCKET),
        getOrderedBalancedBucketedMetric(visualViewport?.height ?? window.innerHeight, ORDERED_BALANCED_VIEWPORT_BUCKET),
        Math.round((window.devicePixelRatio || 1) * 20) / 20,
        Math.round((visualViewport?.scale ?? 1) * 20) / 20,
        getOrderedBalancedBucketedMetric(boardRect.width, ORDERED_BALANCED_SIZE_BUCKET),
        getOrderedBalancedBucketedMetric(boardRect.height, ORDERED_BALANCED_SIZE_BUCKET),
        getOrderedBalancedBucketedMetric(menuRect.width, ORDERED_BALANCED_SIZE_BUCKET),
        density,
        visibleItemCount,
        visibleFitBlockCount,
        hasVisibleItemImages ? "image-menu" : "text-menu",
        visibleImageSignature,
        `columns:${columns}`,
      ].join("|");
    }

    function getOrderedBalancedColumnRejectKeys(orderedBalancedFingerprint: string, columns: number) {
      const keys = [getOrderedBalancedViewportColumnRejectKey(columns)];
      if (orderedBalancedFingerprint) keys.push(`${orderedBalancedFingerprint}|columns:${columns}`);
      return keys;
    }

    function isOrderedBalancedColumnRejected(orderedBalancedFingerprint: string, columns: number) {
      return getOrderedBalancedColumnRejectKeys(orderedBalancedFingerprint, columns).some((key) =>
        orderedBalancedRejectedColumnRef.current.has(key)
      );
    }

    function getOrderedBalancedEffectiveColumnCandidates(columnCandidates: number[], orderedBalancedFingerprint: string) {
      const rejectedTwoColumns = isOrderedBalancedColumnRejected(orderedBalancedFingerprint, 2);
      const candidates = columnCandidates.filter((columns) => !isOrderedBalancedColumnRejected(orderedBalancedFingerprint, columns));
      if (rejectedTwoColumns && visibleFitBlockCount >= 3 && !candidates.includes(3) && !isOrderedBalancedColumnRejected(orderedBalancedFingerprint, 3)) {
        return [3, ...candidates];
      }
      return candidates;
    }

    function isActualPartitionRejected(columns: number, breaks: string) {
      return isAdaptiveFit && failedAdaptivePartitionsRef.current.has([visibleCopySignature, window.innerWidth, window.innerHeight, columns, breaks].join("|"));
    }

    function getOrderedBalancedFitState(columnCandidates: number[]) {
      let preferredSelectedState: CafeDesignAFitState | null = null;
      let preferredSelectedScore = Number.POSITIVE_INFINITY;
      let preferredReadableFallbackState: CafeDesignAFitState | null = null;
      let preferredReadableFallbackScore = Number.POSITIVE_INFINITY;
      let rescueSelectedState: CafeDesignAFitState | null = null;
      let rescueSelectedScore = Number.POSITIVE_INFINITY;
      let preferredFallbackState: CafeDesignAFitState | null = null;
      let preferredFallbackScore = Number.POSITIVE_INFINITY;
      let rescueFallbackState: CafeDesignAFitState | null = null;
      let rescueFallbackScore = Number.POSITIVE_INFINITY;
      let emergencyState: CafeDesignAFitState | null = null;
      let emergencyScore = Number.POSITIVE_INFINITY;
      let preferredSelectedOrderTier = Number.POSITIVE_INFINITY;
      let preferredReadableFallbackOrderTier = Number.POSITIVE_INFINITY;
      let rescueSelectedOrderTier = Number.POSITIVE_INFINITY;
      let preferredFallbackOrderTier = Number.POSITIVE_INFINITY;
      let rescueFallbackOrderTier = Number.POSITIVE_INFINITY;
      let emergencyOrderTier = Number.POSITIVE_INFINITY;

      const baseBlockMeasurements = getBalancedBlockMeasurements(fitMenuElement);
      if (baseBlockMeasurements.length === 0) return null;

      const orderedBalancedFingerprint = getOrderedBalancedFingerprint(baseBlockMeasurements);
      const cachedState = orderedBalancedFitCacheRef.current.get(orderedBalancedFingerprint);
      if (
        cachedState &&
        canRetainTemplateFitState(cachedState) &&
        columnCandidates.includes(cachedState.columns) &&
        !isActualPartitionRejected(cachedState.columns, cachedState.orderedBalancedBreaks) &&
        (isAdaptiveFit || cachedState.columns <= ONE_PAGE_PREFERRED_MAX_MENU_COLUMNS) &&
        !orderedBalancedRejectedCandidateRef.current.has(getOrderedBalancedCandidateKey(cachedState)) &&
        !isOrderedBalancedColumnRejected(orderedBalancedFingerprint, cachedState.columns)
      ) {
        return cachedState;
      }
      const effectiveColumnCandidates = getOrderedBalancedEffectiveColumnCandidates(columnCandidates, orderedBalancedFingerprint);

      const menuWidth = fitMenuElement.clientWidth;
      const clippingTargetHeight = Math.min(
        fitMenuElement.clientHeight,
        Math.max(0, getCafeAClippingBottom(fitBoardElement, fitMenuElement) - fitMenuElement.getBoundingClientRect().top),
      );
      const targetHeight = clippingTargetHeight && clippingTargetHeight > 0 ? clippingTargetHeight : fitMenuElement.clientHeight || undefined;
      const fitsWidth = fitMenuElement.scrollWidth <= fitMenuElement.clientWidth + 1;
      const fontScaleCandidates = getTemplateFitFontCandidates(getOrderedBalancedFitFontScaleCandidates(data.previewDevice === "tablet", menuWidth));

      for (const columns of effectiveColumnCandidates) {
        if (isOrderedBalancedColumnRejected(orderedBalancedFingerprint, columns)) continue;
        const isRescueColumnCount = columns > ONE_PAGE_PREFERRED_MAX_MENU_COLUMNS;
        for (const fontScale of fontScaleCandidates) {
          const candidateGapScale = getTemplateFitGapScale(fontScale, fitMenuElement.clientWidth);
          const isCandidateRejected = (breakIndices: readonly number[]) =>
            isActualPartitionRejected(columns, breakIndices.join(",")) || orderedBalancedRejectedCandidateRef.current.has(
              getOrderedBalancedCandidateKeyFromParts({
                orderedBalancedFingerprint,
                columns,
                fontScale,
                gapScale: candidateGapScale,
                orderedBalancedBreaks: breakIndices.join(","),
              }),
            );

          const wrapCandidate = applyFitCandidate(columns, fontScale);
          const blockMeasurements = getBalancedBlockMeasurements(fitMenuElement);
          const columnTargetHeights = getOrderedBalancedColumnTargetHeights(
            fitBoardElement,
            fitMenuElement,
            columns,
            targetHeight,
            ORDERED_BALANCED_CROP_TOLERANCE,
          );
          const simulatedColumnCandidates = getOrderedBalancedContiguousColumnCandidates(
            blockMeasurements,
            columns,
            targetHeight,
            isCandidateRejected,
            columnTargetHeights,
          );

          for (const simulatedColumns of simulatedColumnCandidates) {
            const orderedBalancedBreaks = getOrderedBalancedBreaksFromColumns(simulatedColumns);
            const measurement = getBalancedMeasurementFromColumns({
              boardElement: fitBoardElement,
              menuElement: fitMenuElement,
              columns: simulatedColumns,
              expectedColumns: columns,
              includeDomOverflow: false,
              cropTolerance: ORDERED_BALANCED_CROP_TOLERANCE,
              includeClippingBottom: true,
            });
            const candidateState = getFitStateFromMeasurement(
              columns,
              fontScale,
              wrapCandidate.scale,
              measurement.overflow || fontScale < ORDERED_BALANCED_MIN_QUALITY_FONT_SCALE ? "warning" : "fit",
              measurement,
              DEFAULT_BALANCED_VARIANT,
              orderedBalancedBreaks,
              orderedBalancedFingerprint,
            );
            const candidateOrderTier = getOnePageCategoryOrderTier(orderedBalancedBreaks, baseBlockMeasurements);
            if (isActualPartitionRejected(columns, candidateState.orderedBalancedBreaks) || orderedBalancedRejectedCandidateRef.current.has(getOrderedBalancedCandidateKey(candidateState))) continue;
            if (!fitsWidth) continue;

            const blockOverflow = hasOrderedBalancedAtomicBlockOverflow(
              simulatedColumns,
              targetHeight ?? measurement.flowHeight,
              ORDERED_BALANCED_CROP_TOLERANCE,
              columnTargetHeights,
            );
            if (blockOverflow) continue;

            const nextFallbackScore = getOrderedBalancedFallbackScore(
              columns,
              fontScale,
              measurement,
              baseBlockMeasurements.length,
              wrapCandidate.density,
            );
            if (measurement.overflow) {
              const nextEmergencyScore = nextFallbackScore + Math.max(0, -measurement.visibleContentBottomGap) * 1200 + 250000;
              if (
                !emergencyState ||
                isOnePageCategoryOrderCandidatePreferred({
                  candidateOrderTier,
                  currentOrderTier: emergencyOrderTier,
                  sameTierCandidateIsBetter: isOrderedBalancedCandidateBetter({
                  candidateScore: nextEmergencyScore,
                  candidateState,
                  currentScore: emergencyScore,
                  currentState: emergencyState,
                  }),
                })
              ) {
                emergencyScore = nextEmergencyScore;
                emergencyState = candidateState;
                emergencyOrderTier = candidateOrderTier;
              }
              continue;
            }

            const currentFallbackState = isRescueColumnCount ? rescueFallbackState : preferredFallbackState;
            const currentFallbackScore = isRescueColumnCount ? rescueFallbackScore : preferredFallbackScore;
            const currentFallbackOrderTier = isRescueColumnCount ? rescueFallbackOrderTier : preferredFallbackOrderTier;
            if (
              !currentFallbackState ||
              isOnePageCategoryOrderCandidatePreferred({
                candidateOrderTier,
                currentOrderTier: currentFallbackOrderTier,
                sameTierCandidateIsBetter: isOrderedBalancedCandidateBetter({
                  candidateScore: nextFallbackScore,
                  candidateState,
                  currentScore: currentFallbackScore,
                  currentState: currentFallbackState,
                }),
              })
            ) {
              if (isRescueColumnCount) {
                rescueFallbackScore = nextFallbackScore;
                rescueFallbackState = candidateState;
                rescueFallbackOrderTier = candidateOrderTier;
              } else {
                preferredFallbackScore = nextFallbackScore;
                preferredFallbackState = candidateState;
                preferredFallbackOrderTier = candidateOrderTier;
              }
            }

            if (fontScale < ORDERED_BALANCED_MIN_QUALITY_FONT_SCALE) continue;
            if (
              !isRescueColumnCount &&
              (!preferredReadableFallbackState ||
                isOnePageCategoryOrderCandidatePreferred({
                  candidateOrderTier,
                  currentOrderTier: preferredReadableFallbackOrderTier,
                  sameTierCandidateIsBetter: isOrderedBalancedCandidateBetter({
                    candidateScore: nextFallbackScore,
                    candidateState,
                    currentScore: preferredReadableFallbackScore,
                    currentState: preferredReadableFallbackState,
                  }),
                }))
            ) {
              preferredReadableFallbackScore = nextFallbackScore;
              preferredReadableFallbackState = candidateState;
              preferredReadableFallbackOrderTier = candidateOrderTier;
            }
            if (measurement.visibleAverageFillRatio < 0.56 || measurement.visibleMinFillRatio < 0.25) continue;

            const score = getOrderedBalancedFitScore(
              columns,
              fontScale,
              measurement,
              simulatedColumns,
              baseBlockMeasurements.length,
              wrapCandidate.density,
            );
            const currentSelectedState = isRescueColumnCount ? rescueSelectedState : preferredSelectedState;
            const currentSelectedScore = isRescueColumnCount ? rescueSelectedScore : preferredSelectedScore;
            const currentSelectedOrderTier = isRescueColumnCount ? rescueSelectedOrderTier : preferredSelectedOrderTier;
            if (
              !currentSelectedState ||
              isOnePageCategoryOrderCandidatePreferred({
                candidateOrderTier,
                currentOrderTier: currentSelectedOrderTier,
                sameTierCandidateIsBetter: isOrderedBalancedCandidateBetter({
                  candidateScore: score,
                  candidateState,
                  currentScore: currentSelectedScore,
                  currentState: currentSelectedState,
                }),
              })
            ) {
              if (isRescueColumnCount) {
                rescueSelectedScore = score;
                rescueSelectedState = candidateState;
                rescueSelectedOrderTier = candidateOrderTier;
              } else {
                preferredSelectedScore = score;
                preferredSelectedState = candidateState;
                preferredSelectedOrderTier = candidateOrderTier;
              }
            }
          }
        }
      }

      // Keep the fixed brand rail plus menu within four total columns whenever a
      // readable, non-overflowing three-menu-column candidate exists. A fourth
      // menu column (five total) is a rescue path only when the preferred tier
      // cannot produce an acceptable fit.
      const tierState = selectOnePageFitTierState({
        preferredSelectedState,
        preferredReadableFallbackState,
        rescueSelectedState,
        preferredFallbackState,
        rescueFallbackState,
        emergencyState,
      });
      const nextState = tierState;
      if (!nextState) return null;
      const currentState = fitStateRef.current;
      if (
        canRetainTemplateFitState(currentState) &&
        columnCandidates.includes(currentState.columns) &&
        !isActualPartitionRejected(currentState.columns, currentState.orderedBalancedBreaks) &&
        !isOrderedBalancedColumnRejected(orderedBalancedFingerprint, currentState.columns) &&
        !orderedBalancedRejectedCandidateRef.current.has(getOrderedBalancedCandidateKey(currentState)) &&
        shouldKeepOrderedBalancedSettledCandidate(currentState, nextState)
      ) {
        return currentState;
      }
      if (!nextState.overflow && nextState.orderedBalancedFingerprint) {
        orderedBalancedFitCacheRef.current.set(nextState.orderedBalancedFingerprint, nextState);
      }

      return nextState;
    }

    function measureFit() {
      measurePending = false;
      if (cancelled || isMeasuring) return;
      isMeasuring = true;
      let restoreReference: (() => void) | undefined;
      const previousFeaturedShare = fitBoardElement.style.getPropertyValue("--fit-featured-column-share");
      const previousGridTracks = fitBoardElement.style.gridTemplateColumns;

      try {
        const isDesktopFitActive = window.matchMedia(isAdaptiveFit ? "(min-width: 768px)" : "(min-width: 1024px)").matches;
        if (!isDesktopFitActive) {
          updateFitState(DEFAULT_FIT_STATE);
          return;
        }

        if (layoutMode === "orderedBalancedFit" && "fonts" in document && document.fonts.status !== "loaded") {
          if (!fontReadyScheduled) {
            fontReadyScheduled = true;
            void document.fonts.ready.then(() => {
              if (!cancelled) scheduleMeasure();
            });
          }
          return;
        }

        const menuWidth = fitMenuElement.clientWidth;
        if (menuWidth <= 0 || fitMenuElement.clientHeight <= 0) return;
        // Only synchronous candidate measurement sees the three-field reference.
        // Restore before paint; hidden fields never reserve visible blank rows.
        if (onePageRhythmMode === "fit" && copyFitBasis === "three-field") restoreReference = beginCafeAThreePartReference(fitBoardElement);

        const previousColumns = fitBoardElement.style.getPropertyValue("--fit-columns");
        const previousFontScale = fitBoardElement.style.getPropertyValue("--fit-font-scale");
        const previousGapScale = fitBoardElement.style.getPropertyValue("--fit-gap-scale");
        const previousMenuFontScale = fitBoardElement.style.getPropertyValue("--fit-menu-font-scale");
        const previousMenuWrapScale = fitBoardElement.style.getPropertyValue("--fit-menu-wrap-scale");
        const previousMenuGapScale = fitBoardElement.style.getPropertyValue("--fit-menu-gap-scale");
        const previousOrderedFitMenuVisualScale = fitBoardElement.style.getPropertyValue("--ordered-fit-menu-visual-scale");
        const previousOrderedBalancedMenuVisualScale = fitBoardElement.style.getPropertyValue("--ordered-balanced-menu-visual-scale");
        const previousOrderedFitFinalFillCompensation = fitBoardElement.style.getPropertyValue("--ordered-fit-final-fill-compensation");
        const previousOrderedFitItemRhythmScale = fitBoardElement.style.getPropertyValue("--ordered-fit-item-rhythm-scale");
        const previousOrderedFitCategoryRhythmScale = fitBoardElement.style.getPropertyValue("--ordered-fit-category-rhythm-scale");
        const previousOrderedFitTextRhythmScale = fitBoardElement.style.getPropertyValue("--ordered-fit-text-rhythm-scale");
        const baseColumnCandidates =
          isRoundFocus
            ? getOrderedBalancedWidgetFitColumnCandidates(menuWidth, visibleFitBlockCount, visibleItemCount).filter((columns) => columns <= 4)
            : layoutMode === "orderedFit"
            ? getOrderedFitColumnCandidates(menuWidth)
            : layoutMode === "orderedBalancedFit" && visibleWidgetCount > 0
              ? isMochaForest && menuWidth >= 760
                ? [3]
                : getOrderedBalancedWidgetFitColumnCandidates(menuWidth, visibleFitBlockCount, visibleItemCount)
              : hasVisibleItemImages
                ? getImageMenuColumnCandidates(menuWidth, visibleFitBlockCount, imageMenuMaximumColumns)
                : layoutMode === "orderedBalancedFit"
                  ? getOrderedBalancedFitColumnCandidates(menuWidth, visibleFitBlockCount, visibleItemCount, isAdaptiveFit)
                  : getBalancedFitColumnCandidates(menuWidth, visibleFitBlockCount);
        const menuSizing = getComputedStyle(fitMenuElement);
        const menuColumnGap = parseFloat(menuSizing.columnGap) || 0;
        const minimumRescueWidth = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) * 12;
        const rescueGridColumns = isRoundFocus ? 5 : 4;
        const canUseReadableRescue = failedAdaptiveRescueSessionRef.current !== [visibleCopySignature, window.innerWidth, window.innerHeight].join("|") && visibleFitBlockCount >= 4 &&
          getOrderedFlowColumnWidth(menuWidth, parseFloat(menuSizing.paddingLeft) || 0, parseFloat(menuSizing.paddingRight) || 0, menuColumnGap, rescueGridColumns) >= minimumRescueWidth;
        const columnCandidates = isAdaptiveFit
          ? orderOnePageMenuColumnCandidates([...(isPanelFlow ? [1] : []), ...baseColumnCandidates.filter((columns) => columns < 4 || canUseReadableRescue), ...(canUseReadableRescue ? [4] : [])])
          : baseColumnCandidates;
        if (layoutMode === "orderedFit") {
          const orderedFitSessionKey = [layoutInputSignature, Math.round(menuWidth), columnCandidates.join(",")].join("|");
          if (orderedFitBackoffLimitRef.current.sessionKey !== orderedFitSessionKey) {
            orderedFitBackoffLimitRef.current = { sessionKey: orderedFitSessionKey, fontScaleByColumns: new Map() };
          }
        }
        let selectedState: CafeDesignAFitState | null = null;

        if (layoutMode === "orderedFit") {
          selectedState = getOrderedFitState(columnCandidates);
          // Before a rescue column, try real copy in the preferred widths.
          // Removing reference-only support may avoid an otherwise empty
          // fourth panel while preserving the shared readable type floors.
          if (isAdaptiveFit && restoreReference && selectedState && selectedState.columns > ONE_PAGE_PREFERRED_MAX_MENU_COLUMNS) {
            const referenceState = selectedState;
            restoreReference();
            restoreReference = undefined;
            fitBoardElement.dataset.fitCopyBasis = "actual";
            const actualState = getOrderedFitState(columnCandidates.filter((columns) => columns <= ONE_PAGE_PREFERRED_MAX_MENU_COLUMNS));
            if (actualState && shouldPreferActualCopyBeforeRescue(referenceState, actualState, ORDERED_FIT_MIN_STANDARD_FONT_SCALE)) {
              selectedState = actualState;
              setCopyFitBasis("actual");
            } else {
              fitBoardElement.dataset.fitCopyBasis = "three-field";
              restoreReference = beginCafeAThreePartReference(fitBoardElement);
            }
          }
        } else if (layoutMode === "orderedBalancedFit") {
          selectedState = getOrderedBalancedFitState(columnCandidates);
        } else {
          selectedState = getBalancedFitState(columnCandidates);
        }

        if (!selectedState) {
          const fallbackFontScale =
            layoutMode === "orderedFit"
              ? ORDERED_FIT_FONT_SCALE_CANDIDATES[ORDERED_FIT_FONT_SCALE_CANDIDATES.length - 1] ?? 0.64
              : layoutMode === "orderedBalancedFit"
                ? ORDERED_BALANCED_FIT_FONT_SCALE_CANDIDATES[ORDERED_BALANCED_FIT_FONT_SCALE_CANDIDATES.length - 1] ?? 0.64
                : FIT_FONT_SCALE_CANDIDATES[FIT_FONT_SCALE_CANDIDATES.length - 1] ?? 0.64;
          const effectiveFallbackColumnCandidates =
            layoutMode === "orderedBalancedFit" ? getOrderedBalancedEffectiveColumnCandidates(columnCandidates, "") : columnCandidates;
          const fallbackColumns = effectiveFallbackColumnCandidates[0] ?? columnCandidates[0] ?? DEFAULT_FIT_STATE.columns;
          const fallbackWrapCandidate = applyFitCandidate(fallbackColumns, fallbackFontScale);
          const orderedBalancedFallbackBlocks = layoutMode === "orderedBalancedFit" ? getBalancedBlockMeasurements(fitMenuElement) : [];
          const orderedBalancedFallbackFingerprint =
            layoutMode === "orderedBalancedFit" ? getOrderedBalancedFingerprint(orderedBalancedFallbackBlocks) : "";
          const orderedBalancedFallbackGapScale =
            layoutMode === "orderedBalancedFit" ? getTemplateFitGapScale(fallbackFontScale, fitMenuElement.clientWidth) : 1;
          const orderedBalancedFallbackTargetHeight =
            Math.min(fitMenuElement.clientHeight, Math.max(0, getCafeAClippingBottom(fitBoardElement, fitMenuElement) - fitMenuElement.getBoundingClientRect().top)) ||
            fitMenuElement.clientHeight ||
            undefined;
          const orderedBalancedFallbackColumnTargetHeights =
            layoutMode === "orderedBalancedFit"
              ? getOrderedBalancedColumnTargetHeights(
                  fitBoardElement,
                  fitMenuElement,
                  fallbackColumns,
                  orderedBalancedFallbackTargetHeight,
                  ORDERED_BALANCED_CROP_TOLERANCE,
                )
              : undefined;
          const isOrderedBalancedFallbackCandidateRejected =
            layoutMode === "orderedBalancedFit"
              ? (breakIndices: readonly number[]) =>
                  orderedBalancedRejectedCandidateRef.current.has(
                    getOrderedBalancedCandidateKeyFromParts({
                      orderedBalancedFingerprint: orderedBalancedFallbackFingerprint,
                      columns: fallbackColumns,
                      fontScale: fallbackFontScale,
                      gapScale: orderedBalancedFallbackGapScale,
                      orderedBalancedBreaks: breakIndices.join(","),
                    }),
                  )
              : undefined;
          const orderedBalancedFallbackColumns =
            layoutMode === "orderedBalancedFit"
              ? getOrderedBalancedContiguousColumns(
                    orderedBalancedFallbackBlocks,
                    fallbackColumns,
                    orderedBalancedFallbackTargetHeight,
                    isOrderedBalancedFallbackCandidateRejected,
                    orderedBalancedFallbackColumnTargetHeights,
                  )
              : [];
          const orderedBalancedFallbackMeasurement =
            layoutMode === "orderedBalancedFit"
              ? getBalancedMeasurementFromColumns({
                  boardElement: fitBoardElement,
                  menuElement: fitMenuElement,
                  columns: orderedBalancedFallbackColumns,
                  expectedColumns: fallbackColumns,
                  includeDomOverflow: false,
                  cropTolerance: ORDERED_BALANCED_CROP_TOLERANCE,
                  includeClippingBottom: true,
                })
              : null;
          selectedState = getFitStateFromMeasurement(
            fallbackColumns,
            fallbackFontScale,
            fallbackWrapCandidate.scale,
            "warning",
            layoutMode === "orderedFit"
              ? measureCafeAOrderedFit(fitBoardElement, fitMenuElement, fallbackColumns)
              : layoutMode === "orderedBalancedFit"
                ? orderedBalancedFallbackMeasurement ?? measureCafeABalancedFit(fitBoardElement, fitMenuElement, fallbackColumns)
                : measureCafeABalancedFit(fitBoardElement, fitMenuElement, fallbackColumns),
            DEFAULT_BALANCED_VARIANT,
            layoutMode === "orderedBalancedFit" ? getOrderedBalancedBreaksFromColumns(orderedBalancedFallbackColumns) : "",
            orderedBalancedFallbackFingerprint,
          );
        }

        if (previousColumns) {
          fitBoardElement.style.setProperty("--fit-columns", previousColumns);
        } else {
          fitBoardElement.style.removeProperty("--fit-columns");
        }
        if (previousFontScale) {
          fitBoardElement.style.setProperty("--fit-font-scale", previousFontScale);
        } else {
          fitBoardElement.style.removeProperty("--fit-font-scale");
        }
        if (previousGapScale) {
          fitBoardElement.style.setProperty("--fit-gap-scale", previousGapScale);
        } else {
          fitBoardElement.style.removeProperty("--fit-gap-scale");
        }
        if (previousMenuFontScale) {
          fitBoardElement.style.setProperty("--fit-menu-font-scale", previousMenuFontScale);
        } else {
          fitBoardElement.style.removeProperty("--fit-menu-font-scale");
        }
        if (previousMenuWrapScale) {
          fitBoardElement.style.setProperty("--fit-menu-wrap-scale", previousMenuWrapScale);
        } else {
          fitBoardElement.style.removeProperty("--fit-menu-wrap-scale");
        }
        if (previousMenuGapScale) {
          fitBoardElement.style.setProperty("--fit-menu-gap-scale", previousMenuGapScale);
        } else {
          fitBoardElement.style.removeProperty("--fit-menu-gap-scale");
        }
        if (previousOrderedFitMenuVisualScale) {
          fitBoardElement.style.setProperty("--ordered-fit-menu-visual-scale", previousOrderedFitMenuVisualScale);
        } else {
          fitBoardElement.style.removeProperty("--ordered-fit-menu-visual-scale");
        }
        if (previousOrderedBalancedMenuVisualScale) {
          fitBoardElement.style.setProperty("--ordered-balanced-menu-visual-scale", previousOrderedBalancedMenuVisualScale);
        } else {
          fitBoardElement.style.removeProperty("--ordered-balanced-menu-visual-scale");
        }
        if (previousOrderedFitFinalFillCompensation) {
          fitBoardElement.style.setProperty("--ordered-fit-final-fill-compensation", previousOrderedFitFinalFillCompensation);
        } else {
          fitBoardElement.style.removeProperty("--ordered-fit-final-fill-compensation");
        }
        if (previousOrderedFitItemRhythmScale) {
          fitBoardElement.style.setProperty("--ordered-fit-item-rhythm-scale", previousOrderedFitItemRhythmScale);
        } else {
          fitBoardElement.style.removeProperty("--ordered-fit-item-rhythm-scale");
        }
        if (previousOrderedFitCategoryRhythmScale) {
          fitBoardElement.style.setProperty("--ordered-fit-category-rhythm-scale", previousOrderedFitCategoryRhythmScale);
        } else {
          fitBoardElement.style.removeProperty("--ordered-fit-category-rhythm-scale");
        }
        if (previousOrderedFitTextRhythmScale) {
          fitBoardElement.style.setProperty("--ordered-fit-text-rhythm-scale", previousOrderedFitTextRhythmScale);
        } else {
          fitBoardElement.style.removeProperty("--ordered-fit-text-rhythm-scale");
        }
        updateFitState(selectedState);
      } finally {
        restoreReference?.();
        fitBoardElement.style.gridTemplateColumns = previousGridTracks;
        if (previousFeaturedShare) fitBoardElement.style.setProperty("--fit-featured-column-share", previousFeaturedShare);
        else fitBoardElement.style.removeProperty("--fit-featured-column-share");
        applyOrderedCanvasLayout(fitBoardElement, fitMenuElement);
        isMeasuring = false;
      }
    }

    function scheduleMeasure() {
      if (cancelled || isMeasuring) return;
      if (measurePending) return;
      measurePending = true;
      window.cancelAnimationFrame(frameId);
      if (layoutMode === "orderedBalancedFit") {
        frameId = window.requestAnimationFrame(() => {
          frameId = window.requestAnimationFrame(measureFit);
        });
        return;
      }

      frameId = window.requestAnimationFrame(measureFit);
    }

    const resizeObserver = new ResizeObserver(() => {
      cafeADebugCountersRef.current.resizeObserverCallbackCount += 1;
      scheduleMeasure();
    });
    resizeObserver.observe(fitBoardElement);
    resizeObserver.observe(fitMenuElement);
    scheduleMeasure();

    const handleViewportChange = () => {
      const nextViewportSignature = getViewportSignature();
      if (nextViewportSignature === viewportSignature) return;
      viewportSignature = nextViewportSignature;
      if (layoutMode === "orderedBalancedFit") {
        orderedBalancedFitCacheRef.current.clear();
        orderedBalancedSeenStateRef.current = { sessionKey: "", keys: new Set() };
        setOrderedBalancedValidationRevision((revision) => revision + 1);
      }
      scheduleMeasure();
    };
    const getViewportSignature = () => {
      const visualViewport = window.visualViewport;
      return [
        window.innerWidth,
        window.innerHeight,
        visualViewport?.width ?? window.innerWidth,
        visualViewport?.height ?? window.innerHeight,
        visualViewport?.scale ?? 1,
        visualViewport?.offsetTop ?? 0,
        visualViewport?.offsetLeft ?? 0,
      ].map((value) => Math.round(value * 100) / 100).join("|");
    };
    let viewportSignature = getViewportSignature();
    const viewportPollId =
      layoutMode === "orderedBalancedFit" && !isAdaptiveFit
        ? window.setInterval(() => {
            const nextViewportSignature = getViewportSignature();
            if (nextViewportSignature === viewportSignature) return;
            handleViewportChange();
          }, 250)
        : 0;
    window.addEventListener("resize", handleViewportChange);
    window.visualViewport?.addEventListener("resize", handleViewportChange);
    window.visualViewport?.addEventListener("scroll", handleViewportChange);

    if ("fonts" in document && document.fonts.status !== "loaded" && !fontReadyScheduled) {
      fontReadyScheduled = true;
      void document.fonts.ready.then(() => {
        if (cancelled) return;
        if (layoutMode === "orderedBalancedFit") {
          orderedBalancedSeenStateRef.current = { sessionKey: "", keys: new Set() };
        }
        scheduleMeasure();
      });
    }

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleViewportChange);
      window.visualViewport?.removeEventListener("resize", handleViewportChange);
      window.visualViewport?.removeEventListener("scroll", handleViewportChange);
      if (viewportPollId) window.clearInterval(viewportPollId);
      resizeObserver.disconnect();
    };
  }, [
    data.previewDevice,
    density,
    canRetainTemplateFitState,
    getTemplateFitGapScale,
    getTemplateFitFontCandidates,
    hasCoverSection,
    hasVisibleItemImages,
    imageMenuMaximumColumns,
    hasBoundedFitSpacing,
    isAdaptiveFit,
    isPanelFlow,
    isMochaForest,
    isRoundFocus,
    layoutInputSignature,
    layoutMode,
    orderedBalancedFitRevision,
    onePageRhythmMode,
    orderedBalancedPriceOptionSignature,
    orderedBalancedValidationRevision,
    visibleImageSignature,
    visibleItemCount,
    visibleFitBlockCount,
    visibleWidgetCount,
    visiblePageGroups.length,
    visibleCopySignature,
    copyFitBasis,
    twoFieldBoostEnabled,
  ]);

  useEffect(() => {
    // Adaptive fitting has one owner: primary measurement + presentation crop
    // safety. Legacy category/reference validators must not compete with it.
    if (isAdaptiveFit) return;
    if (layoutMode !== "balanced" && layoutMode !== "orderedBalancedFit") return;
    const boardElement = desktopFitBoardRef.current;
    const menuElement = desktopFitMenuRef.current;
    if (!boardElement || !menuElement) return;
    const validationBoardElement = boardElement;
    const validationMenuElement = menuElement;
    if (layoutMode === "orderedBalancedFit" && fitState.status === "idle") return;
    let cancelled = false;
    function rejectOrderedBalancedCandidate(state: CafeDesignAFitState) {
      orderedBalancedRejectedCandidateRef.current.add(getOrderedBalancedCandidateKey(state));
    }

    function createOrderedBalancedValidationFitState({
      columns,
      fontScale,
      wrapScale,
      status,
      measurement,
      orderedBalancedBreaks,
      orderedBalancedFingerprint,
    }: {
      columns: number;
      fontScale: number;
      wrapScale: number;
      status: CafeDesignAFitState["status"];
      measurement: CafeDesignAFitMeasurement;
      orderedBalancedBreaks: string;
      orderedBalancedFingerprint: string;
    }): CafeDesignAFitState {
      return {
        columns,
        fontScale,
        wrapScale,
        gapScale: getTemplateFitGapScale(fontScale, validationMenuElement.clientWidth),
        balancedVariant: DEFAULT_BALANCED_VARIANT,
        orderedBalancedBreaks,
        orderedBalancedFingerprint,
        status,
        measuredColumns: measurement.measuredColumns,
        boardInnerHeight: measurement.boardInnerHeight,
        flowHeight: measurement.flowHeight,
        primaryColumnBottom: measurement.primaryColumnBottom,
        primaryBottomGap: measurement.primaryBottomGap,
        longestColumnBottom: measurement.longestColumnBottom,
        primaryFillRatio: measurement.primaryFillRatio,
        averageFillRatio: measurement.averageFillRatio,
        minFillRatio: measurement.minFillRatio,
        lastColumnFillRatio: measurement.lastColumnFillRatio,
        bottomGap: measurement.bottomGap,
        contentGap: measurement.contentGap,
        itemBoxGap: measurement.itemBoxGap,
        textVisualGap: measurement.textVisualGap,
        categoryBlockGap: measurement.categoryBlockGap,
        visibleItemBottomGap: measurement.visibleItemBottomGap,
        visibleTextBottomGap: measurement.visibleTextBottomGap,
        visiblePriceBottomGap: measurement.visiblePriceBottomGap,
        visibleContentBottomGap: measurement.visibleContentBottomGap,
        visibleAverageFillRatio: measurement.visibleAverageFillRatio,
        visibleMinFillRatio: measurement.visibleMinFillRatio,
        visibleLastColumnFillRatio: measurement.visibleLastColumnFillRatio,
        boardInnerRight: measurement.boardInnerRight,
        rightmostMenuNameRight: measurement.rightmostMenuNameRight,
        rightmostSecondaryRight: measurement.rightmostSecondaryRight,
        rightmostPriceRight: measurement.rightmostPriceRight,
        rightmostChipRight: measurement.rightmostChipRight,
        rightmostCategoryRight: measurement.rightmostCategoryRight,
        rightSafetyGap: measurement.rightSafetyGap,
        overflow: measurement.overflow,
      };
    }

    function getOrderedBalancedWidgetSafeBreakState(baseState: CafeDesignAFitState) {
      const blocks = getBalancedBlockMeasurements(validationMenuElement);
      const widgetIndex = blocks.findIndex((block) => block.blockType === "widget");
      const breakCount = Math.max(0, Math.min(baseState.columns, blocks.length) - 1);

      if (widgetIndex <= 0 || breakCount <= 0) return null;

      const targetHeight =
        Math.min(
          validationMenuElement.clientHeight,
          Math.max(0, getCafeAClippingBottom(validationBoardElement, validationMenuElement) - validationMenuElement.getBoundingClientRect().top),
        ) || validationMenuElement.clientHeight;
      const columnTargetHeights = getOrderedBalancedColumnTargetHeights(
        validationBoardElement,
        validationMenuElement,
        baseState.columns,
        targetHeight,
        ORDERED_BALANCED_CROP_TOLERANCE,
      );
      const candidateBreakSets: number[][] = [];
      const selectedBreaks: number[] = [];

      function visit(nextBreakStart: number, remainingBreaks: number) {
        if (remainingBreaks === 0) {
          if (selectedBreaks.includes(widgetIndex)) candidateBreakSets.push([...selectedBreaks]);
          return;
        }

        const maxBreak = blocks.length - remainingBreaks;
        for (let breakIndex = nextBreakStart; breakIndex <= maxBreak; breakIndex += 1) {
          selectedBreaks.push(breakIndex);
          visit(breakIndex + 1, remainingBreaks - 1);
          selectedBreaks.pop();
        }
      }

      visit(1, breakCount);

      let bestState: CafeDesignAFitState | null = null;
      let bestScore = Number.POSITIVE_INFINITY;

      for (const breakIndices of candidateBreakSets) {
        const simulatedColumns = createOrderedBalancedColumnsFromBreakIndices(blocks, baseState.columns, breakIndices);
        if (hasOrderedBalancedAtomicBlockOverflow(simulatedColumns, targetHeight, ORDERED_BALANCED_CROP_TOLERANCE, columnTargetHeights)) continue;

        const orderedBalancedBreaks = getOrderedBalancedBreaksFromColumns(simulatedColumns);
        const measurement = getBalancedMeasurementFromColumns({
          boardElement: validationBoardElement,
          menuElement: validationMenuElement,
          columns: simulatedColumns,
          expectedColumns: baseState.columns,
          includeDomOverflow: false,
          cropTolerance: ORDERED_BALANCED_CROP_TOLERANCE,
          includeClippingBottom: true,
        });
        const candidateState = createOrderedBalancedValidationFitState({
          columns: baseState.columns,
          fontScale: baseState.fontScale,
          wrapScale: baseState.wrapScale,
          status: measurement.overflow || baseState.fontScale < ORDERED_BALANCED_MIN_QUALITY_FONT_SCALE ? "warning" : "fit",
          measurement,
          orderedBalancedBreaks,
          orderedBalancedFingerprint: baseState.orderedBalancedFingerprint,
        });

        if (orderedBalancedRejectedCandidateRef.current.has(getOrderedBalancedCandidateKey(candidateState))) continue;

        const score =
          (measurement.overflow ? 1_000_000 : 0) +
          Math.max(0, ORDERED_BALANCED_TARGET_MIN_VISIBLE_GAP - measurement.visibleContentBottomGap) * 4000 +
          Math.max(0, 0.58 - measurement.visibleMinFillRatio) * 1600 +
          Math.max(0, 0.62 - measurement.visibleLastColumnFillRatio) * 900 +
          Math.abs(0.78 - measurement.visibleAverageFillRatio) * 220;

        if (
          !bestState ||
          isOrderedBalancedCandidateBetter({
            candidateScore: score,
            candidateState,
            currentScore: bestScore,
            currentState: bestState,
          })
        ) {
          bestScore = score;
          bestState = candidateState;
        }
      }

      return bestState;
    }

    const frameId = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (cancelled) return;
        let measurement =
          layoutMode === "orderedBalancedFit"
            ? measureCafeABalancedFit(boardElement, menuElement, fitState.columns, false, ORDERED_BALANCED_CROP_TOLERANCE, true)
            : measureCafeABalancedFit(boardElement, menuElement, fitState.columns);
        if (layoutMode === "orderedBalancedFit") {
          const actualCropMeasurement = getCafeAActualDomCropMeasurement(boardElement, menuElement, ORDERED_BALANCED_CROP_TOLERANCE);
          const actualCropDetected = actualCropMeasurement.overflow;
          if (actualCropDetected) {
            rejectOrderedBalancedCandidate(fitState);
            if (fitState.orderedBalancedFingerprint) {
              orderedBalancedFitCacheRef.current.delete(fitState.orderedBalancedFingerprint);
            }
            const widgetSafeBreakState = getOrderedBalancedWidgetSafeBreakState(fitState);
            if (widgetSafeBreakState) {
              fitStateRef.current = widgetSafeBreakState;
              setFitState(widgetSafeBreakState);
              if (!widgetSafeBreakState.overflow && widgetSafeBreakState.orderedBalancedFingerprint) {
                orderedBalancedFitCacheRef.current.set(widgetSafeBreakState.orderedBalancedFingerprint, widgetSafeBreakState);
              }
              return;
            }
            setOrderedBalancedFitRevision((revision) => revision + 1);
            return;
          }
          // Mocha Forest has its own image-heavy panel balance. Escalating its font
          // scale again here competes with the primary fit pass and can oscillate
          // between otherwise safe candidates, leaving the loading cover visible.
          // Single-page templates keep their own bounded rhythm, without a second
          // whitespace-driven enlargement pass. DOM-crop safety still runs above.
          if (!isMochaForest && !hasBoundedFitSpacing && actualCropMeasurement.bottomGap > 12) {
            const previousFontScale = boardElement.style.getPropertyValue("--fit-font-scale");
            const previousGapScale = boardElement.style.getPropertyValue("--fit-gap-scale");
            const previousMenuFontScale = boardElement.style.getPropertyValue("--fit-menu-font-scale");
            const previousMenuGapScale = boardElement.style.getPropertyValue("--fit-menu-gap-scale");
            const currentFontScale = fitState.fontScale;
            let nextFillState: CafeDesignAFitState | null = null;

            for (const candidateFontScale of getTemplateFitFontCandidates(ORDERED_BALANCED_FIT_FONT_SCALE_CANDIDATES)) {
              if (candidateFontScale <= currentFontScale + ORDERED_BALANCED_SCALE_EPSILON) continue;
              const candidateGapScale = getTemplateFitGapScale(candidateFontScale, menuElement.clientWidth);
              boardElement.style.setProperty("--fit-font-scale", String(candidateFontScale));
              boardElement.style.setProperty("--fit-gap-scale", String(candidateGapScale));
              boardElement.style.setProperty("--fit-menu-font-scale", String(candidateFontScale));
              boardElement.style.setProperty("--fit-menu-gap-scale", String(candidateGapScale));

              const candidateMeasurement = measureCafeABalancedFit(boardElement, menuElement, fitState.columns, false, ORDERED_BALANCED_CROP_TOLERANCE, true);
              const candidateActualCropMeasurement = getCafeAActualDomCropMeasurement(boardElement, menuElement, ORDERED_BALANCED_CROP_TOLERANCE);
              const candidateCropDetected =
                candidateActualCropMeasurement.overflow ||
                candidateActualCropMeasurement.bottomGap < ORDERED_BALANCED_FINAL_FILL_BOOST_MIN_GAP;
              if (candidateCropDetected) continue;
              if (candidateActualCropMeasurement.bottomGap >= actualCropMeasurement.bottomGap - ORDERED_BALANCED_GAP_IMPROVEMENT_EPSILON) continue;
              const actualBottomGap = roundFitMetric(candidateActualCropMeasurement.bottomGap);

              nextFillState = {
                ...fitState,
                fontScale: candidateFontScale,
                gapScale: getTemplateFitGapScale(candidateFontScale, menuElement.clientWidth),
                status: "fit",
                measuredColumns: candidateMeasurement.measuredColumns,
                boardInnerHeight: candidateMeasurement.boardInnerHeight,
                flowHeight: candidateMeasurement.flowHeight,
                primaryColumnBottom: candidateMeasurement.primaryColumnBottom,
                primaryBottomGap: candidateMeasurement.primaryBottomGap,
                longestColumnBottom: candidateMeasurement.longestColumnBottom,
                primaryFillRatio: candidateMeasurement.primaryFillRatio,
                averageFillRatio: candidateMeasurement.averageFillRatio,
                minFillRatio: candidateMeasurement.minFillRatio,
                lastColumnFillRatio: candidateMeasurement.lastColumnFillRatio,
                bottomGap: Math.min(candidateMeasurement.bottomGap, actualBottomGap),
                contentGap: Math.min(candidateMeasurement.contentGap, actualBottomGap),
                itemBoxGap: Math.min(candidateMeasurement.itemBoxGap, actualBottomGap),
                textVisualGap: Math.min(candidateMeasurement.textVisualGap, actualBottomGap),
                categoryBlockGap: candidateMeasurement.categoryBlockGap,
                visibleItemBottomGap: Math.min(candidateMeasurement.visibleItemBottomGap, actualBottomGap),
                visibleTextBottomGap: Math.min(candidateMeasurement.visibleTextBottomGap, actualBottomGap),
                visiblePriceBottomGap: Math.min(candidateMeasurement.visiblePriceBottomGap, actualBottomGap),
                visibleContentBottomGap: Math.min(candidateMeasurement.visibleContentBottomGap, actualBottomGap),
                visibleAverageFillRatio: candidateMeasurement.visibleAverageFillRatio,
                visibleMinFillRatio: candidateMeasurement.visibleMinFillRatio,
                visibleLastColumnFillRatio: candidateMeasurement.visibleLastColumnFillRatio,
                boardInnerRight: candidateActualCropMeasurement.boardInnerRight,
                rightmostMenuNameRight: candidateActualCropMeasurement.rightmostMenuNameRight,
                rightmostSecondaryRight: candidateActualCropMeasurement.rightmostSecondaryRight,
                rightmostPriceRight: candidateActualCropMeasurement.rightmostPriceRight,
                rightmostChipRight: candidateActualCropMeasurement.rightmostChipRight,
                rightmostCategoryRight: candidateActualCropMeasurement.rightmostCategoryRight,
                rightSafetyGap: candidateActualCropMeasurement.rightSafetyGap,
                overflow: false,
              };
              break;
            }

            if (previousFontScale) {
              boardElement.style.setProperty("--fit-font-scale", previousFontScale);
            } else {
              boardElement.style.removeProperty("--fit-font-scale");
            }
            if (previousGapScale) {
              boardElement.style.setProperty("--fit-gap-scale", previousGapScale);
            } else {
              boardElement.style.removeProperty("--fit-gap-scale");
            }
            if (previousMenuFontScale) {
              boardElement.style.setProperty("--fit-menu-font-scale", previousMenuFontScale);
            } else {
              boardElement.style.removeProperty("--fit-menu-font-scale");
            }
            if (previousMenuGapScale) {
              boardElement.style.setProperty("--fit-menu-gap-scale", previousMenuGapScale);
            } else {
              boardElement.style.removeProperty("--fit-menu-gap-scale");
            }
            if (nextFillState) {
              fitStateRef.current = nextFillState;
              setFitState(nextFillState);
              if (nextFillState.orderedBalancedFingerprint) {
                orderedBalancedFitCacheRef.current.set(nextFillState.orderedBalancedFingerprint, nextFillState);
              }
              return;
            }
          }
        }
        if (layoutMode === "orderedBalancedFit" && measurement.overflow) {
          const actualCropMeasurement = getCafeAActualDomCropMeasurement(boardElement, menuElement, ORDERED_BALANCED_CROP_TOLERANCE);
          const actualCropDetected = actualCropMeasurement.overflow;
          if (!actualCropDetected) {
            measurement = {
              ...measurement,
              bottomGap: Math.max(measurement.bottomGap, roundFitMetric(actualCropMeasurement.bottomGap)),
              contentGap: Math.max(measurement.contentGap, roundFitMetric(actualCropMeasurement.bottomGap)),
              itemBoxGap: Math.max(measurement.itemBoxGap, roundFitMetric(actualCropMeasurement.bottomGap)),
              textVisualGap: Math.max(measurement.textVisualGap, roundFitMetric(actualCropMeasurement.bottomGap)),
              visibleItemBottomGap: Math.max(measurement.visibleItemBottomGap, roundFitMetric(actualCropMeasurement.bottomGap)),
              visibleTextBottomGap: Math.max(measurement.visibleTextBottomGap, roundFitMetric(actualCropMeasurement.bottomGap)),
              visiblePriceBottomGap: Math.max(measurement.visiblePriceBottomGap, roundFitMetric(actualCropMeasurement.bottomGap)),
              visibleContentBottomGap: Math.max(measurement.visibleContentBottomGap, roundFitMetric(actualCropMeasurement.bottomGap)),
              overflow: false,
            };
          }
        }
        if (layoutMode === "orderedBalancedFit" && measurement.overflow) {
          const actualCropMeasurement = getCafeAActualDomCropMeasurement(boardElement, menuElement, ORDERED_BALANCED_CROP_TOLERANCE);
          const actualCropDetected = actualCropMeasurement.overflow;
          if (actualCropDetected) {
            rejectOrderedBalancedCandidate(fitState);
            if (fitState.orderedBalancedFingerprint) {
              orderedBalancedFitCacheRef.current.delete(fitState.orderedBalancedFingerprint);
            }
            const widgetSafeBreakState = getOrderedBalancedWidgetSafeBreakState(fitState);
            if (widgetSafeBreakState) {
              fitStateRef.current = widgetSafeBreakState;
              setFitState(widgetSafeBreakState);
              if (!widgetSafeBreakState.overflow && widgetSafeBreakState.orderedBalancedFingerprint) {
                orderedBalancedFitCacheRef.current.set(widgetSafeBreakState.orderedBalancedFingerprint, widgetSafeBreakState);
              }
              return;
            }
            setOrderedBalancedFitRevision((revision) => revision + 1);
            return;
          }
        }
        if (
          layoutMode === "orderedBalancedFit" &&
          !measurement.overflow &&
          fitState.orderedBalancedFingerprint &&
          !orderedBalancedRejectedCandidateRef.current.has(getOrderedBalancedCandidateKey(fitState))
        ) {
          orderedBalancedFitCacheRef.current.set(fitState.orderedBalancedFingerprint, fitState);
        }

        const nextState: CafeDesignAFitState = {
          ...fitState,
          status: measurement.overflow ? "warning" : layoutMode === "orderedBalancedFit" || fitState.status === "idle" ? "fit" : fitState.status,
          measuredColumns: measurement.measuredColumns,
          boardInnerHeight: measurement.boardInnerHeight,
          flowHeight: measurement.flowHeight,
          primaryColumnBottom: measurement.primaryColumnBottom,
          primaryBottomGap: measurement.primaryBottomGap,
          longestColumnBottom: measurement.longestColumnBottom,
          primaryFillRatio: measurement.primaryFillRatio,
          averageFillRatio: measurement.averageFillRatio,
          minFillRatio: measurement.minFillRatio,
          lastColumnFillRatio: measurement.lastColumnFillRatio,
          bottomGap: measurement.bottomGap,
          contentGap: measurement.contentGap,
          itemBoxGap: measurement.itemBoxGap,
          textVisualGap: measurement.textVisualGap,
          categoryBlockGap: measurement.categoryBlockGap,
          visibleItemBottomGap: measurement.visibleItemBottomGap,
          visibleTextBottomGap: measurement.visibleTextBottomGap,
          visiblePriceBottomGap: measurement.visiblePriceBottomGap,
          visibleContentBottomGap: measurement.visibleContentBottomGap,
          visibleAverageFillRatio: measurement.visibleAverageFillRatio,
          visibleMinFillRatio: measurement.visibleMinFillRatio,
          visibleLastColumnFillRatio: measurement.visibleLastColumnFillRatio,
          boardInnerRight: measurement.boardInnerRight,
          rightmostMenuNameRight: measurement.rightmostMenuNameRight,
          rightmostSecondaryRight: measurement.rightmostSecondaryRight,
          rightmostPriceRight: measurement.rightmostPriceRight,
          rightmostChipRight: measurement.rightmostChipRight,
          rightmostCategoryRight: measurement.rightmostCategoryRight,
          rightSafetyGap: measurement.rightSafetyGap,
          overflow: measurement.overflow,
        };
        if (layoutMode === "orderedBalancedFit" && !measurement.overflow && fitState.orderedBalancedFingerprint) {
          orderedBalancedFitCacheRef.current.set(fitState.orderedBalancedFingerprint, nextState);
        }

        setFitState((currentState) => {
          const resolvedState =
            areFitStatesEqual(currentState, nextState) ||
            (layoutMode === "orderedBalancedFit" && shouldKeepOrderedBalancedCurrentState(currentState, nextState))
              ? currentState
              : nextState;
          fitStateRef.current = resolvedState;
          return resolvedState;
        });
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
    };
  }, [data.previewDevice, density, fitState, getTemplateFitGapScale, getTemplateFitFontCandidates, hasVisibleItemImages, hasBoundedFitSpacing, isAdaptiveFit, isMochaForest, layoutMode, orderedBalancedValidationRevision, visibleImageSignature, visibleItemCount, visibleFitBlockCount]);

  useLayoutEffect(() => {
    if (!isAdaptiveFit || fitState.status === "idle") return;
    const board = desktopFitBoardRef.current;
    const menu = desktopFitMenuRef.current;
    if (!board || !menu || !window.matchMedia("(min-width: 768px)").matches) return;
    let disposed = false;
    const frame = requestAnimationFrame(() => {
      if (disposed || document.fonts.status !== "loaded") return;
      const probeKey = [layoutInputSignature, board.clientWidth, board.clientHeight, menu.clientWidth, menu.clientHeight,
        fitState.columns, fitState.fontScale, fitState.gapScale, fitState.orderedBalancedBreaks, safeRenderFitState.fontScale,
        fitPresentationSafetyScale, getComputedStyle(menu).fontFamily].join("|");
      if (adaptiveGrowthProbeKeyRef.current === probeKey) return;
      adaptiveGrowthProbeKeyRef.current = probeKey;
      const crop = getCafeAActualDomCropMeasurement(board, menu, ORDERED_BALANCED_CROP_TOLERANCE);
      const menuTop = menu.getBoundingClientRect().top;
      const actualFills = [...menu.querySelectorAll<HTMLElement>("[data-cafe-a-balanced-column]")].map((column) =>
        (getVisibleElementBottom([...column.querySelectorAll<HTMLElement>(CAFE_A_VISIBLE_CONTENT_SELECTOR)].filter((element) => !element.closest("[data-cafe-a-footer-info]"))) - menuTop) / menu.clientHeight).filter(Number.isFinite);
      const actualLongestFill = actualFills.length ? Math.max(...actualFills) : 1 - crop.bottomGap / menu.clientHeight;
      const actualBottomGap = Math.max(0, menu.clientHeight * (1 - actualLongestFill));
      if (crop.overflow || actualBottomGap < menu.clientHeight * 0.06) return;
      const previousFont = board.style.getPropertyValue("--fit-menu-font-scale");
      const previousGap = board.style.getPropertyValue("--fit-menu-gap-scale");
      const original = safeRenderFitState.fontScale;
      const name = menu.querySelector<HTMLElement>("[data-cafe-a-menu-name]");
      const referenceNameSize = name ? parseFloat(getComputedStyle(name).fontSize) : 0;
      let actualNameSize = referenceNameSize;
      let low = original, high = adaptiveFontCeiling;
      try {
        // Probe the final rendered partition, preserving every linked role and
        // the existing font-to-gap mapping. Never stretch gaps independently.
        for (let step = 0; step < 9; step++) {
          const scale = (low + high) / 2;
          board.style.setProperty("--fit-menu-font-scale", String(scale));
          board.style.setProperty("--fit-menu-gap-scale", String(getTemplateFitGapScale(scale, menu.clientWidth)));
          const measured = getCafeAActualDomCropMeasurement(board, menu, ORDERED_BALANCED_CROP_TOLERANCE);
          const headerClips = [...board.querySelectorAll<HTMLElement>("[data-cafe-a-topline-description-panel], [data-cafe-a-topline-notices]")]
            .some((element) => element.scrollHeight > element.clientHeight + 1 || element.scrollWidth > element.clientWidth + 1);
          if (measured.overflow || measured.bottomGap < 2 || headerClips) high = scale;
          else {
            low = scale;
            actualNameSize = name ? parseFloat(getComputedStyle(name).fontSize) : 0;
          }
        }
      } finally {
        board.style.setProperty("--fit-menu-font-scale", previousFont);
        board.style.setProperty("--fit-menu-gap-scale", previousGap);
      }
      const scale = Math.floor(low * 1000) / 1000;
      if (copyFitBasis === "three-field") {
        const supportIsVisible = (element: Element | null) => Boolean(element && element.getBoundingClientRect().width > 0 && element.getBoundingClientRect().height > 0);
        const hasHiddenSupport = [...menu.querySelectorAll<HTMLElement>(".cafe-a-menu-copy")].some((copy) =>
          !supportIsVisible(copy.querySelector(".cafe-a-menu-meta:not([data-cafe-a-reference-copy])")) || !supportIsVisible(copy.querySelector("[data-cafe-a-menu-description]")));
        const averageFill = actualFills.length ? actualFills.reduce((sum, value) => sum + value, 0) / actualFills.length : 1 - actualBottomGap / menu.clientHeight;
        const relaxationInput = { hasHiddenSupport, overflow: crop.overflow, height: menu.clientHeight,
          bottomGap: actualBottomGap, averageFill, referenceScale: referenceNameSize, actualScale: actualNameSize,
          referenceFitScale: original, actualFitScale: scale };
        if (!shouldRelaxOnePageCopyReference(relaxationInput)) return;
        setCopyFitBasis("actual");
      }
      if (scale <= original + 0.01) return;
      const next = { ...fitState, fontScale: scale, gapScale: getTemplateFitGapScale(scale, menu.clientWidth) };
      if (next.orderedBalancedFingerprint) orderedBalancedFitCacheRef.current.set(next.orderedBalancedFingerprint, next);
      fitStateRef.current = next;
      setFitPresentationSafetyScale(1);
      setFitState(next);
    });
    return () => { disposed = true; cancelAnimationFrame(frame); };
  }, [adaptiveFontCeiling, isAdaptiveFit, copyFitBasis, fitState, safeRenderFitState.fontScale, getTemplateFitGapScale, layoutInputSignature, fitPresentationSafetyScale]);

  useEffect(() => {
    // The primary three-part candidate and final DOM safety own font backoff.
    // Do not re-fit sparse actual copy using the legacy final-fill heuristics.
    if (layoutMode !== "orderedFit" || hasBoundedFitSpacing) {
      const resetFrameId = window.requestAnimationFrame(() => {
        setOrderedFitFinalFillCompensation((currentCompensation) =>
          currentCompensation === DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION ? currentCompensation : DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION
        );
      });
      return () => {
        window.cancelAnimationFrame(resetFrameId);
      };
    }

    const boardElement = desktopFitBoardRef.current;
    const menuElement = desktopFitMenuRef.current;
    if (!boardElement || !menuElement) return;

    let cancelled = false;
    const frameId = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (cancelled) return;

        const shouldResetCompensation =
          fitState.status === "idle" ||
          fitState.overflow ||
          (hasBoundedFitSpacing && orderedFitFinalFillCompensation !== DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION) ||
          !window.matchMedia("(min-width: 1024px)").matches;

        if (shouldResetCompensation) {
          setOrderedFitFinalFillCompensation((currentCompensation) =>
            currentCompensation === DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION ? currentCompensation : DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION
          );
          return;
        }

        const hasPageScroll = () => document.documentElement.scrollHeight > window.innerHeight + 1 || document.body.scrollHeight > window.innerHeight + 1;
        const sessionKey = [
          layoutInputSignature,
          Math.round(menuElement.clientWidth),
          getOrderedFitColumnCandidates(menuElement.clientWidth).join(","),
          fitState.columns,
          fitState.measuredColumns,
        ].join("|");
        if (orderedFitRejectedFinalFillRef.current.sessionKey !== sessionKey) {
          orderedFitRejectedFinalFillRef.current = { sessionKey, keys: new Set() };
        }
        const orderedFitBackoffSessionKey = [
          layoutInputSignature,
          Math.round(menuElement.clientWidth),
          getOrderedFitColumnCandidates(menuElement.clientWidth).join(","),
        ].join("|");
        if (orderedFitBackoffLimitRef.current.sessionKey !== orderedFitBackoffSessionKey) {
          orderedFitBackoffLimitRef.current = { sessionKey: orderedFitBackoffSessionKey, fontScaleByColumns: new Map() };
        }
        const rejectedCompensations = orderedFitRejectedFinalFillRef.current.keys;
        const currentCompensationKey = orderedFitFinalFillCompensation.toFixed(3);
        const currentActualMeasurement = getCafeAActualDomCropMeasurement(
          boardElement,
          menuElement,
          ORDERED_FIT_MIN_SAFETY_GAP,
          undefined,
          { footerNoGoLeafOnly: true },
        );
        const currentOrderedMeasurement = measureCafeAOrderedFit(boardElement, menuElement, fitState.columns);
        if (
          orderedFitFinalFillCompensation !== DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION &&
          (currentActualMeasurement.overflow ||
            currentOrderedMeasurement.overflow ||
            hasPageScroll() ||
            currentActualMeasurement.bottomGap < ORDERED_FIT_FINAL_FILL_MIN_GAP ||
            currentOrderedMeasurement.visibleContentBottomGap < ORDERED_FIT_MIN_SAFETY_GAP)
        ) {
          rejectedCompensations.add(currentCompensationKey);
          setOrderedFitFinalFillCompensation((currentCompensation) =>
            currentCompensation === DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION ? currentCompensation : DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION
          );
          return;
        }
        if (orderedFitFinalFillCompensation !== DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION) return;
        const previousCompensation = boardElement.style.getPropertyValue("--ordered-fit-final-fill-compensation");
        const previousFontScale = boardElement.style.getPropertyValue("--fit-font-scale");
        const previousGapScale = boardElement.style.getPropertyValue("--fit-gap-scale");
        const previousMenuFontScale = boardElement.style.getPropertyValue("--fit-menu-font-scale");
        const previousMenuGapScale = boardElement.style.getPropertyValue("--fit-menu-gap-scale");
        const restoreOrderedFitValidationStyles = () => {
          if (previousCompensation) {
            boardElement.style.setProperty("--ordered-fit-final-fill-compensation", previousCompensation);
          } else {
            boardElement.style.removeProperty("--ordered-fit-final-fill-compensation");
          }
          if (previousFontScale) {
            boardElement.style.setProperty("--fit-font-scale", previousFontScale);
          } else {
            boardElement.style.removeProperty("--fit-font-scale");
          }
          if (previousGapScale) {
            boardElement.style.setProperty("--fit-gap-scale", previousGapScale);
          } else {
            boardElement.style.removeProperty("--fit-gap-scale");
          }
          if (previousMenuFontScale) {
            boardElement.style.setProperty("--fit-menu-font-scale", previousMenuFontScale);
          } else {
            boardElement.style.removeProperty("--fit-menu-font-scale");
          }
          if (previousMenuGapScale) {
            boardElement.style.setProperty("--fit-menu-gap-scale", previousMenuGapScale);
          } else {
            boardElement.style.removeProperty("--fit-menu-gap-scale");
          }
        };
        const getOrderedFitBackoffState = () => {
          for (const candidateFontScale of getTemplateFitFontCandidates(ORDERED_FIT_FONT_SCALE_CANDIDATES)) {
            if (candidateFontScale >= fitState.fontScale - 0.001) continue;
            const candidateGapScale = getTemplateFitGapScale(candidateFontScale, menuElement.clientWidth);
            boardElement.style.setProperty("--fit-font-scale", String(candidateFontScale));
            boardElement.style.setProperty("--fit-gap-scale", String(candidateGapScale));
            boardElement.style.setProperty("--fit-menu-font-scale", String(candidateFontScale));
            boardElement.style.setProperty("--fit-menu-gap-scale", String(candidateGapScale));
            boardElement.style.setProperty("--ordered-fit-final-fill-compensation", String(DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION));

            const candidateActualMeasurement = getCafeAActualDomCropMeasurement(
              boardElement,
              menuElement,
              ORDERED_FIT_MIN_SAFETY_GAP,
              undefined,
              { footerNoGoLeafOnly: true },
            );
            const candidateOrderedMeasurement = measureCafeAOrderedFit(boardElement, menuElement, fitState.columns);
            const isSafe =
              !candidateActualMeasurement.overflow &&
              !candidateOrderedMeasurement.overflow &&
              !hasPageScroll() &&
              candidateActualMeasurement.bottomGap >= ORDERED_FIT_FINAL_FILL_MIN_GAP &&
              candidateOrderedMeasurement.visibleContentBottomGap >= ORDERED_FIT_MIN_SAFETY_GAP;

            if (!isSafe) continue;

            const actualBottomGap = roundFitMetric(candidateActualMeasurement.bottomGap);
            return {
              ...fitState,
              fontScale: candidateFontScale,
              gapScale: candidateGapScale,
              status: "fit" as const,
              measuredColumns: candidateOrderedMeasurement.measuredColumns,
              boardInnerHeight: candidateOrderedMeasurement.boardInnerHeight,
              flowHeight: candidateOrderedMeasurement.flowHeight,
              primaryColumnBottom: candidateOrderedMeasurement.primaryColumnBottom,
              primaryBottomGap: candidateOrderedMeasurement.primaryBottomGap,
              longestColumnBottom: candidateOrderedMeasurement.longestColumnBottom,
              primaryFillRatio: candidateOrderedMeasurement.primaryFillRatio,
              averageFillRatio: candidateOrderedMeasurement.averageFillRatio,
              minFillRatio: candidateOrderedMeasurement.minFillRatio,
              lastColumnFillRatio: candidateOrderedMeasurement.lastColumnFillRatio,
              bottomGap: Math.min(candidateOrderedMeasurement.bottomGap, actualBottomGap),
              contentGap: Math.min(candidateOrderedMeasurement.contentGap, actualBottomGap),
              itemBoxGap: Math.min(candidateOrderedMeasurement.itemBoxGap, actualBottomGap),
              textVisualGap: Math.min(candidateOrderedMeasurement.textVisualGap, actualBottomGap),
              categoryBlockGap: candidateOrderedMeasurement.categoryBlockGap,
              visibleItemBottomGap: Math.min(candidateOrderedMeasurement.visibleItemBottomGap, actualBottomGap),
              visibleTextBottomGap: Math.min(candidateOrderedMeasurement.visibleTextBottomGap, actualBottomGap),
              visiblePriceBottomGap: Math.min(candidateOrderedMeasurement.visiblePriceBottomGap, actualBottomGap),
              visibleContentBottomGap: Math.min(candidateOrderedMeasurement.visibleContentBottomGap, actualBottomGap),
              visibleAverageFillRatio: candidateOrderedMeasurement.visibleAverageFillRatio,
              visibleMinFillRatio: candidateOrderedMeasurement.visibleMinFillRatio,
              visibleLastColumnFillRatio: candidateOrderedMeasurement.visibleLastColumnFillRatio,
              boardInnerRight: candidateActualMeasurement.boardInnerRight,
              rightmostMenuNameRight: candidateActualMeasurement.rightmostMenuNameRight,
              rightmostSecondaryRight: candidateActualMeasurement.rightmostSecondaryRight,
              rightmostPriceRight: candidateActualMeasurement.rightmostPriceRight,
              rightmostChipRight: candidateActualMeasurement.rightmostChipRight,
              rightmostCategoryRight: candidateActualMeasurement.rightmostCategoryRight,
              rightSafetyGap: candidateActualMeasurement.rightSafetyGap,
              overflow: false,
            };
          }

          return null;
        };

        boardElement.style.setProperty("--ordered-fit-final-fill-compensation", String(DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION));
        const baseMeasurement = getCafeAActualDomCropMeasurement(
          boardElement,
          menuElement,
          ORDERED_FIT_MIN_SAFETY_GAP,
          undefined,
          { footerNoGoLeafOnly: true }
        );
        const baseOrderedMeasurement = measureCafeAOrderedFit(boardElement, menuElement, fitState.columns);

        if (
          baseMeasurement.overflow ||
          baseOrderedMeasurement.overflow ||
          hasPageScroll() ||
          baseMeasurement.bottomGap < ORDERED_FIT_FINAL_FILL_MIN_GAP ||
          baseOrderedMeasurement.visibleContentBottomGap < ORDERED_FIT_FINAL_FILL_TRIGGER_GAP
        ) {
          const backoffState = baseMeasurement.overflow || baseOrderedMeasurement.overflow || hasPageScroll()
            ? getOrderedFitBackoffState()
            : null;
          restoreOrderedFitValidationStyles();
          if (backoffState) {
            const previousLimit = orderedFitBackoffLimitRef.current.fontScaleByColumns.get(backoffState.columns);
            orderedFitBackoffLimitRef.current.fontScaleByColumns.set(
              backoffState.columns,
              previousLimit === undefined ? backoffState.fontScale : Math.min(previousLimit, backoffState.fontScale),
            );
            fitStateRef.current = backoffState;
            setFitState(backoffState);
          }
          setOrderedFitFinalFillCompensation((currentCompensation) =>
            currentCompensation === DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION ? currentCompensation : DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION
          );
          return;
        }

        let selectedCompensation = DEFAULT_ORDERED_FIT_FINAL_FILL_COMPENSATION;
        let selectedGap = baseOrderedMeasurement.visibleContentBottomGap;

        for (const compensation of ORDERED_FIT_FINAL_FILL_COMPENSATION_LEVELS) {
          const compensationKey = compensation.toFixed(3);
          if (rejectedCompensations.has(compensationKey)) break;
          boardElement.style.setProperty("--ordered-fit-final-fill-compensation", String(compensation));
          const compensatedMeasurement = getCafeAActualDomCropMeasurement(
            boardElement,
            menuElement,
            ORDERED_FIT_MIN_SAFETY_GAP,
            undefined,
              { footerNoGoLeafOnly: true }
          );
          const compensatedOrderedMeasurement = measureCafeAOrderedFit(boardElement, menuElement, fitState.columns);
          const compensatedGap = compensatedOrderedMeasurement.visibleContentBottomGap;
          const hasMeaningfulImprovement = compensatedGap < selectedGap;
          const isSafe =
            !compensatedMeasurement.overflow &&
            !compensatedOrderedMeasurement.overflow &&
            !hasPageScroll() &&
            compensatedMeasurement.bottomGap >= ORDERED_FIT_FINAL_FILL_MIN_GAP &&
            compensatedGap >= ORDERED_FIT_FINAL_FILL_TARGET_GAP;

          if (!isSafe || !hasMeaningfulImprovement) {
            rejectedCompensations.add(compensationKey);
            break;
          }
          selectedCompensation = compensation;
          selectedGap = compensatedGap;
          if (compensatedGap <= ORDERED_FIT_FINAL_FILL_TARGET_GAP) break;
        }

        restoreOrderedFitValidationStyles();

        setOrderedFitFinalFillCompensation((currentCompensation) =>
          currentCompensation === selectedCompensation ? currentCompensation : selectedCompensation
        );
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
    };
  }, [data.previewDevice, fitState, getTemplateFitGapScale, getTemplateFitFontCandidates, hasBoundedFitSpacing, layoutInputSignature, layoutMode, orderedFitFinalFillCompensation]);

  useEffect(() => {
    if (layoutMode !== "orderedBalancedFit") return;
    // Mocha Forest already performs a full DOM-crop validation pass above.
    // A second final-fill boost made both optimizers compete and prolonged the visible settling cycle.
    if (isMochaForest || hasBoundedFitSpacing) return;

    const boardElement = desktopFitBoardRef.current;
    const menuElement = desktopFitMenuRef.current;
    if (!boardElement || !menuElement) return;

    let cancelled = false;
    const frameId = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (cancelled) return;

        const shouldResetBoost =
          fitState.status === "idle" ||
          fitState.overflow ||
          !fitState.orderedBalancedFingerprint ||
          baseRenderFitState.columns >= 4 ||
          !window.matchMedia("(min-width: 1024px)").matches;

        if (shouldResetBoost) {
          setOrderedBalancedFinalFillBoost((currentBoost) =>
            areFinalFillBoostsEqual(currentBoost, DEFAULT_ORDERED_BALANCED_FINAL_FILL_BOOST) ? currentBoost : DEFAULT_ORDERED_BALANCED_FINAL_FILL_BOOST
          );
          return;
        }

        const hasPageScroll = () => document.documentElement.scrollHeight > window.innerHeight + 1 || document.body.scrollHeight > window.innerHeight + 1;
        const sessionKey = [
          layoutInputSignature,
          baseRenderFitState.columns,
          baseRenderFitState.orderedBalancedFingerprint,
          baseRenderFitState.orderedBalancedBreaks || "none",
        ].join("|");
        if (orderedBalancedRejectedFinalFillRef.current.sessionKey !== sessionKey) {
          orderedBalancedRejectedFinalFillRef.current = { sessionKey, keys: new Set() };
        }
        if (orderedBalancedAcceptedFinalFillRef.current.sessionKey !== sessionKey) {
          orderedBalancedAcceptedFinalFillRef.current = { sessionKey, boost: null };
        }
        const rejectedBoosts = orderedBalancedRejectedFinalFillRef.current.keys;
        const currentBoostKey = `${orderedBalancedFinalFillBoost.fontScale.toFixed(3)}:${orderedBalancedFinalFillBoost.gapScale.toFixed(3)}`;
        const currentMeasurement = getCafeAActualDomCropMeasurement(boardElement, menuElement, ORDERED_BALANCED_CROP_TOLERANCE);

        if (
          currentMeasurement.overflow ||
          hasPageScroll() ||
          currentMeasurement.bottomGap < ORDERED_BALANCED_FINAL_FILL_BOOST_MIN_GAP
        ) {
          if (!areFinalFillBoostsEqual(orderedBalancedFinalFillBoost, DEFAULT_ORDERED_BALANCED_FINAL_FILL_BOOST)) {
            rejectedBoosts.add(currentBoostKey);
            if (areFinalFillBoostsEqual(orderedBalancedAcceptedFinalFillRef.current.boost ?? DEFAULT_ORDERED_BALANCED_FINAL_FILL_BOOST, orderedBalancedFinalFillBoost)) {
              orderedBalancedAcceptedFinalFillRef.current = { sessionKey, boost: null };
            }
          }
          setOrderedBalancedFinalFillBoost((currentBoost) =>
            areFinalFillBoostsEqual(currentBoost, DEFAULT_ORDERED_BALANCED_FINAL_FILL_BOOST) ? currentBoost : DEFAULT_ORDERED_BALANCED_FINAL_FILL_BOOST
          );
          return;
        }
        if (!areFinalFillBoostsEqual(orderedBalancedFinalFillBoost, DEFAULT_ORDERED_BALANCED_FINAL_FILL_BOOST)) {
          orderedBalancedAcceptedFinalFillRef.current = { sessionKey, boost: orderedBalancedFinalFillBoost };
          return;
        }

        const acceptedBoost = orderedBalancedAcceptedFinalFillRef.current.boost;
        if (acceptedBoost && !areFinalFillBoostsEqual(acceptedBoost, DEFAULT_ORDERED_BALANCED_FINAL_FILL_BOOST)) {
          const acceptedBoostKey = `${acceptedBoost.fontScale.toFixed(3)}:${acceptedBoost.gapScale.toFixed(3)}`;
          if (!rejectedBoosts.has(acceptedBoostKey)) {
            const previousMenuFontScale = boardElement.style.getPropertyValue("--fit-menu-font-scale");
            const previousMenuGapScale = boardElement.style.getPropertyValue("--fit-menu-gap-scale");
            boardElement.style.setProperty("--fit-menu-font-scale", String(roundFitScale(baseRenderFitState.fontScale * acceptedBoost.fontScale)));
            boardElement.style.setProperty("--fit-menu-gap-scale", String(roundFitScale(baseRenderFitState.gapScale * acceptedBoost.gapScale)));

            const acceptedMeasurement = getCafeAActualDomCropMeasurement(boardElement, menuElement, ORDERED_BALANCED_CROP_TOLERANCE);
            const acceptedHasPageScroll = hasPageScroll();
            const acceptedIsSafe =
              !acceptedMeasurement.overflow &&
              !acceptedHasPageScroll &&
              acceptedMeasurement.bottomGap >= ORDERED_BALANCED_FINAL_FILL_BOOST_MIN_GAP;

            if (previousMenuFontScale) {
              boardElement.style.setProperty("--fit-menu-font-scale", previousMenuFontScale);
            } else {
              boardElement.style.removeProperty("--fit-menu-font-scale");
            }
            if (previousMenuGapScale) {
              boardElement.style.setProperty("--fit-menu-gap-scale", previousMenuGapScale);
            } else {
              boardElement.style.removeProperty("--fit-menu-gap-scale");
            }

            if (acceptedIsSafe) {
              setOrderedBalancedFinalFillBoost((currentBoost) => (areFinalFillBoostsEqual(currentBoost, acceptedBoost) ? currentBoost : acceptedBoost));
              return;
            }
          }

          rejectedBoosts.add(acceptedBoostKey);
          orderedBalancedAcceptedFinalFillRef.current = { sessionKey, boost: null };
        }

        if (currentMeasurement.bottomGap < ORDERED_BALANCED_FINAL_FILL_BOOST_TRIGGER_GAP) return;

        const previousMenuFontScale = boardElement.style.getPropertyValue("--fit-menu-font-scale");
        const previousMenuGapScale = boardElement.style.getPropertyValue("--fit-menu-gap-scale");
        let selectedBoost: CafeDesignAFinalFillBoost | null = null;

        for (const boost of ORDERED_BALANCED_FINAL_FILL_BOOST_LEVELS) {
          const boostKey = `${boost.fontScale.toFixed(3)}:${boost.gapScale.toFixed(3)}`;
          if (rejectedBoosts.has(boostKey)) break;
          boardElement.style.setProperty("--fit-menu-font-scale", String(roundFitScale(baseRenderFitState.fontScale * boost.fontScale)));
          boardElement.style.setProperty("--fit-menu-gap-scale", String(roundFitScale(baseRenderFitState.gapScale * boost.gapScale)));

          const boostedMeasurement = getCafeAActualDomCropMeasurement(boardElement, menuElement, ORDERED_BALANCED_CROP_TOLERANCE);
          const boostedHasPageScroll = hasPageScroll();
          const isSafe =
            !boostedMeasurement.overflow &&
            !boostedHasPageScroll &&
            boostedMeasurement.bottomGap >= ORDERED_BALANCED_FINAL_FILL_BOOST_MIN_GAP;
          const hasMeaningfulImprovement =
            boostedMeasurement.bottomGap < currentMeasurement.bottomGap - ORDERED_BALANCED_GAP_IMPROVEMENT_EPSILON;

          if (!isSafe || !hasMeaningfulImprovement) {
            rejectedBoosts.add(boostKey);
            break;
          }

          selectedBoost = boost;
          if (boostedMeasurement.bottomGap <= ORDERED_BALANCED_FINAL_FILL_BOOST_TRIGGER_GAP) break;
        }

        if (previousMenuFontScale) {
          boardElement.style.setProperty("--fit-menu-font-scale", previousMenuFontScale);
        } else {
          boardElement.style.removeProperty("--fit-menu-font-scale");
        }
        if (previousMenuGapScale) {
          boardElement.style.setProperty("--fit-menu-gap-scale", previousMenuGapScale);
        } else {
          boardElement.style.removeProperty("--fit-menu-gap-scale");
        }

        const nextBoost = selectedBoost ?? DEFAULT_ORDERED_BALANCED_FINAL_FILL_BOOST;
        orderedBalancedAcceptedFinalFillRef.current = {
          sessionKey,
          boost: areFinalFillBoostsEqual(nextBoost, DEFAULT_ORDERED_BALANCED_FINAL_FILL_BOOST) ? null : nextBoost,
        };
        setOrderedBalancedFinalFillBoost((currentBoost) => (areFinalFillBoostsEqual(currentBoost, nextBoost) ? currentBoost : nextBoost));
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
    };
  }, [baseRenderFitState, fitState.orderedBalancedFingerprint, fitState.overflow, fitState.status, hasBoundedFitSpacing, isMochaForest, layoutInputSignature, layoutMode, orderedBalancedFinalFillBoost]);

  const renderDesktopMenuGrid = ({ centerRail = false, includeFooter = false }: { centerRail?: boolean; includeFooter?: boolean } = {}) => {
    if (visiblePageGroups.length === 0) {
      return (
        <section className={hasCoverSection ? "lg:col-span-3" : "lg:col-span-4"}>
          <EmptyState>표시할 메뉴 페이지, 카테고리 또는 아이템이 없습니다.</EmptyState>
        </section>
      );
    }

    if (centerRail) {
      const centerRailColumnsVariant: CafeDesignABalancedVariant = isRoundFocus
        ? "sourceSequential"
        : fitState.balancedVariant;

      return (
        <CenterRailMenuGrid
          fitRef={desktopFitMenuRef}
          pageGroups={visiblePageGroups}
          density={density}
          data={data}
          capabilities={capabilities}
          customBadgeStyles={customBadgeStyles}
          itemStackSpacing={itemStackSpacing}
          outerGridGapClassName={outerGridGapClassName}
          columnsVariant={centerRailColumnsVariant}
          timeSaleByItemId={timeSaleByItemId}
          priceDisplayMode={priceDisplayMode}
          onOpenImage={openMenuImagePreview}
          footerInfo={includeFooter ? footerInfo : undefined}
          columns={isRoundFocus ? renderFitState.columns : 2}
          orderedBalancedBreaks={isRoundFocus ? fitState.orderedBalancedBreaks : undefined}
        />
      );
    }

    if (layoutMode === "balanced") {
      return (
        <BalancedExperimentalMenuGrid
          fitRef={desktopFitMenuRef}
          pageGroups={visiblePageGroups}
          density={density}
          data={data}
          capabilities={capabilities}
          customBadgeStyles={customBadgeStyles}
          itemStackSpacing={itemStackSpacing}
          outerGridGapClassName={outerGridGapClassName}
          menuAreaClassName={menuAreaClassName}
          columns={renderFitState.columns}
          variant={fitState.balancedVariant}
          timeSaleByItemId={timeSaleByItemId}
          priceDisplayMode={priceDisplayMode}
          onOpenImage={openMenuImagePreview}
          footerInfo={includeFooter ? footerInfo : undefined}
          templateSkin={data.templateSkin}
        />
      );
    }

    if (layoutMode === "orderedBalancedFit") {
      return (
        <OrderedBalancedFitMenuGrid
          fitRef={desktopFitMenuRef}
          pageGroups={visiblePageGroups}
          density={density}
          data={data}
          capabilities={capabilities}
          customBadgeStyles={customBadgeStyles}
          itemStackSpacing={itemStackSpacing}
          outerGridGapClassName={outerGridGapClassName}
          menuAreaClassName={menuAreaClassName}
          columns={renderFitState.columns}
          orderedBalancedBreaks={fitState.orderedBalancedBreaks}
          timeSaleByItemId={timeSaleByItemId}
          priceDisplayMode={priceDisplayMode}
          onOpenImage={openMenuImagePreview}
          footerInfo={includeFooter ? footerInfo : undefined}
          templateSkin={data.templateSkin}
        />
      );
    }

    return (
      <MenuGroupsGrid
        fitRef={desktopFitMenuRef}
        pageGroups={visiblePageGroups}
        density={density}
        data={data}
        capabilities={capabilities}
        customBadgeStyles={customBadgeStyles}
        itemStackSpacing={itemStackSpacing}
        outerGridGapClassName={outerGridGapClassName}
        menuAreaClassName={menuAreaClassName}
        timeSaleByItemId={timeSaleByItemId}
        priceDisplayMode={priceDisplayMode}
        onOpenImage={openMenuImagePreview}
        footerInfo={includeFooter ? footerInfo : undefined}
        templateSkin={data.templateSkin}
      />
    );
  };

  const mobileHeaderContent = <>
    <HeaderBlock data={data} density={density} className="lg:hidden" mobileReading={onePageRhythmMode === "mobile"} templateSkin={data.templateSkin} />
    {mobileTopNotices ? <SundayLineMobileNotices data={data} capabilities={capabilities} density={density} mobileReading={onePageRhythmMode === "mobile"} /> : null}
  </>;

  // CafeA skin shell: mobile scroll layout and desktop board share the same CafeA visual components.
  return (
    <CafeATimeSaleInitialNowContext.Provider value={initialNowMs}>
      <CafeATypographyFontAssets typographySettings={typographySettings} />
      <main
        className={`menu-typography cafe-a-typography ${titleSizeClassName} group/cafe-board relative min-h-screen w-full max-w-full min-w-0 text-[#191c1b] lg:h-screen lg:overflow-y-hidden`}
        data-menu-text-colors={getTypographyCustomColorRoles(typographySettings)}
        data-cafe-a-menu-image-mode={hasVisibleItemImages ? "true" : "false"}
        data-cafe-a-skin={cafeASkinAttribute}
        data-template-key={data.menuSite.template_key ?? undefined}
        data-one-page-layout-shell={onePageLayoutShell}
        data-preview-device={data.previewDevice}
        data-menu-pattern-bands={patternBands.kind}
        data-one-page-call-enabled={onePageCall.enabled ? "true" : undefined}
        data-cafe-a-two-field-boost={isAdaptiveFit && !twoFieldBoostEnabled ? "off" : undefined}
        data-cafe-a-proportion-policy={usesOnePageProportionPolicy(data.menuSite.template_key, data.pagePresentation) ? "true" : undefined}
        data-cafe-a-adaptive-fit={isAdaptiveFit ? "true" : undefined}
        data-one-page-typography-profile={isAdaptiveFit ? onePageTypographyProfile.key : undefined}
        data-cafe-a-copy-aware-rhythm={onePageRhythmMode === "fit" ? "true" : undefined}
        data-cafe-a-mobile-style={onePageRhythmMode === "mobile" ? "true" : undefined}
        data-cafe-a-brand-font-en={brandEnglishFontKey}
        data-cafe-a-category-font-en={categoryEnglishFontKey}
        data-spacing-contract={onePageRhythmMode === "mobile" ? "mobile-reading" : "canvas-fit"}
        style={{
          ...typographyStyle,
          ...skinStyle,
          ...patternBands.style,
          ...(isPanelFlow ? { "--panel-plain-ink": resolvePanelTextInk(typographySettings.typography_roles.brand.color, typographySettings.typography_roles.category.color) } as CSSProperties : {}),
          ...(itemNameCeilingRem ? { "--cafe-a-linked-item-name-ceiling": `${itemNameCeilingRem}rem` } as CSSProperties : {}),
          backgroundColor: isMochaForest ? MOCHA_FOREST_PANEL_COLORS.ivory : backgroundColor,
        }}
      >
        <OnePageCallPalette />
        {!patternBands.kind && <OnePageMobileCallDock />}
        <div data-cafe-a-content-shell className="flex min-h-screen w-full max-w-none min-w-0 flex-col lg:h-full lg:min-h-0 lg:overflow-y-hidden">
          {defaultDesignLayout === "basic-upper-left" ? (
            <section className="lg:hidden" data-upper-left-mobile-intro>
              <CafeAUpperLeftIntro data={data} density={density} mobileReading />
            </section>
          ) : isPanelFlow ? (
            <section className="cafe-a-panel-mobile-intro lg:hidden">
              <PanelFlowIntro data={data} density={density} mobileReading />
            </section>
          ) : isRoundFocus ? (
            <section className="cafe-a-round-focus-mobile-brand-section lg:hidden" data-cafe-a-round-focus-mobile-brand-section="" data-menu-mobile-representative="panel">
              <HeaderBlock data={data} density={density} mobileReading={onePageRhythmMode === "mobile"} templateSkin={data.templateSkin} />
              {shouldRenderMenuCoverSection && (
                <div className="cafe-a-round-focus-mobile-featured-shell min-w-0 px-[var(--cafe-a-page-inline)] pt-[var(--cafe-a-page-block-start)]">
                  <CoverHero
                    data={data}
                    featuredSlides={featuredHeroSlides}
                    capabilities={capabilities}
                    density={density}
                    customBadgeStyles={customBadgeStyles}
                    priceDisplayMode={priceDisplayMode}
                  />
                </div>
              )}
            </section>
          ) : isMochaForest && onePageRhythmMode === "mobile" ? (
            <section className="cafe-a-mobile-upper-box" data-cafe-a-mobile-upper-box="" data-menu-mobile-representative="panel">
              <HeaderBlock data={data} density={density} mobileReading templateSkin={data.templateSkin} />
              {shouldRenderMenuCoverSection && <div className="cafe-a-mobile-upper-featured"><CoverHero data={data} featuredSlides={featuredHeroSlides} capabilities={capabilities} density={density} customBadgeStyles={customBadgeStyles} priceDisplayMode={priceDisplayMode} /></div>}
            </section>
          ) : onePageRhythmMode === "mobile" ? (
            <section className="lg:hidden" data-menu-mobile-representative="header">{mobileHeaderContent}</section>
          ) : mobileHeaderContent}
          <div data-cafe-a-scroll-content="" className={`grid min-w-0 px-[var(--cafe-a-page-inline)] pt-[var(--cafe-a-page-block-start)] pb-[var(--cafe-a-page-block-end)] md:grid-cols-2 lg:hidden ${isRoundFocus ? "cafe-a-round-focus-mobile-menu-grid" : ""} ${outerGridGapClassName}`}>
            {defaultDesignLayout !== "basic-upper-left" && !isPanelFlow && !isRoundFocus && !(isMochaForest && onePageRhythmMode === "mobile") && shouldRenderMenuCoverSection && (
              <CoverHero
                data={data}
                featuredSlides={featuredHeroSlides}
                capabilities={capabilities}
                density={density}
                customBadgeStyles={customBadgeStyles}
                priceDisplayMode={priceDisplayMode}
              />
            )}

            {visiblePageGroups.length === 0 ? (
              <section className={hasCoverSection ? "lg:col-span-3" : "lg:col-span-4"}>
                <EmptyState>표시할 메뉴 페이지, 카테고리 또는 아이템이 없습니다.</EmptyState>
              </section>
            ) : (
              <MenuGroupsGrid
                pageGroups={visiblePageGroups}
                density={density}
                data={data}
                capabilities={capabilities}
                customBadgeStyles={customBadgeStyles}
                itemStackSpacing={itemStackSpacing}
                outerGridGapClassName={outerGridGapClassName}
                menuAreaClassName={menuAreaClassName}
                timeSaleByItemId={timeSaleByItemId}
                priceDisplayMode={priceDisplayMode}
                onOpenImage={openMenuImagePreview}
                footerInfo={mobileTopNotices ? undefined : <CafeAFooterInfo data={data} capabilities={capabilities} density={density} placement="mobile" mobileReading={onePageRhythmMode === "mobile"} />}
                templateSkin={data.templateSkin}
              />
            )}
          </div>

          <div
            ref={desktopFitBoardRef}
            className={`cafe-a-desktop-fit-board ${titleSizeClassName} ${descriptionSizeClassName} relative hidden min-w-0 lg:grid lg:min-h-0 lg:flex-1 lg:overflow-y-hidden lg:p-[var(--board-padding)] ${desktopGridClassName}`}
            aria-busy={fitPresentationState === "loading"}
            data-fit-layout-fallback={adaptiveFlowFallback ? "ordered-flow" : undefined}
            data-fit-copy-basis={isAdaptiveFit ? copyFitBasis : undefined}
            data-fit-status={fitState.status}
            data-fit-presentation-state={fitPresentationState}
            data-layout-mode={layoutMode}
            data-fit-columns={safeRenderFitState.columns}
            data-fit-font-scale={safeRenderFitState.fontScale}
            data-fit-wrap-scale={safeRenderFitState.wrapScale}
            data-fit-gap-scale={safeRenderFitState.gapScale}
            data-fit-presentation-safety-scale={fitPresentationSafetyScale}
            data-fit-final-font-boost={hasBoundedFitSpacing ? 1 : orderedBalancedFinalFillBoost.fontScale}
            data-fit-final-gap-boost={hasBoundedFitSpacing ? 1 : orderedBalancedFinalFillBoost.gapScale}
            data-fit-ordered-fit-base-visual-scale={layoutMode === "orderedFit" ? ORDERED_FIT_BASE_MENU_VISUAL_SCALE : undefined}
            data-fit-ordered-fit-final-fill-compensation={layoutMode === "orderedFit" ? orderedFitFinalFillCompensation : undefined}
            data-fit-ordered-fit-effective-visual-scale={
              layoutMode === "orderedFit" ? roundFitScale(ORDERED_FIT_BASE_MENU_VISUAL_SCALE * orderedFitFinalFillCompensation) : undefined
            }
            data-fit-balanced-variant={isRoundFocus ? "sourceSequential" : fitState.balancedVariant}
            data-fit-ordered-balanced-breaks={fitState.orderedBalancedBreaks}
            data-fit-ordered-balanced-fingerprint={fitState.orderedBalancedFingerprint}
            data-fit-measured-columns={fitState.measuredColumns}
            data-fit-board-inner-height={fitState.boardInnerHeight}
            data-fit-flow-height={fitState.flowHeight}
            data-fit-primary-column-bottom={fitState.primaryColumnBottom}
            data-fit-primary-bottom-gap={fitState.primaryBottomGap}
            data-fit-longest-column-bottom={fitState.longestColumnBottom}
            data-fit-primary-fill-ratio={fitState.primaryFillRatio}
            data-fit-average-fill-ratio={fitState.averageFillRatio}
            data-fit-min-fill-ratio={fitState.minFillRatio}
            data-fit-last-column-fill-ratio={fitState.lastColumnFillRatio}
            data-fit-bottom-gap={fitState.bottomGap}
            data-fit-content-gap={fitState.contentGap}
            data-fit-item-box-gap={fitState.itemBoxGap}
            data-fit-text-visual-gap={fitState.textVisualGap}
            data-fit-category-block-gap={fitState.categoryBlockGap}
            data-fit-visible-item-bottom-gap={fitState.visibleItemBottomGap}
            data-fit-visible-text-bottom-gap={fitState.visibleTextBottomGap}
            data-fit-visible-price-bottom-gap={fitState.visiblePriceBottomGap}
            data-fit-visible-content-bottom-gap={fitState.visibleContentBottomGap}
            data-fit-visible-average-fill-ratio={fitState.visibleAverageFillRatio}
            data-fit-visible-min-fill-ratio={fitState.visibleMinFillRatio}
            data-fit-visible-last-column-fill-ratio={fitState.visibleLastColumnFillRatio}
            data-fit-board-inner-right={fitState.boardInnerRight}
            data-fit-rightmost-menu-name-right={fitState.rightmostMenuNameRight}
            data-fit-rightmost-secondary-right={fitState.rightmostSecondaryRight}
            data-fit-rightmost-price-right={fitState.rightmostPriceRight}
            data-fit-rightmost-chip-right={fitState.rightmostChipRight}
            data-fit-rightmost-category-right={fitState.rightmostCategoryRight}
            data-fit-right-safety-gap={fitState.rightSafetyGap}
            data-fit-overflow={fitState.overflow ? "true" : "false"}
            data-cafe-a-layout-input-signature={layoutInputSignature}
            data-cafe-a-menu-image-mode={hasVisibleItemImages ? "true" : "false"}
            data-cafe-a-skin={cafeASkinAttribute}
            data-cafe-a-topline-featured={isSundayLine ? (shouldRenderToplineFeaturedHero ? "true" : "false") : undefined}
            data-one-page-layout-shell={onePageLayoutShell}
            style={{ ...fitGapStyle, ...fitStyle, ...orderedFitFillStyle }}
          >
            {isPanelFlow ? <>
              {renderDesktopMenuGrid({ includeFooter: layoutMode !== "orderedFit" })}
              {layoutMode === "orderedFit" ? footerInfo : null}
            </> : onePageLayoutShell === "brand_top_band" ? (
              isSundayLine ? (
                <>
                  <DesktopToplineInformationHeader
                    data={data}
                    capabilities={capabilities}
                    density={density}
                  />
                  {shouldRenderToplineFeaturedHero ? (
                    <DesktopToplineFeaturedSlot
                      data={data}
                      featuredSlides={featuredHeroSlides}
                      capabilities={capabilities}
                      density={density}
                      customBadgeStyles={customBadgeStyles}
                      priceDisplayMode={priceDisplayMode}
                    />
                  ) : null}
                  {renderDesktopMenuGrid({ includeFooter: onePageCall.enabled })}
                  {!onePageCall.enabled ? <SundayLineDesktopLanguageDock data={data} /> : null}
                </>
              ) : (
                <>
                  <DesktopFixedRail data={data} density={density} variant={onePageLayoutShell} mochaColumnCount={renderFitState.columns + 1}>{null}</DesktopFixedRail>
                  {renderDesktopMenuGrid({ includeFooter: true })}
                  {shouldRenderMenuCoverSection && (
                    <div className="cafe-a-shell-featured-slot min-w-0">
                      <CoverHero
                        data={data}
                        featuredSlides={featuredHeroSlides}
                        capabilities={capabilities}
                        density={density}
                        customBadgeStyles={customBadgeStyles}
                        priceDisplayMode={priceDisplayMode}
                      />
                    </div>
                  )}
                </>
              )
            ) : onePageLayoutShell === "brand_center_rail" || onePageLayoutShell === "brand_center_column" ? (
              <>
                {renderDesktopMenuGrid({ centerRail: true, includeFooter: true })}
                <DesktopFixedRail
                  data={data}
                  density={density}
                  variant={onePageLayoutShell}
                  mochaColumnCount={renderFitState.columns + 1}
                >
                  {shouldRenderMenuCoverSection && (
                    <CoverHero
                      data={data}
                      featuredSlides={featuredHeroSlides}
                      capabilities={capabilities}
                      density={density}
                      customBadgeStyles={customBadgeStyles}
                      priceDisplayMode={priceDisplayMode}
                    />
                  )}
                </DesktopFixedRail>
              </>
            ) : (
              <>
                <DesktopFixedRail data={data} density={density} mochaColumnCount={renderFitState.columns + 1}>
                  {shouldRenderMenuCoverSection && (
                    <CoverHero
                      data={data}
                      featuredSlides={featuredHeroSlides}
                      capabilities={capabilities}
                      density={density}
                      customBadgeStyles={customBadgeStyles}
                      priceDisplayMode={priceDisplayMode}
                    />
                  )}
                </DesktopFixedRail>
                {renderDesktopMenuGrid({ includeFooter: true })}
              </>
            )}
            <div
              aria-hidden={fitPresentationState === "ready"}
              aria-live="polite"
              className={`absolute inset-0 z-[70] grid place-items-center px-6 text-center transition-opacity duration-200 ${
                fitPresentationState === "ready" ? "pointer-events-none opacity-0" : "opacity-100"
              }`}
              data-cafe-a-fit-presentation=""
              role="status"
              style={{
                backgroundColor: isMochaForest ? MOCHA_FOREST_PANEL_COLORS.ivory : backgroundColor,
                fontFamily: "var(--font-family-site)",
              }}
            >
              <div className="flex max-w-sm flex-col items-center rounded-[1.75rem] border border-black/10 bg-white/90 px-8 py-7 text-zinc-900 shadow-[0_18px_55px_rgba(0,0,0,0.12)] backdrop-blur-sm">
                {fitPresentationState === "reload" ? (
                  <div className="grid h-12 w-12 place-items-center rounded-full border-2 border-zinc-300 text-xl font-black" aria-hidden="true">!</div>
                ) : (
                  <div className="h-12 w-12 animate-spin rounded-full border-4 border-zinc-200 border-t-zinc-900 motion-reduce:animate-none" aria-hidden="true" />
                )}
                <p className="mt-5 text-lg font-black tracking-[-0.025em]">
                  {fitPresentationState === "reload" ? "화면을 다시 불러와 주세요" : "최적의 배치를 찾고 있어요"}
                </p>
                <p className="mt-2 text-sm font-semibold leading-relaxed text-zinc-600">
                  {fitPresentationState === "reload"
                    ? "새로고침하면 메뉴판 배치를 다시 계산합니다."
                    : "메뉴와 글자 크기를 화면에 맞추고 있습니다. 잠시만 기다려 주세요."}
                </p>
                {fitPresentationState === "reload" ? (
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    새로고침
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
        {patternBands.kind && <OnePageMobileCallDock />}
      </main>
      <CafeADebugOverlay
        boardRef={desktopFitBoardRef}
        countersRef={cafeADebugCountersRef}
        data={data}
        density={density}
        fitState={fitState}
        layoutInputSignature={layoutInputSignature}
        layoutMode={layoutMode}
        orderedBalancedFinalFillBoost={orderedBalancedFinalFillBoost}
        orderedFitFinalFillCompensation={orderedFitFinalFillCompensation}
        typographySizeSetting={typographySettings.font_size_scale_key}
        visibleCategoryCount={visibleCategoryCount}
        visibleItemCount={visibleItemCount}
        visibleWidgetCount={visibleWidgetCount}
      />
      <CafeMenuImageLightbox
        preview={menuImagePreview}
        onClose={closeMenuImagePreview}
        templateKey={data.menuSite.template_key}
      />
    </CafeATimeSaleInitialNowContext.Provider>
  );
}


export default function CafeDesignA(data: CafeDesignAProps) {
  const device = useMenuCoverRenderDevice(data.previewDevice);
  if (device !== "mobile" && data.pagePresentation !== "multi" && ["cafe_mocha_forest_a", "fast_food_loop_bagel_a", "cafe_sunday_line_a", "cafe_van_gogh_a", "restaurant_aonami_a", "cafe_round_focus_a", "restaurant_onue_a"].includes(data.menuSite.template_key)) {
    return <NativeBasicScroll data={{ ...data, previewDevice: device }} device={device} />;
  }
  if (data.menuSite.template_key === "cafe_noir_a") {
    return <CafeNoirA data={data} />;
  }

  return <CafeDesignAClassic {...data} />;
}

// Contained presentations reuse these native visual primitives. Geometry is
// separate from skin appearance, mobile reading and the legacy multi-page engine.
export {
  DesktopFixedRail as CafeADesktopFixedRail, DesktopToplineInformationHeader as CafeADesktopToplineInformationHeader,
  DesktopToplineFeaturedSlot as CafeADesktopToplineFeaturedSlot, PanelFlowIntro as CafeAPanelFlowIntro, getVisibleMenuPageGroups,
  CategoryTitle as CafeACategoryTitle, MenuItemRow as CafeAMenuItemRow,
  StoreIdentity as CafeAStoreIdentity, CoverHero as CafeACoverHero,
  CafeLanguageHoverControl, CafeMenuImageLightbox,
  getFeaturedHeroSlides, getTimeSaleByItemId, getCategoryPriceRailColumns, getCafeAFooterInfo,
};
export const CafeATimeSaleClock = CafeATimeSaleInitialNowContext.Provider;
