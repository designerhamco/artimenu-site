import { isDisplayMenuTemplate } from "@/lib/display-template-keys";
import { getCatalogTemplateName } from "@/lib/catalog-template-names";
import { buildStarterPreviewData as buildPreviewData, buildStarterPreviewOrderCustomization } from "@/lib/template-starter-preview";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { menuAppearancePreview } from "@/lib/menu-appearance";
import { applyPreviewDesign, previewDesignDefaults } from "@/lib/menu-preview-design";
import MenuPageRenderer from "@/components/menu/MenuPageRenderer";
import MenuPreviewDeviceFrame from "@/components/menu/MenuPreviewDeviceFrame";
import { isDisplayCheckoutEnabled } from "@/lib/display-checkout-qa";
import { getPublicTemplateDetail, getTemplateDetailHref, getTemplateDetailInfo } from "@/lib/template-details";
import DisplayActualView from "@/components/menu/DisplayActualView";
import PreviewFullscreenControl from "@/components/menu/PreviewFullscreenControl";
import MobilePreviewEntryNotice from "@/components/menu/MobilePreviewEntryNotice";
import previewDisplayStyles from "@/components/menu/template-preview-display.module.css";
import { getDefaultDesignReview, isAlbumMenuDesign } from "@/lib/menu-design-policy";
import { getTemplatePreviewOptionOverride, getTemplatePreviewOptions } from "@/lib/template-preview-options";
import { applyTemplatePreviewOptions } from "@/lib/template-preview-data";
import { startPreviewSalesEarlier } from "@/lib/preview-time-sale";
import type { OrderCallEntryConfig } from "@/components/public-menu/order-call/types";
import { applyPagedMatchaFixture } from "@/lib/template-demo-data/paged-matcha";
import { buildInteractivePreviewConfig } from "@/lib/preview-order-config";
import { buildOnePageCallPreviewConfig } from "@/lib/one-page-call-preview";
import { getDiningTemplateFeatures } from "@/lib/dining-product-tiers";
import { normalizeMenuPageDisplaySettings, serializeMenuPageDisplaySettings } from "@/lib/display-page-settings";
import { normalizeLocale, type SupportedLocale } from "@/lib/locales";
import type { MenuPageData } from "@/lib/menu-page-data";
import { normalizePcTabletLayoutMode, supportsPcTabletLayoutMode } from "@/lib/menu-layout-modes";
import {
  normalizeMenuPreviewDevice,
  getActualMenuPreviewDevice,
  normalizeMenuPreviewOrientation,
  shouldUseMenuPreviewDeviceFrame,
  buildTemplatePreviewUrl,
} from "@/lib/menu-preview-devices";
import {
  DEFAULT_TIME_SALE_BADGE_BACKGROUND_COLOR,
  DEFAULT_TIME_SALE_DISPLAY_MODE,
  TIME_SALE_TIMEZONE,
} from "@/lib/menu-time-sales";
import { getTemplateCapabilities } from "@/lib/template-capabilities";
import { DEFAULT_TEMPLATE_CONTENT_LIMITS, getTemplateContentLimits } from "@/lib/template-content-limits";
import { applyStarterPreviewLocalization } from "@/lib/template-demo-data/starter-preview-localization";
import { MENU_WIDGET_SETTINGS_VERSION } from "@/lib/menu-widgets";
import { usesOnePageProportionPolicy } from "@/lib/one-page-proportion-policy";
import { isDisplayTypographyTemplate, normalizeFontSizeScaleKey } from "@/lib/template-typography-presets";
import { getTemplateByKey, resolveTemplatePreviewRouteKey } from "@/lib/templates";
import { sortMenuPages } from "@/types/menu";
import { isAubeTableTemplate, sortAubeTablePages } from "@/lib/aube-table";

type PageProps = {
  params: Promise<{ templateKey: string }>;
  searchParams?: Promise<{
    design?: string | string[];
    designPreview?: string | string[];
    previewOptions?: string | string[];
    fontSizeScale?: string | string[];
    layoutMode?: string | string[];
    page?: string | string[];
    qaCase?: string | string[];
    qaSplitImagePosition?: string | string[];
    displayImagePosition?: string | string[];
    footerStress?: string | string[];
    contentQa?: string | string[];
    featured?: string | string[];
    featureQa?: string | string[];
    priceAlignmentQa?: string | string[];
    rhythmQa?: string | string[];
    copyQa?: string | string[];
    brewCoverPageQa?: string | string[];
    brewCoverImageQa?: string | string[];
    lang?: string | string[];
    localeQa?: string | string[];
    pagePresentation?: string | string[];
    renderMode?: string | string[];
    orderCallQa?: string | string[];
    callPreview?: string | string[];
    orderPreview?: string | string[];
    pageTest?: string | string[];
    prepayPreview?: string | string[];
    popupPreview?: string | string[];
    appearanceQa?: string | string[];
    albumImageRatio?: string | string[];
    logoPreview?: string | string[];
    coverImagesPreview?: string | string[];
    widgetsPreview?: string | string[];
    capture?: string | string[];
    captureTop?: string | string[];
    coverPreview?: string | string[];
    featuredPreview?: string | string[];
    imagesPreview?: string | string[];
    pageDescriptionsPreview?: string | string[];
    categoryDescriptionsPreview?: string | string[];
    secondaryNamesPreview?: string | string[];
    descriptionsPreview?: string | string[];
    badgesPreview?: string | string[];
    priceOptionsPreview?: string | string[];
    priceNotesPreview?: string | string[];
    timeSalesPreview?: string | string[];
    soldOutPreview?: string | string[];
    device?: string | string[];
    orientation?: string | string[];
    view?: string | string[];
    embedded?: string | string[];
    heroDemo?: string | string[];
    detached?: string | string[];
  }>;
};


function getDisplayPreviewPageIndex(value: string | string[] | undefined) {
  const pageValue = Array.isArray(value) ? value[0] : value;
  if (!pageValue) return null;

  const pageIndex = Number.parseInt(pageValue, 10);
  return Number.isFinite(pageIndex) && pageIndex >= 1 ? pageIndex - 1 : null;
}

function getDisplayPreviewInitialPageId(data: MenuPageData, requestedPageIndex: number | null) {
  if (requestedPageIndex === null) return null;
  // Dining (2026-12-04): a changed viewing option reopens the frame on the page being viewed; no page means the cover.
  if (isAubeTableTemplate(data.menuSite.template_key)) return sortAubeTablePages(data.pages.filter((page) => page.visible !== false))[requestedPageIndex]?.id ?? null;

  return sortMenuPages(data.pages.filter((page) => page.visible))[requestedPageIndex]?.id ?? null;
}

function getDisplayPreviewSplitImagePosition(value: string | string[] | undefined) {
  const positionValue = Array.isArray(value) ? value[0] : value;
  return positionValue === "right" ? "right" : positionValue === "left" ? "left" : null;
}

function applyDisplayPreviewSplitImagePosition(data: MenuPageData, splitImagePosition: "left" | "right" | null): MenuPageData {
  if (!splitImagePosition) return data;

  return {
    ...data,
    pages: data.pages.map((page) => {
      const settings = normalizeMenuPageDisplaySettings(page.display_settings);
      if (settings.pageType !== "menu" || settings.menuLayoutType !== "split_image_menu") return page;

      return {
        ...page,
        display_settings: serializeMenuPageDisplaySettings({
          ...settings,
          splitImagePosition,
        }),
      };
    }),
  };
}

function applyPreviewFontSizeScale(data: MenuPageData, fontSizeScale: string | string[] | undefined): MenuPageData {
  const rawFontSizeScale = Array.isArray(fontSizeScale) ? fontSizeScale[0] : fontSizeScale;
  if (!rawFontSizeScale) return data;
  if (!isDisplayTypographyTemplate(data.menuSite.template_key)) return data;

  const normalizedFontSizeScale = normalizeFontSizeScaleKey(rawFontSizeScale);
  const pageSettings = data.menuSite.page_settings && typeof data.menuSite.page_settings === "object" && !Array.isArray(data.menuSite.page_settings)
    ? (data.menuSite.page_settings as Record<string, unknown>)
    : {};
  const designSettings = pageSettings.design && typeof pageSettings.design === "object" && !Array.isArray(pageSettings.design)
    ? (pageSettings.design as Record<string, unknown>)
    : {};
  const nextPageSettings = {
    ...pageSettings,
    design: {
      ...designSettings,
      fontSizeScale: normalizedFontSizeScale,
    },
  };

  return {
    ...data,
    pageSettings: nextPageSettings as unknown as MenuPageData["pageSettings"],
    menuSite: {
      ...data.menuSite,
      page_settings: nextPageSettings as unknown as MenuPageData["menuSite"]["page_settings"],
    },
  };
}

