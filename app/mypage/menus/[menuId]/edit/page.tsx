import { isDisplayMenuTemplate } from "@/lib/display-template-keys";
import { josa } from "@/lib/korean-particle";
import { getTimeSaleTargetPriceId } from "@/lib/time-sale-targets";
import SiteBreadcrumb from "@/components/layout/SiteBreadcrumb";
import { readPreviewDesign, serializePreviewDesign } from "@/lib/menu-preview-design";
import { getMenuItemImageVisibility } from "@/lib/menu-item-image-visibility";
import { ArrowLeft } from "@/app/components/ui/site-arrow";
import { Check, Globe, Info, Lock } from "@/app/components/ui/site-icon";
import PublicAddressCopyButton from "@/components/mypage/menu-editor/PublicAddressCopyButton";
import { readMenuTextColors } from "@/lib/menu-text-colors";
import { getSavedMenuDesign } from "@/lib/menu-design-identity";
import { isAlbumMenuDesign } from "@/lib/menu-design-policy";
import { hasFixedHeaderAlignment } from "@/lib/menu-design-surfaces";
import MenuPatternBandsForm from "@/components/mypage/menu-editor/MenuPatternBandsForm";
import { getNativePatternBand, getMenuPatternBands, supportsMenuPatternBands } from "@/lib/menu-pattern-bands";
import MenuSurfaceSettingsForm from "@/components/mypage/menu-editor/MenuSurfaceSettingsForm";
import MenuDesignSwitcher from "@/components/mypage/menu-editor/MenuDesignSwitcher";
import { getMenuPlanEntitlement } from "@/lib/server/menu-plan-design-service";
import { createAdminClient as createDesignAdminClient } from "@/lib/supabase/admin";
import { createHash } from "node:crypto";

import Link from "next/link";
import { redirect } from "next/navigation";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

import {
  updateAboutAction,
  updateEventsAction,
  updateIntroAction,
  updateDesignSettingsAction,
  updateMenuCoverAction,
  updateMenuSiteAction,
  updatePageSettingsAction,
  updatePublishSettingsAction,
} from "@/app/mypage/menus/actions";
import Footer from "@/app/components/layout/Footer";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import AiCreditRechargePanel from "@/components/mypage/AiCreditRechargePanel";
import { ContentPanel } from "@/app/components/ui/content-panel";
import BasicDesignWorkspace from "@/components/mypage/menu-editor/BasicDesignWorkspace";
import PcTabletLayoutModeField from "@/components/mypage/menu-editor/PcTabletLayoutModeField";
import { getCatalogDesign } from "@/lib/catalog-designs";
import { getTemplateCategoryLabel } from "@/lib/templates";
import BackgroundColorSettingsForm from "@/components/mypage/menu-editor/BackgroundColorSettingsForm";
import { CafeAStarterResetProvider } from "@/components/mypage/menu-editor/CafeAStarterResetCoordinator";
import {
  CafeAStarterFeaturedEnabledSwitch,
  CafeAStarterCoverTextArea,
  CafeAStarterCoverTextInput,
} from "@/components/mypage/menu-editor/CafeAStarterCoverDraftFields";
import CoverSampleResetButton from "@/components/mypage/menu-editor/CoverSampleResetButton";
import CoverBackgroundOpacityField, { CoverImageVisibleSwitch, CoverTextVisibleSwitch } from "@/components/mypage/menu-editor/CoverBackgroundOpacityField";
import MenuEditorSaveFeedback from "@/components/mypage/menu-editor/MenuEditorSaveFeedback";
import DirtySubmitButton from "@/components/mypage/menu-editor/DirtySubmitButton";
import FeaturedSlidesEditor, { type FeaturedSlideDraft } from "@/components/mypage/menu-editor/FeaturedSlidesEditor";
import HelpTooltip from "@/components/ui/HelpTooltip";
import MenuEditorActionBar from "@/components/mypage/menu-editor/MenuEditorActionBar";
import MenuEditorNavigation from "@/components/mypage/menu-editor/MenuEditorNavigation";
import MenuPopupSettingsForm from "@/components/mypage/menu-editor/MenuPopupSettingsForm";
import { readMenuPopupSettings } from "@/lib/menu-popup";
import ImageUploadField from "@/components/mypage/menu-editor/ImageUploadField";
import LocalizationSection from "@/components/mypage/menu-editor/LocalizationSection";
import LiveCharacterCounter from "@/components/mypage/menu-editor/LiveCharacterCounter";
import MenuManagementSection from "@/components/mypage/menu-editor/MenuManagementSection";
import { isAubeTableTemplate } from "@/lib/aube-table";
import MenuEditorScrollRestoration from "@/components/mypage/menu-editor/MenuEditorScrollRestoration";
import MenuEditorToastBridge from "@/components/mypage/menu-editor/MenuEditorToastBridge";
import PendingSubmitButton from "@/components/mypage/menu-editor/PendingSubmitButton";
import ResetTabActionButton from "@/components/mypage/menu-editor/ResetTabActionButton";
import SwitchField from "@/components/mypage/menu-editor/SwitchField";
import MenuAppearanceSettingsForm from "@/components/mypage/menu-editor/MenuAppearanceSettingsForm";
import { resolveMenuAppearance } from "@/lib/menu-appearance";
import TypographySettingsForm from "@/components/mypage/menu-editor/TypographySettingsForm";
import AboutDraftSections, { EventDraftSections } from "@/components/mypage/menu-editor/AboutDraftSections";
import { MENU_FIELD_LIMITS } from "@/lib/menu-limits";
import { getTemplateContentLimits } from "@/lib/template-content-limits";
import type { AiCreditBalance } from "@/lib/ai-credits";
import { buildStarterResetSample } from "@/lib/template-starter-preview";
import { getFirstCompleteStarterFeaturedSlide, getStarterPageSettings, getStarterPreset, resolveStarterFeaturedSlides } from "@/lib/menu-starter-presets";
import CoverDraftToggleSection from "@/components/mypage/menu-editor/CoverDraftToggleSection";
import CoverDeviceVisibilityFields from "@/components/mypage/menu-editor/CoverDeviceVisibilityFields";
import {
  getMenuEditorCapabilitiesForMenuSite,
  getMenuEditorServiceTypeForMenuSite,
  isMenuEditorTabEnabled,
} from "@/lib/menu-editor-capabilities";
import { isMenuEditorTabKey, pageSettingKeys, pageSettingLabels } from "@/lib/menu-editor";
import { getPublicMenuUrl } from "@/lib/menu-url";
import { describeMenuSiteStaffPermissionChanges, hasMenuSitePermission, MenuSiteAccessError } from "@/lib/menu-site-permissions";
import {
  getTimeSaleBadgeBackgroundColorFromSettings,
  getTimeSaleBadgeTextColorFromSettings,
  getTimeSaleBadgeTextFromSettings,
  getTimeSaleDisplayTextFromSettings,
  getTimeSaleDisplayModeFromSettings,
  isTimeSaleTemplate,
  TIME_SALE_BADGE_TEXT_MAX_LENGTH,
  TIME_SALE_DISPLAY_TEXT_MAX_LENGTH,
  TIME_SALE_TYPE,
  type MenuEditorTimeSale,
} from "@/lib/menu-time-sales";
import { normalizeTimeSaleScheduleType } from "@/lib/menu-time-sale-schedule";
import { getAiUsageSnapshot, getAiUsageSnapshotFromCredits, normalizeMenuLinkPlanKey } from "@/lib/menu-ai-usage";
import { getPublicPortOneConfig } from "@/lib/portone";
import { getAiCreditBalanceForMenuSite } from "@/lib/server/ai-credits-service";
import { getDisplayVideoUploadAccess } from "@/lib/server/display-video-upload-access";
import {
  getMenuSiteAccessContextForAuthenticatedActor,
  getMenuSiteAccessStateForMenuSite,
  type MenuSiteAccessState,
} from "@/lib/server/menu-site-access-service";
import { getMenuWidgetsForMenuSite } from "@/lib/server/menu-widget-service";
import { getEnabledLocales } from "@/lib/locales";
import {
  parseAutoTranslationDraftPayload,
  parseAutoTranslationLocaleResults,
  type EditableTranslationField,
  type EditableTranslationLocale,
  type RecoverableAutoTranslationJob,
} from "@/lib/menu-localization-draft";
import type { CustomPhrase } from "@/lib/menu-custom-phrases";
import { CUSTOM_TRANSLATION_MAX_LENGTH, getBuiltInTranslation, readCustomTranslations } from "@/lib/menu-custom-translations";
import { loadCustomPhrases } from "@/lib/server/menu-custom-phrase-service";
import { getMenuLocalizationStructure, type MenuLocalizationStructure } from "@/lib/menu-localization-structure";
import { getPcTabletLayoutModeFromPageSettings, supportsPcTabletLayoutMode } from "@/lib/menu-layout-modes";
import { getPriceDisplayModeFromSettings } from "@/lib/menu-price-format";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadMenuImportDialogState } from "@/lib/server/menu-import-dialog";
import { MenuImportDialogHost } from "@/components/mypage/MenuImportDialog";
import type { Database, Json, MenuSiteStatus } from "@/lib/supabase/types";
import {
  getCoverDescription,
  getCoverTabLabel,
  getCoverToggleLabel,
  getBasicPricingCapabilities,
  getTemplateCapabilities,
} from "@/lib/template-capabilities";
import { getDiningChipEditorColors, readSharedSaleChip, resolveSavedBadgeStyles } from "@/lib/menu-chip-colors";
import { getMenuDesignDisplayName } from "@/lib/menu-design-identity";
import { MAX_MENU_WIDGET_DESCRIPTION_LENGTH, MAX_MENU_WIDGET_TITLE_LENGTH, type MenuWidget } from "@/lib/menu-widgets";
import {
  getCustomBackgroundColor,
  getResolvedBackgroundColor,
  getTemplateDefaultBackgroundColor,
} from "@/lib/template-background-colors";
import {
  getCustomEnglishFontValue,
  getCustomKoreanFontValue,
  getDefaultEnglishFontForTemplate,
  getDefaultKoreanFontForTemplate,
  getResolvedEnglishFont,
  getResolvedKoreanFont,
} from "@/lib/font-options";
import {
  getTemplateEditorLabels,
  getTemplateEditorTabs,
  getTemplateType,
  getTemplateTypeLabel,
  isTemplateSupportedForService,
} from "@/lib/template-types";
import {
  getCustomTypographySettings,
  mergeTypographySettings,
} from "@/lib/template-typography-presets";
import { formatMenuPrice, mergePageSettings, type FeaturedSlideSettings } from "@/types/menu";
import { Badge } from "@/app/components/ui/badge";
import { AmCard, AmField, AmInput, AmStatus, AmTextarea } from "@/components/renewal";
import AmSwitchField from "@/components/renewal/AmSwitchField";
import AmEditorHeader from "@/components/renewal/AmEditorHeader";
import MenuQrDownloadModal from "@/components/mypage/MenuQrDownloadModal";
import AmEditorShell from "@/components/renewal/AmEditorShell";
import AvatarStack from "@/components/account/AvatarStack";
import { getAccountAvatarUrl } from "@/lib/account-profile";
import { resolveAccountName } from "@/lib/account-name";
import { loadMenuSiteStaff, type MenuSiteStaffPerson } from "@/lib/server/menu-site-people";
import AmHeaderAutoHide from "@/components/renewal/AmHeaderAutoHide";
import AmNoticeField from "@/components/renewal/AmNoticeField";
import { getMenuNoticeTexts, getMenuNoticeVisibleKey, isMenuNoticeVisible } from "@/lib/menu-notices";

type MenuSite = Pick<
  Database["public"]["Tables"]["menu_sites"]["Row"],
  | "id"
  | "user_id"
  | "name"
  | "slug"
  | "template_key"
  | "template_category"
  | "status"
  | "published_at"
  | "restaurant_name"
  | "restaurant_category"
  | "restaurant_type"
  | "restaurant_address"
  | "restaurant_phone"
  | "intro_title"
  | "intro_description"
  | "brand_description"
  | "menu_cover_label"
  | "menu_cover_title"
  | "menu_cover_description"
  | "about_description"
  | "opening_hours"
  | "map_url"
  | "logo_url"
  | "logo_path"
  | "cover_image_url"
  | "cover_image_path"
  | "intro_image_url"
  | "intro_image_path"
  | "settings"
  | "page_settings"
>;

type MenuCategory = Pick<
  Database["public"]["Tables"]["menu_categories"]["Row"],
  "id" | "menu_page_id" | "name" | "description" | "description_visible" | "section_key" | "sort_order" | "visible"
> & {
  allow_course_order_request?: boolean;
  course_order_groups?: unknown;
  course_price?: number | null;
  course_price_label?: string | null;
  course_price_visible?: boolean;
  course_price_description?: string | null;
  course_price_description_visible?: boolean;
  priceColumns?: MenuCategoryPriceColumnDraft[];
};
type MenuCategoryPriceColumn = Pick<
  Database["public"]["Tables"]["menu_category_price_columns"]["Row"],
  "id" | "category_id" | "key" | "label" | "visible" | "sort_order"
>;
type MenuCategoryPriceColumnDraft = {
  id: string;
  key: string;
  label: string;
  visible: boolean;
  sortOrder: number;
};
type MenuItemPriceColumnValue = Pick<
  Database["public"]["Tables"]["menu_item_price_column_values"]["Row"],
  "id" | "menu_item_id" | "price_column_id" | "price" | "price_label" | "visible"
>;
type MenuItemPriceColumnValueDraft = {
  id: string;
  priceColumnId: string;
  price: string;
  priceLabel: string;
  visible: boolean;
  sortOrder: number;
};
type MenuPage = Pick<
  Database["public"]["Tables"]["menu_pages"]["Row"],
  "id" | "title" | "description" | "description_visible" | "display_settings" | "legacy_section_key" | "visible" | "sort_order" | "created_at"
> & {
  layout_columns?: 1 | 2;
  text_alignment?: "left" | "center";
};
type MenuItem = Pick<
  Database["public"]["Tables"]["menu_items"]["Row"],
  | "id"
  | "category_id"
  | "name"
  | "set_name"
  | "description"
  | "price"
  | "price_label"
  | "price_note"
  | "order_customization"
  | "price_visible"
  | "portion_label"
  | "portion_visible"
  | "image_url"
  | "image_path"
  | "badge_label"
  | "badge_type"
  | "recommended"
  | "origin_info"
  | "is_best"
  | "is_sold_out"
  | "traits_visible"
  | "visible"
  | "sort_order"
> & {
  menu_page_id?: string | null;
  priceColumnValues?: MenuItemPriceColumnValueDraft[];
};
type MenuItemTrait = Database["public"]["Tables"]["menu_item_traits"]["Row"];
type MenuItemPriceOption = Database["public"]["Tables"]["menu_item_price_options"]["Row"];
type MenuPromotion = Pick<
  Database["public"]["Tables"]["menu_promotions"]["Row"],
  | "id"
  | "name"
  | "active"
  | "starts_at"
  | "ends_at"
  | "timezone"
  | "settings"
  | "schedule_type"
  | "daily_start_time"
  | "daily_end_time"
>;
type MenuPromotionItem = Pick<
  Database["public"]["Tables"]["menu_promotion_items"]["Row"],
  "id" | "promotion_id" | "menu_item_id" | "price_column_id" | "price_option_id" | "sale_price" | "sale_price_label" | "visible"
>;
type MenuChef = Database["public"]["Tables"]["menu_chefs"]["Row"];
type MenuEvent = Database["public"]["Tables"]["menu_events"]["Row"];
type MenuSocialLink = Database["public"]["Tables"]["menu_social_links"]["Row"];
type MenuSiteOrder = Pick<Database["public"]["Tables"]["orders"]["Row"], "product_key">;
type MenuTranslationJob = Pick<
  Database["public"]["Tables"]["menu_translation_jobs"]["Row"],
  "id" | "status" | "error_message" | "target_locales" | "started_at" | "completed_at" | "created_at"
>;
type MenuTranslationRecoveryJob = Pick<
  Database["public"]["Tables"]["menu_translation_jobs"]["Row"],
  "id" | "target_locales" | "completed_at" | "draft_payload" | "locale_results"
>;
type MenuSiteTranslation = Database["public"]["Tables"]["menu_site_translations"]["Row"];
type MenuPageTranslation = Database["public"]["Tables"]["menu_page_translations"]["Row"];
type MenuCategoryTranslation = Database["public"]["Tables"]["menu_category_translations"]["Row"];
type MenuItemTranslation = Database["public"]["Tables"]["menu_item_translations"]["Row"];
type MenuItemPriceOptionTranslation = Database["public"]["Tables"]["menu_item_price_option_translations"]["Row"];
type MenuPromotionTranslation = Database["public"]["Tables"]["menu_promotion_translations"]["Row"];
type MenuWidgetTranslation = Database["public"]["Tables"]["menu_widget_translations"]["Row"];

const editableTranslationLocales = ["en", "zh", "ja"] as const satisfies readonly EditableTranslationLocale[];

