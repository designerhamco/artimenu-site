"use server";

import { josa } from "@/lib/korean-particle";
import { applyBasicEditorPreviewDesign } from "@/lib/basic-editor-preview-design";
import { readSharedSaleChip, saveBadgeStyleDrafts, withoutSharedSaleChip, withSharedSaleChip } from "@/lib/menu-chip-colors";
import { planPriceOptionSave } from "@/lib/price-option-save";
import { readMenuDecorations } from "@/lib/menu-decorations";
import { MENU_NOTICE_KEYS, getMenuNoticeVisibleKey } from "@/lib/menu-notices";
import { readPreviewDesign, serializePreviewDesign } from "@/lib/menu-preview-design";
import { mergeMenuItemImageVisibility } from "@/lib/menu-item-image-visibility";
import { getDiningTemplateFeatures } from "@/lib/dining-product-tiers";
import { hasOrderCustomizationContent, parseCourseOrderGroups, parseMenuOrderCustomization, type MenuOrderCustomization, type MenuOrderOptionGroup } from "@/lib/menu-order-customization";

import { setMenuPublicationStatus } from "@/lib/server/menu-publication-service";
import { setMenuTextColorsFromForm } from "@/lib/menu-text-colors";

import { getSavedMenuDesign } from "@/lib/menu-design-identity";
import { getNeutralDesignAppearance, buildMenuDesignReset } from "@/lib/menu-design-mutation";
import { getDefaultDesignReview } from "@/lib/menu-design-policy";
import { menuSurfaceSettingsFromForm, withMenuSurfaceSettings } from "@/lib/menu-design-surfaces";
import { menuAppearanceFromForm } from "@/lib/menu-appearance";

import { MAX_MENU_POPUP_IMAGES, validateMenuPopupImage, type MenuPopupImage } from "@/lib/menu-popup";
import { randomUUID } from "node:crypto";
import { getNativePatternBand, getMenuPatternBands, isMenuPatternBandPath, isMenuPatternBandThickness, supportsMenuPatternBands } from "@/lib/menu-pattern-bands";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { markMenuThumbnailStale } from "@/lib/server/menu-thumbnail-stale";
import { redirect } from "next/navigation";

import { getLegacyBadgeTypeForLabel, MENU_BADGE_MAX_LENGTH, normalizeBadgeLabelForSave, normalizeMenuBadgeLabel } from "@/lib/menu-badges";
import {
  isPromotionDisplayPage,
  normalizeMenuPageDisplaySettings,
  serializeMenuPageDisplaySettings,
  type MenuPageDisplaySettings,
} from "@/lib/display-page-settings";
import {
  DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES,
  DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB,
  getDisplayVideoFolder,
  getNewDisplayVideoFileProblem,
  getOrphanDisplayVideoPaths,
  getUploadedDisplayVideoPaths,
  isDisplayVideoCountAllowed,
} from "@/lib/display-video-upload-policy";
import { pageSettingKeys } from "@/lib/menu-editor";
import { getMenuEditorCapabilitiesForMenuSite } from "@/lib/menu-editor-capabilities";
import {
  getAiUsage,
  getAiUsageFromCreditSpend,
  getAiUsageSnapshotFromCredits,
  isAiUsageExceeded,
  normalizeMenuLinkPlanKey,
} from "@/lib/menu-ai-usage";
import { AI_FEATURE_CREDIT_COSTS, getFullTranslationCreditCost } from "@/lib/ai-credits";
import { getAiCreditBalanceForMenuSite, spendAiCredits } from "@/lib/server/ai-credits-service";
import {
  requireMenuSiteWriteAccess,
} from "@/lib/server/menu-site-access-service";
import { MenuSiteAccessError, type MenuSitePermission } from "@/lib/menu-site-permissions";
import { DEFAULT_LOCALE, LOCALE_LABELS, TRANSLATABLE_LOCALES, getEnabledLocales, isSupportedLocale, type SupportedLocale } from "@/lib/locales";
import type {
  AutoTranslationDraftPatch,
  AutoTranslationLocaleResult,
  EditableTranslationDraftValue,
  EditableTranslationEntityType,
  EditableTranslationLocale,
  PartialTranslationActionResult,
} from "@/lib/menu-localization-draft";
import { CUSTOM_TRANSLATION_MAX_LENGTH, CUSTOM_TRANSLATIONS_KEY, withCustomTranslations } from "@/lib/menu-custom-translations";
import { loadCustomPhrases, syncLinkedCustomTranslations } from "@/lib/server/menu-custom-phrase-service";
import { PARTIAL_TRANSLATION_FAILURE_MESSAGE, getSafeTranslationErrorMessage } from "@/lib/menu-translation-errors";
import {
  createStarterMenuData,
  getFirstCompleteStarterFeaturedSlide,
  getStarterPreset,
  resolveStarterFeaturedSlides,
} from "@/lib/menu-starter-presets";
import {
  parseCafeAStarterResetFinalSavePayload,
  validateCafeAStarterResetSnapshot,
  type CafeAStarterResetFinalSavePayload,
  type CafeAStarterResetSnapshot,
} from "@/lib/cafe-a-starter-reset";
import { isValidRestaurantPhone, MENU_FIELD_LIMITS, MENU_LIMITS } from "@/lib/menu-limits";
import {
  AUBE_TABLE_MAX_MENU_PAGES,
  isAubeTableTemplate,
  normalizeAubeTableCoverBackgroundColor,
  normalizeAubeTableCoverBackgroundOpacity,
  normalizeAubeTableLayoutColumns,
  normalizeAubeTableTextAlignment,
} from "@/lib/aube-table";
import { getTimeSaleTargetPriceId } from "@/lib/time-sale-targets";
import { getTemplateContentLimits } from "@/lib/template-content-limits";
import { normalizePcTabletLayoutMode, supportsPcTabletLayoutMode } from "@/lib/menu-layout-modes";
import { isPriceDisplayMode } from "@/lib/menu-price-format";
import {
  getTimeSalePriceLabelForSave,
  normalizeTimeSaleDisplayMode,
  normalizeTimeSaleDisplayText,
  parseTimeSalePriceInputToWon,
  isTimeSaleTemplate,
  isEmptyNewMenuTimeSalePlaceholder,
  normalizeTimeSaleBadgeBackgroundColor,
  normalizeTimeSaleBadgeText,
  MENU_TIME_SALE_SAVE_PAYLOAD_SCHEMA_VERSION,
  TIME_SALE_DISPLAY_TEXT_MAX_LENGTH,
  TIME_SALE_TIMEZONE,
  TIME_SALE_TYPE,
  TIME_SALE_BADGE_TEXT_MAX_LENGTH,
  type MenuTimeSaleManagementDraft,
  type MenuTimeSaleSavePayload,
  type TimeSaleDisplayMode,
} from "@/lib/menu-time-sales";
import {
  getNextTimeSaleStartMs,
  normalizeDailyTime,
  normalizeTimeSaleScheduleType,
  TIME_SALE_SCHEDULE_TIME_ZONE,
  type TimeSaleScheduleType,
} from "@/lib/menu-time-sale-schedule";
import {
  findOverlappingTimeSales,
  validateTimeSaleLimit,
  type TimeSaleValidationEntry,
} from "@/lib/menu-time-sale-validation";
import {
  parseMenuWidgetFinalSaveDraftPayload,
  remapMenuWidgetFinalSavePayloadIds,
  shouldRunMenuWidgetFinalSave,
  isUuid,
  type MenuWidgetFinalSavePayload,
  type MenuWidgetFinalSaveValidationError,
} from "@/lib/menu-widget-save-contract";
import { MAX_MENU_WIDGET_DESCRIPTION_LENGTH, MAX_MENU_WIDGET_TITLE_LENGTH } from "@/lib/menu-widgets";
import { getLegacyMenuPath, getPublicMenuPath } from "@/lib/menu-url";
import { isSocialLinkType } from "@/lib/social-links";
import {
  generateMenuCleanupStructure,
  generateMenuItemDescriptionDraft,
  runMenuTranslationDraft,
  runMenuTranslationUpdate,
  TARGET_TRANSLATION_LOCALES,
  translatePartialMenuCategoryFields,
  translatePartialMenuHeroFields,
  translatePartialMenuItemFields,
  type MenuCleanupStructuredResult,
} from "@/lib/server/menu-translation-service";
import { saveMenuWidgetsForFinalDraft, type MenuWidgetFinalSaveError } from "@/lib/server/menu-widget-final-save-service";
import { cleanupSavedMenuWidgetImages } from "@/lib/server/menu-widget-image-cleanup-service";
import { createClient } from "@/lib/supabase/server";
import type { Database, Json, MenuSectionKey } from "@/lib/supabase/types";
import { BADGE_STYLE_KEYS, isHexColor, type BadgeStyleKey, type BadgeStyles } from "@/lib/template-badge-styles";
import { normalizeBackgroundColor } from "@/lib/template-background-colors";
import { getBasicPricingCapabilities, getTemplateCapabilities, type TemplateCapabilities } from "@/lib/template-capabilities";
import { getTemplateType, isTemplateSupportedForService } from "@/lib/template-types";
import { isEnglishFontValue, isKoreanFontValue } from "@/lib/font-options";
import {
  TYPOGRAPHY_ROLE_KEYS,
  getCafeATypographyRolePayload,
  hasCustomTypographyRoleSettings,
  normalizeFontSizeScaleKeyForTemplate,
  normalizeTypographyRoleSettings,
  type TypographyRoleSettings,
} from "@/lib/template-typography-presets";
import {
  FEATURED_SLIDES_PAGE_SETTINGS_KEY,
  hasFeaturedSlidesSetting,
  mergePageSettings,
  validateMenuItemTrait,
  type FeaturedSlideSettings,
} from "@/types/menu";

const MENU_IMAGES_BUCKET = "menu-images";
const MENU_VIDEOS_BUCKET = "menu-videos";
const MENU_WIDGET_FINAL_SAVE_PAYLOAD_FIELD = "menuWidgetFinalSavePayload";
const CAFE_A_STARTER_RESET_FINAL_SAVE_PAYLOAD_FIELD = "cafeAStarterResetFinalSavePayload";
const MENU_TIME_SALE_SAVE_PAYLOAD_FIELD = "time_sale_save_payload";
const TRANSLATION_RECOVERY_JOB_ID_FIELD = "translation_recovery_job_id";
const PUBLIC_PRESET_IMAGE_PREFIXES = ["/placeholders/", "/menu-templates/"] as const;
type MenuCategoryInsert = Database["public"]["Tables"]["menu_categories"]["Insert"];
type MenuCategoryUpdate = Database["public"]["Tables"]["menu_categories"]["Update"];
type MenuSite = Database["public"]["Tables"]["menu_sites"]["Row"];
type MenuSiteUpdate = Database["public"]["Tables"]["menu_sites"]["Update"];
type MenuPageInsert = Database["public"]["Tables"]["menu_pages"]["Insert"];
type MenuPageUpdate = Database["public"]["Tables"]["menu_pages"]["Update"];
type MenuItemInsert = Database["public"]["Tables"]["menu_items"]["Insert"];
type MenuItemUpdate = Database["public"]["Tables"]["menu_items"]["Update"];
type AubeTableMenuPageInsert = MenuPageInsert & { layout_columns?: 1 | 2; text_alignment?: "left" | "center" };
type AubeTableMenuCategoryInsert = MenuCategoryInsert & {
  course_price?: number | null;
  course_price_label?: string | null;
  course_price_visible?: boolean;
  course_price_description?: string | null;
  course_price_description_visible?: boolean;
};
type AubeTableMenuCategoryUpdate = MenuCategoryUpdate & Omit<AubeTableMenuCategoryInsert, keyof MenuCategoryInsert>;
type AubeTableMenuItemInsert = MenuItemInsert & { menu_page_id?: string | null };
type AubeTableMenuItemUpdate = MenuItemUpdate & { menu_page_id?: string | null; category_id?: string | null };
type MenuChefInsert = Database["public"]["Tables"]["menu_chefs"]["Insert"];
type MenuChefUpdate = Database["public"]["Tables"]["menu_chefs"]["Update"];
type MenuEventInsert = Database["public"]["Tables"]["menu_events"]["Insert"];
type MenuEventUpdate = Database["public"]["Tables"]["menu_events"]["Update"];
type MenuSocialLinkInsert = Database["public"]["Tables"]["menu_social_links"]["Insert"];
type MenuSocialLinkUpdate = Database["public"]["Tables"]["menu_social_links"]["Update"];
type MenuItemPriceOptionInsert = Database["public"]["Tables"]["menu_item_price_options"]["Insert"];
type MenuItemPriceOptionUpdate = Database["public"]["Tables"]["menu_item_price_options"]["Update"];
type MenuCategoryPriceColumnInsert = Database["public"]["Tables"]["menu_category_price_columns"]["Insert"];
type MenuCategoryPriceColumnUpdate = Database["public"]["Tables"]["menu_category_price_columns"]["Update"];
type MenuItemPriceColumnValueInsert = Database["public"]["Tables"]["menu_item_price_column_values"]["Insert"];
type MenuItemPriceColumnValueUpdate = Database["public"]["Tables"]["menu_item_price_column_values"]["Update"];
type MenuItemPriceColumnValueRow = Database["public"]["Tables"]["menu_item_price_column_values"]["Row"];
type MenuPromotionInsert = Database["public"]["Tables"]["menu_promotions"]["Insert"];
type MenuPromotionUpdate = Database["public"]["Tables"]["menu_promotions"]["Update"];
type MenuPromotionRow = Database["public"]["Tables"]["menu_promotions"]["Row"];
type MenuPromotionItemInsert = Database["public"]["Tables"]["menu_promotion_items"]["Insert"];
type MenuPromotionItemUpdate = Database["public"]["Tables"]["menu_promotion_items"]["Update"];
type MenuPromotionItemRow = Database["public"]["Tables"]["menu_promotion_items"]["Row"];
type MenuItemTraitInsert = Database["public"]["Tables"]["menu_item_traits"]["Insert"];
type MenuItemTraitUpdate = Database["public"]["Tables"]["menu_item_traits"]["Update"];
type MenuTranslationJobUpdate = Database["public"]["Tables"]["menu_translation_jobs"]["Update"];
type MenuSiteTranslationInsert = Database["public"]["Tables"]["menu_site_translations"]["Insert"];
type MenuPageTranslationInsert = Database["public"]["Tables"]["menu_page_translations"]["Insert"];
type MenuCategoryTranslationInsert = Database["public"]["Tables"]["menu_category_translations"]["Insert"];
type MenuItemTranslationInsert = Database["public"]["Tables"]["menu_item_translations"]["Insert"];
type MenuItemPriceOptionTranslationInsert = Database["public"]["Tables"]["menu_item_price_option_translations"]["Insert"];
type MenuPromotionTranslationInsert = Database["public"]["Tables"]["menu_promotion_translations"]["Insert"];
type MenuWidgetTranslationInsert = Database["public"]["Tables"]["menu_widget_translations"]["Insert"];
type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;
type MenuSaveTraceValue = string | number | boolean | null | undefined;
type MenuSaveTraceFields = Record<string, MenuSaveTraceValue>;
type MenuSaveTraceContext = {
  enabled: boolean;
  traceId: string;
  menuSiteId: string;
  actionStartedAtMs: number;
};

function isMenuSaveTraceQaEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.ENABLE_MENU_SAVE_TRACE_QA === "true";
}

function createMenuSaveTrace(menuSiteId: string): MenuSaveTraceContext {
  return {
    enabled: isMenuSaveTraceQaEnabled(),
    traceId: randomUUID(),
    menuSiteId,
    actionStartedAtMs: Date.now(),
  };
}

function getMenuSaveTraceElapsedMs(startedAtMs: number) {
  return Date.now() - startedAtMs;
}

function getSafeSupabaseErrorFields(error: unknown): MenuSaveTraceFields {
  if (!error || typeof error !== "object") return {};
  const record = error as Record<string, unknown>;
  return {
    errorCode: typeof record.code === "string" ? record.code : null,
    errorMessage: typeof record.message === "string" ? record.message : null,
    errorDetails: typeof record.details === "string" ? record.details : null,
    errorHint: typeof record.hint === "string" ? record.hint : null,
  };
}

function isTranslationJobWritePermissionError(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const record = error as Record<string, unknown>;
  const code = typeof record.code === "string" ? record.code : "";
  const message = typeof record.message === "string" ? record.message : "";

  return code === "42501" && message.includes("menu_translation_jobs");
}

function logMenuSaveTrace(trace: MenuSaveTraceContext | null | undefined, fields: MenuSaveTraceFields) {
  if (!trace?.enabled) return;

  console.log(
    "[menu-save-trace]",
    JSON.stringify({
      traceId: trace.traceId,
      menuSiteId: trace.menuSiteId,
      timestamp: new Date().toISOString(),
      actionElapsedMs: getMenuSaveTraceElapsedMs(trace.actionStartedAtMs),
      ...fields,
    })
  );
}

function startMenuSaveTraceStage(trace: MenuSaveTraceContext | null | undefined, stage: string, fields: MenuSaveTraceFields = {}) {
  const startedAtMs = Date.now();
  logMenuSaveTrace(trace, {
    stage,
    status: "start",
    elapsedMs: 0,
    ...fields,
  });

  return (status: "success" | "error", nextFields: MenuSaveTraceFields = {}) => {
    logMenuSaveTrace(trace, {
      stage,
      status,
      elapsedMs: getMenuSaveTraceElapsedMs(startedAtMs),
      ...fields,
      ...nextFields,
    });
  };
}

function normalizeNullableStringForDiff(value: unknown) {
  if (typeof value !== "string") return value == null ? null : String(value);
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function normalizeNullableNumberForDiff(value: unknown) {
  if (value == null || value === "") return null;
  const numberValue = typeof value === "number" ? value : Number(value);
  return Number.isFinite(numberValue) ? numberValue : null;
}

function normalizeNullableTimeForDiff(value: unknown) {
  if (typeof value !== "string") return null;
  const normalized = normalizeDailyTime(value);
  return normalized;
}

function normalizeJsonForDiff(value: Json | null | undefined) {
  if (value == null) return null;
  return value;
}

function stableStringifyForDiff(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((entry) => stableStringifyForDiff(entry)).join(",")}]`;
  }
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableStringifyForDiff(record[key])}`)
    .join(",")}}`;
}

function jsonValuesEqualForDiff(left: Json | null | undefined, right: Json | null | undefined) {
  return stableStringifyForDiff(normalizeJsonForDiff(left)) === stableStringifyForDiff(normalizeJsonForDiff(right));
}

function isoDateValuesEqualForDiff(left: unknown, right: unknown) {
  if (typeof left !== "string" || typeof right !== "string") return left === right;
  const leftDate = new Date(left);
  const rightDate = new Date(right);
  if (Number.isNaN(leftDate.getTime()) || Number.isNaN(rightDate.getTime())) {
    return left === right;
  }
  return leftDate.toISOString() === rightDate.toISOString();
}

function isMenuItemPriceColumnValueUnchanged(
  existing: Pick<MenuItemPriceColumnValueRow, "price_column_id" | "price" | "price_label" | "visible">,
  next: Pick<MenuItemPriceColumnValueUpdate, "price_column_id" | "price" | "price_label" | "visible">,
) {
  return (
    existing.price_column_id === next.price_column_id &&
    normalizeNullableNumberForDiff(existing.price) === normalizeNullableNumberForDiff(next.price) &&
    normalizeNullableStringForDiff(existing.price_label) === normalizeNullableStringForDiff(next.price_label) &&
    Boolean(existing.visible) === Boolean(next.visible)
  );
}

function isMenuPromotionUnchanged(existing: MenuPromotionRow, next: MenuPromotionInsert) {
  return (
    existing.name === next.name &&
    Boolean(existing.active) === Boolean(next.active) &&
    existing.schedule_type === next.schedule_type &&
    isoDateValuesEqualForDiff(existing.starts_at, next.starts_at) &&
    isoDateValuesEqualForDiff(existing.ends_at, next.ends_at) &&
    normalizeNullableTimeForDiff(existing.daily_start_time) === normalizeNullableTimeForDiff(next.daily_start_time) &&
    normalizeNullableTimeForDiff(existing.daily_end_time) === normalizeNullableTimeForDiff(next.daily_end_time) &&
    existing.timezone === next.timezone &&
    jsonValuesEqualForDiff(existing.settings, next.settings)
  );
}

function isMenuPromotionTargetUnchanged(
  existing: Pick<MenuPromotionItemRow, "menu_item_id" | "price_column_id" | "price_option_id" | "sale_price" | "sale_price_label" | "visible" | "settings">,
  next: Pick<MenuPromotionItemUpdate, "menu_item_id" | "price_column_id" | "price_option_id" | "sale_price" | "sale_price_label" | "visible" | "settings">,
) {
  return (
    existing.menu_item_id === next.menu_item_id &&
    getTimeSaleTargetPriceId(existing) === (next.price_column_id ?? next.price_option_id ?? null) &&
    normalizeNullableNumberForDiff(existing.sale_price) === normalizeNullableNumberForDiff(next.sale_price) &&
    normalizeNullableStringForDiff(existing.sale_price_label) === normalizeNullableStringForDiff(next.sale_price_label) &&
    Boolean(existing.visible) === Boolean(next.visible) &&
    jsonValuesEqualForDiff(existing.settings, next.settings)
  );
}

function isPublicPresetImageUrl(value: string | null | undefined) {
  return Boolean(value && PUBLIC_PRESET_IMAGE_PREFIXES.some((prefix) => value.startsWith(prefix)));
}

function assertMenuSiteDraftImage(
  menuId: string,
  imageUrl: string | null,
  imagePath: string | null,
  tab: "basic" | "intro" | "cover" | "menu" = "menu",
) {
  if (imagePath && !imagePath.startsWith(`menu-sites/${menuId}/`)) {
    redirectToTabEditWithError(menuId, tab, "이미지 경로가 해당 메뉴판에 속하지 않아요.");
  }

  if (imagePath && !imageUrl) {
    redirectToTabEditWithError(menuId, tab, "이미지 URL과 저장 경로를 함께 확인해 주세요.");
  }

  if (imageUrl && !imagePath && !isPublicPresetImageUrl(imageUrl)) {
    redirectToTabEditWithError(menuId, tab, "이미지 정보가 올바르지 않아요.");
  }
}

function normalizeFeaturedSlideString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function parseFeaturedSlidesPayload(menuId: string, formData: FormData, maxSlides: number) {
  const rawValue = getString(formData, "featured_slides");

  if (!rawValue) {
    return [] satisfies FeaturedSlideSettings[];
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(rawValue);
  } catch {
    redirectToTabEditWithError(menuId, "cover", "대표 슬라이드 정보를 다시 확인해 주세요.");
  }

  if (!Array.isArray(parsed)) {
    redirectToTabEditWithError(menuId, "cover", "대표 슬라이드 정보 형식이 올바르지 않아요.");
  }

  const limit = Math.max(1, Math.min(5, Math.trunc(maxSlides)));

  if (parsed.length > limit) {
    redirectToTabEditWithError(menuId, "cover", `대표 슬라이드는 최대 ${limit}개까지 등록할 수 있어요.`);
  }

  const seenSlideIds = new Set<string>();
  const seenFeaturedItemIds = new Set<string>();

  return parsed.map((rawSlide, index) => {
    if (!rawSlide || typeof rawSlide !== "object" || Array.isArray(rawSlide)) {
      redirectToTabEditWithError(menuId, "cover", "대표 슬라이드 정보 형식이 올바르지 않아요.");
    }

    const slide = rawSlide as Record<string, unknown>;
    const id = normalizeFeaturedSlideString(slide.id);
    const imageUrl = normalizeFeaturedSlideString(slide.imageUrl) ?? normalizeFeaturedSlideString(slide.image_url);
    const imagePath = normalizeFeaturedSlideString(slide.imagePath) ?? normalizeFeaturedSlideString(slide.image_path);
    const featuredItemId = normalizeFeaturedSlideString(slide.featuredItemId) ?? normalizeFeaturedSlideString(slide.featured_item_id);

    if (!id) {
      redirectToTabEditWithError(menuId, "cover", "대표 슬라이드 ID가 올바르지 않아요.");
    }

    if (seenSlideIds.has(id)) {
      redirectToTabEditWithError(menuId, "cover", "대표 슬라이드 ID가 중복됐어요.");
    }
    seenSlideIds.add(id);

    if (featuredItemId) {
      if (seenFeaturedItemIds.has(featuredItemId)) {
        redirectToTabEditWithError(menuId, "cover", "같은 대표 상품은 한 번만 선택할 수 있어요.");
      }
      seenFeaturedItemIds.add(featuredItemId);
    }

    for (const [label, value] of [
      ["이미지 URL", imageUrl],
      ["이미지 경로", imagePath],
    ] as const) {
      if (value && value.length > 2048) {
        redirectToTabEditWithError(menuId, "cover", `대표 슬라이드 ${josa(label, "이")} 너무 길어요.`);
      }
    }

    if (imagePath && !imagePath.startsWith(`menu-sites/${menuId}/`)) {
      redirectToTabEditWithError(menuId, "cover", "대표 슬라이드 이미지 경로가 올바르지 않아요.");
    }

    if (imageUrl && !imagePath && !isPublicPresetImageUrl(imageUrl)) {
      redirectToTabEditWithError(menuId, "cover", "대표 슬라이드 이미지 정보가 올바르지 않아요.");
    }

    return {
      id,
      image_url: imageUrl,
      image_path: imagePath,
      featured_item_id: featuredItemId,
      sort_order: index,
    } satisfies FeaturedSlideSettings;
  });
}

async function getValidFeaturedItemIds(supabase: SupabaseServerClient, menuId: string, featuredSlides: FeaturedSlideSettings[]) {
  const requestedItemIds = [...new Set(featuredSlides.map((slide) => slide.featured_item_id).filter((id): id is string => Boolean(id)))];

  if (requestedItemIds.length === 0) {
    return new Set<string>();
  }

  const { data, error } = await supabase
    .from("menu_items")
    .select("id")
    .eq("menu_site_id", menuId)
    .eq("visible", true)
    .in("id", requestedItemIds);

  if (error) {
    redirectToTabEditWithError(menuId, "cover", `대표 상품 확인에 실패했어요: ${error.message}`);
  }

  const validItemIds = new Set((data ?? []).map((item) => item.id));

  for (const itemId of requestedItemIds) {
    if (!validItemIds.has(itemId)) {
      redirectToTabEditWithError(menuId, "cover", "대표 상품은 공개/활성 메뉴 중에서 선택해 주세요.");
    }
  }

  return validItemIds;
}

function getFirstFeaturedImageSlide(featuredSlides: FeaturedSlideSettings[]) {
  return featuredSlides.find((slide) => Boolean(slide.image_url)) ?? null;
}

function getFirstLinkedFeaturedSlide(featuredSlides: FeaturedSlideSettings[], validItemIds: Set<string>) {
  return featuredSlides.find((slide) => Boolean(slide.image_url && slide.featured_item_id && validItemIds.has(slide.featured_item_id))) ?? null;
}

function getOrderedIds(formData: FormData) {
  const rawValue = getString(formData, "orderedIds");
  try {
    const parsed = JSON.parse(rawValue);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string" && Boolean(id)) : [];
  } catch {
    return [];
  }
}

function getMenuItemBadgeLabelFromForm(menuId: string, formData: FormData) {
  try {
    return normalizeBadgeLabelForSave(formData.get("item_badge_label"), formData.get("item_custom_badge_label"));
  } catch (error) {
    redirectToMenuEditWithError(menuId, error instanceof Error ? error.message : "배지 문구를 확인해 주세요.");
  }
}

function getJsonObject(value: unknown): Record<string, Json> {
  return value && typeof value === "object" && !Array.isArray(value) ? { ...(value as Record<string, Json>) } : {};
}

function getJsonString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function formatServerActionLogContext(context: Record<string, unknown>) {
  return JSON.stringify(context);
}

async function getLatestProductKeyForMenuSite(supabase: SupabaseServerClient, menuId: string) {
  const { data, error } = await supabase
    .from("orders")
    .select("product_key")
    .eq("menu_site_id", menuId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return null;
  }

  return data?.product_key ?? null;
}

async function canManageMenuPagesForMenuSite(supabase: SupabaseServerClient, menuId: string, templateKey?: string | null) {
  const productKey = await getLatestProductKeyForMenuSite(supabase, menuId);
  return getMenuEditorCapabilitiesForMenuSite(productKey, getTemplateType(templateKey), {
    supportsMultiPage: getTemplateCapabilities(templateKey).multiPage?.enabled === true,
  }).canManageMenuPages;
}

async function assertCanManageMenuPages(supabase: SupabaseServerClient, menuId: string, templateKey?: string | null) {
  if (await canManageMenuPagesForMenuSite(supabase, menuId, templateKey)) return;

  redirectToMenuEditWithError(menuId, "베이직은 하나의 메뉴 구성으로 제공되어 페이지를 추가, 수정, 복사, 삭제하거나 정렬할 수 없어요.");
}

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function getNullableString(formData: FormData, key: string) {
  const value = getString(formData, key);
  return value || null;
}

async function hasEnoughAiCredits(menuId: string, cost: number) {
  const balance = await getAiCreditBalanceForMenuSite(menuId);
  return balance ? balance.remainingCredits >= cost : null;
}

function getBoolean(formData: FormData, key: string) {
  return formData.get(key) === "on";
}

function getNumber(formData: FormData, key: string, fallback = 0) {
  const value = Number(getString(formData, key));
  return Number.isFinite(value) ? value : fallback;
}

function getOptionalNumber(formData: FormData, key: string) {
  const rawValue = getString(formData, key);
  if (!rawValue) return undefined;
  const value = Number(rawValue);
  return Number.isFinite(value) ? value : undefined;
}

function parseMenuWidgetFinalSavePayloadFromForm(
  menuId: string,
  formData: FormData,
  widgetsEnabled: boolean,
): MenuWidgetFinalSavePayload | null {
  const rawValue = getString(formData, MENU_WIDGET_FINAL_SAVE_PAYLOAD_FIELD);
  if (!rawValue) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawValue);
  } catch {
    redirectToMenuEditWithError(menuId, "위젯 저장 정보 형식이 올바르지 않아요.");
  }

  const parseResult = parseMenuWidgetFinalSaveDraftPayload(parsed);
  if (!parseResult.ok) {
    redirectToMenuEditWithError(menuId, getMenuWidgetFinalSaveValidationMessage(parseResult.errors));
  }

  if (!widgetsEnabled) {
    if (shouldRunMenuWidgetFinalSave(parseResult.value)) {
      redirectToMenuEditWithError(menuId, "이 템플릿에서는 메뉴 위젯을 사용할 수 없어요.");
    }
    return null;
  }

  return parseResult.value;
}

function parseCafeAStarterResetFinalSavePayloadFromForm({
  menuId,
  formData,
  menuSite,
}: {
  menuId: string;
  formData: FormData;
  menuSite: MenuSite;
}): CafeAStarterResetFinalSavePayload | null {
  const rawValue = getString(formData, CAFE_A_STARTER_RESET_FINAL_SAVE_PAYLOAD_FIELD);
  if (!rawValue) return null;

  if (menuSite.template_key !== "cafe_design_a" && menuSite.template_key !== "cafe_mocha_forest_a" && menuSite.template_key !== "cafe_sunday_line_a" && menuSite.template_key !== "cafe_van_gogh_a" && menuSite.template_key !== "restaurant_aonami_a" && menuSite.template_key !== "restaurant_hanago_a" && menuSite.template_key !== "fast_food_pauls_burger_a" && menuSite.template_key !== "restaurant_gnq_a" && menuSite.template_key !== "restaurant_toriclub_a" && menuSite.template_key !== "restaurant_aged_hanwoo_a" && menuSite.template_key !== "cafe_round_focus_a" && menuSite.template_key !== "fast_food_loop_bagel_a") {
    redirectToMenuEditWithError(menuId, "CafeA starter family 샘플 저장 정보가 현재 템플릿과 맞지 않아요.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawValue);
  } catch {
    redirectToMenuEditWithError(menuId, "오브커피 샘플 저장 정보 형식이 올바르지 않아요.");
  }

  const parseResult = parseCafeAStarterResetFinalSavePayload(parsed);
  if (!parseResult.ok) {
    redirectToMenuEditWithError(menuId, parseResult.errors[0]?.message ?? "오브커피 샘플 저장 정보를 확인해 주세요.");
  }

  return parseResult.payload;
}

function isMenuTimeSaleManagementDraft(value: unknown): value is MenuTimeSaleManagementDraft {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const draft = value as Record<string, unknown>;
  if (typeof draft.clientKey !== "string") return false;
  if (draft.promotionId !== null && typeof draft.promotionId !== "string") return false;
  if (typeof draft.enabled !== "boolean") return false;
  if (typeof draft.name !== "string") return false;
  if (typeof draft.active !== "boolean") return false;
  if (typeof draft.startsAt !== "string") return false;
  if (typeof draft.endsAt !== "string") return false;
  if (typeof draft.scheduleType !== "string") return false;
  if (draft.dailyStartTime !== null && typeof draft.dailyStartTime !== "string") return false;
  if (draft.dailyEndTime !== null && typeof draft.dailyEndTime !== "string") return false;
  if (typeof draft.timeDisplayMode !== "string") return false;
  if (draft.displayText !== null && typeof draft.displayText !== "string") return false;
  if (typeof draft.badgeText !== "string") return false;
  if (typeof draft.badgeBackgroundColor !== "string") return false;
  if (!Array.isArray(draft.targets)) return false;

  return draft.targets.every((target) => {
    if (!target || typeof target !== "object" || Array.isArray(target)) return false;
    const targetDraft = target as Record<string, unknown>;
    return (
      (targetDraft.targetId === null || typeof targetDraft.targetId === "string") &&
      typeof targetDraft.itemId === "string" &&
      (targetDraft.priceColumnId === null || typeof targetDraft.priceColumnId === "string") &&
      (typeof targetDraft.salePrice === "string" || typeof targetDraft.salePrice === "number" || targetDraft.salePrice === null) &&
      (targetDraft.salePriceLabel === undefined || targetDraft.salePriceLabel === null || typeof targetDraft.salePriceLabel === "string") &&
      typeof targetDraft.visible === "boolean"
    );
  });
}

function parseMenuTimeSaleSavePayloadFromForm(menuId: string, formData: FormData): MenuTimeSaleSavePayload | null {
  const rawValue = getString(formData, MENU_TIME_SALE_SAVE_PAYLOAD_FIELD);
  if (!rawValue) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawValue);
  } catch {
    redirectToMenuEditWithError(menuId, "타임세일 저장 정보 형식이 올바르지 않아요.");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    redirectToMenuEditWithError(menuId, "타임세일 저장 정보 형식이 올바르지 않아요.");
  }

  const payload = parsed as Record<string, unknown>;
  if (payload.schemaVersion !== MENU_TIME_SALE_SAVE_PAYLOAD_SCHEMA_VERSION) {
    redirectToMenuEditWithError(menuId, "타임세일 저장 정보 버전이 올바르지 않아요. 새로고침 후 다시 저장해 주세요.");
  }
  if (payload.mode !== "merge" && payload.mode !== "replace") {
    redirectToMenuEditWithError(menuId, "타임세일 저장 방식을 확인해 주세요.");
  }
  if (!Array.isArray(payload.entries) || !payload.entries.every(isMenuTimeSaleManagementDraft)) {
    redirectToMenuEditWithError(menuId, "타임세일 저장 항목을 확인해 주세요.");
  }
  if (!Array.isArray(payload.deletedPromotionIds) || !payload.deletedPromotionIds.every((id) => typeof id === "string")) {
    redirectToMenuEditWithError(menuId, "타임세일 삭제 요청을 확인해 주세요.");
  }

  return {
    schemaVersion: MENU_TIME_SALE_SAVE_PAYLOAD_SCHEMA_VERSION,
    mode: payload.mode,
    entries: payload.entries.filter((entry) => !isEmptyNewMenuTimeSalePlaceholder(entry)),
    deletedPromotionIds: payload.deletedPromotionIds,
  };
}

function createMenuTimeSaleSavePayloadFromCafeAStarterResetSnapshot(
  snapshot: CafeAStarterResetSnapshot
): MenuTimeSaleSavePayload {
  return {
    schemaVersion: MENU_TIME_SALE_SAVE_PAYLOAD_SCHEMA_VERSION,
    mode: "replace",
    entries: snapshot.timeSales.map((timeSale) => ({
      clientKey: `starter:${timeSale.presetKey}`,
      promotionId: null,
      enabled: true,
      name: timeSale.name,
      active: timeSale.active,
      startsAt: timeSale.startsAt,
      endsAt: timeSale.endsAt,
      scheduleType: timeSale.scheduleType,
      dailyStartTime: timeSale.dailyStartTime,
      dailyEndTime: timeSale.dailyEndTime,
      timeDisplayMode: timeSale.timeDisplayMode,
      displayText: timeSale.timeDisplayText,
      badgeText: timeSale.badgeText,
      badgeBackgroundColor: timeSale.badgeBackgroundColor,
      targets: timeSale.targets.map((target) => ({
        targetId: null,
        itemId: target.itemId,
        priceColumnId: target.priceColumnId,
        salePrice: target.salePrice,
        salePriceLabel: target.salePriceLabel,
        visible: target.visible,
      })),
    })),
    deletedPromotionIds: [],
  };
}

function getMenuWidgetFinalSaveValidationMessage(errors: readonly MenuWidgetFinalSaveValidationError[]) {
  return errors[0]?.message ?? "위젯 저장 정보를 확인해 주세요.";
}

function getMenuWidgetFinalSaveActionErrorMessage(error: MenuWidgetFinalSaveError) {
  if (error.code === "VALIDATION_FAILED" || error.code === "UNSUPPORTED_TEMPLATE" || error.code === "FORBIDDEN") {
    return error.message;
  }

  return "위젯 저장 중 문제가 발생했어요. 내용을 확인한 뒤 다시 저장해 주세요.";
}

function validateRequiredText(menuId: string, value: string, label: string, maxLength: number, tab = "menu") {
  if (!value) {
    redirectToTabEditWithError(menuId, tab, `${josa(label, "은")} 필수 입력이에요.`);
  }

  if (value.length > maxLength) {
    redirectToTabEditWithError(menuId, tab, `${josa(label, "은")} 최대 ${maxLength}자까지 입력 가능해요.`);
  }
}

function validateOptionalText(menuId: string, value: string | null, label: string, maxLength: number, tab = "menu") {
  if (value && value.length > maxLength) {
    redirectToTabEditWithError(menuId, tab, `${josa(label, "은")} 최대 ${maxLength}자까지 입력 가능해요.`);
  }
}

function validatePriceOptionForm(menuId: string, formData: FormData) {
  const label = getString(formData, "price_option_label");
  const price = getOptionalNumber(formData, "price_option_price");
  const priceLabel = getNullableString(formData, "price_option_price_label");

  validateRequiredText(menuId, label, "옵션명", MENU_FIELD_LIMITS.menuItemPriceOptions.label);
  validateOptionalText(menuId, priceLabel, "옵션 가격 표시 문구", MENU_FIELD_LIMITS.menuItemPriceOptions.priceLabel);

  if (price === undefined) {
    redirectToMenuEditWithError(menuId, "옵션 가격을 입력해 주세요.");
  }

  return {
    label,
    price,
    price_label: priceLabel,
    sort_order: getNumber(formData, "price_option_sort_order"),
  };
}

function getMaxPriceOptionsPerItem(capabilities: TemplateCapabilities) {
  return capabilities.maxPriceOptionsPerItem ?? MENU_LIMITS.maxPriceOptionsPerItem;
}

function getPriceOptionLimitError(maxOptions: number) {
  if (maxOptions === 3) {
    return "이 템플릿에서는 옵션별 가격을 최대 3개까지 표시할 수 있어요.";
  }

  return `가격 옵션은 아이템당 최대 ${maxOptions}개까지 등록할 수 있어요.`;
}

function assertPriceOptionLimit(menuId: string, optionCount: number, maxOptions: number) {
  if (optionCount > maxOptions) {
    redirectToMenuEditWithError(menuId, getPriceOptionLimitError(maxOptions));
  }
}

function getNewMenuItemPriceOptions(menuId: string, formData: FormData, maxOptions: number = MENU_LIMITS.maxPriceOptionsPerItem) {
  const options = Array.from({ length: MENU_LIMITS.maxPriceOptionsPerItem }, (_, index) => {
    const label = getString(formData, `new_price_option_${index}_label`);
    const price = getOptionalNumber(formData, `new_price_option_${index}_price`);
    const priceLabel = getNullableString(formData, `new_price_option_${index}_price_label`);
    const sortOrder = getNumber(formData, `new_price_option_${index}_sort_order`, index + 1);

    if (!label && price === undefined && !priceLabel) return null;

    validateRequiredText(menuId, label, "옵션명", MENU_FIELD_LIMITS.menuItemPriceOptions.label);
    validateOptionalText(menuId, priceLabel, "가격 표시 문구", MENU_FIELD_LIMITS.menuItemPriceOptions.priceLabel);

    if (price === undefined) {
      redirectToMenuEditWithError(menuId, "옵션 가격을 입력해 주세요.");
    }

    return {
      label,
      price,
      price_label: priceLabel,
      visible: true,
      sort_order: sortOrder,
    };
  }).filter((option): option is NonNullable<typeof option> => Boolean(option));

  assertPriceOptionLimit(menuId, options.length, maxOptions);
  return options;
}

type MenuItemTraitSlotInput = {
  id: string | null;
  label: string;
  value: number;
  visible: boolean;
  sort_order: number;
};

type MenuItemTraitDraftInput = {
  id?: unknown;
  label?: unknown;
  value?: unknown;
  visible?: unknown;
  sortOrder?: unknown;
  maxValue?: unknown;
};

function getMenuItemTraitSlots(menuId: string, formData: FormData): MenuItemTraitSlotInput[] {
  return Array.from({ length: MENU_LIMITS.maxTraitsPerItem }, (_, index) => {
    const id = getNullableString(formData, `trait_slot_${index}_id`);
    const label = getString(formData, `trait_slot_${index}_label`);
    const value = getNumber(formData, `trait_slot_${index}_value`, MENU_FIELD_LIMITS.menuItemTraits.minValue);
    const visible = getBoolean(formData, `trait_slot_${index}_visible`);
    const sortOrder = getNumber(formData, `trait_slot_${index}_sort_order`, index);

    if (!label) {
      return { id, label, value, visible, sort_order: sortOrder };
    }

    const validation = validateMenuItemTrait({
      label,
      value,
      max_value: MENU_FIELD_LIMITS.menuItemTraits.defaultMaxValue,
      visible,
      sort_order: sortOrder,
    });

    if (!validation.ok) {
      redirectToMenuEditWithError(menuId, validation.message);
    }

    return {
      id,
      ...validation.trait,
    };
  });
}

function getMenuItemTraitSlotsFromDraft(menuId: string, drafts: unknown): MenuItemTraitSlotInput[] {
  const draftSlots = Array.isArray(drafts) ? (drafts as MenuItemTraitDraftInput[]) : [];

  return Array.from({ length: MENU_LIMITS.maxTraitsPerItem }, (_, index) => {
    const draft = draftSlots[index] ?? {};
    const id = normalizeDraftString(draft.id) || null;
    const label = normalizeDraftString(draft.label);
    const value = normalizeDraftNumber(draft.value) || MENU_FIELD_LIMITS.menuItemTraits.minValue;
    const visible = normalizeDraftBoolean(draft.visible);
    const sortOrder = normalizeDraftNumber(draft.sortOrder ?? index);

    if (!label) {
      return { id, label, value, visible, sort_order: sortOrder };
    }

    const validation = validateMenuItemTrait({
      label,
      value,
      max_value: MENU_FIELD_LIMITS.menuItemTraits.defaultMaxValue,
      visible,
      sort_order: sortOrder,
    });

    if (!validation.ok) {
      redirectToMenuEditWithError(menuId, validation.message);
    }

    return {
      id,
      ...validation.trait,
    };
  });
}

async function syncMenuItemTraitSlots(
  supabase: Awaited<ReturnType<typeof createClient>>,
  menuId: string,
  itemId: string,
  slots: MenuItemTraitSlotInput[]
) {
  for (const slot of slots) {
    if (!slot.label) {
      if (slot.id) {
        const { error } = await supabase
          .from("menu_item_traits")
          .update({ visible: false, updated_at: new Date().toISOString() })
          .eq("id", slot.id)
          .eq("menu_site_id", menuId)
          .eq("menu_item_id", itemId);

        if (error) {
          redirectToMenuEditWithError(menuId, `빈 맛/특징 지표 숨김 처리에 실패했어요: ${error.message}`);
        }
      }

      continue;
    }

    const payload: MenuItemTraitInsert | MenuItemTraitUpdate = {
      label: slot.label,
      value: slot.value,
      max_value: MENU_FIELD_LIMITS.menuItemTraits.defaultMaxValue,
      visible: slot.visible,
      sort_order: slot.sort_order,
      updated_at: new Date().toISOString(),
    };

    if (slot.id) {
      const { error } = await supabase
        .from("menu_item_traits")
        .update(payload)
        .eq("id", slot.id)
        .eq("menu_site_id", menuId)
        .eq("menu_item_id", itemId);

      if (error) {
        redirectToMenuEditWithError(menuId, `맛/특징 지표 저장에 실패했어요: ${error.message}`);
      }

      continue;
    }

    const insertPayload: MenuItemTraitInsert = {
      menu_site_id: menuId,
      menu_item_id: itemId,
      label: slot.label,
      value: slot.value,
      max_value: MENU_FIELD_LIMITS.menuItemTraits.defaultMaxValue,
      visible: slot.visible,
      sort_order: slot.sort_order,
    };
    const { error } = await supabase.from("menu_item_traits").insert(insertPayload);

    if (error) {
      redirectToMenuEditWithError(menuId, `맛/특징 지표 저장에 실패했어요: ${error.message}`);
    }
  }
}

function isMissingBadgeLabelColumnError(error: { message: string; code?: string } | null) {
  return Boolean(
    error &&
      (error.message.toLowerCase().includes("badge_label") ||
        error.message.toLowerCase().includes("could not find") ||
        error.code === "42703")
  );
}

function validateRequiredPhone(menuId: string, value: string | null, label: string, tab = "about") {
  if (!value) {
    redirectToTabEditWithError(menuId, tab, `${josa(label, "은")} 필수 입력이에요.`);
  }

  if (!isValidRestaurantPhone(value)) {
    redirectToTabEditWithError(menuId, tab, `${label} 형식이 올바르지 않아요.`);
  }
}

function isMenuSectionKey(value: string | null): value is MenuSectionKey {
  return value === "set_menu" || value === "main_menu" || value === "dessert_drink";
}

function getMenuPageSectionKey(value: string | null): MenuSectionKey {
  return isMenuSectionKey(value) ? value : "main_menu";
}

function getDateString(formData: FormData, key: string) {
  return getNullableString(formData, key);
}

function getEditPath(menuId: string, params?: { error?: string; message?: string; tab?: string; editingItemId?: string; saved?: boolean }) {
  const searchParams = new URLSearchParams();

  if (params?.tab) {
    searchParams.set("tab", params.tab);
  }

  if (params?.error) {
    searchParams.set("error", params.error);
  }

  if (params?.message) {
    searchParams.set("message", params.message);
  }

  if (params?.saved) searchParams.set("saved", "1");

  if (params?.editingItemId) {
    searchParams.set("editingItemId", params.editingItemId);
  }

  const query = searchParams.toString();
  return `/mypage/menus/${menuId}/edit${query ? `?${query}` : ""}`;
}

function redirectToEditWithError(menuId: string, message: string): never {
  redirect(getEditPath(menuId, { error: message }));
}

function redirectToTabEdit(menuId: string, tab: string, message: string): never {
  redirect(getEditPath(menuId, { tab, message }));
}

function redirectAfterEditorSave(menuId: string, tab: string, message: string): never {
  redirect(getEditPath(menuId, { tab, message, saved: true }));
}

function redirectToTabEditWithError(menuId: string, tab: string, message: string): never {
  redirect(getEditPath(menuId, { tab, error: message }));
}

function redirectToMenuEdit(menuId: string, message: string): never {
  redirect(getEditPath(menuId, { tab: "menu", message }));
}

function redirectToMenuEditWithError(menuId: string, message: string): never {
  redirect(getEditPath(menuId, { tab: "menu", error: message }));
}

function revalidateMenuPaths(menuId: string, slug?: string) {
  revalidatePath("/mypage");
  // 내 메뉴판 썸네일 (2026-12-07): every saved change makes the card picture due for a new capture.
  after(() => markMenuThumbnailStale(menuId));
  revalidatePath(getEditPath(menuId));

  if (slug) {
    revalidatePath(getPublicMenuPath(slug));
    revalidatePath(getLegacyMenuPath(slug));
  }
}

async function removeMenuImagePath(
  supabase: Awaited<ReturnType<typeof createClient>>,
  menuId: string,
  imagePath: string | null | undefined
) {
  if (!imagePath) {
    return null;
  }

  if (!imagePath.startsWith(`menu-sites/${menuId}/`)) {
    return new Error("이미지 경로가 해당 메뉴판에 속하지 않아요.");
  }

  const { error } = await supabase.storage.from(MENU_IMAGES_BUCKET).remove([imagePath]);
  return error;
}

async function removeMenuVideoPath(
  supabase: Awaited<ReturnType<typeof createClient>>,
  menuId: string,
  videoPath: string | null | undefined,
) {
  if (!videoPath) {
    return null;
  }

  if (!videoPath.startsWith(`menu-sites/${menuId}/draft/display-videos/`)) {
    return new Error("동영상 경로가 해당 메뉴판에 속하지 않아요.");
  }

  const { error } = await supabase.storage.from(MENU_VIDEOS_BUCKET).remove([videoPath]);
  return error;
}

/** 다른 메뉴판이 가져오기로 같은 영상 파일을 쓰고 있으면 지우지 않는다. */
async function keepDisplayVideoPathsUsedByOtherMenus(
  supabase: Awaited<ReturnType<typeof createClient>>,
  menuId: string,
  videoPaths: string[],
) {
  if (videoPaths.length === 0) return videoPaths;

  const { data, error } = await supabase
    .from("menu_pages")
    .select("display_settings")
    .neq("menu_site_id", menuId)
    .in("display_settings->promotion->>videoPath", videoPaths);

  if (error) {
    console.warn(`Display video reference check failed: ${error.message}`);
    return [];
  }

  const usedElsewhere = getUploadedDisplayVideoPaths((data ?? []).map((page) => page.display_settings));
  return videoPaths.filter((path) => !usedElsewhere.has(path));
}

/** 저장 전에 올렸다가 쓰이지 않은 영상 파일을 하루가 지난 뒤 정리한다. 실패해도 저장은 그대로 둔다. */
async function removeOrphanDisplayVideos(
  supabase: Awaited<ReturnType<typeof createClient>>,
  menuId: string,
  referencedPaths: ReadonlySet<string>,
) {
  const folder = getDisplayVideoFolder(menuId);
  const { data: files, error } = await supabase.storage.from(MENU_VIDEOS_BUCKET).list(folder, { limit: 100 });

  if (error) {
    console.warn(`Display video orphan listing failed for ${menuId}: ${error.message}`);
    return;
  }

  const orphanPaths = await keepDisplayVideoPathsUsedByOtherMenus(
    supabase,
    menuId,
    getOrphanDisplayVideoPaths({ folder, files: files ?? [], referencedPaths, nowMs: Date.now() }),
  );

  if (orphanPaths.length === 0) return;

  const { error: removeError } = await supabase.storage.from(MENU_VIDEOS_BUCKET).remove(orphanPaths);
  if (removeError) {
    console.warn(`Display video orphan cleanup failed for ${menuId}: ${removeError.message}`);
  }
}

async function requireOwnedMenuSite(
  menuId: string,
  options: {
    inactiveMessage?: string;
    permission?: Extract<MenuSitePermission, "menu.edit" | "menu.publish" | "ai.use">;
  } = {},
) {
  let writeAccess: Awaited<ReturnType<typeof requireMenuSiteWriteAccess>>;

  try {
    writeAccess = await requireMenuSiteWriteAccess(menuId, options.permission ?? "menu.edit", "menu_editor_action");
  } catch (error) {
    if (error instanceof MenuSiteAccessError && error.code === "AUTH_REQUIRED") {
      redirect(`/sign-in?next=/mypage/menus/${menuId}/edit`);
    }

    const message = error instanceof MenuSiteAccessError
      ? options.inactiveMessage ?? error.message
      : "메뉴판 권한을 확인하지 못했어요.";
    redirectToEditWithError(menuId, message);
  }

  const { supabase, context } = writeAccess;

  const menuSiteSelect = "id, user_id, name, slug, status, published_at, template_key, template_category, restaurant_name, restaurant_category, menu_cover_label, menu_cover_title, menu_cover_description, brand_description, cover_image_url, cover_image_path, settings, page_settings";
  const fallbackMenuSiteSelect = "id, user_id, name, slug, status, published_at, template_key, restaurant_name, restaurant_category, menu_cover_title, menu_cover_description, brand_description, cover_image_url, cover_image_path, settings, page_settings";

  const primaryResult = await supabase
    .from("menu_sites")
    .select(menuSiteSelect)
    .eq("id", menuId)
    .maybeSingle();
  let menuSite = primaryResult.data as MenuSite | null;
  let error = primaryResult.error;

  const menuSiteErrorMessage = error?.message.toLowerCase() ?? "";
  if (error && ["template_category", "menu_cover_label"].some((column) => menuSiteErrorMessage.includes(column))) {
    const fallbackResult = await supabase
      .from("menu_sites")
      .select(fallbackMenuSiteSelect)
      .eq("id", menuId)
      .maybeSingle();

    menuSite = fallbackResult.data as MenuSite | null;
    error = fallbackResult.error;
  }

  if (error) {
    console.error("[menu-editor] menu site ownership check failed", { menuId, message: error.message, code: error.code });
    redirectToEditWithError(menuId, "이 메뉴판을 수정할 권한이 없어요.");
  }

  if (!menuSite) {
    redirectToEditWithError(menuId, "이 메뉴판을 수정할 권한이 없어요.");
  }

  return {
    supabase,
    user: { id: context.actorUserId },
    accessContext: context,
    menuSite,
  };
}

export async function updateBadgeStylesAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const badgeStyles = BADGE_STYLE_KEYS.reduce<BadgeStyles>((styles, key) => {
    const backgroundColor = getString(formData, `badge_${key}_background_color`);
    const textColor = getString(formData, `badge_${key}_text_color`);

    if (!isHexColor(backgroundColor) || !isHexColor(textColor)) {
      redirectToTabEditWithError(menuId, "design", "배지 색상은 #RRGGBB 형식으로 입력해 주세요.");
    }

    styles[key] = {
      background_color: backgroundColor.toUpperCase(),
      text_color: textColor.toUpperCase(),
    };
    return styles;
  }, {} as BadgeStyles);
  const settings = {
    ...getJsonObject(menuSite.settings),
    badge_styles: badgeStyles,
  };

  const { error } = await supabase
    .from("menu_sites")
    .update({ settings, updated_at: new Date().toISOString() })
    .eq("id", menuId);

  if (error) redirectToTabEditWithError(menuId, "design", `배지 색상 저장에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "design", "배지/칩 색상이 저장됐어요.");
}

export async function switchMenuTemplateAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  await requireOwnedMenuSite(menuId);
  redirectToTabEditWithError(
    menuId,
    "design",
    "디자인 템플릿은 각각 별도 구독 상품이에요. 다른 템플릿을 구독한 뒤 메뉴 가져오기를 이용해 주세요.",
  );
}

export async function resetBadgeStylesAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const settings = getJsonObject(menuSite.settings);
  delete settings.badge_styles;

  const { error } = await supabase
    .from("menu_sites")
    .update({ settings, updated_at: new Date().toISOString() })
    .eq("id", menuId);

  if (error) redirectToTabEditWithError(menuId, "design", `배지 기본값 복원에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "design", "현재 템플릿의 기본 배지 색상으로 되돌렸어요.");
}

export async function updateBadgeStyleKeyAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const styleKey = getString(formData, "badge_style_key") as BadgeStyleKey;
  const backgroundColor = getString(formData, "badge_background_color");
  const textColor = getString(formData, "badge_text_color");

  if (!BADGE_STYLE_KEYS.includes(styleKey)) {
    redirectToMenuEditWithError(menuId, "배지 종류를 다시 선택해 주세요.");
  }

  if (!isHexColor(backgroundColor) || !isHexColor(textColor)) {
    redirectToMenuEditWithError(menuId, "배지 색상은 #RRGGBB 형식으로 입력해 주세요.");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const settings = getJsonObject(menuSite.settings);
  const badgeStyles = getJsonObject(settings.badge_styles);
  badgeStyles[styleKey] = {
    background_color: backgroundColor.toUpperCase(),
    text_color: textColor.toUpperCase(),
  };
  settings.badge_styles = badgeStyles;

  const { error } = await supabase
    .from("menu_sites")
    .update({ settings, updated_at: new Date().toISOString() })
    .eq("id", menuId);

  if (error) redirectToMenuEditWithError(menuId, `배지 색상 저장에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "배지 색상이 저장됐어요.");
}

export async function resetBadgeStyleKeyAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const styleKey = getString(formData, "badge_style_key") as BadgeStyleKey;

  if (!BADGE_STYLE_KEYS.includes(styleKey)) {
    redirectToMenuEditWithError(menuId, "배지 종류를 다시 선택해 주세요.");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const settings = getJsonObject(menuSite.settings);
  const badgeStyles = getJsonObject(settings.badge_styles);
  delete badgeStyles[styleKey];

  if (Object.keys(badgeStyles).length > 0) {
    settings.badge_styles = badgeStyles;
  } else {
    delete settings.badge_styles;
  }

  const { error } = await supabase
    .from("menu_sites")
    .update({ settings, updated_at: new Date().toISOString() })
    .eq("id", menuId);

  if (error) redirectToMenuEditWithError(menuId, `배지 기본값 복원에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "선택한 배지를 현재 템플릿의 기본 색상으로 되돌렸어요.");
}

export async function translateMenuSiteAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, user, menuSite } = await requireOwnedMenuSite(menuId, { permission: "ai.use" });
  const jobSupabase = await createClient();
  const productKey = await getLatestProductKeyForMenuSite(supabase, menuId);
  const aiUsagePlanKey = normalizeMenuLinkPlanKey(productKey);
  const fullTranslationUsage = getAiUsage(menuSite.settings, aiUsagePlanKey, "ai_translate_full");
  const hasFullTranslationCredits = await hasEnoughAiCredits(menuId, AI_FEATURE_CREDIT_COSTS.full_translation);
  const targetLocales = getEnabledLocales(menuSite.settings).filter((locale): locale is (typeof TARGET_TRANSLATION_LOCALES)[number] =>
    TARGET_TRANSLATION_LOCALES.includes(locale as (typeof TARGET_TRANSLATION_LOCALES)[number])
  );

  if (targetLocales.length === 0) {
    redirectToTabEditWithError(menuId, "localization", "자동 번역을 실행할 외국어를 먼저 선택해 주세요.");
  }

  if (hasFullTranslationCredits === false || (hasFullTranslationCredits === null && isAiUsageExceeded(fullTranslationUsage))) {
    redirectToTabEditWithError(menuId, "localization", "AI 크레딧이 부족해요. 크레딧을 충전하면 계속 사용할 수 있어요.");
  }

  const startedAt = new Date().toISOString();
  const { data: job, error: jobError } = await jobSupabase
    .from("menu_translation_jobs")
    .insert({
      menu_site_id: menuId,
      requested_by: user.id,
      status: "running",
      target_locales: [...targetLocales],
      started_at: startedAt,
      updated_at: startedAt,
    })
    .select("id")
    .single();

  if (jobError && !isTranslationJobWritePermissionError(jobError)) {
    const safeMessage = getSafeTranslationErrorMessage(jobError?.message ?? null);
    console.error("[menu-translation] job creation failed", { menuId, message: jobError?.message ?? "unknown" });
    redirectToTabEditWithError(menuId, "localization", safeMessage);
  }

  if (jobError) {
    console.warn("[menu-translation] job history unavailable; continuing translation", {
      menuId,
      message: jobError.message,
    });
  }

  let translatedEntities = 0;

  try {
    const result = await runMenuTranslationUpdate(supabase, menuId, targetLocales);
    translatedEntities = result.translatedEntities;
    const completedAt = new Date().toISOString();
    const updatePayload: MenuTranslationJobUpdate = {
      status: "completed",
      completed_at: completedAt,
      updated_at: completedAt,
    };
    if (job) {
      const { error: updateJobError } = await jobSupabase.from("menu_translation_jobs").update(updatePayload).eq("id", job.id);

      if (updateJobError && !isTranslationJobWritePermissionError(updateJobError)) {
        throw new Error(`번역 작업 상태 저장에 실패했어요: ${updateJobError.message}`);
      }
    }

    if (translatedEntities > 0) {
      await spendAiCredits({ userId: menuSite.user_id, menuSiteId: menuId, featureKey: "full_translation" });
    }
  } catch (error) {
    const failedAt = new Date().toISOString();
    const errorMessage = error instanceof Error ? error.message : "번역 중 알 수 없는 오류가 발생했어요.";
    const safeMessage = translatedEntities > 0 ? PARTIAL_TRANSLATION_FAILURE_MESSAGE : getSafeTranslationErrorMessage(errorMessage);
    console.error("[menu-translation] update failed", { menuId, jobId: job?.id ?? null, message: errorMessage });
    if (job) {
      await jobSupabase
        .from("menu_translation_jobs")
        .update({
          status: "failed",
          error_message: safeMessage,
          completed_at: failedAt,
          updated_at: failedAt,
        })
        .eq("id", job.id);
    }

    revalidateMenuPaths(menuId, menuSite.slug);
    redirectToTabEditWithError(menuId, "localization", safeMessage);
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(
    menuId,
    "localization",
    translatedEntities > 0 ? "자동 번역 업데이트가 완료됐어요." : "최신 번역이 이미 준비되어 있어요."
  );
}

export async function generateMenuSiteTranslationDraftAction(input: {
  menuId: string;
  targetLocales: SupportedLocale[];
  mode?: TranslationRunMode;
  retryOfJobId?: string;
}): Promise<FullTranslationDraftActionResult> {
  const menuId = input.menuId?.trim();
  if (!menuId) {
    return { ok: false, message: "자동 번역 초안 생성 중 오류가 발생했어요. 다시 시도해 주세요." };
  }

  const mode: TranslationRunMode = input.mode === "single" || input.mode === "retry_failed" ? input.mode : "all";
  const targetLocales = input.targetLocales.filter((locale): locale is EditableTranslationLocale =>
    TARGET_TRANSLATION_LOCALES.includes(locale as (typeof TARGET_TRANSLATION_LOCALES)[number])
  );
  const uniqueTargetLocales = [...new Set(targetLocales)] as EditableTranslationLocale[];

  if (uniqueTargetLocales.length === 0) {
    return { ok: false, message: "자동 번역을 실행할 외국어를 먼저 선택해 주세요." };
  }

  if ((mode === "single" || mode === "retry_failed") && uniqueTargetLocales.length !== 1) {
    return { ok: false, message: "언어별 자동 번역은 한 번에 하나의 언어만 실행할 수 있어요." };
  }

  if (mode === "retry_failed" && !input.retryOfJobId?.trim()) {
    return { ok: false, message: "실패한 언어 재시도 정보가 없어 일반 언어별 번역으로 다시 실행해 주세요." };
  }

  let draftJobId: string | null = null;
  let draftSupabase: SupabaseServerClient | null = null;

  try {
    const { supabase, menuSite } = await requireOwnedMenuSite(menuId, { permission: "ai.use" });
    const jobSupabase = await createClient();
    draftSupabase = jobSupabase;
    const enabledTargetLocales = getEnabledLocales(menuSite.settings).filter((locale): locale is EditableTranslationLocale =>
      TARGET_TRANSLATION_LOCALES.includes(locale as (typeof TARGET_TRANSLATION_LOCALES)[number])
    );
    const enabledTargetLocaleSet = new Set(enabledTargetLocales);
    const requestedDisabledLocale = uniqueTargetLocales.find((locale) => !enabledTargetLocaleSet.has(locale));

    if (requestedDisabledLocale) {
      return { ok: false, message: `${LOCALE_LABELS[requestedDisabledLocale]}를 먼저 사용 언어로 설정하고 저장해 주세요.` };
    }

    const productKey = await getLatestProductKeyForMenuSite(supabase, menuId);
    const aiUsagePlanKey = normalizeMenuLinkPlanKey(productKey);
    const isFullRun = mode === "all";
    const featureKey = isFullRun ? "full_translation" : "partial_translation";
    // Full runs cost one credit per requested language (2026-12-03); single-language runs keep the partial price.
    const creditCost = isFullRun ? getFullTranslationCreditCost(uniqueTargetLocales.length) : AI_FEATURE_CREDIT_COSTS[featureKey];
    const usageType = isFullRun ? "ai_translate_full" : "ai_translate_partial";
    const legacyUsage = getAiUsage(menuSite.settings, aiUsagePlanKey, usageType);
    const accountCreditBalance = await getAiCreditBalanceForMenuSite(menuId);
    const currentUsage = getAiUsageSnapshotFromCredits(accountCreditBalance)?.[usageType] ?? legacyUsage;
    const hasTranslationCredits = accountCreditBalance
      ? accountCreditBalance.remainingCredits >= creditCost
      : null;

    if (hasTranslationCredits === false || (hasTranslationCredits === null && isAiUsageExceeded(currentUsage))) {
      return { ok: false, message: "AI 크레딧이 부족해요. 크레딧을 충전하면 계속 사용할 수 있어요.", usage: currentUsage };
    }

    const startedAt = new Date().toISOString();
    const { data: job, error: jobError } = await jobSupabase
      .from("menu_translation_jobs")
      .insert({
        menu_site_id: menuId,
        requested_by: menuSite.user_id,
        status: "running",
        target_locales: uniqueTargetLocales,
        started_at: startedAt,
        updated_at: startedAt,
      })
      .select("id")
      .single();

    if (jobError && !isTranslationJobWritePermissionError(jobError)) {
      const safeMessage = getSafeTranslationErrorMessage(jobError?.message ?? null);
      console.error("[localization:auto-translate] draft job creation failed", {
        menuId,
        mode,
        targetLocales: uniqueTargetLocales,
        message: jobError?.message ?? "unknown",
      });
      return { ok: false, message: safeMessage, usage: currentUsage };
    }

    if (jobError) {
      console.warn("[localization:auto-translate] draft job history unavailable; continuing translation", {
        menuId,
        mode,
        targetLocales: uniqueTargetLocales,
        message: jobError.message,
      });
    }

    draftJobId = job?.id ?? null;

    const result = await runMenuTranslationDraft(supabase, menuId, uniqueTargetLocales);
    const failedLocaleLabels = result.localeResults
      .filter((localeResult) => !localeResult.ok)
      .map((localeResult) => LOCALE_LABELS[localeResult.locale])
      .join(", ");
    const untranslatedWarningCount = result.localeResults.reduce((total, localeResult) => total + localeResult.untranslatedWarningCount, 0);
    const failedLocaleResults = result.localeResults.filter((localeResult) => !localeResult.ok);
    const succeededOrSkippedLocaleResults = result.localeResults.filter((localeResult) => localeResult.ok);
    const overallStatus =
      failedLocaleResults.length === 0
        ? "success"
        : succeededOrSkippedLocaleResults.length > 0 && result.translatedEntities > 0
        ? "partial_success"
        : "failed";
    const localeResults: AutoTranslationLocaleResult[] = result.localeResults.map((localeResult) => {
      const status: TranslationRunLocaleStatus = localeResult.ok
        ? localeResult.translatedEntities > 0 || localeResult.draftRowCount > 0
          ? "success"
          : "skipped"
        : "failed";

      return {
        locale: localeResult.locale,
        status,
        translatedEntities: localeResult.translatedEntities,
        translatedTextUnits: localeResult.translatedTextUnits,
        draftRowCount: localeResult.draftRowCount,
        userMessage: localeResult.ok ? null : getSafeTranslationErrorMessage(localeResult.error),
      };
    });
    const entityTypeByTable = {
      menu_site_translations: "site",
      menu_page_translations: "page",
      menu_category_translations: "category",
      menu_item_translations: "item",
      menu_item_price_option_translations: "priceOption",
      menu_promotion_translations: "promotion",
      menu_widget_translations: "widget",
      menu_custom_phrases: "phrase",
    } as const satisfies Record<string, EditableTranslationEntityType>;
    const data: AutoTranslationDraftPatch[] = result.rows.flatMap((row) => {
      const entityType = entityTypeByTable[row.table as keyof typeof entityTypeByTable];
      if (!entityType) return [];

      return Object.entries(row.fields).flatMap(([field, value]) => {
        // A name longer than its field stays empty ("번역 필요") instead of failing the save later.
        if (!value || (entityType === "phrase" && value.length > CUSTOM_TRANSLATION_MAX_LENGTH)) return [];
        return [
          {
            entityType,
            entityId: row.entityId,
            field,
            locale: row.locale,
            value,
            sourceHash: row.sourceTextHash,
          },
        ];
      });
    });
    const completedAt = new Date().toISOString();
    const jobErrorMessage =
      overallStatus === "success"
        ? null
        : failedLocaleLabels
        ? `${failedLocaleLabels} 번역 실패`
        : "자동 번역 초안 생성 실패";
    if (job) {
      const { error: updateJobError } = await jobSupabase
        .from("menu_translation_jobs")
        .update({
          status: overallStatus === "failed" ? "failed" : "completed",
          error_message: jobErrorMessage,
          completed_at: completedAt,
          updated_at: completedAt,
          draft_payload: data.length > 0 ? (data as Json) : null,
          locale_results: localeResults as Json,
          result_version: 1,
        })
        .eq("id", job.id);

      if (updateJobError && !isTranslationJobWritePermissionError(updateJobError)) {
        throw new Error(`번역 작업 상태 저장에 실패했어요: ${updateJobError.message}`);
      }

      if (updateJobError) {
        draftJobId = null;
      }
    }

    let usage = currentUsage;
    let creditCharged = false;
    let chargedCost: number = creditCost;

    if (result.translatedEntities > 0) {
      const usedAt = new Date();
      // Charge only for the languages that actually produced a draft, never more than the price shown on the button.
      if (isFullRun) chargedCost = getFullTranslationCreditCost(localeResults.filter((localeResult) => localeResult.status === "success").length);
      const creditSpend = await spendAiCredits({ userId: menuSite.user_id, menuSiteId: menuId, featureKey, cost: chargedCost });
      usage = getAiUsageFromCreditSpend(usageType, creditSpend.usedCredits, creditSpend.totalCredits, usedAt);
      creditCharged = true;
    }

    if (overallStatus === "failed") {
      return {
        ok: false,
        message:
          failedLocaleLabels
            ? `${failedLocaleLabels} 번역에 실패했어요. 성공한 번역 초안은 없어요.`
            : "자동 번역 초안 생성 중 오류가 발생했어요. 다시 시도해 주세요.",
        usage,
        jobId: draftJobId,
        overallStatus,
        localeResults: localeResults.filter((localeResult) => localeResult.status !== "success"),
        credit: {
          charged: false,
          transactionType: result.translatedEntities > 0 ? featureKey : null,
          amount: 0,
        },
      };
    }

    return {
      ok: true,
      data,
      usage,
      message:
        overallStatus === "partial_success" && failedLocaleLabels
          ? `${failedLocaleLabels} 번역은 실패했지만, 완료된 번역 초안은 유지돼요. 실패한 언어만 다시 시도할 수 있어요.`
        : untranslatedWarningCount > 0
          ? "자동 번역 초안이 생성됐어요. 일부 항목은 원문이 남아 있을 수 있으니 저장 전 내용을 확인해 주세요."
          : result.translatedEntities > 0
          ? isFullRun
            ? "전체 자동 번역 초안이 생성됐어요. 저장 후 공개 메뉴판에 반영돼요."
            : `${LOCALE_LABELS[uniqueTargetLocales[0]]} 자동 번역 초안이 생성됐어요. 저장 후 공개 메뉴판에 반영돼요.`
          : "최신 번역이 이미 준비되어 있어요.",
      jobId: draftJobId,
      overallStatus,
      localeResults,
      credit: {
        charged: creditCharged,
        transactionType: creditCharged ? featureKey : null,
        amount: creditCharged ? chargedCost : 0,
      },
    };
  } catch (error) {
    if (draftSupabase && draftJobId) {
      const failedAt = new Date().toISOString();
      await draftSupabase
        .from("menu_translation_jobs")
        .update({
          status: "failed",
          error_message: getSafeTranslationErrorMessage(error instanceof Error ? error.message : null),
          completed_at: failedAt,
          updated_at: failedAt,
        })
        .eq("id", draftJobId);
    }

    console.error(`[localization:auto-translate] draft action failed ${formatServerActionLogContext({
      menuId,
      mode,
      targetLocales: uniqueTargetLocales,
      retryOfJobId: input.retryOfJobId?.trim() || null,
      message: error instanceof Error ? error.message : "unknown",
      stack: error instanceof Error ? error.stack : undefined,
    })}`);
    return {
      ok: false,
      message: getSafeTranslationErrorMessage(error instanceof Error ? error.message : "자동 번역 초안 생성 중 오류가 발생했어요."),
      jobId: draftJobId,
      overallStatus: "failed",
      localeResults: uniqueTargetLocales.map((locale) => ({
        locale,
        status: "failed",
        translatedEntities: 0,
        translatedTextUnits: 0,
        draftRowCount: 0,
        userMessage: getSafeTranslationErrorMessage(error instanceof Error ? error.message : null),
      })),
      credit: {
        charged: false,
        transactionType: mode === "all" ? "full_translation" : "partial_translation",
        amount: 0,
      },
    };
  }
}

async function saveBadgeStyleFromMenuItemForm(
  supabase: Awaited<ReturnType<typeof createClient>>,
  menuId: string,
  menuSite: { settings: unknown; page_settings: unknown; template_key: string | null },
  formData: FormData
) {
  const styleKey = getString(formData, "badge_style_key") as BadgeStyleKey;
  if (!styleKey) return;

  if (!BADGE_STYLE_KEYS.includes(styleKey)) {
    redirectToMenuEditWithError(menuId, "배지 종류를 다시 선택해 주세요.");
  }

  const backgroundColor = getString(formData, "badge_background_color");
  const textColor = getString(formData, "badge_text_color");

  if (!isHexColor(backgroundColor) || !isHexColor(textColor)) {
    redirectToMenuEditWithError(menuId, "배지 색상은 #RRGGBB 형식으로 입력해 주세요.");
  }

  const saved = saveBadgeStyleDrafts({
    templateKey: menuSite.template_key ?? "", settings: menuSite.settings, pageSettings: menuSite.page_settings,
    drafts: [{ styleKey, backgroundColor, textColor }],
  });

  const { error } = await supabase
    .from("menu_sites")
    .update({ settings: saved.settings as Json, ...(saved.pageChanged ? { page_settings: saved.pageSettings as Json } : {}), updated_at: new Date().toISOString() })
    .eq("id", menuId);

  if (error) redirectToMenuEditWithError(menuId, `배지 색상 저장에 실패했어요: ${error.message}`);
}

/** A sale colour that covered every sale (old 디자인 편집 or a starter) becomes each sale's own colour
 * once one sale gets a different colour, so only that sale changes. */
async function moveSharedSaleChipToSales(supabase: SupabaseServerClient, menuId: string, entries: { badgeBackgroundColor?: unknown; badgeTextColor?: unknown }[]) {
  if (entries.length === 0) return;
  const { data: site, error: siteError } = await supabase.from("menu_sites").select("page_settings").eq("id", menuId).maybeSingle();
  if (siteError) redirectToMenuEditWithError(menuId, `타임세일 색상 확인에 실패했어요: ${siteError.message}`);
  const shared = readSharedSaleChip(site?.page_settings);
  const differs = (value: unknown, color?: string) => Boolean(color) && typeof value === "string" && value.toUpperCase() !== color;
  if (!entries.some(entry => differs(entry.badgeBackgroundColor, shared.background) || differs(entry.badgeTextColor, shared.text))) return;

  const { data: sales, error: salesError } = await supabase.from("menu_promotions").select("id, settings").eq("menu_site_id", menuId).eq("type", TIME_SALE_TYPE);
  if (salesError) redirectToMenuEditWithError(menuId, `타임세일 색상 확인에 실패했어요: ${salesError.message}`);
  const updates = await Promise.all((sales ?? []).map(sale => supabase.from("menu_promotions")
    .update({ settings: withSharedSaleChip(sale.settings, shared) as Json }).eq("id", sale.id).eq("menu_site_id", menuId)));
  const failed = updates.find(result => result.error)?.error;
  if (failed) redirectToMenuEditWithError(menuId, `타임세일 색상 저장에 실패했어요: ${failed.message}`);
  const { error } = await supabase.from("menu_sites").update({ page_settings: withoutSharedSaleChip(site?.page_settings) as Json }).eq("id", menuId);
  if (error) redirectToMenuEditWithError(menuId, `타임세일 색상 저장에 실패했어요: ${error.message}`);
}

function getTypographyRoleSettingsFromFormData(formData: FormData, templateKey?: string | null): TypographyRoleSettings {
  const rawRoles = TYPOGRAPHY_ROLE_KEYS.reduce((roles, role) => {
    roles[role] = {
      font_ko_key: getString(formData, `typography_role_${role}_font_ko_key`),
      font_en_key: getString(formData, `typography_role_${role}_font_en_key`),
      color: getString(formData, `typography_role_${role}_color`),
      size: getString(formData, `typography_role_${role}_size`),
      weight: getString(formData, `typography_role_${role}_weight`),
    };
    return roles;
  }, {} as Record<string, Record<string, string>>);

  return normalizeTypographyRoleSettings(rawRoles, templateKey);
}

function setDesignTypographyRoleSettings(designSettings: Record<string, unknown>, roleSettings: TypographyRoleSettings, templateKey?: string | null) {
  if (templateKey === "cafe_design_a" || templateKey === "cafe_mocha_forest_a" || templateKey === "cafe_sunday_line_a" || templateKey === "cafe_van_gogh_a" || templateKey === "restaurant_aonami_a" || templateKey === "restaurant_hanago_a" || templateKey === "fast_food_pauls_burger_a" || templateKey === "restaurant_gnq_a" || templateKey === "restaurant_toriclub_a" || templateKey === "restaurant_aged_hanwoo_a" || templateKey === "cafe_round_focus_a" || templateKey === "fast_food_loop_bagel_a") {
    const cafeARolePayload = getCafeATypographyRolePayload(roleSettings);
    if (cafeARolePayload) {
      designSettings.typographyRoles = cafeARolePayload;
    } else {
      delete designSettings.typographyRoles;
    }
    return;
  }

  if (hasCustomTypographyRoleSettings(roleSettings)) {
    designSettings.typographyRoles = roleSettings;
  } else {
    delete designSettings.typographyRoles;
  }
  delete designSettings.typography_roles;
}

export async function updateTypographySettingsAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const koreanFontKey = getString(formData, "korean_font_key");
  const englishFontKey = getString(formData, "english_font_key");
  const rawFontSizeScaleKey = getString(formData, "font_size_scale_key") || "m";
  if (koreanFontKey && !isKoreanFontValue(koreanFontKey)) {
    redirectToTabEditWithError(menuId, "design", "한글 폰트 선택값이 올바르지 않아요.");
  }

  if (englishFontKey && !isEnglishFontValue(englishFontKey)) {
    redirectToTabEditWithError(menuId, "design", "영문/숫자 폰트 선택값이 올바르지 않아요.");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const fontSizeScaleKey = normalizeFontSizeScaleKeyForTemplate(rawFontSizeScaleKey, menuSite.template_key);
  const typographyRoleSettings = getTypographyRoleSettingsFromFormData(formData, menuSite.template_key);
  const pageSettings = getJsonObject(menuSite.page_settings);
  const designSettings = getJsonObject(pageSettings.design);

  if (koreanFontKey) {
    designSettings.koreanFont = koreanFontKey;
  } else {
    delete designSettings.koreanFont;
  }

  if (englishFontKey) {
    designSettings.englishFont = englishFontKey;
  } else {
    delete designSettings.englishFont;
  }

  if (menuSite.template_key !== "cafe_design_a" && menuSite.template_key !== "cafe_mocha_forest_a" && menuSite.template_key !== "cafe_sunday_line_a" && menuSite.template_key !== "cafe_van_gogh_a" && menuSite.template_key !== "restaurant_aonami_a" && menuSite.template_key !== "restaurant_hanago_a" && menuSite.template_key !== "fast_food_pauls_burger_a" && menuSite.template_key !== "restaurant_gnq_a" && menuSite.template_key !== "restaurant_toriclub_a" && menuSite.template_key !== "restaurant_aged_hanwoo_a" && menuSite.template_key !== "cafe_round_focus_a" && menuSite.template_key !== "fast_food_loop_bagel_a") {
    designSettings.fontSizeScale = fontSizeScaleKey;
  }
  setDesignTypographyRoleSettings(designSettings, typographyRoleSettings, menuSite.template_key);
  if (formData.get("common_fonts_present") === "1") designSettings.commonFonts = true;
  try { setMenuTextColorsFromForm(designSettings, formData); }
  catch (error) { redirectToTabEditWithError(menuId, "design", error instanceof Error ? error.message : "글자색을 확인해 주세요."); }

  if (Object.keys(designSettings).length > 0) {
    pageSettings.design = designSettings;
  } else {
    delete pageSettings.design;
  }
  delete pageSettings.koreanFont;
  delete pageSettings.englishFont;
  delete pageSettings.fontSizeScale;

  const { error } = await supabase
    .from("menu_sites")
    .update({ page_settings: pageSettings, updated_at: new Date().toISOString() })
    .eq("id", menuId);

  if (error) redirectToTabEditWithError(menuId, "design", `폰트 저장에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "design", koreanFontKey || englishFontKey ? "폰트 설정이 저장됐어요." : "현재 템플릿의 기본 폰트로 되돌렸어요.");
}

export async function updateBackgroundColorAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const backgroundColor = normalizeBackgroundColor(getString(formData, "background_color"));
  if (!backgroundColor) {
    redirectToTabEditWithError(menuId, "design", "배경색은 #RRGGBB 형식으로 입력해 주세요.");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const pageSettings = getJsonObject(menuSite.page_settings);
  const designSettings = getJsonObject(pageSettings.design);

  const nextPageSettings = {
    ...pageSettings,
    design: {
      ...designSettings,
      backgroundColor,
    },
  };

  const { error } = await supabase
    .from("menu_sites")
    .update({ page_settings: nextPageSettings, updated_at: new Date().toISOString() })
    .eq("id", menuId);

  if (error) redirectToTabEditWithError(menuId, "design", `배경색 저장에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "design", "배경색이 저장됐어요.");
}

export async function resetBackgroundColorAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const pageSettings = getJsonObject(menuSite.page_settings);
  const designSettings = getJsonObject(pageSettings.design);

  delete designSettings.backgroundColor;
  if (Object.keys(designSettings).length > 0) {
    pageSettings.design = designSettings;
  } else {
    delete pageSettings.design;
  }
  delete pageSettings.backgroundColor;

  const { error } = await supabase
    .from("menu_sites")
    .update({ page_settings: pageSettings, updated_at: new Date().toISOString() })
    .eq("id", menuId);

  if (error) redirectToTabEditWithError(menuId, "design", `배경색 기본값 복원에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "design", "현재 템플릿의 기본 배경색으로 되돌렸어요.");
}

function getTranslationDraftValues(formData: FormData) {
  const rawValue = getString(formData, "translation_draft");
  if (!rawValue) return [];

  try {
    const parsed = JSON.parse(rawValue) as unknown;
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((entry): entry is EditableTranslationDraftValue => {
      if (!entry || typeof entry !== "object") return false;
      const candidate = entry as Partial<EditableTranslationDraftValue>;
      return (
        (candidate.entityType === "site" ||
          candidate.entityType === "page" ||
          candidate.entityType === "category" ||
          candidate.entityType === "item" ||
          candidate.entityType === "priceOption" ||
          candidate.entityType === "promotion" ||
          candidate.entityType === "widget" ||
          candidate.entityType === "phrase") &&
        typeof candidate.entityId === "string" &&
        typeof candidate.field === "string" &&
        typeof candidate.sourceHash === "string" &&
        Boolean(candidate.entityId) &&
        Boolean(candidate.field) &&
        candidate.translations !== null &&
        typeof candidate.translations === "object"
      );
    });
  } catch {
    return [];
  }
}

function getEditableTranslationText(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function isTargetTranslationLocale(value: string): value is (typeof TARGET_TRANSLATION_LOCALES)[number] {
  return TARGET_TRANSLATION_LOCALES.includes(value as (typeof TARGET_TRANSLATION_LOCALES)[number]);
}

function hasMeaningfulTranslationText(value: unknown) {
  if (typeof value !== "string") return false;

  const text = value.trim();
  if (!text) return false;
  if (/^[ㄱ-ㅎㅏ-ㅣ\s]+$/.test(text)) return false;
  if (!/[\p{L}\p{N}]/u.test(text)) return false;

  return true;
}

function getMeaningfulTranslatedFields(fields: Record<string, string>) {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => hasMeaningfulTranslationText(value)));
}

function normalizeAiDescriptionForComparison(value: unknown) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\s+/g, " ");
}

type GenerateMenuItemDescriptionResult =
  | {
      ok: true;
      description: string;
      usage: { used: number; limit: number };
      message: string;
    }
  | {
      ok: false;
      message: string;
      usage?: { used: number; limit: number };
    };

type GenerateMenuCleanupActionResult =
  | {
      ok: true;
      data: MenuCleanupStructuredResult;
      usage: { used: number; limit: number };
      message: string;
    }
  | {
      ok: false;
      message: string;
      usage?: { used: number; limit: number };
    };

type FullTranslationDraftActionResult =
  | {
      ok: true;
      data: AutoTranslationDraftPatch[];
      usage: { used: number; limit: number };
      message: string;
      jobId: string | null;
      overallStatus: "success" | "partial_success";
      localeResults: AutoTranslationLocaleResult[];
      credit: {
        charged: boolean;
        transactionType: "full_translation" | "partial_translation" | null;
        amount: number;
      };
    }
  | {
      ok: false;
      message: string;
      usage?: { used: number; limit: number };
      jobId?: string | null;
      overallStatus?: "failed";
      localeResults?: AutoTranslationLocaleResult[];
      credit?: {
        charged: false;
        transactionType: "full_translation" | "partial_translation" | null;
        amount: number;
      };
    };

type TranslationRunMode = "all" | "single" | "retry_failed";
type TranslationRunLocaleStatus = "success" | "failed" | "skipped";

function setEditableTranslationValue(row: Record<string, unknown>, field: string, value: string | null) {
  row[field] = value;
}

type TableTranslationDraftValue = EditableTranslationDraftValue & { entityType: Exclude<EditableTranslationEntityType, "phrase"> };

/** Edited option, price column and call item names as the next `menu_sites.settings`, or null when nothing changed. */
async function getCustomTranslationSettings(
  supabase: SupabaseServerClient,
  menuId: string,
  templateKey: string | null | undefined,
  currentSettings: Record<string, unknown>,
  drafts: EditableTranslationDraftValue[],
) {
  if (drafts.length === 0) return null;
  const phrases = new Map((await loadCustomPhrases(supabase, menuId, templateKey)).map((phrase) => [phrase.id, phrase]));
  const edits = drafts.flatMap((draft) => {
    // A name changed in another tab since this page opened has no row to save any more.
    const phrase = draft.field === "text" ? phrases.get(draft.entityId) : undefined;
    if (!phrase) return [];
    const translations = Object.fromEntries(TRANSLATABLE_LOCALES.map((locale) => [locale, getEditableTranslationText(draft.translations[locale]) ?? ""]));
    if (Object.values(translations).some((text) => text.length > CUSTOM_TRANSLATION_MAX_LENGTH)) {
      redirectToTabEditWithError(menuId, "localization", `'${phrase.name}' 번역은 ${CUSTOM_TRANSLATION_MAX_LENGTH}자 이하로 입력해 주세요.`);
    }
    return [{ kind: phrase.kind, name: phrase.name, translations }];
  });
  const next = withCustomTranslations(currentSettings, edits);
  return jsonValuesEqualForDiff(next[CUSTOM_TRANSLATIONS_KEY] as Json, withCustomTranslations(currentSettings, [])[CUSTOM_TRANSLATIONS_KEY] as Json) ? null : next;
}

async function saveEditableTranslationDrafts(
  supabase: SupabaseServerClient,
  menuId: string,
  draftValues: TableTranslationDraftValue[],
  templateKey?: string | null,
  errorLabel = "다국어 저장"
) {
  if (draftValues.length === 0) return;

  const isDisplayLocalization = templateKey === "display_menu_a";
  const supportsWidgetLocalization = templateKey ? getTemplateCapabilities(templateKey).menuWidgets.enabled : false;
  const allowedFields: Record<TableTranslationDraftValue["entityType"], readonly string[]> = isDisplayLocalization ? {
    site: ["restaurant_name"],
    page: [],
    category: ["name"],
    item: ["name", "set_name", "price_label", "badge_label"],
    priceOption: [],
    promotion: isTimeSaleTemplate(templateKey) ? ["badge_text", "time_display_text"] : [],
    widget: [],
  } : {
    site: [
      "restaurant_name",
      "brand_description",
      "menu_cover_title",
      "menu_cover_description",
      "menu_cover_label",
      "description",
      "opening_hours",
      "restaurant_address",
      "restaurant_phone",
    ],
    page: ["title", "description"],
    category: isAubeTableTemplate(templateKey)
      ? ["name", "description", "course_price_label", "course_price_description"]
      : ["name", "description"],
    item: ["name", "set_name", "description", "price_label", "price_note", "portion_label", "badge_label"],
    priceOption: ["label", "price_label"],
    promotion: isTimeSaleTemplate(templateKey) ? ["badge_text", "time_display_text"] : [],
    widget: supportsWidgetLocalization ? ["title", "description"] : [],
  };
  const saveableDraftValues = draftValues.filter((draft) => {
    const isAllowedField = allowedFields[draft.entityType].includes(draft.field);
    if (!isAllowedField && isDisplayLocalization) {
      console.info("[localization:save] filtered unsupported display translation item", {
        templateKey,
        entityType: draft.entityType,
        entityId: draft.entityId,
        field: draft.field,
      });
    }
    return isAllowedField;
  });

  if (saveableDraftValues.length === 0) return;

  const targetLocales = TRANSLATABLE_LOCALES as readonly EditableTranslationLocale[];
  const groupedRows = {
    site: new Map<string, Record<string, unknown>>(),
    page: new Map<string, Record<string, unknown>>(),
    category: new Map<string, Record<string, unknown>>(),
    item: new Map<string, Record<string, unknown>>(),
    priceOption: new Map<string, Record<string, unknown>>(),
    promotion: new Map<string, Record<string, unknown>>(),
    widget: new Map<string, Record<string, unknown>>(),
  };

  const idsByType = saveableDraftValues.reduce<Record<TableTranslationDraftValue["entityType"], Set<string>>>(
    (result, draft) => {
      result[draft.entityType].add(draft.entityId);
      return result;
    },
    {
      site: new Set(),
      page: new Set(),
      category: new Set(),
      item: new Set(),
      priceOption: new Set(),
      promotion: new Set(),
      widget: new Set(),
    }
  );

  if (idsByType.site.size > 1 || (idsByType.site.size === 1 && !idsByType.site.has(menuId))) {
    redirectToTabEditWithError(menuId, "localization", "번역 저장 대상 메뉴판을 확인할 수 없어요.");
  }

  const invalidWidgetEntityId = [...idsByType.widget].find((id) => !isUuid(id));
  if (invalidWidgetEntityId) {
    redirectToTabEditWithError(menuId, "localization", "위젯 번역 저장 대상이 올바르지 않아요.");
  }

  const invalidPromotionEntityId = [...idsByType.promotion].find((id) => !isUuid(id));
  if (invalidPromotionEntityId) {
    redirectToTabEditWithError(menuId, "localization", "특가세일 번역 저장 대상이 올바르지 않아요.");
  }

  const invalidPriceOptionEntityId = [...idsByType.priceOption].find((id) => !isUuid(id));
  if (invalidPriceOptionEntityId) {
    redirectToTabEditWithError(menuId, "localization", "가격 옵션 번역 저장 대상이 올바르지 않아요.");
  }

  const [pagesResult, categoriesResult, itemsResult, priceOptionsResult, promotionsResult, widgetsResult] = await Promise.all([
    idsByType.page.size > 0
      ? supabase.from("menu_pages").select("id").eq("menu_site_id", menuId).in("id", [...idsByType.page])
      : Promise.resolve({ data: [], error: null }),
    idsByType.category.size > 0
      ? supabase.from("menu_categories").select("id").eq("menu_site_id", menuId).in("id", [...idsByType.category])
      : Promise.resolve({ data: [], error: null }),
    idsByType.item.size > 0
      ? supabase.from("menu_items").select("id").eq("menu_site_id", menuId).in("id", [...idsByType.item])
      : Promise.resolve({ data: [], error: null }),
    idsByType.priceOption.size > 0
      ? supabase
          .from("menu_item_price_options")
          .select("id")
          .eq("menu_site_id", menuId)
          .in("id", [...idsByType.priceOption])
      : Promise.resolve({ data: [], error: null }),
    idsByType.promotion.size > 0
      ? supabase.from("menu_promotions").select("id").eq("menu_site_id", menuId).eq("type", TIME_SALE_TYPE).in("id", [...idsByType.promotion])
      : Promise.resolve({ data: [], error: null }),
    idsByType.widget.size > 0
      ? supabase.from("menu_widgets").select("id, widget_type").eq("menu_site_id", menuId).in("id", [...idsByType.widget])
      : Promise.resolve({ data: [], error: null }),
  ]);

  const readError =
    pagesResult.error ??
    categoriesResult.error ??
    itemsResult.error ??
    priceOptionsResult.error ??
    promotionsResult.error ??
    widgetsResult.error;
  if (readError) {
    redirectToTabEditWithError(menuId, "localization", `번역 저장 대상 확인에 실패했어요: ${readError.message}`);
  }

  const allowedIds = {
    site: new Set([menuId]),
    page: new Set((pagesResult.data ?? []).map((row) => row.id)),
    category: new Set((categoriesResult.data ?? []).map((row) => row.id)),
    item: new Set((itemsResult.data ?? []).map((row) => row.id)),
    priceOption: new Set((priceOptionsResult.data ?? []).map((row) => row.id)),
    promotion: new Set((promotionsResult.data ?? []).map((row) => row.id)),
    widget: new Set(
      ((widgetsResult.data ?? []) as { id: string; widget_type: string }[])
        .filter((row) => row.widget_type === "text" || row.widget_type === "image_text")
        .map((row) => row.id),
    ),
  };

  saveableDraftValues.forEach((draft) => {
    if (!allowedFields[draft.entityType].includes(draft.field) || !allowedIds[draft.entityType].has(draft.entityId)) {
      console.warn("[localization:save] rejected translation item", {
        templateKey,
        entityType: draft.entityType,
        entityId: draft.entityId,
        field: draft.field,
      });
      redirectToTabEditWithError(menuId, "localization", "저장할 수 없는 번역 항목이 포함되어 있어요.");
    }

    targetLocales.forEach((locale) => {
      if (draft.entityType === "widget" || draft.entityType === "promotion") {
        const value = draft.translations[locale];
        const maxLength = draft.entityType === "widget"
          ? draft.field === "title"
            ? MAX_MENU_WIDGET_TITLE_LENGTH
            : draft.field === "description"
              ? MAX_MENU_WIDGET_DESCRIPTION_LENGTH
              : null
          : draft.field === "badge_text"
            ? TIME_SALE_BADGE_TEXT_MAX_LENGTH
            : draft.field === "time_display_text"
              ? TIME_SALE_DISPLAY_TEXT_MAX_LENGTH
              : null;

        if (typeof value === "string" && maxLength != null && value.length > maxLength) {
          const message = draft.entityType === "widget"
            ? draft.field === "title"
              ? `위젯 제목 번역은 ${MAX_MENU_WIDGET_TITLE_LENGTH}자 이하로 입력해 주세요.`
              : `위젯 내용 번역은 ${MAX_MENU_WIDGET_DESCRIPTION_LENGTH}자 이하로 입력해 주세요.`
            : draft.field === "badge_text"
              ? `특가세일 배지 문구 번역은 ${TIME_SALE_BADGE_TEXT_MAX_LENGTH}자 이하로 입력해 주세요.`
              : `특가세일 시간 표시 문구 번역은 ${TIME_SALE_DISPLAY_TEXT_MAX_LENGTH}자 이하로 입력해 주세요.`;
          redirectToTabEditWithError(menuId, "localization", message);
        }
      }

      const rowKey = `${draft.entityId}:${locale}`;
      const rows = groupedRows[draft.entityType];
      const existingRow = rows.get(rowKey) ?? {
        locale,
        source_text_hash: draft.sourceHash,
        status: "completed",
        updated_at: new Date().toISOString(),
      };
      rows.set(rowKey, existingRow);
      setEditableTranslationValue(existingRow, draft.field, getEditableTranslationText(draft.translations[locale]));
    });
  });

  const siteRows = [...groupedRows.site.values()].map((row) => ({ ...row, menu_site_id: menuId })) as MenuSiteTranslationInsert[];
  const pageRows = [...groupedRows.page.entries()].map(([key, row]) => ({ ...row, menu_page_id: key.split(":")[0] })) as MenuPageTranslationInsert[];
  const categoryRows = [...groupedRows.category.entries()].map(([key, row]) => ({ ...row, category_id: key.split(":")[0] })) as MenuCategoryTranslationInsert[];
  const itemRows = [...groupedRows.item.entries()].map(([key, row]) => ({ ...row, item_id: key.split(":")[0] })) as MenuItemTranslationInsert[];
  const priceOptionRows = [...groupedRows.priceOption.entries()].map(([key, row]) => ({
    ...row,
    price_option_id: key.split(":")[0],
  })) as MenuItemPriceOptionTranslationInsert[];
  const promotionRows = [...groupedRows.promotion.entries()].map(([key, row]) => ({ ...row, menu_promotion_id: key.split(":")[0] })) as MenuPromotionTranslationInsert[];
  const widgetRows = [...groupedRows.widget.entries()].map(([key, row]) => ({ ...row, menu_widget_id: key.split(":")[0] })) as MenuWidgetTranslationInsert[];

  const translationWriter = await createClient();
  const [
    { error: siteError },
    { error: pageError },
    { error: categoryError },
    { error: itemError },
    { error: priceOptionError },
    { error: promotionError },
    { error: widgetError },
  ] = await Promise.all([
    siteRows.length > 0
      ? translationWriter.from("menu_site_translations").upsert(siteRows, { onConflict: "menu_site_id,locale" })
      : Promise.resolve({ error: null }),
    pageRows.length > 0
      ? translationWriter.from("menu_page_translations").upsert(pageRows, { onConflict: "menu_page_id,locale" })
      : Promise.resolve({ error: null }),
    categoryRows.length > 0
      ? translationWriter.from("menu_category_translations").upsert(categoryRows, { onConflict: "category_id,locale" })
      : Promise.resolve({ error: null }),
    itemRows.length > 0
      ? translationWriter.from("menu_item_translations").upsert(itemRows, { onConflict: "item_id,locale" })
      : Promise.resolve({ error: null }),
    priceOptionRows.length > 0
      ? translationWriter
          .from("menu_item_price_option_translations")
          .upsert(priceOptionRows, { onConflict: "price_option_id,locale" })
      : Promise.resolve({ error: null }),
    promotionRows.length > 0
      ? translationWriter.from("menu_promotion_translations").upsert(promotionRows, { onConflict: "menu_promotion_id,locale" })
      : Promise.resolve({ error: null }),
    widgetRows.length > 0
      ? translationWriter.from("menu_widget_translations").upsert(widgetRows, { onConflict: "menu_widget_id,locale" })
      : Promise.resolve({ error: null }),
  ]);
  const saveError = siteError ?? pageError ?? categoryError ?? itemError ?? priceOptionError ?? promotionError ?? widgetError;

  if (saveError) {
    redirectToTabEditWithError(menuId, "localization", `${errorLabel} 중 오류가 발생했어요: ${saveError.message}`);
  }
}

async function markTranslationRecoveryJobApplied({
  menuId,
  userId,
  jobId,
}: {
  menuId: string;
  userId: string;
  jobId: string | null;
}) {
  if (!jobId || !isUuid(jobId)) return;

  const appliedAt = new Date().toISOString();
  const jobSupabase = await createClient();
  const { error } = await jobSupabase
    .from("menu_translation_jobs")
    .update({
      applied_at: appliedAt,
      updated_at: appliedAt,
    })
    .eq("id", jobId)
    .eq("menu_site_id", menuId)
    .eq("requested_by", userId)
    .eq("status", "completed")
    .is("discarded_at", null);

  if (error) {
    redirectToTabEditWithError(menuId, "localization", `자동 번역 결과 적용 상태 저장에 실패했어요: ${error.message}`);
  }
}

export async function updateLocalizationSettingsAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const saveMode = getString(formData, "localization_save_mode") || "all";
  const translationRecoveryJobId = getString(formData, TRANSLATION_RECOVERY_JOB_ID_FIELD) || null;
  const requestedLocales = formData
    .getAll("enabled_locales")
    .filter((value): value is string => typeof value === "string")
    .filter(isSupportedLocale);

  const { supabase, user, menuSite } = await requireOwnedMenuSite(menuId);
  const translationDraftValues = getTranslationDraftValues(formData);
  const currentSettings = getJsonObject(menuSite.settings);
  const customSettings = saveMode === "languages" ? null : await getCustomTranslationSettings(
    supabase, menuId, menuSite.template_key, currentSettings, translationDraftValues.filter((draft) => draft.entityType === "phrase"));

  if (saveMode !== "languages") {
    await saveEditableTranslationDrafts(
      supabase,
      menuId,
      translationDraftValues.filter((draft): draft is TableTranslationDraftValue => draft.entityType !== "phrase"),
      menuSite.template_key,
      saveMode === "translations" ? "번역 저장" : "다국어 저장"
    );
  }

  if (saveMode !== "translations" || customSettings) {
    const enabledLocales = saveMode === "translations" ? null : [
      DEFAULT_LOCALE,
      ...TRANSLATABLE_LOCALES.filter((locale) => requestedLocales.includes(locale)),
    ] satisfies SupportedLocale[];
    const settings = {
      ...(customSettings ?? currentSettings),
      ...(enabledLocales ? { enabled_locales: enabledLocales } : {}),
    } as Json;

    const { error } = await supabase
      .from("menu_sites")
      .update({ settings, updated_at: new Date().toISOString() })
      .eq("id", menuId);

    if (error) {
      const errorLabel = saveMode === "languages" ? "언어 설정 저장" : saveMode === "translations" ? "번역 저장" : "다국어 저장";
      redirectToTabEditWithError(menuId, "localization", `${errorLabel} 중 오류가 발생했어요: ${error.message}`);
    }
    if (customSettings) {
      await syncLinkedCustomTranslations(menuId).catch((syncError) => {
        console.error("[localization:save] linked option names were not updated", { menuId, message: syncError instanceof Error ? syncError.message : "unknown" });
      });
    }
  }

  if (saveMode !== "languages") {
    await markTranslationRecoveryJobApplied({
      menuId,
      userId: user.id,
      jobId: translationRecoveryJobId,
    });
  }

  if (saveMode === "languages") {
    revalidateMenuPaths(menuId, menuSite.slug);
    redirectAfterEditorSave(menuId, "localization", "언어 설정이 저장됐어요.");
  }

  if (saveMode === "translations") {
    revalidateMenuPaths(menuId, menuSite.slug);
    redirectAfterEditorSave(menuId, "localization", "번역 수정 내용이 저장됐어요.");
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectAfterEditorSave(menuId, "localization", "다국어 설정과 번역 내용이 저장됐어요.");
}

export async function generateMenuItemDescriptionAction(input: {
  menuId: string;
  itemId?: string | null;
  name: string;
  categoryName?: string | null;
  price?: string | null;
  priceLabel?: string | null;
  badgeLabel?: string | null;
  currentDescription?: string | null;
  templateKey?: string | null;
  serviceType?: string | null;
}): Promise<GenerateMenuItemDescriptionResult> {
  const menuId = input.menuId?.trim();
  const itemId = input.itemId?.trim() || null;
  const name = input.name?.trim();

  if (!menuId) {
    return { ok: false, message: "AI 설명 작성 중 오류가 발생했어요. 다시 시도해 주세요." };
  }

  if (!name) {
    return { ok: false, message: "메뉴명을 먼저 입력해 주세요." };
  }

  try {
    const { supabase, menuSite } = await requireOwnedMenuSite(menuId, { permission: "ai.use" });
    const productKey = await getLatestProductKeyForMenuSite(supabase, menuId);

    if (!getTemplateCapabilities(menuSite.template_key).itemDescription) {
      return { ok: false, message: "현재 템플릿에서는 아이템 설명을 사용하지 않아요." };
    }

    if (itemId) {
      const { data: item, error: itemError } = await supabase
        .from("menu_items")
        .select("id")
        .eq("id", itemId)
        .eq("menu_site_id", menuId)
        .maybeSingle();

      if (itemError || !item) {
        return { ok: false, message: "AI 설명 작성 중 오류가 발생했어요. 다시 시도해 주세요." };
      }
    }

    const aiUsagePlanKey = normalizeMenuLinkPlanKey(productKey);
    const descriptionUsage = getAiUsage(menuSite.settings, aiUsagePlanKey, "ai_description");
    const hasDescriptionCredits = await hasEnoughAiCredits(menuId, 1);

    if (hasDescriptionCredits === false || (hasDescriptionCredits === null && isAiUsageExceeded(descriptionUsage))) {
      return {
        ok: false,
        message: "AI 크레딧이 부족해요. 크레딧을 충전하면 계속 사용할 수 있어요.",
        usage: { used: descriptionUsage.used, limit: descriptionUsage.limit },
      };
    }

    const description = await generateMenuItemDescriptionDraft({
      name,
      categoryName: input.categoryName,
      price: input.price,
      priceLabel: input.priceLabel,
      badgeLabel: input.badgeLabel,
      currentDescription: input.currentDescription,
      templateKey: input.templateKey ?? menuSite.template_key,
      serviceType: input.serviceType ?? getTemplateType(menuSite.template_key),
    });

    if (!description.trim()) {
      return {
        ok: false,
        message: "AI 설명 작성 중 오류가 발생했어요. 다시 시도해 주세요.",
        usage: { used: descriptionUsage.used, limit: descriptionUsage.limit },
      };
    }

    const normalizedCurrentDescription = normalizeAiDescriptionForComparison(input.currentDescription);
    const normalizedGeneratedDescription = normalizeAiDescriptionForComparison(description);

    if (!normalizedGeneratedDescription) {
      return {
        ok: false,
        message: "AI 설명 작성 중 오류가 발생했어요. 다시 시도해 주세요.",
        usage: { used: descriptionUsage.used, limit: descriptionUsage.limit },
      };
    }

    // TODO: 동일 결과가 반복될 때 "더 짧게/감성적으로/고급스럽게/담백하게" 같은 tone 옵션을 추가한다.
    if (normalizedCurrentDescription && normalizedCurrentDescription === normalizedGeneratedDescription) {
      return {
        ok: false,
        message: "기존 설명과 거의 동일한 결과예요. 다른 문체로 다시 시도해보세요.",
        usage: { used: descriptionUsage.used, limit: descriptionUsage.limit },
      };
    }

    const usedAt = new Date();
    const creditSpend = await spendAiCredits({ userId: menuSite.user_id, menuSiteId: menuId, featureKey: "description_write" });
    const nextUsage = getAiUsageFromCreditSpend("ai_description", creditSpend.usedCredits, creditSpend.totalCredits, usedAt);

    return {
      ok: true,
      description: description.trim(),
      usage: { used: nextUsage.used, limit: nextUsage.limit },
      message: "AI 설명이 작성됐어요. 수정 내용 반영 후 저장하면 공개 메뉴판에 반영돼요.",
    };
  } catch (error) {
    console.error("[menu-ai] description generation failed", {
      menuId,
      itemId,
      message: error instanceof Error ? error.message : "unknown",
    });
    return { ok: false, message: "AI 설명 작성 중 오류가 발생했어요. 다시 시도해 주세요." };
  }
}

export async function generateAiMenuCleanupAction(input: {
  menuId: string;
  rawText: string;
  templateKey?: string | null;
  serviceType?: string | null;
}): Promise<GenerateMenuCleanupActionResult> {
  const menuId = input.menuId?.trim();
  const rawText = input.rawText?.trim();

  if (!menuId) {
    return { ok: false, message: "AI 메뉴 정리 중 오류가 발생했어요. 다시 시도해 주세요." };
  }

  if (!rawText) {
    return { ok: false, message: "정리할 메뉴 내용을 입력해 주세요." };
  }

  if (rawText.length < 8) {
    return { ok: false, message: "정리할 메뉴 내용을 조금 더 입력해 주세요." };
  }

  if (rawText.length > 4000) {
    return { ok: false, message: "입력 내용이 너무 길어요. 4,000자 이하로 입력해 주세요." };
  }

  try {
    const { supabase, menuSite } = await requireOwnedMenuSite(menuId, { permission: "ai.use" });
    const productKey = await getLatestProductKeyForMenuSite(supabase, menuId);
    const aiUsagePlanKey = normalizeMenuLinkPlanKey(productKey);
    const cleanupUsage = getAiUsage(menuSite.settings, aiUsagePlanKey, "ai_menu_cleanup");
    const hasCleanupCredits = await hasEnoughAiCredits(menuId, 3);

    if (hasCleanupCredits === false || (hasCleanupCredits === null && isAiUsageExceeded(cleanupUsage))) {
      return {
        ok: false,
        message: "AI 크레딧이 부족해요. 크레딧을 충전하면 계속 사용할 수 있어요.",
        usage: { used: cleanupUsage.used, limit: cleanupUsage.limit },
      };
    }

    const data = await generateMenuCleanupStructure({
      rawText,
      templateKey: input.templateKey ?? menuSite.template_key,
      serviceType: input.serviceType ?? getTemplateType(menuSite.template_key),
    });

    const totalItemCount = data.categories.reduce((count, category) => count + category.items.length, 0);
    if (data.categories.length === 0 || totalItemCount === 0) {
      return {
        ok: false,
        message: "AI 메뉴 정리 중 오류가 발생했어요. 다시 시도해 주세요.",
        usage: { used: cleanupUsage.used, limit: cleanupUsage.limit },
      };
    }

    const usedAt = new Date();
    const creditSpend = await spendAiCredits({ userId: menuSite.user_id, menuSiteId: menuId, featureKey: "menu_cleanup" });
    const nextUsage = getAiUsageFromCreditSpend("ai_menu_cleanup", creditSpend.usedCredits, creditSpend.totalCredits, usedAt);

    return {
      ok: true,
      data,
      usage: { used: nextUsage.used, limit: nextUsage.limit },
      message: "AI가 메뉴를 정리했어요. 결과를 확인한 뒤 메뉴 관리에 임시 추가하세요.",
    };
  } catch (error) {
    console.error("[menu-ai] menu cleanup failed", {
      menuId,
      message: error instanceof Error ? error.message : "unknown",
    });
    return { ok: false, message: "AI 메뉴 정리 중 오류가 발생했어요. 다시 시도해 주세요." };
  }
}

export async function translateMenuItemPartialAction(input: {
  menuId: string;
  itemId: string;
  targetLocale: EditableTranslationLocale;
}): Promise<PartialTranslationActionResult> {
  const menuId = input.menuId?.trim();
  const itemId = input.itemId?.trim();
  const targetLocale = input.targetLocale;

  if (!menuId || !itemId || !isTargetTranslationLocale(targetLocale)) {
    return { ok: false, message: "부분 자동 번역 중 오류가 발생했어요. 다시 시도해 주세요." };
  }

  try {
    const { supabase, menuSite } = await requireOwnedMenuSite(menuId, { permission: "ai.use" });
    const productKey = await getLatestProductKeyForMenuSite(supabase, menuId);
    const aiUsagePlanKey = normalizeMenuLinkPlanKey(productKey);
    const partialUsage = getAiUsage(menuSite.settings, aiUsagePlanKey, "ai_translate_partial");
    const hasPartialCredits = await hasEnoughAiCredits(menuId, 1);

    if (hasPartialCredits === false || (hasPartialCredits === null && isAiUsageExceeded(partialUsage))) {
      return {
        ok: false,
        message: "AI 크레딧이 부족해요. 크레딧을 충전하면 계속 사용할 수 있어요.",
        usage: { used: partialUsage.used, limit: partialUsage.limit },
      };
    }

    const { data: item, error: itemError } = await supabase
      .from("menu_items")
      .select("id, menu_site_id, category_id, name, set_name, description, price_label, portion_label, badge_label")
      .eq("id", itemId)
      .eq("menu_site_id", menuId)
      .maybeSingle();

    if (itemError || !item) {
      return { ok: false, message: "부분 자동 번역 중 오류가 발생했어요. 다시 시도해 주세요." };
    }

    const templateCapabilities = getTemplateCapabilities(menuSite.template_key);
    const supportsItemBadges = templateCapabilities.itemBadges;
    const { data: category } = item.category_id
      ? await supabase.from("menu_categories").select("name").eq("id", item.category_id).eq("menu_site_id", menuId).maybeSingle()
      : { data: null };
    const sourceFields = {
      name: item.name,
      set_name: menuSite.template_key === "display_menu_a" ? item.set_name : null,
      description: templateCapabilities.itemDescription ? item.description : null,
      price_label: item.price_label,
      portion_label: templateCapabilities.itemPortionLabel ? item.portion_label : null,
      badge_label: supportsItemBadges ? item.badge_label : null,
    };
    const hasTranslatableText = Object.values(sourceFields).some(hasMeaningfulTranslationText);

    if (!hasTranslatableText) {
      return {
        ok: false,
        message: "번역할 내용이 없어요.",
        usage: { used: partialUsage.used, limit: partialUsage.limit },
      };
    }

    const translatedFields = await translatePartialMenuItemFields(targetLocale, {
      ...sourceFields,
      categoryName: category?.name ?? null,
      restaurantName: menuSite.restaurant_category ?? null,
    });

    const meaningfulTranslatedFields = getMeaningfulTranslatedFields(translatedFields);

    if (Object.keys(meaningfulTranslatedFields).length === 0) {
      return {
        ok: false,
        message: "번역 결과가 비어 있어 기존 번역을 변경하지 않았어요.",
        usage: { used: partialUsage.used, limit: partialUsage.limit },
      };
    }

    const usedAt = new Date();
    const creditSpend = await spendAiCredits({ userId: menuSite.user_id, menuSiteId: menuId, featureKey: "partial_translation" });
    const nextUsage = getAiUsageFromCreditSpend("ai_translate_partial", creditSpend.usedCredits, creditSpend.totalCredits, usedAt);

    return {
      ok: true,
      data: meaningfulTranslatedFields,
      usage: { used: nextUsage.used, limit: nextUsage.limit },
      message: "선택한 메뉴 아이템 번역이 생성됐어요. 저장 후 공개 메뉴판에 반영돼요.",
    };
  } catch (error) {
    console.error("[menu-translation] partial item translation failed", {
      menuId,
      itemId,
      message: error instanceof Error ? error.message : "unknown",
    });
    return { ok: false, message: "부분 자동 번역 중 오류가 발생했어요. 다시 시도해 주세요." };
  }
}

export async function translateMenuCategoryPartialAction(input: {
  menuId: string;
  categoryId: string;
  targetLocale: EditableTranslationLocale;
}): Promise<PartialTranslationActionResult> {
  const menuId = input.menuId?.trim();
  const categoryId = input.categoryId?.trim();
  const targetLocale = input.targetLocale;

  if (!menuId || !categoryId || !isTargetTranslationLocale(targetLocale)) {
    return { ok: false, message: "부분 자동 번역 중 오류가 발생했어요. 다시 시도해 주세요." };
  }

  try {
    const { supabase, menuSite } = await requireOwnedMenuSite(menuId, { permission: "ai.use" });
    const productKey = await getLatestProductKeyForMenuSite(supabase, menuId);
    const aiUsagePlanKey = normalizeMenuLinkPlanKey(productKey);
    const partialUsage = getAiUsage(menuSite.settings, aiUsagePlanKey, "ai_translate_partial");
    const hasPartialCredits = await hasEnoughAiCredits(menuId, 1);

    if (hasPartialCredits === false || (hasPartialCredits === null && isAiUsageExceeded(partialUsage))) {
      return {
        ok: false,
        message: "AI 크레딧이 부족해요. 크레딧을 충전하면 계속 사용할 수 있어요.",
        usage: { used: partialUsage.used, limit: partialUsage.limit },
      };
    }

    const { data: category, error: categoryError } = await supabase
      .from("menu_categories")
      .select(
        "id, menu_site_id, name, description, description_visible, course_price_label, course_price_description, course_price_description_visible" as never,
      )
      .eq("id", categoryId)
      .eq("menu_site_id", menuId)
      .maybeSingle();

    if (categoryError || !category) {
      return { ok: false, message: "부분 자동 번역 중 오류가 발생했어요. 다시 시도해 주세요." };
    }

    const supportsCategoryDescription = getTemplateCapabilities(menuSite.template_key).categoryDescription;
    const localizedCategory = category as unknown as {
      name: string;
      description: string | null;
      description_visible: boolean;
      course_price_label: string | null;
      course_price_description: string | null;
      course_price_description_visible: boolean;
    };
    const sourceFields = {
      name: localizedCategory.name,
      description:
        supportsCategoryDescription && localizedCategory.description_visible
          ? localizedCategory.description
          : null,
      course_price_label: isAubeTableTemplate(menuSite.template_key)
        ? localizedCategory.course_price_label
        : null,
      course_price_description:
        isAubeTableTemplate(menuSite.template_key) && localizedCategory.course_price_description_visible
          ? localizedCategory.course_price_description
          : null,
    };
    const hasTranslatableText = Object.values(sourceFields).some(hasMeaningfulTranslationText);

    if (!hasTranslatableText) {
      return {
        ok: false,
        message: "번역할 내용이 없어요.",
        usage: { used: partialUsage.used, limit: partialUsage.limit },
      };
    }

    const translatedFields = await translatePartialMenuCategoryFields(targetLocale, {
      ...sourceFields,
      restaurantName: menuSite.restaurant_category ?? null,
    });

    const meaningfulTranslatedFields = getMeaningfulTranslatedFields(translatedFields);

    if (Object.keys(meaningfulTranslatedFields).length === 0) {
      return {
        ok: false,
        message: "번역 결과가 비어 있어 기존 번역을 변경하지 않았어요.",
        usage: { used: partialUsage.used, limit: partialUsage.limit },
      };
    }

    const usedAt = new Date();
    const creditSpend = await spendAiCredits({ userId: menuSite.user_id, menuSiteId: menuId, featureKey: "partial_translation" });
    const nextUsage = getAiUsageFromCreditSpend("ai_translate_partial", creditSpend.usedCredits, creditSpend.totalCredits, usedAt);

    return {
      ok: true,
      data: meaningfulTranslatedFields,
      usage: { used: nextUsage.used, limit: nextUsage.limit },
      message: "선택한 카테고리 번역이 생성됐어요. 저장 후 공개 메뉴판에 반영돼요.",
    };
  } catch (error) {
    console.error("[menu-translation] partial category translation failed", {
      menuId,
      categoryId,
      message: error instanceof Error ? error.message : "unknown",
    });
    return { ok: false, message: "부분 자동 번역 중 오류가 발생했어요. 다시 시도해 주세요." };
  }
}

export async function translateMenuHeroPartialAction(input: {
  menuId: string;
  targetLocale: EditableTranslationLocale;
}): Promise<PartialTranslationActionResult> {
  const menuId = input.menuId?.trim();
  const targetLocale = input.targetLocale;

  if (!menuId || !isTargetTranslationLocale(targetLocale)) {
    return { ok: false, message: "부분 자동 번역 중 오류가 발생했어요. 다시 시도해 주세요." };
  }

  try {
    const { supabase, menuSite } = await requireOwnedMenuSite(menuId, { permission: "ai.use" });
    const productKey = await getLatestProductKeyForMenuSite(supabase, menuId);
    const aiUsagePlanKey = normalizeMenuLinkPlanKey(productKey);
    const partialUsage = getAiUsage(menuSite.settings, aiUsagePlanKey, "ai_translate_partial");
    const hasPartialCredits = await hasEnoughAiCredits(menuId, 1);

    if (hasPartialCredits === false || (hasPartialCredits === null && isAiUsageExceeded(partialUsage))) {
      return {
        ok: false,
        message: "AI 크레딧이 부족해요. 크레딧을 충전하면 계속 사용할 수 있어요.",
        usage: { used: partialUsage.used, limit: partialUsage.limit },
      };
    }

    const { data: site, error: siteError } = await supabase
      .from("menu_sites")
      .select("id, restaurant_name, restaurant_category, restaurant_address, restaurant_phone, brand_description, menu_cover_label, menu_cover_title, menu_cover_description, opening_hours, settings, template_key")
      .eq("id", menuId)
      .maybeSingle();

    if (siteError || !site) {
      return { ok: false, message: "부분 자동 번역 중 오류가 발생했어요. 다시 시도해 주세요." };
    }

    const menuCoverCapabilities = getTemplateCapabilities(site.template_key).menuCover;
    const templateCapabilities = getTemplateCapabilities(site.template_key);
    const settings = getJsonObject(site.settings);
    const hasFooterNotice1 = Object.prototype.hasOwnProperty.call(settings, "footer_notice_1");
    const hasFooterNotice2 = Object.prototype.hasOwnProperty.call(settings, "footer_notice_2");
    const hasFooterNotice3 = Object.prototype.hasOwnProperty.call(settings, "footer_notice_3");
    // Basic/CafeA footer notice translation compatibility mapping:
    // footer_notice_1/2/3 reuse opening_hours/address/phone translation columns to avoid a schema change.
    const footerNotice1 = hasFooterNotice1 ? getJsonString(settings.footer_notice_1) : site.opening_hours ?? "";
    const footerNotice2 = hasFooterNotice2 ? getJsonString(settings.footer_notice_2) : site.restaurant_address ?? "";
    const footerNotice3 = hasFooterNotice3
      ? getJsonString(settings.footer_notice_3)
      : getJsonString(settings.footer_sns_text) || getJsonString(settings.footer_note);
    const sourceFields = {
      restaurant_name: site.template_key === "display_menu_a" ? site.restaurant_name : menuCoverCapabilities.usesStoreName ? site.restaurant_name : null,
      brand_description: menuCoverCapabilities.usesStoreDescription ? site.brand_description : null,
      menu_cover_label: menuCoverCapabilities.usesCoverLabel ? site.menu_cover_label : null,
      menu_cover_title: menuCoverCapabilities.usesCoverTitle ? site.menu_cover_title : null,
      menu_cover_description: menuCoverCapabilities.usesCoverDescription ? site.menu_cover_description : null,
      opening_hours: templateCapabilities.footerStoreInfo ? footerNotice1 : null,
      restaurant_address: templateCapabilities.footerStoreInfo ? footerNotice2 : null,
      restaurant_phone: templateCapabilities.footerStoreInfo ? footerNotice3 : null,
    };
    const hasTranslatableText = Object.values(sourceFields).some(hasMeaningfulTranslationText);

    if (!hasTranslatableText) {
      return {
        ok: false,
        message: "번역할 내용이 없어요.",
        usage: { used: partialUsage.used, limit: partialUsage.limit },
      };
    }

    const translatedFields = await translatePartialMenuHeroFields(targetLocale, {
      ...sourceFields,
      restaurantCategory: site.restaurant_category ?? null,
    });

    const meaningfulTranslatedFields = getMeaningfulTranslatedFields(translatedFields);

    if (Object.keys(meaningfulTranslatedFields).length === 0) {
      return {
        ok: false,
        message: "번역 결과가 비어 있어 기존 번역을 변경하지 않았어요.",
        usage: { used: partialUsage.used, limit: partialUsage.limit },
      };
    }

    const usedAt = new Date();
    const creditSpend = await spendAiCredits({ userId: menuSite.user_id, menuSiteId: menuId, featureKey: "partial_translation" });
    const nextUsage = getAiUsageFromCreditSpend("ai_translate_partial", creditSpend.usedCredits, creditSpend.totalCredits, usedAt);

    return {
      ok: true,
      data: meaningfulTranslatedFields,
      usage: { used: nextUsage.used, limit: nextUsage.limit },
      message: "커버 이미지 번역이 생성됐어요. 저장 후 공개 메뉴판에 반영돼요.",
    };
  } catch (error) {
    console.error("[menu-translation] partial hero translation failed", {
      menuId,
      message: error instanceof Error ? error.message : "unknown",
    });
    return { ok: false, message: "부분 자동 번역 중 오류가 발생했어요. 다시 시도해 주세요." };
  }
}

export async function resetTypographySettingsAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const settings = getJsonObject(menuSite.settings);
  const pageSettings = getJsonObject(menuSite.page_settings);
  const designSettings = getJsonObject(pageSettings.design);

  delete settings.typography;
  delete pageSettings.typography;
  delete pageSettings.koreanFont;
  delete pageSettings.englishFont;
  delete pageSettings.typographyRoles;
  delete pageSettings.typography_roles;
  delete designSettings.koreanFont;
  delete designSettings.englishFont;
  delete designSettings.fontSizeScale;
  delete designSettings.commonFonts;
  delete designSettings.textColors;
  delete designSettings.textColorGroupsVersion;
  delete designSettings.typographyRoles;
  delete designSettings.typography_roles;
  if (Object.keys(designSettings).length > 0) {
    pageSettings.design = designSettings;
  } else {
    delete pageSettings.design;
  }

  if (getDefaultDesignReview(typeof settings.menu_design_id === "string" ? settings.menu_design_id : undefined, menuSite.template_key)) {
    const neutral = getNeutralDesignAppearance();
    settings.typography = JSON.parse(JSON.stringify(neutral.typography));
  }

  const { error } = await supabase
    .from("menu_sites")
    .update({ settings, page_settings: pageSettings, updated_at: new Date().toISOString() })
    .eq("id", menuId);

  if (error) redirectToTabEditWithError(menuId, "design", `폰트 기본값 복원에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "design", "현재 템플릿의 기본 폰트로 되돌렸어요.");
}

export async function updateDesignSettingsAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const previewDraft = serializePreviewDesign(readPreviewDesign(getString(formData, "basic_design_draft")));
  const isBasicEditor = formData.get("basic_design_editor") === "1";
  const resetDesign = isBasicEditor && formData.get("basic_design_reset") === "1";
  if ((previewDraft || isBasicEditor) && !isTemplateSupportedForService(menuSite.template_key, "basic") && menuSite.template_key !== "display_menu_a" && !isAubeTableTemplate(menuSite.template_key)) {
    redirectToTabEditWithError(menuId, "design", "이 메뉴판은 디자인 편집을 지원하지 않아요.");
  }
  const fail = (message: string): never => {
    if (!previewDraft && !resetDesign) redirectToTabEditWithError(menuId, "design", message);
    const query = new URLSearchParams({ tab: "design", error: message });
    if (previewDraft) query.set("designDraft", previewDraft);
    if (resetDesign) query.set("designReset", "1");
    redirect(`/mypage/menus/${encodeURIComponent(menuId)}/edit?${query}`);
  };

  const backgroundColor = normalizeBackgroundColor(getString(formData, "background_color"));
  const koreanFontKey = getString(formData, "korean_font_key");
  const englishFontKey = getString(formData, "english_font_key");
  const rawFontSizeScaleKey = getString(formData, "font_size_scale_key") || "m";

  if (!isBasicEditor && !backgroundColor) {
    redirectToTabEditWithError(menuId, "design", "배경색은 #RRGGBB 형식으로 입력해 주세요.");
  }

  if (koreanFontKey && !isKoreanFontValue(koreanFontKey)) {
    redirectToTabEditWithError(menuId, "design", "한글 폰트 선택값이 올바르지 않아요.");
  }

  if (englishFontKey && !isEnglishFontValue(englishFontKey)) {
    redirectToTabEditWithError(menuId, "design", "영문/숫자 폰트 선택값이 올바르지 않아요.");
  }

  const fontSizeScaleKey = normalizeFontSizeScaleKeyForTemplate(rawFontSizeScaleKey, menuSite.template_key);
  const typographyRoleSettings = getTypographyRoleSettingsFromFormData(formData, menuSite.template_key);
  const savedDesign = getSavedMenuDesign(menuSite.template_key, menuSite.settings);
  const restoredDesign = resetDesign ? buildMenuDesignReset(menuSite.template_key, menuSite.settings, menuSite.page_settings) : undefined;
  let pageSettings = restoredDesign?.pageSettings ?? getJsonObject(menuSite.page_settings);
  if (previewDraft && isBasicEditor) {
    pageSettings = applyBasicEditorPreviewDesign(
      pageSettings, restoredDesign?.settings ?? menuSite.settings, menuSite.template_key, previewDraft, savedDesign?.itemLayout === "album",
    ) as typeof pageSettings;
  }
  try {
    const surfaces = menuSurfaceSettingsFromForm(formData, menuSite.template_key);
    if (surfaces) pageSettings = withMenuSurfaceSettings(pageSettings, menuSite.settings, menuSite.template_key, surfaces) as typeof pageSettings;
  } catch (error) {
    redirectToTabEditWithError(menuId, "design", error instanceof Error ? error.message : "배경 설정을 확인해 주세요.");
  }
  const designSettings = getJsonObject(pageSettings.design);

  try {
    const appearance = menuAppearanceFromForm(formData);
    if (appearance) designSettings.appearance = JSON.parse(JSON.stringify(appearance));
  } catch (error) {
    redirectToTabEditWithError(menuId, "design", error instanceof Error ? error.message : "이미지 모양 설정을 확인해 주세요.");
  }
  if (formData.get("pattern_bands_present") === "1" && supportsMenuPatternBands(menuSite.template_key, menuSite.settings)) {
    if (formData.get("pattern_bands_upload_pending") === "1") fail("패턴 이미지 업로드가 끝난 뒤 저장해 주세요.");
    const patternEnabledChanged = formData.get("pattern_bands_enabled_changed") === "1";
    const enabled = patternEnabledChanged ? formData.get("pattern_bands_enabled") === "1"
      : readMenuDecorations(pageSettings).patternBands ?? formData.get("pattern_bands_enabled") === "1";
    if (patternEnabledChanged) designSettings.decorations = { ...readMenuDecorations(pageSettings), patternBands: enabled };
    const thicknessField = getString(formData, "pattern_bands_thickness");
    const thickness = thicknessField ? Number(thicknessField) : undefined;
    if (thicknessField && !isMenuPatternBandThickness(thickness)) fail("패턴 띠 두께를 확인해 주세요.");
    const path = getString(formData, "pattern_bands_image_path");
    let image = formData.get("pattern_bands_remove_image") === "1"
      ? undefined : getMenuPatternBands(menuSite.template_key, pageSettings).image;
    if (path) {
      if (!isMenuPatternBandPath(path, menuId)) fail("패턴 이미지 경로가 올바르지 않아요.");
      const bucket = supabase.storage.from(MENU_IMAGES_BUCKET);
      const { error } = await bucket.info(path);
      if (error) fail("업로드된 패턴 이미지를 확인하지 못했어요.");
      image = { imagePath: path, imageUrl: bucket.getPublicUrl(path).data.publicUrl };
    }
    if (enabled && !image && !getNativePatternBand(menuSite.template_key)) fail("패턴 띠를 사용하려면 정사각형 이미지를 등록해 주세요.");
    const templatePattern = getMenuPatternBands(menuSite.template_key, undefined);
    if (!resetDesign || enabled !== templatePattern.enabled || thickness !== undefined || image) {
      designSettings.patternBands = { enabled, ...(thickness === undefined ? {} : { thickness }), ...(image ? { image } : {}) };
    }
  }
  // Basic 디자인 tab (2026-12-02): PC·태블릿 배치 moved here from 메뉴판 구성.
  const pcTabletLayoutModeInput = formData.get("pc_tablet_layout_mode");
  if (isBasicEditor && typeof pcTabletLayoutModeInput === "string" && supportsPcTabletLayoutMode(menuSite.template_key)) {
    designSettings.pcTabletLayoutMode = normalizePcTabletLayoutMode(pcTabletLayoutModeInput);
  }
  if (!isBasicEditor) {
    if (formData.get("menu_surfaces_present") !== "1" && backgroundColor) designSettings.backgroundColor = backgroundColor;

    if (koreanFontKey) {
      designSettings.koreanFont = koreanFontKey;
    } else {
      delete designSettings.koreanFont;
    }

    if (englishFontKey) {
      designSettings.englishFont = englishFontKey;
    } else {
      delete designSettings.englishFont;
    }

    if (menuSite.template_key !== "cafe_design_a" && menuSite.template_key !== "cafe_mocha_forest_a" && menuSite.template_key !== "cafe_sunday_line_a" && menuSite.template_key !== "cafe_van_gogh_a" && menuSite.template_key !== "restaurant_aonami_a" && menuSite.template_key !== "restaurant_hanago_a" && menuSite.template_key !== "fast_food_pauls_burger_a" && menuSite.template_key !== "restaurant_gnq_a" && menuSite.template_key !== "restaurant_toriclub_a" && menuSite.template_key !== "restaurant_aged_hanwoo_a" && menuSite.template_key !== "cafe_round_focus_a" && menuSite.template_key !== "fast_food_loop_bagel_a") {
      designSettings.fontSizeScale = fontSizeScaleKey;
    }
    setDesignTypographyRoleSettings(designSettings, typographyRoleSettings, menuSite.template_key);
    if (formData.get("common_fonts_present") === "1") designSettings.commonFonts = true;
    try { setMenuTextColorsFromForm(designSettings, formData); }
    catch (error) { redirectToTabEditWithError(menuId, "design", error instanceof Error ? error.message : "글자색을 확인해 주세요."); }
    delete designSettings.onePageLayoutShell;
    delete designSettings.one_page_layout_shell;

    delete pageSettings.backgroundColor;
    delete pageSettings.koreanFont;
    delete pageSettings.englishFont;
    delete pageSettings.fontSizeScale;
    delete pageSettings.typographyRoles;
    delete pageSettings.typography_roles;
    delete pageSettings.onePageLayoutShell;
    delete pageSettings.one_page_layout_shell;
  }
  if (resetDesign && Object.keys(designSettings).length === 0) {
    delete pageSettings.design;
  } else {
    pageSettings.design = designSettings;
  }

  // Basic 디자인 tab shows when the design was last saved (2026-12-02).
  if (isBasicEditor) pageSettings.design_saved_at = new Date().toISOString();

  const { error } = await supabase
    .from("menu_sites")
    .update({
      ...(restoredDesign && { settings: restoredDesign.settings }),
      page_settings: pageSettings,
      updated_at: new Date().toISOString(),
    })
    .eq("id", menuId);

  if (error) fail(`디자인 설정 저장에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  // Saved from the design editor window (2026-12-02): stay there; the 디자인 tab refreshes itself.
  if (isBasicEditor && formData.get("return_to") === "editor") {
    redirect(`/mypage/menus/${encodeURIComponent(menuId)}/preview?editDesign=1&designSaved=1`);
  }
  redirectAfterEditorSave(menuId, "design", "디자인 설정이 저장됐어요.");
}

export async function resetMenuCoverToPresetAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const preset = getStarterPreset(menuSite.template_key, menuSite.restaurant_category, menuSite.template_category, getSavedMenuDesign(menuSite.template_key, menuSite.settings)?.id);
  const { data: visibleItems, error: visibleItemsError } = await supabase
    .from("menu_items")
    .select("id, name, image_url, recommended, sort_order, visible")
    .eq("menu_site_id", menuId)
    .eq("visible", true)
    .order("sort_order", { ascending: true });

  if (visibleItemsError) {
    redirectToTabEditWithError(menuId, "cover", `대표 추천 메뉴 확인에 실패했어요: ${visibleItemsError.message}`);
  }

  const starterFeaturedSlides = resolveStarterFeaturedSlides(preset, visibleItems ?? []);
  const firstCompleteStarterFeaturedSlide = getFirstCompleteStarterFeaturedSlide(starterFeaturedSlides);
  const featuredItemId =
    firstCompleteStarterFeaturedSlide?.featured_item_id ??
    (preset.featured_item_name ? (visibleItems ?? []).find((item) => item.name === preset.featured_item_name)?.id ?? null : null) ??
    (visibleItems ?? []).find((item) => item.recommended === true && Boolean(item.image_url))?.id ??
    (visibleItems ?? []).find((item) => item.recommended === true)?.id ??
    null;

  const nextPageSettings = {
    ...getJsonObject(menuSite.page_settings),
    cover_image_visible: true,
    ...(getTemplateCapabilities(menuSite.template_key).menuCover.coverMode === "section"
      ? {
          menu_cover_visible_pc: true,
          menu_cover_visible_tablet: true,
          menu_cover_visible_mobile: true,
        }
      : {}),
    featured_item_enabled: Boolean(featuredItemId),
    featured_item_id: featuredItemId,
    ...(preset.featured_slides ? { [FEATURED_SLIDES_PAGE_SETTINGS_KEY]: starterFeaturedSlides } : {}),
  };

  const { error } = await supabase
    .from("menu_sites")
    .update({
      menu_cover_title: preset.site.menu_cover_title,
      menu_cover_description: preset.site.menu_cover_description,
      cover_image_url: firstCompleteStarterFeaturedSlide?.image_url ?? preset.site.cover_image_url,
      cover_image_path: firstCompleteStarterFeaturedSlide?.image_path ?? null,
      page_settings: nextPageSettings,
      updated_at: new Date().toISOString(),
    })
    .eq("id", menuId);

  if (error) redirectToTabEditWithError(menuId, "cover", `커버 이미지 초기화에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(
    menuId,
    "cover",
    featuredItemId
      ? "커버 이미지 설정을 샘플 상태로 되돌렸어요."
      : "커버 이미지 설정을 샘플 상태로 되돌렸어요. 대표 추천 메뉴는 현재 메뉴 목록에서 찾을 수 없어 선택 해제됐어요."
  );
}

export async function resetMenuManagementToPresetAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  await requireOwnedMenuSite(menuId);
  redirectToMenuEditWithError(menuId, "샘플 복원 기능은 안전한 draft 저장 구조 적용 후 사용할 수 있어요. 현재 데이터 보호를 위해 비활성화되어 있어요.");
}

export async function restoreEmptyMenuManagementFromStarterPresetAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const preset = getStarterPreset(menuSite.template_key, menuSite.restaurant_category, menuSite.template_category, getSavedMenuDesign(menuSite.template_key, menuSite.settings)?.id);
  const presetCategoryCount = preset.pages.reduce((count, page) => count + page.categories.length, 0);
  const presetItemCount = preset.pages.reduce(
    (count, page) => count + page.categories.reduce((categoryCount, category) => categoryCount + category.items.length, 0),
    0
  );

  if (preset.pages.length === 0 || presetCategoryCount === 0 || presetItemCount === 0) {
    redirectToMenuEditWithError(menuId, "이 템플릿의 기본 샘플 데이터를 찾을 수 없어요.");
  }

  const [{ count: pageCount, error: pageCountError }, { count: categoryCount, error: categoryCountError }, { count: itemCount, error: itemCountError }] =
    await Promise.all([
      supabase.from("menu_pages").select("id", { count: "exact", head: true }).eq("menu_site_id", menuId),
      supabase.from("menu_categories").select("id", { count: "exact", head: true }).eq("menu_site_id", menuId),
      supabase.from("menu_items").select("id", { count: "exact", head: true }).eq("menu_site_id", menuId),
    ]);

  if (pageCountError) redirectToMenuEditWithError(menuId, `페이지 상태 확인에 실패했어요: ${pageCountError.message}`);
  if (categoryCountError) redirectToMenuEditWithError(menuId, `카테고리 상태 확인에 실패했어요: ${categoryCountError.message}`);
  if (itemCountError) redirectToMenuEditWithError(menuId, `아이템 상태 확인에 실패했어요: ${itemCountError.message}`);

  if ((pageCount ?? 0) > 0 || (categoryCount ?? 0) > 0 || (itemCount ?? 0) > 0) {
    redirectToMenuEditWithError(menuId, "복구 action은 메뉴 데이터가 비어 있을 때만 실행할 수 있어요. 기존 데이터가 있는 경우 아무것도 변경하지 않았어요.");
  }

  try {
    await createStarterMenuData(
      supabase,
      menuId,
      menuSite.template_key,
      menuSite.restaurant_category,
      menuSite.template_category,
      null,
      {
        force: false,
        designId: getSavedMenuDesign(menuSite.template_key, menuSite.settings)?.id,
        applySiteDefaults: false,
        includeAuxiliaryContent: false,
      }
    );
  } catch (error) {
    redirectToMenuEditWithError(menuId, error instanceof Error ? error.message : "샘플 메뉴 복구에 실패했어요.");
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "템플릿 기본 샘플 메뉴를 복구했어요.");
}

export async function resetDesignSettingsToTemplateDefaultAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  // Older Basic editor clients may still post the reset action directly.
  if (isTemplateSupportedForService(menuSite.template_key, "basic")) {
    redirect(`/mypage/menus/${encodeURIComponent(menuId)}/edit?tab=design&designReset=1`);
  }
  const { settings, pageSettings } = buildMenuDesignReset(menuSite.template_key, menuSite.settings, menuSite.page_settings);

  const { error } = await supabase
    .from("menu_sites")
    .update({
      settings,
      page_settings: pageSettings,
      updated_at: new Date().toISOString(),
    })
    .eq("id", menuId);

  if (error) redirectToTabEditWithError(menuId, "design", `디자인 설정 초기화에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "design", "디자인 설정을 현재 템플릿의 기본값으로 되돌렸어요.");
}

async function assertCategoryBelongsToMenuSite(supabase: SupabaseServerClient, menuId: string, categoryId: string) {
  const { data: category, error } = await supabase
    .from("menu_categories")
    .select("id, section_key, menu_page_id")
    .eq("id", categoryId)
    .eq("menu_site_id", menuId)
    .maybeSingle();

  if (error) {
    redirectToEditWithError(menuId, `메뉴 카테고리 확인에 실패했어요: ${error.message}`);
  }

  if (!category) {
    redirectToEditWithError(menuId, "해당 메뉴 카테고리를 찾을 수 없어요.");
  }

  return category;
}

async function assertMenuPageBelongsToMenuSite(supabase: SupabaseServerClient, menuId: string, menuPageId: string) {
  const { data: menuPage, error } = await supabase
    .from("menu_pages")
    .select("id, legacy_section_key")
    .eq("id", menuPageId)
    .eq("menu_site_id", menuId)
    .maybeSingle();

  if (error) {
    redirectToEditWithError(menuId, `메뉴 페이지 확인에 실패했어요: ${error.message}`);
  }

  if (!menuPage) {
    redirectToEditWithError(menuId, "해당 메뉴 페이지를 찾을 수 없어요.");
  }

  return menuPage;
}

async function assertItemBelongsToMenuSite(supabase: SupabaseServerClient, menuId: string, itemId: string) {
  const { data: item, error } = await supabase
    .from("menu_items")
    .select("id, menu_site_id, image_path")
    .eq("id", itemId)
    .eq("menu_site_id", menuId)
    .maybeSingle();

  if (error) {
    redirectToEditWithError(menuId, `메뉴 확인에 실패했어요: ${error.message}`);
  }

  if (!item) {
    redirectToEditWithError(menuId, "해당 메뉴 아이템을 찾을 수 없어요.");
  }

  return item;
}

async function assertChefBelongsToMenuSite(supabase: SupabaseServerClient, menuId: string, chefId: string) {
  const { data, error } = await supabase.from("menu_chefs").select("id, chef_image_path").eq("id", chefId).eq("menu_site_id", menuId).maybeSingle();

  if (error) redirectToTabEditWithError(menuId, "about", `셰프/인물 확인에 실패했어요: ${error.message}`);
  if (!data) redirectToTabEditWithError(menuId, "about", "해당 셰프/인물 정보를 찾을 수 없어요.");

  return data;
}

async function assertEventBelongsToMenuSite(supabase: SupabaseServerClient, menuId: string, eventId: string) {
  const { data, error } = await supabase.from("menu_events").select("id, event_image_path").eq("id", eventId).eq("menu_site_id", menuId).maybeSingle();

  if (error) redirectToTabEditWithError(menuId, "events", `이벤트 확인에 실패했어요: ${error.message}`);
  if (!data) redirectToTabEditWithError(menuId, "events", "해당 이벤트를 찾을 수 없어요.");

  return data;
}

async function assertSocialLinkBelongsToMenuSite(supabase: SupabaseServerClient, menuId: string, socialLinkId: string) {
  const { data, error } = await supabase.from("menu_social_links").select("id").eq("id", socialLinkId).eq("menu_site_id", menuId).maybeSingle();

  if (error) redirectToTabEditWithError(menuId, "about", `SNS 링크 확인에 실패했어요: ${error.message}`);
  if (!data) redirectToTabEditWithError(menuId, "about", "해당 SNS 링크를 찾을 수 없어요.");
}

async function assertTraitBelongsToMenuSite(supabase: SupabaseServerClient, menuId: string, traitId: string) {
  const { data, error } = await supabase.from("menu_item_traits").select("id").eq("id", traitId).eq("menu_site_id", menuId).maybeSingle();

  if (error) redirectToEditWithError(menuId, `맛/특징 지표 확인에 실패했어요: ${error.message}`);
  if (!data) redirectToEditWithError(menuId, "해당 맛/특징 지표를 찾을 수 없어요.");
}

async function assertPriceOptionBelongsToMenuSite(supabase: SupabaseServerClient, menuId: string, priceOptionId: string) {
  const { data, error } = await supabase
    .from("menu_item_price_options")
    .select("id")
    .eq("id", priceOptionId)
    .eq("menu_site_id", menuId)
    .maybeSingle();

  if (error) redirectToEditWithError(menuId, `가격 옵션 확인에 실패했어요: ${error.message}`);
  if (!data) redirectToEditWithError(menuId, "해당 가격 옵션을 찾을 수 없어요.");
}

export async function createMenuSiteAction() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in?next=/mypage/menus/new");
  }

  const params = new URLSearchParams({
    code: "ADDITIONAL_MENU_SITE_PURCHASE_REQUIRED",
    error: "새 메뉴판은 추가 구매 후 생성할 수 있어요.",
  });
  redirect(`/mypage/menus/new?${params.toString()}`);
}

export async function updateMenuSiteAction(formData: FormData) {
  const menuId = getString(formData, "menuId");

  if (!menuId) {
    redirect("/mypage?error=missing-menu-id");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const name = getString(formData, "name");
  const restaurantName = getNullableString(formData, "restaurant_name");
  const hasBrandDescriptionField = formData.has("brand_description");
  const brandDescription = hasBrandDescriptionField ? getNullableString(formData, "brand_description") : menuSite.brand_description;
  const hasFooterNotice1Field = formData.has("footer_notice_1");
  const hasFooterNotice2Field = formData.has("footer_notice_2");
  const hasFooterNotice3Field = formData.has("footer_notice_3");
  const hasLogoReplacesNameField = formData.has("logo_replaces_name_present");
  const hasFooterNoticeVisibleField = formData.has("footer_notice_visible_present");
  const footerNotice1 = hasFooterNotice1Field ? getNullableString(formData, "footer_notice_1") : null;
  const footerNotice2 = hasFooterNotice2Field ? getNullableString(formData, "footer_notice_2") : null;
  const footerNotice3 = hasFooterNotice3Field ? getNullableString(formData, "footer_notice_3") : null;
  const logoReplacesName = getBoolean(formData, "logo_replaces_name");
  const shouldDeleteLogoImage = getBoolean(formData, "delete_logo_image");
  const draftLogoImageUrl = getNullableString(formData, "draft_logo_image_url");
  const draftLogoImagePath = getNullableString(formData, "draft_logo_image_path");
  const templateContentLimits = getTemplateContentLimits(menuSite.template_key, menuSite.settings);

  assertMenuSiteDraftImage(menuId, draftLogoImageUrl, draftLogoImagePath, "basic");

  if (!name) {
    redirectToTabEditWithError(menuId, "basic", "메뉴판 이름을 입력해 주세요.");
  }

  validateRequiredText(menuId, name, "메뉴판 이름", MENU_FIELD_LIMITS.menuSites.name, "basic");
  validateRequiredText(menuId, restaurantName ?? "", "실제 매장명", templateContentLimits.restaurantName, "basic");
  if (hasBrandDescriptionField) {
    validateOptionalText(menuId, brandDescription, "매장 설명", templateContentLimits.brandDescription, "basic");
  }
  if (hasFooterNotice1Field) {
    validateOptionalText(menuId, footerNotice1, "안내사항 1", templateContentLimits.footerNotice, "basic");
  }
  if (hasFooterNotice2Field) {
    validateOptionalText(menuId, footerNotice2, "안내사항 2", templateContentLimits.footerNotice, "basic");
  }
  if (hasFooterNotice3Field) {
    validateOptionalText(menuId, footerNotice3, "안내사항 3", templateContentLimits.footerNotice, "basic");
  }

  const updatePayload: MenuSiteUpdate = {
    name,
    restaurant_name: restaurantName,
    updated_at: new Date().toISOString(),
  };
  if (hasBrandDescriptionField) updatePayload.brand_description = brandDescription;
  if (hasLogoReplacesNameField || hasFooterNotice1Field || hasFooterNotice2Field || hasFooterNotice3Field) {
    const settings = getJsonObject(menuSite.settings);
    if (hasLogoReplacesNameField) {
      settings.logo_replaces_name = logoReplacesName;
    }
    if (hasFooterNotice1Field) {
      settings.footer_notice_1 = footerNotice1;
    }
    if (hasFooterNotice2Field) {
      settings.footer_notice_2 = footerNotice2;
    }
    if (hasFooterNotice3Field) {
      settings.footer_notice_3 = footerNotice3;
    }
    // 안내사항 사용 스위치 (2026-12-04): saved only by forms that render the switches; the copy is kept either way.
    if (hasFooterNoticeVisibleField) {
      for (const key of MENU_NOTICE_KEYS) {
        if (formData.has(key)) settings[getMenuNoticeVisibleKey(key)] = getBoolean(formData, getMenuNoticeVisibleKey(key));
      }
    }
    updatePayload.settings = settings;
  }

  if (shouldDeleteLogoImage) {
    updatePayload.logo_url = null;
    updatePayload.logo_path = null;
  } else if (draftLogoImageUrl && draftLogoImagePath) {
    updatePayload.logo_url = draftLogoImageUrl;
    updatePayload.logo_path = draftLogoImagePath;
  }

  let { error } = await supabase.from("menu_sites").update(updatePayload).eq("id", menuId);

  if (error && error.message.toLowerCase().includes("restaurant_type")) {
    const fallbackResult = await supabase
      .from("menu_sites")
      .update({
        name,
        restaurant_name: restaurantName,
        ...(hasBrandDescriptionField ? { brand_description: brandDescription } : {}),
        ...(updatePayload.settings ? { settings: updatePayload.settings } : {}),
        ...(shouldDeleteLogoImage
          ? { logo_url: null, logo_path: null }
          : draftLogoImageUrl && draftLogoImagePath
          ? { logo_url: draftLogoImageUrl, logo_path: draftLogoImagePath }
          : {}),
        updated_at: new Date().toISOString(),
      })
      .eq("id", menuId);

    error = fallbackResult.error;
  }

  if (error) {
    redirectToTabEditWithError(menuId, "basic", `메뉴판 저장에 실패했어요: ${error.message}`);
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectAfterEditorSave(menuId, "basic", "기본 정보가 저장됐어요.");
}

export async function updatePageSettingsAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const pageSettingsRecord = getJsonObject(menuSite.page_settings);
  const currentSettings = mergePageSettings(menuSite.page_settings);
  const nextSettings = { ...pageSettingsRecord, ...currentSettings };
  const supportsMenuCover = getTemplateCapabilities(menuSite.template_key).menuCover.coverMode !== "none";

  for (const key of pageSettingKeys) {
    if (key === "menu_cover_enabled" && !supportsMenuCover) {
      continue;
    }
    nextSettings[key] = getBoolean(formData, key);
  }

  const { error } = await supabase
    .from("menu_sites")
    .update({ page_settings: nextSettings, updated_at: new Date().toISOString() })
    .eq("id", menuId);

  if (error) redirectToTabEditWithError(menuId, "pages", `페이지 설정 저장에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "pages", "페이지 설정이 저장됐어요.");
}

export async function updateIntroAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const introTitle = getNullableString(formData, "intro_title");
  const introDescription = getNullableString(formData, "intro_description");
  const hasBrandDescriptionField = formData.has("brand_description");
  const brandDescription = hasBrandDescriptionField ? getNullableString(formData, "brand_description") : menuSite.brand_description;
  const shouldDeleteIntroImage = getBoolean(formData, "delete_intro_image");
  const draftIntroImageUrl = getNullableString(formData, "draft_intro_image_url");
  const draftIntroImagePath = getNullableString(formData, "draft_intro_image_path");
  const templateContentLimits = getTemplateContentLimits(menuSite.template_key, menuSite.settings);

  assertMenuSiteDraftImage(menuId, draftIntroImageUrl, draftIntroImagePath, "intro");

  validateRequiredText(menuId, introTitle ?? "", "인트로 제목", MENU_FIELD_LIMITS.menuSites.introTitle, "intro");
  validateRequiredText(menuId, introDescription ?? "", "인트로 설명", MENU_FIELD_LIMITS.menuSites.introDescription, "intro");
  if (hasBrandDescriptionField) {
    validateOptionalText(menuId, brandDescription, "매장 설명", templateContentLimits.brandDescription, "intro");
  }

  const updatePayload: MenuSiteUpdate = {
    intro_title: introTitle,
    intro_description: introDescription,
    brand_description: brandDescription,
    updated_at: new Date().toISOString(),
  };

  if (shouldDeleteIntroImage) {
    updatePayload.intro_image_url = null;
    updatePayload.intro_image_path = null;
  } else if (draftIntroImageUrl && draftIntroImagePath) {
    updatePayload.intro_image_url = draftIntroImageUrl;
    updatePayload.intro_image_path = draftIntroImagePath;
  }

  const { error } = await supabase.from("menu_sites").update(updatePayload).eq("id", menuId);

  if (error) redirectToTabEditWithError(menuId, "intro", `인트로 저장에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "intro", "인트로가 저장됐어요.");
}

export async function updateMenuCoverAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const hasMenuCoverLabelField = formData.has("menu_cover_label");
  const menuCoverLabel = hasMenuCoverLabelField ? getNullableString(formData, "menu_cover_label") : menuSite.menu_cover_label;
  const menuCoverCapabilities = getTemplateCapabilities(menuSite.template_key).menuCover;
  const isAubeTable = isAubeTableTemplate(menuSite.template_key);
  if (menuCoverCapabilities.coverMode === "none") {
    redirectToTabEditWithError(menuId, "basic", "현재 템플릿은 커버 이미지 기능을 지원하지 않아요.");
  }
  const menuCoverEnabled = getBoolean(formData, "menu_cover_enabled");
  const menuCoverTitle = menuCoverCapabilities.usesCoverTitle ? getNullableString(formData, "menu_cover_title") : menuSite.menu_cover_title;
  const menuCoverDescription = menuCoverCapabilities.usesCoverDescription ? getNullableString(formData, "menu_cover_description") : menuSite.menu_cover_description;
  const shouldDeleteCoverImage = getBoolean(formData, "delete_cover_image");
  const draftCoverImageUrl = getNullableString(formData, "draft_cover_image_url");
  const draftCoverImagePath = getNullableString(formData, "draft_cover_image_path");
  assertMenuSiteDraftImage(menuId, draftCoverImageUrl, draftCoverImagePath, "cover");
  const pageSettingsRecord = getJsonObject(menuSite.page_settings);
  const currentSettings = mergePageSettings(menuSite.page_settings);
  const supportsMenuCoverDeviceVisibility = menuCoverCapabilities.coverMode === "section";
  const hasMenuCoverDeviceVisibilityPayload =
    supportsMenuCoverDeviceVisibility && getBoolean(formData, "menu_cover_device_visibility_present");
  const menuCoverDeviceVisibilitySettings = {
    menu_cover_visible_pc: hasMenuCoverDeviceVisibilityPayload
      ? getBoolean(formData, "menu_cover_visible_pc")
      : currentSettings.menu_cover_visible_pc,
    menu_cover_visible_tablet: hasMenuCoverDeviceVisibilityPayload
      ? getBoolean(formData, "menu_cover_visible_tablet")
      : currentSettings.menu_cover_visible_tablet,
    menu_cover_visible_mobile: hasMenuCoverDeviceVisibilityPayload
      ? getBoolean(formData, "menu_cover_visible_mobile")
      : currentSettings.menu_cover_visible_mobile,
  };
  // Dining 커버 배경색·진하기 moved to the design editor (2026-12-03): a cover form without them keeps the saved values.
  const coverBackgroundColor = isAubeTable && formData.has("multi_page_cover_background_color")
    ? normalizeAubeTableCoverBackgroundColor(getString(formData, "multi_page_cover_background_color"))
    : currentSettings.multi_page_cover_background_color;
  const coverBackgroundOpacity = isAubeTable && formData.has("multi_page_cover_background_opacity")
    ? normalizeAubeTableCoverBackgroundOpacity(getString(formData, "multi_page_cover_background_opacity"))
    : currentSettings.multi_page_cover_background_opacity;
  const supportsCoverImageVisibility = menuCoverCapabilities.usesCoverImage && menuCoverCapabilities.coverMode === "page";
  const coverImageVisible = supportsCoverImageVisibility
    ? getBoolean(formData, "cover_image_visible")
    : currentSettings.cover_image_visible !== false;
  // 커버 글자 표시 (2026-12-30): a form without the switch keeps the saved choice.
  const coverTextVisible = supportsCoverImageVisibility && getBoolean(formData, "cover_text_visible_present")
    ? getBoolean(formData, "cover_text_visible")
    : currentSettings.cover_text_visible !== false;
  const templateType = getTemplateType(menuSite.template_key);
  const canUseFeaturedItem = templateType === "menu" && menuCoverCapabilities.usesFeaturedItem;
  const canUseFeaturedSlides = canUseFeaturedItem && getTemplateCapabilities(menuSite.template_key).featuredItemCarousel === true;
  const featuredSlideMaxSlides = Math.max(1, Math.min(5, Math.trunc(getTemplateCapabilities(menuSite.template_key).featuredItemMaxSlides ?? 1)));
  const hasFeaturedSlidesPayload = formData.has("featured_slides");
  const wantsFeaturedItem = menuCoverEnabled && canUseFeaturedItem && getBoolean(formData, "featured_item_enabled");
  const requestedFeaturedItemId = menuCoverEnabled && canUseFeaturedItem ? getNullableString(formData, "featured_item_id") : null;
  const featuredItemEnabled = wantsFeaturedItem && Boolean(requestedFeaturedItemId);
  let featuredItemId: string | null = null;

  if (hasMenuCoverLabelField) {
    validateOptionalText(menuId, menuCoverLabel, "커버 이미지 라벨", MENU_FIELD_LIMITS.menuSites.menuCoverLabel, "cover");
  }
  if (hasFeaturedSlidesPayload && !canUseFeaturedSlides) {
    redirectToTabEditWithError(menuId, "cover", "현재 템플릿은 대표 슬라이드를 지원하지 않아요.");
  }
  if (menuCoverEnabled && menuCoverCapabilities.usesCoverTitle) {
    validateRequiredText(menuId, menuCoverTitle ?? "", "커버 이미지 제목", MENU_FIELD_LIMITS.menuSites.menuCoverTitle, "cover");
  }
  if (menuCoverEnabled && menuCoverCapabilities.usesCoverDescription) {
    validateRequiredText(menuId, menuCoverDescription ?? "", "커버 이미지 설명", MENU_FIELD_LIMITS.menuSites.menuCoverDescription, "cover");
  }
  if (!hasFeaturedSlidesPayload && wantsFeaturedItem && !requestedFeaturedItemId) {
    redirectToTabEditWithError(menuId, "cover", "대표 추천 메뉴를 선택해 주세요.");
  }

  if (hasFeaturedSlidesPayload && canUseFeaturedSlides) {
    const featuredSlides = parseFeaturedSlidesPayload(menuId, formData, featuredSlideMaxSlides);
    const usePerSlideProducts = menuCoverCapabilities.coverMode === "section"
      && getString(formData, "featured_slides_product_mode") === "per-slide";
    const featuredSlidesEnabled = usePerSlideProducts
      ? featuredSlides.some((slide) => Boolean(slide.featured_item_id))
      : menuCoverEnabled && canUseFeaturedItem && getBoolean(formData, "featured_item_enabled");
    const validFeaturedItemIds = featuredSlidesEnabled
      ? await getValidFeaturedItemIds(supabase, menuId, featuredSlides)
      : new Set<string>();
    const firstImageSlide = getFirstFeaturedImageSlide(featuredSlides);
    const firstLinkedSlide = getFirstLinkedFeaturedSlide(featuredSlides, validFeaturedItemIds);
    const nextSettings = {
      ...pageSettingsRecord,
      ...currentSettings,
      menu_cover_enabled: menuCoverEnabled,
      ...menuCoverDeviceVisibilitySettings,
      cover_image_visible: coverImageVisible,
      cover_text_visible: coverTextVisible,
      featured_item_enabled: featuredSlidesEnabled,
      featured_item_id: firstLinkedSlide?.featured_item_id ?? null,
      [FEATURED_SLIDES_PAGE_SETTINGS_KEY]: featuredSlides,
    };

    const updatePayload: MenuSiteUpdate = {
      menu_cover_title: menuCoverTitle,
      menu_cover_description: menuCoverDescription,
      cover_image_url: firstImageSlide?.image_url ?? null,
      cover_image_path: firstImageSlide?.image_path ?? null,
      page_settings: nextSettings,
      updated_at: new Date().toISOString(),
    };

    if (hasMenuCoverLabelField) {
      updatePayload.menu_cover_label = menuCoverLabel;
    }

    let { error } = await supabase.from("menu_sites").update(updatePayload).eq("id", menuId);

    if (error && error.message.toLowerCase().includes("menu_cover_label")) {
      const fallbackResult = await supabase
        .from("menu_sites")
        .update({
          menu_cover_title: menuCoverTitle,
          menu_cover_description: menuCoverDescription,
          cover_image_url: firstImageSlide?.image_url ?? null,
          cover_image_path: firstImageSlide?.image_path ?? null,
          page_settings: nextSettings,
          updated_at: new Date().toISOString(),
        })
        .eq("id", menuId);

      error = fallbackResult.error;
    }

    const representativeSection = menuCoverCapabilities.coverMode === "section";
    const coverName = representativeSection ? "대표 영역" : "커버 이미지";
    if (error) redirectToTabEditWithError(menuId, "cover", `${coverName} 저장에 실패했어요: ${error.message}`);

    revalidateMenuPaths(menuId, menuSite.slug);
    redirectAfterEditorSave(menuId, "cover", `${coverName} 설정이 저장됐어요.`);
  }

  if (featuredItemEnabled && requestedFeaturedItemId) {
    const { data: featuredItem, error: featuredItemError } = await supabase
      .from("menu_items")
      .select("id")
      .eq("id", requestedFeaturedItemId)
      .eq("menu_site_id", menuId)
      .eq("visible", true)
      .maybeSingle();

    if (featuredItemError) {
      redirectToTabEditWithError(menuId, "cover", `대표 추천 메뉴 확인에 실패했어요: ${featuredItemError.message}`);
    }

    if (!featuredItem) {
      redirectToTabEditWithError(menuId, "cover", "대표 추천 메뉴는 공개/활성 메뉴 중에서 선택해 주세요.");
    }

    featuredItemId = featuredItem.id;
  }

  const nextSettings = menuCoverEnabled && canUseFeaturedItem
    ? {
        ...pageSettingsRecord,
        ...currentSettings,
        menu_cover_enabled: true,
        ...menuCoverDeviceVisibilitySettings,
        cover_image_visible: coverImageVisible,
      cover_text_visible: coverTextVisible,
        featured_item_enabled: featuredItemEnabled,
        featured_item_id: featuredItemEnabled ? featuredItemId : null,
      }
    : !menuCoverEnabled && canUseFeaturedItem
    ? {
        ...pageSettingsRecord,
        ...currentSettings,
        menu_cover_enabled: false,
        ...menuCoverDeviceVisibilitySettings,
        cover_image_visible: coverImageVisible,
      cover_text_visible: coverTextVisible,
      }
    : {
        ...pageSettingsRecord,
        ...currentSettings,
        menu_cover_enabled: menuCoverEnabled,
        ...menuCoverDeviceVisibilitySettings,
        cover_image_visible: coverImageVisible,
      cover_text_visible: coverTextVisible,
        featured_item_enabled: false,
        featured_item_id: null,
      };
  if (isAubeTable) {
    nextSettings.multi_page_cover_background_color = coverBackgroundColor;
    nextSettings.multi_page_cover_background_opacity = coverBackgroundOpacity;
  }

  const updatePayload: MenuSiteUpdate = {
    menu_cover_title: menuCoverTitle,
    menu_cover_description: menuCoverDescription,
    page_settings: nextSettings,
    updated_at: new Date().toISOString(),
  };

  if (shouldDeleteCoverImage) {
    updatePayload.cover_image_url = null;
    updatePayload.cover_image_path = null;
  } else if (draftCoverImageUrl && (draftCoverImagePath || isPublicPresetImageUrl(draftCoverImageUrl))) {
    updatePayload.cover_image_url = draftCoverImageUrl;
    updatePayload.cover_image_path = draftCoverImagePath;
  }

  if (hasMenuCoverLabelField) {
    updatePayload.menu_cover_label = menuCoverLabel;
  }

  let { error } = await supabase.from("menu_sites").update(updatePayload).eq("id", menuId);

  if (error && error.message.toLowerCase().includes("menu_cover_label")) {
    const fallbackResult = await supabase
      .from("menu_sites")
      .update({
        menu_cover_title: menuCoverTitle,
        menu_cover_description: menuCoverDescription,
        ...(shouldDeleteCoverImage
          ? { cover_image_url: null, cover_image_path: null }
          : draftCoverImageUrl && (draftCoverImagePath || isPublicPresetImageUrl(draftCoverImageUrl))
          ? { cover_image_url: draftCoverImageUrl, cover_image_path: draftCoverImagePath }
          : {}),
        page_settings: nextSettings,
        updated_at: new Date().toISOString(),
      })
      .eq("id", menuId);

    error = fallbackResult.error;
  }

  if (error) redirectToTabEditWithError(menuId, "cover", `커버 이미지 저장에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectAfterEditorSave(menuId, "cover", "커버 이미지 설정이 저장됐어요.");
}

type AboutSocialLinkDraft = {
  id?: string;
  type?: string;
  label?: string;
  display_name?: string;
  url?: string;
  visible?: boolean;
  sort_order?: number;
  deleted?: boolean;
};

type AboutChefDraft = {
  id?: string;
  chef_name?: string;
  chef_role?: string;
  chef_description?: string;
  visible?: boolean;
  sort_order?: number;
  deleted?: boolean;
};

type AboutEventDraft = {
  id?: string;
  event_title?: string;
  event_subtitle?: string;
  event_description?: string;
  event_period?: string;
  event_benefit?: string;
  event_detail?: string;
  event_regular_price_label?: string;
  event_sale_price_label?: string;
  event_price_visible?: boolean;
  start_date?: string;
  end_date?: string;
  link_url?: string;
  visible?: boolean;
  sort_order?: number;
  deleted?: boolean;
};

function normalizeDraftNumber(value: unknown, fallback = 0) {
  const numberValue = typeof value === "number" ? value : Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
}

function normalizeDraftDate(value: unknown) {
  const dateValue = normalizeDraftString(value);
  return dateValue || null;
}

function isDraftDeleted(value: unknown) {
  return value === true;
}

async function syncAboutSocialLinks(supabase: SupabaseServerClient, menuId: string, drafts: AboutSocialLinkDraft[]) {
  const activeDrafts = drafts.filter((draft) => !isDraftDeleted(draft.deleted));
  if (activeDrafts.length > MENU_LIMITS.maxSocialLinksPerSite) {
    redirectToTabEditWithError(menuId, "about", `SNS 링크는 최대 ${MENU_LIMITS.maxSocialLinksPerSite}개까지 등록할 수 있어요.`);
  }

  const usedTypes = new Set<string>();
  for (const draft of activeDrafts) {
    const type = normalizeDraftString(draft.type);
    const label = normalizeDraftString(draft.label);
    const displayName = normalizeDraftString(draft.display_name);
    const url = normalizeDraftString(draft.url);

    if (!isSocialLinkType(type)) redirectToTabEditWithError(menuId, "about", "SNS 종류를 선택해 주세요.");
    if (usedTypes.has(type)) redirectToTabEditWithError(menuId, "about", "같은 SNS 종류는 한 번만 등록할 수 있어요.");
    usedTypes.add(type);
    if (!label) redirectToTabEditWithError(menuId, "about", "SNS 화면 표시 라벨을 입력해 주세요.");
    if (!displayName) redirectToTabEditWithError(menuId, "about", "SNS 아이디/표시명을 입력해 주세요.");
    validateRequiredText(menuId, label, "SNS 화면 표시 라벨", MENU_FIELD_LIMITS.menuSocialLinks.label, "about");
    validateRequiredText(menuId, displayName, "SNS 아이디/표시명", MENU_FIELD_LIMITS.menuSocialLinks.displayName, "about");
    validateRequiredText(menuId, url, "SNS URL", MENU_FIELD_LIMITS.menuSocialLinks.url, "about");
    if (!/^https?:\/\//i.test(url)) redirectToTabEditWithError(menuId, "about", "SNS URL은 http:// 또는 https://로 시작해야 해요.");
  }

  const { data: existingLinks, error: existingError } = await supabase
    .from("menu_social_links")
    .select("id")
    .eq("menu_site_id", menuId);

  if (existingError) redirectToTabEditWithError(menuId, "about", `SNS 링크 확인에 실패했어요: ${existingError.message}`);

  const existingIds = new Set((existingLinks ?? []).map((link) => link.id));

  for (const draft of drafts) {
    const id = normalizeDraftString(draft.id);

    if (isDraftDeleted(draft.deleted)) {
      if (!id) continue;
      if (!existingIds.has(id)) redirectToTabEditWithError(menuId, "about", "삭제할 SNS 링크를 찾을 수 없어요.");
      const { error } = await supabase.from("menu_social_links").delete().eq("id", id).eq("menu_site_id", menuId);
      if (error) redirectToTabEditWithError(menuId, "about", `SNS 링크 삭제에 실패했어요: ${error.message}`);
      continue;
    }

    const type = normalizeDraftString(draft.type);
    if (!isSocialLinkType(type)) redirectToTabEditWithError(menuId, "about", "SNS 종류를 선택해 주세요.");

    const payloadInput = {
      type,
      label: normalizeDraftString(draft.label),
      display_name: normalizeDraftString(draft.display_name),
      url: normalizeDraftString(draft.url),
      visible: normalizeDraftBoolean(draft.visible),
      sort_order: normalizeDraftNumber(draft.sort_order),
    };

    if (id) {
      if (!existingIds.has(id)) redirectToTabEditWithError(menuId, "about", "저장할 SNS 링크를 찾을 수 없어요.");
      const payload: MenuSocialLinkUpdate = { ...payloadInput, updated_at: new Date().toISOString() };
      const { error } = await supabase.from("menu_social_links").update(payload).eq("id", id).eq("menu_site_id", menuId);
      if (error) redirectToTabEditWithError(menuId, "about", `SNS 링크 저장에 실패했어요: ${error.message}`);
    } else {
      const payload: MenuSocialLinkInsert = { menu_site_id: menuId, ...payloadInput };
      const { error } = await supabase.from("menu_social_links").insert(payload);
      if (error) redirectToTabEditWithError(menuId, "about", `SNS 링크 추가에 실패했어요: ${error.message}`);
    }
  }
}

async function syncAboutChefs(supabase: SupabaseServerClient, menuId: string, drafts: AboutChefDraft[]) {
  const activeDrafts = drafts.filter((draft) => !isDraftDeleted(draft.deleted));
  if (activeDrafts.length > MENU_LIMITS.maxChefsPerSite) {
    redirectToTabEditWithError(menuId, "about", `셰프/인물 정보는 최대 ${MENU_LIMITS.maxChefsPerSite}명까지 등록할 수 있어요.`);
  }

  for (const draft of activeDrafts) {
    const chefName = normalizeDraftString(draft.chef_name);
    const chefRole = normalizeDraftString(draft.chef_role);
    const chefDescription = normalizeDraftString(draft.chef_description);

    if (!chefName) redirectToTabEditWithError(menuId, "about", "셰프/인물 이름을 입력해 주세요.");
    if (!chefRole) redirectToTabEditWithError(menuId, "about", "셰프/인물 역할을 입력해 주세요.");
    if (!chefDescription) redirectToTabEditWithError(menuId, "about", "셰프/인물 소개를 입력해 주세요.");
    validateRequiredText(menuId, chefName, "셰프/인물 이름", MENU_FIELD_LIMITS.menuChefs.chefName, "about");
    validateRequiredText(menuId, chefRole, "셰프/인물 역할", MENU_FIELD_LIMITS.menuChefs.chefRole, "about");
    validateRequiredText(menuId, chefDescription, "셰프/인물 소개", MENU_FIELD_LIMITS.menuChefs.chefDescription, "about");
  }

  const { data: existingChefs, error: existingError } = await supabase
    .from("menu_chefs")
    .select("id, chef_image_path")
    .eq("menu_site_id", menuId);

  if (existingError) redirectToTabEditWithError(menuId, "about", `셰프/인물 확인에 실패했어요: ${existingError.message}`);

  const existingById = new Map((existingChefs ?? []).map((chef) => [chef.id, chef]));

  for (const draft of drafts) {
    const id = normalizeDraftString(draft.id);

    if (isDraftDeleted(draft.deleted)) {
      if (!id) continue;
      const existingChef = existingById.get(id);
      if (!existingChef) redirectToTabEditWithError(menuId, "about", "삭제할 셰프/인물 정보를 찾을 수 없어요.");

      const { error } = await supabase.from("menu_chefs").delete().eq("id", id).eq("menu_site_id", menuId);
      if (error) redirectToTabEditWithError(menuId, "about", `셰프/인물 삭제에 실패했어요: ${error.message}`);

      const removeError = await removeMenuImagePath(supabase, menuId, existingChef.chef_image_path);
      if (removeError) {
        redirectToTabEditWithError(menuId, "about", `셰프/인물 정보는 삭제되었지만 Storage 이미지 정리에 실패했어요: ${removeError.message}`);
      }
      continue;
    }

    const payloadInput = {
      chef_name: normalizeDraftString(draft.chef_name),
      chef_role: normalizeDraftString(draft.chef_role),
      chef_description: normalizeDraftString(draft.chef_description),
      visible: normalizeDraftBoolean(draft.visible),
      sort_order: normalizeDraftNumber(draft.sort_order),
    };

    if (id) {
      if (!existingById.has(id)) redirectToTabEditWithError(menuId, "about", "저장할 셰프/인물 정보를 찾을 수 없어요.");
      const payload: MenuChefUpdate = { ...payloadInput, updated_at: new Date().toISOString() };
      const { error } = await supabase.from("menu_chefs").update(payload).eq("id", id).eq("menu_site_id", menuId);
      if (error) redirectToTabEditWithError(menuId, "about", `셰프/인물 저장에 실패했어요: ${error.message}`);
    } else {
      const payload: MenuChefInsert = { menu_site_id: menuId, ...payloadInput };
      const { error } = await supabase.from("menu_chefs").insert(payload);
      if (error) redirectToTabEditWithError(menuId, "about", `셰프/인물 추가에 실패했어요: ${error.message}`);
    }
  }
}

async function syncEvents(supabase: SupabaseServerClient, menuId: string, drafts: AboutEventDraft[]) {
  const activeDrafts = drafts.filter((draft) => !isDraftDeleted(draft.deleted));
  if (activeDrafts.length > MENU_LIMITS.maxEventsPerSite) {
    redirectToTabEditWithError(menuId, "events", `이벤트는 최대 ${MENU_LIMITS.maxEventsPerSite}개까지 등록할 수 있어요.`);
  }

  for (const draft of activeDrafts) {
    const title = normalizeDraftString(draft.event_title);
    const description = normalizeDraftString(draft.event_description);

    if (!title) redirectToTabEditWithError(menuId, "events", "이벤트 제목을 입력해 주세요.");
    if (!description) redirectToTabEditWithError(menuId, "events", "이벤트 설명을 입력해 주세요.");
    validateRequiredText(menuId, title, "이벤트 제목", MENU_FIELD_LIMITS.menuEvents.eventTitle, "events");
    validateRequiredText(menuId, description, "이벤트 설명", MENU_FIELD_LIMITS.menuEvents.eventDescription, "events");
    validateOptionalText(menuId, normalizeDraftString(draft.event_subtitle) || null, "이벤트 부제목", MENU_FIELD_LIMITS.menuEvents.eventSubtitle, "events");
    validateOptionalText(menuId, normalizeDraftString(draft.event_period) || null, "이벤트 기간 문구", MENU_FIELD_LIMITS.menuEvents.eventPeriod, "events");
    validateOptionalText(menuId, normalizeDraftString(draft.event_benefit) || null, "이벤트 혜택", MENU_FIELD_LIMITS.menuEvents.eventBenefit, "events");
    validateOptionalText(menuId, normalizeDraftString(draft.event_detail) || null, "이벤트 상세", MENU_FIELD_LIMITS.menuEvents.eventDetail, "events");
    validateOptionalText(menuId, normalizeDraftString(draft.event_regular_price_label) || null, "정가 표시 문구", MENU_FIELD_LIMITS.menuEvents.eventRegularPriceLabel, "events");
    validateOptionalText(menuId, normalizeDraftString(draft.event_sale_price_label) || null, "할인가/이벤트가 표시 문구", MENU_FIELD_LIMITS.menuEvents.eventSalePriceLabel, "events");
    validateOptionalText(menuId, normalizeDraftString(draft.link_url) || null, "이벤트 링크 URL", MENU_FIELD_LIMITS.menuEvents.linkUrl, "events");
  }

  const { data: existingEvents, error: existingError } = await supabase
    .from("menu_events")
    .select("id, event_image_path")
    .eq("menu_site_id", menuId);

  if (existingError) redirectToTabEditWithError(menuId, "events", `이벤트 확인에 실패했어요: ${existingError.message}`);

  const existingById = new Map((existingEvents ?? []).map((event) => [event.id, event]));

  for (const draft of drafts) {
    const id = normalizeDraftString(draft.id);

    if (isDraftDeleted(draft.deleted)) {
      if (!id) continue;
      const existingEvent = existingById.get(id);
      if (!existingEvent) redirectToTabEditWithError(menuId, "events", "삭제할 이벤트를 찾을 수 없어요.");

      const { error } = await supabase.from("menu_events").delete().eq("id", id).eq("menu_site_id", menuId);
      if (error) redirectToTabEditWithError(menuId, "events", `이벤트 삭제에 실패했어요: ${error.message}`);

      const removeError = await removeMenuImagePath(supabase, menuId, existingEvent.event_image_path);
      if (removeError) {
        redirectToTabEditWithError(menuId, "events", `이벤트는 삭제되었지만 Storage 이미지 정리에 실패했어요: ${removeError.message}`);
      }
      continue;
    }

    const regularPriceLabel = normalizeDraftString(draft.event_regular_price_label) || null;
    const salePriceLabel = normalizeDraftString(draft.event_sale_price_label) || null;
    const hasEventPriceData = Boolean(regularPriceLabel || salePriceLabel);
    const payloadInput = {
      event_title: normalizeDraftString(draft.event_title),
      event_subtitle: normalizeDraftString(draft.event_subtitle) || null,
      event_description: normalizeDraftString(draft.event_description),
      event_period: normalizeDraftString(draft.event_period) || null,
      event_benefit: normalizeDraftString(draft.event_benefit) || null,
      event_detail: normalizeDraftString(draft.event_detail) || null,
      event_regular_price_label: regularPriceLabel,
      event_sale_price_label: salePriceLabel,
      event_price_visible: Boolean(normalizeDraftBoolean(draft.event_price_visible) && hasEventPriceData),
      start_date: normalizeDraftDate(draft.start_date),
      end_date: normalizeDraftDate(draft.end_date),
      link_url: normalizeDraftString(draft.link_url) || null,
      visible: normalizeDraftBoolean(draft.visible),
      sort_order: normalizeDraftNumber(draft.sort_order),
    };

    if (id) {
      if (!existingById.has(id)) redirectToTabEditWithError(menuId, "events", "저장할 이벤트를 찾을 수 없어요.");
      const payload: MenuEventUpdate = { ...payloadInput, updated_at: new Date().toISOString() };
      const { error } = await supabase.from("menu_events").update(payload).eq("id", id).eq("menu_site_id", menuId);
      if (error) redirectToTabEditWithError(menuId, "events", `이벤트 저장에 실패했어요: ${error.message}`);
    } else {
      const payload: MenuEventInsert = { menu_site_id: menuId, ...payloadInput };
      const { error } = await supabase.from("menu_events").insert(payload);
      if (error) redirectToTabEditWithError(menuId, "events", `이벤트 추가에 실패했어요: ${error.message}`);
    }
  }
}

export async function updateAboutAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const hasRestaurantAddressField = formData.has("restaurant_address");
  const hasRestaurantPhoneField = formData.has("restaurant_phone");
  const hasOpeningHoursField = formData.has("opening_hours");
  const hasAboutDescriptionField = formData.has("about_description");
  const hasMapUrlField = formData.has("map_url");
  const restaurantAddress = hasRestaurantAddressField ? getNullableString(formData, "restaurant_address") : null;
  const restaurantPhone = hasRestaurantPhoneField ? getNullableString(formData, "restaurant_phone") : null;
  const openingHours = hasOpeningHoursField ? getNullableString(formData, "opening_hours") : null;
  const aboutDescription = hasAboutDescriptionField ? getNullableString(formData, "about_description") : null;
  const mapUrl = hasMapUrlField ? getNullableString(formData, "map_url") : null;
  const hasBrandDescriptionField = formData.has("brand_description");
  const brandDescription = hasBrandDescriptionField ? getNullableString(formData, "brand_description") : menuSite.brand_description;
  const templateContentLimits = getTemplateContentLimits(menuSite.template_key, menuSite.settings);

  if (hasRestaurantAddressField) {
    validateRequiredText(menuId, restaurantAddress ?? "", "주소", MENU_FIELD_LIMITS.menuSites.restaurantAddress, "about");
  }
  if (hasRestaurantPhoneField) {
    validateRequiredPhone(menuId, restaurantPhone, "전화번호", "about");
  }
  if (hasOpeningHoursField) {
    validateRequiredText(menuId, openingHours ?? "", "영업시간", MENU_FIELD_LIMITS.menuSites.openingHours, "about");
  }
  if (hasAboutDescriptionField) {
    validateRequiredText(menuId, aboutDescription ?? "", "소개 문구", MENU_FIELD_LIMITS.menuSites.aboutDescription, "about");
  }
  if (hasMapUrlField) {
    validateOptionalText(menuId, mapUrl, "지도 URL", MENU_FIELD_LIMITS.menuSites.mapUrl, "about");
  }
  if (hasBrandDescriptionField) {
    validateOptionalText(menuId, brandDescription, "매장 설명", templateContentLimits.brandDescription, "about");
  }

  if (hasRestaurantAddressField || hasRestaurantPhoneField || hasOpeningHoursField || hasMapUrlField || hasAboutDescriptionField || hasBrandDescriptionField) {
    const siteUpdate: MenuSiteUpdate = { updated_at: new Date().toISOString() };
    if (hasRestaurantAddressField) siteUpdate.restaurant_address = restaurantAddress;
    if (hasRestaurantPhoneField) siteUpdate.restaurant_phone = restaurantPhone;
    if (hasOpeningHoursField) siteUpdate.opening_hours = openingHours;
    if (hasMapUrlField) siteUpdate.map_url = mapUrl;
    if (hasAboutDescriptionField) siteUpdate.about_description = aboutDescription;
    if (hasBrandDescriptionField) siteUpdate.brand_description = brandDescription;

    const { error } = await supabase
      .from("menu_sites")
      .update(siteUpdate)
      .eq("id", menuId);

    if (error) redirectToTabEditWithError(menuId, "about", `소개 정보 저장에 실패했어요: ${error.message}`);
  }

  if (getString(formData, "include_social_links") === "on") {
    await syncAboutSocialLinks(supabase, menuId, parseDraftArray<AboutSocialLinkDraft>(formData, "about_social_links_draft"));
  }

  if (getString(formData, "include_chefs") === "on") {
    await syncAboutChefs(supabase, menuId, parseDraftArray<AboutChefDraft>(formData, "about_chefs_draft"));
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "about", "소개 내용이 저장됐어요.");
}

export async function updateEventsAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);

  if (getString(formData, "include_events") === "on") {
    await syncEvents(supabase, menuId, parseDraftArray<AboutEventDraft>(formData, "events_draft"));
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "events", "이벤트 내용이 저장됐어요.");
}

export async function updatePublishSettingsAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");
  const status = getString(formData, "status");
  if (status !== "draft" && status !== "published") redirectToTabEditWithError(menuId, "publish", "공개 상태를 선택해 주세요.");
  let slug: string | null;
  let templateKey: string | null;
  try {
    ({ slug, templateKey } = await setMenuPublicationStatus(menuId, status));
  } catch (error) {
    if (error instanceof MenuSiteAccessError && error.code === "AUTH_REQUIRED") redirect(`/sign-in?next=/mypage/menus/${menuId}/edit?tab=publish`);
    redirectToTabEditWithError(menuId, "publish", error instanceof Error ? error.message : "공개 설정을 저장하지 못했어요.");
  }
  revalidateMenuPaths(menuId, slug);
  revalidatePath("/mypage/operations");
  for (const section of ["orders", "calls", "orders/settings", "calls/settings", "tables"]) revalidatePath(`/mypage/menus/${menuId}/${section}`);
  // A Display menu takes no orders or calls, so its notice says nothing about them (2026-12-14).
  const notice = templateKey === "display_menu_a"
    ? (status === "draft" ? "비공개로 바꿨어요. 이제 손님 화면에 보이지 않아요." : "공개 설정을 저장했어요.")
    : (status === "draft" ? "비공개로 변경하고 주문·호출을 OFF로 저장했어요. 기존 접수 내역은 유지돼요." : "공개 설정이 저장됐어요. 주문·호출은 매장 운영에서 직접 켜 주세요.");
  redirectToTabEdit(menuId, "publish", notice);
}

export async function createMenuPageAction(formData: FormData) {
  const menuId = getString(formData, "menuId");

  if (!menuId) {
    redirect("/mypage?error=missing-menu-id");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertCanManageMenuPages(supabase, menuId, menuSite.template_key);
  const title = getString(formData, "menu_page_title");
  const description = getNullableString(formData, "menu_page_description");

  validateRequiredText(menuId, title, "페이지 이름", MENU_FIELD_LIMITS.menuPages.title);
  validateOptionalText(menuId, description, "페이지 설명", MENU_FIELD_LIMITS.menuPages.description);

  const { count: pageCount, error: pageCountError } = await supabase
    .from("menu_pages")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuId);

  if (pageCountError) {
    redirectToMenuEditWithError(menuId, `메뉴 페이지 개수 확인에 실패했어요: ${pageCountError.message}`);
  }

  if ((pageCount ?? 0) >= MENU_LIMITS.maxPagesPerSite) {
    redirectToMenuEditWithError(menuId, `메뉴 페이지는 최대 ${MENU_LIMITS.maxPagesPerSite}개까지 추가할 수 있어요.`);
  }

  const { data: existingPages, error: existingPagesError } = await supabase
    .from("menu_pages")
    .select("id, sort_order")
    .eq("menu_site_id", menuId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (existingPagesError) {
    redirectToMenuEditWithError(menuId, `메뉴 페이지 정렬 확인에 실패했어요: ${existingPagesError.message}`);
  }

  const pageReorderResults = await Promise.all(
    (existingPages ?? []).map((page, index) =>
      supabase
        .from("menu_pages")
        .update({ sort_order: index + 1, updated_at: new Date().toISOString() })
        .eq("id", page.id)
        .eq("menu_site_id", menuId)
    )
  );
  const pageReorderError = pageReorderResults.find((result) => result.error)?.error;

  if (pageReorderError) {
    redirectToMenuEditWithError(menuId, `메뉴 페이지 정렬 저장에 실패했어요: ${pageReorderError.message}`);
  }

  const payload: MenuPageInsert = {
    menu_site_id: menuId,
    title,
    description,
    description_visible: Boolean(description && getBoolean(formData, "menu_page_description_visible")),
    visible: true,
    sort_order: 0,
  };

  const { error } = await supabase.from("menu_pages").insert(payload);

  if (error) {
    redirectToMenuEditWithError(menuId, `메뉴 페이지 추가에 실패했어요: ${error.message}`);
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "메뉴 페이지가 추가됐어요.");
}

export async function updateMenuPageAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const menuPageId = getString(formData, "menuPageId");

  if (!menuId || !menuPageId) {
    redirect("/mypage?error=missing-menu-page-id");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertCanManageMenuPages(supabase, menuId, menuSite.template_key);
  await assertMenuPageBelongsToMenuSite(supabase, menuId, menuPageId);

  const title = getString(formData, "menu_page_title");
  const description = getNullableString(formData, "menu_page_description");

  validateRequiredText(menuId, title, "페이지 이름", MENU_FIELD_LIMITS.menuPages.title);
  validateOptionalText(menuId, description, "페이지 설명", MENU_FIELD_LIMITS.menuPages.description);

  const payload: MenuPageUpdate = {
    title,
    description,
    description_visible: Boolean(description && getBoolean(formData, "menu_page_description_visible")),
    visible: true,
    sort_order: getNumber(formData, "menu_page_sort_order"),
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from("menu_pages")
    .update(payload)
    .eq("id", menuPageId)
    .eq("menu_site_id", menuId);

  if (error) {
    redirectToMenuEditWithError(menuId, `메뉴 페이지 저장에 실패했어요: ${error.message}`);
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "메뉴 페이지가 저장됐어요.");
}

export async function reorderMenuPagesAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const orderedIds = getOrderedIds(formData);

  if (!menuId || orderedIds.length === 0) {
    redirectToMenuEditWithError(menuId, "페이지 순서를 저장할 항목이 없어요.");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertCanManageMenuPages(supabase, menuId, menuSite.template_key);
  const { data: pages, error: pagesError } = await supabase.from("menu_pages").select("id").eq("menu_site_id", menuId);

  if (pagesError) {
    redirectToMenuEditWithError(menuId, `페이지 순서 확인에 실패했어요: ${pagesError.message}`);
  }

  const pageIds = new Set((pages ?? []).map((page) => page.id));
  const canSaveOrder = orderedIds.length === pageIds.size && orderedIds.every((id) => pageIds.has(id));

  if (!canSaveOrder) {
    redirectToMenuEditWithError(menuId, "현재 페이지 목록과 순서 정보가 일치하지 않아요. 새로고침 후 다시 시도해 주세요.");
  }

  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase.from("menu_pages").update({ sort_order: index, updated_at: new Date().toISOString() }).eq("id", id).eq("menu_site_id", menuId)
    )
  );
  const error = results.find((result) => result.error)?.error;

  if (error) {
    redirectToMenuEditWithError(menuId, `페이지 순서 저장에 실패했어요: ${error.message}`);
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "페이지 순서가 저장됐어요.");
}

export async function copyMenuPageAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const menuPageId = getString(formData, "menuPageId");

  if (!menuId || !menuPageId) {
    redirect("/mypage?error=missing-menu-page-id");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertCanManageMenuPages(supabase, menuId, menuSite.template_key);
  await assertMenuPageBelongsToMenuSite(supabase, menuId, menuPageId);
  const maxPriceOptionsPerItem = getMaxPriceOptionsPerItem(getTemplateCapabilities(menuSite.template_key));

  const { count: pageCount, error: pageCountError } = await supabase
    .from("menu_pages")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuId);

  if (pageCountError) {
    redirectToMenuEditWithError(menuId, `메뉴 페이지 개수 확인에 실패했어요: ${pageCountError.message}`);
  }

  if ((pageCount ?? 0) >= MENU_LIMITS.maxPagesPerSite) {
    redirectToMenuEditWithError(menuId, `메뉴 페이지는 최대 ${MENU_LIMITS.maxPagesPerSite}개까지 추가할 수 있어요.`);
  }

  const { data: sourcePage, error: sourcePageError } = await supabase
    .from("menu_pages")
    .select("id, title, description, description_visible, display_settings, legacy_section_key, visible")
    .eq("id", menuPageId)
    .eq("menu_site_id", menuId)
    .maybeSingle();

  if (sourcePageError || !sourcePage) {
    redirectToMenuEditWithError(menuId, sourcePageError ? `복사할 메뉴 페이지 확인에 실패했어요: ${sourcePageError.message}` : "복사할 메뉴 페이지를 찾을 수 없어요.");
  }

  const nextSortOrder = pageCount ?? 0;
  const copiedPageTitle = `${sourcePage.title || `메뉴 페이지 ${nextSortOrder}`} 복사본`;
  const sourceDisplaySettings = normalizeMenuPageDisplaySettings(sourcePage.display_settings);
  const sourcePageIsPromotion = isPromotionDisplayPage(sourceDisplaySettings);

  if (sourcePageIsPromotion) {
    const { count: promotionPageCount, error: promotionPageCountError } = await supabase
      .from("menu_pages")
      .select("id", { count: "exact", head: true })
      .eq("menu_site_id", menuId)
      .contains("display_settings", { pageType: "promotion" });

    if (promotionPageCountError) {
      redirectToMenuEditWithError(menuId, `프로모션 페이지 개수 확인에 실패했어요: ${promotionPageCountError.message}`);
    }

    if ((promotionPageCount ?? 0) >= MENU_LIMITS.maxPromotionPagesPerSite) {
      redirectToMenuEditWithError(menuId, `프로모션 페이지는 최대 ${MENU_LIMITS.maxPromotionPagesPerSite}개까지 추가할 수 있어요.`);
    }
  }

  const pagePayload: MenuPageInsert = {
    menu_site_id: menuId,
    title: copiedPageTitle,
    description: sourcePage.description,
    description_visible: sourcePage.description_visible,
    display_settings: serializeMenuPageDisplaySettings(sourceDisplaySettings),
    legacy_section_key: sourcePage.legacy_section_key,
    visible: sourcePage.visible ?? true,
    sort_order: nextSortOrder,
  };

  const { data: copiedPage, error: copiedPageError } = await supabase.from("menu_pages").insert(pagePayload).select("id").single();

  if (copiedPageError || !copiedPage) {
    redirectToMenuEditWithError(menuId, copiedPageError ? `메뉴 페이지 복사에 실패했어요: ${copiedPageError.message}` : "메뉴 페이지 복사에 실패했어요.");
  }

  if (sourcePageIsPromotion) {
    revalidateMenuPaths(menuId, menuSite.slug);
    redirectToMenuEdit(menuId, "프로모션 페이지가 복사됐어요.");
  }

  const { data: sourceCategories, error: categoriesError } = await supabase
    .from("menu_categories")
    .select("id, name, description, description_visible, section_key, visible, sort_order")
    .eq("menu_site_id", menuId)
    .eq("menu_page_id", menuPageId)
    .order("sort_order", { ascending: true });

  if (categoriesError) {
    redirectToMenuEditWithError(menuId, `페이지 복사 중 메뉴 그룹 확인에 실패했어요: ${categoriesError.message}`);
  }

  const categoryIdBySourceId = new Map<string, string>();
  const sourceCategoryIds = (sourceCategories ?? []).map((category) => category.id);

  if (sourceCategories?.length) {
    const categoryPayloads: MenuCategoryInsert[] = sourceCategories.map((category) => ({
      menu_site_id: menuId,
      menu_page_id: copiedPage.id,
      name: category.name,
      description: category.description,
      description_visible: category.description_visible,
      section_key: category.section_key,
      visible: category.visible,
      sort_order: category.sort_order,
    }));

    const { data: copiedCategories, error: copiedCategoriesError } = await supabase
      .from("menu_categories")
      .insert(categoryPayloads)
      .select("id, name, sort_order");

    if (copiedCategoriesError) {
      redirectToMenuEditWithError(menuId, `페이지 복사 중 메뉴 그룹 생성에 실패했어요: ${copiedCategoriesError.message}`);
    }

    const copiedCategoryQueue = [...(copiedCategories ?? [])].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, "ko"));
    sourceCategories.forEach((category, index) => {
      const copiedCategory = copiedCategoryQueue[index];
      if (copiedCategory) categoryIdBySourceId.set(category.id, copiedCategory.id);
    });
  }

  const menuItemCopySelect =
    "id, category_id, name, set_name, description, price, price_label, price_visible, portion_label, portion_visible, image_url, image_path, badge_label, badge_type, recommended, origin_info, is_best, is_sold_out, traits_visible, visible, sort_order";
  const legacyMenuItemCopySelect =
    "id, category_id, name, set_name, description, price, price_label, price_visible, portion_label, portion_visible, image_url, image_path, badge_type, recommended, origin_info, is_best, is_sold_out, traits_visible, visible, sort_order";

  let { data: sourceItems, error: itemsError } = sourceCategoryIds.length
    ? await supabase
        .from("menu_items")
        .select(menuItemCopySelect)
        .eq("menu_site_id", menuId)
        .in("category_id", sourceCategoryIds)
        .order("sort_order", { ascending: true })
    : { data: [], error: null };

  if (itemsError && itemsError.message.toLowerCase().includes("badge_label")) {
    const fallbackResult = await supabase
      .from("menu_items")
      .select(legacyMenuItemCopySelect)
      .eq("menu_site_id", menuId)
      .in("category_id", sourceCategoryIds)
      .order("sort_order", { ascending: true });

    sourceItems = (fallbackResult.data ?? []).map((item) => ({ ...item, badge_label: null }));
    itemsError = fallbackResult.error;
  }

  if (itemsError) {
    redirectToMenuEditWithError(menuId, `페이지 복사 중 메뉴 아이템 확인에 실패했어요: ${itemsError.message}`);
  }

  const itemIdBySourceId = new Map<string, string>();
  const sourceItemIds = (sourceItems ?? []).map((item) => item.id);

  if (sourceItems?.length) {
    const itemPayloads: MenuItemInsert[] = sourceItems.map((item) => {
      const itemWithOptionalBadgeLabel = item as typeof item & { badge_label?: string | null };

      return {
        menu_site_id: menuId,
        category_id: item.category_id ? (categoryIdBySourceId.get(item.category_id) ?? null) : null,
        name: item.name,
        set_name: item.set_name,
        description: item.description,
        price: item.price,
        price_label: item.price_label,
        price_visible: item.price_visible,
        portion_label: item.portion_label,
        portion_visible: item.portion_visible,
        image_url: item.image_url,
        image_path: item.image_path,
        badge_label: itemWithOptionalBadgeLabel.badge_label ?? null,
        badge_type: item.badge_type,
        recommended: item.recommended,
        origin_info: item.origin_info,
        is_best: item.is_best,
        is_sold_out: false,
        traits_visible: item.traits_visible,
        visible: item.visible,
        sort_order: item.sort_order,
      };
    });

    let { data: copiedItems, error: copiedItemsError } = await supabase
      .from("menu_items")
      .insert(itemPayloads)
      .select("id, name, category_id, sort_order");

    if (
      copiedItemsError &&
      (copiedItemsError.message.toLowerCase().includes("badge_label") ||
        copiedItemsError.message.toLowerCase().includes("could not find") ||
        copiedItemsError.code === "42703")
    ) {
      const fallbackItemPayloads = itemPayloads.map((itemPayload) => {
        const fallbackPayload = { ...itemPayload };
        delete fallbackPayload.badge_label;
        return fallbackPayload;
      });
      const fallbackResult = await supabase.from("menu_items").insert(fallbackItemPayloads).select("id, name, category_id, sort_order");
      copiedItems = fallbackResult.data;
      copiedItemsError = fallbackResult.error;
    }

    if (copiedItemsError) {
      redirectToMenuEditWithError(menuId, `페이지 복사 중 메뉴 아이템 생성에 실패했어요: ${copiedItemsError.message}`);
    }

    const copiedItemsByCategory = new Map<string, NonNullable<typeof copiedItems>>();
    for (const item of copiedItems ?? []) {
      const key = item.category_id ?? "";
      const values = copiedItemsByCategory.get(key) ?? [];
      values.push(item);
      copiedItemsByCategory.set(key, values);
    }

    for (const values of copiedItemsByCategory.values()) {
      values.sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, "ko"));
    }

    const sourceItemsForGrouping = [...(sourceItems ?? [])];
    const sourceItemsByCategory = new Map<string, typeof sourceItemsForGrouping>();
    for (const item of sourceItemsForGrouping) {
      const key = item.category_id ?? "";
      const values = sourceItemsByCategory.get(key);
      if (values) {
        values.push(item);
      } else {
        sourceItemsByCategory.set(key, [item]);
      }
    }

    for (const [sourceCategoryId, values] of sourceItemsByCategory) {
      values.sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, "ko"));
      const copiedCategoryId = sourceCategoryId ? (categoryIdBySourceId.get(sourceCategoryId) ?? "") : "";
      const copiedValues = copiedItemsByCategory.get(copiedCategoryId) ?? [];
      values.forEach((item, index) => {
        const copiedItem = copiedValues[index];
        if (copiedItem) itemIdBySourceId.set(item.id, copiedItem.id);
      });
    }
  }

  if (sourceItemIds.length > 0) {
    const { data: sourcePriceOptions, error: priceOptionsError } = await supabase
      .from("menu_item_price_options")
      .select("menu_item_id, label, price, price_label, visible, sort_order")
      .eq("menu_site_id", menuId)
      .in("menu_item_id", sourceItemIds)
      .order("sort_order", { ascending: true });

    if (
      priceOptionsError &&
      !priceOptionsError.message.toLowerCase().includes("menu_item_price_options") &&
      !priceOptionsError.message.toLowerCase().includes("does not exist") &&
      priceOptionsError.code !== "42P01"
    ) {
      redirectToMenuEditWithError(menuId, `페이지 복사 중 가격 옵션 확인에 실패했어요: ${priceOptionsError.message}`);
    }

    const copiedPriceOptionCountsBySourceItemId = new Map<string, number>();
    const priceOptionPayloads: MenuItemPriceOptionInsert[] = (sourcePriceOptions ?? []).flatMap((option) => {
      const copiedItemId = itemIdBySourceId.get(option.menu_item_id);
      if (!copiedItemId) return [];
      const copiedOptionCount = copiedPriceOptionCountsBySourceItemId.get(option.menu_item_id) ?? 0;
      if (copiedOptionCount >= maxPriceOptionsPerItem) return [];
      copiedPriceOptionCountsBySourceItemId.set(option.menu_item_id, copiedOptionCount + 1);

      return {
        menu_site_id: menuId,
        menu_item_id: copiedItemId,
        label: option.label,
        price: option.price,
        price_label: option.price_label,
        visible: option.visible,
        sort_order: option.sort_order,
      };
    });

    if (priceOptionPayloads.length > 0) {
      const { error: copyPriceOptionsError } = await supabase.from("menu_item_price_options").insert(priceOptionPayloads);
      if (copyPriceOptionsError) {
        redirectToMenuEditWithError(menuId, `페이지 복사 중 가격 옵션 생성에 실패했어요: ${copyPriceOptionsError.message}`);
      }
    }

    const { data: sourceTraits, error: traitsError } = await supabase
      .from("menu_item_traits")
      .select("menu_item_id, label, value, max_value, visible, sort_order")
      .eq("menu_site_id", menuId)
      .in("menu_item_id", sourceItemIds);

    if (
      traitsError &&
      !traitsError.message.toLowerCase().includes("menu_item_traits") &&
      !traitsError.message.toLowerCase().includes("does not exist") &&
      traitsError.code !== "42P01"
    ) {
      redirectToMenuEditWithError(menuId, `페이지 복사 중 메뉴 특성 확인에 실패했어요: ${traitsError.message}`);
    }

    const traitPayloads: MenuItemTraitInsert[] = (sourceTraits ?? []).flatMap((trait) => {
      const copiedItemId = itemIdBySourceId.get(trait.menu_item_id);
      if (!copiedItemId) return [];
      return {
        menu_site_id: menuId,
        menu_item_id: copiedItemId,
        label: trait.label,
        value: trait.value,
        max_value: trait.max_value,
        visible: trait.visible,
        sort_order: trait.sort_order,
      };
    });

    if (traitPayloads.length > 0) {
      const { error: copyTraitsError } = await supabase.from("menu_item_traits").insert(traitPayloads);
      if (copyTraitsError) {
        redirectToMenuEditWithError(menuId, `페이지 복사 중 메뉴 특성 생성에 실패했어요: ${copyTraitsError.message}`);
      }
    }
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "메뉴 페이지가 복사됐어요.");
}

export async function deleteMenuPageAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const menuPageId = getString(formData, "menuPageId");

  if (!menuId || !menuPageId) {
    redirect("/mypage?error=missing-menu-page-id");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertCanManageMenuPages(supabase, menuId, menuSite.template_key);
  await assertMenuPageBelongsToMenuSite(supabase, menuId, menuPageId);

  const { count: pageCount, error: pageCountError } = await supabase
    .from("menu_pages")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuId);

  if (pageCountError) {
    redirectToMenuEditWithError(menuId, `메뉴 페이지 개수 확인에 실패했어요: ${pageCountError.message}`);
  }

  if ((pageCount ?? 0) <= 1) {
    redirectToMenuEditWithError(menuId, "최소 1개의 메뉴 페이지는 필요해요.");
  }

  const { data: pageCategories, error: categoriesError } = await supabase
    .from("menu_categories")
    .select("id")
    .eq("menu_site_id", menuId)
    .eq("menu_page_id", menuPageId);

  if (categoriesError) {
    redirectToMenuEditWithError(menuId, `하위 메뉴 그룹 확인에 실패했어요: ${categoriesError.message}`);
  }

  const categoryIds = (pageCategories ?? []).map((category) => category.id);
  const { data: pageItems, error: itemsError } = categoryIds.length
    ? await supabase.from("menu_items").select("id").eq("menu_site_id", menuId).in("category_id", categoryIds)
    : { data: [], error: null };

  if (itemsError) {
    redirectToMenuEditWithError(menuId, `하위 메뉴 아이템 확인에 실패했어요: ${itemsError.message}`);
  }

  const itemIds = (pageItems ?? []).map((item) => item.id);

  if (itemIds.length > 0) {
    const { error: priceOptionsError } = await supabase.from("menu_item_price_options").delete().eq("menu_site_id", menuId).in("menu_item_id", itemIds);
    if (
      priceOptionsError &&
      !priceOptionsError.message.toLowerCase().includes("menu_item_price_options") &&
      !priceOptionsError.message.toLowerCase().includes("does not exist") &&
      priceOptionsError.code !== "42P01"
    ) {
      redirectToMenuEditWithError(menuId, `가격 옵션 삭제에 실패했어요: ${priceOptionsError.message}`);
    }

    const { error: traitsError } = await supabase.from("menu_item_traits").delete().eq("menu_site_id", menuId).in("menu_item_id", itemIds);
    if (
      traitsError &&
      !traitsError.message.toLowerCase().includes("menu_item_traits") &&
      !traitsError.message.toLowerCase().includes("does not exist") &&
      traitsError.code !== "42P01"
    ) {
      redirectToMenuEditWithError(menuId, `메뉴 특성 삭제에 실패했어요: ${traitsError.message}`);
    }

    const { error: itemsDeleteError } = await supabase.from("menu_items").delete().eq("menu_site_id", menuId).in("id", itemIds);
    if (itemsDeleteError) {
      redirectToMenuEditWithError(menuId, `메뉴 아이템 삭제에 실패했어요: ${itemsDeleteError.message}`);
    }
  }

  if (categoryIds.length > 0) {
    const { error: categoriesDeleteError } = await supabase.from("menu_categories").delete().eq("menu_site_id", menuId).in("id", categoryIds);
    if (categoriesDeleteError) {
      redirectToMenuEditWithError(menuId, `메뉴 그룹 삭제에 실패했어요: ${categoriesDeleteError.message}`);
    }
  }

  const { error } = await supabase.from("menu_pages").delete().eq("id", menuPageId).eq("menu_site_id", menuId);

  if (error) {
    redirectToMenuEditWithError(menuId, `메뉴 페이지 삭제에 실패했어요: ${error.message}`);
  }

  const featuredItemId = getJsonObject(menuSite.page_settings).featured_item_id;
  if (typeof featuredItemId === "string" && itemIds.includes(featuredItemId)) {
    const nextPageSettings = {
      ...getJsonObject(menuSite.page_settings),
      featured_item_enabled: false,
      featured_item_id: null,
    };
    await supabase.from("menu_sites").update({ page_settings: nextPageSettings, updated_at: new Date().toISOString() }).eq("id", menuId);
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "메뉴 페이지가 삭제됐어요.");
}

export async function createCategoryAction(formData: FormData) {
  const menuId = getString(formData, "menuId");

  if (!menuId) {
    redirect("/mypage?error=missing-menu-id");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const templateCapabilities = getTemplateCapabilities(menuSite.template_key);
  const name = getString(formData, "category_name");
  const description = templateCapabilities.categoryDescription ? getNullableString(formData, "category_description") : null;
  const menuPageId = getString(formData, "category_menu_page_id");

  validateRequiredText(menuId, name, "메뉴 카테고리 이름", MENU_FIELD_LIMITS.menuCategories.name);
  if (templateCapabilities.categoryDescription) {
    validateOptionalText(menuId, description, "메뉴 카테고리 설명", MENU_FIELD_LIMITS.menuCategories.description);
  }

  if (!menuPageId) {
    redirectToMenuEditWithError(menuId, "메뉴 카테고리를 추가할 메뉴 페이지를 선택해 주세요.");
  }

  const menuPage = await assertMenuPageBelongsToMenuSite(supabase, menuId, menuPageId);

  const { count: categoryCount, error: categoryCountError } = await supabase
    .from("menu_categories")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuId)
    .eq("menu_page_id", menuPageId);

  if (categoryCountError) {
    redirectToMenuEditWithError(menuId, `메뉴 카테고리 개수 확인에 실패했어요: ${categoryCountError.message}`);
  }

  if ((categoryCount ?? 0) >= MENU_LIMITS.maxCategoriesPerPage) {
    redirectToMenuEditWithError(menuId, `이 페이지에는 메뉴 카테고리를 최대 ${MENU_LIMITS.maxCategoriesPerPage}개까지 추가할 수 있어요.`);
  }

  const { data: existingCategories, error: existingCategoriesError } = await supabase
    .from("menu_categories")
    .select("id, sort_order")
    .eq("menu_site_id", menuId)
    .eq("menu_page_id", menuPageId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (existingCategoriesError) {
    redirectToMenuEditWithError(menuId, `메뉴 카테고리 정렬 확인에 실패했어요: ${existingCategoriesError.message}`);
  }

  const categoryReorderResults = await Promise.all(
    (existingCategories ?? []).map((category, index) =>
      supabase
        .from("menu_categories")
        .update({ sort_order: index + 1, updated_at: new Date().toISOString() })
        .eq("id", category.id)
        .eq("menu_site_id", menuId)
    )
  );
  const categoryReorderError = categoryReorderResults.find((result) => result.error)?.error;

  if (categoryReorderError) {
    redirectToMenuEditWithError(menuId, `메뉴 카테고리 정렬 저장에 실패했어요: ${categoryReorderError.message}`);
  }

  const payload: MenuCategoryInsert = {
    menu_site_id: menuId,
    menu_page_id: menuPageId,
    name,
    description,
    description_visible: Boolean(description && getBoolean(formData, "category_description_visible")),
    section_key: getMenuPageSectionKey(menuPage.legacy_section_key),
    sort_order: 0,
    visible: getBoolean(formData, "category_visible"),
  };

  const { error } = await supabase.from("menu_categories").insert(payload);

  if (error) {
    redirectToMenuEditWithError(menuId, `메뉴 카테고리 추가에 실패했어요: ${error.message}`);
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "메뉴 카테고리가 추가됐어요.");
}

export async function updateCategoryAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const categoryId = getString(formData, "categoryId");

  if (!menuId || !categoryId) {
    redirect("/mypage?error=missing-category-id");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const templateCapabilities = getTemplateCapabilities(menuSite.template_key);
  await assertCategoryBelongsToMenuSite(supabase, menuId, categoryId);
  const name = getString(formData, "category_name");
  const description = templateCapabilities.categoryDescription ? getNullableString(formData, "category_description") : null;
  const menuPageId = getString(formData, "category_menu_page_id");

  validateRequiredText(menuId, name, "메뉴 카테고리 이름", MENU_FIELD_LIMITS.menuCategories.name);
  if (templateCapabilities.categoryDescription) {
    validateOptionalText(menuId, description, "메뉴 카테고리 설명", MENU_FIELD_LIMITS.menuCategories.description);
  }

  if (!menuPageId) {
    redirectToMenuEditWithError(menuId, "메뉴 카테고리가 속할 메뉴 페이지를 선택해 주세요.");
  }

  const menuPage = await assertMenuPageBelongsToMenuSite(supabase, menuId, menuPageId);

  const payload: MenuCategoryUpdate = {
    menu_page_id: menuPageId,
    name,
    ...(templateCapabilities.categoryDescription
      ? {
          description,
          description_visible: Boolean(description && getBoolean(formData, "category_description_visible")),
        }
      : {}),
    section_key: getMenuPageSectionKey(menuPage.legacy_section_key),
    sort_order: getNumber(formData, "category_sort_order"),
    visible: getBoolean(formData, "category_visible"),
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from("menu_categories")
    .update(payload)
    .eq("id", categoryId)
    .eq("menu_site_id", menuId);

  if (error) {
    redirectToMenuEditWithError(menuId, `메뉴 카테고리 저장에 실패했어요: ${error.message}`);
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "메뉴 카테고리가 저장됐어요.");
}

export async function reorderCategoriesAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const menuPageId = getString(formData, "menuPageId");
  const orderedIds = getOrderedIds(formData);

  if (!menuId || !menuPageId || orderedIds.length === 0) {
    redirectToMenuEditWithError(menuId, "카테고리 순서를 저장할 항목이 없어요.");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertMenuPageBelongsToMenuSite(supabase, menuId, menuPageId);
  const { data: currentCategories, error: categoriesError } = await supabase
    .from("menu_categories")
    .select("id")
    .eq("menu_site_id", menuId)
    .eq("menu_page_id", menuPageId);

  if (categoriesError) {
    redirectToMenuEditWithError(menuId, `카테고리 순서 확인에 실패했어요: ${categoriesError.message}`);
  }

  const categoryIds = new Set((currentCategories ?? []).map((category) => category.id));
  const canSaveOrder = orderedIds.length === categoryIds.size && orderedIds.every((id) => categoryIds.has(id));

  if (!canSaveOrder) {
    redirectToMenuEditWithError(menuId, "현재 카테고리 목록과 순서 정보가 일치하지 않아요. 새로고침 후 다시 시도해 주세요.");
  }

  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase.from("menu_categories").update({ sort_order: index, updated_at: new Date().toISOString() }).eq("id", id).eq("menu_site_id", menuId)
    )
  );
  const error = results.find((result) => result.error)?.error;

  if (error) {
    redirectToMenuEditWithError(menuId, `카테고리 순서 저장에 실패했어요: ${error.message}`);
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "카테고리 순서가 저장됐어요.");
}

export async function deleteCategoryAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const categoryId = getString(formData, "categoryId");

  if (!menuId || !categoryId) {
    redirect("/mypage?error=missing-category-id");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertCategoryBelongsToMenuSite(supabase, menuId, categoryId);

  const { count, error: countError } = await supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuId)
    .eq("category_id", categoryId);

  if (countError) {
    redirectToMenuEditWithError(menuId, `하위 아이템 확인에 실패했어요: ${countError.message}`);
  }

  if ((count ?? 0) > 0) {
    const { error: hideError } = await supabase
      .from("menu_categories")
      .update({ visible: false, updated_at: new Date().toISOString() })
      .eq("id", categoryId)
      .eq("menu_site_id", menuId);

    if (hideError) {
      redirectToMenuEditWithError(menuId, `메뉴 카테고리 숨김 처리에 실패했어요: ${hideError.message}`);
    }

    revalidateMenuPaths(menuId, menuSite.slug);
    redirectToMenuEdit(menuId, "하위 아이템이 있어 삭제하지 않고 메뉴판 표시를 껐어요.");
  }

  const { error } = await supabase
    .from("menu_categories")
    .delete()
    .eq("id", categoryId)
    .eq("menu_site_id", menuId);

  if (error) {
    redirectToMenuEditWithError(menuId, `메뉴 카테고리 삭제에 실패했어요: ${error.message}`);
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "메뉴 카테고리가 삭제됐어요.");
}

export async function createMenuItemAction(formData: FormData) {
  const menuId = getString(formData, "menuId");

  if (!menuId) {
    redirect("/mypage?error=missing-menu-id");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const templateCapabilities = getTemplateCapabilities(menuSite.template_key);
  const maxPriceOptionsPerItem = getMaxPriceOptionsPerItem(templateCapabilities);
  const name = getString(formData, "item_name");
  const priceLabel = getNullableString(formData, "item_price_label");
  const hasPriceNoteField = formData.has("item_price_note");
  const priceNote = hasPriceNoteField ? getNullableString(formData, "item_price_note") : null;
  const portionLabel = templateCapabilities.itemPortionLabel ? getNullableString(formData, "item_portion_label") : null;
  const description = templateCapabilities.itemDescription ? getNullableString(formData, "item_description") : null;
  const priceMode = getString(formData, "item_price_mode") === "options" ? "options" : "single";

  validateRequiredText(menuId, name, "아이템 이름", MENU_FIELD_LIMITS.menuItems.name);
  validateOptionalText(menuId, priceLabel, "가격 표시 문구", MENU_FIELD_LIMITS.menuItems.priceLabel);
  if (hasPriceNoteField) {
    validateOptionalText(menuId, priceNote, "가격 안내 문구", MENU_FIELD_LIMITS.menuItems.priceNote);
  }
  if (templateCapabilities.itemPortionLabel) {
    validateOptionalText(menuId, portionLabel, "제공량", MENU_FIELD_LIMITS.menuItems.portionLabel);
  }
  if (templateCapabilities.itemDescription) {
    validateOptionalText(menuId, description, "아이템 설명", MENU_FIELD_LIMITS.menuItems.description);
  }
  validateOptionalText(menuId, getNullableString(formData, "item_origin_info"), "원산지 정보", MENU_FIELD_LIMITS.menuItems.originInfo);

  const price = getOptionalNumber(formData, "item_price");
  const newPriceOptions = getNewMenuItemPriceOptions(menuId, formData, maxPriceOptionsPerItem);

  if (priceMode === "single" && price === undefined) {
    redirectToMenuEditWithError(menuId, "기본 가격을 입력해 주세요.");
  }

  if (priceMode === "options" && newPriceOptions.length < 1) {
    redirectToMenuEditWithError(menuId, "옵션별 가격을 1개 이상 추가해 주세요.");
  }

  const categoryId = getString(formData, "item_category_id");

  if (!categoryId) {
    redirectToMenuEditWithError(menuId, "아이템을 추가할 메뉴 카테고리를 선택해 주세요.");
  }

  const category = await assertCategoryBelongsToMenuSite(supabase, menuId, categoryId);

  const { count: categoryItemCount, error: categoryItemCountError } = await supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuId)
    .eq("category_id", categoryId);

  if (categoryItemCountError) {
    redirectToMenuEditWithError(menuId, `아이템 개수 확인에 실패했어요: ${categoryItemCountError.message}`);
  }

  if ((categoryItemCount ?? 0) >= MENU_LIMITS.maxItemsPerCategory) {
    redirectToMenuEditWithError(menuId, `이 카테고리에는 아이템을 최대 ${MENU_LIMITS.maxItemsPerCategory}개까지 추가할 수 있어요.`);
  }

  const { count: totalItemCount, error: totalItemCountError } = await supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuId);

  if (totalItemCountError) {
    redirectToMenuEditWithError(menuId, `전체 아이템 개수 확인에 실패했어요: ${totalItemCountError.message}`);
  }

  if ((totalItemCount ?? 0) >= MENU_LIMITS.maxItemsPerSite) {
    redirectToMenuEditWithError(menuId, `한 메뉴판에는 아이템을 최대 ${MENU_LIMITS.maxItemsPerSite}개까지 등록할 수 있어요.`);
  }

  const badgeLabel = getMenuItemBadgeLabelFromForm(menuId, formData);
  const badgeType = getLegacyBadgeTypeForLabel(badgeLabel);
  const setName = category?.section_key === "set_menu" ? getNullableString(formData, "item_set_name") : null;
  const traitSlots = getMenuItemTraitSlots(menuId, formData);
  const hasTraitSlotData = traitSlots.some((slot) => slot.label);

  const payload: MenuItemInsert = {
    menu_site_id: menuId,
    category_id: categoryId,
    name,
    set_name: setName,
    description,
    price: priceMode === "single" ? price : undefined,
    price_label: priceMode === "single" ? priceLabel : null,
    ...(hasPriceNoteField ? { price_note: priceNote } : {}),
    price_visible: getBoolean(formData, "item_price_visible"),
    portion_label: portionLabel,
    portion_visible: Boolean(templateCapabilities.itemPortionLabel && getBoolean(formData, "item_portion_visible") && portionLabel),
    badge_label: badgeLabel,
    badge_type: badgeType,
    recommended: Boolean(badgeLabel),
    origin_info: getNullableString(formData, "item_origin_info"),
    is_best: badgeLabel === "BEST",
    is_sold_out: getBoolean(formData, "item_is_sold_out"),
    traits_visible: Boolean(getBoolean(formData, "item_traits_visible") && hasTraitSlotData),
    visible: getBoolean(formData, "item_visible"),
    sort_order: getNumber(formData, "item_sort_order"),
  };

  let { data: createdItem, error } = await supabase.from("menu_items").insert(payload).select("id").single();

  if (isMissingBadgeLabelColumnError(error)) {
    const fallbackPayload = { ...payload };
    delete fallbackPayload.badge_label;
    const fallbackResult = await supabase.from("menu_items").insert(fallbackPayload).select("id").single();
    createdItem = fallbackResult.data;
    error = fallbackResult.error;
  }

  if (error) {
    redirectToMenuEditWithError(menuId, `아이템 추가에 실패했어요: ${error.message}`);
  }

  if (createdItem?.id) {
    await syncMenuItemTraitSlots(supabase, menuId, createdItem.id, traitSlots);

    if (priceMode === "options") {
      const payloads: MenuItemPriceOptionInsert[] = newPriceOptions.map((option) => ({
        menu_site_id: menuId,
        menu_item_id: createdItem.id,
        ...option,
      }));
      const { error: priceOptionsError } = await supabase.from("menu_item_price_options").insert(payloads);

      if (priceOptionsError) {
        revalidateMenuPaths(menuId, menuSite.slug);
        redirectToMenuEditWithError(
          menuId,
          `아이템은 추가되었지만 옵션별 가격 저장에 실패했어요: ${priceOptionsError.message}. 생성된 아이템 카드에서 옵션 가격을 다시 추가해 주세요.`
        );
      }
    }
  }

  await saveBadgeStyleFromMenuItemForm(supabase, menuId, menuSite, formData);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "아이템이 추가됐어요.");
}

export async function updateMenuItemAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const itemId = getString(formData, "itemId");

  if (!menuId || !itemId) {
    redirect("/mypage?error=missing-menu-item-id");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const templateCapabilities = getTemplateCapabilities(menuSite.template_key);
  const maxPriceOptionsPerItem = getMaxPriceOptionsPerItem(templateCapabilities);
  await assertItemBelongsToMenuSite(supabase, menuId, itemId);

  const name = getString(formData, "item_name");
  const priceLabel = getNullableString(formData, "item_price_label");
  const hasPriceNoteField = formData.has("item_price_note");
  const priceNote = hasPriceNoteField ? getNullableString(formData, "item_price_note") : null;
  const portionLabel = templateCapabilities.itemPortionLabel ? getNullableString(formData, "item_portion_label") : null;
  const description = templateCapabilities.itemDescription ? getNullableString(formData, "item_description") : null;
  const priceMode = getString(formData, "item_price_mode") === "options" ? "options" : "single";
  const price = getOptionalNumber(formData, "item_price");

  validateRequiredText(menuId, name, "아이템 이름", MENU_FIELD_LIMITS.menuItems.name);
  validateOptionalText(menuId, priceLabel, "가격 표시 문구", MENU_FIELD_LIMITS.menuItems.priceLabel);
  if (hasPriceNoteField) {
    validateOptionalText(menuId, priceNote, "가격 안내 문구", MENU_FIELD_LIMITS.menuItems.priceNote);
  }
  if (templateCapabilities.itemPortionLabel) {
    validateOptionalText(menuId, portionLabel, "제공량", MENU_FIELD_LIMITS.menuItems.portionLabel);
  }
  if (templateCapabilities.itemDescription) {
    validateOptionalText(menuId, description, "아이템 설명", MENU_FIELD_LIMITS.menuItems.description);
  }
  validateOptionalText(menuId, getNullableString(formData, "item_origin_info"), "원산지 정보", MENU_FIELD_LIMITS.menuItems.originInfo);

  if (priceMode === "single" && price === undefined) {
    redirectToMenuEditWithError(menuId, "기본 가격을 입력해 주세요.");
  }

  if (priceMode === "options") {
    const { count, error: visiblePriceOptionCountError } = await supabase
      .from("menu_item_price_options")
      .select("id", { count: "exact", head: true })
      .eq("menu_site_id", menuId)
      .eq("menu_item_id", itemId)
      .eq("visible", true);

    if (visiblePriceOptionCountError) {
      redirectToMenuEditWithError(menuId, `가격 옵션 확인에 실패했어요: ${visiblePriceOptionCountError.message}`);
    }

    if ((count ?? 0) < 1) {
      redirectToMenuEditWithError(menuId, "옵션별 가격 모드에서는 가격 옵션을 1개 이상 등록하고 표시 상태로 켜주세요.");
    }

    if ((count ?? 0) > maxPriceOptionsPerItem) {
      redirectToMenuEditWithError(menuId, getPriceOptionLimitError(maxPriceOptionsPerItem));
    }
  }

  const categoryId = getString(formData, "item_category_id");

  if (!categoryId) {
    redirectToMenuEditWithError(menuId, "아이템이 속할 메뉴 카테고리를 선택해 주세요.");
  }

  const category = await assertCategoryBelongsToMenuSite(supabase, menuId, categoryId);

  const badgeLabel = getMenuItemBadgeLabelFromForm(menuId, formData);
  const badgeType = getLegacyBadgeTypeForLabel(badgeLabel);
  const setName = category?.section_key === "set_menu" ? getNullableString(formData, "item_set_name") : null;
  const traitSlots = getMenuItemTraitSlots(menuId, formData);
  const hasTraitSlotData = traitSlots.some((slot) => slot.label);

  const payload: MenuItemUpdate = {
    category_id: categoryId,
    name,
    set_name: setName,
    ...(hasPriceNoteField ? { price_note: priceNote } : {}),
    price_visible: getBoolean(formData, "item_price_visible"),
    badge_label: badgeLabel,
    badge_type: badgeType,
    recommended: Boolean(badgeLabel),
    origin_info: getNullableString(formData, "item_origin_info"),
    is_best: badgeLabel === "BEST",
    is_sold_out: getBoolean(formData, "item_is_sold_out"),
    traits_visible: Boolean(getBoolean(formData, "item_traits_visible") && hasTraitSlotData),
    visible: getBoolean(formData, "item_visible"),
    sort_order: getNumber(formData, "item_sort_order"),
    updated_at: new Date().toISOString(),
  };
  if (templateCapabilities.itemDescription) {
    payload.description = description;
  }
  if (templateCapabilities.itemPortionLabel) {
    payload.portion_label = portionLabel;
    payload.portion_visible = Boolean(getBoolean(formData, "item_portion_visible") && portionLabel);
  }

  if (priceMode === "single") {
    payload.price = price;
    payload.price_label = priceLabel;
  }

  let { error } = await supabase
    .from("menu_items")
    .update(payload)
    .eq("id", itemId)
    .eq("menu_site_id", menuId);

  if (isMissingBadgeLabelColumnError(error)) {
    const fallbackPayload = { ...payload };
    delete fallbackPayload.badge_label;
    const fallbackResult = await supabase
      .from("menu_items")
      .update(fallbackPayload)
      .eq("id", itemId)
      .eq("menu_site_id", menuId);
    error = fallbackResult.error;
  }

  if (error) {
    redirectToMenuEditWithError(menuId, `아이템 저장에 실패했어요: ${error.message}`);
  }

  await syncMenuItemTraitSlots(supabase, menuId, itemId, traitSlots);

  if (priceMode === "single") {
    const { error: hidePriceOptionsError } = await supabase
      .from("menu_item_price_options")
      .update({ visible: false, updated_at: new Date().toISOString() })
      .eq("menu_site_id", menuId)
      .eq("menu_item_id", itemId);

    const isMissingPriceOptionsTable =
      hidePriceOptionsError &&
      (hidePriceOptionsError.message.toLowerCase().includes("menu_item_price_options") ||
        hidePriceOptionsError.message.toLowerCase().includes("does not exist") ||
        hidePriceOptionsError.code === "42P01");

    if (hidePriceOptionsError && !isMissingPriceOptionsTable) {
      redirectToMenuEditWithError(menuId, `단일 가격 전환 중 기존 가격 옵션 숨김 처리에 실패했어요: ${hidePriceOptionsError.message}`);
    }
  }

  await saveBadgeStyleFromMenuItemForm(supabase, menuId, menuSite, formData);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "아이템이 저장됐어요.");
}

type MenuManagementBasicPageDraft = {
  id: string;
  isNew?: boolean;
  title: string;
  description?: string;
  descriptionVisible?: boolean;
  displaySettings?: MenuPageDisplaySettings;
  visible?: boolean;
  sortOrder: number;
  layoutColumns?: 1 | 2;
  textAlignment?: "left" | "center";
};

type MenuManagementBasicCategoryDraft = {
  allowCourseOrderRequest?: boolean;
  courseOrderGroups?: unknown;
  id: string;
  isNew?: boolean;
  pageId?: string;
  name: string;
  description?: string;
  descriptionVisible?: boolean;
  visible?: boolean;
  sortOrder: number;
  priceOptionLabels?: string[];
  priceColumns?: {
    id?: string;
    key?: string;
    label?: string;
    visible?: boolean;
    sortOrder?: number;
  }[];
  coursePrice?: string;
  coursePriceLabel?: string;
  coursePriceVisible?: boolean;
  coursePriceDescription?: string;
  coursePriceDescriptionVisible?: boolean;
};

type MenuManagementBasicItemDraft = {
  imageEnabled?: boolean;
  orderCustomization?: MenuOrderCustomization;
  id: string;
  categoryId?: string;
  pageId?: string;
  isNew?: boolean;
  imageUrl?: string | null;
  imagePath?: string | null;
  imageAction?: "keep" | "replace" | "delete";
  name: string;
  setName?: string;
  description: string;
  originInfo?: string;
  price: string;
  priceLabel: string;
  singlePriceInputMode?: "number" | "text";
  priceNote?: string;
  badgeLabel: string;
  visible: boolean;
  sortOrder: number;
  portionLabel?: string;
  priceVisible?: boolean;
  priceMode?: "single" | "options";
  portionVisible?: boolean;
  traitsVisible?: boolean;
  traitDrafts?: MenuItemTraitDraftInput[];
  priceOptions?: {
    id?: string;
    label?: string;
    price?: string | number | null;
    priceLabel?: string | null;
    visible?: boolean;
    sortOrder?: number;
  }[];
  priceColumnValues?: {
    id?: string;
    priceColumnId?: string;
    price?: string | number | null;
    priceLabel?: string | null;
    visible?: boolean;
    sortOrder?: number;
  }[];
  timeSale?: {
    clientKey?: string;
    promotionId?: string | null;
    enabled?: boolean;
    name?: string;
    salePrice?: string | number | null;
    targets?: {
      targetId?: string | null;
      itemId?: string;
      priceColumnId?: string | null;
      salePrice?: string | number | null;
      salePriceLabel?: string | null;
      visible?: boolean;
    }[];
    scheduleType?: string | null;
    startsAt?: string;
    endsAt?: string;
    dailyStartTime?: string | null;
    dailyEndTime?: string | null;
    displayMode?: string | null;
    timeDisplayMode?: string;
    displayText?: string | null;
    badgeText?: string;
    badgeBackgroundColor?: string;
    active?: boolean;
  };
  isSoldOut?: boolean;
  badgeStyleKey?: string;
  badgeBackgroundColor?: string;
  badgeTextColor?: string;
  /** Dining only: chips are outlined, and an empty background keeps them transparent. */
  badgeBorderColor?: string;
};

function parseDraftArray<T extends Record<string, unknown>>(formData: FormData, key: string): T[] {
  const rawValue = getString(formData, key);
  if (!rawValue) return [];

  try {
    const parsed = JSON.parse(rawValue);
    return Array.isArray(parsed) ? parsed.filter((entry): entry is T => Boolean(entry) && typeof entry === "object" && !Array.isArray(entry)) : [];
  } catch {
    return [];
  }
}

function parseDraftStringArray(formData: FormData, key: string) {
  const rawValue = getString(formData, key);
  if (!rawValue) return [];

  try {
    const parsed = JSON.parse(rawValue);
    return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === "string" && Boolean(entry)) : [];
  } catch {
    return [];
  }
}

function normalizeDraftString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeDraftPriceOptionLabels(value: unknown, maxOptions: number) {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();

  return value
    .map((label) => normalizeDraftString(label))
    .filter((label) => {
      if (!label) return false;
      const key = label.toLocaleUpperCase("ko-KR");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, maxOptions);
}

function getBasicPriceColumnKey(label: string, index: number) {
  const slug = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  return slug || `column_${index + 1}`;
}

function normalizeBasicPriceColumnDrafts(
  menuId: string,
  value: unknown,
  maxColumns = 3
): {
  id?: string;
  key: string;
  label: string;
  visible: boolean;
  sortOrder: number;
}[] {
  if (!Array.isArray(value)) return [];
  if (value.length > maxColumns) {
    redirectToMenuEditWithError(menuId, `가격 옵션 컬럼은 최대 ${maxColumns}개까지 사용할 수 있어요.`);
  }

  const labelSet = new Set<string>();
  const keySet = new Set<string>();
  return value.map((entry, index) => {
    const draft = entry && typeof entry === "object" ? entry as Record<string, unknown> : {};
    const label = normalizeDraftString(draft.label);
    validateRequiredText(menuId, label, "가격 옵션 컬럼 이름", MENU_FIELD_LIMITS.menuItemPriceOptions.label);

    const key = normalizeDraftString(draft.key) || getBasicPriceColumnKey(label, index);
    const labelKey = label.toLocaleUpperCase("ko-KR");
    if (labelSet.has(labelKey) || keySet.has(key)) {
      redirectToMenuEditWithError(menuId, "가격 옵션 컬럼 이름은 중복될 수 없어요.");
    }
    labelSet.add(labelKey);
    keySet.add(key);

    return {
      id: normalizeDraftString(draft.id) || undefined,
      key,
      label,
      visible: draft.visible === undefined ? true : normalizeDraftBoolean(draft.visible),
      sortOrder: normalizeDraftNumber(draft.sortOrder ?? index),
    };
  });
}

type NormalizedItemPriceColumnValueDraft = {
  id?: string;
  priceColumnId: string;
  price: number | null;
  priceLabel: string | null;
  visible: boolean;
  sortOrder: number;
};

function normalizeItemPriceColumnValueDrafts(menuId: string, value: unknown): NormalizedItemPriceColumnValueDraft[] {
  if (!Array.isArray(value)) return [];

  const seenColumnIds = new Set<string>();
  const normalizedValues: NormalizedItemPriceColumnValueDraft[] = [];

  value.forEach((entry, index) => {
    const draft = entry && typeof entry === "object" ? entry as Record<string, unknown> : {};
    const priceColumnId = normalizeDraftString(draft.priceColumnId);
    if (!priceColumnId) return;

    const rawPrice =
      typeof draft.price === "number"
        ? String(draft.price)
        : normalizeDraftString(draft.price);
    const price = rawPrice ? normalizeDraftNumber(rawPrice) : null;
    const visible = price != null;
    const hasVisibleOrValue = price != null;

    if (!hasVisibleOrValue) return;
    if (seenColumnIds.has(priceColumnId)) {
      redirectToMenuEditWithError(menuId, "같은 옵션 컬럼 가격값은 중복 저장할 수 없어요.");
    }
    seenColumnIds.add(priceColumnId);
    normalizedValues.push({
      id: normalizeDraftString(draft.id) || undefined,
      priceColumnId,
      price,
      priceLabel: null,
      visible,
      sortOrder: normalizeDraftNumber(draft.sortOrder ?? index),
    });
  });

  return normalizedValues.sort((left, right) => left.sortOrder - right.sortOrder || left.priceColumnId.localeCompare(right.priceColumnId));
}

function normalizeDraftBoolean(value: unknown) {
  return value === true;
}

function validateMenuPageDisplaySettingsDraft(
  menuId: string,
  settings: MenuPageDisplaySettings,
  templateCapabilities: TemplateCapabilities
) {
  validateOptionalText(menuId, settings.splitImage.url, "분할 이미지 URL", MENU_FIELD_LIMITS.menuPageDisplaySettings.mediaUrl);
  if (templateCapabilities.splitImageText) {
    validateOptionalText(menuId, settings.splitImage.title, "이미지 제목", MENU_FIELD_LIMITS.menuPageDisplaySettings.splitImageTitle);
    validateOptionalText(menuId, settings.splitImage.description, "이미지 설명", MENU_FIELD_LIMITS.menuPageDisplaySettings.splitImageDescription);
  }
  if (templateCapabilities.promotionText) {
    validateOptionalText(menuId, settings.promotion.title, "프로모션 제목", MENU_FIELD_LIMITS.menuPageDisplaySettings.promotionTitle);
    validateOptionalText(menuId, settings.promotion.description, "프로모션 설명", MENU_FIELD_LIMITS.menuPageDisplaySettings.promotionDescription);
  }
  validateOptionalText(menuId, settings.promotion.mediaUrl, "프로모션 이미지 URL", MENU_FIELD_LIMITS.menuPageDisplaySettings.mediaUrl);
  validateOptionalText(menuId, settings.promotion.videoUrl, "영상 URL", MENU_FIELD_LIMITS.menuPageDisplaySettings.mediaUrl);
}

function getDisplayImageStoragePaths(settings: MenuPageDisplaySettings) {
  const normalizedSettings = normalizeMenuPageDisplaySettings(settings);
  return [
    normalizedSettings.splitImage.path,
    normalizedSettings.promotion.mediaType === "image" ? normalizedSettings.promotion.mediaPath : null,
  ].filter((path): path is string => Boolean(path));
}

function getDisplayImagePathsToRemove(menuId: string, before: MenuPageDisplaySettings, after: MenuPageDisplaySettings) {
  const nextPaths = new Set(getDisplayImageStoragePaths(after));
  const sitePathPrefix = `menu-sites/${menuId}/`;

  return getDisplayImageStoragePaths(before).filter((path) => path.startsWith(sitePathPrefix) && !nextPaths.has(path));
}

function getDisplayVideoStoragePaths(menuId: string, settings: MenuPageDisplaySettings) {
  const normalizedSettings = normalizeMenuPageDisplaySettings(settings);
  const videoPath = normalizedSettings.promotion.videoPath;
  const siteVideoPathPrefix = `menu-sites/${menuId}/draft/display-videos/`;

  if (!videoPath || !videoPath.startsWith(siteVideoPathPrefix)) {
    return [];
  }

  return [videoPath];
}

function getDisplayVideoPathsToRemove(menuId: string, previousSettingsByPageId: Map<string, MenuPageDisplaySettings>, nextSettingsByPageId: Map<string, MenuPageDisplaySettings>) {
  const nextVideoPaths = new Set(
    Array.from(nextSettingsByPageId.values()).flatMap((settings) => getDisplayVideoStoragePaths(menuId, settings))
  );

  return Array.from(
    new Set(
      Array.from(previousSettingsByPageId.entries()).flatMap(([pageId, previousSettings]) => {
        const previousVideoPaths = getDisplayVideoStoragePaths(menuId, previousSettings);
        const nextSettings = nextSettingsByPageId.get(pageId);
        const nextPageVideoPaths = nextSettings ? new Set(getDisplayVideoStoragePaths(menuId, nextSettings)) : new Set<string>();

        return previousVideoPaths.filter((path) => !nextPageVideoPaths.has(path) && !nextVideoPaths.has(path));
      })
    )
  );
}

type NormalizedTimeSaleDraft = {
  clientKey: string;
  promotionId: string | null;
  enabled: boolean;
  name: string;
  targets: NormalizedTimeSaleTargetDraft[];
  scheduleType: TimeSaleScheduleType;
  startsAt: Date;
  endsAt: Date;
  dailyStartTime: string | null;
  dailyEndTime: string | null;
  timeDisplayMode: TimeSaleDisplayMode;
  displayText: string | null;
  badgeText: string;
  badgeBackgroundColor: string;
  badgeTextColor?: string;
  active: boolean;
};

type NormalizedTimeSaleTargetDraft = {
  targetId: string | null;
  itemDraftId: string;
  priceColumnId: string | null;
  salePrice: number;
  salePriceLabel: string | null;
  visible: boolean;
};

function getTimeSaleSettingsJson({
  timeDisplayMode,
  displayText,
  badgeText,
  badgeBackgroundColor,
  badgeTextColor,
  existingSettings,
}: {
  timeDisplayMode: TimeSaleDisplayMode;
  displayText: string | null;
  badgeText: string;
  badgeBackgroundColor: string;
  badgeTextColor?: string;
  existingSettings?: Json | null;
}): Json {
  const settings =
    existingSettings && typeof existingSettings === "object" && !Array.isArray(existingSettings)
      ? { ...(existingSettings as Record<string, Json>) }
      : {};
  settings.time_display_mode = timeDisplayMode;
  settings.badge_text = badgeText;
  settings.badge_background_color = badgeBackgroundColor;
  if (badgeTextColor) settings.badge_text_color = badgeTextColor;
  if (displayText) {
    settings.time_display_text = displayText;
  } else {
    delete settings.time_display_text;
  }
  return settings;
}

function buildUniqueItemIdByName(items: { id: string; name: string }[]) {
  const itemIdByName = new Map<string, string>();
  const duplicateNames = new Set<string>();

  items.forEach((item) => {
    const name = normalizeDraftString(item.name);
    if (!name) return;
    if (itemIdByName.has(name)) {
      duplicateNames.add(name);
      itemIdByName.delete(name);
      return;
    }
    if (!duplicateNames.has(name)) {
      itemIdByName.set(name, item.id);
    }
  });

  return itemIdByName;
}

async function remapFeaturedSlidesAfterMenuDraftSave({
  supabase,
  menuId,
  menuSite,
  itemDrafts,
  itemIdMap,
  deletedItemIdSet,
  categoryIdDeleteSet,
  previousItemNameById,
  updatedAt,
}: {
  supabase: SupabaseServerClient;
  menuId: string;
  menuSite: MenuSite;
  itemDrafts: MenuManagementBasicItemDraft[];
  itemIdMap: Map<string, string>;
  deletedItemIdSet: Set<string>;
  categoryIdDeleteSet: Set<string>;
  previousItemNameById: Map<string, string>;
  updatedAt: string;
}) {
  const { data: currentMenuSite, error: currentMenuSiteError } = await supabase
    .from("menu_sites")
    .select("page_settings")
    .eq("id", menuId)
    .maybeSingle();

  if (currentMenuSiteError) {
    redirectToMenuEditWithError(menuId, `대표 슬라이드 설정 확인에 실패했어요: ${currentMenuSiteError.message}`);
  }
  if (!currentMenuSite) {
    redirectToMenuEditWithError(menuId, "대표 슬라이드 설정을 확인할 메뉴판을 찾지 못했어요.");
  }

  const sourcePageSettings = currentMenuSite.page_settings ?? menuSite.page_settings;
  const pageSettings = mergePageSettings(sourcePageSettings);
  const hasFeaturedSlides = hasFeaturedSlidesSetting(sourcePageSettings);
  const currentSlides = hasFeaturedSlides ? pageSettings.featured_slides ?? [] : [];
  if (!hasFeaturedSlides && !pageSettings.featured_item_id) return;

  const activeItems = itemDrafts
    .map((item) => {
      const draftItemId = normalizeDraftString(item.id);
      const categoryId = normalizeDraftString(item.categoryId);
      const resolvedItemId = itemIdMap.get(draftItemId) ?? draftItemId;
      return {
        id: resolvedItemId,
        draftItemId,
        categoryId,
        name: normalizeDraftString(item.name),
        visible: item.visible === undefined ? true : normalizeDraftBoolean(item.visible),
      };
    })
    .filter(
      (item) =>
        item.id &&
        item.name &&
        item.visible &&
        !deletedItemIdSet.has(item.draftItemId) &&
        !deletedItemIdSet.has(item.id) &&
        !categoryIdDeleteSet.has(item.categoryId)
    );
  const activeItemIdSet = new Set(activeItems.map((item) => item.id));
  const activeItemIdByName = buildUniqueItemIdByName(activeItems);

  const remapFeaturedItemId = (featuredItemId: string | null) => {
    const normalizedItemId = normalizeDraftString(featuredItemId);
    if (!normalizedItemId) return null;
    if (activeItemIdSet.has(normalizedItemId)) return normalizedItemId;

    const previousName = previousItemNameById.get(normalizedItemId);
    if (!previousName) return null;

    return activeItemIdByName.get(previousName) ?? null;
  };

  const remappedSlides = currentSlides.map((slide) => ({
    ...slide,
    featured_item_id: remapFeaturedItemId(slide.featured_item_id),
  }));
  const firstCompleteSlide = remappedSlides.find((slide) => Boolean(slide.image_url && slide.featured_item_id)) ?? null;
  const remappedFeaturedItemId = hasFeaturedSlides
    ? firstCompleteSlide?.featured_item_id ?? null
    : remapFeaturedItemId(pageSettings.featured_item_id);

  const rawPageSettings = getJsonObject(sourcePageSettings);
  rawPageSettings.featured_item_enabled = pageSettings.featured_item_enabled;
  rawPageSettings.featured_item_id = remappedFeaturedItemId;
  if (hasFeaturedSlides) {
    rawPageSettings[FEATURED_SLIDES_PAGE_SETTINGS_KEY] = remappedSlides as unknown as Json;
  }

  const updatePayload: MenuSiteUpdate = {
    page_settings: rawPageSettings,
    updated_at: updatedAt,
  };

  const { error } = await supabase
    .from("menu_sites")
    .update(updatePayload)
    .eq("id", menuId);

  if (error) {
    redirectToMenuEditWithError(menuId, `대표 슬라이드 상품 연결 보정에 실패했어요: ${error.message}`);
  }
}

function validateCafeAStarterResetDraftAlignment({
  menuId,
  snapshot,
  pageDrafts,
  categoryDrafts,
  itemDrafts,
  widgetPayload,
  canManageMenuPages,
}: {
  menuId: string;
  snapshot: CafeAStarterResetSnapshot;
  pageDrafts: MenuManagementBasicPageDraft[];
  categoryDrafts: MenuManagementBasicCategoryDraft[];
  itemDrafts: MenuManagementBasicItemDraft[];
  widgetPayload: MenuWidgetFinalSavePayload | null;
  canManageMenuPages: boolean;
}) {
  const validation = validateCafeAStarterResetSnapshot(snapshot);
  if (!validation.ok) {
    redirectToMenuEditWithError(menuId, validation.errors[0]?.message ?? "오브커피 샘플 저장 정보를 확인해 주세요.");
  }

  const pageDraftIds = new Set(pageDrafts.map((page) => normalizeDraftString(page.id)).filter(Boolean));
  const categoryDraftIds = new Set(categoryDrafts.map((category) => normalizeDraftString(category.id)).filter(Boolean));
  const itemDraftIds = new Set(itemDrafts.map((item) => normalizeDraftString(item.id)).filter(Boolean));
  const widgetDraftIds = new Set((widgetPayload?.widgetDrafts ?? []).map((widget) => normalizeDraftString(widget.id)).filter(Boolean));

  if (canManageMenuPages) {
    const missingPageId = snapshot.pages.map((page) => page.id).find((pageId) => !pageDraftIds.has(pageId));
    if (missingPageId) {
      redirectToMenuEditWithError(menuId, "오브커피 샘플 페이지 저장 정보가 누락됐어요.");
    }
  }

  const missingCategoryId = snapshot.categories.map((category) => category.id).find((categoryId) => !categoryDraftIds.has(categoryId));
  if (missingCategoryId) {
    redirectToMenuEditWithError(menuId, "오브커피 샘플 카테고리 저장 정보가 누락됐어요.");
  }

  const missingItemId = snapshot.items.map((item) => item.id).find((itemId) => !itemDraftIds.has(itemId));
  if (missingItemId) {
    redirectToMenuEditWithError(menuId, "오브커피 샘플 메뉴 저장 정보가 누락됐어요.");
  }

  const missingWidgetId = snapshot.widgets.map((widget) => widget.id).find((widgetId) => !widgetDraftIds.has(widgetId));
  if (missingWidgetId) {
    redirectToMenuEditWithError(menuId, "오브커피 샘플 위젯 저장 정보가 누락됐어요.");
  }
}

async function assertCafeAStarterResetDeletedRowsBelongToMenuSite({
  supabase,
  menuId,
  snapshot,
}: {
  supabase: SupabaseServerClient;
  menuId: string;
  snapshot: CafeAStarterResetSnapshot;
}) {
  if (snapshot.deletedPageIds.length > 0) {
    const { data, error } = await supabase
      .from("menu_pages")
      .select("id")
      .eq("menu_site_id", menuId)
      .in("id", snapshot.deletedPageIds);
    if (error) redirectToMenuEditWithError(menuId, `오브커피 샘플 기존 페이지 확인에 실패했어요: ${error.message}`);
    const foundIds = new Set((data ?? []).map((row) => row.id));
    if (snapshot.deletedPageIds.some((id) => !foundIds.has(id))) {
      redirectToMenuEditWithError(menuId, "오브커피 샘플 삭제 대상 페이지가 현재 메뉴판과 맞지 않아요.");
    }
  }

  if (snapshot.deletedCategoryIds.length > 0) {
    const { data, error } = await supabase
      .from("menu_categories")
      .select("id")
      .eq("menu_site_id", menuId)
      .in("id", snapshot.deletedCategoryIds);
    if (error) redirectToMenuEditWithError(menuId, `오브커피 샘플 기존 카테고리 확인에 실패했어요: ${error.message}`);
    const foundIds = new Set((data ?? []).map((row) => row.id));
    if (snapshot.deletedCategoryIds.some((id) => !foundIds.has(id))) {
      redirectToMenuEditWithError(menuId, "오브커피 샘플 삭제 대상 카테고리가 현재 메뉴판과 맞지 않아요.");
    }
  }

  if (snapshot.deletedItemIds.length > 0) {
    const { data, error } = await supabase
      .from("menu_items")
      .select("id")
      .eq("menu_site_id", menuId)
      .in("id", snapshot.deletedItemIds);
    if (error) redirectToMenuEditWithError(menuId, `오브커피 샘플 기존 메뉴 확인에 실패했어요: ${error.message}`);
    const foundIds = new Set((data ?? []).map((row) => row.id));
    if (snapshot.deletedItemIds.some((id) => !foundIds.has(id))) {
      redirectToMenuEditWithError(menuId, "오브커피 샘플 삭제 대상 메뉴가 현재 메뉴판과 맞지 않아요.");
    }
  }

  if (snapshot.deletedWidgetIds.length > 0) {
    const { data, error } = await supabase
      .from("menu_widgets")
      .select("id")
      .eq("menu_site_id", menuId)
      .in("id", snapshot.deletedWidgetIds);
    if (error) redirectToMenuEditWithError(menuId, `오브커피 샘플 기존 위젯 확인에 실패했어요: ${error.message}`);
    const foundIds = new Set((data ?? []).map((row) => row.id));
    if (snapshot.deletedWidgetIds.some((id) => !foundIds.has(id))) {
      redirectToMenuEditWithError(menuId, "오브커피 샘플 삭제 대상 위젯이 현재 메뉴판과 맞지 않아요.");
    }
  }
}

async function saveCafeAStarterResetCoverAndFeaturedAfterMenuDraftSave({
  supabase,
  menuId,
  menuSite,
  snapshot,
  itemIdMap,
  updatedAt,
}: {
  supabase: SupabaseServerClient;
  menuId: string;
  menuSite: MenuSite;
  snapshot: CafeAStarterResetSnapshot;
  itemIdMap: ReadonlyMap<string, string>;
  updatedAt: string;
}) {
  const templateCapabilities = getTemplateCapabilities(menuSite.template_key);
  const menuCoverCapabilities = templateCapabilities.menuCover;
  const remapStarterItemId = (itemId: string | null, label: string) => {
    const normalizedItemId = normalizeDraftString(itemId);
    if (!normalizedItemId) return null;
    const remappedItemId = itemIdMap.get(normalizedItemId);
    if (!remappedItemId || !isUuid(remappedItemId)) {
      redirectToMenuEditWithError(menuId, `${label}의 메뉴 연결을 저장하지 못했어요.`);
    }
    return remappedItemId;
  };

  const remappedSlides: FeaturedSlideSettings[] = snapshot.featuredSlides.map((slide, index) => ({
    id: normalizeDraftString(slide.id) || `starter-slide-${index + 1}`,
    image_url: normalizeDraftString(slide.imageUrl) || null,
    image_path: normalizeDraftString(slide.imagePath) || null,
    featured_item_id: remapStarterItemId(slide.featuredItemId, `대표 슬라이드 ${index + 1}`),
    sort_order: normalizeDraftNumber(slide.sortOrder ?? index),
  }));
  const firstCompleteSlide = remappedSlides.find((slide) => Boolean(slide.image_url && slide.featured_item_id)) ?? null;
  const remappedFeaturedItemId = snapshot.featuredEnabled
    ? firstCompleteSlide?.featured_item_id ?? remapStarterItemId(snapshot.featuredItemId, "대표 상품")
    : null;
  const menuCoverTitle = normalizeDraftString(snapshot.coverSettings.menuCoverTitle);
  const menuCoverDescription = normalizeDraftString(snapshot.coverSettings.menuCoverDescription);

  if (menuCoverCapabilities.usesCoverTitle) {
    validateRequiredText(menuId, menuCoverTitle, "커버 이미지 제목", MENU_FIELD_LIMITS.menuSites.menuCoverTitle);
  }
  if (menuCoverCapabilities.usesCoverDescription) {
    validateRequiredText(menuId, menuCoverDescription, "커버 이미지 설명", MENU_FIELD_LIMITS.menuSites.menuCoverDescription);
  }

  const nextPageSettings = getJsonObject(menuSite.page_settings);
  if (menuCoverCapabilities.coverMode !== "none") {
    nextPageSettings.menu_cover_enabled = snapshot.coverSettings.menuCoverEnabled;
  }
  if (menuCoverCapabilities.coverMode === "section") {
    nextPageSettings.menu_cover_visible_pc = snapshot.coverSettings.menuCoverVisiblePc;
    nextPageSettings.menu_cover_visible_tablet = snapshot.coverSettings.menuCoverVisibleTablet;
    nextPageSettings.menu_cover_visible_mobile = snapshot.coverSettings.menuCoverVisibleMobile;
  }
  if (menuCoverCapabilities.usesFeaturedItem) {
    nextPageSettings.featured_item_enabled = Boolean(remappedFeaturedItemId);
    nextPageSettings.featured_item_id = remappedFeaturedItemId;
  }
  if (templateCapabilities.featuredItemCarousel) {
    nextPageSettings[FEATURED_SLIDES_PAGE_SETTINGS_KEY] = remappedSlides as unknown as Json;
  }

  const updatePayload: MenuSiteUpdate = {
    ...(menuCoverCapabilities.usesCoverTitle ? { menu_cover_title: menuCoverTitle } : {}),
    ...(menuCoverCapabilities.usesCoverDescription ? { menu_cover_description: menuCoverDescription } : {}),
    cover_image_url: normalizeDraftString(snapshot.coverSettings.coverImageUrl) || null,
    cover_image_path: normalizeDraftString(snapshot.coverSettings.coverImagePath) || null,
    page_settings: nextPageSettings,
    updated_at: updatedAt,
  };

  const { error } = await supabase
    .from("menu_sites")
    .update(updatePayload)
    .eq("id", menuId);

  if (error) {
    redirectToMenuEditWithError(menuId, `오브커피 대표 영역 저장에 실패했어요: ${error.message}`);
  }
}

function parseTimeSaleDateTime(menuId: string, value: unknown, label: string) {
  const rawValue = normalizeDraftString(value);
  if (!rawValue) {
    redirectToMenuEditWithError(menuId, `${josa(label, "을")} 입력해 주세요.`);
  }

  const hasTimezone = /(?:z|[+-]\d{2}:\d{2})$/i.test(rawValue);
  const normalizedValue = hasTimezone ? rawValue : `${rawValue.length === 16 ? `${rawValue}:00` : rawValue}+09:00`;
  const date = new Date(normalizedValue);

  if (Number.isNaN(date.getTime())) {
    redirectToMenuEditWithError(menuId, `${label} 형식을 확인해 주세요.`);
  }

  return date;
}

function parseDailyTimeToSeconds(value: string | null) {
  const normalized = normalizeDailyTime(value);
  if (!normalized) return null;
  const [hour, minute, second] = normalized.split(":").map(Number);
  return hour * 3600 + minute * 60 + second;
}

function normalizeTimeSaleDisplayTextForSave(menuId: string, value: unknown, timeDisplayMode: TimeSaleDisplayMode) {
  const rawValue = typeof value === "string" ? value : value == null ? "" : String(value);
  const normalizedValue = rawValue.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  const requiresText = timeDisplayMode === "message" || timeDisplayMode === "message_and_countdown";

  if (requiresText && !normalizedValue) {
    redirectToMenuEditWithError(menuId, "타임세일 표시 문구를 입력해 주세요.");
  }

  if (normalizedValue.length > TIME_SALE_DISPLAY_TEXT_MAX_LENGTH) {
    redirectToMenuEditWithError(menuId, `타임세일 표시 문구는 ${TIME_SALE_DISPLAY_TEXT_MAX_LENGTH}자 이하로 입력해 주세요.`);
  }

  return normalizeTimeSaleDisplayText(normalizedValue);
}

function normalizeTimeSaleDailyWindow({
  menuId,
  scheduleType,
  startsAt,
  endsAt,
  dailyStartTime,
  dailyEndTime,
}: {
  menuId: string;
  scheduleType: TimeSaleScheduleType;
  startsAt: Date;
  endsAt: Date;
  dailyStartTime: unknown;
  dailyEndTime: unknown;
}) {
  if (scheduleType === "once") {
    return {
      dailyStartTime: null,
      dailyEndTime: null,
    };
  }

  const normalizedStartTime = normalizeDailyTime(dailyStartTime);
  const normalizedEndTime = normalizeDailyTime(dailyEndTime);
  if (!normalizedStartTime || !normalizedEndTime) {
    redirectToMenuEditWithError(menuId, "매일 반복 할인 시작 시간과 종료 시간을 입력해 주세요.");
  }

  const startSeconds = parseDailyTimeToSeconds(normalizedStartTime);
  const endSeconds = parseDailyTimeToSeconds(normalizedEndTime);
  if (startSeconds == null || endSeconds == null || endSeconds <= startSeconds) {
    redirectToMenuEditWithError(menuId, "매일 종료 시간은 시작 시간보다 늦어야 해요. 자정을 넘기는 반복 할인은 아직 지원하지 않아요.");
  }

  const nextStartMs = getNextTimeSaleStartMs(
    {
      active: true,
      scheduleType,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      dailyStartTime: normalizedStartTime,
      dailyEndTime: normalizedEndTime,
      timeZone: TIME_SALE_SCHEDULE_TIME_ZONE,
    },
    startsAt.getTime() - 1,
  );

  if (nextStartMs == null || nextStartMs >= endsAt.getTime()) {
    redirectToMenuEditWithError(menuId, "행사 기간 안에 적용 가능한 할인 시간대가 없어요.");
  }

  return {
    dailyStartTime: normalizedStartTime,
    dailyEndTime: normalizedEndTime,
  };
}

function normalizeMenuTimeSaleTargetDrafts(
  menuId: string,
  draft: MenuTimeSaleManagementDraft
): NormalizedTimeSaleTargetDraft[] {
  const targetInputs = draft.targets;
  const seenTargetKeys = new Set<string>();
  const targets: NormalizedTimeSaleTargetDraft[] = [];

  for (const targetInput of targetInputs) {
    const target = targetInput;
    const targetId = normalizeDraftString(target.targetId) || null;
    const itemDraftId = normalizeDraftString(target.itemId);
    const priceColumnId = normalizeDraftString(target.priceColumnId) || null;
    const rawSalePrice =
      typeof target.salePrice === "number"
        ? String(target.salePrice)
        : normalizeDraftString(target.salePrice);
    const salePrice = parseTimeSalePriceInputToWon(rawSalePrice);
    const visible = target.visible === undefined ? true : normalizeDraftBoolean(target.visible);
    const targetKey = `${itemDraftId}:${priceColumnId ?? "single"}`;

    if (!itemDraftId) {
      redirectToMenuEditWithError(menuId, "타임세일 대상 메뉴 정보가 누락됐어요.");
    }
    if (targetId && !isUuid(targetId)) {
      redirectToMenuEditWithError(menuId, "타임세일 대상 ID 형식이 올바르지 않아요.");
    }

    if (seenTargetKeys.has(targetKey)) {
      redirectToMenuEditWithError(menuId, "같은 옵션 가격에 타임세일을 중복 적용할 수 없어요.");
    }
    seenTargetKeys.add(targetKey);

    if (!Number.isFinite(salePrice) || salePrice <= 0 || !Number.isInteger(salePrice)) {
      redirectToMenuEditWithError(menuId, "타임세일 할인가를 4.5 또는 4500처럼 입력해 주세요.");
    }

    targets.push({
      targetId,
      itemDraftId,
      priceColumnId,
      salePrice,
      salePriceLabel:
        typeof target.salePriceLabel === "string" && target.salePriceLabel.trim()
          ? target.salePriceLabel.trim()
          : getTimeSalePriceLabelForSave(rawSalePrice, salePrice),
      visible,
    });
  }

  if (targets.length === 0) {
    redirectToMenuEditWithError(menuId, "타임세일을 적용할 옵션 가격을 하나 이상 입력해 주세요.");
  }

  return targets;
}

function normalizeMenuTimeSaleDraft(menuId: string, draft: MenuTimeSaleManagementDraft): NormalizedTimeSaleDraft {
  const clientKey = normalizeDraftString(draft.clientKey);
  if (!clientKey) {
    redirectToMenuEditWithError(menuId, "타임세일 저장 키가 누락됐어요.");
  }
  const promotionId = normalizeDraftString(draft.promotionId) || null;
  if (promotionId && !isUuid(promotionId)) {
    redirectToMenuEditWithError(menuId, "타임세일 ID 형식이 올바르지 않아요.");
  }
  const name = normalizeDraftString(draft.name) || "타임세일";
  const targets = normalizeMenuTimeSaleTargetDrafts(menuId, draft);
  const startsAt = parseTimeSaleDateTime(menuId, draft.startsAt, "타임세일 시작 일시");
  const endsAt = parseTimeSaleDateTime(menuId, draft.endsAt, "타임세일 종료 일시");
  const scheduleType = normalizeTimeSaleScheduleType(draft.scheduleType);
  const timeDisplayMode = normalizeTimeSaleDisplayMode(draft.timeDisplayMode);
  const displayText = normalizeTimeSaleDisplayTextForSave(menuId, draft.displayText, timeDisplayMode);
  const dailyWindow = normalizeTimeSaleDailyWindow({
    menuId,
    scheduleType,
    startsAt,
    endsAt,
    dailyStartTime: draft.dailyStartTime,
    dailyEndTime: draft.dailyEndTime,
  });
  const badgeText = normalizeTimeSaleBadgeText(draft.badgeText);
  const badgeBackgroundColor = normalizeTimeSaleBadgeBackgroundColor(draft.badgeBackgroundColor);
  const badgeTextColor = draft.badgeTextColor;
  if (badgeTextColor !== undefined && (typeof badgeTextColor !== "string" || !isHexColor(badgeTextColor))) {
    redirectToMenuEditWithError(menuId, "타임세일 배지 글자색을 확인해 주세요.");
  }

  validateRequiredText(menuId, name, "타임세일 이름", 40);
  validateRequiredText(menuId, badgeText, "타임세일 배지 문구", TIME_SALE_BADGE_TEXT_MAX_LENGTH);

  if (endsAt.getTime() <= startsAt.getTime()) {
    redirectToMenuEditWithError(menuId, "타임세일 종료 일시는 시작 일시보다 뒤여야 해요.");
  }

  return {
    clientKey,
    promotionId,
    enabled: Boolean(draft.enabled),
    name,
    targets,
    scheduleType,
    startsAt,
    endsAt,
    dailyStartTime: dailyWindow.dailyStartTime,
    dailyEndTime: dailyWindow.dailyEndTime,
    timeDisplayMode,
    displayText,
    badgeText,
    badgeBackgroundColor,
    badgeTextColor,
    active: draft.enabled === false ? false : draft.active !== false,
  };
}

async function deleteMenuTimeSalePromotions(supabase: SupabaseServerClient, menuId: string) {
  const { data: existingPromotions, error: existingPromotionsError } = await supabase
    .from("menu_promotions")
    .select("id")
    .eq("menu_site_id", menuId)
    .eq("type", TIME_SALE_TYPE);

  const missingPromotionTable =
    existingPromotionsError &&
    (existingPromotionsError.message.toLowerCase().includes("menu_promotions") ||
      existingPromotionsError.message.toLowerCase().includes("does not exist") ||
      existingPromotionsError.code === "42P01");

  if (missingPromotionTable) {
    return;
  }

  if (existingPromotionsError) {
    redirectToMenuEditWithError(menuId, `타임세일 기존 설정 확인에 실패했어요: ${existingPromotionsError.message}`);
  }

  const promotionIds = (existingPromotions ?? []).map((promotion) => promotion.id);
  if (promotionIds.length === 0) {
    return;
  }

  const { error } = await supabase
    .from("menu_promotions")
    .delete()
    .eq("menu_site_id", menuId)
    .eq("type", TIME_SALE_TYPE)
    .in("id", promotionIds);

  if (error) {
    redirectToMenuEditWithError(menuId, `타임세일 기존 설정 정리에 실패했어요: ${error.message}`);
  }
}

async function deleteSpecificMenuTimeSalePromotions(supabase: SupabaseServerClient, menuId: string, promotionIds: string[]) {
  const uniquePromotionIds = Array.from(new Set(promotionIds));
  if (uniquePromotionIds.length === 0) return;

  const { error } = await supabase
    .from("menu_promotions")
    .delete()
    .eq("menu_site_id", menuId)
    .eq("type", TIME_SALE_TYPE)
    .in("id", uniquePromotionIds);

  if (error) {
    redirectToMenuEditWithError(menuId, `타임세일 삭제에 실패했어요: ${error.message}`);
  }
}

async function cleanupZeroTargetTimeSalePromotions(supabase: SupabaseServerClient, menuId: string) {
  const { data: promotions, error: promotionsError } = await supabase
    .from("menu_promotions")
    .select("id")
    .eq("menu_site_id", menuId)
    .eq("type", TIME_SALE_TYPE);

  const missingPromotionTable =
    promotionsError &&
    (promotionsError.message.toLowerCase().includes("menu_promotions") ||
      promotionsError.message.toLowerCase().includes("does not exist") ||
      promotionsError.code === "42P01");

  if (missingPromotionTable) return;
  if (promotionsError) {
    redirectToMenuEditWithError(menuId, `타임세일 정리 기준 확인에 실패했어요: ${promotionsError.message}`);
  }

  const promotionIds = (promotions ?? []).map((promotion) => promotion.id);
  if (promotionIds.length === 0) return;

  const { data: promotionItems, error: promotionItemsError } = await supabase
    .from("menu_promotion_items")
    .select("promotion_id")
    .in("promotion_id", promotionIds);

  if (promotionItemsError) {
    redirectToMenuEditWithError(menuId, `타임세일 대상 정리 기준 확인에 실패했어요: ${promotionItemsError.message}`);
  }

  const promotionIdsWithTargets = new Set((promotionItems ?? []).map((item) => item.promotion_id));
  const zeroTargetPromotionIds = promotionIds.filter((promotionId) => !promotionIdsWithTargets.has(promotionId));
  await deleteSpecificMenuTimeSalePromotions(supabase, menuId, zeroTargetPromotionIds);
}

function getPromotionItemTargetKey(target: Pick<MenuPromotionItemRow, "menu_item_id" | "price_column_id" | "price_option_id">) {
  return `${target.menu_item_id}:${getTimeSaleTargetPriceId(target) ?? "single"}`;
}

type PreparedTimeSaleTarget = Omit<MenuPromotionItemInsert, "promotion_id"> & {
  targetId: string | null;
  itemName: string;
  priceColumnLabel: string | null;
};

type PreparedTimeSale = {
  promotionId: string | null;
  promotion: MenuPromotionInsert;
  items: PreparedTimeSaleTarget[];
  validationEntry: TimeSaleValidationEntry;
};

async function prepareMenuTimeSaleForSave({
  supabase,
  menuId,
  draft,
  itemIdMap,
  priceColumnIdMap,
  priceOptionIdMap,
  dining,
  deletedItemIdSet,
  existingPromotionIdSet,
  trace,
}: {
  supabase: SupabaseServerClient;
  menuId: string;
  draft: NormalizedTimeSaleDraft;
  itemIdMap: Map<string, string>;
  priceColumnIdMap: Map<string, string>;
  priceOptionIdMap: Map<string, string>;
  dining: boolean;
  deletedItemIdSet: Set<string>;
  existingPromotionIdSet: Set<string>;
  trace?: MenuSaveTraceContext | null;
}): Promise<PreparedTimeSale | null> {
  const stageEnd = startMenuSaveTraceStage(trace, "time-sale-prepare", {
    operation: "prepare-entry",
    targetCount: draft.targets.length,
    hasPromotionId: Boolean(draft.promotionId),
  });
  const preparedTargets: PreparedTimeSaleTarget[] = [];
  let selectQueryCount = 0;
  let maxQueryElapsedMs = 0;

  for (const target of draft.targets) {
    const resolvedItemId = itemIdMap.get(target.itemDraftId) ?? target.itemDraftId;
    if (deletedItemIdSet.has(target.itemDraftId) || deletedItemIdSet.has(resolvedItemId)) {
      continue;
    }
    // Dining sends its price option (R / L, Glass / Bottle) in the same field; see lib/time-sale-targets.ts.
    const resolvedPriceColumnId = target.priceColumnId && !dining ? priceColumnIdMap.get(target.priceColumnId) ?? target.priceColumnId : null;
    const resolvedPriceOptionId = target.priceColumnId && dining ? priceOptionIdMap.get(`${resolvedItemId}:${target.priceColumnId}`) ?? target.priceColumnId : null;

    selectQueryCount += 1;
    let queryStartedAtMs = Date.now();
    const { data: menuItem, error: menuItemError } = await supabase
      .from("menu_items")
      .select("id, category_id, name, price, price_label, price_visible")
      .eq("id", resolvedItemId)
      .eq("menu_site_id", menuId)
      .maybeSingle();
    maxQueryElapsedMs = Math.max(maxQueryElapsedMs, getMenuSaveTraceElapsedMs(queryStartedAtMs));
    logMenuSaveTrace(trace, {
      stage: "time-sale-prepare",
      status: menuItemError ? "error" : "success",
      operation: "validate-target-items",
      table: "menu_items",
      queryIndex: selectQueryCount,
      rowCount: menuItem ? 1 : 0,
      elapsedMs: getMenuSaveTraceElapsedMs(queryStartedAtMs),
      ...getSafeSupabaseErrorFields(menuItemError),
    });

    if (menuItemError) {
      stageEnd("error", { operation: "validate-target-items", ...getSafeSupabaseErrorFields(menuItemError) });
      redirectToMenuEditWithError(menuId, `타임세일 대상 메뉴 확인에 실패했어요: ${menuItemError.message}`);
    }
    if (!menuItem) {
      if (draft.promotionId && existingPromotionIdSet.has(draft.promotionId)) continue;
      redirectToMenuEditWithError(menuId, "타임세일 대상 메뉴를 찾을 수 없어요.");
    }
    if (menuItem.price_visible === false) {
      redirectToMenuEditWithError(menuId, "가격을 숨긴 메뉴에는 타임세일을 적용할 수 없어요.");
    }
    if (dining && menuItem.category_id) {
      const { data: course, error: courseError } = await supabase
        .from("menu_categories")
        .select("course_price, course_price_label")
        .eq("id", menuItem.category_id)
        .eq("menu_site_id", menuId)
        .maybeSingle();
      if (courseError) redirectToMenuEditWithError(menuId, `타임세일 대상 메뉴의 코스 확인에 실패했어요: ${courseError.message}`);
      if (course && (course.course_price != null || normalizeDraftString(course.course_price_label))) {
        // A category turned into a priced 코스 drops the sale its menus had, like a deleted menu does.
        if (draft.promotionId && existingPromotionIdSet.has(draft.promotionId)) continue;
        redirectToMenuEditWithError(menuId, "가격이 있는 코스 안의 메뉴에는 타임세일을 적용할 수 없어요.");
      }
    }

    selectQueryCount += 1;
    queryStartedAtMs = Date.now();
    const { count: priceOptionCount, error: priceOptionCountError } = await supabase
      .from("menu_item_price_options")
      .select("id", { count: "exact", head: true })
      .eq("menu_site_id", menuId)
      .eq("menu_item_id", resolvedItemId)
      .eq("visible", true);
    maxQueryElapsedMs = Math.max(maxQueryElapsedMs, getMenuSaveTraceElapsedMs(queryStartedAtMs));
    logMenuSaveTrace(trace, {
      stage: "time-sale-prepare",
      status: priceOptionCountError ? "error" : "success",
      operation: "validate-target-price-options",
      table: "menu_item_price_options",
      queryIndex: selectQueryCount,
      rowCount: priceOptionCount ?? 0,
      elapsedMs: getMenuSaveTraceElapsedMs(queryStartedAtMs),
      ...getSafeSupabaseErrorFields(priceOptionCountError),
    });

    const missingPriceOptionsTable =
      priceOptionCountError &&
      (priceOptionCountError.message.toLowerCase().includes("menu_item_price_options") ||
        priceOptionCountError.message.toLowerCase().includes("does not exist") ||
        priceOptionCountError.code === "42P01");

    if (priceOptionCountError && !missingPriceOptionsTable) {
      stageEnd("error", { operation: "validate-target-price-options", ...getSafeSupabaseErrorFields(priceOptionCountError) });
      redirectToMenuEditWithError(menuId, `타임세일 대상 메뉴 가격 옵션 확인에 실패했어요: ${priceOptionCountError.message}`);
    }
    if (!resolvedPriceOptionId && !missingPriceOptionsTable && (priceOptionCount ?? 0) > 0) {
      // Price options were added after this sale: its single price no longer exists.
      if (dining && draft.promotionId && existingPromotionIdSet.has(draft.promotionId)) continue;
      redirectToMenuEditWithError(menuId, dining ? "가격 옵션이 있는 메뉴는 옵션마다 할인가를 입력해 주세요." : "옵션별 가격 메뉴는 타임세일 MVP에서 지원하지 않아요.");
    }

    let originalTargetPrice = Number(menuItem.price);
    let priceColumnLabel: string | null = null;

    if (resolvedPriceOptionId) {
      const { data: priceOption, error: priceOptionError } = isUuid(resolvedPriceOptionId)
        ? await supabase
            .from("menu_item_price_options")
            .select("label, price, price_label, visible")
            .eq("id", resolvedPriceOptionId)
            .eq("menu_site_id", menuId)
            .eq("menu_item_id", resolvedItemId)
            .maybeSingle()
        : { data: null, error: null };
      if (priceOptionError) redirectToMenuEditWithError(menuId, `타임세일 대상 옵션 가격 확인에 실패했어요: ${priceOptionError.message}`);
      if (!priceOption || priceOption.visible === false || normalizeDraftString(priceOption.price_label) || !(Number(priceOption.price) > 0)) {
        if (draft.promotionId && existingPromotionIdSet.has(draft.promotionId)) continue;
        redirectToMenuEditWithError(menuId, "타임세일을 적용할 옵션 가격을 하나 이상 입력해 주세요.");
      }
      originalTargetPrice = Number(priceOption.price);
      priceColumnLabel = priceOption.label;
    } else if (resolvedPriceColumnId === null) {
      if (!Number.isFinite(originalTargetPrice) || originalTargetPrice <= 0 || normalizeDraftString(menuItem.price_label)) {
        redirectToMenuEditWithError(menuId, "숫자 기본 가격이 있는 메뉴만 타임세일을 사용할 수 있어요.");
      }
    } else {
      selectQueryCount += 1;
      queryStartedAtMs = Date.now();
      const { data: priceColumn, error: priceColumnError } = await supabase
        .from("menu_category_price_columns")
        .select("id, category_id, label, visible")
        .eq("menu_site_id", menuId)
        .eq("id", resolvedPriceColumnId)
        .maybeSingle();
      maxQueryElapsedMs = Math.max(maxQueryElapsedMs, getMenuSaveTraceElapsedMs(queryStartedAtMs));
      logMenuSaveTrace(trace, {
        stage: "time-sale-prepare",
        status: priceColumnError ? "error" : "success",
        operation: "validate-price-columns",
        table: "menu_category_price_columns",
        queryIndex: selectQueryCount,
        rowCount: priceColumn ? 1 : 0,
        elapsedMs: getMenuSaveTraceElapsedMs(queryStartedAtMs),
        ...getSafeSupabaseErrorFields(priceColumnError),
      });

      if (priceColumnError) {
        stageEnd("error", { operation: "validate-price-columns", ...getSafeSupabaseErrorFields(priceColumnError) });
        redirectToMenuEditWithError(menuId, `타임세일 옵션 컬럼 확인에 실패했어요: ${priceColumnError.message}`);
      }
      if (!priceColumn) {
        if (draft.promotionId && existingPromotionIdSet.has(draft.promotionId)) continue;
        redirectToMenuEditWithError(menuId, "선택한 옵션 가격을 찾을 수 없어요.");
      }
      if (priceColumn.visible === false) {
        redirectToMenuEditWithError(menuId, "숨김 처리된 옵션 가격에는 타임세일을 적용할 수 없어요.");
      }
      if (priceColumn.category_id !== menuItem.category_id) {
        redirectToMenuEditWithError(menuId, "선택한 옵션 가격이 이 메뉴의 카테고리에 속하지 않아요.");
      }

      selectQueryCount += 1;
      queryStartedAtMs = Date.now();
      const { data: priceColumnValue, error: priceColumnValueError } = await supabase
        .from("menu_item_price_column_values")
        .select("price, visible")
        .eq("menu_item_id", resolvedItemId)
        .eq("price_column_id", resolvedPriceColumnId)
        .eq("visible", true)
        .maybeSingle();
      maxQueryElapsedMs = Math.max(maxQueryElapsedMs, getMenuSaveTraceElapsedMs(queryStartedAtMs));
      logMenuSaveTrace(trace, {
        stage: "time-sale-prepare",
        status: priceColumnValueError ? "error" : "success",
        operation: "validate-target-price-column-values",
        table: "menu_item_price_column_values",
        queryIndex: selectQueryCount,
        rowCount: priceColumnValue ? 1 : 0,
        elapsedMs: getMenuSaveTraceElapsedMs(queryStartedAtMs),
        ...getSafeSupabaseErrorFields(priceColumnValueError),
      });

      if (priceColumnValueError) {
        stageEnd("error", { operation: "validate-target-price-column-values", ...getSafeSupabaseErrorFields(priceColumnValueError) });
        redirectToMenuEditWithError(menuId, `타임세일 대상 메뉴 옵션 컬럼 가격 확인에 실패했어요: ${priceColumnValueError.message}`);
      }
      if (!priceColumnValue || typeof priceColumnValue.price !== "number" || !Number.isFinite(priceColumnValue.price) || priceColumnValue.price <= 0) {
        if (draft.promotionId && existingPromotionIdSet.has(draft.promotionId)) continue;
        redirectToMenuEditWithError(menuId, "타임세일을 적용할 옵션 가격을 하나 이상 입력해 주세요.");
      }

      originalTargetPrice = priceColumnValue.price;
      priceColumnLabel = priceColumn.label;
    }

    if (!Number.isFinite(originalTargetPrice) || originalTargetPrice <= 0) {
      redirectToMenuEditWithError(menuId, "숫자 가격이 있는 메뉴만 타임세일을 사용할 수 있어요.");
    }
    if (target.salePrice >= originalTargetPrice) {
      redirectToMenuEditWithError(menuId, "타임세일 가격은 기존 가격보다 낮아야 해요.");
    }

    preparedTargets.push({
      targetId: target.targetId,
      menu_item_id: resolvedItemId,
      price_column_id: resolvedPriceColumnId,
      price_option_id: resolvedPriceOptionId,
      sale_price: target.salePrice,
      sale_price_label: target.salePriceLabel,
      visible: target.visible,
      settings: {},
      itemName: menuItem.name,
      priceColumnLabel,
    });
  }

  if (preparedTargets.length === 0) {
    if (draft.promotionId && existingPromotionIdSet.has(draft.promotionId)) {
      stageEnd("success", { preparedTargetCount: 0, selectQueryCount, maxQueryElapsedMs, skipped: true });
      return null;
    }
    stageEnd("error", { preparedTargetCount: 0, selectQueryCount, maxQueryElapsedMs });
    redirectToMenuEditWithError(menuId, "타임세일을 적용할 옵션 가격을 하나 이상 입력해 주세요.");
  }

  const promotionPayload: MenuPromotionInsert = {
    menu_site_id: menuId,
    type: TIME_SALE_TYPE,
    name: draft.name,
    active: draft.active,
    schedule_type: draft.scheduleType,
    starts_at: draft.startsAt.toISOString(),
    ends_at: draft.endsAt.toISOString(),
    daily_start_time: draft.dailyStartTime,
    daily_end_time: draft.dailyEndTime,
    timezone: TIME_SALE_TIMEZONE,
    settings: getTimeSaleSettingsJson({
      timeDisplayMode: draft.timeDisplayMode,
      displayText: draft.displayText,
      badgeText: draft.badgeText,
      badgeBackgroundColor: draft.badgeBackgroundColor,
      badgeTextColor: draft.badgeTextColor,
    }),
  };

  const result = {
    promotionId: draft.promotionId,
    promotion: promotionPayload,
    items: preparedTargets,
    validationEntry: {
      id: draft.promotionId ?? draft.clientKey,
      name: draft.name,
      scheduleType: draft.scheduleType,
      startsAt: draft.startsAt.toISOString(),
      endsAt: draft.endsAt.toISOString(),
      dailyStartTime: draft.dailyStartTime,
      dailyEndTime: draft.dailyEndTime,
      targets: preparedTargets
        .filter((target) => target.visible !== false)
        .map((target) => ({
          menuItemId: target.menu_item_id,
          itemName: target.itemName,
          priceColumnId: target.price_column_id ?? target.price_option_id ?? null,
          priceColumnLabel: target.priceColumnLabel,
      })),
    },
  };
  stageEnd("success", {
    preparedTargetCount: preparedTargets.length,
    selectQueryCount,
    maxQueryElapsedMs,
  });
  return result;
}

async function buildExistingTimeSaleValidationEntries({
  supabase,
  menuId,
  existingPromotions,
  existingPromotionItems,
  excludedPromotionIds,
}: {
  supabase: SupabaseServerClient;
  menuId: string;
  existingPromotions: MenuPromotionRow[];
  existingPromotionItems: MenuPromotionItemRow[];
  excludedPromotionIds: Set<string>;
}) {
  const retainedItems = existingPromotionItems.filter((item) => !excludedPromotionIds.has(item.promotion_id) && item.visible !== false);
  const itemIds = Array.from(new Set(retainedItems.map((item) => item.menu_item_id)));
  const priceColumnIds = Array.from(new Set(retainedItems.map((item) => item.price_column_id).filter((id): id is string => Boolean(id))));

  const { data: menuItems, error: menuItemsError } = itemIds.length > 0
    ? await supabase.from("menu_items").select("id, name").in("id", itemIds)
    : { data: [], error: null };
  if (menuItemsError) {
    redirectToMenuEditWithError(menuId, `기존 타임세일 메뉴 확인에 실패했어요: ${menuItemsError.message}`);
  }

  const { data: priceColumns, error: priceColumnsError } = priceColumnIds.length > 0
    ? await supabase.from("menu_category_price_columns").select("id, label").in("id", priceColumnIds)
    : { data: [], error: null };
  if (priceColumnsError) {
    redirectToMenuEditWithError(menuId, `기존 타임세일 옵션 컬럼 확인에 실패했어요: ${priceColumnsError.message}`);
  }

  const priceOptionIds = Array.from(new Set(retainedItems.map((item) => item.price_option_id).filter((id): id is string => Boolean(id))));
  const { data: priceOptions, error: priceOptionsError } = priceOptionIds.length > 0
    ? await supabase.from("menu_item_price_options").select("id, label").in("id", priceOptionIds)
    : { data: [], error: null };
  if (priceOptionsError) {
    redirectToMenuEditWithError(menuId, `기존 타임세일 옵션 가격 확인에 실패했어요: ${priceOptionsError.message}`);
  }

  const itemNameById = new Map((menuItems ?? []).map((item) => [item.id, item.name]));
  const priceLabelById = new Map([...(priceColumns ?? []), ...(priceOptions ?? [])].map((price) => [price.id, price.label]));
  const targetsByPromotionId = new Map<string, TimeSaleValidationEntry["targets"]>();
  retainedItems.forEach((item) => {
    const targets = targetsByPromotionId.get(item.promotion_id) ?? [];
    targets.push({
      menuItemId: item.menu_item_id,
      itemName: itemNameById.get(item.menu_item_id) ?? "메뉴",
      priceColumnId: getTimeSaleTargetPriceId(item),
      priceColumnLabel: priceLabelById.get(getTimeSaleTargetPriceId(item) ?? "") ?? null,
    });
    targetsByPromotionId.set(item.promotion_id, targets);
  });

  return existingPromotions
    .filter((promotion) => !excludedPromotionIds.has(promotion.id))
    .map((promotion) => ({
      id: promotion.id,
      name: promotion.name,
      scheduleType: promotion.schedule_type,
      startsAt: promotion.starts_at,
      endsAt: promotion.ends_at,
      dailyStartTime: promotion.daily_start_time,
      dailyEndTime: promotion.daily_end_time,
      targets: targetsByPromotionId.get(promotion.id) ?? [],
    }))
    .filter((entry) => entry.targets.length > 0);
}

async function syncPreparedTimeSaleTargets({
  supabase,
  menuId,
  promotionId,
  items,
  existingTargets,
  trace,
  promotionIndex,
}: {
  supabase: SupabaseServerClient;
  menuId: string;
  promotionId: string;
  items: PreparedTimeSaleTarget[];
  existingTargets: MenuPromotionItemRow[];
  trace?: MenuSaveTraceContext | null;
  promotionIndex?: number;
}) {
  const stageEnd = startMenuSaveTraceStage(trace, "time-sale-target-write", {
    operation: "function",
    table: "menu_promotion_items",
    promotionIndex: promotionIndex ?? null,
    entryCount: items.length,
    existingTargetCount: existingTargets.length,
  });
  const existingById = new Map(existingTargets.map((target) => [target.id, target]));
  const existingByKey = new Map(existingTargets.map((target) => [getPromotionItemTargetKey(target), target]));
  const keptTargetIds = new Set<string>();
  let updateQueryCount = 0;
  let insertQueryCount = 0;
  let deleteQueryCount = 0;
  let unchangedQueryCount = 0;
  let maxQueryElapsedMs = 0;
  let writeElapsedMs = 0;

  for (const item of items) {
    const key = `${item.menu_item_id}:${item.price_column_id ?? item.price_option_id ?? "single"}`;
    const existingTarget =
      item.targetId && existingById.has(item.targetId)
        ? existingById.get(item.targetId)
        : existingByKey.get(key);
    const payload: MenuPromotionItemUpdate = {
      menu_item_id: item.menu_item_id,
      price_column_id: item.price_column_id,
      // Only sent when an option is involved, so other sales still save on a database without the column.
      ...(item.price_option_id || existingTarget?.price_option_id ? { price_option_id: item.price_option_id ?? null } : {}),
      sale_price: item.sale_price,
      sale_price_label: item.sale_price_label,
      visible: item.visible,
      settings: item.settings,
    };

    if (existingTarget) {
      keptTargetIds.add(existingTarget.id);
      if (isMenuPromotionTargetUnchanged(existingTarget, payload)) {
        unchangedQueryCount += 1;
        continue;
      }

      updateQueryCount += 1;
      const queryStartedAtMs = Date.now();
      const { error } = await supabase
        .from("menu_promotion_items")
        .update(payload)
        .eq("id", existingTarget.id)
        .eq("promotion_id", promotionId);
      const updateElapsedMs = getMenuSaveTraceElapsedMs(queryStartedAtMs);
      writeElapsedMs += updateElapsedMs;
      maxQueryElapsedMs = Math.max(maxQueryElapsedMs, updateElapsedMs);
      logMenuSaveTrace(trace, {
        stage: "time-sale-target-write",
        status: error ? "error" : "success",
        operation: "update-target",
        table: "menu_promotion_items",
        promotionIndex: promotionIndex ?? null,
        queryIndex: updateQueryCount,
        rowCount: 1,
        elapsedMs: updateElapsedMs,
        ...getSafeSupabaseErrorFields(error),
      });
      if (error) {
        stageEnd("error", { operation: "update-target", queryIndex: updateQueryCount, ...getSafeSupabaseErrorFields(error) });
        redirectToMenuEditWithError(menuId, `타임세일 대상 메뉴 저장에 실패했어요: ${error.message}`);
      }
      continue;
    }

    const insertPayload: MenuPromotionItemInsert = {
      promotion_id: promotionId,
      menu_item_id: item.menu_item_id,
      price_column_id: item.price_column_id,
      ...(item.price_option_id ? { price_option_id: item.price_option_id } : {}),
      sale_price: item.sale_price,
      sale_price_label: item.sale_price_label,
      visible: item.visible,
      settings: item.settings,
    };
    insertQueryCount += 1;
    const queryStartedAtMs = Date.now();
    const { data, error } = await supabase.from("menu_promotion_items").insert(insertPayload).select("id").single();
    const insertElapsedMs = getMenuSaveTraceElapsedMs(queryStartedAtMs);
    writeElapsedMs += insertElapsedMs;
    maxQueryElapsedMs = Math.max(maxQueryElapsedMs, insertElapsedMs);
    logMenuSaveTrace(trace, {
      stage: "time-sale-target-write",
      status: error ? "error" : "success",
      operation: "insert-target",
      table: "menu_promotion_items",
      promotionIndex: promotionIndex ?? null,
      queryIndex: insertQueryCount,
      rowCount: data?.id ? 1 : 0,
      elapsedMs: insertElapsedMs,
      ...getSafeSupabaseErrorFields(error),
    });
    if (error) {
      stageEnd("error", { operation: "insert-target", queryIndex: insertQueryCount, ...getSafeSupabaseErrorFields(error) });
      redirectToMenuEditWithError(menuId, `타임세일 대상 메뉴 저장에 실패했어요: ${error.message}`);
    }
    if (data?.id) keptTargetIds.add(data.id);
  }

  const targetIdsToDelete = existingTargets.map((target) => target.id).filter((targetId) => !keptTargetIds.has(targetId)).sort();
  if (targetIdsToDelete.length > 0) {
    deleteQueryCount += 1;
    const queryStartedAtMs = Date.now();
    const { error } = await supabase
      .from("menu_promotion_items")
      .delete()
      .eq("promotion_id", promotionId)
      .in("id", targetIdsToDelete);
    const deleteElapsedMs = getMenuSaveTraceElapsedMs(queryStartedAtMs);
    writeElapsedMs += deleteElapsedMs;
    maxQueryElapsedMs = Math.max(maxQueryElapsedMs, deleteElapsedMs);
    logMenuSaveTrace(trace, {
      stage: "time-sale-target-write",
      status: error ? "error" : "success",
      operation: "delete-removed-target",
      table: "menu_promotion_items",
      promotionIndex: promotionIndex ?? null,
      queryIndex: deleteQueryCount,
      rowCount: targetIdsToDelete.length,
      elapsedMs: deleteElapsedMs,
      ...getSafeSupabaseErrorFields(error),
    });
    if (error) {
      stageEnd("error", { operation: "delete-removed-target", queryIndex: deleteQueryCount, ...getSafeSupabaseErrorFields(error) });
      redirectToMenuEditWithError(menuId, `타임세일 대상 메뉴 정리에 실패했어요: ${error.message}`);
    }
  }

  stageEnd("success", {
    updateQueryCount,
    insertQueryCount,
    deleteQueryCount,
    unchangedQueryCount,
    existingCount: existingTargets.length,
    keptTargetCount: keptTargetIds.size,
    deletedTargetCount: targetIdsToDelete.length,
    writeElapsedMs,
    maxQueryElapsedMs,
  });

  return {
    updateQueryCount,
    insertQueryCount,
    deleteQueryCount,
    unchangedQueryCount,
    existingCount: existingTargets.length,
    writeElapsedMs,
    maxQueryElapsedMs,
  };
}

async function syncMenuTimeSalesFromPayload({
  supabase,
  menuId,
  menuSite,
  payload,
  cafeAStarterResetFinalSavePayload,
  itemIdMap,
  priceColumnIdMap,
  priceOptionIdMap,
  deletedItemIdSet,
  trace,
}: {
  supabase: SupabaseServerClient;
  menuId: string;
  menuSite: MenuSite;
  payload: MenuTimeSaleSavePayload | null;
  cafeAStarterResetFinalSavePayload: CafeAStarterResetFinalSavePayload | null;
  itemIdMap: Map<string, string>;
  priceColumnIdMap: Map<string, string>;
  priceOptionIdMap: Map<string, string>;
  deletedItemIdSet: Set<string>;
  trace?: MenuSaveTraceContext | null;
}) {
  const stageEnd = startMenuSaveTraceStage(trace, "time-sale-save", {
    operation: "function",
    mode: payload?.mode ?? null,
    entryCount: payload?.entries.length ?? 0,
    deletedPromotionIdCount: payload?.deletedPromotionIds.length ?? 0,
  });
  let selectQueryCount = 0;
  let promotionUpdateQueryCount = 0;
  let promotionInsertQueryCount = 0;
  let promotionDeleteQueryCount = 0;
  let unchangedPromotionCount = 0;
  let targetUpdateQueryCount = 0;
  let targetInsertQueryCount = 0;
  let targetDeleteQueryCount = 0;
  let unchangedTargetCount = 0;
  let selectElapsedMs = 0;
  let writeElapsedMs = 0;
  let maxQueryElapsedMs = 0;
  if (!payload) {
    stageEnd("success", { skipped: true, reason: "no-payload" });
    return;
  }

  const canUseTimeSales = isTimeSaleTemplate(menuSite.template_key, menuSite.template_category);
  if (!canUseTimeSales) {
    if (payload.entries.length > 0 || payload.deletedPromotionIds.length > 0) {
      stageEnd("error", { reason: "unsupported-template", entryCount: payload.entries.length });
      redirectToMenuEditWithError(menuId, "이 템플릿에서는 타임세일을 사용할 수 없어요.");
    }
    stageEnd("success", { skipped: true, reason: "unsupported-template" });
    return;
  }

  if (payload.mode === "replace" && !cafeAStarterResetFinalSavePayload) {
    stageEnd("error", { reason: "replace-not-allowed" });
    redirectToMenuEditWithError(menuId, "타임세일 전체 교체는 오브커피 샘플 초기화 저장에서만 사용할 수 있어요.");
  }

  const normalizedDrafts = payload.entries.map((entry) => normalizeMenuTimeSaleDraft(menuId, entry));
  const persistedEntryCount = normalizedDrafts.filter((draft) => Boolean(draft.promotionId)).length;
  const newEntryCount = normalizedDrafts.length - persistedEntryCount;
  const normalizedTargetCount = normalizedDrafts.reduce((count, draft) => count + draft.targets.length, 0);
  logMenuSaveTrace(trace, {
    stage: "time-sale-save",
    status: "success",
    operation: "payload-normalized",
    mode: payload.mode,
    entryCount: normalizedDrafts.length,
    targetCount: normalizedTargetCount,
    persistedEntryCount,
    newEntryCount,
    deletedPromotionIdCount: payload.deletedPromotionIds.length,
  });
  const seenEntryKeys = new Set<string>();
  for (const draft of normalizedDrafts) {
    const entryKey = draft.promotionId ? `promotion:${draft.promotionId}` : draft.clientKey;
    if (seenEntryKeys.has(entryKey)) {
      redirectToMenuEditWithError(menuId, "같은 타임세일 저장 항목이 중복됐어요. 새로고침 후 다시 시도해 주세요.");
    }
    seenEntryKeys.add(entryKey);
  }
  const promotionIdsInEntries = new Set(normalizedDrafts.map((draft) => draft.promotionId).filter((id): id is string => Boolean(id)));
  const deletedPromotionIds = Array.from(new Set(payload.deletedPromotionIds.map((id) => normalizeDraftString(id)).filter(Boolean)));
  if (payload.mode === "replace" && deletedPromotionIds.length > 0) {
    redirectToMenuEditWithError(menuId, "오브커피 샘플 초기화에는 개별 타임세일 삭제 요청을 함께 보낼 수 없어요.");
  }
  const invalidDeletedPromotionId = deletedPromotionIds.find((id) => !isUuid(id));
  if (invalidDeletedPromotionId) {
    redirectToMenuEditWithError(menuId, "타임세일 삭제 요청 ID를 확인해 주세요.");
  }
  const deletedPromotionIdSet = new Set(deletedPromotionIds);
  const entryAlsoDeleted = Array.from(promotionIdsInEntries).find((promotionId) => deletedPromotionIdSet.has(promotionId));
  if (entryAlsoDeleted) {
    redirectToMenuEditWithError(menuId, "삭제할 타임세일과 저장할 타임세일이 중복됐어요. 새로고침 후 다시 시도해 주세요.");
  }

  selectQueryCount += 1;
  let queryStartedAtMs = Date.now();
  const { data: existingPromotionsData, error: existingPromotionsError } = await supabase
    .from("menu_promotions")
    .select("*")
    .eq("menu_site_id", menuId)
    .eq("type", TIME_SALE_TYPE);
  const existingPromotionsElapsedMs = getMenuSaveTraceElapsedMs(queryStartedAtMs);
  selectElapsedMs += existingPromotionsElapsedMs;
  maxQueryElapsedMs = Math.max(maxQueryElapsedMs, existingPromotionsElapsedMs);
  logMenuSaveTrace(trace, {
    stage: "time-sale-save",
    status: existingPromotionsError ? "error" : "success",
    operation: "select-existing-promotions",
    table: "menu_promotions",
    queryIndex: selectQueryCount,
    rowCount: existingPromotionsData?.length ?? 0,
    elapsedMs: existingPromotionsElapsedMs,
    ...getSafeSupabaseErrorFields(existingPromotionsError),
  });

  const missingPromotionTable =
    existingPromotionsError &&
    (existingPromotionsError.message.toLowerCase().includes("menu_promotions") ||
      existingPromotionsError.message.toLowerCase().includes("does not exist") ||
      existingPromotionsError.code === "42P01");
  if (missingPromotionTable) {
    if (payload.entries.length > 0 || deletedPromotionIds.length > 0) {
      stageEnd("error", { operation: "select-existing-promotions", reason: "missing-table" });
      redirectToMenuEditWithError(menuId, "타임세일 저장 테이블을 찾을 수 없어요.");
    }
    stageEnd("success", { skipped: true, reason: "missing-table" });
    return;
  }
  if (existingPromotionsError) {
    stageEnd("error", { operation: "select-existing-promotions", ...getSafeSupabaseErrorFields(existingPromotionsError) });
    redirectToMenuEditWithError(menuId, `타임세일 기존 설정 확인에 실패했어요: ${existingPromotionsError.message}`);
  }

  const existingPromotions = (existingPromotionsData ?? []) as MenuPromotionRow[];
  const existingPromotionIdSet = new Set(existingPromotions.map((promotion) => promotion.id));
  const existingPromotionById = new Map(existingPromotions.map((promotion) => [promotion.id, promotion]));
  const invalidEntryPromotionId = Array.from(promotionIdsInEntries).find((promotionId) => !existingPromotionIdSet.has(promotionId));
  if (invalidEntryPromotionId) {
    redirectToMenuEditWithError(menuId, "수정할 타임세일이 현재 메뉴판에 없어요. 새로고침 후 다시 시도해 주세요.");
  }
  const invalidDeletedOwnedId = deletedPromotionIds.find((promotionId) => !existingPromotionIdSet.has(promotionId));
  if (invalidDeletedOwnedId && payload.mode === "merge") {
    redirectToMenuEditWithError(menuId, "삭제할 타임세일이 현재 메뉴판에 없어요. 새로고침 후 다시 시도해 주세요.");
  }

  const existingPromotionIds = existingPromotions.map((promotion) => promotion.id);
  selectQueryCount += existingPromotionIds.length > 0 ? 1 : 0;
  queryStartedAtMs = Date.now();
  const { data: existingPromotionItemsData, error: existingPromotionItemsError } = existingPromotionIds.length > 0
    ? await supabase
        .from("menu_promotion_items")
        .select("*")
        .in("promotion_id", existingPromotionIds)
    : { data: [], error: null };
  const existingTargetsElapsedMs = getMenuSaveTraceElapsedMs(queryStartedAtMs);
  selectElapsedMs += existingTargetsElapsedMs;
  maxQueryElapsedMs = Math.max(maxQueryElapsedMs, existingTargetsElapsedMs);
  logMenuSaveTrace(trace, {
    stage: "time-sale-save",
    status: existingPromotionItemsError ? "error" : "success",
    operation: "select-existing-targets-for-menu",
    table: "menu_promotion_items",
    queryIndex: selectQueryCount,
    rowCount: existingPromotionItemsData?.length ?? 0,
    elapsedMs: existingTargetsElapsedMs,
    ...getSafeSupabaseErrorFields(existingPromotionItemsError),
  });
  if (existingPromotionItemsError) {
    stageEnd("error", { operation: "select-existing-targets-for-menu", ...getSafeSupabaseErrorFields(existingPromotionItemsError) });
    redirectToMenuEditWithError(menuId, `타임세일 기존 대상 확인에 실패했어요: ${existingPromotionItemsError.message}`);
  }
  const existingPromotionItems = (existingPromotionItemsData ?? []) as MenuPromotionItemRow[];
  const existingTargetsByPromotionId = new Map<string, MenuPromotionItemRow[]>();
  existingPromotionItems.forEach((item) => {
    const targets = existingTargetsByPromotionId.get(item.promotion_id) ?? [];
    targets.push(item);
    existingTargetsByPromotionId.set(item.promotion_id, targets);
  });

  const preparedTimeSales: PreparedTimeSale[] = [];
  const promotionIdsToDeleteBecauseEmpty: string[] = [];
  for (const draft of normalizedDrafts) {
    const prepared = await prepareMenuTimeSaleForSave({
      supabase,
      menuId,
      draft,
      itemIdMap,
      priceColumnIdMap,
      priceOptionIdMap,
      dining: isAubeTableTemplate(menuSite.template_key),
      deletedItemIdSet,
      existingPromotionIdSet,
      trace,
    });
    if (!prepared) {
      if (draft.promotionId) promotionIdsToDeleteBecauseEmpty.push(draft.promotionId);
      continue;
    }
    if (prepared.validationEntry.targets.length > 0) {
      preparedTimeSales.push(prepared);
    }
  }

  const effectiveDeletedPromotionIds = new Set([
    ...deletedPromotionIds,
    ...promotionIdsToDeleteBecauseEmpty,
  ]);
  const nextPromotionCount =
    payload.mode === "replace"
      ? preparedTimeSales.length
      : existingPromotions.filter((promotion) => !promotionIdsInEntries.has(promotion.id) && !effectiveDeletedPromotionIds.has(promotion.id)).length +
        preparedTimeSales.length;
  const limitError = validateTimeSaleLimit(nextPromotionCount);
  if (limitError) {
    redirectToMenuEditWithError(menuId, limitError);
  }

  const excludedFromExistingValidation = new Set<string>([
    ...Array.from(promotionIdsInEntries),
    ...Array.from(effectiveDeletedPromotionIds),
  ]);
  const existingValidationEntries = payload.mode === "replace"
    ? []
    : await buildExistingTimeSaleValidationEntries({
        supabase,
        menuId,
        existingPromotions,
        existingPromotionItems,
        excludedPromotionIds: excludedFromExistingValidation,
      });
  const overlapError = findOverlappingTimeSales([
    ...existingValidationEntries,
    ...preparedTimeSales.map((entry) => entry.validationEntry),
  ]);
  if (overlapError) {
    redirectToMenuEditWithError(menuId, overlapError);
  }

  if (payload.mode === "replace") {
    await deleteMenuTimeSalePromotions(supabase, menuId);
  }

  for (const [promotionIndex, preparedTimeSale] of preparedTimeSales.entries()) {
    let promotionId = preparedTimeSale.promotionId ?? "";
    if (promotionId) {
      const existingPromotion = existingPromotionById.get(promotionId);
      if (existingPromotion && isMenuPromotionUnchanged(existingPromotion, preparedTimeSale.promotion)) {
        unchangedPromotionCount += 1;
      } else {
        promotionUpdateQueryCount += 1;
        const updatePayload: MenuPromotionUpdate = {
          ...preparedTimeSale.promotion,
          updated_at: new Date().toISOString(),
        };
        delete updatePayload.menu_site_id;
        delete updatePayload.type;
        queryStartedAtMs = Date.now();
        const { error } = await supabase
          .from("menu_promotions")
          .update(updatePayload)
          .eq("id", promotionId)
          .eq("menu_site_id", menuId)
          .eq("type", TIME_SALE_TYPE);
        const updateElapsedMs = getMenuSaveTraceElapsedMs(queryStartedAtMs);
        writeElapsedMs += updateElapsedMs;
        maxQueryElapsedMs = Math.max(maxQueryElapsedMs, updateElapsedMs);
        logMenuSaveTrace(trace, {
          stage: "time-sale-save",
          status: error ? "error" : "success",
          operation: "update-promotion",
          table: "menu_promotions",
          promotionIndex,
          queryIndex: promotionUpdateQueryCount,
          rowCount: 1,
          elapsedMs: updateElapsedMs,
          unchangedRewrite: false,
          ...getSafeSupabaseErrorFields(error),
        });
        if (error) {
          stageEnd("error", { operation: "update-promotion", queryIndex: promotionUpdateQueryCount, ...getSafeSupabaseErrorFields(error) });
          redirectToMenuEditWithError(menuId, `타임세일 설정 저장에 실패했어요: ${error.message}`);
        }
      }
    } else {
      const insertPayload: MenuPromotionInsert = {
        ...preparedTimeSale.promotion,
        menu_site_id: menuId,
        type: TIME_SALE_TYPE,
      };
      promotionInsertQueryCount += 1;
      queryStartedAtMs = Date.now();
      const { data, error } = await supabase.from("menu_promotions").insert(insertPayload).select("id").single();
      const insertElapsedMs = getMenuSaveTraceElapsedMs(queryStartedAtMs);
      writeElapsedMs += insertElapsedMs;
      maxQueryElapsedMs = Math.max(maxQueryElapsedMs, insertElapsedMs);
      logMenuSaveTrace(trace, {
        stage: "time-sale-save",
        status: error ? "error" : "success",
        operation: "insert-promotion",
        table: "menu_promotions",
        promotionIndex,
        queryIndex: promotionInsertQueryCount,
        rowCount: data?.id ? 1 : 0,
        elapsedMs: insertElapsedMs,
        ...getSafeSupabaseErrorFields(error),
      });
      if (error) {
        stageEnd("error", { operation: "insert-promotion", queryIndex: promotionInsertQueryCount, ...getSafeSupabaseErrorFields(error) });
        redirectToMenuEditWithError(menuId, `타임세일 설정 생성에 실패했어요: ${error.message}`);
      }
      promotionId = data?.id ?? "";
      if (!promotionId) {
        redirectToMenuEditWithError(menuId, "타임세일 설정을 저장할 수 없어요.");
      }
    }

    const targetSummary = await syncPreparedTimeSaleTargets({
      supabase,
      menuId,
      promotionId,
      items: preparedTimeSale.items,
      existingTargets: payload.mode === "replace" ? [] : existingTargetsByPromotionId.get(promotionId) ?? [],
      trace,
      promotionIndex,
    });
    targetUpdateQueryCount += targetSummary.updateQueryCount;
    targetInsertQueryCount += targetSummary.insertQueryCount;
    targetDeleteQueryCount += targetSummary.deleteQueryCount;
    unchangedTargetCount += targetSummary.unchangedQueryCount;
    writeElapsedMs += targetSummary.writeElapsedMs;
    maxQueryElapsedMs = Math.max(maxQueryElapsedMs, targetSummary.maxQueryElapsedMs);
  }

  if (payload.mode === "merge") {
    const promotionIdsToDelete = Array.from(effectiveDeletedPromotionIds).sort();
    if (promotionIdsToDelete.length > 0) {
      promotionDeleteQueryCount += 1;
      queryStartedAtMs = Date.now();
      await deleteSpecificMenuTimeSalePromotions(supabase, menuId, promotionIdsToDelete);
      const deleteElapsedMs = getMenuSaveTraceElapsedMs(queryStartedAtMs);
      writeElapsedMs += deleteElapsedMs;
      maxQueryElapsedMs = Math.max(maxQueryElapsedMs, deleteElapsedMs);
      logMenuSaveTrace(trace, {
        stage: "time-sale-save",
        status: "success",
        operation: "delete-explicit-promotions",
        table: "menu_promotions",
        queryIndex: promotionDeleteQueryCount,
        rowCount: promotionIdsToDelete.length,
        elapsedMs: deleteElapsedMs,
      });
    }
  }

  await cleanupZeroTargetTimeSalePromotions(supabase, menuId);
  stageEnd("success", {
    mode: payload.mode,
    entryCount: normalizedDrafts.length,
    targetCount: normalizedTargetCount,
    persistedEntryCount,
    newEntryCount,
    selectQueryCount,
    selectElapsedMs,
    writeElapsedMs,
    promotionUpdateQueryCount,
    promotionInsertQueryCount,
    promotionDeleteQueryCount,
    unchangedPromotionCount,
    targetUpdateQueryCount,
    targetInsertQueryCount,
    targetDeleteQueryCount,
    unchangedTargetCount,
    existingPromotionCount: existingPromotions.length,
    existingTargetCount: existingPromotionItems.length,
    preparedTimeSaleCount: preparedTimeSales.length,
    unchangedPromotionRewrite: false,
    maxQueryElapsedMs,
  });
}

async function syncBasicCategoryPriceColumnsFromDrafts({
  supabase,
  menuId,
  categoryDrafts,
  categoryIdMap,
  categoryIdDeleteSet,
  canManageCategoryPriceColumns,
  maxColumns,
}: {
  supabase: SupabaseServerClient;
  menuId: string;
  categoryDrafts: MenuManagementBasicCategoryDraft[];
  categoryIdMap: Map<string, string>;
  categoryIdDeleteSet: Set<string>;
  canManageCategoryPriceColumns: boolean;
  maxColumns: number;
}) {
  const priceColumnIdMap = new Map<string, string>();
  const draftsWithColumns = categoryDrafts.filter((category) => Array.isArray(category.priceColumns));
  if (!canManageCategoryPriceColumns) {
    const hasColumnPayload = draftsWithColumns.some((category) => (category.priceColumns ?? []).length > 0);
    if (hasColumnPayload) {
      redirectToMenuEditWithError(menuId, "이 템플릿에서는 가격 옵션 컬럼을 사용할 수 없어요.");
    }
    return priceColumnIdMap;
  }

  const activeDrafts = draftsWithColumns
    .map((category) => {
      const draftCategoryId = normalizeDraftString(category.id);
      const resolvedCategoryId = categoryIdMap.get(draftCategoryId) ?? draftCategoryId;
      return {
        draftCategoryId,
        categoryId: resolvedCategoryId,
        columns: normalizeBasicPriceColumnDrafts(menuId, category.priceColumns, maxColumns),
      };
    })
    .filter((category) => category.categoryId && !categoryIdDeleteSet.has(category.draftCategoryId) && !categoryIdDeleteSet.has(category.categoryId));

  if (activeDrafts.length === 0) return priceColumnIdMap;

  const categoryIds = activeDrafts.map((category) => category.categoryId);
  const { data: categoriesData, error: categoriesError } = await supabase
    .from("menu_categories")
    .select("id")
    .eq("menu_site_id", menuId)
    .in("id", categoryIds);

  if (categoriesError) {
    redirectToMenuEditWithError(menuId, `가격 옵션 컬럼 카테고리 확인에 실패했어요: ${categoriesError.message}`);
  }

  const categoryIdSet = new Set((categoriesData ?? []).map((category) => category.id));
  const invalidCategory = activeDrafts.find((category) => !categoryIdSet.has(category.categoryId));
  if (invalidCategory) {
    redirectToMenuEditWithError(menuId, "가격 옵션 컬럼을 저장할 카테고리를 찾지 못했어요.");
  }

  const { data: existingColumns, error: existingColumnsError } = await supabase
    .from("menu_category_price_columns")
    .select("id, category_id")
    .eq("menu_site_id", menuId)
    .in("category_id", categoryIds);

  if (existingColumnsError) {
    redirectToMenuEditWithError(menuId, `가격 옵션 컬럼 기존 값 확인에 실패했어요: ${existingColumnsError.message}`);
  }

  const existingByCategoryId = new Map<string, { id: string; category_id: string }[]>();
  (existingColumns ?? []).forEach((column) => {
    const entries = existingByCategoryId.get(column.category_id) ?? [];
    entries.push(column);
    existingByCategoryId.set(column.category_id, entries);
  });

  for (const draft of activeDrafts) {
    const existingForCategory = existingByCategoryId.get(draft.categoryId) ?? [];
    const existingIdSet = new Set(existingForCategory.map((column) => column.id));
    const nextIds = new Set(draft.columns.map((column) => column.id).filter((id): id is string => Boolean(id)));
    const idsToDelete = existingForCategory.map((column) => column.id).filter((id) => !nextIds.has(id));

    if (idsToDelete.length > 0) {
      const { error } = await supabase
        .from("menu_category_price_columns")
        .delete()
        .eq("menu_site_id", menuId)
        .eq("category_id", draft.categoryId)
        .in("id", idsToDelete);
      if (error) {
        redirectToMenuEditWithError(menuId, `가격 옵션 컬럼 삭제에 실패했어요: ${error.message}`);
      }
    }

    for (const column of draft.columns) {
      if (column.id && existingIdSet.has(column.id)) {
        priceColumnIdMap.set(column.id, column.id);
        const payload: MenuCategoryPriceColumnUpdate = {
          key: column.key,
          label: column.label,
          visible: column.visible,
          sort_order: column.sortOrder,
          updated_at: new Date().toISOString(),
        };
        const { error } = await supabase
          .from("menu_category_price_columns")
          .update(payload)
          .eq("id", column.id)
          .eq("menu_site_id", menuId)
          .eq("category_id", draft.categoryId);
        if (error) {
          redirectToMenuEditWithError(menuId, `가격 옵션 컬럼 저장에 실패했어요: ${error.message}`);
        }
        continue;
      }

      const payload: MenuCategoryPriceColumnInsert = {
        menu_site_id: menuId,
        category_id: draft.categoryId,
        key: column.key,
        label: column.label,
        visible: column.visible,
        sort_order: column.sortOrder,
        settings: {},
      };
      const { data, error } = await supabase.from("menu_category_price_columns").insert(payload).select("id").single();
      if (error) {
        redirectToMenuEditWithError(menuId, `가격 옵션 컬럼 생성에 실패했어요: ${error.message}`);
      }
      if (column.id && data?.id) {
        priceColumnIdMap.set(column.id, data.id);
      }
    }
  }

  return priceColumnIdMap;
}

async function syncBasicItemPriceColumnValuesFromDrafts({
  supabase,
  menuId,
  itemDrafts,
  itemIdMap,
  priceColumnIdMap,
  deletedItemIdSet,
  categoryIdDeleteSet,
  canManageCategoryPriceColumns,
  trace,
}: {
  supabase: SupabaseServerClient;
  menuId: string;
  itemDrafts: MenuManagementBasicItemDraft[];
  itemIdMap: Map<string, string>;
  priceColumnIdMap: Map<string, string>;
  deletedItemIdSet: Set<string>;
  categoryIdDeleteSet: Set<string>;
  canManageCategoryPriceColumns: boolean;
  trace?: MenuSaveTraceContext | null;
}) {
  const stageEnd = startMenuSaveTraceStage(trace, "item-price-column-values-save", {
    operation: "function",
    table: "menu_item_price_column_values",
    draftItemCount: itemDrafts.length,
  });
  let updateQueryCount = 0;
  let insertQueryCount = 0;
  let deleteQueryCount = 0;
  let unchangedQueryCount = 0;
  let selectElapsedMs = 0;
  let writeElapsedMs = 0;
  let maxQueryElapsedMs = 0;
  const draftsWithValues = itemDrafts.filter((item) => Array.isArray(item.priceColumnValues));
  if (!canManageCategoryPriceColumns) {
    const hasValuePayload = draftsWithValues.some((item) => (item.priceColumnValues ?? []).length > 0);
    if (hasValuePayload) {
      stageEnd("error", { reason: "unsupported-price-columns", draftsWithValues: draftsWithValues.length });
      redirectToMenuEditWithError(menuId, "이 템플릿에서는 옵션 컬럼 가격을 사용할 수 없어요.");
    }
    stageEnd("success", { skipped: true, reason: "unsupported-price-columns", draftsWithValues: draftsWithValues.length });
    return;
  }

  const activeDrafts = draftsWithValues
    .map((item) => {
      const draftItemId = normalizeDraftString(item.id);
      const resolvedItemId = itemIdMap.get(draftItemId) ?? draftItemId;
      const categoryId = normalizeDraftString(item.categoryId);
      return {
        draftItemId,
        itemId: resolvedItemId,
        categoryId,
        values: normalizeItemPriceColumnValueDrafts(menuId, item.priceColumnValues).map((value) => ({
          ...value,
          priceColumnId: priceColumnIdMap.get(value.priceColumnId) ?? value.priceColumnId,
        })),
      };
    })
    .filter((item) => item.itemId && !deletedItemIdSet.has(item.draftItemId) && !deletedItemIdSet.has(item.itemId) && !categoryIdDeleteSet.has(item.categoryId));

  if (activeDrafts.length === 0) {
    stageEnd("success", { skipped: true, reason: "no-active-drafts", draftsWithValues: draftsWithValues.length });
    return;
  }

  const itemIds = activeDrafts.map((item) => item.itemId);
  logMenuSaveTrace(trace, {
    stage: "item-price-column-values-save",
    status: "start",
    operation: "select-items",
    table: "menu_items",
    rowCount: itemIds.length,
  });
  let queryStartedAtMs = Date.now();
  const { data: menuItems, error: menuItemsError } = await supabase
    .from("menu_items")
    .select("id, category_id")
    .eq("menu_site_id", menuId)
    .in("id", itemIds);
  const menuItemsElapsedMs = getMenuSaveTraceElapsedMs(queryStartedAtMs);
  selectElapsedMs += menuItemsElapsedMs;
  maxQueryElapsedMs = Math.max(maxQueryElapsedMs, menuItemsElapsedMs);
  logMenuSaveTrace(trace, {
    stage: "item-price-column-values-save",
    status: menuItemsError ? "error" : "success",
    operation: "select-items",
    table: "menu_items",
    rowCount: menuItems?.length ?? 0,
    elapsedMs: menuItemsElapsedMs,
    ...getSafeSupabaseErrorFields(menuItemsError),
  });

  if (menuItemsError) {
    stageEnd("error", { operation: "select-items", ...getSafeSupabaseErrorFields(menuItemsError) });
    redirectToMenuEditWithError(menuId, `옵션 컬럼 가격 아이템 확인에 실패했어요: ${menuItemsError.message}`);
  }

  const itemCategoryById = new Map((menuItems ?? []).map((item) => [item.id, item.category_id]));
  const invalidItem = activeDrafts.find((item) => !itemCategoryById.has(item.itemId));
  if (invalidItem) {
    redirectToMenuEditWithError(menuId, "옵션 컬럼 가격을 저장할 아이템을 찾지 못했어요.");
  }

  const priceColumnIds = Array.from(new Set(activeDrafts.flatMap((item) => item.values.map((value) => value.priceColumnId))));
  queryStartedAtMs = Date.now();
  const { data: priceColumns, error: priceColumnsError } = priceColumnIds.length > 0
    ? await supabase
        .from("menu_category_price_columns")
        .select("id, category_id")
        .eq("menu_site_id", menuId)
        .in("id", priceColumnIds)
    : { data: [], error: null };
  const priceColumnsElapsedMs = getMenuSaveTraceElapsedMs(queryStartedAtMs);
  selectElapsedMs += priceColumnsElapsedMs;
  maxQueryElapsedMs = Math.max(maxQueryElapsedMs, priceColumnsElapsedMs);
  logMenuSaveTrace(trace, {
    stage: "item-price-column-values-save",
    status: priceColumnsError ? "error" : "success",
    operation: "select-price-columns",
    table: "menu_category_price_columns",
    rowCount: priceColumns?.length ?? 0,
    elapsedMs: priceColumnsElapsedMs,
    ...getSafeSupabaseErrorFields(priceColumnsError),
  });

  if (priceColumnsError) {
    stageEnd("error", { operation: "select-price-columns", ...getSafeSupabaseErrorFields(priceColumnsError) });
    redirectToMenuEditWithError(menuId, `옵션 컬럼 확인에 실패했어요: ${priceColumnsError.message}`);
  }

  const columnCategoryById = new Map((priceColumns ?? []).map((column) => [column.id, column.category_id]));
  for (const draft of activeDrafts) {
    const itemCategoryId = itemCategoryById.get(draft.itemId) ?? "";
    for (const value of draft.values) {
      const columnCategoryId = columnCategoryById.get(value.priceColumnId);
      if (!columnCategoryId) {
        redirectToMenuEditWithError(menuId, "옵션 컬럼 가격을 저장할 컬럼을 찾지 못했어요.");
      }
      if (columnCategoryId !== itemCategoryId) {
        redirectToMenuEditWithError(menuId, "아이템이 속한 카테고리의 옵션 컬럼 가격만 저장할 수 있어요.");
      }
    }
  }

  queryStartedAtMs = Date.now();
  const { data: existingValues, error: existingValuesError } = await supabase
    .from("menu_item_price_column_values")
    .select("id, menu_item_id, price_column_id, price, price_label, visible")
    .in("menu_item_id", itemIds);
  const existingValuesElapsedMs = getMenuSaveTraceElapsedMs(queryStartedAtMs);
  selectElapsedMs += existingValuesElapsedMs;
  maxQueryElapsedMs = Math.max(maxQueryElapsedMs, existingValuesElapsedMs);
  logMenuSaveTrace(trace, {
    stage: "item-price-column-values-save",
    status: existingValuesError ? "error" : "success",
    operation: "select-existing",
    table: "menu_item_price_column_values",
    rowCount: existingValues?.length ?? 0,
    elapsedMs: existingValuesElapsedMs,
    ...getSafeSupabaseErrorFields(existingValuesError),
  });

  if (existingValuesError) {
    stageEnd("error", { operation: "select-existing", ...getSafeSupabaseErrorFields(existingValuesError) });
    redirectToMenuEditWithError(menuId, `기존 옵션 컬럼 가격 확인에 실패했어요: ${existingValuesError.message}`);
  }

  const existingByItemId = new Map<string, MenuItemPriceColumnValueRow[]>();
  (existingValues ?? []).forEach((value) => {
    const entries = existingByItemId.get(value.menu_item_id) ?? [];
    entries.push(value as MenuItemPriceColumnValueRow);
    existingByItemId.set(value.menu_item_id, entries);
  });

  for (const draft of activeDrafts) {
    const existingForItem = existingByItemId.get(draft.itemId) ?? [];
    const existingById = new Map(existingForItem.map((value) => [value.id, value]));
    const existingByKey = new Map(existingForItem.map((value) => [`${value.menu_item_id}:${value.price_column_id}`, value]));
    const keptExistingValueIds = new Set<string>();

    for (const value of draft.values) {
      const existingValue =
        value.id && existingById.has(value.id)
          ? existingById.get(value.id)
          : existingByKey.get(`${draft.itemId}:${value.priceColumnId}`);

      if (existingValue) {
        keptExistingValueIds.add(existingValue.id);
        const payloadWithoutTimestamp: MenuItemPriceColumnValueUpdate = {
          price_column_id: value.priceColumnId,
          price: value.price,
          price_label: value.priceLabel,
          visible: value.visible,
        };
        if (isMenuItemPriceColumnValueUnchanged(existingValue, payloadWithoutTimestamp)) {
          unchangedQueryCount += 1;
          continue;
        }

        updateQueryCount += 1;
        const payload: MenuItemPriceColumnValueUpdate = {
          ...payloadWithoutTimestamp,
          updated_at: new Date().toISOString(),
        };
        queryStartedAtMs = Date.now();
        const { error } = await supabase
          .from("menu_item_price_column_values")
          .update(payload)
          .eq("id", existingValue.id)
          .eq("menu_item_id", draft.itemId);
        const updateElapsedMs = getMenuSaveTraceElapsedMs(queryStartedAtMs);
        writeElapsedMs += updateElapsedMs;
        maxQueryElapsedMs = Math.max(maxQueryElapsedMs, updateElapsedMs);
        logMenuSaveTrace(trace, {
          stage: "item-price-column-values-save",
          status: error ? "error" : "success",
          operation: "update",
          table: "menu_item_price_column_values",
          queryIndex: updateQueryCount,
          rowCount: 1,
          elapsedMs: updateElapsedMs,
          ...getSafeSupabaseErrorFields(error),
        });
        if (error) {
          stageEnd("error", { operation: "update", queryIndex: updateQueryCount, ...getSafeSupabaseErrorFields(error) });
          redirectToMenuEditWithError(menuId, `옵션 컬럼 가격 저장에 실패했어요: ${error.message}`);
        }
        continue;
      }

      insertQueryCount += 1;
      const payload: MenuItemPriceColumnValueInsert = {
        menu_item_id: draft.itemId,
        price_column_id: value.priceColumnId,
        price: value.price,
        price_label: value.priceLabel,
        visible: value.visible,
        settings: {},
      };
      queryStartedAtMs = Date.now();
      const { error } = await supabase.from("menu_item_price_column_values").insert(payload);
      const insertElapsedMs = getMenuSaveTraceElapsedMs(queryStartedAtMs);
      writeElapsedMs += insertElapsedMs;
      maxQueryElapsedMs = Math.max(maxQueryElapsedMs, insertElapsedMs);
      logMenuSaveTrace(trace, {
        stage: "item-price-column-values-save",
        status: error ? "error" : "success",
        operation: "insert",
        table: "menu_item_price_column_values",
        queryIndex: insertQueryCount,
        rowCount: 1,
        elapsedMs: insertElapsedMs,
        ...getSafeSupabaseErrorFields(error),
      });
      if (error) {
        stageEnd("error", { operation: "insert", queryIndex: insertQueryCount, ...getSafeSupabaseErrorFields(error) });
        redirectToMenuEditWithError(menuId, `옵션 컬럼 가격 생성에 실패했어요: ${error.message}`);
      }
    }

    const idsToDelete = existingForItem
      .map((value) => value.id)
      .filter((id) => !keptExistingValueIds.has(id))
      .sort();

    if (idsToDelete.length > 0) {
      deleteQueryCount += 1;
      queryStartedAtMs = Date.now();
      const { error } = await supabase
        .from("menu_item_price_column_values")
        .delete()
        .in("id", idsToDelete);
      const deleteElapsedMs = getMenuSaveTraceElapsedMs(queryStartedAtMs);
      writeElapsedMs += deleteElapsedMs;
      maxQueryElapsedMs = Math.max(maxQueryElapsedMs, deleteElapsedMs);
      logMenuSaveTrace(trace, {
        stage: "item-price-column-values-save",
        status: error ? "error" : "success",
        operation: "delete",
        table: "menu_item_price_column_values",
        queryIndex: deleteQueryCount,
        rowCount: idsToDelete.length,
        elapsedMs: deleteElapsedMs,
        ...getSafeSupabaseErrorFields(error),
      });
      if (error) {
        stageEnd("error", { operation: "delete", queryIndex: deleteQueryCount, ...getSafeSupabaseErrorFields(error) });
        redirectToMenuEditWithError(menuId, `옵션 컬럼 가격 삭제에 실패했어요: ${error.message}`);
      }
    }
  }

  stageEnd("success", {
    activeDraftCount: activeDrafts.length,
    uniqueItemCount: itemIds.length,
    uniquePriceColumnCount: priceColumnIds.length,
    updateQueryCount,
    insertQueryCount,
    deleteQueryCount,
    unchangedQueryCount,
    existingCount: existingValues?.length ?? 0,
    selectElapsedMs,
    writeElapsedMs,
    maxQueryElapsedMs,
  });
}

export async function saveMenuManagementBasicDraftAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const trace = createMenuSaveTrace(menuId);
  const actionEnd = startMenuSaveTraceStage(trace, "action", { operation: "saveMenuManagementBasicDraftAction" });
  const authorizationEnd = startMenuSaveTraceStage(trace, "authorization");
  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  authorizationEnd("success", { templateKey: menuSite.template_key, status: menuSite.status });
  const formParseEnd = startMenuSaveTraceStage(trace, "form-parse");
  const templateCapabilities = getTemplateCapabilities(menuSite.template_key);
  const isAubeTable = isAubeTableTemplate(menuSite.template_key);
  const menuWidgetFinalSaveDraftPayload = parseMenuWidgetFinalSavePayloadFromForm(
    menuId,
    formData,
    templateCapabilities.menuWidgets.enabled,
  );
  const cafeAStarterResetFinalSavePayload = parseCafeAStarterResetFinalSavePayloadFromForm({
    menuId,
    formData,
    menuSite,
  });
  const parsedMenuTimeSaleSavePayload = parseMenuTimeSaleSavePayloadFromForm(menuId, formData);
  const menuTimeSaleSavePayload =
    parsedMenuTimeSaleSavePayload ??
    (cafeAStarterResetFinalSavePayload
      ? createMenuTimeSaleSavePayloadFromCafeAStarterResetSnapshot(cafeAStarterResetFinalSavePayload.snapshot)
      : null);
  if (cafeAStarterResetFinalSavePayload && menuTimeSaleSavePayload?.mode !== "replace") {
    redirectToMenuEditWithError(menuId, "오브커피 샘플 타임세일 저장 방식이 올바르지 않아요.");
  }
  const maxPriceOptionsPerItem = getMaxPriceOptionsPerItem(templateCapabilities);
  const now = new Date().toISOString();
  const pageDrafts = parseDraftArray<MenuManagementBasicPageDraft>(formData, "page_basic_drafts");
  let categoryDrafts = parseDraftArray<MenuManagementBasicCategoryDraft>(formData, "category_basic_drafts");
  const itemDrafts = parseDraftArray<MenuManagementBasicItemDraft>(formData, "item_basic_drafts");
  const supportsOrderCustomization = getDiningTemplateFeatures(menuSite.template_key).order;
  if (supportsOrderCustomization) {
    for (const item of itemDrafts) {
      if (item.orderCustomization === undefined) continue;
      try {
        item.orderCustomization = parseMenuOrderCustomization(item.orderCustomization);
      } catch (error) {
        redirectToMenuEditWithError(menuId, error instanceof Error ? error.message : "상품 옵션을 확인해 주세요.");
      }
    }
  }
  // Order options of a 코스 (priced category). A group that is not a course keeps nothing orderable, so it saves empty.
  const courseOrderGroupsByDraftId = new Map<string, MenuOrderOptionGroup[]>();
  if (isAubeTable) {
    for (const category of categoryDrafts) {
      if (category.courseOrderGroups === undefined) continue;
      const isCourse = Number(normalizeDraftString(category.coursePrice)) > 0;
      try {
        courseOrderGroupsByDraftId.set(normalizeDraftString(category.id), isCourse ? parseCourseOrderGroups(category.courseOrderGroups) : []);
      } catch (error) {
        redirectToMenuEditWithError(menuId, error instanceof Error ? error.message : "코스 주문 옵션을 확인해 주세요.");
      }
    }
  }
  const deletedPageIds = parseDraftStringArray(formData, "deleted_page_ids");
  const deletedCategoryIds = parseDraftStringArray(formData, "deleted_category_ids");
  const deletedItemIds = parseDraftStringArray(formData, "deleted_item_ids");
  formParseEnd("success", {
    pageDraftCount: pageDrafts.length,
    categoryDraftCount: categoryDrafts.length,
    itemDraftCount: itemDrafts.length,
    deletedPageCount: deletedPageIds.length,
    deletedCategoryCount: deletedCategoryIds.length,
    deletedItemCount: deletedItemIds.length,
    hasWidgetPayload: Boolean(menuWidgetFinalSaveDraftPayload),
    hasTimeSalePayload: Boolean(menuTimeSaleSavePayload),
  });
  const atomicValidationEnd = startMenuSaveTraceStage(trace, "atomic-payload-validation", {
    hasStarterResetPayload: Boolean(cafeAStarterResetFinalSavePayload),
    hasWidgetPayload: Boolean(menuWidgetFinalSaveDraftPayload),
    hasTimeSalePayload: Boolean(menuTimeSaleSavePayload),
  });
  const productKey = await getLatestProductKeyForMenuSite(supabase, menuId);
  const menuEditorCapabilities = getMenuEditorCapabilitiesForMenuSite(productKey, getTemplateType(menuSite.template_key), {
    supportsMultiPage: templateCapabilities.multiPage?.enabled === true,
  });
  const canManageMenuPages = menuEditorCapabilities.canManageMenuPages;
  const canConfigureDisplayPages = canManageMenuPages && menuEditorCapabilities.supportsDisplayPageTypes;
  const usesCategoryPriceOptionColumns = Boolean(templateCapabilities.categoryPriceOptionColumns && templateCapabilities.priceOptions);
  const basicPricingCapabilities = getBasicPricingCapabilities(menuSite.template_key);
  const canManageCategoryPriceColumns = basicPricingCapabilities.supportsBasicPriceColumns;
  if (supportsOrderCustomization) {
    const categoriesById = new Map(categoryDrafts.map(category => [category.id, category]));
    for (const item of itemDrafts) {
      const scope = item.orderCustomization?.groups?.length
        ? [...new Set(item.orderCustomization.groups.flatMap(group => group.priceColumnIds ?? []))]
        : item.orderCustomization?.priceColumnIds;
      if (!scope?.length) continue;
      const category = categoriesById.get(item.categoryId ?? "");
      const columns = normalizeBasicPriceColumnDrafts(menuId, category?.priceColumns, basicPricingCapabilities.maxCategoryPriceColumns);
      const prices = normalizeItemPriceColumnValueDrafts(menuId, item.priceColumnValues);
      if (!canManageCategoryPriceColumns || scope.some(id =>
        !columns.some(column => column.id === id && column.visible)
        || !prices.some(price => price.priceColumnId === id && price.visible)
      )) {
        redirectToMenuEditWithError(menuId, "가격이 입력된 옵션 중 상품 옵션을 적용할 항목을 선택해 주세요.");
      }
    }
  }
  const supportsPriceDisplayMode = basicPricingCapabilities.supportsPriceDisplayMode;
  const supportsPriceNote = basicPricingCapabilities.supportsPriceNote;
  const supportsPriceNoteWithPriceColumns = basicPricingCapabilities.supportsPriceNoteWithPriceColumns;
  const pageManagementBlockedMessage = "베이직은 하나의 메뉴 구성으로 제공되어 페이지를 추가, 수정, 복사, 삭제하거나 정렬할 수 없어요.";
  const pcTabletLayoutModeInput = formData.get("pc_tablet_layout_mode");
  const shouldSavePcTabletLayoutMode =
    typeof pcTabletLayoutModeInput === "string" && supportsPcTabletLayoutMode(menuSite.template_key);
  const priceDisplayModeInput = formData.get("price_display_mode");
  const shouldValidatePriceDisplayMode = supportsPriceDisplayMode && typeof priceDisplayModeInput === "string";
  if (shouldValidatePriceDisplayMode && !isPriceDisplayMode(priceDisplayModeInput)) {
    redirectToMenuEditWithError(menuId, "가격 표시 형식을 확인해 주세요.");
  }
  const nextPriceDisplayMode =
    supportsPriceDisplayMode && isPriceDisplayMode(priceDisplayModeInput) ? priceDisplayModeInput : null;

  if (cafeAStarterResetFinalSavePayload) {
    validateCafeAStarterResetDraftAlignment({
      menuId,
      snapshot: cafeAStarterResetFinalSavePayload.snapshot,
      pageDrafts,
      categoryDrafts,
      itemDrafts,
      widgetPayload: menuWidgetFinalSaveDraftPayload,
      canManageMenuPages,
    });
    await assertCafeAStarterResetDeletedRowsBelongToMenuSite({
      supabase,
      menuId,
      snapshot: cafeAStarterResetFinalSavePayload.snapshot,
    });
  }
  atomicValidationEnd("success");

  const { data: previousItemsForFeaturedSlides, error: previousItemsForFeaturedSlidesError } = await supabase
    .from("menu_items")
    .select("id, name")
    .eq("menu_site_id", menuId);

  if (previousItemsForFeaturedSlidesError) {
    redirectToMenuEditWithError(menuId, `대표 슬라이드 상품 연결 기준 확인에 실패했어요: ${previousItemsForFeaturedSlidesError.message}`);
  }

  const previousItemNameById = new Map(
    (previousItemsForFeaturedSlides ?? []).map((item) => [item.id, normalizeDraftString(item.name)])
  );

  if (!canManageMenuPages) {
    const samplePageDraftIds = new Set(
      pageDrafts
        .map((page) => normalizeDraftString(page.id))
        .filter((pageId) => pageId.startsWith("temp-page-sample-"))
    );
    const isSamplePageResetPayload =
      samplePageDraftIds.size > 0 &&
      pageDrafts.every((page) => {
        const pageId = normalizeDraftString(page.id);
        return pageId && samplePageDraftIds.has(pageId) && page.isNew === true;
      });

    const hasNewPageDraft = pageDrafts.some((page) => {
      const pageId = normalizeDraftString(page.id);
      return pageId && page.isNew === true && !samplePageDraftIds.has(pageId) && !deletedPageIds.includes(pageId);
    });
    if (hasNewPageDraft || (deletedPageIds.length > 0 && !isSamplePageResetPayload)) {
      redirectToMenuEditWithError(menuId, pageManagementBlockedMessage);
    }

    if (isSamplePageResetPayload) {
      const { data: defaultPages, error: defaultPagesError } = await supabase
        .from("menu_pages")
        .select("id")
        .eq("menu_site_id", menuId)
        .order("visible", { ascending: false })
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true })
        .limit(1);

      if (defaultPagesError) {
        redirectToMenuEditWithError(menuId, `기본 페이지 확인에 실패했어요: ${defaultPagesError.message}`);
      }

      const defaultPageId = defaultPages?.[0]?.id ?? "";
      if (!defaultPageId) {
        redirectToMenuEditWithError(menuId, "기본 메뉴 페이지를 찾을 수 없어 샘플로 되돌릴 수 없어요.");
      }

      categoryDrafts = categoryDrafts.map((category) => {
        const pageId = normalizeDraftString(category.pageId);
        return samplePageDraftIds.has(pageId) ? { ...category, pageId: defaultPageId } : category;
      });
    }

    const existingPageIds = pageDrafts
      .map((page) => normalizeDraftString(page.id))
      .filter((pageId) => pageId && !pageId.startsWith("temp-"));
    if (existingPageIds.length > 0) {
      const { data: existingPages, error: existingPagesError } = await supabase
        .from("menu_pages")
        .select("id, title, description, description_visible, visible, sort_order")
        .eq("menu_site_id", menuId)
        .in("id", existingPageIds);

      if (existingPagesError) {
        redirectToMenuEditWithError(menuId, `페이지 변경 가능 여부 확인에 실패했어요: ${existingPagesError.message}`);
      }

      const existingPageById = new Map((existingPages ?? []).map((page) => [page.id, page]));
      const hasPageChange = pageDrafts.some((page) => {
        const pageId = normalizeDraftString(page.id);
        if (!pageId || pageId.startsWith("temp-")) return false;
        const existingPage = existingPageById.get(pageId);
        if (!existingPage) return true;
        const nextDescriptionVisible =
          page.descriptionVisible === undefined ? Boolean(existingPage.description_visible) : normalizeDraftBoolean(page.descriptionVisible);
        const nextVisible = page.visible === undefined ? Boolean(existingPage.visible) : normalizeDraftBoolean(page.visible);
        const nextSortOrder = page.sortOrder === undefined ? normalizeDraftNumber(existingPage.sort_order) : normalizeDraftNumber(page.sortOrder);

        return (
          normalizeDraftString(page.title) !== normalizeDraftString(existingPage.title) ||
          normalizeDraftString(page.description) !== normalizeDraftString(existingPage.description) ||
          nextDescriptionVisible !== Boolean(existingPage.description_visible) ||
          nextVisible !== Boolean(existingPage.visible) ||
          nextSortOrder !== normalizeDraftNumber(existingPage.sort_order)
        );
      });

      if (hasPageChange) {
        redirectToMenuEditWithError(menuId, pageManagementBlockedMessage);
      }
    }
  }

  const effectivePageDrafts = canManageMenuPages ? pageDrafts : [];
  const effectiveDeletedPageIds = canManageMenuPages ? deletedPageIds : [];
  const newPageDraftCount = effectivePageDrafts.filter((page) => {
    const pageId = normalizeDraftString(page.id);
    return pageId && page.isNew === true && !effectiveDeletedPageIds.includes(pageId);
  }).length;

  if (effectiveDeletedPageIds.length > 0) {
    const { count: pageCount, error: pageCountError } = await supabase
      .from("menu_pages")
      .select("id", { count: "exact", head: true })
      .eq("menu_site_id", menuId);

    if (pageCountError) {
      redirectToMenuEditWithError(menuId, `페이지 삭제 가능 여부 확인에 실패했어요: ${pageCountError.message}`);
    }

    if ((pageCount ?? 0) - effectiveDeletedPageIds.length + newPageDraftCount < 1) {
      redirectToMenuEditWithError(menuId, "최소 1개의 페이지는 필요해요.");
    }
  }

  let categoryIdsFromDeletedPages: string[] = [];
  if (effectiveDeletedPageIds.length > 0) {
    const { data: pageCategories, error: pageCategoriesError } = await supabase
      .from("menu_categories")
      .select("id")
      .eq("menu_site_id", menuId)
      .in("menu_page_id", effectiveDeletedPageIds);

    if (pageCategoriesError) {
      redirectToMenuEditWithError(menuId, `삭제할 페이지의 카테고리 확인에 실패했어요: ${pageCategoriesError.message}`);
    }

    categoryIdsFromDeletedPages = (pageCategories ?? []).map((category) => category.id);
  }

  const deletedPageIdSet = new Set(effectiveDeletedPageIds);
  const categoryIdsToDelete = Array.from(new Set([...deletedCategoryIds, ...categoryIdsFromDeletedPages]));
  const categoryIdDeleteSet = new Set(categoryIdsToDelete);
  const deletedItemIdSet = new Set(deletedItemIds);
  const existingItemIdsForBadgeCheck = Array.from(
    new Set(
      itemDrafts
        .map((item) => normalizeDraftString(item.id))
        .filter((itemId) => itemId && !itemId.startsWith("temp-") && !deletedItemIdSet.has(itemId))
    )
  );
  const originalBadgeLabelsByItemId = new Map<string, string>();
  let canCompareOriginalBadgeLabels = true;

  if (existingItemIdsForBadgeCheck.length > 0) {
    const { data: originalBadgeItems, error: originalBadgeItemsError } = await supabase
      .from("menu_items")
      .select("id, badge_label")
      .eq("menu_site_id", menuId)
      .in("id", existingItemIdsForBadgeCheck);

    if (isMissingBadgeLabelColumnError(originalBadgeItemsError)) {
      canCompareOriginalBadgeLabels = false;
    } else if (originalBadgeItemsError) {
      redirectToMenuEditWithError(menuId, `아이템 배지 정보 확인에 실패했어요: ${originalBadgeItemsError.message}`);
    } else {
      (originalBadgeItems ?? []).forEach((item) => {
        originalBadgeLabelsByItemId.set(item.id, normalizeDraftString(item.badge_label));
      });
    }
  }

  for (const page of effectivePageDrafts) {
    const pageId = normalizeDraftString(page.id);
    const title = normalizeDraftString(page.title);
    if (!pageId || deletedPageIdSet.has(pageId)) continue;
    validateRequiredText(menuId, title, "페이지 이름", MENU_FIELD_LIMITS.menuPages.title);
    if (isAubeTable) {
      normalizeAubeTableLayoutColumns(page.layoutColumns);
      normalizeAubeTableTextAlignment(page.textAlignment);
    }
    if (canConfigureDisplayPages) {
      validateMenuPageDisplaySettingsDraft(menuId, normalizeMenuPageDisplaySettings(page.displaySettings), templateCapabilities);
    }
  }

  if (canConfigureDisplayPages) {
    const promotionPageCount = effectivePageDrafts.filter((page) => {
      const pageId = normalizeDraftString(page.id);
      if (!pageId || deletedPageIdSet.has(pageId)) return false;
      return isPromotionDisplayPage(normalizeMenuPageDisplaySettings(page.displaySettings));
    }).length;

    if (promotionPageCount > MENU_LIMITS.maxPromotionPagesPerSite) {
      redirectToMenuEditWithError(menuId, `프로모션 페이지는 최대 ${MENU_LIMITS.maxPromotionPagesPerSite}개까지 추가할 수 있어요.`);
    }
  }

  // 저장 전에 읽어 둬야 영상 개수 검사와 저장 뒤 파일 정리가 같은 기준을 쓴다.
  const existingDisplaySettingsByPageId = new Map<string, MenuPageDisplaySettings>();

  if (canConfigureDisplayPages) {
    const { data: existingDisplayPages, error: existingDisplayPagesError } = await supabase
      .from("menu_pages")
      .select("id, display_settings")
      .eq("menu_site_id", menuId);

    if (existingDisplayPagesError) {
      redirectToMenuEditWithError(menuId, `디스플레이 미디어 정리 기준 확인에 실패했어요: ${existingDisplayPagesError.message}`);
    }

    (existingDisplayPages ?? []).forEach((page) => {
      existingDisplaySettingsByPageId.set(page.id, normalizeMenuPageDisplaySettings(page.display_settings));
    });
  }

  if (canConfigureDisplayPages) {
    const settingsAfterSave = new Map<string, MenuPageDisplaySettings>(
      Array.from(existingDisplaySettingsByPageId.entries()).filter(([pageId]) => !deletedPageIdSet.has(pageId))
    );
    effectivePageDrafts.forEach((page) => {
      const pageId = normalizeDraftString(page.id);
      if (!pageId || deletedPageIdSet.has(pageId)) return;
      settingsAfterSave.set(pageId, normalizeMenuPageDisplaySettings(page.displaySettings));
    });
    const previousVideoCount = getUploadedDisplayVideoPaths(existingDisplaySettingsByPageId.values()).size;
    const nextVideoCount = getUploadedDisplayVideoPaths(settingsAfterSave.values()).size;

    if (!isDisplayVideoCountAllowed(nextVideoCount, previousVideoCount)) {
      redirectToMenuEditWithError(menuId, `직접 올린 동영상은 메뉴판당 최대 ${DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES}개까지 쓸 수 있어요. 다른 페이지의 동영상을 빼거나 영상 링크로 바꿔 주세요.`);
    }

    // 영상은 브라우저가 저장소로 바로 올리므로, 새로 쓰는 파일의 실제 크기·형식을 저장 전에 확인한다.
    const previousVideoPaths = getUploadedDisplayVideoPaths(existingDisplaySettingsByPageId.values());
    const newVideoPaths = Array.from(getUploadedDisplayVideoPaths(settingsAfterSave.values())).filter(
      (path) => !previousVideoPaths.has(path)
    );

    if (newVideoPaths.length > 0) {
      const folder = getDisplayVideoFolder(menuId);
      const { data: storedVideoFiles, error: storedVideoFilesError } = await supabase.storage
        .from(MENU_VIDEOS_BUCKET)
        .list(folder, { limit: 100 });

      if (storedVideoFilesError) {
        redirectToMenuEditWithError(menuId, `올린 동영상을 확인하지 못했어요: ${storedVideoFilesError.message}`);
      }

      const problem = getNewDisplayVideoFileProblem({ folder, newPaths: newVideoPaths, files: storedVideoFiles ?? [] });

      if (problem) {
        if (problem.reason === "too_large" || problem.reason === "not_mp4") {
          await removeMenuVideoPath(supabase, menuId, problem.path);
        }
        redirectToMenuEditWithError(
          menuId,
          problem.reason === "too_large"
            ? `동영상 파일은 최대 ${DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB}MB까지 쓸 수 있어요. 더 작은 파일로 다시 올려 주세요.`
            : problem.reason === "not_mp4"
              ? "MP4 동영상만 쓸 수 있어요. 다시 올려 주세요."
              : "올린 동영상을 찾지 못했어요. 동영상을 다시 올린 뒤 저장해 주세요."
        );
      }
    }
  }

  for (const category of categoryDrafts) {
    const categoryId = normalizeDraftString(category.id);
    const name = normalizeDraftString(category.name);
    if (!categoryId || categoryIdDeleteSet.has(categoryId)) continue;
    validateRequiredText(menuId, name, "메뉴 카테고리 이름", MENU_FIELD_LIMITS.menuCategories.name);
    if (isAubeTable) {
      const rawCoursePrice = normalizeDraftString(category.coursePrice);
      const coursePrice = rawCoursePrice ? Number(rawCoursePrice) : null;
      if (coursePrice != null && (!Number.isInteger(coursePrice) || coursePrice < 0)) {
        redirectToMenuEditWithError(menuId, "코스 가격은 0 이상의 정수로 입력해 주세요.");
      }
      validateOptionalText(menuId, normalizeDraftString(category.coursePriceLabel) || null, "코스 가격 안내", 30);
      validateOptionalText(menuId, normalizeDraftString(category.coursePriceDescription) || null, "코스 가격 상세 설명", 120);
    }
    if (usesCategoryPriceOptionColumns) {
      const labels = normalizeDraftPriceOptionLabels(category.priceOptionLabels, maxPriceOptionsPerItem);
      if (Array.isArray(category.priceOptionLabels) && category.priceOptionLabels.length > maxPriceOptionsPerItem) {
        redirectToMenuEditWithError(menuId, "가격 옵션 열은 최대 3개까지 사용할 수 있어요.");
      }
      for (const label of labels) {
        validateRequiredText(menuId, label, "가격 옵션 열", MENU_FIELD_LIMITS.menuItemPriceOptions.label);
      }
    }
    if (Array.isArray(category.priceColumns)) {
      if (!canManageCategoryPriceColumns && category.priceColumns.length > 0) {
        redirectToMenuEditWithError(menuId, "이 템플릿에서는 가격 옵션 컬럼을 사용할 수 없어요.");
      }
      if (canManageCategoryPriceColumns) {
        normalizeBasicPriceColumnDrafts(menuId, category.priceColumns, basicPricingCapabilities.maxCategoryPriceColumns);
      }
    }
  }

  const categoryPriceOptionLabelsById = new Map(
    categoryDrafts
      .map((category) => [normalizeDraftString(category.id), normalizeDraftPriceOptionLabels(category.priceOptionLabels, maxPriceOptionsPerItem)] as const)
      .filter(([categoryId]) => Boolean(categoryId))
  );

  for (const item of itemDrafts) {
    const itemId = normalizeDraftString(item.id);
    const name = normalizeDraftString(item.name);
    const setName = normalizeDraftString(item.setName);
    const description = normalizeDraftString(item.description);
    const originInfo = normalizeDraftString(item.originInfo);
    const singlePriceInputMode = item.singlePriceInputMode === "text" ? "text" : "number";
    const hasBasicPriceColumnPayload = canManageCategoryPriceColumns && Array.isArray(item.priceColumnValues);
    const normalizedBasicPriceColumnValues = hasBasicPriceColumnPayload
      ? normalizeItemPriceColumnValueDrafts(menuId, item.priceColumnValues)
      : [];
    const hasBasicPriceColumnDrafts = normalizedBasicPriceColumnValues.length > 0;
    const usesDirectPriceText = canManageCategoryPriceColumns && !hasBasicPriceColumnDrafts && singlePriceInputMode === "text";
    const usesLegacyOptionDrafts = normalizeDraftString(item.priceMode) === "options" || Boolean(item.priceOptions?.length);
    const priceLabel = usesDirectPriceText || !canManageCategoryPriceColumns ? normalizeDraftString(item.priceLabel) : "";
    const shouldUsePriceNote = supportsPriceNote && (!hasBasicPriceColumnDrafts || supportsPriceNoteWithPriceColumns);
    const priceNote = shouldUsePriceNote ? normalizeDraftString(item.priceNote) : "";
    const portionLabel = normalizeDraftString(item.portionLabel);
    const badgeLabel = normalizeDraftString(item.badgeLabel);
    const badgeStyleKey = normalizeDraftString(item.badgeStyleKey) as BadgeStyleKey;
    const badgeBackgroundColor = normalizeDraftString(item.badgeBackgroundColor);
    const badgeTextColor = normalizeDraftString(item.badgeTextColor);
    const badgeBorderColor = normalizeDraftString(item.badgeBorderColor);
    const categoryId = normalizeDraftString(item.categoryId);
    const pageId = normalizeDraftString(item.pageId);
    if (!itemId || deletedItemIdSet.has(itemId) || categoryIdDeleteSet.has(categoryId)) continue;

    if (isAubeTable && !categoryId && !pageId) {
      redirectToMenuEditWithError(menuId, "단독 메뉴를 추가할 메뉴 페이지를 선택해 주세요.");
    }

    if (item.imageEnabled !== undefined && typeof item.imageEnabled !== "boolean") {
      redirectToMenuEditWithError(menuId, "상품 이미지 사용 여부가 올바르지 않아요.");
    }
    if (item.isSoldOut !== undefined && typeof item.isSoldOut !== "boolean") {
      redirectToMenuEditWithError(menuId, "품절 상태 값이 올바르지 않아요.");
    }

    validateRequiredText(menuId, name, "아이템 이름", MENU_FIELD_LIMITS.menuItems.name);
    validateOptionalText(menuId, setName || null, "보조 언어 표기", MENU_FIELD_LIMITS.menuItems.setName);
    if (templateCapabilities.itemDescription) {
      validateOptionalText(menuId, description || null, "아이템 설명", MENU_FIELD_LIMITS.menuItems.description);
    }
    if (templateCapabilities.originInfo) {
      validateOptionalText(menuId, originInfo || null, "원산지 정보", MENU_FIELD_LIMITS.menuItems.originInfo);
    }
    if (usesDirectPriceText) {
      validateRequiredText(menuId, priceLabel, "표시 문구", MENU_FIELD_LIMITS.menuItems.priceLabel);
      if (item.timeSale?.enabled === true) {
        redirectToMenuEditWithError(menuId, "직접 표시 문구를 사용하려면 먼저 이 메뉴의 타임세일을 해제해 주세요.");
      }
    } else {
      validateOptionalText(menuId, priceLabel || null, "가격 표시 문구", MENU_FIELD_LIMITS.menuItems.priceLabel);
      const rawPrice = normalizeDraftString(item.price);
      const numericPrice = rawPrice ? Number(rawPrice) : null;
      if (canManageCategoryPriceColumns && !usesLegacyOptionDrafts && !hasBasicPriceColumnDrafts && !rawPrice) {
        redirectToMenuEditWithError(menuId, "가격은 숫자로 입력해 주세요.");
      }
      if (rawPrice && !Number.isFinite(numericPrice)) {
        redirectToMenuEditWithError(menuId, "가격은 숫자로 입력해 주세요.");
      }
    }
    if (shouldUsePriceNote) {
      validateOptionalText(menuId, priceNote || null, "가격 안내 문구", MENU_FIELD_LIMITS.menuItems.priceNote);
    }
    if (templateCapabilities.itemPortionLabel) {
      validateOptionalText(menuId, portionLabel || null, "제공량", MENU_FIELD_LIMITS.menuItems.portionLabel);
    }
    if (canManageCategoryPriceColumns && Array.isArray(item.priceOptions) && item.priceOptions.length > 0) {
      redirectToMenuEditWithError(menuId, "새 가격 구조에서는 옵션별 가격 대신 카테고리 옵션 컬럼 가격을 사용해 주세요.");
    }
    if (templateCapabilities.priceOptions && Array.isArray(item.priceOptions)) {
      assertPriceOptionLimit(menuId, item.priceOptions.length, maxPriceOptionsPerItem);
      if (usesCategoryPriceOptionColumns) {
        const allowedLabels = categoryPriceOptionLabelsById.get(categoryId) ?? [];
        const allowedLabelSet = new Set(allowedLabels.map((label) => label.toLocaleUpperCase("ko-KR")));
        const invalidLabel = item.priceOptions
          .map((option) => normalizeDraftString(option.label))
          .find((label) => label && !allowedLabelSet.has(label.toLocaleUpperCase("ko-KR")));
        if (invalidLabel) {
          redirectToMenuEditWithError(menuId, "디스플레이에서는 카테고리에 설정된 가격 옵션 열만 사용할 수 있어요.");
        }
      }
    }
    if (Array.isArray(item.priceColumnValues)) {
      if (!canManageCategoryPriceColumns && item.priceColumnValues.length > 0) {
        redirectToMenuEditWithError(menuId, "이 템플릿에서는 옵션 컬럼 가격을 사용할 수 없어요.");
      }
    }
    if (templateCapabilities.itemTraits) {
      getMenuItemTraitSlotsFromDraft(menuId, item.traitDrafts);
    }
    const originalBadgeLabel = originalBadgeLabelsByItemId.get(itemId) ?? "";
    const shouldValidateBadgeLabel =
      item.isNew === true ||
      !canCompareOriginalBadgeLabels ||
      !originalBadgeLabelsByItemId.has(itemId) ||
      badgeLabel !== originalBadgeLabel;

    const isPresetBadgeLabel = Boolean(normalizeMenuBadgeLabel(badgeLabel));
    if (shouldValidateBadgeLabel && !isPresetBadgeLabel && badgeLabel.length > MENU_BADGE_MAX_LENGTH) {
      const itemName = name || "이름 없는 아이템";
      redirectToMenuEditWithError(
        menuId,
        `"${itemName}"의 배지 문구는 최대 ${MENU_BADGE_MAX_LENGTH}자까지 입력할 수 있어요.`
      );
    }
    if (badgeStyleKey || badgeBackgroundColor || badgeTextColor) {
      const validBackground = isHexColor(badgeBackgroundColor) || (isAubeTableTemplate(menuSite.template_key) && !badgeBackgroundColor);
      if (!BADGE_STYLE_KEYS.includes(badgeStyleKey) || !validBackground || !isHexColor(badgeTextColor) || (badgeBorderColor && !isHexColor(badgeBorderColor))) {
        redirectToMenuEditWithError(menuId, "배지 색상은 #RRGGBB 형식으로 입력해 주세요.");
      }
    }
  }

  const badgeStyleDrafts = itemDrafts
    .map((item) => ({
      styleKey: normalizeDraftString(item.badgeStyleKey) as BadgeStyleKey,
      backgroundColor: normalizeDraftString(item.badgeBackgroundColor),
      textColor: normalizeDraftString(item.badgeTextColor),
      borderColor: normalizeDraftString(item.badgeBorderColor),
    }))
    .filter(
      (draft) =>
        BADGE_STYLE_KEYS.includes(draft.styleKey) &&
        (isHexColor(draft.backgroundColor) || (isAubeTableTemplate(menuSite.template_key) && !draft.backgroundColor)) &&
        isHexColor(draft.textColor)
    );


  if (shouldSavePcTabletLayoutMode) {
    const nextPcTabletLayoutMode = normalizePcTabletLayoutMode(pcTabletLayoutModeInput);
    const currentPageSettings = getJsonObject(menuSite.page_settings);
    const currentDesignSettings = getJsonObject(currentPageSettings.design);
    const currentRawPcTabletLayoutMode = currentDesignSettings.pcTabletLayoutMode;
    const currentPcTabletLayoutMode = normalizePcTabletLayoutMode(currentRawPcTabletLayoutMode);

    if (nextPcTabletLayoutMode !== currentPcTabletLayoutMode || currentRawPcTabletLayoutMode !== nextPcTabletLayoutMode) {
      const pageSettings = currentPageSettings;
      const designSettings = getJsonObject(pageSettings.design);
      designSettings.pcTabletLayoutMode = nextPcTabletLayoutMode;
      pageSettings.design = designSettings;

      const { error } = await supabase
        .from("menu_sites")
        .update({ page_settings: pageSettings, updated_at: now })
        .eq("id", menuId);

      if (error) redirectToMenuEditWithError(menuId, `PC/태블릿 배치 방식 저장에 실패했어요: ${error.message}`);
    }
  }

  let itemIdsFromDeletedCategories: string[] = [];
  if (categoryIdsToDelete.length > 0) {
    const { data: categoryItems, error: categoryItemsError } = await supabase
      .from("menu_items")
      .select("id")
      .eq("menu_site_id", menuId)
      .in("category_id", categoryIdsToDelete);

    if (categoryItemsError) {
      redirectToMenuEditWithError(menuId, `삭제할 카테고리의 아이템 확인에 실패했어요: ${categoryItemsError.message}`);
    }

    itemIdsFromDeletedCategories = (categoryItems ?? []).map((item) => item.id);
  }

  let directItemIdsFromDeletedPages: string[] = [];
  if (isAubeTable && effectiveDeletedPageIds.length > 0) {
    const { data: directPageItems, error: directPageItemsError } = await supabase
      .from("menu_items")
      .select("id")
      .eq("menu_site_id", menuId)
      .is("category_id", null)
      .in("menu_page_id" as never, effectiveDeletedPageIds);

    if (directPageItemsError) {
      redirectToMenuEditWithError(menuId, `삭제할 페이지의 단독 메뉴 확인에 실패했어요: ${directPageItemsError.message}`);
    }
    directItemIdsFromDeletedPages = (directPageItems ?? []).map((item) => item.id);
  }

  const itemIdsToDelete = Array.from(
    new Set([...deletedItemIds, ...itemIdsFromDeletedCategories, ...directItemIdsFromDeletedPages])
  );
  if (itemIdsToDelete.length > 0) {
    const { error: priceOptionDeleteError } = await supabase
      .from("menu_item_price_options")
      .delete()
      .eq("menu_site_id", menuId)
      .in("menu_item_id", itemIdsToDelete);

    const missingPriceOptionsTable =
      priceOptionDeleteError &&
      (priceOptionDeleteError.message.toLowerCase().includes("menu_item_price_options") ||
        priceOptionDeleteError.message.toLowerCase().includes("does not exist") ||
        priceOptionDeleteError.code === "42P01");

    if (priceOptionDeleteError && !missingPriceOptionsTable) {
      redirectToMenuEditWithError(menuId, `삭제할 아이템의 가격 옵션 정리에 실패했어요: ${priceOptionDeleteError.message}`);
    }

    const { error: traitDeleteError } = await supabase
      .from("menu_item_traits")
      .delete()
      .eq("menu_site_id", menuId)
      .in("menu_item_id", itemIdsToDelete);

    const missingTraitsTable =
      traitDeleteError &&
      (traitDeleteError.message.toLowerCase().includes("menu_item_traits") ||
        traitDeleteError.message.toLowerCase().includes("does not exist") ||
        traitDeleteError.code === "42P01");

    if (traitDeleteError && !missingTraitsTable) {
      redirectToMenuEditWithError(menuId, `삭제할 아이템의 맛/특징 지표 정리에 실패했어요: ${traitDeleteError.message}`);
    }

    const { error } = await supabase
      .from("menu_items")
      .delete()
      .eq("menu_site_id", menuId)
      .in("id", itemIdsToDelete);

    if (error) redirectToMenuEditWithError(menuId, `아이템 draft 삭제에 실패했어요: ${error.message}`);
  }

  if (categoryIdsToDelete.length > 0) {
    const { error: categoryDeleteError } = await supabase
      .from("menu_categories")
      .delete()
      .eq("menu_site_id", menuId)
      .in("id", categoryIdsToDelete);

    if (categoryDeleteError) redirectToMenuEditWithError(menuId, `카테고리 draft 삭제에 실패했어요: ${categoryDeleteError.message}`);
  }

  if (effectiveDeletedPageIds.length > 0) {
    const { error } = await supabase
      .from("menu_pages")
      .delete()
      .eq("menu_site_id", menuId)
      .in("id", effectiveDeletedPageIds);

    if (error) redirectToMenuEditWithError(menuId, `페이지 draft 삭제에 실패했어요: ${error.message}`);
  }

  const newPageDrafts = effectivePageDrafts
    .map((page) => ({
      id: normalizeDraftString(page.id),
      title: normalizeDraftString(page.title),
      description: normalizeDraftString(page.description),
      descriptionVisible: normalizeDraftBoolean(page.descriptionVisible),
      displaySettings: normalizeMenuPageDisplaySettings(page.displaySettings),
      visible: page.visible === undefined ? true : normalizeDraftBoolean(page.visible),
      sortOrder: normalizeDraftNumber(page.sortOrder),
      isNew: page.isNew === true,
      layoutColumns: normalizeAubeTableLayoutColumns(page.layoutColumns),
      textAlignment: normalizeAubeTableTextAlignment(page.textAlignment),
    }))
    .filter((page) => page.id && page.isNew && !deletedPageIdSet.has(page.id));

  const { count: existingPageCount, error: existingPageCountError } = await supabase
    .from("menu_pages")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuId);

  if (existingPageCountError) {
    redirectToMenuEditWithError(menuId, `페이지 개수 확인에 실패했어요: ${existingPageCountError.message}`);
  }

  const maxPagesPerSite = isAubeTable ? AUBE_TABLE_MAX_MENU_PAGES : MENU_LIMITS.maxPagesPerSite;
  if ((existingPageCount ?? 0) + newPageDrafts.length - effectiveDeletedPageIds.length > maxPagesPerSite) {
    redirectToMenuEditWithError(menuId, `페이지는 최대 ${maxPagesPerSite}개까지 추가할 수 있어요.`);
  }

  const pageSaveEnd = startMenuSaveTraceStage(trace, "page-save", {
    pageDraftCount: effectivePageDrafts.length,
    deletedPageCount: effectiveDeletedPageIds.length,
  });
  const pageIdMap = new Map<string, string>();
  for (const page of newPageDrafts) {
    const payload: AubeTableMenuPageInsert = {
      menu_site_id: menuId,
      title: page.title,
      description: page.description || null,
      description_visible: Boolean(page.description && page.descriptionVisible),
      ...(canConfigureDisplayPages ? { display_settings: serializeMenuPageDisplaySettings(page.displaySettings) } : {}),
      visible: page.visible,
      sort_order: page.sortOrder,
      ...(isAubeTable
        ? { layout_columns: page.layoutColumns, text_alignment: page.textAlignment }
        : {}),
    };

    const { data, error } = await supabase.from("menu_pages").insert(payload as never).select("id").single();
    if (error) redirectToMenuEditWithError(menuId, `새 페이지 draft 저장에 실패했어요: ${error.message}`);
    if (data?.id) pageIdMap.set(page.id, data.id);
  }

  const pageResults = await Promise.all(
    effectivePageDrafts
      .map((page) => ({
        id: normalizeDraftString(page.id),
        title: normalizeDraftString(page.title),
        description: normalizeDraftString(page.description),
        descriptionVisible: normalizeDraftBoolean(page.descriptionVisible),
        displaySettings: normalizeMenuPageDisplaySettings(page.displaySettings),
        visible: page.visible === undefined ? true : normalizeDraftBoolean(page.visible),
        sortOrder: normalizeDraftNumber(page.sortOrder),
        isNew: page.isNew === true,
        layoutColumns: normalizeAubeTableLayoutColumns(page.layoutColumns),
        textAlignment: normalizeAubeTableTextAlignment(page.textAlignment),
      }))
      .filter((page) => page.id && !page.isNew && !deletedPageIdSet.has(page.id))
      .map((page) =>
        supabase
          .from("menu_pages")
          .update({
            title: page.title,
            description: page.description || null,
            description_visible: Boolean(page.description && page.descriptionVisible),
            ...(canConfigureDisplayPages ? { display_settings: serializeMenuPageDisplaySettings(page.displaySettings) } : {}),
            visible: page.visible,
            sort_order: page.sortOrder,
            updated_at: now,
            ...(isAubeTable
              ? { layout_columns: page.layoutColumns, text_alignment: page.textAlignment }
              : {}),
          } as never)
          .eq("id", page.id)
          .eq("menu_site_id", menuId)
      )
  );
  const pageError = pageResults.find((result) => result.error)?.error;
  // TODO(display-video-upload): Add transaction-aware compensation for newly uploaded draft videos if page saving fails.
  if (pageError) pageSaveEnd("error", getSafeSupabaseErrorFields(pageError));
  if (pageError) redirectToMenuEditWithError(menuId, `페이지 draft 저장에 실패했어요: ${pageError.message}`);
  pageSaveEnd("success", {
    newPageCount: newPageDrafts.length,
    updatePageCount: pageResults.length,
  });

  if (canConfigureDisplayPages && existingDisplaySettingsByPageId.size > 0) {
    const nextDisplaySettingsByPageId = new Map<string, MenuPageDisplaySettings>(
      Array.from(existingDisplaySettingsByPageId.entries()).filter(([pageId]) => !deletedPageIdSet.has(pageId))
    );

    effectivePageDrafts.forEach((page) => {
      const pageId = normalizeDraftString(page.id);
      if (!pageId || deletedPageIdSet.has(pageId)) return;
      const resolvedPageId = pageIdMap.get(pageId) ?? pageId;
      nextDisplaySettingsByPageId.set(resolvedPageId, normalizeMenuPageDisplaySettings(page.displaySettings));
    });

    const displayImagePathsToRemove = Array.from(
      new Set(
        effectivePageDrafts.flatMap((page) => {
          const pageId = normalizeDraftString(page.id);
          if (!pageId || page.isNew === true || deletedPageIdSet.has(pageId)) return [];
          const previousSettings = existingDisplaySettingsByPageId.get(pageId);
          if (!previousSettings) return [];
          const nextSettings = normalizeMenuPageDisplaySettings(page.displaySettings);
          return getDisplayImagePathsToRemove(menuId, previousSettings, nextSettings);
        })
      )
    );

    for (const imagePath of displayImagePathsToRemove) {
      const removeError = await removeMenuImagePath(supabase, menuId, imagePath);
      if (removeError) {
        console.warn(`Display page image cleanup failed for ${imagePath}: ${removeError.message}`);
      }
    }

    const displayVideoPathsToRemove = await keepDisplayVideoPathsUsedByOtherMenus(
      supabase,
      menuId,
      getDisplayVideoPathsToRemove(menuId, existingDisplaySettingsByPageId, nextDisplaySettingsByPageId),
    );

    for (const videoPath of displayVideoPathsToRemove) {
      const removeError = await removeMenuVideoPath(supabase, menuId, videoPath);
      if (removeError) {
        console.warn(`Display page video cleanup failed for ${videoPath}: ${removeError.message}`);
      }
    }

    await removeOrphanDisplayVideos(supabase, menuId, getUploadedDisplayVideoPaths(nextDisplaySettingsByPageId.values()));
  }

  const categorySaveEnd = startMenuSaveTraceStage(trace, "category-save", {
    categoryDraftCount: categoryDrafts.length,
    deletedCategoryCount: categoryIdsToDelete.length,
  });
  const categoryIdMap = new Map<string, string>();
  const newCategoryDrafts = categoryDrafts
    .map((category) => ({
      id: normalizeDraftString(category.id),
      pageId: normalizeDraftString(category.pageId),
      name: normalizeDraftString(category.name),
      description: normalizeDraftString(category.description),
      descriptionVisible: normalizeDraftBoolean(category.descriptionVisible),
      visible: category.visible === undefined ? true : normalizeDraftBoolean(category.visible),
      sortOrder: normalizeDraftNumber(category.sortOrder),
      isNew: category.isNew === true,
      allowCourseOrderRequest: typeof category.allowCourseOrderRequest === "boolean" ? category.allowCourseOrderRequest : undefined,
      courseOrderGroups: courseOrderGroupsByDraftId.get(normalizeDraftString(category.id)),
      coursePrice: normalizeDraftString(category.coursePrice) ? Number(normalizeDraftString(category.coursePrice)) : null,
      coursePriceLabel: normalizeDraftString(category.coursePriceLabel) || null,
      coursePriceVisible: category.coursePriceVisible === undefined ? true : normalizeDraftBoolean(category.coursePriceVisible),
      coursePriceDescription: normalizeDraftString(category.coursePriceDescription) || null,
      coursePriceDescriptionVisible:
        category.coursePriceDescriptionVisible === undefined ? true : normalizeDraftBoolean(category.coursePriceDescriptionVisible),
    }))
    .filter((category) => category.id && category.isNew && !categoryIdDeleteSet.has(category.id));

  for (const category of newCategoryDrafts) {
    const resolvedPageId = pageIdMap.get(category.pageId) ?? category.pageId;
    if (!resolvedPageId) redirectToMenuEditWithError(menuId, "새 카테고리를 추가할 페이지를 찾을 수 없어요.");
    const menuPage = await assertMenuPageBelongsToMenuSite(supabase, menuId, resolvedPageId);

    const payload: AubeTableMenuCategoryInsert = {
      menu_site_id: menuId,
      menu_page_id: resolvedPageId,
      name: category.name,
      section_key: getMenuPageSectionKey(menuPage.legacy_section_key),
      sort_order: category.sortOrder,
      visible: category.visible,
      ...(templateCapabilities.categoryDescription
        ? {
            description: category.description || null,
            description_visible: Boolean(category.description && category.descriptionVisible),
          }
        : {
            description: null,
            description_visible: false,
          }),
      ...(isAubeTable
        ? {
            course_price: category.coursePrice,
            ...(category.allowCourseOrderRequest !== undefined ? { allow_course_order_request: category.allowCourseOrderRequest } : {}),
            ...(category.courseOrderGroups !== undefined ? { course_order_groups: category.courseOrderGroups } : {}),
            course_price_label: category.coursePriceLabel,
            course_price_visible: category.coursePriceVisible,
            course_price_description: category.coursePriceDescription,
            course_price_description_visible: category.coursePriceDescriptionVisible,
          }
        : {}),
    };

    const { data, error } = await supabase.from("menu_categories").insert(payload as never).select("id").single();
    if (error) redirectToMenuEditWithError(menuId, `새 카테고리 draft 저장에 실패했어요: ${error.message}`);
    if (data?.id) categoryIdMap.set(category.id, data.id);
  }

  const categoryResults = await Promise.all(
    categoryDrafts
      .map((category) => ({
        id: normalizeDraftString(category.id),
        pageId: normalizeDraftString(category.pageId),
        name: normalizeDraftString(category.name),
        description: normalizeDraftString(category.description),
        descriptionVisible: normalizeDraftBoolean(category.descriptionVisible),
        visible: category.visible === undefined ? true : normalizeDraftBoolean(category.visible),
        sortOrder: normalizeDraftNumber(category.sortOrder),
        isNew: category.isNew === true,
        allowCourseOrderRequest: typeof category.allowCourseOrderRequest === "boolean" ? category.allowCourseOrderRequest : undefined,
      courseOrderGroups: courseOrderGroupsByDraftId.get(normalizeDraftString(category.id)),
        coursePrice: normalizeDraftString(category.coursePrice) ? Number(normalizeDraftString(category.coursePrice)) : null,
        coursePriceLabel: normalizeDraftString(category.coursePriceLabel) || null,
        coursePriceVisible: category.coursePriceVisible === undefined ? true : normalizeDraftBoolean(category.coursePriceVisible),
        coursePriceDescription: normalizeDraftString(category.coursePriceDescription) || null,
        coursePriceDescriptionVisible:
          category.coursePriceDescriptionVisible === undefined ? true : normalizeDraftBoolean(category.coursePriceDescriptionVisible),
      }))
      .filter((category) => category.id && !category.isNew && !categoryIdDeleteSet.has(category.id))
      .map((category) => {
        const payload: AubeTableMenuCategoryUpdate = {
          name: category.name,
          visible: category.visible,
          sort_order: category.sortOrder,
          updated_at: now,
          ...(templateCapabilities.categoryDescription
            ? {
                description: category.description || null,
                description_visible: Boolean(category.description && category.descriptionVisible),
              }
            : {}),
          ...(isAubeTable
            ? {
                course_price: category.coursePrice,
                ...(category.allowCourseOrderRequest !== undefined ? { allow_course_order_request: category.allowCourseOrderRequest } : {}),
            ...(category.courseOrderGroups !== undefined ? { course_order_groups: category.courseOrderGroups } : {}),
                course_price_label: category.coursePriceLabel,
                course_price_visible: category.coursePriceVisible,
                course_price_description: category.coursePriceDescription,
                course_price_description_visible: category.coursePriceDescriptionVisible,
              }
            : {}),
        };

        return supabase.from("menu_categories").update(payload as never).eq("id", category.id).eq("menu_site_id", menuId);
      })
  );
  const categoryError = categoryResults.find((result) => result.error)?.error;
  if (categoryError) categorySaveEnd("error", getSafeSupabaseErrorFields(categoryError));
  if (categoryError) redirectToMenuEditWithError(menuId, `카테고리 draft 저장에 실패했어요: ${categoryError.message}`);
  if (isAubeTable) {
    // The renewal Dining editor clears a course's free-text price label so the number price shows. Translated copies of
    // that label would otherwise keep replacing the price in other languages, so they are cleared with it.
    const clearedLabelCategoryIds = categoryDrafts
      .filter((category) => category.isNew !== true && !normalizeDraftString(category.coursePriceLabel))
      .map((category) => normalizeDraftString(category.id))
      .filter((id) => id && !categoryIdDeleteSet.has(id));
    if (clearedLabelCategoryIds.length > 0) {
      // Translations are written with the signed-in editor's client (as the 다국어 save does):
      // the write-access client has no UPDATE grant on translation tables.
      const translationWriter = await createClient();
      const { error: labelTranslationError } = await translationWriter
        .from("menu_category_translations")
        .update({ course_price_label: null } as never)
        .in("category_id", clearedLabelCategoryIds)
        .not("course_price_label", "is", null);
      if (labelTranslationError) redirectToMenuEditWithError(menuId, `코스 가격 번역 정리에 실패했어요: ${labelTranslationError.message}`);
    }
  }
  categorySaveEnd("success", {
    newCategoryCount: newCategoryDrafts.length,
    updateCategoryCount: categoryResults.length,
  });
  const categoryPageIdByDraftId = new Map(
    categoryDrafts.map((category) => {
      const rawPageId = normalizeDraftString(category.pageId);
      return [normalizeDraftString(category.id), pageIdMap.get(rawPageId) ?? rawPageId] as const;
    })
  );

  const priceColumnSaveEnd = startMenuSaveTraceStage(trace, "price-column-save", {
    categoryDraftCount: categoryDrafts.length,
  });
  const priceColumnIdMap = await syncBasicCategoryPriceColumnsFromDrafts({
    supabase,
    menuId,
    categoryDrafts,
    categoryIdMap,
    categoryIdDeleteSet,
    canManageCategoryPriceColumns,
    maxColumns: basicPricingCapabilities.maxCategoryPriceColumns,
  });
  priceColumnSaveEnd("success", { mappedPriceColumnCount: priceColumnIdMap.size });

  const itemIdMap = new Map<string, string>();
  const priceOptionIdMap = new Map<string, string>();
  // Keyed by menu too: an unsaved option in a category's R / L columns has the same draft id on every menu.
  const createPriceOptionId = (menuItemId: string, draftId: string) => {
    const id = randomUUID();
    if (draftId) priceOptionIdMap.set(`${menuItemId}:${draftId}`, id);
    return id;
  };
  const itemSaveEnd = startMenuSaveTraceStage(trace, "item-save", {
    itemDraftCount: itemDrafts.length,
    deletedItemCount: itemIdsToDelete.length,
  });
  for (const item of itemDrafts) {
    const itemId = normalizeDraftString(item.id);
    if (!itemId) continue;
    const rawCategoryId = normalizeDraftString(item.categoryId);
    const categoryId = categoryIdMap.get(rawCategoryId) ?? rawCategoryId;
    const rawPageId = normalizeDraftString(item.pageId);
    let resolvedPageId = pageIdMap.get(rawPageId) ?? rawPageId;
    if (isAubeTable && categoryId) {
      resolvedPageId = categoryPageIdByDraftId.get(rawCategoryId) ?? resolvedPageId;
    }
    if (deletedItemIdSet.has(itemId) || categoryIdDeleteSet.has(categoryId)) continue;

    const rawPrice = normalizeDraftString(item.price);
    const numericPrice = rawPrice ? Number(rawPrice) : null;
    if (rawPrice && !Number.isFinite(numericPrice)) {
      redirectToMenuEditWithError(menuId, "가격은 숫자로 입력해 주세요.");
    }
    const singlePriceInputMode = item.singlePriceInputMode === "text" ? "text" : "number";
    const hasBasicPriceColumnPayload = canManageCategoryPriceColumns && Array.isArray(item.priceColumnValues);
    const normalizedBasicPriceColumnValues = hasBasicPriceColumnPayload
      ? normalizeItemPriceColumnValueDrafts(menuId, item.priceColumnValues)
      : [];
    const hasBasicPriceColumnDrafts = normalizedBasicPriceColumnValues.length > 0;
    const usesDirectPriceText = canManageCategoryPriceColumns && !hasBasicPriceColumnDrafts && singlePriceInputMode === "text";
    const priceLabel = usesDirectPriceText || !canManageCategoryPriceColumns ? normalizeDraftString(item.priceLabel) : "";
    const shouldSavePriceNote = supportsPriceNote && (!hasBasicPriceColumnDrafts || supportsPriceNoteWithPriceColumns);
    const priceNote = shouldSavePriceNote ? normalizeDraftString(item.priceNote) : "";

    const badgeLabel = normalizeDraftString(item.badgeLabel) || null;
    const imageAction = normalizeDraftString(item.imageAction);
    const draftImageUrl = normalizeDraftString(item.imageUrl);
    const draftImagePath = normalizeDraftString(item.imagePath);
    assertMenuSiteDraftImage(menuId, draftImageUrl || null, draftImagePath || null);
    const traitSlots = templateCapabilities.itemTraits ? getMenuItemTraitSlotsFromDraft(menuId, item.traitDrafts) : [];
    const hasPriceOptionDraft = item.priceOptions !== undefined;
    const priceMode = normalizeDraftString(item.priceMode);
    const rawPriceOptionDrafts = templateCapabilities.priceOptions ? (item.priceOptions ?? []) : [];
    assertPriceOptionLimit(menuId, rawPriceOptionDrafts.length, maxPriceOptionsPerItem);
    const categoryPriceOptionLabels = usesCategoryPriceOptionColumns
      ? categoryPriceOptionLabelsById.get(rawCategoryId) ?? []
      : [];
    const categoryPriceOptionLabelSet = new Set(categoryPriceOptionLabels.map((label) => label.toLocaleUpperCase("ko-KR")));
    const priceOptionDrafts = templateCapabilities.priceOptions
      ? rawPriceOptionDrafts
          .map((option, index) => {
            const rawOptionPrice = typeof option.price === "number" ? String(option.price) : normalizeDraftString(option.price);
            return {
              id: normalizeDraftString(option.id),
              label: normalizeDraftString(option.label),
              price: rawOptionPrice ? normalizeDraftNumber(rawOptionPrice) : null,
              priceLabel: normalizeDraftString(option.priceLabel),
              visible: option.visible === undefined ? true : normalizeDraftBoolean(option.visible),
              sortOrder: normalizeDraftNumber(option.sortOrder ?? index),
            };
          })
          .filter((option) => {
            if (!usesCategoryPriceOptionColumns) return true;
            return categoryPriceOptionLabelSet.has(option.label.toLocaleUpperCase("ko-KR"));
          })
          .filter((option) => option.label && (option.price != null || option.priceLabel))
      : [];
    const usesOptionPricing = templateCapabilities.priceOptions && (priceMode === "options" || priceOptionDrafts.length > 0);

    if (usesOptionPricing && priceOptionDrafts.length === 0) {
      redirectToMenuEditWithError(menuId, "옵션별 가격은 가격 옵션을 1개 이상 입력해 주세요.");
    }
    if (usesDirectPriceText) {
      if (!priceLabel) {
        redirectToMenuEditWithError(menuId, "표시 문구를 입력해 주세요.");
      }
      if (item.timeSale?.enabled === true) {
        redirectToMenuEditWithError(menuId, "직접 표시 문구를 사용하려면 먼저 이 메뉴의 타임세일을 해제해 주세요.");
      }
    }
    if (canManageCategoryPriceColumns && !usesOptionPricing && !hasBasicPriceColumnDrafts && !usesDirectPriceText && numericPrice == null) {
      redirectToMenuEditWithError(menuId, "가격은 숫자로 입력해 주세요.");
    }
    const payloadInput = {
      ...(supportsOrderCustomization && item.orderCustomization !== undefined
        ? { order_customization: hasOrderCustomizationContent(item.orderCustomization)
          ? {
              ...item.orderCustomization,
              ...(item.orderCustomization.groups ? {
                groups: item.orderCustomization.groups.map(group => group.priceColumnIds
                  ? { ...group, priceColumnIds: group.priceColumnIds.map(id => priceColumnIdMap.get(id) ?? id) }
                  : group),
              } : {}),
              ...(item.orderCustomization.priceColumnIds ? {
                priceColumnIds: item.orderCustomization.priceColumnIds.map(id => priceColumnIdMap.get(id) ?? id),
              } : {}),
            }
          : null }
        : {}),
      name: normalizeDraftString(item.name),
      set_name: normalizeDraftString(item.setName) || null,
      origin_info: normalizeDraftString(item.originInfo) || null,
      // The base price field is hidden in a category with option columns, so it follows the first column price:
      // if the columns are removed later, the menu keeps a real price instead of an old one or 0 (2026-12-29).
      price: usesOptionPricing || usesDirectPriceText ? 0 : normalizedBasicPriceColumnValues[0]?.price ?? numericPrice ?? 0,
      price_label: usesOptionPricing ? null : priceLabel || null,
      ...(shouldSavePriceNote ? { price_note: priceNote || null } : {}),
      badge_label: badgeLabel,
      badge_type: getLegacyBadgeTypeForLabel(badgeLabel),
      recommended: Boolean(badgeLabel),
      is_best: badgeLabel === "BEST",
      visible: normalizeDraftBoolean(item.visible),
      sort_order: normalizeDraftNumber(item.sortOrder),
      image_url: imageAction === "delete" ? null : draftImageUrl || null,
      image_path: imageAction === "delete" ? null : draftImagePath || null,
      price_visible: item.priceVisible !== undefined ? normalizeDraftBoolean(item.priceVisible) : true,
      traits_visible: item.traitsVisible !== undefined ? normalizeDraftBoolean(item.traitsVisible) : true,
      ...(typeof item.isSoldOut === "boolean" ? { is_sold_out: item.isSoldOut } : item.isNew ? { is_sold_out: false } : {}),
      updated_at: now,
    };
    const portionPayload = templateCapabilities.itemPortionLabel
      ? {
          portion_label: normalizeDraftString(item.portionLabel) || null,
          portion_visible: item.portionVisible !== undefined ? normalizeDraftBoolean(item.portionVisible) : true,
        }
      : item.isNew
        ? { portion_label: null, portion_visible: false }
        : {};
    const descriptionPayload = templateCapabilities.itemDescription
      ? { description: normalizeDraftString(item.description) || null }
      : item.isNew
        ? { description: null }
        : {};

    if (item.isNew) {
      if (!categoryId && !isAubeTable) redirectToMenuEditWithError(menuId, "새 아이템을 추가할 카테고리를 선택해 주세요.");
      if (!categoryId && isAubeTable && !resolvedPageId) {
        redirectToMenuEditWithError(menuId, "새 단독 메뉴를 추가할 메뉴 페이지를 선택해 주세요.");
      }
      if (categoryId) {
        const category = await assertCategoryBelongsToMenuSite(supabase, menuId, categoryId);
        if (isAubeTable) resolvedPageId = category.menu_page_id ?? resolvedPageId;
      } else if (resolvedPageId) {
        await assertMenuPageBelongsToMenuSite(supabase, menuId, resolvedPageId);
      }

      const categoryItemCountQuery = supabase
        .from("menu_items")
        .select("id", { count: "exact", head: true })
        .eq("menu_site_id", menuId);
      const { count: categoryItemCount, error: categoryItemCountError } = categoryId
        ? await categoryItemCountQuery.eq("category_id", categoryId)
        : await categoryItemCountQuery.is("category_id", null).eq("menu_page_id" as never, resolvedPageId);

      if (categoryItemCountError) {
        redirectToMenuEditWithError(menuId, `아이템 개수 확인에 실패했어요: ${categoryItemCountError.message}`);
      }

      if ((categoryItemCount ?? 0) >= MENU_LIMITS.maxItemsPerCategory) {
        redirectToMenuEditWithError(
          menuId,
          `${categoryId ? "이 코스" : "이 메뉴 페이지"}에는 아이템을 최대 ${MENU_LIMITS.maxItemsPerCategory}개까지 추가할 수 있어요.`
        );
      }

      const { count: totalItemCount, error: totalItemCountError } = await supabase
        .from("menu_items")
        .select("id", { count: "exact", head: true })
        .eq("menu_site_id", menuId);

      if (totalItemCountError) {
        redirectToMenuEditWithError(menuId, `전체 아이템 개수 확인에 실패했어요: ${totalItemCountError.message}`);
      }

      if ((totalItemCount ?? 0) >= MENU_LIMITS.maxItemsPerSite) {
        redirectToMenuEditWithError(menuId, `한 메뉴판에는 아이템을 최대 ${MENU_LIMITS.maxItemsPerSite}개까지 등록할 수 있어요.`);
      }

      const insertPayload: AubeTableMenuItemInsert = {
        menu_site_id: menuId,
        category_id: categoryId || null,
        ...(isAubeTable ? { menu_page_id: resolvedPageId || null } : {}),
        ...descriptionPayload,
        ...payloadInput,
        ...portionPayload,
      };
      delete insertPayload.updated_at;

      const insertResult = await supabase.from("menu_items").insert(insertPayload as never).select("id").single();
      let error = insertResult.error;
      let insertedItemId = insertResult.data?.id ?? "";

      if (isMissingBadgeLabelColumnError(error)) {
        const fallbackPayload = { ...insertPayload };
        delete fallbackPayload.badge_label;
        const fallbackResult = await supabase.from("menu_items").insert(fallbackPayload as never).select("id").single();
        error = fallbackResult.error;
        insertedItemId = fallbackResult.data?.id ?? "";
      }

      if (error) redirectToMenuEditWithError(menuId, `새 아이템 draft 저장에 실패했어요: ${error.message}`);
      if (insertedItemId) {
        itemIdMap.set(itemId, insertedItemId);
        if (priceOptionDrafts.length > 0) {
          const priceOptionInserts: MenuItemPriceOptionInsert[] = priceOptionDrafts.map((option) => ({
            id: createPriceOptionId(insertedItemId, option.id),
            menu_site_id: menuId,
            menu_item_id: insertedItemId,
            label: option.label,
            price: option.price,
            price_label: option.priceLabel || null,
            visible: option.visible,
            sort_order: option.sortOrder,
          }));
          const { error: priceOptionsError } = await supabase.from("menu_item_price_options").insert(priceOptionInserts);
          const missingPriceOptionsTable =
            priceOptionsError &&
            (priceOptionsError.message.toLowerCase().includes("menu_item_price_options") ||
              priceOptionsError.message.toLowerCase().includes("does not exist") ||
              priceOptionsError.code === "42P01");

          if (priceOptionsError && !missingPriceOptionsTable) {
            redirectToMenuEditWithError(menuId, `새 아이템 가격 옵션 저장에 실패했어요: ${priceOptionsError.message}`);
          }
        }
        if (templateCapabilities.itemTraits) {
          await syncMenuItemTraitSlots(supabase, menuId, insertedItemId, traitSlots);
        }
      }
      continue;
    }

    if (isAubeTable) {
      if (categoryId) {
        const category = await assertCategoryBelongsToMenuSite(supabase, menuId, categoryId);
        resolvedPageId = category.menu_page_id ?? resolvedPageId;
      } else if (resolvedPageId) {
        await assertMenuPageBelongsToMenuSite(supabase, menuId, resolvedPageId);
      } else {
        redirectToMenuEditWithError(menuId, "단독 메뉴를 표시할 메뉴 페이지를 선택해 주세요.");
      }
    }

    const payload: AubeTableMenuItemUpdate = {
      ...descriptionPayload,
      ...payloadInput,
      ...portionPayload,
      ...(isAubeTable ? { category_id: categoryId || null, menu_page_id: resolvedPageId || null } : {}),
    };

    const updateResult = await supabase
      .from("menu_items")
      .update(payload as never)
      .eq("id", itemId)
      .eq("menu_site_id", menuId)
      .select("id")
      .maybeSingle();
    let error = updateResult.error;
    let updatedItemId = updateResult.data?.id ?? "";

    if (isMissingBadgeLabelColumnError(error)) {
      const fallbackPayload = { ...payload };
      delete fallbackPayload.badge_label;
      const fallbackResult = await supabase
        .from("menu_items")
        .update(fallbackPayload as never)
        .eq("id", itemId)
        .eq("menu_site_id", menuId)
        .select("id")
        .maybeSingle();
      error = fallbackResult.error;
      updatedItemId = fallbackResult.data?.id ?? "";
    }

    if (error) redirectToMenuEditWithError(menuId, `아이템 draft 저장에 실패했어요: ${error.message}`);
    if (!updatedItemId) redirectToMenuEditWithError(menuId, "저장할 아이템을 찾지 못했어요. 새로고침 후 다시 시도해 주세요.");
    itemIdMap.set(itemId, updatedItemId);
    if (templateCapabilities.priceOptions && hasPriceOptionDraft) {
      const { data: savedPriceOptions, error: readPriceOptionsError } = await supabase
        .from("menu_item_price_options")
        .select("id, label, price_label")
        .eq("menu_site_id", menuId)
        .eq("menu_item_id", itemId);
      const missingPriceOptionsTable =
        readPriceOptionsError &&
        (readPriceOptionsError.message.toLowerCase().includes("menu_item_price_options") ||
          readPriceOptionsError.message.toLowerCase().includes("does not exist") ||
          readPriceOptionsError.code === "42P01");

      if (readPriceOptionsError && !missingPriceOptionsTable) {
        redirectToMenuEditWithError(menuId, `아이템 가격 옵션 확인에 실패했어요: ${readPriceOptionsError.message}`);
      }

      if (!readPriceOptionsError) {
        const plan = planPriceOptionSave(savedPriceOptions ?? [], priceOptionDrafts);
        const toRow = (option: (typeof priceOptionDrafts)[number]) => ({
          label: option.label,
          price: option.price,
          price_label: option.priceLabel || null,
          visible: option.visible,
          sort_order: option.sortOrder,
        });

        for (const { id, draft } of plan.updates) {
          if (draft.id) priceOptionIdMap.set(`${itemId}:${draft.id}`, id);
          const { error: updatePriceOptionError } = await supabase
            .from("menu_item_price_options")
            .update({ ...toRow(draft), updated_at: now })
            .eq("id", id)
            .eq("menu_site_id", menuId)
            .eq("menu_item_id", itemId);
          if (updatePriceOptionError) {
            redirectToMenuEditWithError(menuId, `아이템 가격 옵션 저장에 실패했어요: ${updatePriceOptionError.message}`);
          }
        }

        if (plan.inserts.length > 0) {
          const priceOptionInserts: MenuItemPriceOptionInsert[] = plan.inserts.map((option) => ({
            id: createPriceOptionId(itemId, option.id),
            menu_site_id: menuId,
            menu_item_id: itemId,
            ...toRow(option),
          }));
          const { error: insertPriceOptionsError } = await supabase.from("menu_item_price_options").insert(priceOptionInserts);
          if (insertPriceOptionsError) {
            redirectToMenuEditWithError(menuId, `아이템 가격 옵션 저장에 실패했어요: ${insertPriceOptionsError.message}`);
          }
          // A renamed option is a new row: move its sale over before the old row takes the sale with it.
          for (const option of plan.inserts) {
            const nextId = priceOptionIdMap.get(`${itemId}:${option.id}`);
            if (!isAubeTable || !nextId || !plan.deleteIds.includes(option.id)) continue;
            const { error: moveSaleError } = await supabase.from("menu_promotion_items").update({ price_option_id: nextId }).eq("price_option_id", option.id);
            if (moveSaleError && !moveSaleError.message.includes("price_option_id")) {
              redirectToMenuEditWithError(menuId, `가격 옵션의 타임세일을 옮기지 못했어요: ${moveSaleError.message}`);
            }
          }
        }

        if (plan.deleteIds.length > 0) {
          const { error: deletePriceOptionsError } = await supabase
            .from("menu_item_price_options")
            .delete()
            .eq("menu_site_id", menuId)
            .eq("menu_item_id", itemId)
            .in("id", plan.deleteIds);
          if (deletePriceOptionsError) {
            redirectToMenuEditWithError(menuId, `아이템 가격 옵션 정리에 실패했어요: ${deletePriceOptionsError.message}`);
          }
        }
      }
    }
    if (templateCapabilities.itemTraits) {
      await syncMenuItemTraitSlots(supabase, menuId, itemId, traitSlots);
    }
  }
  if (badgeStyleDrafts.length > 0 || nextPriceDisplayMode || itemDrafts.some(item => item.imageEnabled !== undefined)) {
    let settings = getJsonObject(menuSite.settings);
    let chipPageSettings: Json | undefined;
    if (badgeStyleDrafts.length > 0) {
      // Read again: the layout mode above may have just saved page_settings.
      const { data: currentSite, error: currentSiteError } = await supabase.from("menu_sites").select("page_settings").eq("id", menuId).maybeSingle();
      if (currentSiteError) redirectToMenuEditWithError(menuId, `배지 색상 확인에 실패했어요: ${currentSiteError.message}`);
      const saved = saveBadgeStyleDrafts({ templateKey: menuSite.template_key ?? "", settings, pageSettings: currentSite?.page_settings, drafts: badgeStyleDrafts });
      settings = getJsonObject(saved.settings);
      if (saved.pageChanged) chipPageSettings = saved.pageSettings as Json;
    }
    if (nextPriceDisplayMode) {
      settings.price_display_mode = nextPriceDisplayMode;
    }

    settings.item_image_visibility = mergeMenuItemImageVisibility(menuSite.settings, itemDrafts, itemIdMap);
    const { error } = await supabase
      .from("menu_sites")
      .update({ settings, ...(chipPageSettings ? { page_settings: chipPageSettings } : {}), updated_at: now })
      .eq("id", menuId);

    if (error) redirectToMenuEditWithError(menuId, `메뉴판 설정 저장에 실패했어요: ${error.message}`);
  }

  itemSaveEnd("success", { mappedItemCount: itemIdMap.size });

  await syncBasicItemPriceColumnValuesFromDrafts({
    supabase,
    menuId,
    itemDrafts,
    itemIdMap,
    priceColumnIdMap,
    deletedItemIdSet,
    categoryIdDeleteSet,
    canManageCategoryPriceColumns,
    trace,
  });

  await moveSharedSaleChipToSales(supabase, menuId, menuTimeSaleSavePayload?.entries ?? []);
  await syncMenuTimeSalesFromPayload({
    supabase,
    menuId,
    menuSite,
    payload: menuTimeSaleSavePayload,
    cafeAStarterResetFinalSavePayload,
    itemIdMap,
    priceColumnIdMap,
    priceOptionIdMap,
    deletedItemIdSet,
    trace,
  });

  if (!cafeAStarterResetFinalSavePayload) {
    const coverFeaturedEnd = startMenuSaveTraceStage(trace, "cover-featured-save", { mode: "remap-existing" });
    await remapFeaturedSlidesAfterMenuDraftSave({
      supabase,
      menuId,
      menuSite,
      itemDrafts,
      itemIdMap,
      deletedItemIdSet,
      categoryIdDeleteSet,
      previousItemNameById,
      updatedAt: now,
    });
    coverFeaturedEnd("success");
  }

  let menuWidgetImageCleanupInput: Parameters<typeof cleanupSavedMenuWidgetImages>[0] | null = null;

  if (menuWidgetFinalSaveDraftPayload && shouldRunMenuWidgetFinalSave(menuWidgetFinalSaveDraftPayload)) {
    const widgetSaveEnd = startMenuSaveTraceStage(trace, "widget-save", {
      widgetDraftCount: menuWidgetFinalSaveDraftPayload.widgetDrafts.length,
      deletedWidgetIdCount: menuWidgetFinalSaveDraftPayload.deletedWidgetIds.length,
      contentPageCount: menuWidgetFinalSaveDraftPayload.contentBlocksByPage.length,
      contentBlockCount: menuWidgetFinalSaveDraftPayload.contentBlocksByPage.reduce(
        (count, pageBlocks) => count + pageBlocks.blocks.length,
        0,
      ),
    });
    const remappedWidgetPayloadResult = remapMenuWidgetFinalSavePayloadIds({
      payload: menuWidgetFinalSaveDraftPayload,
      pageIdMap,
      categoryIdMap,
    });

    if (!remappedWidgetPayloadResult.ok) {
      widgetSaveEnd("error", { reason: "validation", errorCount: remappedWidgetPayloadResult.errors.length });
      redirectToMenuEditWithError(menuId, getMenuWidgetFinalSaveValidationMessage(remappedWidgetPayloadResult.errors));
    }

    const widgetSaveResult = await saveMenuWidgetsForFinalDraft({
      menuSiteId: menuId,
      payload: remappedWidgetPayloadResult.value,
    });

    if (!widgetSaveResult.ok) {
      widgetSaveEnd("error", {
        reason: "save-failed",
        errorCode: widgetSaveResult.error.code,
      });
      console.warn("[saveMenuManagementBasicDraftAction] menu widget final save failed", {
        menuId,
        code: widgetSaveResult.error.code,
        field: widgetSaveResult.error.field,
      });
      redirectToMenuEditWithError(menuId, getMenuWidgetFinalSaveActionErrorMessage(widgetSaveResult.error));
    }
    widgetSaveEnd("success", {
      assetCleanupPlanCount: widgetSaveResult.assetCleanupPlans.length,
      assetChangeCount: widgetSaveResult.assetChanges.length,
    });

    if (widgetSaveResult.assetCleanupPlans.length > 0 || widgetSaveResult.assetChanges.length > 0) {
      menuWidgetImageCleanupInput = {
        menuSiteId: menuId,
        assetCleanupPlans: widgetSaveResult.assetCleanupPlans,
        assetChanges: widgetSaveResult.assetChanges,
      };
    }
  }

  if (cafeAStarterResetFinalSavePayload) {
    const coverFeaturedEnd = startMenuSaveTraceStage(trace, "cover-featured-save", { mode: "starter-reset" });
    await saveCafeAStarterResetCoverAndFeaturedAfterMenuDraftSave({
      supabase,
      menuId,
      menuSite,
      snapshot: cafeAStarterResetFinalSavePayload.snapshot,
      itemIdMap,
      updatedAt: now,
    });
    coverFeaturedEnd("success");
  }

  if (menuWidgetImageCleanupInput) {
    const cleanupEnd = startMenuSaveTraceStage(trace, "cleanup", {
      candidateCount: menuWidgetImageCleanupInput.assetCleanupPlans.length + menuWidgetImageCleanupInput.assetChanges.length,
    });
    const cleanupResult = await cleanupSavedMenuWidgetImages(menuWidgetImageCleanupInput);

    if (!cleanupResult.ok) {
      cleanupEnd("error", {
        removedCount: cleanupResult.removedPaths.length,
        warningCount: cleanupResult.warnings.length,
      });
      console.warn("[saveMenuManagementBasicDraftAction] menu widget image cleanup failed", {
        menuId,
        candidateCount: menuWidgetImageCleanupInput.assetCleanupPlans.length + menuWidgetImageCleanupInput.assetChanges.length,
        removedCount: cleanupResult.removedPaths.length,
        warningCodes: cleanupResult.warnings.map((warning) => warning.code),
      });
    } else {
      cleanupEnd("success", { removedCount: cleanupResult.removedPaths.length });
    }
  }

  const revalidationEnd = startMenuSaveTraceStage(trace, "revalidation");
  revalidateMenuPaths(menuId, menuSite.slug);
  revalidationEnd("success");
  actionEnd("success");
  redirectAfterEditorSave(menuId, "menu", "메뉴 관리 내용이 저장됐어요.");
}

export async function copyMenuItemAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const itemId = getString(formData, "itemId");

  if (!menuId || !itemId) {
    redirect("/mypage?error=missing-menu-item-id");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const templateCapabilities = getTemplateCapabilities(menuSite.template_key);
  const maxPriceOptionsPerItem = getMaxPriceOptionsPerItem(templateCapabilities);
  await assertItemBelongsToMenuSite(supabase, menuId, itemId);

  const menuItemCopySelect =
    "id, category_id, name, set_name, description, price, price_label, price_visible, portion_label, portion_visible, image_url, image_path, badge_label, badge_type, origin_info, is_sold_out, traits_visible, visible, sort_order";
  const legacyMenuItemCopySelect =
    "id, category_id, name, set_name, description, price, price_label, price_visible, portion_label, portion_visible, image_url, image_path, badge_type, origin_info, is_sold_out, traits_visible, visible, sort_order";

  let { data: sourceItem, error: sourceItemError } = await supabase
    .from("menu_items")
    .select(menuItemCopySelect)
    .eq("id", itemId)
    .eq("menu_site_id", menuId)
    .maybeSingle();

  if (isMissingBadgeLabelColumnError(sourceItemError)) {
    const fallbackResult = await supabase
      .from("menu_items")
      .select(legacyMenuItemCopySelect)
      .eq("id", itemId)
      .eq("menu_site_id", menuId)
      .maybeSingle();
    sourceItem = fallbackResult.data ? { ...fallbackResult.data, badge_label: null } : null;
    sourceItemError = fallbackResult.error;
  }

  if (sourceItemError || !sourceItem) {
    redirectToMenuEditWithError(menuId, sourceItemError ? `복사할 아이템 확인에 실패했어요: ${sourceItemError.message}` : "복사할 아이템을 찾을 수 없어요.");
  }

  const categoryId = sourceItem.category_id;
  if (!categoryId) {
    redirectToMenuEditWithError(menuId, "카테고리가 없는 아이템은 복사할 수 없어요.");
  }

  await assertCategoryBelongsToMenuSite(supabase, menuId, categoryId);

  const { count: categoryItemCount, error: categoryItemCountError } = await supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuId)
    .eq("category_id", categoryId);

  if (categoryItemCountError) {
    redirectToMenuEditWithError(menuId, `아이템 개수 확인에 실패했어요: ${categoryItemCountError.message}`);
  }

  if ((categoryItemCount ?? 0) >= MENU_LIMITS.maxItemsPerCategory) {
    redirectToMenuEditWithError(menuId, `이 카테고리에는 아이템을 최대 ${MENU_LIMITS.maxItemsPerCategory}개까지 추가할 수 있어요.`);
  }

  const { count: totalItemCount, error: totalItemCountError } = await supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuId);

  if (totalItemCountError) {
    redirectToMenuEditWithError(menuId, `전체 아이템 개수 확인에 실패했어요: ${totalItemCountError.message}`);
  }

  if ((totalItemCount ?? 0) >= MENU_LIMITS.maxItemsPerSite) {
    redirectToMenuEditWithError(menuId, `한 메뉴판에는 아이템을 최대 ${MENU_LIMITS.maxItemsPerSite}개까지 등록할 수 있어요.`);
  }

  const itemWithOptionalBadgeLabel = sourceItem as typeof sourceItem & { badge_label?: string | null };
  const payload: MenuItemInsert = {
    menu_site_id: menuId,
    category_id: categoryId,
    name: `${sourceItem.name || "아이템"} 복사본`,
    set_name: sourceItem.set_name,
    description: sourceItem.description,
    price: sourceItem.price,
    price_label: sourceItem.price_label,
    price_visible: sourceItem.price_visible,
    portion_label: templateCapabilities.itemPortionLabel ? sourceItem.portion_label : null,
    portion_visible: templateCapabilities.itemPortionLabel ? sourceItem.portion_visible : false,
    image_url: sourceItem.image_url,
    image_path: sourceItem.image_path,
    badge_label: itemWithOptionalBadgeLabel.badge_label ?? null,
    badge_type: sourceItem.badge_type,
    recommended: false,
    origin_info: sourceItem.origin_info,
    is_best: false,
    is_sold_out: false,
    traits_visible: sourceItem.traits_visible,
    visible: sourceItem.visible,
    sort_order: categoryItemCount ?? 0,
  };

  let { data: copiedItem, error: copiedItemError } = await supabase.from("menu_items").insert(payload).select("id").single();

  if (isMissingBadgeLabelColumnError(copiedItemError)) {
    const fallbackPayload = { ...payload };
    delete fallbackPayload.badge_label;
    const fallbackResult = await supabase.from("menu_items").insert(fallbackPayload).select("id").single();
    copiedItem = fallbackResult.data;
    copiedItemError = fallbackResult.error;
  }

  if (copiedItemError || !copiedItem) {
    redirectToMenuEditWithError(menuId, copiedItemError ? `아이템 복사에 실패했어요: ${copiedItemError.message}` : "아이템 복사에 실패했어요.");
  }

  const { data: sourcePriceOptions, error: priceOptionsError } = await supabase
    .from("menu_item_price_options")
    .select("label, price, price_label, visible, sort_order")
    .eq("menu_site_id", menuId)
    .eq("menu_item_id", itemId)
    .order("sort_order", { ascending: true });

  if (
    priceOptionsError &&
    !priceOptionsError.message.toLowerCase().includes("menu_item_price_options") &&
    !priceOptionsError.message.toLowerCase().includes("does not exist") &&
    priceOptionsError.code !== "42P01"
  ) {
    redirectToMenuEditWithError(menuId, `아이템 복사 중 가격 옵션 확인에 실패했어요: ${priceOptionsError.message}`);
  }

  const priceOptionPayloads: MenuItemPriceOptionInsert[] = (sourcePriceOptions ?? []).slice(0, maxPriceOptionsPerItem).map((option) => ({
    menu_site_id: menuId,
    menu_item_id: copiedItem.id,
    label: option.label,
    price: option.price,
    price_label: option.price_label,
    visible: option.visible,
    sort_order: option.sort_order,
  }));

  if (priceOptionPayloads.length > 0) {
    const { error: copyPriceOptionsError } = await supabase.from("menu_item_price_options").insert(priceOptionPayloads);
    if (copyPriceOptionsError) {
      redirectToMenuEditWithError(menuId, `아이템은 복사되었지만 가격 옵션 복사에 실패했어요: ${copyPriceOptionsError.message}`);
    }
  }

  const { data: sourceTraits, error: traitsError } = await supabase
    .from("menu_item_traits")
    .select("label, value, max_value, visible, sort_order")
    .eq("menu_site_id", menuId)
    .eq("menu_item_id", itemId);

  if (
    traitsError &&
    !traitsError.message.toLowerCase().includes("menu_item_traits") &&
    !traitsError.message.toLowerCase().includes("does not exist") &&
    traitsError.code !== "42P01"
  ) {
    redirectToMenuEditWithError(menuId, `아이템 복사 중 맛/특징 지표 확인에 실패했어요: ${traitsError.message}`);
  }

  const traitPayloads: MenuItemTraitInsert[] = (sourceTraits ?? []).map((trait) => ({
    menu_site_id: menuId,
    menu_item_id: copiedItem.id,
    label: trait.label,
    value: trait.value,
    max_value: trait.max_value,
    visible: trait.visible,
    sort_order: trait.sort_order,
  }));

  if (traitPayloads.length > 0) {
    const { error: copyTraitsError } = await supabase.from("menu_item_traits").insert(traitPayloads);
    if (copyTraitsError) {
      redirectToMenuEditWithError(menuId, `아이템은 복사되었지만 맛/특징 지표 복사에 실패했어요: ${copyTraitsError.message}`);
    }
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  const templateType = getTemplateType(menuSite.template_key);
  redirect(getEditPath(menuId, {
    tab: "menu",
    message: templateType === "price_list" ? "서비스가 복사됐어요." : "메뉴 아이템이 복사됐어요.",
    editingItemId: copiedItem.id,
  }));
}

export async function reorderMenuItemsAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const categoryId = getString(formData, "categoryId");
  const orderedIds = getOrderedIds(formData);

  if (!menuId || !categoryId || orderedIds.length === 0) {
    redirectToMenuEditWithError(menuId, "아이템 순서를 저장할 항목이 없어요.");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertCategoryBelongsToMenuSite(supabase, menuId, categoryId);
  const { data: currentItems, error: itemsError } = await supabase
    .from("menu_items")
    .select("id")
    .eq("menu_site_id", menuId)
    .eq("category_id", categoryId);

  if (itemsError) {
    redirectToMenuEditWithError(menuId, `아이템 순서 확인에 실패했어요: ${itemsError.message}`);
  }

  const itemIds = new Set((currentItems ?? []).map((item) => item.id));
  const canSaveOrder = orderedIds.length === itemIds.size && orderedIds.every((id) => itemIds.has(id));

  if (!canSaveOrder) {
    redirectToMenuEditWithError(menuId, "현재 아이템 목록과 순서 정보가 일치하지 않아요. 새로고침 후 다시 시도해 주세요.");
  }

  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase.from("menu_items").update({ sort_order: index, updated_at: new Date().toISOString() }).eq("id", id).eq("menu_site_id", menuId)
    )
  );
  const error = results.find((result) => result.error)?.error;

  if (error) {
    redirectToMenuEditWithError(menuId, `아이템 순서 저장에 실패했어요: ${error.message}`);
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "아이템 순서가 저장됐어요.");
}

export async function deleteMenuItemAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const itemId = getString(formData, "itemId");

  if (!menuId || !itemId) {
    redirect("/mypage?error=missing-menu-item-id");
  }

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const item = await assertItemBelongsToMenuSite(supabase, menuId, itemId);

  const { count, error: countError } = await supabase
    .from("menu_item_traits")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuId)
    .eq("menu_item_id", itemId);

  if (countError) {
    redirectToMenuEditWithError(menuId, `하위 맛/특징 지표 확인에 실패했어요: ${countError.message}`);
  }

  if ((count ?? 0) > 0) {
    const { error: hideError } = await supabase
      .from("menu_items")
      .update({ visible: false, updated_at: new Date().toISOString() })
      .eq("id", itemId)
      .eq("menu_site_id", menuId);

    if (hideError) {
      redirectToMenuEditWithError(menuId, `아이템 숨김 처리에 실패했어요: ${hideError.message}`);
    }

    revalidateMenuPaths(menuId, menuSite.slug);
    redirectToMenuEdit(menuId, "하위 맛/특징 지표가 있어 삭제하지 않고 메뉴판 표시를 껐어요.");
  }

  const { error } = await supabase
    .from("menu_items")
    .delete()
    .eq("id", itemId)
    .eq("menu_site_id", menuId);

  if (error) {
    redirectToMenuEditWithError(menuId, `아이템 삭제에 실패했어요: ${error.message}`);
  }

  const removeError = await removeMenuImagePath(supabase, menuId, item.image_path);

  if (removeError) {
    redirectToMenuEditWithError(menuId, `아이템은 삭제되었지만 Storage 이미지 정리에 실패했어요: ${removeError.message}`);
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "아이템이 삭제됐어요.");
}

export async function createMenuItemPriceOptionAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const itemId = getString(formData, "itemId");
  if (!menuId || !itemId) redirect("/mypage?error=missing-menu-item-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const templateCapabilities = getTemplateCapabilities(menuSite.template_key);
  const maxPriceOptionsPerItem = getMaxPriceOptionsPerItem(templateCapabilities);
  await assertItemBelongsToMenuSite(supabase, menuId, itemId);

  const { count: optionCount, error: optionCountError } = await supabase
    .from("menu_item_price_options")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuId)
    .eq("menu_item_id", itemId);

  if (optionCountError) {
    redirectToMenuEditWithError(menuId, `가격 옵션 개수 확인에 실패했어요: ${optionCountError.message}`);
  }

  if ((optionCount ?? 0) >= maxPriceOptionsPerItem) {
    redirectToMenuEditWithError(menuId, getPriceOptionLimitError(maxPriceOptionsPerItem));
  }

  const payloadInput = validatePriceOptionForm(menuId, formData);
  const payload: MenuItemPriceOptionInsert = {
    menu_site_id: menuId,
    menu_item_id: itemId,
    visible: true,
    ...payloadInput,
  };
  const { error } = await supabase.from("menu_item_price_options").insert(payload);

  if (error) redirectToMenuEditWithError(menuId, `가격 옵션 추가에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "가격 옵션이 추가됐어요.");
}

export async function updateMenuItemPriceOptionAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const priceOptionId = getString(formData, "priceOptionId");
  if (!menuId || !priceOptionId) redirect("/mypage?error=missing-price-option-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertPriceOptionBelongsToMenuSite(supabase, menuId, priceOptionId);

  const payloadInput = validatePriceOptionForm(menuId, formData);
  const payload: MenuItemPriceOptionUpdate = { ...payloadInput, updated_at: new Date().toISOString() };
  const { error } = await supabase.from("menu_item_price_options").update(payload).eq("id", priceOptionId).eq("menu_site_id", menuId);

  if (error) redirectToMenuEditWithError(menuId, `가격 옵션 저장에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "가격 옵션이 저장됐어요.");
}

export async function deleteMenuItemPriceOptionAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const priceOptionId = getString(formData, "priceOptionId");
  if (!menuId || !priceOptionId) redirect("/mypage?error=missing-price-option-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertPriceOptionBelongsToMenuSite(supabase, menuId, priceOptionId);
  const { error } = await supabase.from("menu_item_price_options").delete().eq("id", priceOptionId).eq("menu_site_id", menuId);

  if (error) redirectToMenuEditWithError(menuId, `가격 옵션 삭제에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "가격 옵션이 삭제됐어요.");
}

export async function createMenuItemTraitAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const itemId = getString(formData, "itemId");
  if (!menuId || !itemId) redirect("/mypage?error=missing-menu-item-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertItemBelongsToMenuSite(supabase, menuId, itemId);

  const { count: traitCount, error: traitCountError } = await supabase
    .from("menu_item_traits")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuId)
    .eq("menu_item_id", itemId);

  if (traitCountError) {
    redirectToMenuEditWithError(menuId, `맛/특징 지표 개수 확인에 실패했어요: ${traitCountError.message}`);
  }

  if ((traitCount ?? 0) >= MENU_LIMITS.maxTraitsPerItem) {
    redirectToMenuEditWithError(menuId, `맛/특징 지표는 아이템당 최대 ${MENU_LIMITS.maxTraitsPerItem}개까지 등록할 수 있어요.`);
  }

  const validation = validateMenuItemTrait({
    label: formData.get("trait_label"),
    value: formData.get("trait_value"),
    max_value: formData.get("trait_max_value"),
    visible: getBoolean(formData, "trait_visible"),
    sort_order: formData.get("trait_sort_order"),
  });

  if (!validation.ok) redirectToMenuEditWithError(menuId, validation.message);

  const payload: MenuItemTraitInsert = {
    menu_site_id: menuId,
    menu_item_id: itemId,
    ...validation.trait,
  };
  const { error } = await supabase.from("menu_item_traits").insert(payload);

  if (error) redirectToMenuEditWithError(menuId, `맛/특징 지표 추가에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "맛/특징 지표가 추가됐어요.");
}

export async function updateMenuItemTraitAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const traitId = getString(formData, "traitId");
  if (!menuId || !traitId) redirect("/mypage?error=missing-trait-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertTraitBelongsToMenuSite(supabase, menuId, traitId);

  const validation = validateMenuItemTrait({
    label: formData.get("trait_label"),
    value: formData.get("trait_value"),
    max_value: formData.get("trait_max_value"),
    visible: getBoolean(formData, "trait_visible"),
    sort_order: formData.get("trait_sort_order"),
  });

  if (!validation.ok) redirectToMenuEditWithError(menuId, validation.message);

  const payload: MenuItemTraitUpdate = { ...validation.trait, updated_at: new Date().toISOString() };
  const { error } = await supabase.from("menu_item_traits").update(payload).eq("id", traitId).eq("menu_site_id", menuId);

  if (error) redirectToMenuEditWithError(menuId, `맛/특징 지표 저장에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "맛/특징 지표가 저장됐어요.");
}

export async function deleteMenuItemTraitAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const traitId = getString(formData, "traitId");
  if (!menuId || !traitId) redirect("/mypage?error=missing-trait-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertTraitBelongsToMenuSite(supabase, menuId, traitId);
  const { error } = await supabase.from("menu_item_traits").delete().eq("id", traitId).eq("menu_site_id", menuId);

  if (error) redirectToMenuEditWithError(menuId, `맛/특징 지표 삭제에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToMenuEdit(menuId, "맛/특징 지표가 삭제됐어요.");
}

export async function createChefAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const chefName = getString(formData, "chef_name");
  const chefRole = getString(formData, "chef_role");
  const chefDescription = getString(formData, "chef_description");

  if (!chefName) redirectToTabEditWithError(menuId, "about", "셰프/인물 이름을 입력해 주세요.");
  if (!chefRole) redirectToTabEditWithError(menuId, "about", "셰프/인물 역할을 입력해 주세요.");
  if (!chefDescription) redirectToTabEditWithError(menuId, "about", "셰프/인물 소개를 입력해 주세요.");
  validateRequiredText(menuId, chefName, "셰프/인물 이름", MENU_FIELD_LIMITS.menuChefs.chefName, "about");
  validateRequiredText(menuId, chefRole, "셰프/인물 역할", MENU_FIELD_LIMITS.menuChefs.chefRole, "about");
  validateRequiredText(menuId, chefDescription, "셰프/인물 소개", MENU_FIELD_LIMITS.menuChefs.chefDescription, "about");

  const { count: chefCount, error: chefCountError } = await supabase
    .from("menu_chefs")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuId);

  if (chefCountError) redirectToTabEditWithError(menuId, "about", `셰프/인물 개수 확인에 실패했어요: ${chefCountError.message}`);
  if ((chefCount ?? 0) >= MENU_LIMITS.maxChefsPerSite) {
    redirectToTabEditWithError(menuId, "about", `셰프/인물 정보는 최대 ${MENU_LIMITS.maxChefsPerSite}명까지 등록할 수 있어요.`);
  }

  const payload: MenuChefInsert = {
    menu_site_id: menuId,
    chef_name: chefName,
    chef_role: chefRole,
    chef_description: chefDescription,
    visible: getBoolean(formData, "chef_visible"),
    sort_order: getNumber(formData, "chef_sort_order"),
  };
  const { error } = await supabase.from("menu_chefs").insert(payload);

  if (error) redirectToTabEditWithError(menuId, "about", `셰프/인물 추가에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "about", "셰프/인물 정보가 추가됐어요.");
}

export async function updateChefAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const chefId = getString(formData, "chefId");
  if (!menuId || !chefId) redirect("/mypage?error=missing-chef-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertChefBelongsToMenuSite(supabase, menuId, chefId);
  const chefName = getString(formData, "chef_name");
  const chefRole = getString(formData, "chef_role");
  const chefDescription = getString(formData, "chef_description");

  if (!chefName) redirectToTabEditWithError(menuId, "about", "셰프/인물 이름을 입력해 주세요.");
  if (!chefRole) redirectToTabEditWithError(menuId, "about", "셰프/인물 역할을 입력해 주세요.");
  if (!chefDescription) redirectToTabEditWithError(menuId, "about", "셰프/인물 소개를 입력해 주세요.");
  validateRequiredText(menuId, chefName, "셰프/인물 이름", MENU_FIELD_LIMITS.menuChefs.chefName, "about");
  validateRequiredText(menuId, chefRole, "셰프/인물 역할", MENU_FIELD_LIMITS.menuChefs.chefRole, "about");
  validateRequiredText(menuId, chefDescription, "셰프/인물 소개", MENU_FIELD_LIMITS.menuChefs.chefDescription, "about");

  const payload: MenuChefUpdate = {
    chef_name: chefName,
    chef_role: chefRole,
    chef_description: chefDescription,
    visible: getBoolean(formData, "chef_visible"),
    sort_order: getNumber(formData, "chef_sort_order"),
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.from("menu_chefs").update(payload).eq("id", chefId).eq("menu_site_id", menuId);

  if (error) redirectToTabEditWithError(menuId, "about", `셰프/인물 저장에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "about", "셰프/인물 정보가 저장됐어요.");
}

export async function deleteChefAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const chefId = getString(formData, "chefId");
  if (!menuId || !chefId) redirect("/mypage?error=missing-chef-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const chef = await assertChefBelongsToMenuSite(supabase, menuId, chefId);
  const { error } = await supabase.from("menu_chefs").delete().eq("id", chefId).eq("menu_site_id", menuId);

  if (error) redirectToTabEditWithError(menuId, "about", `셰프/인물 삭제에 실패했어요: ${error.message}`);

  const removeError = await removeMenuImagePath(supabase, menuId, chef.chef_image_path);

  if (removeError) {
    redirectToTabEditWithError(menuId, "about", `셰프/인물 정보는 삭제되었지만 Storage 이미지 정리에 실패했어요: ${removeError.message}`);
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "about", "셰프/인물 정보가 삭제됐어요.");
}

export async function createEventAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const title = getString(formData, "event_title");
  const description = getString(formData, "event_description");

  if (!title) redirectToTabEditWithError(menuId, "events", "이벤트 제목을 입력해 주세요.");
  if (!description) redirectToTabEditWithError(menuId, "events", "이벤트 설명을 입력해 주세요.");
  validateRequiredText(menuId, title, "이벤트 제목", MENU_FIELD_LIMITS.menuEvents.eventTitle, "events");
  validateRequiredText(menuId, description, "이벤트 설명", MENU_FIELD_LIMITS.menuEvents.eventDescription, "events");
  validateOptionalText(menuId, getNullableString(formData, "event_subtitle"), "이벤트 부제목", MENU_FIELD_LIMITS.menuEvents.eventSubtitle, "events");
  validateOptionalText(menuId, getNullableString(formData, "event_period"), "이벤트 기간 문구", MENU_FIELD_LIMITS.menuEvents.eventPeriod, "events");
  validateOptionalText(menuId, getNullableString(formData, "event_benefit"), "이벤트 혜택", MENU_FIELD_LIMITS.menuEvents.eventBenefit, "events");
  validateOptionalText(menuId, getNullableString(formData, "event_detail"), "이벤트 상세", MENU_FIELD_LIMITS.menuEvents.eventDetail, "events");
  validateOptionalText(menuId, getNullableString(formData, "event_regular_price_label"), "정가 표시 문구", MENU_FIELD_LIMITS.menuEvents.eventRegularPriceLabel, "events");
  validateOptionalText(menuId, getNullableString(formData, "event_sale_price_label"), "할인가/이벤트가 표시 문구", MENU_FIELD_LIMITS.menuEvents.eventSalePriceLabel, "events");
  validateOptionalText(menuId, getNullableString(formData, "event_link_url"), "이벤트 링크 URL", MENU_FIELD_LIMITS.menuEvents.linkUrl, "events");
  const eventRegularPriceLabel = getNullableString(formData, "event_regular_price_label");
  const eventSalePriceLabel = getNullableString(formData, "event_sale_price_label");
  const hasEventPriceData = Boolean(eventRegularPriceLabel || eventSalePriceLabel);

  const { count: eventCount, error: eventCountError } = await supabase
    .from("menu_events")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuId);

  if (eventCountError) redirectToTabEditWithError(menuId, "events", `이벤트 개수 확인에 실패했어요: ${eventCountError.message}`);
  if ((eventCount ?? 0) >= MENU_LIMITS.maxEventsPerSite) {
    redirectToTabEditWithError(menuId, "events", `이벤트는 최대 ${MENU_LIMITS.maxEventsPerSite}개까지 등록할 수 있어요.`);
  }

  const payload: MenuEventInsert = {
    menu_site_id: menuId,
    event_title: title,
    event_subtitle: getNullableString(formData, "event_subtitle"),
    event_description: description,
    event_period: getNullableString(formData, "event_period"),
    event_benefit: getNullableString(formData, "event_benefit"),
    event_detail: getNullableString(formData, "event_detail"),
    event_regular_price_label: eventRegularPriceLabel,
    event_sale_price_label: eventSalePriceLabel,
    event_price_visible: Boolean(getBoolean(formData, "event_price_visible") && hasEventPriceData),
    start_date: getDateString(formData, "event_start_date"),
    end_date: getDateString(formData, "event_end_date"),
    link_url: getNullableString(formData, "event_link_url"),
    visible: getBoolean(formData, "event_visible"),
    sort_order: getNumber(formData, "event_sort_order"),
  };
  const { error } = await supabase.from("menu_events").insert(payload);

  if (error) redirectToTabEditWithError(menuId, "events", `이벤트 추가에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "events", "이벤트가 추가됐어요.");
}

export async function updateEventAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const eventId = getString(formData, "eventId");
  if (!menuId || !eventId) redirect("/mypage?error=missing-event-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertEventBelongsToMenuSite(supabase, menuId, eventId);
  const title = getString(formData, "event_title");
  const description = getString(formData, "event_description");

  if (!title) redirectToTabEditWithError(menuId, "events", "이벤트 제목을 입력해 주세요.");
  if (!description) redirectToTabEditWithError(menuId, "events", "이벤트 설명을 입력해 주세요.");
  validateRequiredText(menuId, title, "이벤트 제목", MENU_FIELD_LIMITS.menuEvents.eventTitle, "events");
  validateRequiredText(menuId, description, "이벤트 설명", MENU_FIELD_LIMITS.menuEvents.eventDescription, "events");
  validateOptionalText(menuId, getNullableString(formData, "event_subtitle"), "이벤트 부제목", MENU_FIELD_LIMITS.menuEvents.eventSubtitle, "events");
  validateOptionalText(menuId, getNullableString(formData, "event_period"), "이벤트 기간 문구", MENU_FIELD_LIMITS.menuEvents.eventPeriod, "events");
  validateOptionalText(menuId, getNullableString(formData, "event_benefit"), "이벤트 혜택", MENU_FIELD_LIMITS.menuEvents.eventBenefit, "events");
  validateOptionalText(menuId, getNullableString(formData, "event_detail"), "이벤트 상세", MENU_FIELD_LIMITS.menuEvents.eventDetail, "events");
  validateOptionalText(menuId, getNullableString(formData, "event_regular_price_label"), "정가 표시 문구", MENU_FIELD_LIMITS.menuEvents.eventRegularPriceLabel, "events");
  validateOptionalText(menuId, getNullableString(formData, "event_sale_price_label"), "할인가/이벤트가 표시 문구", MENU_FIELD_LIMITS.menuEvents.eventSalePriceLabel, "events");
  validateOptionalText(menuId, getNullableString(formData, "event_link_url"), "이벤트 링크 URL", MENU_FIELD_LIMITS.menuEvents.linkUrl, "events");
  const eventRegularPriceLabel = getNullableString(formData, "event_regular_price_label");
  const eventSalePriceLabel = getNullableString(formData, "event_sale_price_label");
  const hasEventPriceData = Boolean(eventRegularPriceLabel || eventSalePriceLabel);

  const payload: MenuEventUpdate = {
    event_title: title,
    event_subtitle: getNullableString(formData, "event_subtitle"),
    event_description: description,
    event_period: getNullableString(formData, "event_period"),
    event_benefit: getNullableString(formData, "event_benefit"),
    event_detail: getNullableString(formData, "event_detail"),
    event_regular_price_label: eventRegularPriceLabel,
    event_sale_price_label: eventSalePriceLabel,
    event_price_visible: Boolean(getBoolean(formData, "event_price_visible") && hasEventPriceData),
    start_date: getDateString(formData, "event_start_date"),
    end_date: getDateString(formData, "event_end_date"),
    link_url: getNullableString(formData, "event_link_url"),
    visible: getBoolean(formData, "event_visible"),
    sort_order: getNumber(formData, "event_sort_order"),
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.from("menu_events").update(payload).eq("id", eventId).eq("menu_site_id", menuId);

  if (error) redirectToTabEditWithError(menuId, "events", `이벤트 저장에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "events", "이벤트가 저장됐어요.");
}

export async function deleteEventAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const eventId = getString(formData, "eventId");
  if (!menuId || !eventId) redirect("/mypage?error=missing-event-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const event = await assertEventBelongsToMenuSite(supabase, menuId, eventId);
  const { error } = await supabase.from("menu_events").delete().eq("id", eventId).eq("menu_site_id", menuId);

  if (error) redirectToTabEditWithError(menuId, "events", `이벤트 삭제에 실패했어요: ${error.message}`);

  const removeError = await removeMenuImagePath(supabase, menuId, event.event_image_path);

  if (removeError) {
    redirectToTabEditWithError(menuId, "events", `이벤트는 삭제되었지만 Storage 이미지 정리에 실패했어요: ${removeError.message}`);
  }

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "events", "이벤트가 삭제됐어요.");
}

async function validateSocialLinkForm(menuId: string, formData: FormData) {
  const type = getString(formData, "social_type");
  const label = getString(formData, "social_label");
  const displayName = getString(formData, "social_display_name");
  const url = getString(formData, "social_url");

  if (!isSocialLinkType(type)) redirectToTabEditWithError(menuId, "about", "SNS 종류를 선택해 주세요.");
  if (!label) redirectToTabEditWithError(menuId, "about", "SNS 화면 표시 라벨을 입력해 주세요.");
  if (!displayName) redirectToTabEditWithError(menuId, "about", "SNS 아이디/표시명을 입력해 주세요.");
  validateRequiredText(menuId, label, "SNS 화면 표시 라벨", MENU_FIELD_LIMITS.menuSocialLinks.label, "about");
  validateRequiredText(menuId, displayName, "SNS 아이디/표시명", MENU_FIELD_LIMITS.menuSocialLinks.displayName, "about");
  validateRequiredText(menuId, url, "SNS URL", MENU_FIELD_LIMITS.menuSocialLinks.url, "about");
  if (!/^https?:\/\//i.test(url)) redirectToTabEditWithError(menuId, "about", "SNS URL은 http:// 또는 https://로 시작해야 해요.");

  return {
    type,
    label,
    display_name: displayName,
    url,
    visible: getBoolean(formData, "social_visible"),
    sort_order: getNumber(formData, "social_sort_order"),
  };
}

export async function createSocialLinkAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  const payloadInput = await validateSocialLinkForm(menuId, formData);

  const { data: existingLinks, error: existingError } = await supabase
    .from("menu_social_links")
    .select("id, type")
    .eq("menu_site_id", menuId);

  if (existingError) redirectToTabEditWithError(menuId, "about", `SNS 링크 확인에 실패했어요: ${existingError.message}`);
  if ((existingLinks ?? []).length >= MENU_LIMITS.maxSocialLinksPerSite) {
    redirectToTabEditWithError(menuId, "about", `SNS 링크는 최대 ${MENU_LIMITS.maxSocialLinksPerSite}개까지 등록할 수 있어요.`);
  }
  if ((existingLinks ?? []).some((link) => link.type === payloadInput.type)) {
    redirectToTabEditWithError(menuId, "about", "같은 SNS 종류는 한 번만 등록할 수 있어요.");
  }

  const payload: MenuSocialLinkInsert = { menu_site_id: menuId, ...payloadInput };
  const { error } = await supabase.from("menu_social_links").insert(payload);

  if (error) redirectToTabEditWithError(menuId, "about", `SNS 링크 추가에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "about", "SNS 링크가 추가됐어요.");
}

export async function updateSocialLinkAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const socialLinkId = getString(formData, "socialLinkId");
  if (!menuId || !socialLinkId) redirect("/mypage?error=missing-social-link-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertSocialLinkBelongsToMenuSite(supabase, menuId, socialLinkId);
  const payloadInput = await validateSocialLinkForm(menuId, formData);

  const { data: duplicate, error: duplicateError } = await supabase
    .from("menu_social_links")
    .select("id")
    .eq("menu_site_id", menuId)
    .eq("type", payloadInput.type)
    .neq("id", socialLinkId)
    .maybeSingle();

  if (duplicateError) redirectToTabEditWithError(menuId, "about", `SNS 중복 확인에 실패했어요: ${duplicateError.message}`);
  if (duplicate) redirectToTabEditWithError(menuId, "about", "같은 SNS 종류는 한 번만 등록할 수 있어요.");

  const payload: MenuSocialLinkUpdate = { ...payloadInput, updated_at: new Date().toISOString() };
  const { error } = await supabase.from("menu_social_links").update(payload).eq("id", socialLinkId).eq("menu_site_id", menuId);

  if (error) redirectToTabEditWithError(menuId, "about", `SNS 링크 저장에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "about", "SNS 링크가 저장됐어요.");
}

export async function deleteSocialLinkAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  const socialLinkId = getString(formData, "socialLinkId");
  if (!menuId || !socialLinkId) redirect("/mypage?error=missing-social-link-id");

  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  await assertSocialLinkBelongsToMenuSite(supabase, menuId, socialLinkId);
  const { error } = await supabase.from("menu_social_links").delete().eq("id", socialLinkId).eq("menu_site_id", menuId);

  if (error) redirectToTabEditWithError(menuId, "about", `SNS 링크 삭제에 실패했어요: ${error.message}`);

  revalidateMenuPaths(menuId, menuSite.slug);
  redirectToTabEdit(menuId, "about", "SNS 링크가 삭제됐어요.");
}

/** Existing owner/staff write gate; stores only validated menu-owned Storage images. */
export async function updateMenuPopupSettingsAction(formData: FormData) {
  const menuId = getString(formData, "menuId");
  if (!menuId) redirect("/mypage?error=missing-menu-id");
  const { supabase, menuSite } = await requireOwnedMenuSite(menuId);
  if (menuSite.template_key === "display_menu_a") redirectToTabEditWithError(menuId, "advertising", "이 메뉴판은 광고 팝업을 지원하지 않아요.");
  let raw: unknown;
  try { raw = JSON.parse(getString(formData, "popup_images") || "[]"); }
  catch { redirectToTabEditWithError(menuId, "advertising", "광고 이미지 정보를 확인해 주세요."); }
  if (!Array.isArray(raw) || raw.length > MAX_MENU_POPUP_IMAGES) redirectToTabEditWithError(menuId, "advertising", "광고 이미지는 최대 3개까지 등록할 수 있어요.");
  const images: MenuPopupImage[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object" || typeof entry.imageUrl !== "string" || typeof entry.imagePath !== "string" || !validateMenuPopupImage(entry, menuId, process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")) {
      redirectToTabEditWithError(menuId, "advertising", "광고 이미지는 이 메뉴판에 직접 등록한 이미지만 사용할 수 있어요.");
    }
    images.push({ imageUrl: entry.imageUrl, imagePath: entry.imagePath });
  }
  const enabled = getBoolean(formData, "popup_enabled");
  if (enabled && !images.length) redirectToTabEditWithError(menuId, "advertising", "광고 이미지를 1개 이상 등록해 주세요.");
  const settings = { ...getJsonObject(menuSite.settings), advertisementPopup: { enabled, images } };
  const { error } = await supabase.from("menu_sites").update({ settings, updated_at: new Date().toISOString() }).eq("id", menuId);
  if (error) redirectToTabEditWithError(menuId, "advertising", "광고를 저장하지 못했어요.");
  revalidateMenuPaths(menuId, menuSite.slug);
  redirectAfterEditorSave(menuId, "advertising", "광고가 저장됐어요.");
}