function applyPreviewLocale(data: MenuPageData, lang: string | string[] | undefined): MenuPageData {
  const rawLocale = Array.isArray(lang) ? lang[0] : lang;
  return applyStarterPreviewLocalization(data, normalizeLocale(rawLocale));
}

function applyActiveTemplateLocaleQaFixture(
  data: MenuPageData,
  localeQa: string | string[] | undefined,
): MenuPageData {
  if (process.env.NODE_ENV === "production" || !isPreviewFlagEnabled(localeQa)) return data;

  const copyByLocale: Record<SupportedLocale, {
    siteName: string;
    description: string;
    footer: string;
    category: string;
    itemName: string;
    itemSecondary: string;
    itemDescription: string;
  }> = {
    ko: {
      siteName: "계절의 향을 담은 로스터리",
      description: "정성스럽게 내린 커피와 제철 재료로 만든 디저트를 편안한 공간에서 소개합니다.",
      footer: "포장 가능 · 알레르기 정보는 직원에게 문의해주세요.",
      category: "계절 한정 시그니처 메뉴",
      itemName: "제주 말차와 바닐라 크림 라떼",
      itemSecondary: "JEJU MATCHA VANILLA CREAM LATTE",
      itemDescription: "진한 제주 말차와 부드러운 바닐라 크림을 층층이 담은 시즌 음료",
    },
    en: {
      siteName: "Seasonal Roastery House",
      description: "Thoughtfully roasted coffee and seasonal desserts are served in a calm neighborhood space.",
      footer: "Takeout available · Ask our team about allergy information.",
      category: "SEASONAL SIGNATURE COLLECTION",
      itemName: "Jeju Matcha Vanilla Cream Latte",
      itemSecondary: "JEJU MATCHA VANILLA CREAM LATTE",
      itemDescription: "Deep Jeju matcha layered with silky vanilla cream for a balanced seasonal drink.",
    },
    zh: {
      siteName: "四季精品烘焙咖啡馆",
      description: "我们在舒适的社区空间里提供精心烘焙的咖啡和使用时令食材制作的甜点。",
      footer: "支持外带 · 过敏原信息请咨询工作人员。",
      category: "季节限定招牌饮品系列",
      itemName: "济州抹茶香草奶油拿铁",
      itemSecondary: "JEJU MATCHA VANILLA CREAM LATTE",
      itemDescription: "浓郁济州抹茶与柔滑香草奶油层层融合的季节限定饮品。",
    },
    ja: {
      siteName: "季節を楽しむロースタリー",
      description: "丁寧に焙煎したコーヒーと旬の素材を使ったデザートを、落ち着いた空間で提供します。",
      footer: "テイクアウト可 · アレルギー情報はスタッフまで。",
      category: "季節限定シグネチャーメニュー",
      itemName: "済州抹茶バニラクリームラテ",
      itemSecondary: "JEJU MATCHA VANILLA CREAM LATTE",
      itemDescription: "濃厚な済州抹茶となめらかなバニラクリームを重ねた季節限定ドリンクです。",
    },
  };
  const copy = copyByLocale[data.locale];
  const limits = getTemplateContentLimits(data.menuSite.template_key, data.menuSite.settings);
  const firstCategoryId = data.categories.find((category) => category.visible !== false)?.id ?? null;
  const firstItemId = data.items.find((item) => item.visible !== false)?.id ?? null;
  const settings = data.menuSite.settings && typeof data.menuSite.settings === "object" && !Array.isArray(data.menuSite.settings)
    ? { ...data.menuSite.settings }
    : {};
  settings.footer_notice_1 = toExactPreviewLength(copy.footer, limits.footerNotice, " · QA");

  return {
    ...data,
    menuSite: {
      ...data.menuSite,
      name: toExactPreviewLength(copy.siteName, limits.restaurantName, " QA"),
      business_name: toExactPreviewLength(copy.siteName, limits.restaurantName, " QA"),
      restaurant_name: toExactPreviewLength(copy.siteName, limits.restaurantName, " QA"),
      brand_description: toExactPreviewLength(copy.description, limits.brandDescription, " QA"),
      settings: settings as MenuPageData["menuSite"]["settings"],
    },
    categories: data.categories.map((category) => category.id === firstCategoryId ? { ...category, name: copy.category } : category),
    items: data.items.map((item) => item.id === firstItemId ? {
      ...item,
      name: copy.itemName,
      set_name: copy.itemSecondary,
      description: copy.itemDescription,
    } : item),
  };
}