function cleanTranslationSource(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function buildLocalizationSourceHash(fields: Record<string, string>) {
  return createHash("sha256").update(JSON.stringify(fields)).digest("hex");
}

function getTranslationValue(
  translationsByLocale: Map<EditableTranslationLocale, Record<string, unknown>>,
  locale: EditableTranslationLocale,
  field: string
) {
  const value = translationsByLocale.get(locale)?.[field];
  return typeof value === "string" ? value : "";
}

function buildTranslationLocaleValues(
  translationsByLocale: Map<EditableTranslationLocale, Record<string, unknown>>,
  field: string
) {
  return editableTranslationLocales.reduce<Record<EditableTranslationLocale, string>>((result, locale) => {
    result[locale] = getTranslationValue(translationsByLocale, locale, field);
    return result;
  }, { en: "", zh: "", ja: "" });
}

function buildRecoverableAutoTranslationJob(
  job: MenuTranslationRecoveryJob | null,
  fields: EditableTranslationField[]
): RecoverableAutoTranslationJob | null {
  if (!job?.draft_payload) return null;

  const parsedPatches = parseAutoTranslationDraftPayload(job.draft_payload);
  if (parsedPatches.length === 0) return null;

  const fieldByKey = new Map(fields.map((field) => [`${field.entityType}:${field.entityId}:${field.field}`, field]));
  const patches = [];
  let staleRowCount = 0;

  for (const patch of parsedPatches) {
    const field = fieldByKey.get(`${patch.entityType}:${patch.entityId}:${patch.field}`);
    const exceedsFieldLimit = field?.maxLength != null && patch.value.length > field.maxLength;

    if (!field || field.sourceHash !== patch.sourceHash || exceedsFieldLimit) {
      staleRowCount += 1;
      continue;
    }

    patches.push(patch);
  }

  if (patches.length === 0) return null;

  return {
    jobId: job.id,
    completedAt: job.completed_at,
    targetLocales: job.target_locales.filter((locale): locale is EditableTranslationLocale =>
      editableTranslationLocales.includes(locale as EditableTranslationLocale)
    ),
    localeResults: parseAutoTranslationLocaleResults(job.locale_results),
    patches,
    applicableRowCount: patches.length,
    staleRowCount,
  };
}

function buildEditableTranslationFields({
  site,
  pages,
  categories,
  items,
  priceOptions,
  promotions,
  siteTranslations,
  pageTranslations,
  categoryTranslations,
  itemTranslations,
  priceOptionTranslations,
  promotionTranslations,
  widgetTranslations,
  widgets,
  includeItemBadges,
  includeCategoryDescriptions,
  includeItemDescriptions,
  includeItemPortionLabel,
  includePageDescriptions,
  menuCoverCapabilities,
  localizationStructure,
  customPhrases,
}: {
  site: MenuSite;
  pages: MenuPage[];
  categories: MenuCategory[];
  items: MenuItem[];
  priceOptions: MenuItemPriceOption[];
  promotions: MenuEditorTimeSale[];
  widgets: MenuWidget[];
  siteTranslations: MenuSiteTranslation[];
  pageTranslations: MenuPageTranslation[];
  categoryTranslations: MenuCategoryTranslation[];
  itemTranslations: MenuItemTranslation[];
  priceOptionTranslations: MenuItemPriceOptionTranslation[];
  promotionTranslations: MenuPromotionTranslation[];
  widgetTranslations: MenuWidgetTranslation[];
  includeItemBadges: boolean;
  includeCategoryDescriptions: boolean;
  includeItemDescriptions: boolean;
  includeItemPortionLabel: boolean;
  includePageDescriptions: boolean;
  menuCoverCapabilities: ReturnType<typeof getTemplateCapabilities>["menuCover"];
  localizationStructure: MenuLocalizationStructure;
  customPhrases: CustomPhrase[];
}) {
  const fields: EditableTranslationField[] = [];
  const siteTranslationsByLocale = new Map(
    siteTranslations.map((translation) => [translation.locale as EditableTranslationLocale, translation as Record<string, unknown>])
  );
  const pageTranslationsById = new Map<string, Map<EditableTranslationLocale, Record<string, unknown>>>();
  const categoryTranslationsById = new Map<string, Map<EditableTranslationLocale, Record<string, unknown>>>();
  const itemTranslationsById = new Map<string, Map<EditableTranslationLocale, Record<string, unknown>>>();
  const priceOptionTranslationsById = new Map<string, Map<EditableTranslationLocale, Record<string, unknown>>>();
  const promotionTranslationsById = new Map<string, Map<EditableTranslationLocale, Record<string, unknown>>>();
  const widgetTranslationsById = new Map<string, Map<EditableTranslationLocale, Record<string, unknown>>>();

  pageTranslations.forEach((translation) => {
    const locale = translation.locale as EditableTranslationLocale;
    const translations = pageTranslationsById.get(translation.menu_page_id) ?? new Map<EditableTranslationLocale, Record<string, unknown>>();
    translations.set(locale, translation as Record<string, unknown>);
    pageTranslationsById.set(translation.menu_page_id, translations);
  });
  categoryTranslations.forEach((translation) => {
    const locale = translation.locale as EditableTranslationLocale;
    const translations = categoryTranslationsById.get(translation.category_id) ?? new Map<EditableTranslationLocale, Record<string, unknown>>();
    translations.set(locale, translation as Record<string, unknown>);
    categoryTranslationsById.set(translation.category_id, translations);
  });
  itemTranslations.forEach((translation) => {
    const locale = translation.locale as EditableTranslationLocale;
    const translations = itemTranslationsById.get(translation.item_id) ?? new Map<EditableTranslationLocale, Record<string, unknown>>();
    translations.set(locale, translation as Record<string, unknown>);
    itemTranslationsById.set(translation.item_id, translations);
  });
  priceOptionTranslations.forEach((translation) => {
    const locale = translation.locale as EditableTranslationLocale;
    const translations = priceOptionTranslationsById.get(translation.price_option_id) ?? new Map<EditableTranslationLocale, Record<string, unknown>>();
    translations.set(locale, translation as Record<string, unknown>);
    priceOptionTranslationsById.set(translation.price_option_id, translations);
  });
  promotionTranslations.forEach((translation) => {
    const locale = translation.locale as EditableTranslationLocale;
    const translations = promotionTranslationsById.get(translation.menu_promotion_id) ?? new Map<EditableTranslationLocale, Record<string, unknown>>();
    translations.set(locale, translation as Record<string, unknown>);
    promotionTranslationsById.set(translation.menu_promotion_id, translations);
  });
  widgetTranslations.forEach((translation) => {
    const locale = translation.locale as EditableTranslationLocale;
    const translations = widgetTranslationsById.get(translation.menu_widget_id) ?? new Map<EditableTranslationLocale, Record<string, unknown>>();
    translations.set(locale, translation as Record<string, unknown>);
    widgetTranslationsById.set(translation.menu_widget_id, translations);
  });

  function pushFields({
    entityType,
    entityId,
    group,
    groupLabel,
    sourceFields,
    translationsByLocale,
    fieldLabels,
    fieldMaxLengths = {},
    parentGroupLabel,
    multilineFields = [],
  }: {
    entityType: EditableTranslationField["entityType"];
    entityId: string;
    group: EditableTranslationField["group"];
    groupLabel: string;
    sourceFields: Record<string, unknown>;
    translationsByLocale: Map<EditableTranslationLocale, Record<string, unknown>>;
    fieldLabels: Record<string, string>;
    fieldMaxLengths?: Record<string, number>;
    parentGroupLabel?: string;
    multilineFields?: string[];
  }) {
    const cleanFields = Object.entries(sourceFields).reduce<Record<string, string>>((result, [field, value]) => {
      const text = cleanTranslationSource(value);
      if (text) result[field] = text;
      return result;
    }, {});
    const sourceHash = buildLocalizationSourceHash(cleanFields);

    Object.entries(cleanFields).forEach(([field, sourceText]) => {
      fields.push({
        entityType,
        entityId,
        field,
        group,
        groupLabel,
        parentGroupLabel,
        label: fieldLabels[field] ?? field,
        sourceText,
        sourceHash,
        multiline: multilineFields.includes(field),
        maxLength: fieldMaxLengths[field],
        translations: buildTranslationLocaleValues(translationsByLocale, field),
      });
    });
  }

  const notices = getMenuNoticeTexts(site);
  if (localizationStructure === "basic") {
    const siteSettings = getJsonRecord(site.settings);
    const hasFooterNotice1 = Object.prototype.hasOwnProperty.call(siteSettings, "footer_notice_1");
    const hasFooterNotice2 = Object.prototype.hasOwnProperty.call(siteSettings, "footer_notice_2");
    const hasFooterNotice3 = Object.prototype.hasOwnProperty.call(siteSettings, "footer_notice_3");
    // Basic/CafeA footer notice translation compatibility mapping:
    // footer_notice_1/2/3 reuse opening_hours/address/phone translation columns to avoid a schema change.
    const footerNotice1 = hasFooterNotice1 ? getSettingsString(siteSettings, "footer_notice_1") : site.opening_hours ?? "";
    const footerNotice2 = hasFooterNotice2 ? getSettingsString(siteSettings, "footer_notice_2") : site.restaurant_address ?? "";
    const footerNotice3 = hasFooterNotice3
      ? getSettingsString(siteSettings, "footer_notice_3")
      : getSettingsString(siteSettings, "footer_sns_text") || getSettingsString(siteSettings, "footer_note");

    pushFields({
      entityType: "site",
      entityId: site.id,
      group: "site",
      groupLabel: "기본 정보",
      sourceFields: {
        restaurant_name: site.restaurant_name,
        brand_description: site.brand_description,
        opening_hours: footerNotice1,
        restaurant_address: footerNotice2,
        restaurant_phone: footerNotice3,
      },
      translationsByLocale: siteTranslationsByLocale,
      fieldLabels: {
        restaurant_name: "매장명",
        brand_description: "매장 설명",
        opening_hours: "안내사항 1",
        restaurant_address: "안내사항 2",
        restaurant_phone: "안내사항 3",
      },
      multilineFields: ["brand_description", "opening_hours", "restaurant_address", "restaurant_phone"],
    });
  } else if (localizationStructure === "display") {
    pushFields({
      entityType: "site",
      entityId: site.id,
      group: "site",
      groupLabel: "기본 정보",
      sourceFields: {
        restaurant_name: site.restaurant_name,
      },
      translationsByLocale: siteTranslationsByLocale,
      fieldLabels: {
        restaurant_name: "매장명",
      },
    });
  } else {
    pushFields({
      entityType: "site",
      entityId: site.id,
      group: "site",
      groupLabel: "커버 이미지",
      sourceFields: {
        restaurant_name: menuCoverCapabilities.usesStoreName ? site.restaurant_name : null,
        brand_description: menuCoverCapabilities.usesStoreDescription ? site.brand_description : null,
        menu_cover_label: menuCoverCapabilities.usesCoverLabel ? site.menu_cover_label : null,
        menu_cover_title: menuCoverCapabilities.usesCoverTitle ? site.menu_cover_title : null,
        menu_cover_description: menuCoverCapabilities.usesCoverDescription ? site.menu_cover_description : null,
        // The Dining cover shows the three notices; the translation columns are the ones Basic uses.
        ...(isAubeTableTemplate(site.template_key) ? { opening_hours: notices[0], restaurant_address: notices[1], restaurant_phone: notices[2] } : {}),
      },
      translationsByLocale: siteTranslationsByLocale,
      fieldLabels: {
        restaurant_name: "매장명",
        brand_description: "브랜드 설명",
        menu_cover_label: "커버 이미지 라벨",
        menu_cover_title: "커버 이미지 제목",
        menu_cover_description: "커버 이미지 설명",
        opening_hours: "안내사항 1",
        restaurant_address: "안내사항 2",
        restaurant_phone: "안내사항 3",
      },
      multilineFields: ["brand_description", "menu_cover_description", "opening_hours", "restaurant_address", "restaurant_phone"],
    });

    pages
      .filter((page) => page.visible)
      .forEach((page) => {
        pushFields({
          entityType: "page",
          entityId: page.id,
          group: "pages",
          groupLabel: page.title,
          sourceFields: {
            title: page.title,
            description: includePageDescriptions && page.description_visible ? page.description : null,
          },
          translationsByLocale: pageTranslationsById.get(page.id) ?? new Map(),
          fieldLabels: { title: "페이지명", description: "페이지 설명" },
          multilineFields: ["description"],
        });
      });
  }

  categories
    .filter((category) => category.visible)
    .forEach((category) => {
      pushFields({
        entityType: "category",
        entityId: category.id,
        group: "categories",
        groupLabel: category.name,
        sourceFields: {
          name: category.name,
          description: includeCategoryDescriptions && category.description_visible ? category.description : null,
          course_price_label:
            localizationStructure === "default" && category.course_price_visible !== false
              ? category.course_price_label
              : null,
          course_price_description:
            localizationStructure === "default" && category.course_price_description_visible !== false
              ? category.course_price_description
              : null,
        },
        translationsByLocale: categoryTranslationsById.get(category.id) ?? new Map(),
        fieldLabels: localizationStructure === "basic" || localizationStructure === "display"
          ? { name: "메뉴 그룹명", description: "메뉴 그룹 설명" }
          : {
              name: "코스명",
              description: "코스 설명",
              course_price_label: "코스 가격",
              course_price_description: "가격 안내",
            },
        multilineFields: ["description", "course_price_description"],
      });
    });

  items
    .filter((item) => item.visible)
    .forEach((item) => {
      const categoryName = categories.find((category) => category.id === item.category_id)?.name ?? "기타";
      pushFields({
        entityType: "item",
        entityId: item.id,
        group: "items",
        groupLabel: item.name,
        parentGroupLabel: categoryName,
        sourceFields: {
          name: item.name,
          set_name: localizationStructure !== "basic" ? item.set_name : null,
          description: includeItemDescriptions ? item.description : null,
          price_label: item.price_visible !== false ? item.price_label : null,
          price_note: localizationStructure === "basic" && item.price_visible !== false ? item.price_note : null,
          portion_label: includeItemPortionLabel && item.portion_visible !== false ? item.portion_label : null,
          badge_label: includeItemBadges ? item.badge_label : null,
        },
        translationsByLocale: itemTranslationsById.get(item.id) ?? new Map(),
        fieldLabels: { name: "메뉴명", set_name: "보조 메뉴명", description: "메뉴 설명", price_label: "표시 가격 문구", price_note: "가격 설명", portion_label: "제공량 표시 문구", badge_label: "배지 문구" },
        multilineFields: ["description"],
      });
    });

  if (localizationStructure === "default") {
    const itemById = new Map(items.map((item) => [item.id, item]));
    const categoryById = new Map(categories.map((category) => [category.id, category]));

    priceOptions
      .filter((option) => option.visible)
      .forEach((option) => {
        const item = itemById.get(option.menu_item_id);
        if (!item?.visible) return;
        const categoryName = item.category_id ? categoryById.get(item.category_id)?.name : null;

        pushFields({
          entityType: "priceOption",
          entityId: option.id,
          group: "items",
          groupLabel: `${item.name} · 가격 옵션`,
          parentGroupLabel: categoryName ?? "기타",
          sourceFields: {
            label: option.label,
            price_label: option.price_label,
          },
          translationsByLocale: priceOptionTranslationsById.get(option.id) ?? new Map(),
          fieldLabels: { label: "가격 옵션명", price_label: "가격 표시 문구" },
        });
      });
  }

  promotions
    .filter((promotion) => promotion.active)
    .forEach((promotion, index) => {
      const firstTargetItemName = items.find((item) => item.id === promotion.items.find((target) => target.visible !== false)?.menuItemId)?.name;
      const groupLabel = firstTargetItemName
        ? `${promotion.badgeText} · ${firstTargetItemName}`
        : promotion.name || `특가세일 ${index + 1}`;

      pushFields({
        entityType: "promotion",
        entityId: promotion.id,
        group: "promotions",
        groupLabel,
        sourceFields: {
          badge_text: promotion.badgeText,
          time_display_text: promotion.displayText,
        },
        translationsByLocale: promotionTranslationsById.get(promotion.id) ?? new Map(),
        fieldLabels: { badge_text: "배지 문구", time_display_text: "시간 표시 문구" },
        fieldMaxLengths: {
          badge_text: TIME_SALE_BADGE_TEXT_MAX_LENGTH,
          time_display_text: TIME_SALE_DISPLAY_TEXT_MAX_LENGTH,
        },
      });
    });

  widgets
    .filter((widget) => widget.visible && (widget.type === "text" || widget.type === "image_text"))
    .forEach((widget, index) => {
      const fallbackLabel = widget.description || widget.title || `위젯 ${index + 1}`;
      const groupLabel = widget.title || (fallbackLabel.length > 24 ? `${fallbackLabel.slice(0, 24)}...` : fallbackLabel);

      pushFields({
        entityType: "widget",
        entityId: widget.id,
        group: "widgets",
        groupLabel,
        sourceFields: {
          title: widget.title,
          description: widget.description,
        },
        translationsByLocale: widgetTranslationsById.get(widget.id) ?? new Map(),
        fieldLabels: { title: "위젯 제목", description: "위젯 내용" },
        fieldMaxLengths: {
          title: MAX_MENU_WIDGET_TITLE_LENGTH,
          description: MAX_MENU_WIDGET_DESCRIPTION_LENGTH,
        },
        multilineFields: ["description"],
      });
    });

  // Owner-made names. A name the dictionary knows starts with the text customers already see.
  const customTranslations = readCustomTranslations(site.settings);
  for (const phrase of customPhrases) {
    const own = customTranslations[phrase.kind].get(phrase.name);
    const text = (locale: EditableTranslationLocale) => own?.[locale] ?? getBuiltInTranslation(phrase.kind, phrase.name, locale);
    fields.push({
      entityType: "phrase",
      entityId: phrase.id,
      field: "text",
      group: "options",
      groupLabel: phrase.block,
      blockKey: phrase.blockKey,
      parentGroupLabel: phrase.section,
      label: phrase.label,
      sourceText: phrase.name,
      sourceHash: buildLocalizationSourceHash({ text: phrase.name }),
      maxLength: CUSTOM_TRANSLATION_MAX_LENGTH,
      translations: { en: text("en"), zh: text("zh"), ja: text("ja") },
    });
  }

  return fields;
}

async function loadEditorTimeSales(menuId: string, supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: promotionsData, error: promotionsError } = await supabase
    .from("menu_promotions")
    .select("id, name, active, starts_at, ends_at, timezone, settings, schedule_type, daily_start_time, daily_end_time")
    .eq("menu_site_id", menuId)
    .eq("type", TIME_SALE_TYPE)
    .order("created_at", { ascending: true });

  const isMissingPromotionTable =
    promotionsError &&
    (promotionsError.message.toLowerCase().includes("menu_promotions") ||
      promotionsError.message.toLowerCase().includes("does not exist") ||
      promotionsError.code === "42P01");

  if (isMissingPromotionTable || promotionsError) {
    return [];
  }

  const promotions = (promotionsData ?? []) as MenuPromotion[];
  const promotionIds = promotions.map((promotion) => promotion.id);
  if (promotionIds.length === 0) {
    return [];
  }

  const { data: promotionItemsData, error: promotionItemsError } = await supabase
    .from("menu_promotion_items")
    .select("*")
    .in("promotion_id", promotionIds)
    .order("created_at", { ascending: true });

  const isMissingPromotionItemsTable =
    promotionItemsError &&
    (promotionItemsError.message.toLowerCase().includes("menu_promotion_items") ||
      promotionItemsError.message.toLowerCase().includes("does not exist") ||
      promotionItemsError.code === "42P01");

  if (isMissingPromotionItemsTable || promotionItemsError) {
    return [];
  }

  const promotionItemsByPromotionId = new Map<string, MenuPromotionItem[]>();
  ((promotionItemsData ?? []) as MenuPromotionItem[]).forEach((item) => {
    const entries = promotionItemsByPromotionId.get(item.promotion_id) ?? [];
    entries.push(item);
    promotionItemsByPromotionId.set(item.promotion_id, entries);
  });

  return promotions.map<MenuEditorTimeSale>((promotion) => {
    const promotionItems = promotionItemsByPromotionId.get(promotion.id) ?? [];
    const promotionItem = promotionItems[0] ?? null;
    const normalizedItems = promotionItems.map((item) => ({
      id: item.id,
      menuItemId: item.menu_item_id,
      priceColumnId: getTimeSaleTargetPriceId(item),
      salePrice: item.sale_price,
      salePriceLabel: item.sale_price_label,
      visible: item.visible,
    }));

    return {
      id: promotion.id,
      name: promotion.name,
      active: promotion.active,
      startsAt: promotion.starts_at,
      endsAt: promotion.ends_at,
      timezone: promotion.timezone,
      scheduleType: normalizeTimeSaleScheduleType(promotion.schedule_type),
      dailyStartTime: promotion.daily_start_time,
      dailyEndTime: promotion.daily_end_time,
      timeDisplayMode: getTimeSaleDisplayModeFromSettings(promotion.settings),
      displayText: getTimeSaleDisplayTextFromSettings(promotion.settings),
      badgeText: getTimeSaleBadgeTextFromSettings(promotion.settings),
      badgeBackgroundColor: getTimeSaleBadgeBackgroundColorFromSettings(promotion.settings),
        badgeTextColor: getTimeSaleBadgeTextColorFromSettings(promotion.settings),
      item: promotionItem
        ? {
            id: promotionItem.id,
            menuItemId: promotionItem.menu_item_id,
            priceColumnId: getTimeSaleTargetPriceId(promotionItem),
            salePrice: promotionItem.sale_price,
            salePriceLabel: promotionItem.sale_price_label,
            visible: promotionItem.visible,
          }
        : null,
      items: normalizedItems,
    };
  });
}

type PageProps = {
  params: Promise<{ menuId: string }>;
  searchParams: Promise<{ error?: string; message?: string; saved?: string; tab?: string; designDraft?: string; designReset?: string }>;
};

const statusLabels: Record<MenuSiteStatus, string> = {
  draft: "비공개",
  published: "공개중",
  archived: "비공개",
};

function isMenuSiteStatus(value: string | null | undefined): value is MenuSiteStatus {
  return value === "draft" || value === "published" || value === "archived";
}

function LockedMenuEditorScreen({ site, accessState }: { site: MenuSite; accessState: MenuSiteAccessState | null }) {
  const statusLabel = accessState?.statusLabel ?? (isMenuSiteStatus(site.status) ? statusLabels[site.status] : "이용 제한");
  const message =
    accessState?.message ??
    "서비스 이용 기간이 종료되었거나 결제 확인이 필요해 이 메뉴판을 편집할 수 없어요. 보관 기간 안에 재구독하거나 결제를 정상화하면 기존 데이터를 다시 사용할 수 있어요.";
  const templateDisplayName = getMenuDesignDisplayName(site.template_key, site.template_category, site.settings);

  return (
    <>
      <OfficialSiteNavbar />
      <main className="site-management-scope site-gutter site-page-spacing-compact site-editor-workspace min-h-screen text-zinc-950">
        <section className="mx-auto flex min-h-[70vh] w-full max-w-3xl flex-col justify-center">
          <Link href="/mypage?tab=menus&menuTab=archived" className="mb-5 inline-block text-copy font-medium text-zinc-400 hover:text-zinc-950">
            <ArrowLeft size={16} className="inline-block align-text-bottom" aria-hidden="true" /> 메뉴판 목록으로
          </Link>
          <div className="site-card site-editor-panel p-6 sm:p-8">
            <div className="flex flex-wrap gap-2">
              <Badge>{statusLabel}</Badge>
              <Badge>{templateDisplayName}</Badge>
            </div>
            <h1 className="type-subsection-title mt-6 text-zinc-950">이 메뉴판은 현재 편집할 수 없어요.</h1>
            <p className="mt-4 break-keep text-copy font-medium leading-relaxed text-zinc-600">{message}</p>
            <p className="site-notice site-notice-warning mt-4 p-4">
              보관/만료 상태에서는 편집, 저장, 이미지 업로드, 샘플 되돌리기, 공개 설정 변경이 제한돼요. 미리보기로 기존 메뉴판 상태는 확인할 수 있어요.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              {accessState?.canOwnerPreview ? (
                <Link href={`/mypage/menus/${site.id}/preview`} target="_blank" rel="noopener noreferrer" className="am-btn">
                  미리보기
                </Link>
              ) : null}
              {accessState?.canConvertToBusiness ? (
                <Link href={`/mypage/menus/${site.id}/convert`} className="am-btn">
                  구독을 시작하고 복구
                </Link>
              ) : (
                <Link href="/mypage?tab=payments&billingTab=expired" className="am-btn am-btn-primary">
                  구독/결제 상태 확인
                </Link>
              )}
              <Link href="/mypage?tab=inquiries" className="am-btn">
                고객지원 문의
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

const baseMenuSiteSelect =
  "id, user_id, name, slug, template_key, status, published_at, restaurant_name, restaurant_category, restaurant_address, restaurant_phone, intro_title, intro_description, intro_image_url, intro_image_path, brand_description, menu_cover_title, menu_cover_description, about_description, opening_hours, map_url, logo_url, logo_path, cover_image_url, cover_image_path, settings, page_settings";
const menuSiteSelect = baseMenuSiteSelect
  .replace("template_key", "template_key, template_category")
  .replace("restaurant_category", "restaurant_category, restaurant_type")
  .replace("menu_cover_title", "menu_cover_label, menu_cover_title");

function FieldLabel({ children, required = false, htmlFor }: { children: ReactNode; required?: boolean; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="text-support font-medium uppercase tracking-[0.16em] text-zinc-400">
      {children}
      {required && <span className="ml-1 text-red-500">*</span>}
    </label>
  );
}

function FieldHint({ children }: { children?: ReactNode }) {
  if (!children) {
    return null;
  }

  return <p className="mt-2 break-keep type-footnote text-zinc-600">{children}</p>;
}

function getJsonRecord(value: unknown): Record<string, Json> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, Json>) : {};
}

function getSettingsString(settings: Record<string, Json>, key: string) {
  const value = settings[key];
  return typeof value === "string" ? value : "";
}

function normalizeFeaturedSlideDrafts(slides: FeaturedSlideDraft[]) {
  return slides.slice(0, 5).map((slide, index) => ({ ...slide, sortOrder: index }));
}

function mapFeaturedSlideSettingsToDraft(slide: FeaturedSlideSettings): FeaturedSlideDraft {
  return {
    id: slide.id,
    imageUrl: slide.image_url,
    imagePath: slide.image_path,
    featuredItemId: slide.featured_item_id,
    sortOrder: slide.sort_order,
  };
}

function buildFeaturedSlideDrafts({
  pageSettings,
  coverImageUrl,
  coverImagePath,
}: {
  pageSettings: ReturnType<typeof mergePageSettings>;
  coverImageUrl: string | null;
  coverImagePath: string | null;
}) {
  if (pageSettings.featured_slides !== undefined) {
    return normalizeFeaturedSlideDrafts(pageSettings.featured_slides.map(mapFeaturedSlideSettingsToDraft));
  }

  if (!coverImageUrl && !pageSettings.featured_item_id) {
    return [];
  }

  return [
    {
      id: "legacy-featured-slide",
      imageUrl: coverImageUrl,
      imagePath: coverImagePath,
      featuredItemId: pageSettings.featured_item_id,
      sortOrder: 0,
    },
  ];
}