function applyActiveTemplateFeatureQaFixture(
  data: MenuPageData,
  featureQa: string | string[] | undefined,
): MenuPageData {
  if (process.env.NODE_ENV === "production" || !isPreviewFlagEnabled(featureQa)) return data;

  const templateKey = data.menuSite.template_key;
  const capabilities = getTemplateCapabilities(templateKey);
  const firstPage = sortMenuPages(data.pages.filter((page) => page.visible !== false))[0] ?? null;
  const visibleItems = [...data.items]
    .filter((item) => item.visible !== false)
    .sort((left, right) => left.sort_order - right.sort_order || left.name.localeCompare(right.name, "ko"));
  const featureItemsByCategory = data.categories
    .filter((category) => category.visible !== false)
    .map((category) => visibleItems.filter((item) => item.category_id === category.id));
  const primaryItems = featureItemsByCategory.flatMap((items) => items[0] ? [items[0]] : []);
  const soldOutItems = featureItemsByCategory.flatMap((items) => items[1] ? [items[1]] : []);
  const timeSaleItems = featureItemsByCategory.flatMap((items) => items[2] ? [items[2]] : items[0] ? [items[0]] : []);
  const primaryItemIds = new Set(primaryItems.map((item) => item.id));
  const soldOutItemIds = new Set(soldOutItems.map((item) => item.id));
  const timeSaleItemIds = new Set(timeSaleItems.map((item) => item.id));
  const featureImageUrl = "/menu-templates/cafe_design_a/malcha.jpg";
  const supportsTimeSale = (
    isDisplayMenuTemplate(templateKey) ||
    templateKey === "cafe_design_a" ||
    templateKey === "cafe_mocha_forest_a" ||
    templateKey === "cafe_sunday_line_a" ||
    templateKey === "cafe_van_gogh_a" || templateKey === "restaurant_aonami_a" || templateKey === "restaurant_hanago_a" || templateKey === "fast_food_pauls_burger_a" || templateKey === "restaurant_gnq_a" || templateKey === "restaurant_toriclub_a" || templateKey === "restaurant_aged_hanwoo_a" ||
    templateKey === "cafe_round_focus_a" ||
    templateKey === "fast_food_loop_bagel_a" ||
    templateKey === "cafe_brew_chapter_a"
  );
  const items = data.items.map((item) => {
    if (primaryItemIds.has(item.id)) {
      return {
        ...item,
        badge: capabilities.itemBadges ? "FEATURE QA" : item.badge,
        badge_label: capabilities.itemBadges ? "FEATURE QA" : item.badge_label,
        image_url: capabilities.menuItemImages ? featureImageUrl : item.image_url,
        is_best: capabilities.itemBadges ? true : item.is_best,
        recommended: capabilities.itemBadges ? true : item.recommended,
      };
    }
    if (soldOutItemIds.has(item.id)) {
      return { ...item, is_sold_out: true };
    }
    return item;
  });
  const priceOptions = capabilities.priceOptions && primaryItems.length > 0
    ? [
        ...data.priceOptions.filter((option) => (
          !primaryItemIds.has(option.menu_item_id) &&
          !(isDisplayMenuTemplate(templateKey) && timeSaleItemIds.has(option.menu_item_id))
        )),
        ...primaryItems.flatMap((item) => [
          { id: `${item.id}-feature-qa-option-1`, menu_item_id: item.id, label: "HOT", price: 5500, price_label: "5.5", visible: true, sort_order: 1 },
          { id: `${item.id}-feature-qa-option-2`, menu_item_id: item.id, label: "ICE", price: 6000, price_label: "6.0", visible: true, sort_order: 2 },
          { id: `${item.id}-feature-qa-option-3`, menu_item_id: item.id, label: "LARGE", price: 6800, price_label: "6.8", visible: true, sort_order: 3 },
        ]),
      ]
    : data.priceOptions;
  const timeSales: MenuPageData["timeSales"] = supportsTimeSale && timeSaleItems.length > 0
    ? [{
        id: `${data.menuSite.id}-feature-qa-time-sale`,
        name: "FEATURE QA SALE",
        scheduleType: "once" as const,
        startsAt: new Date(data.initialNowMs - 60 * 60 * 1000).toISOString(),
        endsAt: new Date(data.initialNowMs + 6 * 60 * 60 * 1000).toISOString(),
        dailyStartTime: null,
        dailyEndTime: null,
        timezone: TIME_SALE_TIMEZONE,
        timeDisplayMode: isDisplayMenuTemplate(templateKey) ? "message_and_countdown" : DEFAULT_TIME_SALE_DISPLAY_MODE,
        displayText: "출시 기능 확인 세일",
        badgeText: "QA SALE",
        badgeBackgroundColor: DEFAULT_TIME_SALE_BADGE_BACKGROUND_COLOR,
        items: timeSaleItems.map((item, index) => ({
          id: `${data.menuSite.id}-feature-qa-time-sale-item-${index}`,
          menuItemId: item.id,
          priceColumnId: null,
          salePrice: 3900,
          salePriceLabel: "3.9",
          visible: true,
        })),
      }]
    : data.timeSales;
  const widgets: MenuPageData["widgets"] = capabilities.menuWidgets.enabled && firstPage
    ? [
        {
          id: `${data.menuSite.id}-feature-qa-widget-image`,
          menuSiteId: data.menuSite.id,
          menuPageId: firstPage.id,
          type: "image",
          title: null,
          description: null,
          imageUrl: featureImageUrl,
          imagePath: null,
          sortOrder: 0,
          visible: true,
          settings: { schemaVersion: MENU_WIDGET_SETTINGS_VERSION, aspectRatio: "4:3", objectFit: "cover", objectPosition: "center", placement: "flow", altText: "말차 음료" },
        },
        {
          id: `${data.menuSite.id}-feature-qa-widget-text`,
          menuSiteId: data.menuSite.id,
          menuPageId: firstPage.id,
          type: "text",
          title: "오늘의 안내",
          description: "원두와 디저트, 포장 가능 시간을 한눈에 확인하세요.",
          imageUrl: null,
          imagePath: null,
          sortOrder: 1,
          visible: true,
          settings: { schemaVersion: MENU_WIDGET_SETTINGS_VERSION, textAlign: "center", placement: "flow" },
        },
        {
          id: `${data.menuSite.id}-feature-qa-widget-image-text`,
          menuSiteId: data.menuSite.id,
          menuPageId: firstPage.id,
          type: "image_text",
          title: "SEASONAL PICK",
          description: "제철 재료로 완성한 시즌 메뉴를 소개합니다.",
          imageUrl: featureImageUrl,
          imagePath: null,
          sortOrder: 2,
          visible: true,
          settings: { schemaVersion: MENU_WIDGET_SETTINGS_VERSION, aspectRatio: "4:3", objectFit: "cover", objectPosition: "center", textAlign: "left", placement: "flow", altText: "시즌 메뉴" },
        },
      ]
    : data.widgets;

  return {
    ...data,
    items,
    priceOptions,
    timeSales,
    nextTimeSaleStartAt: null,
    widgets,
  };
}

/** Small isolated fixtures: do not add widgets or alter saved/starter menu data. */
function applyMenuPriceAlignmentQaFixture(data: MenuPageData, value: string | string[] | undefined): MenuPageData {
  const qaCase = Array.isArray(value) ? value[0] : value;
  if (process.env.NODE_ENV === "production" || !usesOnePageProportionPolicy(data.menuSite.template_key)) return data;
  if (qaCase !== "copy" && qaCase !== "options") return data;
  const category = data.categories.find((entry) => entry.visible !== false);
  if (!category) return data;
  const categoryItems = data.items.filter((item) => item.category_id === category.id && item.visible !== false);
  const columns = ["HOT", "ICE", "LARGE"].map((label, index) => ({
    id: `${category.id}-price-alignment-${index}`, categoryId: category.id,
    key: label.toLowerCase(), label, visible: true, sortOrder: index,
  }));
  return {
    ...data,
    categories: qaCase === "options" ? data.categories.map((entry) => entry.id === category.id ? { ...entry, priceColumns: columns } : entry) : data.categories,
    priceOptions: data.priceOptions.filter((option) => !categoryItems.some((item) => item.id === option.menu_item_id)),
    items: data.items.map((item) => {
      const index = categoryItems.findIndex((entry) => entry.id === item.id);
      if (index < 0) return item;
      if (qaCase === "options") return {
        ...item,
        priceColumnValues: columns.map((column, columnIndex) => ({
          id: `${item.id}-${column.id}`, priceColumnId: column.id,
          price: 5500 + columnIndex * 500, priceLabel: null, visible: true,
        })),
      };
      if (index > 3) return item;
      const isImageCase = index === Math.min(3, categoryItems.length - 1);
      return {
        ...item,
        name: isImageCase ? "카라멜 크림 시그니처 커피" : item.name,
        set_name: index >= 2 ? "SIGNATURE CREAM COFFEE" : null,
        description: index === 1 || isImageCase ? "부드러운 크림과 고소한 커피의 풍미를 천천히 즐겨 보세요." : null,
        image_url: isImageCase && getTemplateCapabilities(data.menuSite.template_key).menuItemImages ? "/menu-templates/cafe_design_a/malcha.jpg" : null,
        badge: isImageCase ? "SPECIAL SELECTION" : null,
        badge_label: isImageCase ? "SPECIAL SELECTION" : null,
        is_best: false, recommended: false,
      };
    }),
  };
}

/** Local-only visibility/boundary regression cases. Never change starter/saved data. */
function applyOnePageRhythmQaFixture(data: MenuPageData, value: string | string[] | undefined): MenuPageData {
  const qaCase = Array.isArray(value) ? value[0] : value;
  if (process.env.NODE_ENV === "production" || !usesOnePageProportionPolicy(data.menuSite.template_key)) return data;
  if (data.menuSite.template_key === "restaurant_onue_a" && (qaCase === "panel-single" || qaCase === "panel-two")) {
    const categories = data.categories.slice(0, qaCase === "panel-single" ? 1 : 2);
    const items = data.items.filter(item => categories.some(category => category.id === item.category_id)).slice(0, qaCase === "panel-single" ? 1 : 6);
    const pageSettings = { ...data.pageSettings, menu_cover_enabled: qaCase !== "panel-single" };
    return { ...data, categories, items, pageSettings, timeSales: [], nextTimeSaleStartAt: null };
  }
  if (qaCase === "featured-role-match") {
    const item = data.items.find((entry) => entry.visible !== false);
    if (!item) return data;
    const imageUrl = "/menu-templates/cafe_design_a/malcha.jpg";
    const pageSettings = { ...data.pageSettings, menu_cover_enabled: true, menu_cover_visible_pc: true, menu_cover_visible_tablet: true, menu_cover_visible_mobile: true, featured_item_enabled: true, featured_item_id: item.id };
    return {
      ...data,
      menuSite: { ...data.menuSite, cover_image_url: imageUrl, page_settings: pageSettings },
      pageSettings,
      items: data.items.map((entry) => entry.id === item.id ? { ...entry, badge: "ROLE QA", badge_label: "ROLE QA", is_sold_out: false } : entry),
      featuredSlides: [{ id: "featured-role-qa", imageUrl, featuredItemId: item.id, sortOrder: 0 }],
      timeSales: [], nextTimeSaleStartAt: null,
    };
  }
  if (qaCase === "adaptive-sparse" || qaCase === "adaptive-dense") {
    const source = qaCase === "adaptive-sparse"
      ? data.categories.flatMap((category) => data.items.filter((item) => item.category_id === category.id).slice(0, 1))
      : data.items;
    const items = qaCase === "adaptive-sparse" ? source : Array.from({ length: 4 }, (_, repeat) => source.map((item) => ({
      ...item, id: `${item.id}-dense-${repeat}`, sort_order: (item.sort_order ?? 0) + repeat * 100,
    }))).flat();
    return { ...data, items, timeSales: [], nextTimeSaleStartAt: null, traits: [] };
  }
  if (["reference-full", "reference-two", "reference-one"].includes(qaCase ?? "")) {
    return { ...data, items: data.items.map((item) => ({ ...item,
      set_name: qaCase === "reference-full" ? "HOUSE BLEND" : null,
      description: qaCase === "reference-one" ? null : "고소한 풍미.",
      badge: null, badge_label: null, is_best: false, recommended: false, origin_info: null,
    })), traits: [], timeSales: [], nextTimeSaleStartAt: null };
  }
  if (qaCase === "cover") return { ...data, pageSettings: { ...data.pageSettings, menu_cover_enabled: true, menu_cover_visible_mobile: true } };
  if (qaCase?.startsWith("brand-")) {
    const titles: Record<string, string> = { "brand-short": "DODO", "brand-long": "ESPRESSO BASEBASE", "brand-three": "SUNDAY ROASTERS COFFEE HOUSE", "brand-cjk": "서울숲에서마시는따뜻한커피", "brand-unbroken": "ABCDEFGHIJKLMNOPQRSTUVWXYZ".repeat(3), "brand-extreme": "가".repeat(80), "brand-oversized": "가".repeat(500) };
    const settings = data.menuSite.settings && typeof data.menuSite.settings === "object" && !Array.isArray(data.menuSite.settings) ? data.menuSite.settings : {};
    const rawSettings = data.pageSettings as unknown as Record<string, unknown>;
    const design = rawSettings.design && typeof rawSettings.design === "object" && !Array.isArray(rawSettings.design) ? rawSettings.design : {};
    const pageSettings = qaCase === "brand-font-outfit" ? { ...data.pageSettings, design: { ...design, englishFont: "outfit" } } as MenuPageData["pageSettings"] : data.pageSettings;
    return { ...data, pageSettings, menuSite: { ...data.menuSite, page_settings: pageSettings, restaurant_name: titles[qaCase] ?? "DODO", logo_url: qaCase === "brand-logo" ? "/placeholders/starter/logo.svg" : null, settings: { ...settings, logo_replaces_name: qaCase === "brand-logo" } } };
  }
  if (qaCase !== "copy" && qaCase !== "no-cover" && qaCase !== "copy-no-cover") return data;
  const pageSettings = qaCase.includes("no-cover") ? { ...data.pageSettings, menu_cover_enabled: false } : data.pageSettings;
  if (qaCase === "no-cover") return { ...data, pageSettings };
  const category = data.categories.find((entry) => entry.visible !== false);
  const sample = data.items.find((item) => item.category_id === category?.id && item.visible !== false);
  if (!category || !sample) return { ...data, pageSettings };
  const originalItems = data.items.filter((item) => item.category_id === category.id && item.visible !== false);
  const fixtureItems = Array.from({ length: 4 }, (_, index) => ({
    ...(originalItems[index] ?? sample),
    id: originalItems[index]?.id ?? `${category.id}-rhythm-${index}`,
    sort_order: index,
    name: `메뉴 ${index + 1}`,
    set_name: index === 0 || index === 3 ? "SAMPLE MENU" : null,
    description: index === 0 || index === 2 ? "간격 확인을 위한 메뉴 설명입니다." : null,
    image_url: null, image_path: null,
    badge: null, badge_label: null, is_best: false, recommended: false,
    origin_info: null,
  }));
  return { ...data, pageSettings, items: [...fixtureItems, ...data.items.filter((item) => item.category_id !== category.id)], traits: [], timeSales: [], nextTimeSaleStartAt: null };
}

function getOrderCallQaConfig(
  value: string | string[] | undefined,
  storeName: string,
  templateKey: string,
): OrderCallEntryConfig | undefined {
  if (process.env.NODE_ENV === "production") return undefined;

  const qaCase = Array.isArray(value) ? value[0] : value;
  if (!getDiningTemplateFeatures(templateKey).smartCall) return undefined;
  if (!qaCase || !["active", "call", "no-session"].includes(qaCase)) return undefined;

  const hasValidTableSession = qaCase !== "no-session";
  return {
    mode: hasValidTableSession ? "active" : "preview",
    orderEnabled: false,
    callEnabled: true,
    hasValidTableSession,
    orderingOpen: false,
    languageSlotEnabled: true,
    storeName,
    tableLabel: hasValidTableSession ? "TABLE 3" : undefined,
    cartCount: 0,
    menuSiteId: hasValidTableSession ? "11111111-1111-4111-8111-111111111111" : undefined,
    orderCatalog: [],
    previewOnly: true,
  };
}

function applyBrewChapterCoverImageQaFixture(
  data: MenuPageData,
  templateKey: string,
  brewCoverPageQa: string | string[] | undefined,
  brewCoverImageQa: string | string[] | undefined
): MenuPageData {
  if (templateKey !== "cafe_brew_chapter_a") return data;
  const rawCoverPageValue = Array.isArray(brewCoverPageQa) ? brewCoverPageQa[0] : brewCoverPageQa;
  const rawCoverImageValue = Array.isArray(brewCoverImageQa) ? brewCoverImageQa[0] : brewCoverImageQa;
  if (rawCoverPageValue !== "off" && rawCoverImageValue !== "none") return data;

  const pageSettings = data.pageSettings && typeof data.pageSettings === "object" && !Array.isArray(data.pageSettings)
    ? { ...data.pageSettings as Record<string, unknown> }
    : {};
  const nextPageSettings = {
    ...pageSettings,
    ...(rawCoverPageValue === "off" ? { menu_cover_enabled: false } : {}),
    ...(rawCoverImageValue === "none" ? { cover_image_visible: false } : {}),
  } as MenuPageData["pageSettings"];

  return {
    ...data,
    pageSettings: nextPageSettings,
    menuSite: {
      ...data.menuSite,
      page_settings: nextPageSettings as MenuPageData["menuSite"]["page_settings"],
    },
  };
}

function isPreviewFlagEnabled(value: string | string[] | undefined) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  return rawValue === "1" || rawValue === "true" || rawValue === "yes";
}

function isMultiPagePresentationPreview(value: string | string[] | undefined) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  return rawValue === "multi" || rawValue === "multi-page";
}

function normalizeSundayLineCopyQaCase(value: string | string[] | undefined) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  return rawValue === "long" || rawValue === "stress" || rawValue === "globalMax" ? rawValue : null;
}

function normalizeSundayLineCopyQaLocale(value: string | string[] | undefined) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  return rawValue === "en" || rawValue === "zh" || rawValue === "ja" ? rawValue : "ko";
}

function normalizeContentQaCase(value: string | string[] | undefined) {
  const rawValue = Array.isArray(value) ? value[0] : value;
  return rawValue === "dense" ? rawValue : null;
}

function toExactPreviewLength(value: string, maxLength: number, filler = " 안내") {
  if (value.length >= maxLength) return value.slice(0, maxLength);

  let nextValue = value;
  while (nextValue.length < maxLength) {
    nextValue += filler;
  }

  return nextValue.slice(0, maxLength);
}