function TextInput({ helperText, className, editorLayout = false, ...props }: InputHTMLAttributes<HTMLInputElement> & { helperText?: ReactNode; editorLayout?: boolean }) {
  const displayValue = props.value ?? props.defaultValue ?? "";
  const currentLength = typeof displayValue === "string" || typeof displayValue === "number" ? String(displayValue).length : 0;
  const fieldName = typeof props.name === "string" ? props.name : null;

  return (
    <>
      <input
        {...props}
        className={`site-field site-input${editorLayout ? "" : " mt-2"}${className ? ` ${className}` : ""}`}
      />
      {(helperText || props.maxLength) && (
        <div className={editorLayout ? "site-editor-field-hint type-caption site-copy-muted" : "mt-2 flex items-start justify-between gap-3 type-footnote text-zinc-600"}>
          <span className="break-keep">{helperText}</span>
          {props.maxLength && fieldName && <LiveCharacterCounter fieldName={fieldName} initialLength={currentLength} maxLength={props.maxLength} />}
        </div>
      )}
    </>
  );
}

function TextArea({ helperText, className, editorLayout = false, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { helperText?: ReactNode; editorLayout?: boolean }) {
  const displayValue = props.value ?? props.defaultValue ?? "";
  const currentLength = typeof displayValue === "string" || typeof displayValue === "number" ? String(displayValue).length : 0;
  const fieldName = typeof props.name === "string" ? props.name : null;

  return (
    <>
      <textarea
        rows={editorLayout ? undefined : 4}
        {...props}
        className={`site-field site-input${editorLayout ? "" : " mt-2"}${className ? ` ${className}` : ""}`}
      />
      {(helperText || props.maxLength) && (
        <div className={editorLayout ? "site-editor-field-hint type-caption site-copy-muted" : "mt-2 flex items-start justify-between gap-3 type-footnote text-zinc-600"}>
          <span className="break-keep">{helperText}</span>
          {props.maxLength && fieldName && <LiveCharacterCounter fieldName={fieldName} initialLength={currentLength} maxLength={props.maxLength} />}
        </div>
      )}
    </>
  );
}

function Select({ helperText, className, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { helperText?: ReactNode }) {
  return (
    <>
      <select
        {...props}
        className={`site-field mt-2 w-full rounded-lg border border-zinc-200 bg-white px-4 py-3 text-copy font-semibold text-zinc-900 outline-none transition invalid:border-red-200 focus:border-zinc-950 invalid:focus:border-red-500 ${
          className ?? ""
        }`}
      />
      <FieldHint>{helperText}</FieldHint>
    </>
  );
}

function Checkbox({ name, defaultChecked, label }: { name: string; defaultChecked?: boolean; label: string }) {
  return <SwitchField name={name} label={label} defaultChecked={defaultChecked} onText="사용 중" offText="사용 안 함" />;
}

function SubmitButton({
  children,
  tone = "dark",
  dirtyFormId,
  className: customClassName,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode; tone?: "dark" | "light" | "danger" | "final" | "renewal"; dirtyFormId?: string }) {
  const className = {
    dark: "am-btn-primary",
    light: "",
    danger: "am-btn-danger",
    final: "am-btn-primary",
    renewal: "",
  }[tone];
  const buttonClassName = tone === "renewal" ? `am-btn am-btn-primary ${customClassName ?? ""}` : `am-btn ${className} ${customClassName ?? ""}`;

  if (dirtyFormId) {
    return (
      <DirtySubmitButton
        {...props}
        formId={dirtyFormId}
        pendingLabel="저장 중..."
        className={buttonClassName}
      >
        {children}
      </DirtySubmitButton>
    );
  }

  return (
    <PendingSubmitButton
      {...props}
      pendingLabel="저장 중..."
      className={buttonClassName}
    >
      {children}
    </PendingSubmitButton>
  );
}

function FinalActionRow({ children, ...props }: { children: ReactNode; countChanges?: boolean; cancelLabel?: string; layout?: "split"; appearance?: "renewal"; leading?: ReactNode }) {
  return (
    <MenuEditorActionBar {...props}>{children}</MenuEditorActionBar>
  );
}

function FinalSaveFeedback({ error }: { error?: string | null }) {
  return <MenuEditorSaveFeedback error={error} />;
}

function normalizeFinalSaveError(error?: string | null) {
  if (!error) return null;
  if (error.includes("배지 문구는 최대")) {
    return "일부 메뉴 아이템 입력값을 확인해 주세요.";
  }
  return error;
}

function SectionCard({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return <ContentPanel>
    <div className="site-content-heading-row">
      <h2 className="type-subsection-title">{title}</h2>
      {action && <div className="site-action-row">{action}</div>}
    </div>
    {children}
  </ContentPanel>;
}

function CustomEditorUnavailable({ siteName }: { siteName: string }) {
  return (
    <>
      <OfficialSiteNavbar />
      <main className="site-management-scope site-gutter site-page-spacing-compact site-editor-workspace min-h-screen text-zinc-950">
        <div className="mx-auto w-full max-w-3xl">
          <Link href="/mypage" className="mb-5 inline-block text-copy font-medium text-zinc-400 hover:text-zinc-950">
            <ArrowLeft size={16} className="inline-block align-text-bottom" aria-hidden="true" /> 메뉴판 목록으로
          </Link>
          <section className="site-card site-editor-panel p-6 sm:p-8">
            <h1 className="type-subsection-title text-zinc-950">아티메뉴 커스텀은 맞춤 제작형 서비스예요.</h1>
            <div className="mt-5 space-y-3 break-keep text-copy font-semibold leading-relaxed text-zinc-500">
              <p>담당자 상담을 통해 제작이 진행되며, 일반 편집 페이지에서는 수정할 수 없어요.</p>
              <p>{siteName} 프로젝트는 상담 및 제작 진행 상황에 맞춰 별도로 안내돼요.</p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/mypage" className="am-btn am-btn-primary">
                메뉴판 목록으로
              </Link>
              <Link href="/mypage/inquiries" className="am-btn">
                상담 내역 확인하기
              </Link>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}

function HiddenMenuId({ menuId }: { menuId: string }) {
  return <input type="hidden" name="menuId" value={menuId} />;
}

function SchedulePlaceholder() {
  return (
    <SectionCard title="일정표 관리">
      <div className="site-section site-editor-subpanel p-6">
        <h3 className="type-content-title text-zinc-950">일정표형 템플릿은 준비 중이에요.</h3>
        <div className="mt-3 space-y-2 break-keep text-copy font-semibold leading-relaxed text-zinc-500">
          <p>이번 1차 작업에서는 템플릿 유형, 관리자 라벨, 탭 구성만 준비해요.</p>
          <p>schedule_items 테이블, 일정 CRUD, 공개 일정표 렌더링은 2차 개발에서 추가할 예정이에요.</p>
        </div>
      </div>
    </SectionCard>
  );
}

export default async function EditMenuPage({ params, searchParams }: PageProps) {
  const { menuId } = await params;
  const { error, message, saved, tab, designDraft, designReset } = await searchParams;
  const requestedActiveTab = isMenuEditorTabKey(tab) ? tab : "basic";
  const authSupabase = await createClient();
  const {
    data: { user },
  } = await authSupabase.auth.getUser();

  if (!user) {
    redirect(`/sign-in?next=/mypage/menus/${menuId}/edit`);
  }

  let accessContext: Awaited<ReturnType<typeof getMenuSiteAccessContextForAuthenticatedActor>>;
  try {
    accessContext = await getMenuSiteAccessContextForAuthenticatedActor({
      supabase: authSupabase,
      actorUserId: user.id,
      menuSiteId: menuId,
    });
  } catch (accessError) {
    if (accessError instanceof MenuSiteAccessError && accessError.code === "AUTH_REQUIRED") {
      redirect(`/sign-in?next=/mypage/menus/${menuId}/edit`);
    }
    redirect("/mypage?error=menu-not-found");
  }

  if (!hasMenuSitePermission(accessContext, "menu.edit")) {
    redirect("/mypage?tab=menus&message=menu-edit-permission-required");
  }

  const supabase = createAdminClient();
  // Store bar avatars (2026-12-07): owner viewers see who can edit this menu. Appearance only, never blocks the page.
  const editorStaffPromise = accessContext.isOwner
    ? loadMenuSiteStaff(supabase, [menuId]).catch(() => new Map<string, MenuSiteStaffPerson[]>())
    : null;

  const primaryMenuSiteResult = await supabase
    .from("menu_sites")
    .select(menuSiteSelect)
    .eq("id", menuId)
    .maybeSingle();
  let menuSite = primaryMenuSiteResult.data as unknown;
  let menuSiteError = primaryMenuSiteResult.error;

  const menuSiteErrorMessage = menuSiteError?.message.toLowerCase() ?? "";
  if (menuSiteError && ["template_category", "restaurant_type", "menu_cover_label"].some((column) => menuSiteErrorMessage.includes(column))) {
    const fallbackResult = await supabase
      .from("menu_sites")
      .select(baseMenuSiteSelect)
      .eq("id", menuId)
      .maybeSingle();

    menuSite = fallbackResult.data as unknown;
    menuSiteError = fallbackResult.error;
  }

  if (menuSiteError || !menuSite) {
    redirect("/mypage?error=menu-not-found");
  }

  const site = menuSite as MenuSite;
  // 메뉴 가져오기 dialog (2026-12-07): owner only; a failed read leaves the store bar button disabled.
  const menuImportDialogPromise = accessContext.isOwner
    ? loadMenuImportDialogState(supabase, { menuSiteId: site.id, ownerUserId: user.id, status: site.status, publishHref: `/mypage/menus/${encodeURIComponent(site.id)}/edit?tab=publish` }).catch(() => null)
    : Promise.resolve(null);
  const [menuDesignPlan, accessState] = await Promise.all([
    requestedActiveTab === "design" && accessContext.isOwner
      ? getMenuPlanEntitlement(createDesignAdminClient(), menuId, user.id)
      : Promise.resolve(null),
    getMenuSiteAccessStateForMenuSite({ menuSiteId: site.id }),
  ]);
  const savedMenuDesignId = site.settings && typeof site.settings === "object" && !Array.isArray(site.settings) && typeof site.settings.menu_design_id === "string" ? site.settings.menu_design_id : site.template_key ?? "";
  const isAubeTable = isAubeTableTemplate(site.template_key);
  if (!accessState?.canEdit) {
    return <LockedMenuEditorScreen site={site} accessState={accessState} />;
  }

  const isReadOnly = !accessState?.canEdit;
  const menuImportDialog = await menuImportDialogPromise;
  const canPreview = accessContext.isOwner
    ? Boolean(accessState?.canOwnerPreview)
    : Boolean(accessState?.canPreview);
  const canViewPublic = Boolean(accessState?.canViewPublic);
  const canDownloadQr = Boolean(accessState?.canDownloadQr);
  const readOnlyMessage =
    accessState?.message ?? "체험 기간이 종료되어 편집과 공개가 제한됐어요. 월 구독으로 전환하면 기존 메뉴판을 이어서 사용할 수 있어요.";
  const [
    { data: menuPagesData },
    { data: categoriesData },
    { data: categoryPriceColumnsData, error: categoryPriceColumnsError },
    { data: itemsData, error: itemsError },
    { data: priceOptionsData, error: priceOptionsError },
    { data: traitsData },
    { data: chefsData },
    { data: eventsData },
    { data: socialLinksData },
    { data: orderData },
    { data: translationJobData },
    { data: translationRecoveryJobData },
  ] =
    await Promise.all([
      supabase
        .from("menu_pages")
        .select((isAubeTable
          ? "id, title, description, description_visible, display_settings, legacy_section_key, visible, sort_order, created_at, layout_columns, text_alignment"
          : "id, title, description, description_visible, display_settings, legacy_section_key, visible, sort_order, created_at") as never)
        .eq("menu_site_id", menuId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("menu_categories")
        .select((isAubeTable
          ? "id, menu_page_id, name, description, description_visible, section_key, sort_order, visible, course_price, course_price_label, course_price_visible, course_price_description, course_price_description_visible, allow_course_order_request, course_order_groups"
          : "id, menu_page_id, name, description, description_visible, section_key, sort_order, visible") as never)
        .eq("menu_site_id", menuId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("menu_category_price_columns")
        .select("id, category_id, key, label, visible, sort_order")
        .eq("menu_site_id", menuId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("menu_items")
        .select((isAubeTable
          ? "id, category_id, menu_page_id, name, set_name, description, price, price_label, price_note, price_visible, portion_label, portion_visible, image_url, image_path, badge_label, badge_type, recommended, origin_info, is_best, is_sold_out, traits_visible, visible, sort_order, order_customization"
          : "id, category_id, name, set_name, description, price, price_label, price_note, price_visible, portion_label, portion_visible, image_url, image_path, badge_label, badge_type, recommended, origin_info, is_best, is_sold_out, traits_visible, visible, sort_order, order_customization") as never)
        .eq("menu_site_id", menuId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("menu_item_price_options")
        .select("*")
        .eq("menu_site_id", menuId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("menu_item_traits")
        .select("id, menu_site_id, menu_item_id, label, value, max_value, visible, sort_order, created_at, updated_at")
        .eq("menu_site_id", menuId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("menu_chefs")
        .select("*")
        .eq("menu_site_id", menuId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("menu_events")
        .select("*")
        .eq("menu_site_id", menuId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("menu_social_links")
        .select("*")
        .eq("menu_site_id", menuId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("orders")
        .select("product_key")
        .eq("menu_site_id", menuId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("menu_translation_jobs")
        .select("id, status, error_message, target_locales, started_at, completed_at, created_at")
        .eq("menu_site_id", menuId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("menu_translation_jobs")
        .select("id, target_locales, completed_at, draft_payload, locale_results")
        .eq("menu_site_id", menuId)
        .eq("requested_by", user.id)
        .eq("status", "completed")
        .not("draft_payload", "is", null)
        .is("applied_at", null)
        .is("discarded_at", null)
        .order("completed_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  const menuPages = (menuPagesData ?? []) as unknown as MenuPage[];
  const isMissingCategoryPriceColumnsTable =
    categoryPriceColumnsError &&
    (categoryPriceColumnsError.message.toLowerCase().includes("menu_category_price_columns") ||
      categoryPriceColumnsError.message.toLowerCase().includes("does not exist") ||
      categoryPriceColumnsError.code === "42P01");
  const priceColumnsByCategoryId = new Map<string, MenuCategoryPriceColumnDraft[]>();
  ((isMissingCategoryPriceColumnsTable ? [] : categoryPriceColumnsData ?? []) as MenuCategoryPriceColumn[]).forEach((column) => {
    const entries = priceColumnsByCategoryId.get(column.category_id) ?? [];
    entries.push({
      id: column.id,
      key: column.key,
      label: column.label,
      visible: column.visible,
      sortOrder: column.sort_order,
    });
    priceColumnsByCategoryId.set(column.category_id, entries);
  });
  const categories = ((categoriesData ?? []) as unknown as MenuCategory[]).map((category) => ({
    ...category,
    priceColumns: priceColumnsByCategoryId.get(category.id) ?? [],
  }));
  const isMissingBadgeLabelColumn =
    itemsError &&
    (itemsError.message.toLowerCase().includes("badge_label") ||
      itemsError.message.toLowerCase().includes("could not find") ||
      itemsError.code === "42703");
  const { data: legacyItemsData } =
    isMissingBadgeLabelColumn
      ? await supabase
          .from("menu_items")
          .select(
            "id, category_id, name, set_name, description, price, price_label, price_note, price_visible, portion_label, portion_visible, image_url, image_path, badge_type, recommended, origin_info, is_best, is_sold_out, traits_visible, visible, sort_order, order_customization"
          )
          .eq("menu_site_id", menuId)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true })
      : { data: null };
  const baseItems: MenuItem[] = isMissingBadgeLabelColumn
    ? (legacyItemsData ?? []).map(item => ({ ...item, badge_label: null }))
    : (itemsData ?? []) as unknown as MenuItem[];
  const baseItemIds = baseItems.map((item) => item.id);
  const { data: itemPriceColumnValuesData, error: itemPriceColumnValuesError } =
    baseItemIds.length > 0
      ? await supabase
          .from("menu_item_price_column_values")
          .select("id, menu_item_id, price_column_id, price, price_label, visible")
          .in("menu_item_id", baseItemIds)
      : { data: [], error: null };
  const isMissingItemPriceColumnValuesTable =
    itemPriceColumnValuesError &&
    (itemPriceColumnValuesError.message.toLowerCase().includes("menu_item_price_column_values") ||
      itemPriceColumnValuesError.message.toLowerCase().includes("does not exist") ||
      itemPriceColumnValuesError.code === "42P01");
  if (itemPriceColumnValuesError && !isMissingItemPriceColumnValuesTable) {
    redirect(`/mypage/menus/${menuId}/edit?tab=menu&error=${encodeURIComponent(`가격 옵션 컬럼 가격값 확인에 실패했어요: ${itemPriceColumnValuesError.message}`)}`);
  }
  const priceColumnValueSortOrderByColumnId = new Map<string, number>();
  priceColumnsByCategoryId.forEach((columns) => {
    columns.forEach((column) => {
      priceColumnValueSortOrderByColumnId.set(column.id, column.sortOrder);
    });
  });
  const priceColumnValuesByItemId = new Map<string, MenuItemPriceColumnValueDraft[]>();
  ((isMissingItemPriceColumnValuesTable ? [] : itemPriceColumnValuesData ?? []) as MenuItemPriceColumnValue[]).forEach((value) => {
    const entries = priceColumnValuesByItemId.get(value.menu_item_id) ?? [];
    entries.push({
      id: value.id,
      priceColumnId: value.price_column_id,
      price: value.price == null ? "" : String(value.price),
      priceLabel: value.price_label ?? "",
      visible: value.visible,
      sortOrder: priceColumnValueSortOrderByColumnId.get(value.price_column_id) ?? entries.length,
    });
    priceColumnValuesByItemId.set(value.menu_item_id, entries);
  });
  const items = baseItems.map((item) => ({
    ...item,
    priceColumnValues: priceColumnValuesByItemId.get(item.id) ?? [],
  }));
  const isMissingPriceOptionsTable =
    priceOptionsError &&
    (priceOptionsError.message.toLowerCase().includes("menu_item_price_options") ||
      priceOptionsError.message.toLowerCase().includes("does not exist") ||
      priceOptionsError.code === "42P01");
  const priceOptions = (isMissingPriceOptionsTable ? [] : priceOptionsData ?? []) as MenuItemPriceOption[];
  const traits = (traitsData ?? []) as MenuItemTrait[];
  const chefs = (chefsData ?? []) as MenuChef[];
  const events = (eventsData ?? []) as MenuEvent[];
  const socialLinks = (socialLinksData ?? []) as MenuSocialLink[];
  const latestTranslationJob = translationJobData as MenuTranslationJob | null;
  const latestTranslationRecoveryJob = translationRecoveryJobData as MenuTranslationRecoveryJob | null;
  const pageIds = menuPages.map((page) => page.id);
  const categoryIds = categories.map((category) => category.id);
  const itemIds = items.map((item) => item.id);
  const priceOptionIds = priceOptions.map((option) => option.id);
  const [
    { data: siteTranslationsData },
    { data: pageTranslationsData },
    { data: categoryTranslationsData },
    { data: itemTranslationsData },
    { data: priceOptionTranslationsData },
  ] = await Promise.all([
    supabase
      .from("menu_site_translations")
      .select("*")
      .eq("menu_site_id", menuId)
      .in("locale", editableTranslationLocales),
    pageIds.length > 0
      ? supabase.from("menu_page_translations").select("*").in("menu_page_id", pageIds).in("locale", editableTranslationLocales)
      : Promise.resolve({ data: [], error: null }),
    categoryIds.length > 0
      ? supabase.from("menu_category_translations").select("*").in("category_id", categoryIds).in("locale", editableTranslationLocales)
      : Promise.resolve({ data: [], error: null }),
    itemIds.length > 0
      ? supabase.from("menu_item_translations").select("*").in("item_id", itemIds).in("locale", editableTranslationLocales)
      : Promise.resolve({ data: [], error: null }),
    priceOptionIds.length > 0
      ? supabase
          .from("menu_item_price_option_translations")
          .select("*")
          .in("price_option_id", priceOptionIds)
          .in("locale", editableTranslationLocales)
      : Promise.resolve({ data: [], error: null }),
  ]);
  const pageSettings = mergePageSettings(site.page_settings);
  const latestOrder = orderData as MenuSiteOrder | null;
  const templateType = getTemplateType(site.template_key);
  const templateCapabilities = getTemplateCapabilities(site.template_key);
  const editorServiceType = getMenuEditorServiceTypeForMenuSite(latestOrder?.product_key, templateType);
  const editorCapabilities = getMenuEditorCapabilitiesForMenuSite(latestOrder?.product_key, templateType, {
    supportsMultiPage: templateCapabilities.multiPage?.enabled === true,
  });
  const aiUsagePlanKey = normalizeMenuLinkPlanKey(latestOrder?.product_key);
  const displayVideoUploadAccess = getDisplayVideoUploadAccess({
    templateKey: site.template_key,
    productKey: latestOrder?.product_key,
    accessState,
  });

  if (editorServiceType === "custom") {
    return <CustomEditorUnavailable siteName={site.name} />;
  }
  const basicPricingCapabilities = getBasicPricingCapabilities(site.template_key);
  const canManageTimeSales = isTimeSaleTemplate(site.template_key, site.template_category);
  // A sale colour shared by every sale (old 디자인 편집 or a starter) is what customers see, so the editor starts from it.
  const sharedSaleChip = readSharedSaleChip(site.page_settings);
  const editorTimeSales = (canManageTimeSales ? await loadEditorTimeSales(site.id, supabase) : []).map(sale => ({
    ...sale, badgeBackgroundColor: sharedSaleChip.background ?? sale.badgeBackgroundColor, badgeTextColor: sharedSaleChip.text ?? sale.badgeTextColor,
  }));
  let initialMenuWidgets: MenuWidget[] = [];

  if (templateCapabilities.menuWidgets.enabled) {
    const widgetResult = await getMenuWidgetsForMenuSite({ menuSiteId: site.id });
    if (widgetResult.ok) {
      initialMenuWidgets = Object.values(widgetResult.widgetsByPageId).flat();
      if (widgetResult.issues.length > 0) {
        console.warn("[menu-editor] menu widget parse issues", {
          operation: "getMenuWidgetsForMenuSite",
          menuSiteId: site.id,
          issueCount: widgetResult.issues.length,
          issues: widgetResult.issues.map((issue) => ({
            code: issue.code,
            field: issue.field,
            widgetId: issue.widgetId,
          })),
        });
      }
    } else {
      console.warn("[menu-editor] menu widget load failed", {
        operation: "getMenuWidgetsForMenuSite",
        menuSiteId: site.id,
        code: widgetResult.error.code,
        field: widgetResult.error.field,
      });
    }
  }
  const translatableWidgetIds = initialMenuWidgets
    .filter((widget) => widget.visible && (widget.type === "text" || widget.type === "image_text"))
    .map((widget) => widget.id);
  const translatablePromotionIds = canManageTimeSales
    ? editorTimeSales
        .filter((promotion) => promotion.active && (promotion.badgeText.trim() || promotion.displayText?.trim()))
        .map((promotion) => promotion.id)
    : [];
  const { data: promotionTranslationsData, error: promotionTranslationsError } =
    translatablePromotionIds.length > 0
      ? await supabase
          .from("menu_promotion_translations")
          .select("*")
          .in("menu_promotion_id", translatablePromotionIds)
          .in("locale", editableTranslationLocales)
      : { data: [], error: null };
  const { data: widgetTranslationsData, error: widgetTranslationsError } =
    translatableWidgetIds.length > 0
      ? await supabase
          .from("menu_widget_translations")
          .select("*")
          .in("menu_widget_id", translatableWidgetIds)
          .in("locale", editableTranslationLocales)
      : { data: [], error: null };

  if (widgetTranslationsError) {
    console.warn("[menu-editor] menu widget translation load failed", {
      operation: "loadMenuWidgetTranslations",
      menuSiteId: site.id,
      code: widgetTranslationsError.code,
      });
  }

  if (promotionTranslationsError) {
    console.warn("[menu-editor] menu promotion translation load failed", {
      operation: "loadMenuPromotionTranslations",
      menuSiteId: site.id,
      code: promotionTranslationsError.code,
    });
  }

  const localizationStructure = getMenuLocalizationStructure(site.template_key);
  const siteSettings = getJsonRecord(site.settings);
  const templateTypeLabel = getTemplateTypeLabel(templateType);
  const isPriceListTemplate = templateType === "price_list";
  const menuCoverCapabilities = templateCapabilities.menuCover;
  const coverMode = menuCoverCapabilities.coverMode;
  const supportsMenuCover = coverMode !== "none";
  const supportsBasicBrandDescription = !isDisplayMenuTemplate(site.template_key);
  const supportsBrandLogo = templateCapabilities.logoImage || templateCapabilities.brandLogo;
  const supportsBrandLogoReplacesName = templateCapabilities.brandLogo && templateCapabilities.brandLogoReplacesName;
  const usesSeparateLogoSlot = site.template_key === "cafe_noir_a";
  const logoReplacesNameLabel = usesSeparateLogoSlot ? "공개 메뉴판에 로고 표시" : "공개 메뉴판에서 매장명 대신 로고를 표시";
  const logoReplacesNameDescription = usesSeparateLogoSlot
    ? "로고가 등록되어 있고 이 옵션이 켜져 있으면, 공개 메뉴판의 로고 영역에 로고가 표시돼요."
    : "로고가 등록되어 있고 이 옵션이 켜져 있으면, 공개 메뉴판의 매장명 위치에 로고가 표시돼요.";
  const supportsFooterStoreInfo = templateCapabilities.footerStoreInfo;
  const logoReplacesName = siteSettings.logo_replaces_name === true;
  const hasFooterNotice1 = Object.prototype.hasOwnProperty.call(siteSettings, "footer_notice_1");
  const hasFooterNotice2 = Object.prototype.hasOwnProperty.call(siteSettings, "footer_notice_2");
  const hasFooterNotice3 = Object.prototype.hasOwnProperty.call(siteSettings, "footer_notice_3");
  const footerNotice1 = hasFooterNotice1 ? getSettingsString(siteSettings, "footer_notice_1") : site.opening_hours ?? "";
  const footerNotice2 = hasFooterNotice2 ? getSettingsString(siteSettings, "footer_notice_2") : site.restaurant_address ?? "";
  const footerNotice3 = hasFooterNotice3
    ? getSettingsString(siteSettings, "footer_notice_3")
    : getSettingsString(siteSettings, "footer_sns_text") || getSettingsString(siteSettings, "footer_note");
  const menuCoverEnabled = pageSettings.menu_cover_enabled !== false;
  const supportsMenuCoverDeviceVisibility = coverMode === "section";
  const coverImageVisible = pageSettings.cover_image_visible !== false;
  const coverTextVisible = pageSettings.cover_text_visible !== false;
  const coverTabLabel = getCoverTabLabel(coverMode);
  const coverToggleLabel = getCoverToggleLabel(coverMode);
  const coverDescription = getCoverDescription(coverMode);
  const usesStoreIdentityForCover = menuCoverCapabilities.usesStoreName || menuCoverCapabilities.usesStoreDescription;
  const canUseFeaturedItemCover = templateType === "menu" && menuCoverCapabilities.usesFeaturedItem;
  const canUseFeaturedSlides = canUseFeaturedItemCover && templateCapabilities.featuredItemCarousel === true;
  const featuredSlideMaxSlides = Math.max(1, Math.min(5, Math.trunc(templateCapabilities.featuredItemMaxSlides ?? 1)));
  const templateEditorLabels = getTemplateEditorLabels(site.template_key);
  const menuManagementStarterPreset = getStarterPreset(site.template_key, site.restaurant_category, site.template_category, getSavedMenuDesign(site.template_key, site.settings)?.id);
  const starterResetSample = isAubeTableTemplate(site.template_key) || isDisplayMenuTemplate(site.template_key)
    ? buildStarterResetSample(site.template_key as Parameters<typeof buildStarterResetSample>[0], getSavedMenuDesign(site.template_key, site.settings)?.id)
    : null;
  const canConfigurePcTabletLayoutMode = supportsPcTabletLayoutMode(site.template_key);
  const pcTabletLayoutMode = getPcTabletLayoutModeFromPageSettings(site.page_settings, site.template_key);
  const badgeStyles = resolveSavedBadgeStyles(site.template_key, site.settings, site.page_settings);
  const chipEditor = {
    dining: isAubeTableTemplate(site.template_key) ? getDiningChipEditorColors(site.template_key!, site.settings, site.page_settings) : undefined,
    sale: sharedSaleChip,
  };
  const customTypography = getCustomTypographySettings(site.settings, site.page_settings);
  const typographySettings = mergeTypographySettings(site.template_key, customTypography);
  const customKoreanFont = getCustomKoreanFontValue(site.page_settings);
  const customEnglishFont = getCustomEnglishFontValue(site.page_settings);
  const defaultKoreanFont = getDefaultKoreanFontForTemplate(site.template_key);
  const defaultEnglishFont = getDefaultEnglishFontForTemplate(site.template_key);
  const resolvedKoreanFont = getResolvedKoreanFont({
    templateKey: site.template_key,
    selectedFont: typographySettings.korean_font_key,
    pageSettings: site.page_settings,
  });
  const resolvedEnglishFont = getResolvedEnglishFont({
    templateKey: site.template_key,
    selectedFont: typographySettings.english_font_key,
    pageSettings: site.page_settings,
  });
  const customBackgroundColor = getCustomBackgroundColor(site.page_settings);
  const defaultBackgroundColor = getTemplateDefaultBackgroundColor(site.template_key);
  const resolvedBackgroundColor = getResolvedBackgroundColor(site.template_key, site.page_settings);
  const enabledLocales = getEnabledLocales(site.settings);
  let aiCreditBalance: AiCreditBalance | null = null;

  try {
    aiCreditBalance = await getAiCreditBalanceForMenuSite(site.id);
  } catch {
    aiCreditBalance = null;
  }

  const portOneConfig = getPublicPortOneConfig();
  const aiUsage = getAiUsageSnapshotFromCredits(aiCreditBalance) ?? getAiUsageSnapshot(site.settings, aiUsagePlanKey);
  const editableTranslationFields = buildEditableTranslationFields({
    site,
    pages: menuPages,
    categories,
    items,
    priceOptions,
    promotions: editorTimeSales,
    siteTranslations: (siteTranslationsData ?? []) as MenuSiteTranslation[],
    pageTranslations: (pageTranslationsData ?? []) as MenuPageTranslation[],
    categoryTranslations: (categoryTranslationsData ?? []) as MenuCategoryTranslation[],
    itemTranslations: (itemTranslationsData ?? []) as MenuItemTranslation[],
    priceOptionTranslations: (priceOptionTranslationsData ?? []) as MenuItemPriceOptionTranslation[],
    promotionTranslations: (promotionTranslationsData ?? []) as MenuPromotionTranslation[],
    widgetTranslations: (widgetTranslationsData ?? []) as MenuWidgetTranslation[],
    widgets: initialMenuWidgets,
    includeItemBadges: templateCapabilities.itemBadges,
    includeCategoryDescriptions: templateCapabilities.categoryDescription,
    includeItemDescriptions: templateCapabilities.itemDescription,
    includeItemPortionLabel: templateCapabilities.itemPortionLabel,
    includePageDescriptions: templateCapabilities.pageDescription,
    menuCoverCapabilities,
    localizationStructure,
    customPhrases: requestedActiveTab === "localization"
      ? await loadCustomPhrases(supabase, site.id, site.template_key).catch((error) => {
          console.error("[localization:load] option names could not be read", { menuSiteId: site.id, message: error instanceof Error ? error.message : "unknown" });
          return [];
        })
      : [],
  });
  const recoverableAutoTranslationJob = buildRecoverableAutoTranslationJob(latestTranslationRecoveryJob, editableTranslationFields);
  const categoryNameById = new Map(categories.map((category) => [category.id, category.name]));
  const featuredItemOptions = items
    .filter((item) => item.visible === true)
    .map((item) => ({
      id: item.id,
      label: item.name,
      categoryName: item.category_id ? categoryNameById.get(item.category_id) ?? "미분류" : "미분류",
      price: formatMenuPrice(item) ?? "문의",
      imageStatus: item.image_url ? "이미지 있음" : "이미지 없음",
    }));
  const selectedFeaturedItem = pageSettings.featured_item_id ? items.find((item) => item.id === pageSettings.featured_item_id) : null;
  const selectedFeaturedItemInactive = Boolean(
    pageSettings.featured_item_enabled &&
      pageSettings.featured_item_id &&
      (!selectedFeaturedItem || selectedFeaturedItem.visible === false)
  );
  const sampleFeaturedSlideSettings =
    menuManagementStarterPreset && canUseFeaturedSlides ? resolveStarterFeaturedSlides(menuManagementStarterPreset, items) : [];
  const firstCompleteSampleFeaturedSlide = getFirstCompleteStarterFeaturedSlide(sampleFeaturedSlideSettings);
  const legacySampleFeaturedItem = menuManagementStarterPreset
    ? (
        (menuManagementStarterPreset.featured_item_name
          ? items.find((item) => item.name === menuManagementStarterPreset.featured_item_name && item.visible !== false)
          : null) ??
        items.find((item) => item.visible !== false && item.recommended === true && Boolean(item.image_url)) ??
        items.find((item) => item.visible !== false && item.recommended === true) ??
        null
      )
    : null;
  const sampleFeaturedItem =
    (firstCompleteSampleFeaturedSlide?.featured_item_id
      ? items.find((item) => item.id === firstCompleteSampleFeaturedSlide.featured_item_id && item.visible !== false)
      : null) ?? legacySampleFeaturedItem;
  const sampleFeaturedSlideDrafts = normalizeFeaturedSlideDrafts(
    sampleFeaturedSlideSettings.map((slide) => ({
      id: slide.id,
      imageUrl: slide.image_url,
      imagePath: slide.image_path,
      featuredItemId: slide.featured_item_id,
      sortOrder: slide.sort_order,
    }))
  );
  const coverSampleDraft = menuManagementStarterPreset && supportsMenuCover
    ? {
        menuCoverEnabled: true,
        menuCoverTitle: menuCoverCapabilities.usesCoverTitle ? menuManagementStarterPreset.site.menu_cover_title : null,
        menuCoverDescription: menuCoverCapabilities.usesCoverDescription ? menuManagementStarterPreset.site.menu_cover_description : null,
        coverImageUrl: menuCoverCapabilities.usesCoverImage
          ? firstCompleteSampleFeaturedSlide?.image_url ?? menuManagementStarterPreset.site.cover_image_url
          : null,
        coverImagePath: menuCoverCapabilities.usesCoverImage
          ? firstCompleteSampleFeaturedSlide?.image_path ?? null
          : null,
        featuredItemEnabled: Boolean(canUseFeaturedItemCover && sampleFeaturedItem),
        featuredItemId: canUseFeaturedItemCover ? sampleFeaturedItem?.id ?? null : null,
        ...(isAubeTable ? (() => {
          const starterPage = getStarterPageSettings(menuManagementStarterPreset) as { multi_page_cover_background_color?: string; multi_page_cover_background_opacity?: number; cover_image_visible?: boolean; cover_text_visible?: boolean };
          // 커버 배경색·진하기 live in the design editor now (2026-12-03); the 디자인 tab's reset restores them.
          return { coverImageVisible: starterPage.cover_image_visible !== false, coverTextVisible: starterPage.cover_text_visible !== false };
        })() : {}),
        featuredSlides:
          canUseFeaturedSlides
            ? sampleFeaturedSlideDrafts.length > 0
              ? sampleFeaturedSlideDrafts
              : menuManagementStarterPreset.site.cover_image_url || sampleFeaturedItem
                ? normalizeFeaturedSlideDrafts([
                {
                  id: "legacy-featured-slide",
                  imageUrl: menuManagementStarterPreset.site.cover_image_url ?? null,
                  imagePath: null,
                  featuredItemId: sampleFeaturedItem?.id ?? null,
                  sortOrder: 0,
                },
                  ])
                : []
            : [],
      }
    : null;
  const featuredSlideDrafts = canUseFeaturedSlides
    ? buildFeaturedSlideDrafts({
        pageSettings,
        coverImageUrl: site.cover_image_url,
        coverImagePath: site.cover_image_path,
      })
    : [];
  const visiblePageSettingKeys = pageSettingKeys.filter((key) => key !== "menu_cover_enabled" || supportsMenuCover);
  const useBasicEditorLayout =
    !isAubeTable && editorServiceType !== "screen" && isTemplateSupportedForService(site.template_key, "basic");
  // The design-editor draft/reset flow is shared by Basic, Display and Dining.
  const usesDesignEditor = useBasicEditorLayout || isAubeTable || isDisplayMenuTemplate(site.template_key);
  const pendingDesign = usesDesignEditor ? serializePreviewDesign(readPreviewDesign(designDraft)) : undefined;
  const pendingDesignReset = usesDesignEditor && !isReadOnly && designReset === "1";
  const savedPatternBands = supportsMenuPatternBands(site.template_key, site.settings)
    ? getMenuPatternBands(site.template_key, pendingDesignReset ? undefined : site.page_settings) : undefined;
  const patternBands = savedPatternBands ? { ...savedPatternBands, enabled: readPreviewDesign(pendingDesign).decorations?.patternBands ?? savedPatternBands.enabled } : undefined;
  const configuredEditorTabs = getTemplateEditorTabs(site.template_key);
  const canManagePublish = hasMenuSitePermission(accessContext, "menu.publish");
  const visibleEditorTabs: Array<(typeof configuredEditorTabs)[number] & { disabledReason?: string }> = configuredEditorTabs.flatMap((item) => {
    if (!isMenuEditorTabEnabled(item.key, editorCapabilities)) {
      return [];
    }

    if (item.key === "cover" && !supportsMenuCover) {
      return [];
    }

    if (item.key === "about" && !(templateCapabilities.socialLinks || templateCapabilities.chefs)) {
      return [];
    }

    if (item.key === "events" && !templateCapabilities.events) {
      return [];
    }

    if (item.key === "publish" && !canManagePublish) {
      return [{ ...item, disabledReason: "현재 직원 역할에는 공개 설정 권한이 없어요." }];
    }

    if (item.key === "cover" && coverTabLabel) {
      // Dining (2026-12-03): the step is always called 커버 페이지.
      return [{ ...item, label: isAubeTable ? "커버 페이지" : coverTabLabel }];
    }

    return [item];
  });
  const enabledEditorTabs = visibleEditorTabs.filter((item) => !item.disabledReason);
  const requestedEditorTab = visibleEditorTabs.find((item) => item.key === requestedActiveTab);
  const permissionTabNotice = requestedEditorTab?.disabledReason ?? null;
  const activeTab = enabledEditorTabs.some((item) => item.key === requestedActiveTab) ? requestedActiveTab : enabledEditorTabs[0]?.key ?? "basic";
  const bannerMessage = message;
  const saveToastDescription = useBasicEditorLayout && saved === "1" && bannerMessage
    ? canViewPublic
      ? "공개 메뉴판에 반영됐어요."
      : site.status === "draft"
        ? "미리보기에서 확인할 수 있어요. 손님에게 보여주려면 공개 설정에서 공개로 바꿔 주세요."
        : "미리보기에서 확인할 수 있어요."
    : undefined;
  const bannerError = error;
  const basicNameError = activeTab === "basic" && bannerError?.includes("메뉴판 이름") ? bannerError : null;
  const basicRestaurantNameError = activeTab === "basic" && bannerError?.includes("실제 매장명") ? bannerError : null;
  const basicBrandDescriptionError = activeTab === "basic" && bannerError?.includes("매장 설명") ? bannerError : null;
  const basicFooterNotice1Error = activeTab === "basic" && bannerError?.includes("안내사항 1") ? bannerError : null;
  const basicFooterNotice2Error = activeTab === "basic" && bannerError?.includes("안내사항 2") ? bannerError : null;
  const basicFooterNotice3Error = activeTab === "basic" && bannerError?.includes("안내사항 3") ? bannerError : null;
  const coverFeaturedItemError = activeTab === "cover" && bannerError?.includes("대표 추천 메뉴") ? bannerError : null;
  const finalSaveError = normalizeFinalSaveError(bannerError);
  const templateDisplayName = getMenuDesignDisplayName(site.template_key, site.template_category, site.settings);
  const templateContentLimits = getTemplateContentLimits(site.template_key, site.settings);
  const usesTopRowCopyLimit = hasFixedHeaderAlignment(site.template_key, site.settings);
  const publicUrl = getPublicMenuUrl(site.slug);
  const previewUrl = `/mypage/menus/${site.id}/preview`;
  const headerStatusLabel = accessState?.statusLabel ?? (isMenuSiteStatus(site.status) ? statusLabels[site.status] : "상태 확인 필요");
  const staffRoleLabel = accessContext.memberRole === "manager"
    ? "매니저"
    : accessContext.memberRole === "editor"
      ? "메뉴 편집자"
      : null;
  const checklist = [
    { label: "매장명 입력", ok: Boolean(site.restaurant_name || site.name) },
    { label: "공개 메뉴판 주소 설정", ok: Boolean(site.slug) },
    { label: `${templateEditorLabels.pageLabel} 1개 이상`, ok: menuPages.length > 0 },
    { label: `${templateEditorLabels.categoryLabel} 1개 이상`, ok: categories.length > 0 },
    { label: `${templateEditorLabels.itemLabel} 1개 이상`, ok: items.length > 0 },
  ];
  const optionalChecklist = [
    editorCapabilities.introPage ? { label: "인트로 페이지 사용", ok: pageSettings.intro_enabled } : null,
    editorCapabilities.menuCoverPage && supportsMenuCover ? { label: coverToggleLabel, ok: pageSettings.menu_cover_enabled } : null,
    editorCapabilities.aboutPage && (templateCapabilities.chefs || templateCapabilities.socialLinks)
      ? { label: "소개 페이지 사용", ok: pageSettings.about_enabled }
      : null,
    editorCapabilities.eventPage && templateCapabilities.events ? { label: "이벤트 등록", ok: events.length > 0 } : null,
    editorCapabilities.socialLinks && templateCapabilities.socialLinks ? { label: "SNS 등록", ok: socialLinks.length > 0 } : null,
    editorCapabilities.chefs && templateCapabilities.chefs ? { label: "셰프/인물 등록", ok: chefs.length > 0 } : null,
  ].filter((item): item is { label: string; ok: boolean } => Boolean(item));

  const logoVisibilityField = supportsBrandLogoReplacesName && (
    <div>
      <input type="hidden" name="logo_replaces_name_present" value="1" />
      <SwitchField
        name="logo_replaces_name"
        compact={useBasicEditorLayout}
        label={useBasicEditorLayout ? "로고 사용" : logoReplacesNameLabel}
        description={useBasicEditorLayout ? undefined : logoReplacesNameDescription}
        defaultChecked={logoReplacesName}
        onText="로고 표시"
        offText="매장명 표시"
      />
    </div>
  );
  const brandLogoFields = (
    <div className="site-field-stack" data-editor-field={useBasicEditorLayout ? "logo" : undefined}>
      <ImageUploadField
        label="매장 로고"
        editorLayout={useBasicEditorLayout}
        labelAction={useBasicEditorLayout ? logoVisibilityField : undefined}
        menuId={site.id}
        target="site-logo-draft"
        currentUrl={site.logo_url}
        description={useBasicEditorLayout ? "메뉴판에 표시될 로고를 등록하세요. 등록하지 않는 경우 매장명이 노출돼요." : "공개 메뉴판에서는 템플릿별 안전 크기 안에서 비율에 맞춰 표시돼요."}
        fileGuidance="최대 2MB · 가로 512px 이상 · 투명 배경 PNG 권장 (JPG, WebP도 가능)"
        optimizationGuidance={useBasicEditorLayout ? "" : undefined}
        deferredDeleteName="delete_logo_image"
        draftImageUrlInputName="draft_logo_image_url"
        draftImagePathInputName="draft_logo_image_path"
        uploadSuccessMessage="새 로고 이미지는 저장 후 공개 메뉴판에 반영돼요."
        deleteSuccessMessage="로고 이미지가 임시 삭제됐어요. 저장 후 공개 메뉴판에 반영돼요."
        deleteConfirmTitle="이 로고 이미지를 삭제할까요?"
        deleteConfirmDescription="삭제해도 저장 전까지 공개 메뉴판에는 반영되지 않아요."
      />
      {!useBasicEditorLayout && logoVisibilityField}
    </div>
  );
  const storeNoticeFields = (
    <div className={useBasicEditorLayout ? "site-basic-editor-notices" : "grid gap-4 md:grid-cols-3"} data-editor-span={useBasicEditorLayout ? "full" : undefined}>
      {usesTopRowCopyLimit && <p className="type-caption md:col-span-3" data-editor-span="full">PC·태블릿에서는 안내사항 1·2·3을 합쳐 최대 3줄까지 표시하며, 문구가 길면 …으로 표시될 수 있어요. 짧고 간결하게 입력해 주세요.</p>}
      <div className={useBasicEditorLayout ? "site-field-stack" : undefined}>
        <FieldLabel htmlFor="editor-notice-1">안내사항 1</FieldLabel>
        <TextArea
          name="footer_notice_1"
          id="editor-notice-1"
          editorLayout={useBasicEditorLayout}
          rows={useBasicEditorLayout ? 2 : undefined}
          defaultValue={footerNotice1}
          maxLength={templateContentLimits.footerNotice}
          placeholder={useBasicEditorLayout ? "예: Wi-Fi REAL_MATCHA · PW 1234-5678" : "예: 매일 10:00~22:00"}
          helperText={
            <>
              {!useBasicEditorLayout && `입력한 문구만 표시돼요. 최대 ${templateContentLimits.footerNotice}자까지 입력할 수 있어요.`}
              {basicFooterNotice1Error && <span className="mt-1 block text-red-600">{basicFooterNotice1Error}</span>}
            </>
          }
        />
      </div>
      <div className={useBasicEditorLayout ? "site-field-stack" : undefined}>
        <FieldLabel htmlFor="editor-notice-2">안내사항 2</FieldLabel>
        <TextArea
          name="footer_notice_2"
          id="editor-notice-2"
          editorLayout={useBasicEditorLayout}
          rows={useBasicEditorLayout ? 2 : undefined}
          defaultValue={footerNotice2}
          maxLength={templateContentLimits.footerNotice}
          placeholder={useBasicEditorLayout ? "예: Instagram @artimenu.official" : "예: 포장 가능 · 주차 가능"}
          helperText={
            <>
              {!useBasicEditorLayout && `업종에 맞는 짧은 안내를 입력하세요. 최대 ${templateContentLimits.footerNotice}자까지 입력할 수 있어요.`}
              {basicFooterNotice2Error && <span className="mt-1 block text-red-600">{basicFooterNotice2Error}</span>}
            </>
          }
        />
      </div>
      <div className={useBasicEditorLayout ? "site-field-stack" : undefined}>
        <FieldLabel htmlFor="editor-notice-3">안내사항 3</FieldLabel>
        <TextArea
          name="footer_notice_3"
          id="editor-notice-3"
          editorLayout={useBasicEditorLayout}
          rows={useBasicEditorLayout ? 2 : undefined}
          defaultValue={footerNotice3}
          maxLength={templateContentLimits.footerNotice}
          placeholder={useBasicEditorLayout ? "예: 포장 주문 가능" : "예: Instagram @artimenu_official"}
          helperText={
            <>
              {!useBasicEditorLayout && `링크가 아닌 단순 텍스트로 표시돼요. 최대 ${templateContentLimits.footerNotice}자까지 입력할 수 있어요.`}
              {basicFooterNotice3Error && <span className="mt-1 block text-red-600">{basicFooterNotice3Error}</span>}
            </>
          }
        />
      </div>
    </div>
  );


  const menuEditorCreditSummary = accessState?.canUseAi && accessContext.isOwner ? (
    <AiCreditRechargePanel
      menuSiteId={site.id}
      menuName={site.name}
      userId={user.id}
      userEmail={user.email}
      storeId={portOneConfig.storeId ?? undefined}
      channelKey={portOneConfig.channelKey ?? undefined}
      initialBalance={aiCreditBalance}
    />
  ) : accessState?.canUseAi ? (
    <div className="site-notice site-notice-info p-4">
      AI 기능은 소유자의 크레딧을 사용해요. 크레딧 충전은 소유자에게 요청해 주세요.
    </div>
  ) : (
    <div className="site-notice site-notice-warning p-4">
      현재 메뉴판은 서비스 이용 기간이 종료되어 AI 기능을 사용할 수 없어요.
    </div>
  );

  const editorTemplateLabel = (
    <div className="site-editor-template-label">
      <span>{useBasicEditorLayout ? `선택한 템플릿: ${templateDisplayName}` : templateDisplayName}</span>
      <HelpTooltip label="템플릿 도움말">디자인 탭에서 같은 서비스의 다른 템플릿으로 변경할 수 있어요.</HelpTooltip>
    </div>
  );

  const editorTitle = <h1 className="type-page-title">{site.name}</h1>;
  const basicNoticeFields = [
    { index: 1, name: "footer_notice_1" as const, value: footerNotice1, error: basicFooterNotice1Error, placeholder: "예: Wi-Fi REAL_MATCHA · PW 1234-5678" },
    { index: 2, name: "footer_notice_2" as const, value: footerNotice2, error: basicFooterNotice2Error, placeholder: "예: Instagram @artimenu.official" },
    { index: 3, name: "footer_notice_3" as const, value: footerNotice3, error: basicFooterNotice3Error, placeholder: "예: 포장 주문 가능" },
  ];
  const basicInfoForm = (
    <form id="basic-info-form" action={updateMenuSiteAction} className="am-form">
      <HiddenMenuId menuId={site.id} />
      <AmCard title="매장 정보" audience="customer">
        <div className="am-grid-2">
          <AmField htmlFor="editor-restaurant-name" label="매장명" required counter={{ name: "restaurant_name", initialLength: (site.restaurant_name ?? "").length, maxLength: templateContentLimits.restaurantName }} error={basicRestaurantNameError} errorId="editor-restaurant-name-error">
            <AmInput
              name="restaurant_name"
              id="editor-restaurant-name"
              defaultValue={site.restaurant_name ?? ""}
              required
              maxLength={templateContentLimits.restaurantName}
              aria-invalid={basicRestaurantNameError ? true : undefined}
              aria-describedby={basicRestaurantNameError ? "editor-restaurant-name-error" : undefined}
            />
          </AmField>
          {supportsBrandLogo && (
            <ImageUploadField
              label="로고"
              appearance="renewal"
              editorLayout
              guidanceInTooltip
              labelAction={supportsBrandLogoReplacesName ? (
                <>
                  <input type="hidden" name="logo_replaces_name_present" value="1" />
                  <AmSwitchField name="logo_replaces_name" size="sm" label="매장명 대신 로고 표시" defaultChecked={logoReplacesName} />
                </>
              ) : undefined}
              menuId={site.id}
              target="site-logo-draft"
              currentUrl={site.logo_url}
              description="메뉴판에 표시될 로고를 등록하세요. 등록하지 않는 경우 매장명이 노출돼요."
              fileGuidance="최대 2MB · 가로 512px 이상 · 투명 배경 PNG 권장 (JPG, WebP도 가능)"
              optimizationGuidance=""
              deferredDeleteName="delete_logo_image"
              draftImageUrlInputName="draft_logo_image_url"
              draftImagePathInputName="draft_logo_image_path"
              uploadSuccessMessage="새 로고 이미지는 저장 후 공개 메뉴판에 반영돼요."
              deleteSuccessMessage="로고 이미지가 임시 삭제됐어요. 저장 후 공개 메뉴판에 반영돼요."
              deleteConfirmTitle="이 로고 이미지를 삭제할까요?"
              deleteConfirmDescription="삭제해도 저장 전까지 공개 메뉴판에는 반영되지 않아요."
            />
          )}
          {supportsBasicBrandDescription && (
            <AmField
              span="full"
              htmlFor="editor-brand-description"
              label="매장 소개"
              counter={{ name: "brand_description", initialLength: (site.brand_description ?? "").length, maxLength: templateContentLimits.brandDescription }}
              help={usesTopRowCopyLimit ? "메뉴판 상단에 표시되는 소개 문구예요. PC·태블릿에서는 최대 3줄까지 표시되며, 문구가 길면 …으로 표시될 수 있어요." : "메뉴판 상단에 표시되는 소개 문구예요."}
              error={basicBrandDescriptionError}
              errorId="editor-brand-description-error"
            >
              <AmTextarea
                name="brand_description"
                id="editor-brand-description"
                rows={3}
                defaultValue={site.brand_description ?? ""}
                maxLength={templateContentLimits.brandDescription}
                placeholder="예: 신선한 재료와 정성스러운 서비스로 매일의 시간을 더 특별하게 만드는 공간이에요."
                aria-invalid={basicBrandDescriptionError ? true : undefined}
                aria-describedby={basicBrandDescriptionError ? "editor-brand-description-error" : undefined}
              />
            </AmField>
          )}
        </div>
      </AmCard>
      {supportsFooterStoreInfo && (
        <AmCard title="안내사항" audience="customer">
          <p className="am-note">
            와이파이, SNS, 포장 안내처럼 짧은 문구를 적어주세요. 스위치를 끄면 손님 화면에서 숨겨지고, 적어둔 내용은 그대로 남아요.{usesTopRowCopyLimit ? " PC·태블릿에서는 세 개를 합쳐 3줄까지 보이고, 길면 …으로 표시돼요." : ""}
          </p>
          <input type="hidden" name="footer_notice_visible_present" value="1" />
          <div className="am-grid-3">
            {basicNoticeFields.map((notice) => (
              <AmNoticeField
                key={notice.name}
                index={notice.index}
                name={notice.name}
                visibleName={getMenuNoticeVisibleKey(notice.name)}
                defaultValue={notice.value}
                defaultVisible={isMenuNoticeVisible(siteSettings, notice.name, notice.value)}
                maxLength={templateContentLimits.footerNotice}
                placeholder={notice.placeholder}
                error={notice.error}
              />
            ))}
          </div>
        </AmCard>
      )}
      <AmCard title="관리 정보" audience="owner">
        <div className="am-narrow">
          <AmField htmlFor="editor-menu-name" label={`관리용 ${templateEditorLabels.pageLabel} 이름`} required counter={{ name: "name", initialLength: site.name.length, maxLength: MENU_FIELD_LIMITS.menuSites.name }} hint="내 메뉴판 목록에서 구분하는 이름이에요." hintId="editor-menu-name-help" error={basicNameError} errorId="editor-menu-name-error">
            <AmInput
              name="name"
              id="editor-menu-name"
              defaultValue={site.name}
              required
              maxLength={MENU_FIELD_LIMITS.menuSites.name}
              aria-invalid={basicNameError ? true : undefined}
              aria-describedby={basicNameError ? "editor-menu-name-error editor-menu-name-help" : "editor-menu-name-help"}
            />
          </AmField>
        </div>
      </AmCard>
      <FinalActionRow countChanges cancelLabel="수정 취소" appearance="renewal">
        <SubmitButton tone="renewal" dirtyFormId="basic-info-form" disabled={isReadOnly} data-editor-save-action>저장</SubmitButton>
        <FinalSaveFeedback error={finalSaveError} />
      </FinalActionRow>
    </form>
  );

  const coverToggleSectionProps = {
    name: "menu_cover_enabled",
    label: coverToggleLabel,
    defaultChecked: menuCoverEnabled,
    inactiveMessage: `${josa(coverToggleLabel, "을")} 켜면 아래 설정을 편집할 수 있어요. 꺼도 기존 입력값은 삭제되지 않아요.`,
  };
  const coverFields = (
    <>
                    {!useBasicEditorLayout && supportsMenuCoverDeviceVisibility && (
                      <CoverDeviceVisibilityFields
                        defaultPcVisible={pageSettings.menu_cover_visible_pc !== false}
                        defaultTabletVisible={pageSettings.menu_cover_visible_tablet !== false}
                        defaultMobileVisible={pageSettings.menu_cover_visible_mobile !== false}
                      />
                    )}
                    {menuCoverCapabilities.usesCoverTitle && (
                      <div className="md:col-span-2">
                        <FieldLabel required>커버 제목</FieldLabel>
                        <CafeAStarterCoverTextInput
                          name="menu_cover_title"
                          defaultValue={site.menu_cover_title ?? ""}
                          formId="menu-cover-form"
                          required
                          maxLength={MENU_FIELD_LIMITS.menuSites.menuCoverTitle}
                          placeholder={isPriceListTemplate ? "예: 우리 매장의 대표 서비스 안내" : "예: 오늘의 대표 메뉴"}
                          helperText={isPriceListTemplate ? "가격표 상단에 표시할 대표 제목이에요." : "메뉴 영역 상단에 표시되는 제목이에요."}
                        />
                      </div>
                    )}
                    {menuCoverCapabilities.usesCoverDescription && (
                      <div className="md:col-span-2">
                        <FieldLabel required>커버 설명</FieldLabel>
                        <CafeAStarterCoverTextArea
                          name="menu_cover_description"
                          defaultValue={site.menu_cover_description ?? ""}
                          formId="menu-cover-form"
                          required
                          maxLength={MENU_FIELD_LIMITS.menuSites.menuCoverDescription}
                          placeholder={isPriceListTemplate ? "예: 기본 관리부터 프리미엄 케어까지, 필요한 서비스를 한눈에 확인해보세요." : "예: 매장의 대표 메뉴와 추천 구성을 소개해보세요."}
                          helperText={`${isPriceListTemplate ? "가격표 소개 문구" : "메뉴 소개 문구"}를 입력해 주세요. 최대 ${MENU_FIELD_LIMITS.menuSites.menuCoverDescription}자까지 입력할 수 있어요.`}
                        />
                      </div>
                    )}
                    {isAubeTable && (
                      <div className="site-section site-editor-subpanel md:col-span-2 p-4">
                        <FieldLabel>커버 배경색</FieldLabel>
                        <div className="mt-2 flex flex-wrap items-center gap-3">
                          <input
                            type="color"
                            name="multi_page_cover_background_color"
                            defaultValue={pageSettings.multi_page_cover_background_color}
                            className="h-12 w-16 cursor-pointer rounded-none border border-zinc-200 bg-white p-1"
                            aria-label="커버 배경색 선택"
                          />
                          <p className="break-keep text-support font-medium leading-relaxed text-zinc-400">
                            이미지가 없으면 커버 전체에 표시되고, 이미지가 있으면 이미지 위에 겹쳐져요.
                          </p>
                        </div>
                        <div className="mt-5 border-t border-zinc-100 pt-4">
                          <FieldLabel>배경색 불투명도</FieldLabel>
                          <CoverBackgroundOpacityField
                            defaultValue={pageSettings.multi_page_cover_background_opacity}
                          />
                        </div>
                      </div>
                    )}
                    {menuCoverCapabilities.usesCoverImage && coverMode === "page" && (
                      <div className="site-section site-editor-subpanel md:col-span-2 p-4">
                        <Checkbox
                          name="cover_image_visible"
                          label="커버 이미지 표시"
                          defaultChecked={coverImageVisible}
                        />
                        <p className="mt-2 break-keep type-footnote text-zinc-600">
                          꺼도 등록된 커버 이미지는 삭제되지 않아요. 다시 켜면 저장된 이미지를 그대로 사용할 수 있어요.
                        </p>
                      </div>
                    )}
                    {menuCoverCapabilities.usesCoverImage && !canUseFeaturedSlides && (
                      <div className="md:col-span-2">
                        <ImageUploadField
                          label="커버 이미지"
                          menuId={site.id}
                          target="site-cover-draft"
                          currentUrl={site.cover_image_url}
                          description={isPriceListTemplate ? "매장 분위기, 대표 시술, 서비스 이미지를 등록해 주세요." : "메뉴판 첫 화면이나 상단 영역에 사용할 이미지를 등록해 주세요."}
                          deferredDeleteName="delete_cover_image"
                          draftImageUrlInputName="draft_cover_image_url"
                          draftImagePathInputName="draft_cover_image_path"
                          uploadSuccessMessage="새 커버 이미지는 저장 후 공개 메뉴판에 반영돼요."
                          deleteConfirmTitle="이 커버 이미지를 삭제할까요?"
                          deleteConfirmDescription="삭제해도 저장 전까지 공개 메뉴판에는 반영되지 않아요."
                        />
                      </div>
                    )}
                    {canUseFeaturedSlides ? (
                      <div className="md:col-span-2">
                        <FeaturedSlidesEditor
                          templateKey={site.template_key}
                          basic={useBasicEditorLayout}
                          menuId={site.id}
                          formId="menu-cover-form"
                          initialSlides={featuredSlideDrafts}
                          itemOptions={featuredItemOptions}
                          maxSlides={featuredSlideMaxSlides}
                          defaultFeaturedItemEnabled={pageSettings.featured_item_enabled}
                        />
                      </div>
                    ) : canUseFeaturedItemCover && (
                      <div className="site-section site-editor-subpanel md:col-span-2 p-5">
                        <div className="mb-4">
                          <h3 className="type-content-title text-zinc-950">대표 추천 메뉴</h3>
                          <p className="mt-2 break-keep text-copy font-semibold leading-relaxed text-zinc-500">
                            대표 추천 메뉴는 일부 템플릿에서 커버 이미지 영역의 메뉴 정보로 표시돼요. 커버 이미지는 별도로 등록한 이미지만 사용해요.
                          </p>
                        </div>
                        <div className="grid gap-5">
                          <CafeAStarterFeaturedEnabledSwitch
                            defaultChecked={pageSettings.featured_item_enabled}
                            formId="menu-cover-form"
                            label="대표 추천 메뉴 사용"
                          />
                          <div>
                            <FieldLabel required>대표 추천 메뉴</FieldLabel>
                            <Select
                              name="featured_item_id"
                              defaultValue={pageSettings.featured_item_id ?? ""}
                              helperText={
                                <>
                                  대표 추천 메뉴 사용을 켠 경우 필수예요. 메뉴 이미지는 커버 이미지 대체로 사용되지 않아요.
                                  {coverFeaturedItemError && <span className="mt-1 block text-red-600">{coverFeaturedItemError}</span>}
                                </>
                              }
                            >
                              <option value="">대표로 보여줄 메뉴를 선택해 주세요</option>
                              {selectedFeaturedItemInactive && selectedFeaturedItem && (
                                <option value={selectedFeaturedItem.id} disabled>
                                  {selectedFeaturedItem.name} · 숨김 처리됨
                                </option>
                              )}
                              {featuredItemOptions.map((item) => (
                                <option key={item.id} value={item.id}>
                                  {item.label} · {item.categoryName} · {item.price} · {item.imageStatus}
                                </option>
                              ))}
                            </Select>
                            {selectedFeaturedItemInactive && (
                              <p className="site-notice site-notice-warning mt-3 break-keep p-4 text-copy font-medium leading-relaxed">
                                {selectedFeaturedItem
                                  ? `선택한 대표 추천 메뉴 “${selectedFeaturedItem.name}”이 숨김 처리되어 공개 메뉴판에는 표시되지 않아요.`
                                  : "선택한 대표 추천 메뉴가 삭제되었거나 존재하지 않아 공개 메뉴판에는 표시되지 않아요."}{" "}
                                선택을 해제하려면 “대표 추천 메뉴 사용”을 끄거나 선택값을 비운 뒤 저장해 주세요.
                              </p>
                            )}
                          </div>
                          {!templateCapabilities.featuredItemHero && (
                            <p className="site-notice site-notice-warning break-keep p-4 text-copy font-medium leading-relaxed">
                              현재 선택한 템플릿은 대표 추천 메뉴 영역을 사용하지 않아요. 설정값은 저장되지만 공개 메뉴판에는 표시되지 않을 수 있어요.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
    </>
  );
  /** Basic 대표 영역 (2026-12-01): 표시 설정 / 대표 이미지·상품 cards, sample reset below, save only in the bottom bar. */
  const basicCoverForm = (
    <form id="menu-cover-form" action={updateMenuCoverAction} className="am-form">
      <HiddenMenuId menuId={site.id} />
      <CoverDraftToggleSection
        {...coverToggleSectionProps}
        basic
        devices={supportsMenuCoverDeviceVisibility ? (
          <CoverDeviceVisibilityFields
            basic
            defaultPcVisible={pageSettings.menu_cover_visible_pc !== false}
            defaultTabletVisible={pageSettings.menu_cover_visible_tablet !== false}
            defaultMobileVisible={pageSettings.menu_cover_visible_mobile !== false}
          />
        ) : undefined}
      >
        {coverFields}
      </CoverDraftToggleSection>
      <FinalActionRow countChanges cancelLabel="수정 취소" appearance="renewal"
        leading={<CoverSampleResetButton formId="menu-cover-form" sampleDraft={coverSampleDraft} representativeArea={menuCoverCapabilities.coverMode === "section"} appearance="renewal" />}>
        <SubmitButton tone="renewal" dirtyFormId="menu-cover-form" disabled={isReadOnly} data-editor-save-action>저장</SubmitButton>
        <FinalSaveFeedback error={finalSaveError} />
      </FinalActionRow>
    </form>
  );

  // Dining 커버 페이지 tab (2026-12-03, DiningCover canvas): card 커버 페이지 (bare head switch, title, description) and
  // card 커버 배경 (image row + 이미지 표시 switch, colour, 배경색 진하기). Same form id, field names and action as before.
  // The colour and 진하기 stay here only until the Dining design editor takes them over.
  const diningCoverForm = (
    <form id="menu-cover-form" action={updateMenuCoverAction} className="am-form">
      <HiddenMenuId menuId={site.id} />
      <CoverDraftToggleSection
        {...coverToggleSectionProps}
        label="커버 페이지 사용"
        renewalCard={{
          title: "커버 페이지",
          lead: "메뉴판을 열면 맨 처음 보이는 화면이에요. 끄면 손님은 바로 메뉴 페이지부터 봐요.",
          help: "커버 페이지를 꺼도 입력한 제목·설명·이미지는 지워지지 않아요. 바꾼 내용은 저장을 눌러야 반영돼요.",
          fields: <>
            {menuCoverCapabilities.usesCoverTitle && (
              <AmField htmlFor="editor-cover-title" label="커버 제목" required counter={{ name: "menu_cover_title", initialLength: (site.menu_cover_title ?? "").length, maxLength: MENU_FIELD_LIMITS.menuSites.menuCoverTitle }}>
                <CafeAStarterCoverTextInput appearance="renewal" id="editor-cover-title" name="menu_cover_title" defaultValue={site.menu_cover_title ?? ""} formId="menu-cover-form" required
                  maxLength={MENU_FIELD_LIMITS.menuSites.menuCoverTitle} placeholder="예: 오늘의 대표 메뉴" />
              </AmField>
            )}
            {menuCoverCapabilities.usesCoverDescription && (
              <AmField htmlFor="editor-cover-description" label="커버 설명" required counter={{ name: "menu_cover_description", initialLength: (site.menu_cover_description ?? "").length, maxLength: MENU_FIELD_LIMITS.menuSites.menuCoverDescription }}>
                <CafeAStarterCoverTextArea appearance="renewal" id="editor-cover-description" name="menu_cover_description" defaultValue={site.menu_cover_description ?? ""} formId="menu-cover-form" required
                  maxLength={MENU_FIELD_LIMITS.menuSites.menuCoverDescription} placeholder="예: 매장의 대표 메뉴와 추천 구성을 소개해보세요." />
              </AmField>
            )}
            {coverMode === "page" && <div>
              <CoverTextVisibleSwitch defaultChecked={coverTextVisible} />
              <p className="am-caption">끄면 커버에 제목·설명·로고 없이 이미지만 보여요. 이미지를 표시하지 않을 때는 글자가 보여요. 입력한 내용은 지워지지 않아요.</p>
            </div>}
          </>,
        }}
      >
        <AmCard title="커버 배경">
          {menuCoverCapabilities.usesCoverImage && (
            <ImageUploadField
              label="커버 이미지"
              appearance="renewal"
              editorLayout
              guidanceInTooltip
              labelAction={coverMode === "page" ? <CoverImageVisibleSwitch defaultChecked={coverImageVisible} /> : undefined}
              menuId={site.id}
              target="site-cover-draft"
              currentUrl={site.cover_image_url}
              description="커버 화면에 보여줄 이미지예요. 이미지 표시를 꺼도 등록한 이미지는 지워지지 않아요."
              fileGuidance="JPG, PNG, WebP · 최대 5MB"
              optimizationGuidance=""
              deferredDeleteName="delete_cover_image"
              draftImageUrlInputName="draft_cover_image_url"
              draftImagePathInputName="draft_cover_image_path"
              uploadSuccessMessage="새 커버 이미지는 저장 후 공개 메뉴판에 반영돼요."
              deleteConfirmTitle="이 커버 이미지를 삭제할까요?"
              deleteConfirmDescription="삭제해도 저장 전까지 공개 메뉴판에는 반영되지 않아요."
            />
          )}
        </AmCard>
      </CoverDraftToggleSection>
      <FinalActionRow countChanges cancelLabel="수정 취소" appearance="renewal"
        leading={<CoverSampleResetButton formId="menu-cover-form" sampleDraft={coverSampleDraft} appearance="renewal" settingLabel="커버 페이지" />}>
        <SubmitButton tone="renewal" dirtyFormId="menu-cover-form" disabled={isReadOnly} data-editor-save-action>저장</SubmitButton>
        <FinalSaveFeedback error={finalSaveError} />
      </FinalActionRow>
    </form>
  );

  // Basic 공개 설정 tab (2026-12-02, PublishB canvas): 공개 상태 choice + address, and a 공개 전 확인 checklist
  // whose missing items link to the tab that fixes them.
  const checklistTabs = ["basic", null, "menu", "menu", "menu"] as const;
  const checklistDone = checklist.filter((item) => item.ok).length;
  const basicPublishForm = (
    <form id="publish-settings-form" action={updatePublishSettingsAction} className="am-form">
      <HiddenMenuId menuId={site.id} />
      <AmCard title="공개 상태" help="공개 상태는 저장을 눌러야 바뀌어요."
        tools={<AmStatus tone={site.status === "published" ? "live" : "draft"}>{site.status === "published" ? "지금 공개 중" : "지금 비공개"}</AmStatus>}>
        <fieldset className="am-publish-options" disabled={isReadOnly}>
          <legend className="am-visually-hidden">공개 상태</legend>
          {([
            { value: "draft", label: "비공개", description: "로그인해서 미리보기로만 볼 수 있어요. 주소와 QR로 들어온 손님에게는 보이지 않아요.", Icon: Lock, checked: site.status !== "published" },
            { value: "published", label: "공개", description: "공개 주소와 QR로 손님이 메뉴판을 볼 수 있어요.", Icon: Globe, checked: site.status === "published" },
          ] as const).map(({ value, label, description, Icon, checked }) => (
            <label key={value} className="am-publish-option">
              <span className="am-publish-option-top">
                <span className="am-publish-icon"><Icon size={22} aria-hidden="true" /></span>
                <input type="radio" name="status" value={value} defaultChecked={checked} className="am-publish-radio" />
              </span>
              <strong>{label}</strong>
              <span className="am-publish-desc">{description}</span>
            </label>
          ))}
        </fieldset>
        {site.status === "archived" && <p className="am-warn">보관된 메뉴판이라 비공개로 표시돼요.</p>}
        {isReadOnly && <p className="am-warn">체험 기간이 끝나 공개 상태를 바꿀 수 없어요. 월 구독으로 전환한 뒤 다시 이용해 주세요.</p>}
        <div className="am-publish-address">
          <span className="am-publish-address-label">공개 주소</span>
          <strong>{publicUrl}</strong>
          <span className="am-publish-address-actions">
            <PublicAddressCopyButton url={publicUrl} appearance="renewal" />
            {canViewPublic && canDownloadQr && <MenuQrDownloadModal menuSiteId={site.id} menuName={site.name} triggerLabel="QR 다운로드" triggerClassName="am-btn am-btn-sm" />}
          </span>
        </div>
      </AmCard>
      <AmCard title="공개 전 확인" tools={<span className="am-card-count">{checklistDone}/{checklist.length} 완료</span>}>
        <div className="am-progress" role="progressbar" aria-label="공개 전 확인" aria-valuemin={0} aria-valuemax={checklist.length} aria-valuenow={checklistDone}>
          <i style={{ width: `${checklist.length ? (checklistDone / checklist.length) * 100 : 0}%` }} />
        </div>
        <ul className="am-check-list">
          {checklist.map((item, index) => {
            const tab = checklistTabs[index];
            return (
              <li key={item.label} className="am-check-row" data-ok={item.ok || undefined}>
                <span className="am-check-mark" aria-hidden="true">{item.ok ? "✓" : "!"}</span>
                <span>{item.label}<span className="am-visually-hidden">{item.ok ? " · 완료" : " · 필요"}</span></span>
                {!item.ok && tab && <Link href={`/mypage/menus/${site.id}/edit?tab=${tab}`} className="am-check-go">{tab === "basic" ? "기본 정보로" : "메뉴판 구성으로"} →</Link>}
              </li>
            );
          })}
        </ul>
        {optionalChecklist.length > 0 && <p className="am-caption">선택 · {optionalChecklist.map((item) => `${item.label.replace(/ 사용$/, "")} ${item.ok ? "사용 중" : "미사용"}`).join(" · ")}</p>}
        <p className="am-tip"><Info size={18} aria-hidden="true" />메뉴명·가격·영업시간·이벤트·원산지·알레르기 정보와 AI로 만든 문구·번역이 실제 매장 정보와 맞는지 꼭 확인해 주세요.</p>
      </AmCard>
      <FinalActionRow countChanges cancelLabel="수정 취소" appearance="renewal">
        <SubmitButton tone="renewal" dirtyFormId="publish-settings-form" disabled={isReadOnly} data-editor-save-action>저장</SubmitButton>
        <FinalSaveFeedback error={finalSaveError} />
      </FinalActionRow>
    </form>
  );

  // Basic 디자인 tab (2026-12-02, DesignB canvas): 디자인 편집 (saved inside the design editor) / PC·태블릿 배치 /
  // 템플릿 / 상·하단 패턴 띠, one bottom save for the layout mode and pattern bands.
  const designSavedAtRaw = site.page_settings && typeof site.page_settings === "object" && !Array.isArray(site.page_settings)
    ? (site.page_settings as Record<string, unknown>).design_saved_at : undefined;
  const designSavedAt = typeof designSavedAtRaw === "string" ? new Date(designSavedAtRaw) : undefined;
  const designSavedAtLabel = designSavedAt && !Number.isNaN(designSavedAt.getTime())
    ? new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Seoul" }).format(designSavedAt)
    : undefined;
  const basicDesignForm = (
    <form id="design-settings-form" data-editor-dirty={pendingDesign || pendingDesignReset ? "true" : undefined} action={updateDesignSettingsAction} className="am-form">
      <HiddenMenuId menuId={site.id} />
      <input type="hidden" name="basic_design_editor" value="1" />
      {pendingDesignReset && <input type="hidden" name="basic_design_reset" value="1" />}
      {pendingDesign && <input type="hidden" name="basic_design_draft" value={pendingDesign} />}
      <BasicDesignWorkspace appearance="renewal" thumbnail={getCatalogDesign(savedMenuDesignId)?.image} savedAtLabel={designSavedAtLabel} menuId={site.id} pendingDesign={pendingDesign} pendingReset={pendingDesignReset} disabled={isReadOnly} canPreview={canPreview} />
      {canConfigurePcTabletLayoutMode && <PcTabletLayoutModeField key={pcTabletLayoutMode} initial={pcTabletLayoutMode} disabled={isReadOnly} />}
      <MenuDesignSwitcher
        key={savedMenuDesignId} menuId={site.id} current={savedMenuDesignId}
        service="basic" access={menuDesignPlan?.access ?? "standard"} basic disabled={isReadOnly || !menuDesignPlan}
      />
      {patternBands ? <MenuPatternBandsForm key={JSON.stringify([pendingDesignReset, patternBands])} menuId={site.id} initial={patternBands} nativeLabel={getNativePatternBand(site.template_key)?.label} disabled={isReadOnly} basic /> : null}
      <FinalActionRow countChanges cancelLabel="수정 취소" appearance="renewal"
        leading={<ResetTabActionButton menuId={site.id} kind="design" appearance="renewal" disabled={isReadOnly || (pendingDesignReset && !pendingDesign)} draftHref={`/mypage/menus/${encodeURIComponent(site.id)}/edit?tab=design&designReset=1`} />}>
        <SubmitButton tone="renewal" dirtyFormId={pendingDesign || pendingDesignReset ? undefined : "design-settings-form"} disabled={isReadOnly} data-editor-save-action>저장</SubmitButton>
        <FinalSaveFeedback error={finalSaveError} />
      </FinalActionRow>
    </form>
  );

  // Display 디자인 tab (2026-12-03, DispDesign canvas): same launch card + template picker as Basic; the
  // fonts and text size are edited and saved inside the design editor window.
  const displayDesignForm = (
    <form id="design-settings-form" data-editor-dirty={pendingDesign || pendingDesignReset ? "true" : undefined} action={updateDesignSettingsAction} className="am-form">
      <HiddenMenuId menuId={site.id} />
      <input type="hidden" name="basic_design_editor" value="1" />
      {pendingDesignReset && <input type="hidden" name="basic_design_reset" value="1" />}
      {pendingDesign && <input type="hidden" name="basic_design_draft" value={pendingDesign} />}
      <BasicDesignWorkspace appearance="renewal" thumbnail={getCatalogDesign(savedMenuDesignId)?.image} savedAtLabel={designSavedAtLabel} menuId={site.id} pendingDesign={pendingDesign} pendingReset={pendingDesignReset} disabled={isReadOnly} canPreview={canPreview}
        copy="색, 글꼴, 장식선은 실제 화면을 보면서 바꾸고, 그 화면에서 바로 저장해요." chips={["배경·글자 색", "한글·영문 글꼴", "텍스트칩 모양", "장식선"]} />
      <MenuDesignSwitcher
        key={savedMenuDesignId} menuId={site.id} current={savedMenuDesignId}
        service="display" access={menuDesignPlan?.access ?? "standard"} basic disabled={isReadOnly || !menuDesignPlan}
      />
      <FinalActionRow countChanges cancelLabel="수정 취소" appearance="renewal"
        leading={<ResetTabActionButton menuId={site.id} kind="design" appearance="renewal" disabled={isReadOnly || (pendingDesignReset && !pendingDesign)} draftHref={`/mypage/menus/${encodeURIComponent(site.id)}/edit?tab=design&designReset=1`} />}>
        <SubmitButton tone="renewal" dirtyFormId={pendingDesign || pendingDesignReset ? undefined : "design-settings-form"} disabled={isReadOnly} data-editor-save-action>저장</SubmitButton>
        <FinalSaveFeedback error={finalSaveError} />
      </FinalActionRow>
    </form>
  );

  // Dining 디자인 tab (2026-12-03, DiningDesign canvas): the Basic launch card + shared template picker. Colours, 커버 배경색
  // 진하기 (moved from 커버 페이지), fonts, text colours and corner rounding are edited and saved in the design editor window.
  const diningDesignForm = (
    <form id="design-settings-form" data-editor-dirty={pendingDesign || pendingDesignReset ? "true" : undefined} action={updateDesignSettingsAction} className="am-form">
      <HiddenMenuId menuId={site.id} />
      <input type="hidden" name="basic_design_editor" value="1" />
      {pendingDesignReset && <input type="hidden" name="basic_design_reset" value="1" />}
      {pendingDesign && <input type="hidden" name="basic_design_draft" value={pendingDesign} />}
      <BasicDesignWorkspace appearance="renewal" thumbnail={getCatalogDesign(savedMenuDesignId)?.image} savedAtLabel={designSavedAtLabel} menuId={site.id} pendingDesign={pendingDesign} pendingReset={pendingDesignReset} disabled={isReadOnly} canPreview={canPreview}
        copy="커버·본문 배경색, 글꼴, 글자색은 실제 메뉴판을 보면서 바꾸고, 그 화면에서 바로 저장해요." chips={["배경색", "커버 배경 진하기", "한글·영문 글꼴", "글자색", "라운드"]} />
      <MenuDesignSwitcher
        key={savedMenuDesignId} menuId={site.id} current={savedMenuDesignId}
        service="dining" access={menuDesignPlan?.access ?? "standard"} basic disabled={isReadOnly || !menuDesignPlan}
      />
      <FinalActionRow countChanges cancelLabel="수정 취소" appearance="renewal"
        leading={<ResetTabActionButton menuId={site.id} kind="design" appearance="renewal" disabled={isReadOnly || (pendingDesignReset && !pendingDesign)} draftHref={`/mypage/menus/${encodeURIComponent(site.id)}/edit?tab=design&designReset=1`} />}>
        <SubmitButton tone="renewal" dirtyFormId={pendingDesign || pendingDesignReset ? undefined : "design-settings-form"} disabled={isReadOnly} data-editor-save-action>저장</SubmitButton>
        <FinalSaveFeedback error={finalSaveError} />
      </FinalActionRow>
    </form>
  );

  // Renewed Basic tabs drop the shared management scope entirely (its type roles and tabular numerals
  // override the canvas); tabs not yet renewed keep it until they move to components/renewal.
  // Display (2026-12-03): all five tabs (기본 정보 · 메뉴판 구성 · 디자인 · 다국어 · 공개 설정) use the renewal shell; 다국어 and
  // 공개 설정 reuse the Basic forms unchanged.
  const isDisplayEditor = isDisplayMenuTemplate(site.template_key);
  // Dining (2026-12-03): tabs that match Basic field for field (기본 정보 · 광고 · 다국어 · 공개 설정) use the Basic forms
  // in the renewal shell now; 커버 페이지 (#906), 메뉴판 구성 (2026-12-03, DiningMenu canvas) and 디자인 (DiningDesign canvas) followed.
  const diningSharedTab = isAubeTable;
  const renewedEditorTab = useBasicEditorLayout || isDisplayEditor || diningSharedTab;
  const renewedMenuManagement = useBasicEditorLayout || isDisplayEditor || isAubeTable;
  // The renewal Dining structure calls every group a 카테고리 and lets the owner pick 일반 카테고리 / 코스 in its pane.
  const menuManagementLabels = isAubeTable && renewedMenuManagement
    ? { ...templateEditorLabels, pageLabel: "페이지", categoryLabel: "카테고리", categoryPluralLabel: "카테고리", categoryNamePlaceholder: "예: Starters, 시그니처 코스" }
    : templateEditorLabels;
  const renewedAdsTab = activeTab === "advertising" && !isDisplayMenuTemplate(site.template_key);
  const renewedFormTab = activeTab === "basic" || activeTab === "cover" || activeTab === "design" || renewedAdsTab || activeTab === "localization" || activeTab === "publish";
  // Only 메뉴판 구성 needs the extra width, so only it folds the step card into the rail.
  const renewedWideTab = activeTab === "menu";
  const editorNotices = (
    <>
        {!accessContext.isOwner && (
          <div className="site-notice site-notice-info mb-5 p-4 text-copy font-medium leading-relaxed">
            직원 권한으로 편집 중이에요. AI는 메뉴판 소유자의 크레딧을 사용하며, 충전과 결제 관리는 소유자만 할 수 있어요.
          </div>
        )}
        {permissionTabNotice ? (
          <div className="site-notice site-notice-warning mb-5 p-4 text-copy font-medium leading-relaxed" role="status">
            {permissionTabNotice} 권한이 있는 계정으로 전환하거나 사장에게 역할 변경을 요청해 주세요.
          </div>
        ) : null}
        {isReadOnly && (
          <div className="site-notice site-notice-warning mb-5 p-5">
            <p className="break-keep text-copy font-medium leading-relaxed text-amber-800">{readOnlyMessage}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {accessState?.canConvertToBusiness ? (
                <Link
                  href={`/mypage/menus/${site.id}/convert`}
                  className="am-btn"
                >
                  구독을 시작하고 복구
                </Link>
              ) : (
                <Link
                  href="/mypage/inquiries"
                  className="am-btn"
                >
                  고객지원 문의
                </Link>
              )}
            </div>
          </div>
        )}
    </>
  );
  const headerStatusTone = site.status === "published" && !isReadOnly ? "live" : site.status === "draft" ? "draft" : "neutral";
  const basicEditorHeader = (
    <AmEditorHeader
      title={site.name}
      status={{ label: headerStatusLabel, tone: headerStatusTone }}
      meta={`베이직 · ${templateDisplayName} 템플릿${staffRoleLabel ? ` · 직원 · ${staffRoleLabel}` : ""}`}
      address={publicUrl}
      copyButton={<PublicAddressCopyButton url={publicUrl} appearance="renewal" />}
      preview={canPreview ? { href: previewUrl } : { disabledReason: "미리보기를 사용할 수 없는 상태예요." }}
      publicMenu={canViewPublic ? { href: publicUrl } : { disabledReason: "공개 중인 활성 메뉴판에서만 사용할 수 있어요." }}
      qr={canViewPublic && canDownloadQr ? null : canViewPublic ? null : { disabledReason: "공개 중인 메뉴판에서만 QR을 다운로드할 수 있어요." }}
      qrDialog={canViewPublic && canDownloadQr ? <MenuQrDownloadModal menuSiteId={site.id} menuName={site.name} triggerLabel="QR" triggerAriaLabel="QR 다운로드" triggerClassName="am-btn" /> : undefined}
      importMenu={accessContext.isOwner && site.status === "draft" && !isReadOnly ? { href: `/mypage/menus/${site.id}/import` } : accessContext.isOwner ? { disabledReason: "편집할 수 있는 작성 중 메뉴판에서 메뉴를 가져오거나 연결할 수 있어요." } : null}
      credit={accessContext.isOwner && accessState?.canUseAi ? (
        <AiCreditRechargePanel
          menuSiteId={site.id}
          menuName={site.name}
          userId={user.id}
          userEmail={user.email}
          storeId={portOneConfig.storeId ?? undefined}
          channelKey={portOneConfig.channelKey ?? undefined}
          initialBalance={aiCreditBalance}
          link
        />
      ) : undefined}
      notices={editorNotices}
      tabs={visibleEditorTabs.map((item) => ({
        label: item.status === "todo" ? `${item.label} (준비 중)` : item.label,
        href: `/mypage/menus/${menuId}/edit?tab=${item.key}`,
        active: activeTab === item.key,
        disabledReason: item.disabledReason,
      }))}
    />
  );

  const legacySections = (
        <div className="site-editor-sections" data-editor-layout="workspace">
        {!renewedEditorTab && <MenuEditorNavigation menuId={menuId} activeTab={activeTab} tabs={visibleEditorTabs} />}

        <div className={`site-editor-section-content site-stack-group ${isReadOnly ? "pointer-events-none opacity-60" : ""}`} aria-disabled={isReadOnly}>
            {activeTab === "basic" && useBasicEditorLayout && basicInfoForm}
            {activeTab === "basic" && !useBasicEditorLayout && (
              <>
                <SectionCard title={useBasicEditorLayout ? "기본 정보 입력" : "기본 정보"}>
                  <form id="basic-info-form" action={updateMenuSiteAction} className={useBasicEditorLayout ? "site-basic-editor-fields site-basic-identity-form" : "grid gap-5 md:grid-cols-2"}>
                  <HiddenMenuId menuId={site.id} />
                  <div className={useBasicEditorLayout ? "site-field-stack" : undefined}>
                    <FieldLabel htmlFor="editor-menu-name" required>관리용 {templateEditorLabels.pageLabel} 이름</FieldLabel>
                    <TextInput
                      name="name"
                      id="editor-menu-name"
                      editorLayout={useBasicEditorLayout}
                      defaultValue={site.name}
                      required
                      maxLength={MENU_FIELD_LIMITS.menuSites.name}
                      helperText={
                        <>
                          {useBasicEditorLayout ? "언제든 변경할 수 있어요." : `마이페이지에서 구분할 이름이에요. 최대 ${MENU_FIELD_LIMITS.menuSites.name}자까지 입력할 수 있어요.`}
                          {basicNameError && <span className="mt-1 block text-red-600">{basicNameError}</span>}
                        </>
                      }
                    />
                  </div>
                  <div className={useBasicEditorLayout ? "site-field-stack" : undefined}>
                    <FieldLabel htmlFor="editor-restaurant-name" required>실제 매장명</FieldLabel>
                    <TextInput
                      name="restaurant_name"
                      id="editor-restaurant-name"
                      editorLayout={useBasicEditorLayout}
                      defaultValue={site.restaurant_name ?? ""}
                      required
                      maxLength={templateContentLimits.restaurantName}
                      helperText={
                        <>
                          {useBasicEditorLayout ? "메뉴판에 표시될 매장명을 입력하세요." : `공개 메뉴판에 표시될 매장명이에요. 최대 ${templateContentLimits.restaurantName}자까지 입력할 수 있어요.`}
                          {basicRestaurantNameError && <span className="mt-1 block text-red-600">{basicRestaurantNameError}</span>}
                        </>
                      }
                    />
                  </div>
                  {useBasicEditorLayout && supportsBrandLogo && brandLogoFields}
                  {supportsBasicBrandDescription && (
                    <div className={useBasicEditorLayout ? "site-field-stack" : "md:col-span-2"} data-editor-field={useBasicEditorLayout ? "description" : undefined}>
                      {useBasicEditorLayout ? <div className="site-basic-editor-label-row"><FieldLabel htmlFor="editor-brand-description">매장 소개</FieldLabel></div> : <FieldLabel htmlFor="editor-brand-description">매장 소개</FieldLabel>}
                      <TextArea
                        name="brand_description"
                        id="editor-brand-description"
                        editorLayout={useBasicEditorLayout}
                        rows={useBasicEditorLayout ? 4 : undefined}
                        defaultValue={site.brand_description ?? ""}
                        maxLength={templateContentLimits.brandDescription}
                        placeholder="예: 신선한 재료와 정성스러운 서비스로 매일의 시간을 더 특별하게 만드는 공간이에요."
                        helperText={
                          <>
                            {useBasicEditorLayout ? "메뉴판에 표시될 소개 문구를 입력하세요." : `공개 메뉴판 상단에 매장 소개 문구로 표시돼요. 최대 ${templateContentLimits.brandDescription}자까지 입력할 수 있어요.`}
                            {usesTopRowCopyLimit && <span className="block">PC·태블릿에서는 최대 3줄까지 표시되며, 문구가 길면 …으로 표시될 수 있어요.</span>}
                            {basicBrandDescriptionError && <span className="mt-1 block text-red-600">{basicBrandDescriptionError}</span>}
                          </>
                        }
                      />
                    </div>
                  )}
                  {useBasicEditorLayout && supportsFooterStoreInfo && storeNoticeFields}
                  {!useBasicEditorLayout && (
                    <>
                  <div>
                    <FieldLabel>공개 메뉴판 주소</FieldLabel>
                    <TextInput
                      value={publicUrl}
                      readOnly
                      data-copyable-readonly="true"
                      helperText={
                        <>
                          QR 코드와 공유 링크에 사용되는 주소예요. 결제 후에는 변경할 수 없어요.
                          {!site.slug && <span className="mt-1 block text-red-600">공개 메뉴판 주소가 비어 있어요. 관리자에게 문의해 주세요.</span>}
                        </>
                      }
                    />
                  </div>
                  <div className="md:col-span-2">
                    <FieldLabel>템플릿</FieldLabel>
                    <TextInput
                      value={templateDisplayName}
                      readOnly
                      helperText="디자인 탭에서 같은 서비스의 다른 템플릿으로 변경할 수 있어요."
                    />
                  </div>
                  {(supportsBrandLogo || supportsFooterStoreInfo) && (
                    <div className="site-section site-editor-subpanel space-y-5 p-5 md:col-span-2">
                      <div>
                        <p className="text-support font-medium uppercase tracking-[0.16em] text-zinc-400">Store Display</p>
                        <h3 className="type-content-title mt-1 text-zinc-950">매장 표시 정보</h3>
                        <p className="mt-2 break-keep text-copy font-semibold leading-relaxed text-zinc-500">
                          템플릿이 지원하는 경우 공개 메뉴판의 매장명, 하단 매장 안내 정보에 반영돼요.
                        </p>
                      </div>

                      {supportsBrandLogo && brandLogoFields}
                      {supportsFooterStoreInfo && storeNoticeFields}
                    </div>
                  )}
                    </>
                  )}
                  <div data-editor-span="full" className={useBasicEditorLayout ? undefined : "md:col-span-2"}>
                    <FinalActionRow>
                      <SubmitButton tone="final" dirtyFormId="basic-info-form" disabled={isReadOnly}>기본 정보 저장</SubmitButton>
                      <FinalSaveFeedback error={finalSaveError} />
                      {!useBasicEditorLayout && <p className="basis-full break-keep text-center text-support font-medium leading-relaxed text-zinc-400">
                        변경사항은 저장 후 미리보기와 공개 메뉴판에 반영돼요. 상단의 미리보기에서 반영 내용을 확인할 수 있어요.
                      </p>}
                    </FinalActionRow>
                  </div>
                  </form>
                </SectionCard>
              </>
            )}

            {activeTab === "advertising" && !isDisplayMenuTemplate(site.template_key) ? (
              <SectionCard title={useBasicEditorLayout ? "광고 설정" : "광고"}>
                <MenuPopupSettingsForm key={JSON.stringify(readMenuPopupSettings(site.settings))} menuId={site.id} settings={readMenuPopupSettings(site.settings)} disabled={isReadOnly} basic={useBasicEditorLayout} finalSaveError={finalSaveError} />
              </SectionCard>
            ) : null}

            {activeTab === "pages" && (
              <SectionCard title="페이지 설정">
                <form id="page-settings-form" action={updatePageSettingsAction} className="grid gap-4 md:grid-cols-2">
                  <HiddenMenuId menuId={site.id} />
                  {visiblePageSettingKeys.map((key) => {
                    const settingLabel = key === "menu_cover_enabled" ? coverToggleLabel : pageSettingLabels[key];

                    return (
                      <div key={key} className="site-section site-editor-subpanel p-4">
                        <Checkbox name={key} label={settingLabel} defaultChecked={pageSettings[key]} />
                      </div>
                    );
                  })}
                  <div className="md:col-span-2">
                    <FinalActionRow>
                      <SubmitButton tone="final" dirtyFormId="page-settings-form" disabled={isReadOnly}>페이지 설정 저장</SubmitButton>
                      <FinalSaveFeedback error={finalSaveError} />
                      <p className="basis-full break-keep text-center text-support font-medium leading-relaxed text-zinc-400">
                        변경사항은 저장 후 미리보기와 공개 메뉴판에 반영돼요. 상단의 미리보기에서 반영 내용을 확인할 수 있어요.
                      </p>
                    </FinalActionRow>
                  </div>
                </form>
              </SectionCard>
            )}

            {activeTab === "intro" && (
              <SectionCard title="인트로">
                <form id="intro-form" action={updateIntroAction} className="grid gap-5 md:grid-cols-2">
                  <HiddenMenuId menuId={site.id} />
                  <div>
                    <FieldLabel required>인트로 제목</FieldLabel>
                    <TextInput name="intro_title" defaultValue={site.intro_title ?? ""} required maxLength={MENU_FIELD_LIMITS.menuSites.introTitle} helperText="첫 화면에서 가장 크게 보이는 제목이에요." />
                  </div>
                  <div className="md:col-span-2">
                    <FieldLabel required>인트로 설명</FieldLabel>
                    <TextArea name="intro_description" defaultValue={site.intro_description ?? ""} required maxLength={MENU_FIELD_LIMITS.menuSites.introDescription} helperText={`매장의 첫인상을 설명하는 문구예요. 최대 ${MENU_FIELD_LIMITS.menuSites.introDescription}자까지 입력할 수 있어요.`} />
                  </div>
                  <div className="md:col-span-2">
                    <ImageUploadField
                      label="인트로 배경 이미지"
                      menuId={site.id}
                      target="site-intro-image-draft"
                      currentUrl={site.intro_image_url}
                      description="등록하면 어두운 오버레이가 적용되고 흰색 텍스트로 표시돼요. 등록하지 않으면 단색 배경으로 표시돼요."
                      deferredDeleteName="delete_intro_image"
                      draftImageUrlInputName="draft_intro_image_url"
                      draftImagePathInputName="draft_intro_image_path"
                      uploadSuccessMessage="새 인트로 배경 이미지는 저장 후 공개 메뉴판에 반영돼요."
                      deleteSuccessMessage="인트로 배경 이미지가 임시 삭제됐어요. 저장 후 공개 메뉴판에 반영돼요."
                      deleteConfirmTitle="이 인트로 배경 이미지를 삭제할까요?"
                      deleteConfirmDescription="삭제해도 저장 전까지 공개 메뉴판에는 반영되지 않아요."
                    />
                  </div>
                  <div className="md:col-span-2">
                    <FinalActionRow>
                      <SubmitButton tone="final" dirtyFormId="intro-form" disabled={isReadOnly}>인트로 저장</SubmitButton>
                      <FinalSaveFeedback error={finalSaveError} />
                      <p className="basis-full break-keep text-center text-support font-medium leading-relaxed text-zinc-400">
                        변경사항은 저장 후 미리보기와 공개 메뉴판에 반영돼요. 상단의 미리보기에서 반영 내용을 확인할 수 있어요.
                      </p>
                    </FinalActionRow>
                  </div>
                </form>
              </SectionCard>
            )}

            {activeTab === "cover" && useBasicEditorLayout && basicCoverForm}
            {activeTab === "cover" && !useBasicEditorLayout && (
              <SectionCard
                title={useBasicEditorLayout ? "사용 여부" : coverTabLabel ?? "커버 이미지"}

              >
                <form id="menu-cover-form" action={updateMenuCoverAction} className="grid gap-5 md:grid-cols-2">
                  <HiddenMenuId menuId={site.id} />
                  {!useBasicEditorLayout && <div className="site-section site-editor-subpanel md:col-span-2 p-5">
                    <p className="break-keep text-copy font-medium leading-relaxed text-zinc-600">
                      {coverDescription ||
                        (usesStoreIdentityForCover
                        ? "이 템플릿은 상단 제목과 설명에 기본 정보의 매장명과 매장 설명을 사용해요. 이 탭에서는 메뉴판에 표시되는 커버 이미지와 추천 메뉴를 설정해요."
                        : isPriceListTemplate
                        ? "가격표 상단에 보여줄 대표 문구와 이미지를 설정해요. 등록된 서비스 중 하나를 고르는 방식이 아니라, 가격표 전체를 소개하는 커버 내용을 직접 입력해요."
                        : "메뉴판 첫 화면이나 상단 영역에 강조해서 보여줄 내용을 설정해요. 대표 추천 메뉴를 선택하면 템플릿에 따라 상단 강조 영역에 표시될 수 있어요.")}
                    </p>
                  </div>}
                  <CoverDraftToggleSection
                    name="menu_cover_enabled"
                    label={coverToggleLabel}
                    defaultChecked={menuCoverEnabled}
                    basic={useBasicEditorLayout}
                    inactiveMessage={`${josa(coverToggleLabel, "을")} 켜면 아래 설정을 편집할 수 있어요. 꺼도 기존 입력값은 삭제되지 않아요.`}
                    devices={useBasicEditorLayout && supportsMenuCoverDeviceVisibility ? (
                      <CoverDeviceVisibilityFields
                        basic
                        defaultPcVisible={pageSettings.menu_cover_visible_pc !== false}
                        defaultTabletVisible={pageSettings.menu_cover_visible_tablet !== false}
                        defaultMobileVisible={pageSettings.menu_cover_visible_mobile !== false}
                      />
                    ) : undefined}
                  >
                    {coverFields}
                  </CoverDraftToggleSection>
                  <div className="md:col-span-2">
                    <FinalActionRow>
                      <CoverSampleResetButton formId="menu-cover-form" sampleDraft={coverSampleDraft} representativeArea={menuCoverCapabilities.coverMode === "section"} />
                      <SubmitButton tone="final" dirtyFormId="menu-cover-form" disabled={isReadOnly}>{useBasicEditorLayout ? "대표 영역 저장" : "커버 이미지 저장"}</SubmitButton>
                      <FinalSaveFeedback error={finalSaveError} />
                    </FinalActionRow>
                  </div>
                </form>
              </SectionCard>
            )}

            {activeTab === "menu" && (
              templateType === "schedule" ? (
                <SchedulePlaceholder />
              ) : (
                <div className={renewedMenuManagement ? "site-basic-menu-management" : "space-y-5"}>
                  {!renewedMenuManagement && menuEditorCreditSummary}
                  {!renewedMenuManagement && (
                    <div className="site-card site-editor-panel site-card-compact p-4 text-support font-medium leading-relaxed text-zinc-500">
                      메뉴명, 가격, 원산지, 알레르기, 이벤트 정보는 실제 매장 운영 기준과 일치하는지 반드시 확인해 주세요. 잘못 입력된 정보로 인한 소비자 분쟁은 메뉴판 운영자에게 책임이 있어요.
                    </div>
                  )}
                  <MenuManagementSection
                    key={site.id}
                    menuId={site.id}
                    templateKey={site.template_key}
                    basicEditor={renewedMenuManagement}
                    stepLabel={renewedMenuManagement ? `${Math.max(1, visibleEditorTabs.findIndex((item) => item.key === "menu") + 1)} / ${visibleEditorTabs.length} 단계` : undefined}
                    menuPages={menuPages}
                    categories={categories}
                    items={items}
                    priceOptions={priceOptions}
                    traits={traits}
                    capabilities={templateCapabilities}
                    canManageTimeSales={canManageTimeSales}
                    canManageCategoryPriceColumns={basicPricingCapabilities.supportsBasicPriceColumns}
                    maxCategoryPriceColumns={basicPricingCapabilities.maxCategoryPriceColumns}
                    supportsPriceDisplayMode={basicPricingCapabilities.supportsPriceDisplayMode}
                    supportsPriceNote={basicPricingCapabilities.supportsPriceNote}
                    supportsPriceNoteWithPriceColumns={basicPricingCapabilities.supportsPriceNoteWithPriceColumns}
                    priceDisplayMode={getPriceDisplayModeFromSettings(site.settings, site.template_key)}
                    timeSales={editorTimeSales}
                    initialMenuWidgets={initialMenuWidgets}
                    menuWidgetCapability={templateCapabilities.menuWidgets}
                    canManagePages={editorCapabilities.canManageMenuPages}
                    supportsDisplayPageTypes={editorCapabilities.supportsDisplayPageTypes}
                    supportsDisplayPromotionPages={editorCapabilities.supportsDisplayPromotionPages}
                    supportsDisplayMenuLayoutTypes={editorCapabilities.supportsDisplayMenuLayoutTypes}
                    aiDescriptionUsage={aiUsage.ai_description}
                    aiMenuCleanupUsage={aiUsage.ai_menu_cleanup}
                    badgeStyles={badgeStyles}
                    chipEditor={chipEditor}
                    displayAlbum={isDisplayMenuTemplate(site.template_key) && isAlbumMenuDesign(site.template_key, savedMenuDesignId)}
                    itemImageVisibility={getMenuItemImageVisibility(site.settings)}
                    editorLabels={menuManagementLabels}
                    starterPreset={menuManagementStarterPreset}
                    starterResetSample={starterResetSample}
                    canConfigurePcTabletLayoutMode={!useBasicEditorLayout && canConfigurePcTabletLayoutMode}
                    pcTabletLayoutMode={pcTabletLayoutMode}
                    canUseDisplayVideoUpload={displayVideoUploadAccess.canUse}
                    finalSaveMessage={bannerMessage}
                    finalSaveError={finalSaveError}
                  />
                  {renewedMenuManagement && (!accessContext.isOwner || !accessState?.canUseAi) && <div className="site-menu-editor-credit-summary">{menuEditorCreditSummary}</div>}
                </div>
              )
            )}

            {activeTab === "schedule" && <SchedulePlaceholder />}

            {activeTab === "about" && (
              <>
                <SectionCard title="소개">
                  <form id="about-form" action={updateAboutAction} className="grid gap-5 md:grid-cols-2">
                    <HiddenMenuId menuId={site.id} />
                    <AboutDraftSections
                      socialLinks={socialLinks}
                      chefs={chefs}
                      showChefs={editorCapabilities.chefs && templateCapabilities.chefs}
                      showSocialLinks={editorCapabilities.socialLinks && templateCapabilities.socialLinks}
                    />
                    <div className="md:col-span-2">
                      <FinalActionRow>
                        <SubmitButton tone="final" dirtyFormId="about-form" disabled={isReadOnly}>소개 저장</SubmitButton>
                        <FinalSaveFeedback error={finalSaveError} />
                        <p className="basis-full break-keep text-center text-support font-medium leading-relaxed text-zinc-400">
                          변경사항은 저장 후 미리보기와 공개 메뉴판에 반영돼요. 상단의 미리보기에서 반영 내용을 확인할 수 있어요.
                        </p>
                      </FinalActionRow>
                    </div>
                  </form>
                </SectionCard>
              </>
            )}

            {activeTab === "events" && (
              <SectionCard title="이벤트">
                <form id="events-form" action={updateEventsAction} className="grid gap-5 md:grid-cols-2">
                  <HiddenMenuId menuId={site.id} />
                  <EventDraftSections
                    events={events}
                    showEvents={editorCapabilities.eventPage && templateCapabilities.events}
                  />
                  <div className="md:col-span-2">
                      <FinalActionRow>
                        <SubmitButton tone="final" dirtyFormId="events-form" disabled={isReadOnly}>이벤트 저장</SubmitButton>
                        <FinalSaveFeedback error={finalSaveError} />
                        <p className="basis-full break-keep text-center text-support font-medium leading-relaxed text-zinc-400">
                          이벤트 변경사항은 저장 후 미리보기와 공개 메뉴판에 반영돼요. 이벤트 이미지는 후속 draft 단계 전까지 기존 업로드 정책을 따라요.
                        </p>
                    </FinalActionRow>
                  </div>
                </form>
              </SectionCard>
            )}

            {activeTab === "design" && (
              <SectionCard
                title={useBasicEditorLayout ? "디자인 설정" : "디자인"}

              >
                <div className="space-y-5">
                  {!useBasicEditorLayout && menuDesignPlan ? <MenuDesignSwitcher key={savedMenuDesignId} menuId={site.id} current={savedMenuDesignId} service={menuDesignPlan.service} access={menuDesignPlan.access} /> : null}
                  <form id="design-settings-form" data-editor-dirty={pendingDesign || pendingDesignReset ? "true" : undefined} action={updateDesignSettingsAction} className="space-y-5">
                    <HiddenMenuId menuId={site.id} />
                    {useBasicEditorLayout && <input type="hidden" name="basic_design_editor" value="1" />}
                    {pendingDesignReset && <input type="hidden" name="basic_design_reset" value="1" />}
                    {pendingDesign && <input type="hidden" name="basic_design_draft" value={pendingDesign} />}
                    {!useBasicEditorLayout && <div className="site-section site-editor-subpanel p-5">
                      <div>
                        <h3 className="type-content-title text-zinc-950">현재 템플릿</h3>
                        <p className="mt-2 break-keep text-copy font-semibold leading-relaxed text-zinc-500">
                          {menuDesignPlan ? "같은 서비스의 모든 지원 템플릿을 위에서 선택해 교체할 수 있어요." : "현재 이용 상태에서는 템플릿을 교체할 수 없어요."}
                        </p>
                      </div>
                      <div className="mt-5 space-y-4">
                        <p className="rounded-none bg-white px-4 py-3 text-copy font-semibold text-zinc-600">
                          현재 템플릿 <strong className="ml-1 font-bold text-zinc-950">{getMenuDesignDisplayName(site.template_key, site.template_category, site.settings)}</strong>
                        </p>
                        <p className="break-keep text-copy font-semibold leading-relaxed text-zinc-500">
                          {menuDesignPlan ? "디자인을 바꾸어도 메뉴 데이터와 공개 주소는 그대로 유지돼요." : "이용 중인 서비스의 모든 지원 템플릿을 추가 요금 없이 교체할 수 있어요."}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Link
                            href="/templates"
                            className="am-btn am-btn-primary"
                          >
                            다른 템플릿 보기
                          </Link>
                          {accessContext.isOwner ? (
                            <Link
                              href={`/mypage/menus/${site.id}/import`}
                              className="am-btn"
                            >
                              메뉴 가져오기·연결
                            </Link>
                          ) : null}
                        </div>
                      </div>
                    </div>}
                    {(() => {
                      const controls = (
                        <>
                    {(menuCoverCapabilities.coverMode === "section" || isAubeTableTemplate(site.template_key)) ? <MenuSurfaceSettingsForm key={`surfaces-${JSON.stringify(readMenuTextColors(site.page_settings))}`} pageSettings={site.page_settings} settings={site.settings} templateKey={site.template_key} formId="design-settings-form" disabled={isReadOnly} /> : (
                    <div className="site-section site-editor-subpanel p-5">
                      <div>
                        <h3 className="type-content-title text-zinc-950">배경색</h3>
                        <p className="mt-2 break-keep text-copy font-semibold leading-relaxed text-zinc-500">
                          메뉴판 전체 배경색을 매장 분위기에 맞게 변경할 수 있어요. 마음에 들지 않으면 언제든 템플릿 기본 색상으로 되돌릴 수 있어요.
                        </p>
                      </div>
                      <BackgroundColorSettingsForm
                        key={`background-${resolvedBackgroundColor}-${Boolean(customBackgroundColor)}`}
                        formId="design-settings-form"
                        initialColor={resolvedBackgroundColor}
                        defaultColor={defaultBackgroundColor}
                        hasCustomBackgroundColor={Boolean(customBackgroundColor)}
                      />
                    </div>
                    )}
                    <div className="site-section site-editor-subpanel p-5">
                      <div>
                        <div>
                          <h3 className="type-content-title text-zinc-950">폰트 설정</h3>
                          <p className="mt-2 break-keep text-copy font-semibold leading-relaxed text-zinc-500">
                            템플릿에 어울리는 기본 폰트가 적용되어 있어요. 원하는 경우 준비된 한글 폰트 목록에서 선택해 메뉴판 분위기를 바꿀 수 있어요.
                            마음에 들지 않으면 언제든 템플릿 기본 폰트로 되돌릴 수 있어요.
                          </p>
                        </div>
                      </div>
                      <TypographySettingsForm
                        key={`typography-${customKoreanFont ? "custom" : "default"}-${resolvedKoreanFont.value}-${customEnglishFont ? "custom" : "default"}-${resolvedEnglishFont.value}-${typographySettings.font_size_scale_key}-${JSON.stringify(typographySettings.typography_roles)}-${JSON.stringify(readMenuTextColors(site.page_settings))}`}
                        formId="design-settings-form"
                        initialFont={resolvedKoreanFont}
                        initialEnglishFont={resolvedEnglishFont}
                        defaultFont={defaultKoreanFont}
                        defaultEnglishFont={defaultEnglishFont}
                        hasCustomKoreanFont={Boolean(customKoreanFont)}
                        hasCustomEnglishFont={Boolean(customEnglishFont)}
                        initialFontSizeScale={typographySettings.font_size_scale_key}
                        initialRoleSettings={typographySettings.typography_roles}
                        pageSettings={site.page_settings}
                        templateType={templateType}
                        templateKey={site.template_key}
                      />
                    </div>
                    {(menuCoverCapabilities.coverMode === "section" || isAubeTableTemplate(site.template_key)) ? <MenuAppearanceSettingsForm key={JSON.stringify(resolveMenuAppearance(site.page_settings, site.template_key, typeof (site.settings as Record<string, unknown> | null)?.menu_design_id === "string" ? (site.settings as Record<string, string>).menu_design_id : undefined))} initial={resolveMenuAppearance(site.page_settings, site.template_key, typeof (site.settings as Record<string, unknown> | null)?.menu_design_id === "string" ? (site.settings as Record<string, string>).menu_design_id : undefined)} basic={menuCoverCapabilities.coverMode === "section"} album={isAlbumMenuDesign(site.template_key, (site.settings as Record<string, unknown> | null)?.menu_design_id)} formId="design-settings-form" /> : null}
                        </>
                      );
                      return useBasicEditorLayout ? (
                        <BasicDesignWorkspace
                          menuId={site.id}
                          pendingDesign={pendingDesign}
                          pendingReset={pendingDesignReset}
                          disabled={isReadOnly}
                          canPreview={canPreview}
                        />
                      ) : controls;
                    })()}
                    {useBasicEditorLayout && (
                      <MenuDesignSwitcher
                        key={savedMenuDesignId} menuId={site.id} current={savedMenuDesignId}
                        service="basic" access={menuDesignPlan?.access ?? "standard"} basic disabled={isReadOnly || !menuDesignPlan}
                        industryCategory={site.restaurant_category ?? site.template_category}
                        industryLabel={getTemplateCategoryLabel(site.restaurant_category ?? site.template_category)}
                      />
                    )}
                    {patternBands ? <MenuPatternBandsForm key={JSON.stringify([pendingDesignReset, patternBands])} menuId={site.id} initial={patternBands} nativeLabel={getNativePatternBand(site.template_key)?.label} disabled={isReadOnly} basic={useBasicEditorLayout} /> : null}
                    <FinalActionRow>
                      {!useBasicEditorLayout && <ResetTabActionButton menuId={site.id} kind="design" disabled={isReadOnly} />}
                      <SubmitButton tone="final" dirtyFormId={pendingDesign || pendingDesignReset ? undefined : "design-settings-form"} disabled={isReadOnly}>디자인 설정 저장</SubmitButton>
                      <FinalSaveFeedback error={finalSaveError} />
                      {!useBasicEditorLayout && <p className="basis-full break-keep text-center text-support font-medium leading-relaxed text-zinc-400">
                        미리보기에는 저장된 디자인 설정만 표시돼요.
                      </p>}
                    </FinalActionRow>
                  </form>
                </div>
              </SectionCard>
            )}

            {activeTab === "localization" && (
              <SectionCard title={useBasicEditorLayout ? "다국어 설정" : "다국어"}>
                {useBasicEditorLayout && accessState?.canUseAi && accessContext.isOwner ? null : accessState?.canUseAi && accessContext.isOwner ? (
                  <AiCreditRechargePanel
                    menuSiteId={site.id}
                    menuName={site.name}
                    userId={user.id}
                    userEmail={user.email}
                    storeId={portOneConfig.storeId ?? undefined}
                    channelKey={portOneConfig.channelKey ?? undefined}
                    initialBalance={aiCreditBalance}
                  />
                ) : accessState?.canUseAi ? (
                  <div className="site-notice site-notice-info mb-5 p-4 text-copy font-medium leading-relaxed">
                    AI 번역은 소유자의 크레딧을 사용해요. 크레딧 충전은 소유자에게 요청해 주세요.
                  </div>
                ) : (
                  <div className="site-notice site-notice-warning mb-5 p-4 text-copy font-medium leading-relaxed">
                    현재 메뉴판은 서비스 이용 기간이 종료되어 AI 기능을 사용할 수 없어요.
                  </div>
                )}
                <LocalizationSection
                  finalSaveError={finalSaveError}
                  basic={useBasicEditorLayout}
                  menuId={site.id}
                  enabledLocales={enabledLocales}
                  aiUsage={aiUsage}
                  latestTranslationJob={latestTranslationJob}
                  recoverableAutoTranslationJob={recoverableAutoTranslationJob}
                  editableTranslationFields={editableTranslationFields}
                  localizationStructure={localizationStructure}
                />
              </SectionCard>
            )}

            {activeTab === "publish" && (
              <SectionCard title="공개 설정">
                <form id="publish-settings-form" action={updatePublishSettingsAction} className={useBasicEditorLayout ? "site-stack-group" : "space-y-5"}>
                  <HiddenMenuId menuId={site.id} />
                  <div>
                    {useBasicEditorLayout ? (
                      <fieldset className="site-stack-copy">
                        <legend className="site-editor-choice-legend">
                          <span className="site-action-row">
                            <span className="type-label">공개 상태</span>
                            <HelpTooltip label="공개 상태 도움말">비공개 상태에서는 로그인한 뒤 미리볼 수 있으며, 공개 URL과 QR로 접속한 손님에게는 보이지 않아요. 공개 상태를 바꾸려면 공개 설정 저장을 눌러주세요.</HelpTooltip>
                          </span>
                        </legend>
                        <div className="site-basic-editor-publish-options">
                          {([
                            { value: "draft", label: "비공개", checked: site.status !== "published" },
                            { value: "published", label: "공개", checked: site.status === "published" },
                          ] as const).map(({ value, label, checked }) => (
                            <label key={value} className="site-choice site-choice-control site-editor-choice">
                              <span className="type-label">{label}</span>
                              <input type="radio" className="sr-only" name="status" value={value} defaultChecked={checked} disabled={isReadOnly} />
                              <Check className="site-editor-choice-mark" aria-hidden="true" />
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    ) : (
                      <>
                    <FieldLabel>공개 상태</FieldLabel>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      <label className="group relative flex cursor-pointer items-start gap-3 rounded-none border border-zinc-200 bg-white p-5 transition focus-within:border-zinc-950 has-[:checked]:border-zinc-950 has-[:checked]:bg-zinc-50">
                        <input
                          type="radio"
                          name="status"
                          value="draft"
                          defaultChecked={site.status !== "published"}
                          disabled={isReadOnly}
                          className="mt-1 h-4 w-4 shrink-0 accent-zinc-950"
                        />
                        <span>
                          <span className="block text-copy font-medium text-zinc-950">비공개</span>
                          <span className="mt-2 block break-keep text-copy font-semibold leading-relaxed text-zinc-500">
                            공개 URL로 접속해도 손님에게 메뉴판이 보이지 않아요.
                          </span>
                        </span>
                      </label>
                      <label className="group relative flex cursor-pointer items-start gap-3 rounded-none border border-zinc-200 bg-white p-5 transition focus-within:border-zinc-950 has-[:checked]:border-zinc-950 has-[:checked]:bg-zinc-50">
                        <input
                          type="radio"
                          name="status"
                          value="published"
                          defaultChecked={site.status === "published"}
                          disabled={isReadOnly}
                          className="mt-1 h-4 w-4 shrink-0 accent-zinc-950"
                        />
                        <span>
                          <span className="block text-copy font-medium text-zinc-950">공개</span>
                          <span className="mt-2 block break-keep text-copy font-semibold leading-relaxed text-zinc-500">
                            공개 URL과 QR 코드로 손님이 메뉴판을 볼 수 있어요.
                          </span>
                        </span>
                      </label>
                    </div>
                      </>
                    )}
                    {site.status === "archived" && (
                      <p className="site-notice site-notice-warning mt-3 break-keep p-4 text-copy font-medium leading-relaxed">
                        현재 보관된 메뉴판이에요. 공개 설정 탭에서는 비공개 상태로 표시돼요.
                      </p>
                    )}
                    {isReadOnly && (
                      <p className="site-notice site-notice-warning mt-3 break-keep p-4 text-copy font-medium leading-relaxed">
                        체험 기간이 종료되어 공개 상태를 변경할 수 없어요. 월 구독으로 전환 후 다시 이용해 주세요.
                      </p>
                    )}
                    {!useBasicEditorLayout && <p className="mt-3 break-keep text-support font-medium leading-relaxed text-zinc-400">
                      공개 상태 변경은 저장 후 반영돼요.
                    </p>}
                  </div>
                  {!useBasicEditorLayout && <div className="site-notice site-notice-success p-4 text-copy font-medium leading-relaxed">
                    저장 전에는 미리보기와 공개 메뉴판에 반영되지 않아요. 공개 페이지 보기와 미리보기는 저장된 데이터 기준으로 열려요.
                  </div>}
                  <section className="site-stack-copy" aria-labelledby="publish-checklist-title">
                    <h3 id="publish-checklist-title" className="type-label">공개 전 필수 체크리스트</h3>
                    <ContentPanel surface="muted" density="compact">
                    <div className="site-basic-editor-fields">
                      {checklist.map((item) => (
                        <p key={item.label} className={`type-body-sm ${item.ok ? "text-emerald-700" : "site-copy-muted"}`}>
                          {item.ok ? "완료" : "필요"} · {item.label}
                        </p>
                      ))}
                    </div>
                    </ContentPanel>
                  </section>
                  {optionalChecklist.length > 1 && (
                    <div className="site-section site-editor-subpanel p-5">
                      <h3 className="type-item-title">선택 콘텐츠</h3>
                      <div className="mt-4 grid gap-3 md:grid-cols-2">
                        {optionalChecklist.map((item) => (
                          <p key={item.label} className={`text-copy font-medium ${item.ok ? "text-emerald-700" : "text-zinc-400"}`}>
                            {item.ok ? "사용 중" : "미사용"} · {item.label}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                  {!useBasicEditorLayout && <p className="break-keep text-copy font-medium text-amber-700">
                    QR 코드는 결제 시 지정한 공개 메뉴판 주소로 연결돼요.
                  </p>}
                  <p className="site-notice site-notice-warning break-keep p-4 text-copy font-medium leading-relaxed">
                    공개 전 메뉴명, 가격, 영업시간, 이벤트, 원산지, 알레르기 정보가 정확한지 확인해 주세요. AI 기능을 통해 생성된 문구와 번역은 참고용 초안이며, 실제 매장 운영 정보와 일치하는지 직접 검토해야 해요.
                  </p>
                  <div>
                    <FinalActionRow>
                      <SubmitButton tone="final" dirtyFormId="publish-settings-form" disabled={isReadOnly}>공개 설정 저장</SubmitButton>
                      <FinalSaveFeedback error={finalSaveError} />
                      {!useBasicEditorLayout && <p className="basis-full break-keep text-center text-support font-medium leading-relaxed text-zinc-400">
                        공개 상태 변경은 저장 후 DB와 미리보기, 공개 메뉴판에 반영돼요.
                      </p>}
                    </FinalActionRow>
                  </div>
                </form>
              </SectionCard>
            )}
        </div>
        </div>
  );

  const renewedStepIndex = visibleEditorTabs.findIndex((item) => item.key === activeTab);
  const renewedNextStep = renewedStepIndex >= 0 ? visibleEditorTabs.slice(renewedStepIndex + 1).find((item) => !item.disabledReason) : undefined;
  const editorPeople = editorStaffPromise ? [
    { userId: user.id, email: user.email ?? null, imageUrl: getAccountAvatarUrl(user.id, user.user_metadata), owner: true, roleLabel: "사장",
      name: resolveAccountName({ appMetadata: user.app_metadata, userMetadata: user.user_metadata }) },
    ...((await editorStaffPromise).get(menuId) ?? []).filter(person => person.permissions.has("menu.edit"))
      .map(person => ({ userId: person.userId, name: person.name, email: person.email, roleLabel: person.roleLabel, changes: describeMenuSiteStaffPermissionChanges(person.role, person.permissions) })),
  ] : [];
  const renewedShell = renewedEditorTab ? (
    <AmEditorShell
      people={editorPeople.length > 1 ? <AvatarStack people={editorPeople} label="편집할 수 있는 사람" href="/mypage/staff" /> : undefined}
      name={site.name}
      status={{ label: headerStatusLabel, tone: headerStatusTone }}
      meta={`${isDisplayEditor ? "디스플레이" : isAubeTable ? "다이닝" : "베이직"} · ${templateDisplayName.replace(/^(디스플레이|다이닝|베이직)\s*\/\s*/, "")}${staffRoleLabel ? ` · 직원 · ${staffRoleLabel}` : ""}`}
      address={publicUrl}
      copyButton={<PublicAddressCopyButton url={publicUrl} appearance="renewal" />}
      preview={canPreview ? { href: previewUrl } : { disabledReason: "미리보기를 사용할 수 없는 상태예요." }}
      publicMenu={canViewPublic ? { href: publicUrl } : { disabledReason: "공개 중인 활성 메뉴판에서만 사용할 수 있어요." }}
      qr={null /* 2026-12-03: QR lives in 공개 설정 and the My Menu card, not in the editor's store bar. */}
      importMenu={menuImportDialog ? { dialog: "menu-import" } : accessContext.isOwner ? { disabledReason: "메뉴판 연결 상태를 불러오지 못했어요. 새로고침한 뒤 다시 시도해 주세요." } : null}
      credit={accessContext.isOwner && accessState?.canUseAi ? (
        <AiCreditRechargePanel
          menuSiteId={site.id}
          menuName={site.name}
          userId={user.id}
          userEmail={user.email}
          storeId={portOneConfig.storeId ?? undefined}
          channelKey={portOneConfig.channelKey ?? undefined}
          initialBalance={aiCreditBalance}
          link
        />
      ) : undefined}
      notices={editorNotices}
      steps={visibleEditorTabs.map((item) => ({
        label: item.status === "todo" ? `${item.label} (준비 중)` : item.label,
        href: `/mypage/menus/${menuId}/edit?tab=${item.key}`,
        active: activeTab === item.key,
        disabledReason: item.disabledReason,
      }))}
      wide={renewedWideTab}
      hideHead={activeTab === "menu"}
      next={renewedNextStep ? { label: renewedNextStep.label, href: `/mypage/menus/${menuId}/edit?tab=${renewedNextStep.key}` } : undefined}
    >
      {renewedFormTab ? (
        <div className={isReadOnly ? "pointer-events-none opacity-60" : undefined} aria-disabled={isReadOnly || undefined}>
          {activeTab === "basic" ? basicInfoForm : activeTab === "cover" ? isAubeTable ? diningCoverForm : basicCoverForm : activeTab === "design" ? isDisplayEditor ? displayDesignForm : isAubeTable ? diningDesignForm : basicDesignForm : activeTab === "publish" ? basicPublishForm : activeTab === "localization" ? (
            <div className="am-form">
              {accessState?.canUseAi && !accessContext.isOwner ? <p className="am-note">AI 번역은 소유자의 크레딧을 사용해요. 충전은 소유자에게 요청해 주세요.</p>
                : !accessState?.canUseAi ? <p className="am-warn">서비스 이용 기간이 끝나 AI 번역을 사용할 수 없어요.</p> : null}
              <LocalizationSection finalSaveError={finalSaveError} basic menuId={site.id} enabledLocales={enabledLocales} aiUsage={aiUsage}
                latestTranslationJob={latestTranslationJob} recoverableAutoTranslationJob={recoverableAutoTranslationJob}
                editableTranslationFields={editableTranslationFields} localizationStructure={localizationStructure} />
            </div>
          )
            : <MenuPopupSettingsForm key={JSON.stringify(readMenuPopupSettings(site.settings))} menuId={site.id} settings={readMenuPopupSettings(site.settings)} disabled={isReadOnly} basic finalSaveError={finalSaveError} />}
        </div>
      ) : (
        // Tabs not yet rebuilt with components/renewal keep their shared management styling inside the shell.
        <div className="site-management-scope am-legacy">{legacySections}</div>
      )}
    </AmEditorShell>
  ) : null;

  return (
    <>
      <OfficialSiteNavbar />
      <main className={renewedEditorTab ? "site-editor-workspace min-h-screen am am-editor" : `site-management-scope site-page-spacing-compact site-editor-workspace min-h-screen text-zinc-950${useBasicEditorLayout ? " am am-editor" : ""}`} data-editor-layout="workspace" data-page-canvas={renewedEditorTab ? "muted" : undefined} data-unsaved-commit="">
        <MenuEditorScrollRestoration menuId={menuId} />
        {renewedEditorTab && <AmHeaderAutoHide />}
        {menuImportDialog ? <MenuImportDialogHost menu={menuImportDialog.menu} state={menuImportDialog.state} menuHref={`/mypage/menus/${encodeURIComponent(site.id)}/edit?tab=menu`} /> : null}
        <MenuEditorToastBridge message={bannerMessage} error={finalSaveError} description={saveToastDescription} />
        <div className="site-container">
        {renewedEditorTab ? (
          <CafeAStarterResetProvider menuId={site.id}>{renewedShell}</CafeAStarterResetProvider>
        ) : (<>
        {useBasicEditorLayout ? basicEditorHeader : (
        <header className="site-editor-workspace-header site-stack-block">
          <SiteBreadcrumb items={[{ label: "마이페이지", href: "/mypage" }, { label: "내 메뉴판", href: "/mypage?tab=menus" }, { label: "메뉴판 편집" }]} />
          <div className="site-editor-summary">
            <div className="site-editor-summary-identity site-stack-copy">
              <div className="site-action-row site-editor-status">
                {editorTitle}
                <Badge>
                  {headerStatusLabel}
                </Badge>
                <Badge>{useBasicEditorLayout ? "베이직" : templateTypeLabel}</Badge>
                {staffRoleLabel ? (
                  <Badge>직원 · {staffRoleLabel}</Badge>
                ) : null}
                {!useBasicEditorLayout && editorTemplateLabel}
              </div>
              {useBasicEditorLayout && editorTemplateLabel}
              <p className="type-body-sm site-editor-public-address">
                <span>{publicUrl}</span>
                <HelpTooltip label="공개 주소 도움말">손님이 공개 메뉴판을 볼 때 사용하는 주소예요.</HelpTooltip>
              </p>
            </div>
            {useBasicEditorLayout && accessContext.isOwner && accessState?.canUseAi && (
              <div className="site-basic-editor-credit">
                <AiCreditRechargePanel
                  menuSiteId={site.id}
                  menuName={site.name}
                  userId={user.id}
                  userEmail={user.email}
                  storeId={portOneConfig.storeId ?? undefined}
                  channelKey={portOneConfig.channelKey ?? undefined}
                  initialBalance={aiCreditBalance}
                  inline
                />
              </div>
            )}
            <div className="site-editor-summary-shortcuts">
              <div className="site-editor-header-actions">
                {accessContext.isOwner && site.status === "draft" && !isReadOnly ? (
                  <Link
                    href={`/mypage/menus/${site.id}/import`}
                    className="am-btn"
                  >
                    메뉴 가져오기·연결
                  </Link>
                ) : useBasicEditorLayout && accessContext.isOwner ? (
                  <button type="button" disabled className="am-btn" title="편집할 수 있는 작성 중 메뉴판에서 메뉴를 가져오거나 연결할 수 있어요.">
                    메뉴 가져오기·연결
                  </button>
                ) : null}
                {canPreview ? (
                  <Link
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="am-btn am-btn-primary"
                  >
                    미리보기
                  </Link>
                ) : (
                  <button type="button" disabled className="am-btn am-btn-primary">
                    미리보기
                  </button>
                )}
                {canViewPublic ? (
                  <>
                    <Link
                      href={publicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="am-btn"
                    >
                      공개 메뉴판 보기
                    </Link>
                    {canDownloadQr ? (
                      <MenuQrDownloadModal menuSiteId={site.id} menuName={site.name} showIcon={false} triggerLabel="QR 다운로드" triggerClassName="am-btn" />
                    ) : null}
                  </>
                ) : (
                  <>
                    <button type="button" disabled title="공개 중인 활성 메뉴판에서만 사용할 수 있어요." className="am-btn">
                      공개 메뉴판 보기
                    </button>
                    <button type="button" disabled title="공개 중인 메뉴판에서만 QR을 다운로드할 수 있어요." className="am-btn">
                      QR 다운로드
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>
        )}

        {!useBasicEditorLayout && editorNotices}

        <CafeAStarterResetProvider menuId={site.id}>
        {legacySections}
        </CafeAStarterResetProvider>
        </>)}
        </div>
      </main>
      {/* The renewal editor has no footer (2026-12-01); Dining and Display use the same shell. */}
      {!renewedEditorTab && <Footer />}
    </>
  );
}