function applyCafeDenseContentQaFixture(
  data: MenuPageData,
  contentQa: string | string[] | undefined
): MenuPageData {
  if (process.env.NODE_ENV === "production") return data;
  if (normalizeContentQaCase(contentQa) !== "dense") return data;

  // Development-only stress data: do not modify Loop Bagel's saved starter.
  if (data.menuSite.template_key === "fast_food_loop_bagel_a") {
    const extraItems = data.items.filter((item) => item.visible !== false).map((item) => ({
      ...item,
      id: `${item.id}-spacing-qa`,
      name: `${item.name} 스페셜`,
      sort_order: item.sort_order + data.items.length,
    }));
    const firstItemId = data.items.find((item) => item.visible !== false)?.id;
    return {
      ...data,
      items: [...data.items, ...extraItems].map((item) => item.id === firstItemId ? {
        ...item,
        name: "스모크 베이컨 체더 크림치즈 베이글",
        set_name: "SMOKED BACON CHEDDAR CREAM CHEESE BAGEL",
        description: "고소한 체더 치즈와 부드러운 크림치즈, 훈연 베이컨을 더해 매장에서 매일 정성껏 구워내는 베이글",
        badge: "루프 한정 메뉴",
        badge_label: "루프 한정 메뉴",
      } : item),
      priceOptions: [
        ...data.priceOptions,
        ...data.priceOptions.map((option) => ({
          ...option,
          id: `${option.id}-spacing-qa`,
          menu_item_id: `${option.menu_item_id}-spacing-qa`,
        })),
      ],
    };
  }
  if (data.menuSite.template_key !== "cafe_design_a" && data.menuSite.template_key !== "cafe_sunday_line_a") return data;

  const page = sortMenuPages(data.pages.filter((candidate) => candidate.visible !== false))[0] ?? data.pages[0];
  if (!page) return data;

  const now = new Date(data.initialNowMs).toISOString();
  type DensePreviewItemSeed = {
    name: string;
    setName: string;
    description: string;
    price: number;
    priceLabel: string;
    badge?: string;
    imageUrl?: string;
    portionLabel?: string;
    recommended?: boolean;
    salePrice?: number;
    salePriceLabel?: string;
    priceOptions?: { label: string; price: number; priceLabel: string }[];
  };
  const categorySeeds: { name: string; items: DensePreviewItemSeed[] }[] = [
    {
      name: "HOUSE SPECIALS",
      items: [
        { name: "라운드 크림 커피", setName: "ROUND CREAM COFFEE", description: "부드러운 크림과 고소한 에스프레소의 시그니처 커피", price: 6500, priceLabel: "6.5", badge: "SIGNATURE", imageUrl: "/menu-templates/cafe_design_a/nutty-cream.jpeg", recommended: true },
        { name: "브라운 슈가 플랫화이트", setName: "BROWN SUGAR FLAT WHITE", description: "브라운 슈가의 은은한 단맛을 담은 플랫화이트", price: 6200, priceLabel: "6.2", badge: "BEST" },
        { name: "오렌지 크림 콜드브루", setName: "ORANGE CREAM COLDBREW", description: "오렌지 향과 부드러운 크림을 더한 콜드브루", price: 6800, priceLabel: "6.8", badge: "NEW" },
      ],
    },
    {
      name: "ESPRESSO",
      items: [
        { name: "에스프레소", setName: "ESPRESSO", description: "진한 향과 깔끔한 단맛", price: 3500, priceLabel: "3.5" },
        { name: "아메리카노", setName: "AMERICANO", description: "견과류의 고소함과 균형 잡힌 끝맛", price: 4500, priceLabel: "4.5", salePrice: 3900, salePriceLabel: "3.9", badge: "모닝딜" },
        { name: "카푸치노", setName: "CAPPUCCINO", description: "풍성한 우유 거품과 진한 에스프레소", price: 5500, priceLabel: "5.5" },
      ],
    },
    {
      name: "MILK & CREAM",
      items: [
        { name: "카페 라떼", setName: "CAFE LATTE", description: "에스프레소와 부드러운 우유의 조화", price: 5500, priceLabel: "5.5", priceOptions: [{ label: "HOT", price: 5500, priceLabel: "5.5" }, { label: "ICE", price: 6000, priceLabel: "6.0" }] },
        { name: "바닐라 빈 밀크", setName: "VANILLA BEAN MILK", description: "바닐라 빈과 우유를 담은 달콤한 음료", price: 6000, priceLabel: "6.0", badge: "NEW" },
        { name: "말차 오트 밀크", setName: "MATCHA OAT MILK", description: "제주 말차와 고소한 오트 밀크의 조화", price: 6200, priceLabel: "6.2", imageUrl: "/menu-templates/cafe_design_a/malcha.jpg" },
      ],
    },
    {
      name: "TEA & ADE",
      items: [
        { name: "시트러스 민트 에이드", setName: "CITRUS MINT ADE", description: "감귤과 민트 향이 산뜻한 에이드", price: 6200, priceLabel: "6.2", portionLabel: "ICE ONLY" },
        { name: "얼그레이 피치 티", setName: "EARL GREY PEACH TEA", description: "얼그레이 향과 복숭아의 은은한 단맛", price: 5800, priceLabel: "5.8" },
      ],
    },
    {
      name: "BAKE",
      items: [
        { name: "무화과 버터 스콘", setName: "FIG BUTTER SCONE", description: "무화과와 발효 버터를 넣어 구운 스콘", price: 4800, priceLabel: "4.8" },
        { name: "레몬 마들렌", setName: "LEMON MADELEINE", description: "레몬 향을 담아 촉촉하게 구운 마들렌", price: 3800, priceLabel: "3.8" },
      ],
    },
  ];
  const siteId = data.menuSite.id;
  const categories: MenuPageData["categories"] = [];
  const items: MenuPageData["items"] = [];
  const priceOptions: MenuPageData["priceOptions"] = [];
  let morningDealItemId: string | null = null;

  categorySeeds.forEach((categorySeed, categoryIndex) => {
    const categoryId = `${siteId}-dense-category-${categoryIndex}`;
    categories.push({
      id: categoryId,
      menu_page_id: page.id,
      name: categorySeed.name,
      description: null,
      description_visible: false,
      sort_order: categoryIndex + 1,
      visible: true,
      priceColumns: [],
    });

    categorySeed.items.forEach((itemSeed, itemIndex) => {
      const itemId = `${categoryId}-item-${itemIndex}`;
      if (itemSeed.salePrice) morningDealItemId = itemId;
      items.push({
        id: itemId,
        category_id: categoryId,
        name: itemSeed.name,
        set_name: itemSeed.setName,
        description: itemSeed.description,
        price: itemSeed.price,
        price_label: itemSeed.priceLabel,
        priceNote: null,
        price_visible: true,
        portion_label: itemSeed.portionLabel ?? null,
        portion_visible: Boolean(itemSeed.portionLabel),
        image_url: itemSeed.imageUrl ?? null,
        badge: itemSeed.badge ?? null,
        badge_label: itemSeed.badge ?? null,
        badge_type: null,
        recommended: itemSeed.recommended ?? false,
        origin_info: null,
        is_best: itemSeed.recommended ?? false,
        is_sold_out: false,
        traits_visible: true,
        visible: true,
        sort_order: itemIndex + 1,
        priceColumnValues: [],
      });

      itemSeed.priceOptions?.forEach((option, optionIndex) => {
        priceOptions.push({
          id: `${itemId}-price-option-${optionIndex}`,
          menu_item_id: itemId,
          label: option.label,
          price: option.price,
          price_label: option.priceLabel,
          visible: true,
          sort_order: optionIndex + 1,
        });
      });
    });
  });

  const timeSales: MenuPageData["timeSales"] = morningDealItemId
    ? [{
        id: `${siteId}-dense-time-sale-0`,
        name: "모닝딜",
        scheduleType: "daily_window",
        startsAt: now,
        endsAt: new Date(data.initialNowMs + 30 * 24 * 60 * 60 * 1000).toISOString(),
        dailyStartTime: "08:00",
        dailyEndTime: "10:00",
        timezone: TIME_SALE_TIMEZONE,
        timeDisplayMode: DEFAULT_TIME_SALE_DISPLAY_MODE,
        displayText: "매일 오전 8시부터 10시까지",
        badgeText: "모닝딜",
        badgeBackgroundColor: DEFAULT_TIME_SALE_BADGE_BACKGROUND_COLOR,
        items: [{
          id: `${siteId}-dense-time-sale-0-item-0`,
          menuItemId: morningDealItemId,
          priceColumnId: null,
          salePrice: 3900,
          salePriceLabel: "3.9",
          visible: true,
        }],
      }]
    : [];

  return {
    ...data,
    categories,
    items,
    priceOptions,
    timeSales,
    nextTimeSaleStartAt: null,
  };
}

function applySundayLineCopyQaFixture(
  data: MenuPageData,
  copyQa: string | string[] | undefined,
  lang: string | string[] | undefined
): MenuPageData {
  if (process.env.NODE_ENV === "production") return data;
  if (data.menuSite.template_key !== "cafe_sunday_line_a") return data;

  const copyQaCase = normalizeSundayLineCopyQaCase(copyQa);
  if (!copyQaCase) return data;

  const locale = normalizeSundayLineCopyQaLocale(lang);
  const isStress = copyQaCase === "stress";
  const isGlobalMax = copyQaCase === "globalMax";
  const contentLimits = isGlobalMax ? DEFAULT_TEMPLATE_CONTENT_LIMITS : getTemplateContentLimits(data.menuSite.template_key, data.menuSite.settings);
  const settings = data.menuSite.settings && typeof data.menuSite.settings === "object" && !Array.isArray(data.menuSite.settings)
    ? { ...data.menuSite.settings }
    : {};
  const longCopyByLocale = {
    ko: {
      restaurantName: "Mello Crema.",
      brandDescription: "좋은 원두와 담백한 디저트를 천천히 즐기는 동네 로스터리의 메뉴판 안내입니다. 여유로운 매장 분위기를 함께 안내합니다.",
      footerNotice1: "Wi-Fi · MELLO_CREMA_GUEST · Password 2026",
      footerNotice2: "Instagram · @mello.crema · 매일 새 소식",
      footerNotice3: "반려동물은 야외 좌석만 이용 가능하며 포장 주문도 가능합니다.",
    },
    en: {
      restaurantName: "Mello Crema",
      brandDescription: "Carefully roasted coffee and simple desserts are prepared for neighbors who enjoy an easy, unhurried rhythm.",
      footerNotice1: "Wi-Fi MELLO_CREMA_GUEST · Password 2026",
      footerNotice2: "Instagram @mello.crema",
      footerNotice3: "Takeout available · Patio pet seating",
    },
    zh: {
      restaurantName: "欢迎来到 Mello Crema",
      brandDescription: "每日准备烘焙咖啡和朴素甜点，为附近客人提供轻松舒适的菜单说明和温暖的店铺体验。",
      footerNotice1: "Wi-Fi MELLO_CREMA_GUEST · 密码 2026",
      footerNotice2: "Instagram @mello.crema",
      footerNotice3: "可外带 · 宠物可使用户外座位说明",
    },
    ja: {
      restaurantName: "メロクレマ本店",
      brandDescription: "丁寧に焙煎したコーヒーと素朴なデザートを用意し、ゆっくり過ごせる店内のメニューを案内します。",
      footerNotice1: "Wi-Fi MELLO_CREMA_GUEST · Password 2026",
      footerNotice2: "Instagram @mello.crema",
      footerNotice3: "テイクアウト可 · ペットは屋外席のみ",
    },
  } as const;
  const longCopy = longCopyByLocale[locale];
  const fillerByLocale = {
    ko: " 안내",
    en: " Info",
    zh: "说明",
    ja: "案内",
  } as const;
  const filler = fillerByLocale[locale];

  const restaurantName = isStress
    ? toExactPreviewLength("MELLOCREMANEIGHBORHOODCAFE2026", contentLimits.restaurantName)
    : toExactPreviewLength(longCopy.restaurantName, contentLimits.restaurantName, filler);
  const brandDescription = isStress
    ? toExactPreviewLength("MELLOCREMACOFFEEDESSERTNEIGHBORHOODPAPERMENUDAILYBREWINGGUIDE", contentLimits.brandDescription)
    : toExactPreviewLength(longCopy.brandDescription, contentLimits.brandDescription, filler);
  const footerNotice1 = isStress
    ? toExactPreviewLength("WiFiSSID_MELLOCREMA_GUEST_NETWORK_2026_PASSWORD", contentLimits.footerNotice)
    : toExactPreviewLength(longCopy.footerNotice1, contentLimits.footerNotice, filler);
  const footerNotice2 = isStress
    ? toExactPreviewLength("Instagram @mello.crema.official.account.2026", contentLimits.footerNotice)
    : toExactPreviewLength(longCopy.footerNotice2, contentLimits.footerNotice, filler);
  const footerNotice3 = isStress
    ? toExactPreviewLength("TAKEOUTPETFRIENDLYPATIOSEATINGMELLOCREMANOTICE", contentLimits.footerNotice)
    : toExactPreviewLength(longCopy.footerNotice3, contentLimits.footerNotice, filler);

  settings.footer_notice_1 = footerNotice1;
  settings.footer_notice_2 = footerNotice2;
  settings.footer_notice_3 = footerNotice3;

  return {
    ...data,
    menuSite: {
      ...data.menuSite,
      name: restaurantName,
      business_name: restaurantName,
      restaurant_name: restaurantName,
      brand_description: brandDescription,
      settings: settings as MenuPageData["menuSite"]["settings"],
    },
  };
}

function applyRoundFocusFeaturedFixture(
  data: MenuPageData,
  featured: string | string[] | undefined
): MenuPageData {
  if (process.env.NODE_ENV === "production") return data;
  if (data.menuSite.template_key !== "cafe_round_focus_a") return data;

  const featuredValue = Array.isArray(featured) ? featured[0] : featured;
  if (featuredValue !== "off") return data;

  const pageSettings = {
    ...data.pageSettings,
    menu_cover_enabled: false,
    featured_item_enabled: false,
    featured_item_id: null,
    featured_slides: [],
  };

  return {
    ...data,
    menuSite: {
      ...data.menuSite,
      cover_image_url: null,
      page_settings: pageSettings,
    },
    pageSettings,
    featuredSlides: [],
  };
}

function applyCafeAMultiPagePreviewFixture(data: MenuPageData, pagePresentation: string | string[] | undefined): MenuPageData {
  if (data.menuSite.template_key !== "cafe_design_a" || !isMultiPagePresentationPreview(pagePresentation)) return data;

  const basePage = sortMenuPages(data.pages.filter((page) => page.visible !== false))[0];
  if (!basePage) return data;

  const now = basePage.created_at || new Date(data.initialNowMs).toISOString();
  const pages: MenuPageData["pages"] = [
    { ...basePage, id: `${data.menuSite.id}-multi-page-1`, title: "추천 메뉴", sort_order: 0, visible: true, created_at: now },
    { ...basePage, id: `${data.menuSite.id}-multi-page-2`, title: "음료 메뉴", sort_order: 1, visible: true, created_at: now },
    { ...basePage, id: `${data.menuSite.id}-multi-page-3`, title: "베이커리 안내", sort_order: 2, visible: true, created_at: now },
    { ...basePage, id: `${data.menuSite.id}-multi-page-hidden`, title: "숨김 페이지", sort_order: 3, visible: false, created_at: now },
  ];
  const visibleCategories = [...data.categories]
    .filter((category) => category.visible !== false)
    .sort((left, right) => left.sort_order - right.sort_order || left.name.localeCompare(right.name, "ko"));
  const pageIdByCategoryId = new Map<string, string>();

  visibleCategories.forEach((category, categoryIndex) => {
    const pageIndex = categoryIndex === 0 ? 0 : categoryIndex <= 2 ? 1 : 2;
    pageIdByCategoryId.set(category.id, pages[pageIndex]?.id ?? pages[0].id);
  });

  const categories = data.categories.map((category) => ({
    ...category,
    menu_page_id: pageIdByCategoryId.get(category.id) ?? pages[3].id,
    sort_order: visibleCategories.findIndex((candidate) => candidate.id === category.id) + 1,
  }));
  const page3Widget = {
    id: `${data.menuSite.id}-multi-page-widget-1`,
    menuSiteId: data.menuSite.id,
    menuPageId: pages[2].id,
    type: "text" as const,
    title: "오늘의 안내",
    description: "베이커리 메뉴는 한정 수량으로 준비됩니다.",
    imageUrl: null,
    imagePath: null,
    sortOrder: 0,
    visible: true,
    settings: {
      schemaVersion: MENU_WIDGET_SETTINGS_VERSION,
      textAlign: "left" as const,
      placement: "flow" as const,
    },
  } satisfies NonNullable<MenuPageData["widgets"]>[number];

  return {
    ...data,
    pages,
    categories,
    widgets: [...(data.widgets ?? []), page3Widget],
  };
}

function applyCafeAFooterStressData(data: MenuPageData, footerStress: string | string[] | undefined): MenuPageData {
  if (data.menuSite.template_key !== "cafe_design_a" || !isPreviewFlagEnabled(footerStress)) return data;

  const stressItems = [
    { categoryName: "SIGNATURE COFFEE", name: "헤이즐넛 크림 모카", set_name: "HAZELNUT CREAM MOCHA", price: 6200, price_label: "6.2", description: "헤이즐넛 크림과 다크 초콜릿의 진한 조화", badge_label: "BEST" },
    { categoryName: "CLASSIC COFFEE", name: "롱 블랙", set_name: "LONG BLACK", price: 4800, price_label: "4.8", description: "에스프레소 향이 선명한 클래식 커피" },
    { categoryName: "CLASSIC COFFEE", name: "카푸치노", set_name: "CAPPUCCINO", price: 5200, price_label: "5.2", description: "부드러운 거품과 고소한 에스프레소", portion_label: "HOT ONLY", price_options: [{ label: "HOT ONLY", price: 5200, price_label: "5.2" }] },
    { categoryName: "CLASSIC COFFEE", name: "디카페인 아메리카노", set_name: "DECAF AMERICANO", price: 5000, price_label: "5.0", description: "저녁에도 부담 없이 마시는 디카페인" },
    { categoryName: "CLASSIC COFFEE", name: "콜드브루 라떼", set_name: "COLD BREW LATTE", price: 5800, price_label: "5.8", description: "콜드브루와 우유의 부드러운 밸런스", portion_label: "ICE ONLY", price_options: [{ label: "ICE ONLY", price: 5800, price_label: "5.8" }] },
    { categoryName: "NON-COFFEE", name: "오트 말차 크림", set_name: "OAT MATCHA CREAM", price: 6800, price_label: "6.8", description: "오트 밀크와 말차 크림의 산뜻한 풍미", badge_label: "SIGNATURE" },
    { categoryName: "NON-COFFEE", name: "바닐라 루이보스 밀크티", set_name: "VANILLA ROOIBOS MILK TEA", price: 6200, price_label: "6.2", description: "루이보스와 바닐라 향이 은은한 밀크티" },
    { categoryName: "TEA & ADE", name: "청포도 민트 에이드", set_name: "GREEN GRAPE MINT ADE", price: 6200, price_label: "6.2", description: "청포도와 민트의 시원한 조합", portion_label: "ICE ONLY", price_options: [{ label: "ICE ONLY", price: 6200, price_label: "6.2" }] },
    { categoryName: "TEA & ADE", name: "자스민 피치 티", set_name: "JASMINE PEACH TEA", price: 5600, price_label: "5.6", description: "복숭아 향과 자스민 티의 산뜻한 여운" },
    { categoryName: "TEA & ADE", name: "히비스커스 베리 티", set_name: "HIBISCUS BERRY TEA", price: 5600, price_label: "5.6", description: "새콤한 히비스커스와 베리의 밸런스" },
    { categoryName: "DESSERT", name: "말차 테린느", set_name: "MATCHA TERRINE", price: 7200, price_label: "7.2", description: "진한 말차와 화이트 초콜릿의 밀도 있는 디저트", badge_label: "NEW" },
  ];

  const nextItems = [...data.items];
  const nextPriceOptions = [...data.priceOptions];

  stressItems.forEach((stressItem, stressIndex) => {
    const category = data.categories.find((candidate) => candidate.name === stressItem.categoryName);
    if (!category) return;

    const itemId = `${data.menuSite.id}-footer-stress-item-${stressIndex}`;
    const sortOrder = nextItems.filter((item) => item.category_id === category.id).length + 1;
    nextItems.push({
      id: itemId,
      category_id: category.id,
      name: stressItem.name,
      set_name: stressItem.set_name,
      description: stressItem.description,
      price: stressItem.price,
      price_label: stressItem.price_label,
      priceNote: null,
      price_visible: true,
      portion_label: stressItem.portion_label ?? null,
      portion_visible: Boolean(stressItem.portion_label),
      image_url: null,
      badge: stressItem.badge_label ?? null,
      badge_label: stressItem.badge_label ?? null,
      badge_type: null,
      recommended: false,
      origin_info: null,
      is_best: false,
      is_sold_out: false,
      traits_visible: true,
      visible: true,
      sort_order: sortOrder,
      priceColumnValues: [],
    });

    stressItem.price_options?.forEach((option, optionIndex) => {
      nextPriceOptions.push({
        id: `${itemId}-price-option-${optionIndex}`,
        menu_item_id: itemId,
        label: option.label,
        price: option.price,
        price_label: option.price_label,
        visible: true,
        sort_order: optionIndex + 1,
      });
    });
  });

  const settings = data.menuSite.settings && typeof data.menuSite.settings === "object" && !Array.isArray(data.menuSite.settings)
    ? { ...data.menuSite.settings }
    : {};
  settings.footer_notice_1 = "10:00~22:00";
  settings.footer_notice_2 = "서울시 강남구 테이블로 12";
  settings.footer_notice_3 = "Instagram @artimenu_official · 포장 가능";

  return {
    ...data,
    menuSite: {
      ...data.menuSite,
      settings: settings as MenuPageData["menuSite"]["settings"],
    },
    items: nextItems,
    priceOptions: nextPriceOptions,
  };
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { templateKey: routeTemplateKey } = await params;
  const templateKey = resolveTemplatePreviewRouteKey(routeTemplateKey);

  if (!templateKey) {
    return {
      title: "템플릿 미리보기 | ArtiMenu",
      robots: { index: false, follow: false },
    };
  }

  const template = getTemplateByKey(templateKey);
  const query = searchParams ? await searchParams : {};
  const design = getDefaultDesignReview(Array.isArray(query.design) ? query.design[0] : query.design, templateKey);
  const label = design?.label ?? getCatalogTemplateName(templateKey, template.name);

  return {
    title: `${label} 미리보기 | ArtiMenu`,
    description: `${label} 템플릿 화면을 미리 확인해보세요.`,
    robots: { index: false, follow: false },
  };
}

/** Sheet ⑪ toolbar identity: the detail page's own name, back link and start link (unchanged gating). */
function previewToolbarIdentity(routeKey: string) {
  const template = getPublicTemplateDetail(routeKey);
  if (!template) return undefined;
  const info = getTemplateDetailInfo(template);
  const checkoutEnabled = !info.display || isDisplayCheckoutEnabled();
  return { title: template.name, kicker: info.serviceLabel, backHref: getTemplateDetailHref(template.key), startHref: info.selectable && checkoutEnabled ? info.startHref : undefined };
}

export default async function TemplatePreviewPage({ params, searchParams }: PageProps) {
  const { templateKey: routeTemplateKey } = await params;
  const templateKey = resolveTemplatePreviewRouteKey(routeTemplateKey);
  if (!templateKey) {
    notFound();
  }
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const getFirstParam = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
  const requestedDesign = getFirstParam(resolvedSearchParams.design);
  const defaultDesign = getDefaultDesignReview(requestedDesign, templateKey);
  if (requestedDesign && !defaultDesign) notFound();
  const layoutModeParam = Array.isArray(resolvedSearchParams.layoutMode)
    ? resolvedSearchParams.layoutMode[0]
    : resolvedSearchParams.layoutMode;
  const previewLayoutMode = supportsPcTabletLayoutMode(templateKey)
    ? normalizePcTabletLayoutMode(layoutModeParam, templateKey)
    : undefined;
  const displayPreviewPageIndex = isDisplayMenuTemplate(templateKey) || (isAubeTableTemplate(templateKey) && resolvedSearchParams.embedded === "1")
    ? getDisplayPreviewPageIndex(resolvedSearchParams.page)
    : null;
  const displayPreviewQaCase = isDisplayMenuTemplate(templateKey)
    ? Array.isArray(resolvedSearchParams.qaCase)
      ? resolvedSearchParams.qaCase[0] ?? null
      : resolvedSearchParams.qaCase ?? null
    : null;
  const displayPreviewSplitImagePosition = isDisplayMenuTemplate(templateKey)
    ? getDisplayPreviewSplitImagePosition(resolvedSearchParams.displayImagePosition ?? resolvedSearchParams.qaSplitImagePosition)
    : null;

  const usesDevicePreviewFrame = shouldUseMenuPreviewDeviceFrame(templateKey);
  const device = isDisplayMenuTemplate(templateKey) ? "pc" : normalizeMenuPreviewDevice(
    getFirstParam(resolvedSearchParams.device),
    usesDevicePreviewFrame ? "tablet" : "pc",
  );
  const orientation = normalizeMenuPreviewOrientation(getFirstParam(resolvedSearchParams.orientation));
  const isActualView = getFirstParam(resolvedSearchParams.view) === "actual";
  const isDetachedView = isActualView && getFirstParam(resolvedSearchParams.detached) === "1";
  const inferRhythmDevice = process.env.NODE_ENV !== "production" && usesOnePageProportionPolicy(templateKey) && getFirstParam(resolvedSearchParams.rhythmQa) === "public";

  const fixtureData = applyPreviewFontSizeScale(
    applyDisplayPreviewSplitImagePosition(
      applyCafeAMultiPagePreviewFixture(
        applyActiveTemplateFeatureQaFixture(
          applyRoundFocusFeaturedFixture(
            applySundayLineCopyQaFixture(
              applyBrewChapterCoverImageQaFixture(
                applyCafeDenseContentQaFixture(
                  applyCafeAFooterStressData(
                    buildPreviewData(templateKey, displayPreviewQaCase, defaultDesign?.id),
                    resolvedSearchParams.footerStress
                  ),
                  resolvedSearchParams.contentQa
                ),
                templateKey,
                resolvedSearchParams.brewCoverPageQa,
                resolvedSearchParams.brewCoverImageQa
              ),
              resolvedSearchParams.copyQa,
              resolvedSearchParams.lang
            ),
            resolvedSearchParams.featured
          ),
          resolvedSearchParams.featureQa
        ),
        resolvedSearchParams.pagePresentation
      ),
      displayPreviewSplitImagePosition
    ),
    resolvedSearchParams.fontSizeScale
  );
  const localizedData = applyActiveTemplateLocaleQaFixture(
    applyMenuPriceAlignmentQaFixture(
      applyOnePageRhythmQaFixture(
        applyPreviewLocale(fixtureData, resolvedSearchParams.lang),
        resolvedSearchParams.rhythmQa,
      ),
      resolvedSearchParams.priceAlignmentQa,
    ),
    resolvedSearchParams.localeQa,
  );
  let data = applyTemplatePreviewOptions(localizedData, resolvedSearchParams);
  if (process.env.TEMPLATE_CAPTURE === "1" && resolvedSearchParams.capture) data = (await import("@/lib/template-capture-data")).prepareTemplateCapture(data, resolvedSearchParams);
  const presentation = isMultiPagePresentationPreview(resolvedSearchParams.pagePresentation) ? "multi" : "one";
  data = { ...data, pagePresentation: presentation };
  const designDefaults = previewDesignDefaults(data);
  data.menuSite.page_settings = menuAppearancePreview(data.menuSite.page_settings, resolvedSearchParams, isAlbumMenuDesign(templateKey, defaultDesign?.id)) as typeof data.menuSite.page_settings;
  data = applyPreviewDesign(data, getFirstParam(resolvedSearchParams.designPreview), isAlbumMenuDesign(templateKey, defaultDesign?.id));
  data = startPreviewSalesEarlier(data);
  const displayPages = isDisplayMenuTemplate(templateKey) ? sortMenuPages(data.pages.filter(page => page.visible)).map(page => ({ id: page.id, title: page.title, split: normalizeMenuPageDisplaySettings(page.display_settings).menuLayoutType === "split_image_menu" })) : undefined;
  if (!isActualView && (usesDevicePreviewFrame || isDisplayMenuTemplate(templateKey))) {
    return <><MenuPreviewDeviceFrame device={device} orientation={orientation} templateKey={templateKey} query={resolvedSearchParams}
      displayPages={displayPages} displayLocales={data.enabledLocales}
      previewDesignDefaults={designDefaults} previewDisplayOptions={getTemplatePreviewOptions(localizedData, resolvedSearchParams)} previewDisplayDefaults={getTemplatePreviewOptions(localizedData, {})}
      toolbarIdentity={previewToolbarIdentity(isDisplayMenuTemplate(templateKey) && defaultDesign ? defaultDesign.id : templateKey)} />{!isDisplayMenuTemplate(templateKey) ? <MobilePreviewEntryNotice /> : null}</>;
  }
  if (templateKey === "cafe_real_matcha_paged_test") applyPagedMatchaFixture(data, getFirstParam(resolvedSearchParams.pageTest));
  const requestedRenderMode = Array.isArray(resolvedSearchParams.renderMode)
    ? resolvedSearchParams.renderMode[0]
    : resolvedSearchParams.renderMode;
  const renderMode = process.env.NODE_ENV !== "production" && requestedRenderMode === "public"
    ? "public"
    : "preview";
  const previewStoreName = data.menuSite.restaurant_name || data.menuSite.business_name || data.menuSite.name;
  // Sample order options of the starter (담기 choices), the same ones a new menu is created with.
  const orderPreviewOn = getFirstParam(resolvedSearchParams.orderPreview) === "on";
  const orderCallConfig = buildInteractivePreviewConfig(data, getFirstParam(resolvedSearchParams.callPreview) === "on", orderPreviewOn,
    orderPreviewOn ? buildStarterPreviewOrderCustomization(templateKey, defaultDesign?.id) : undefined) ?? buildOnePageCallPreviewConfig({
    enabled: getFirstParam(resolvedSearchParams.callPreview) === "on",
    templateKey, pagePresentation: isMultiPagePresentationPreview(resolvedSearchParams.pagePresentation) ? "multi" : "one",
    menuSiteId: data.menuSite.id, storeName: previewStoreName,
  }) ?? getOrderCallQaConfig(
    resolvedSearchParams.orderCallQa,
    previewStoreName,
    templateKey,
  );

  // Marketing automation gets an ephemeral preview cart, isolated from visitor catalog trials.
  if (orderCallConfig && getFirstParam(resolvedSearchParams.heroDemo) === "1") {
    orderCallConfig.previewOnly = true;
    orderCallConfig.cartScope = `hero-demo-${crypto.randomUUID()}`;
  }
  if (orderCallConfig && getFirstParam(resolvedSearchParams.prepayPreview) === "off") orderCallConfig.checkoutModes = ["postpay"];
  const preview = (
    <>
      <MenuPageRenderer
        mode={renderMode}
        previewDevice={isActualView && !inferRhythmDevice ? getActualMenuPreviewDevice(getFirstParam(resolvedSearchParams.device)) : undefined}
        previewLayoutMode={previewLayoutMode}
        initialPreviewPageId={isDisplayMenuTemplate(templateKey) || isAubeTableTemplate(templateKey) ? getDisplayPreviewInitialPageId(data, displayPreviewPageIndex) : null}
        orderCallConfig={orderCallConfig}
        {...data}
      />
    </>
  );
  const renderedPreview = defaultDesign ? preview : !isDisplayMenuTemplate(templateKey) ? <div className={previewDisplayStyles.surface}
    data-preview-secondary={getTemplatePreviewOptionOverride(resolvedSearchParams, "secondaryNamesPreview") === true ? "on" : undefined}
    data-preview-category-description={getTemplatePreviewOptionOverride(resolvedSearchParams, "categoryDescriptionsPreview") === true ? "on" : undefined}>{preview}</div> : preview;
  const shownPreview = isDetachedView && displayPages
    ? <DisplayActualView src={buildTemplatePreviewUrl(templateKey, resolvedSearchParams, { actual: true, embedded: true, device: "pc" })} pages={displayPages} locales={data.enabledLocales} query={resolvedSearchParams}>{renderedPreview}</DisplayActualView>
    : renderedPreview;

  return <>{shownPreview}{!isActualView ? <MobilePreviewEntryNotice /> : null}{isDetachedView ? <PreviewFullscreenControl displayGuide={isDisplayMenuTemplate(templateKey)} /> : null}</>;
}
