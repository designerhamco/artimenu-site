import { isDisplayMenuTemplate } from "./display-template-keys";
import { getStarterSamplePhoto } from "./starter-sample-photos";
import { createCatalogStarterTranslations } from "./starter-translation-provisioning";
import type { TemplateKey } from "./templates";
import { CORNER_PANEL_BACKGROUND } from "./one-page-panel-flow";
import { MELLOW_COLORS } from "./mocha-forest-panels";
import { getTemplateMenuAppearance } from "./menu-appearance";
import { getDefaultEnglishFontForTemplate } from "./font-options";
import { getDefaultDesignReview } from "./menu-design-policy";
import { getStandardDesignSampleTemplateKey } from "./standard-design-copy";
import { buildStandardDesignStarter } from "./standard-design-starter";
import type { createClient } from "@/lib/supabase/server";
import { BASIC_DEFAULT_LAYOUT_MODE, getDefaultPcTabletLayoutMode } from "@/lib/menu-layout-modes";
import type { Database, Json, MenuSectionKey } from "@/lib/supabase/types";
import type { SocialLinkType } from "@/lib/social-links";
import { CAFE_DESIGN_A_STITCH_SAMPLE } from "@/lib/template-demo-data/cafe-design-a";
import { ONUE_STARTER } from "@/lib/template-demo-data/onue";
import { getStarterCoverPhotos, STARTER_COVER_KEYS } from "@/lib/starter-cover-photos";
import { AONAMI_STARTER } from "@/lib/template-demo-data/aonami";
import { HANAGO_STARTER } from "@/lib/template-demo-data/hanago";
import { PAULS_BURGER_STARTER } from "@/lib/template-demo-data/pauls-burger";
import { GNQ_STARTER } from "@/lib/template-demo-data/gnq";
import { TORICLUB_STARTER } from "@/lib/template-demo-data/toriclub";
import { AGED_HANWOO_STARTER } from "@/lib/template-demo-data/aged-hanwoo";
import { SALADIA_STARTER } from "@/lib/template-demo-data/saladia";
import { SUACHU_STARTER } from "@/lib/template-demo-data/suachu";
import { ARTIPLATE_STARTER } from "@/lib/template-demo-data/artiplate";
import { MAISON_HAZEL_STARTER } from "@/lib/template-demo-data/maison-hazel";
import { WILD_CRUST_STARTER } from "@/lib/template-demo-data/wild-crust";
import { DINING_STARTER_SALES } from "@/lib/template-demo-data/dining-sales";
import type { MenuDecorations } from "@/lib/menu-decorations";
import { DISPLAY_STARTER_COUNTDOWN_MINUTES, buildDisplayMenuAPreviewData } from "@/lib/template-demo-data/display-menu-a";
import { buildDisplayDesignerPreviewData, isDisplayDesignerTemplate } from "@/lib/template-demo-data/display-designer-templates";
import { getNeutralDesignAppearance } from "@/lib/neutral-design-appearance";
import { buildDisplayStandardPreviewData } from "@/lib/template-demo-data/display-standard";
import {
  SINGLE_PAGE_STARTER_TRANSLATION_LOCALES,
  getSinglePageStarterTranslations,
} from "@/lib/template-demo-data/single-page-starter-translations";
import { getTemplateCapabilities } from "@/lib/template-capabilities";
import {
  getTemplateCategoryFromKey,
  isTemplateCategoryKey,
  type TemplateCategoryKey,
} from "@/lib/templates";
import { MENU_LIMITS } from "@/lib/menu-limits";
import {
  getAubeTableDefaultCoverBackgroundColor,
  isAubeTableTemplate,
} from "@/lib/aube-table";
import {
  DEFAULT_TIME_SALE_BADGE_BACKGROUND_COLOR,
  DEFAULT_TIME_SALE_BADGE_TEXT,
  DEFAULT_TIME_SALE_DISPLAY_MODE,
  TIME_SALE_TIMEZONE,
  TIME_SALE_TYPE,
  type TimeSaleDisplayMode,
} from "@/lib/menu-time-sales";
import type { TimeSaleScheduleType } from "@/lib/menu-time-sale-schedule";
import { getStarterCourseOrderOptions, getStarterItemOrderCustomization } from "@/lib/starter-order-options";
import { MENU_WIDGET_SETTINGS_VERSION } from "@/lib/menu-widgets";
import type {
  MenuWidgetAspectRatio,
  MenuWidgetObjectFit,
  MenuWidgetObjectPosition,
  MenuWidgetPlacement,
  MenuWidgetTextAlign,
  MenuWidgetType,
} from "@/lib/menu-widgets";

export { MENU_FIELD_LIMITS, MENU_LIMITS } from "@/lib/menu-limits";

export type StarterPresetKey = TemplateCategoryKey;

export type StarterItem = {
  key?: string;
  name: string;
  set_name?: string;
  price: number;
  price_label?: string | null;
  price_visible?: boolean;
  price_note?: string | null;
  portion_label?: string;
  description: string;
  image_url?: string | null;
  badge_label?: string | null;
  recommended?: boolean;
  is_sold_out?: boolean;
  price_options?: StarterPriceOption[];
  price_column_values?: StarterItemPriceColumnValue[];
};

export type StarterPriceOption = {
  label: string;
  price?: number;
  price_label?: string;
};

export type StarterCategoryPriceColumn = {
  key: string;
  label: string;
  visible?: boolean;
};

export type StarterItemPriceColumnValue = {
  key: string;
  price?: number | null;
  price_label?: string | null;
  visible?: boolean;
};

export type StarterCategory = {
  key?: string;
  name: string;
  section_key?: MenuSectionKey;
  description?: string | null;
  description_visible?: boolean;
  course_price?: number | null;
  course_price_label?: string | null;
  course_price_visible?: boolean;
  course_price_description?: string | null;
  course_price_description_visible?: boolean;
  price_columns?: StarterCategoryPriceColumn[];
  items: StarterItem[];
};

export type StarterPage = {
  key?: string;
  title: string;
  description?: string | null;
  description_visible?: boolean;
  layout_columns?: 1 | 2;
  text_alignment?: "left" | "center";
  legacy_section_key: MenuSectionKey;
  categories: StarterCategory[];
  direct_items?: StarterItem[];
};

type StarterSiteDefaults = {
  restaurant_name: string;
  restaurant_category: string;
  restaurant_type: string;
  menu_cover_label: string;
  intro_title: string;
  intro_description: string;
  brand_description: string;
  menu_cover_title: string;
  menu_cover_description: string;
  about_description: string;
  opening_hours: string;
  restaurant_address: string;
  restaurant_phone: string;
  cover_image_url: string;
  logo_url?: string | null;
  logo_path?: string | null;
  settings?: Record<string, Json>;
};

type StarterChef = {
  chef_name: string;
  chef_role: string;
  chef_description: string;
};

type StarterEvent = {
  event_title: string;
  event_subtitle: string;
  event_description: string;
  event_period: string;
  event_benefit: string;
  event_detail: string;
  event_regular_price_label: string;
  event_sale_price_label: string;
};

type StarterSocialLink = {
  type: SocialLinkType;
  label: string;
  display_name: string;
  url: string;
};

export type StarterFeaturedSlide = {
  id: string;
  image_url: string;
  image_path?: string | null;
  featured_item_key?: string;
  featured_item_name?: string;
  sort_order: number;
};

export type StarterTimeSale = {
  key?: string;
  name: string;
  targets?: StarterTimeSaleTarget[];
  schedule_type?: TimeSaleScheduleType;
  duration_minutes?: number;
  daily_start_time?: string | null;
  daily_end_time?: string | null;
  badge_text?: string;
  badge_background_color?: string;
  time_display_mode?: TimeSaleDisplayMode;
  time_display_text?: string | null;
};

export type StarterTimeSaleTarget = {
  target_item_key?: string;
  target_item_name: string;
  target_price_column_key?: string | null;
  sale_price: number;
  sale_price_label?: string | null;
};

export type StarterWidget = {
  key: string;
  page_key?: string;
  type: MenuWidgetType;
  title?: string | null;
  description?: string | null;
  image_url?: string | null;
  image_path?: string | null;
  sort_order?: number;
  visible?: boolean;
  settings?: {
    aspectRatio?: MenuWidgetAspectRatio;
    objectFit?: MenuWidgetObjectFit;
    objectPosition?: MenuWidgetObjectPosition;
    textAlign?: MenuWidgetTextAlign;
    placement?: MenuWidgetPlacement;
    altText?: string;
  };
};

export type StarterMixedContentBlock =
  | {
      block_type: "category";
      page_key?: string;
      category_key: string;
      sort_order?: number;
      visible?: boolean;
    }
  | {
      block_type: "widget";
      page_key?: string;
      widget_key: string;
      sort_order?: number;
      visible?: boolean;
    };

export type ResolvedStarterFeaturedSlide = {
  id: string;
  image_url: string | null;
  image_path: string | null;
  featured_item_id: string | null;
  sort_order: number;
};

export type StarterPreset = {
  key: StarterPresetKey;
  design_id?: string;
  site: StarterSiteDefaults;
  template_key?: string;
  menu_cover_enabled?: boolean;
  menu_cover_visible_pc?: boolean;
  menu_cover_visible_tablet?: boolean;
  menu_cover_visible_mobile?: boolean;
  featured_item_name?: string;
  featured_item_key?: string;
  featured_slides?: StarterFeaturedSlide[];
  time_sales?: StarterTimeSale[];
  widgets?: StarterWidget[];
  mixed_content_order?: StarterMixedContentBlock[];
  sample_items_visible?: boolean;
  /** Template starter's own decoration choices (page_settings.design.decorations). */
  decorations?: MenuDecorations;
  /** Template starter's own preview-settable design values (colours, fonts, chips) saved into page_settings.design. */
  design_overrides?: Record<string, Json>;
  /** Dining cover colour layer (the 디자인 편집 커버 배경색 / 진하기); omitted = template default. */
  cover_background?: { color: string; opacity: number; image_visible?: boolean; text_visible?: boolean; };
  chefs: StarterChef[];
  events: StarterEvent[];
  socialLinks: StarterSocialLink[];
  pages: StarterPage[];
};

type CreateStarterMenuDataOptions = {
  designId?: string | null;
  force?: boolean;
  applySiteDefaults?: boolean;
  includeAuxiliaryContent?: boolean;
};

type StarterServiceType = "menu" | "screen" | "legacy";
type SupabaseClient = Awaited<ReturnType<typeof createClient>>;
type MenuSiteUpdate = Database["public"]["Tables"]["menu_sites"]["Update"];
type MenuPageInsert = Database["public"]["Tables"]["menu_pages"]["Insert"];
type MenuCategoryInsert = Database["public"]["Tables"]["menu_categories"]["Insert"];
type MenuCategoryPriceColumnInsert = Database["public"]["Tables"]["menu_category_price_columns"]["Insert"];
type MenuItemInsert = Database["public"]["Tables"]["menu_items"]["Insert"];
type MenuItemPriceColumnValueInsert = Database["public"]["Tables"]["menu_item_price_column_values"]["Insert"];
type MenuItemPriceOptionInsert = Database["public"]["Tables"]["menu_item_price_options"]["Insert"];
type MenuPromotionInsert = Database["public"]["Tables"]["menu_promotions"]["Insert"];
type MenuPromotionItemInsert = Database["public"]["Tables"]["menu_promotion_items"]["Insert"];
type MenuChefInsert = Database["public"]["Tables"]["menu_chefs"]["Insert"];
type MenuEventInsert = Database["public"]["Tables"]["menu_events"]["Insert"];
type MenuSocialLinkInsert = Database["public"]["Tables"]["menu_social_links"]["Insert"];
type AubeTableMenuPageInsert = MenuPageInsert & {
  layout_columns?: 1 | 2;
  text_alignment?: "left" | "center";
};
type AubeTableMenuCategoryInsert = MenuCategoryInsert & {
  course_price?: number | null;
  course_price_label?: string | null;
  course_price_visible?: boolean;
  course_price_description?: string | null;
  course_price_description_visible?: boolean;
};
type AubeTableMenuItemInsert = MenuItemInsert & {
  menu_page_id?: string | null;
};

function starterCourseOrderColumns(templateKey: string | null | undefined, category: StarterCategory) {
  const course = getStarterCourseOrderOptions(templateKey, category);
  return course ? { course_order_groups: course.groups as unknown as Json, allow_course_order_request: course.allowRequest } : {};
}

const STARTER_PLACEHOLDERS = {
  logo: "/placeholders/starter/logo.svg",
  item: "/placeholders/starter/menu-item.svg",
  chef: "/placeholders/starter/chef.svg",
  event: "/placeholders/starter/event.svg",
} as const;

export function getStarterLogoUrl(preset: StarterPreset) {
  return Object.prototype.hasOwnProperty.call(preset.site, "logo_url") ? preset.site.logo_url ?? null : STARTER_PLACEHOLDERS.logo;
}
export function getStarterItemImage(preset: StarterPreset, menuItem: StarterItem) {
  // An explicit null means the starter item has no picture (e.g. ONUE drinks); undefined falls back to the placeholder.
  if (menuItem.image_url === null) return null;
  if (menuItem.image_url === undefined && preset.template_key === "dining_aube_table_a" && !preset.design_id) return getStarterSamplePhoto(menuItem.name);
  return menuItem.image_url ?? (preset.design_id || getTemplateCapabilities(preset.template_key).menuCover.coverMode === "section" ? null : STARTER_PLACEHOLDERS.item);
}

const BREW_CHAPTER_COVER_IMAGE = "/menu-templates/cafe_design_a/nutty-cream-featured.jpg";
const AUBE_TABLE_COVER_IMAGE = "/menu-templates/dining_aube_table_a/aube-table-cover.png";
const BREW_CHAPTER_SIGNATURE_ITEM_IMAGE = "/menu-templates/cafe_design_a/malcha_present.jpg";
const BREW_CHAPTER_STARTER_ITEM_IMAGE = "/menu-templates/cafe_design_a/black-sesame.jpeg";
const BREW_CHAPTER_MAIN_ITEM_IMAGE = "/menu-templates/cafe_design_a/nutty-cream.jpeg";
const LOOP_BAGEL_EGG_HAM_CHEESE_IMAGE = "/menu-templates/fast_food_loop_bagel_a/egg-ham-cheese-bagel.png";
const LOOP_BAGEL_BASIL_CHICKEN_IMAGE = "/menu-templates/fast_food_loop_bagel_a/basil-chicken-bagel-sandwich.png";
const LOOP_BAGEL_SALMON_DILL_IMAGE = "/menu-templates/fast_food_loop_bagel_a/salmon-dill-bagel-sandwich-v2.png";
const LOOP_BAGEL_MUSHROOM_MELT_IMAGE = "/menu-templates/fast_food_loop_bagel_a/mushroom-melt-bagel-sandwich.png";
const LOOP_BAGEL_CLASSIC_PLAIN_IMAGE = "/menu-templates/fast_food_loop_bagel_a/classic-plain-bagel.png";
const LOOP_BAGEL_FEATURED_PLAIN_IMAGE = "/menu-templates/fast_food_loop_bagel_a/featured-plain-bagel-brand-blue.webp";
const LOOP_BAGEL_FEATURED_FRESH_IMAGE = "/menu-templates/fast_food_loop_bagel_a/featured-baked-fresh-every-day.webp";
const LOOP_BAGEL_ONION_IMAGE = "/menu-templates/fast_food_loop_bagel_a/onion-bagel.png";
const LOOP_BAGEL_BLUEBERRY_IMAGE = "/menu-templates/fast_food_loop_bagel_a/blueberry-bagel.png";
const LOOP_BAGEL_BLACK_OLIVE_IMAGE = "/menu-templates/fast_food_loop_bagel_a/black-olive-bagel.png";
const LOOP_BAGEL_CHEDDAR_CHEESE_IMAGE = "/menu-templates/fast_food_loop_bagel_a/cheddar-cheese-bagel.png";
const LOOP_BAGEL_PLAIN_CREAM_CHEESE_IMAGE = "/menu-templates/fast_food_loop_bagel_a/plain-cream-cheese.png";
const LOOP_BAGEL_SCALLION_CREAM_CHEESE_IMAGE = "/menu-templates/fast_food_loop_bagel_a/scallion-cream-cheese.png";
const LOOP_BAGEL_HONEY_WALNUT_CREAM_CHEESE_IMAGE = "/menu-templates/fast_food_loop_bagel_a/honey-walnut-cream-cheese.png";

const STARTER_PAGE_SETTINGS = {
  intro_enabled: true,
  menu_cover_enabled: true,
  menu_cover_visible_pc: true,
  menu_cover_visible_tablet: true,
  menu_cover_visible_mobile: true,
  cover_image_visible: true,
  cover_text_visible: true,
  set_menu_enabled: true,
  main_menu_enabled: true,
  dessert_drink_enabled: true,
  about_enabled: true,
  chefs_enabled: true,
  events_enabled: true,
  social_links_enabled: true,
  featured_item_enabled: false,
  featured_item_id: null,
  design: {
    pcTabletLayoutMode: BASIC_DEFAULT_LAYOUT_MODE,
  },
} as const;

const MENU_SCREEN_STARTER_PAGE_SETTINGS = {
  intro_enabled: false,
  menu_cover_enabled: true,
  menu_cover_visible_pc: true,
  menu_cover_visible_tablet: true,
  menu_cover_visible_mobile: true,
  cover_image_visible: true,
  cover_text_visible: true,
  set_menu_enabled: true,
  main_menu_enabled: true,
  dessert_drink_enabled: true,
  about_enabled: false,
  chefs_enabled: false,
  events_enabled: false,
  social_links_enabled: false,
  featured_item_enabled: false,
  featured_item_id: null,
  design: {
    pcTabletLayoutMode: BASIC_DEFAULT_LAYOUT_MODE,
  },
} as const;

function getStarterServiceType(productKey?: string | null): StarterServiceType {
  if (productKey === "basic") return "menu";
  if (productKey === "personal_trial_basic_1month" || productKey?.startsWith("business_basic")) return "menu";
  if (productKey === "large_screen") return "screen";
  if (productKey === "business_display_monthly" || productKey === "business_display_yearly") return "screen";

  return "legacy";
}

function isDisplayMenuATemplateKey(templateKey?: string | null) {
  return isDisplayMenuTemplate(templateKey);
}

function shouldUseLeanStarterPreset(serviceType: StarterServiceType) {
  return serviceType === "menu" || serviceType === "screen";
}

function item(
  name: string,
  price: number,
  description: string,
  options: {
    key?: string;
    set_name?: string;
    price_label?: string | null;
    price_note?: string | null;
    price_visible?: boolean;
    portion_label?: string;
    badge_label?: string | null;
    recommended?: boolean;
    is_sold_out?: boolean;
    image_url?: string | null;
    price_options?: StarterPriceOption[];
    price_column_values?: StarterItemPriceColumnValue[];
  } = {}
): StarterItem {
  return { name, price, description, ...options };
}

function isCafeAStarterTemplateKey(templateKey?: string | null) {
  const normalizedTemplateKey = templateKey?.trim().toLowerCase();
  return (
    normalizedTemplateKey === "restaurant_onue_a" ||
    normalizedTemplateKey === "cafe_design_a" ||
    normalizedTemplateKey === "cafe_mocha_forest_a" ||
    normalizedTemplateKey === "cafe_sunday_line_a" ||
    normalizedTemplateKey === "cafe_round_focus_a" ||
    normalizedTemplateKey === "fast_food_loop_bagel_a" ||
    normalizedTemplateKey === "cafe_brew_chapter_a"
  );
}

function shouldApplyLeanStoreDescription(preset: StarterPreset, serviceType: StarterServiceType) {
  // Presets may be cloned to fill bilingual names or project a neutral design.
  // Identify a registered starter by its stable key, never object identity.
  return Boolean(preset.design_id) || !shouldUseLeanStarterPreset(serviceType)
    || Boolean(preset.template_key && templateStarterPresets[preset.template_key]);
}

function cloneStarterPriceOptions(value: unknown): StarterPriceOption[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.map((option) => ({ ...(option as StarterPriceOption) }));
}

function cloneStarterPriceColumns(value: unknown): StarterCategoryPriceColumn[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.map((column) => ({ ...(column as StarterCategoryPriceColumn) }));
}

function cloneStarterPriceColumnValues(value: unknown): StarterItemPriceColumnValue[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.map((columnValue) => ({ ...(columnValue as StarterItemPriceColumnValue) }));
}

function cloneStarterTimeSales(value: unknown): StarterTimeSale[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.map((timeSale) => ({ ...(timeSale as StarterTimeSale) }));
}

function cloneStarterWidgets(value: unknown): StarterWidget[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.map((widget) => ({
    ...(widget as StarterWidget),
    settings: (widget as StarterWidget).settings ? { ...(widget as StarterWidget).settings } : undefined,
  }));
}

function cloneStarterMixedContentOrder(value: unknown): StarterMixedContentBlock[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.map((block) => ({ ...(block as StarterMixedContentBlock) }));
}

function cloneStarterPresetForTemplate(preset: StarterPreset, templateKey: string): StarterPreset {
  return {
    ...preset,
    template_key: templateKey,
    site: {
      ...preset.site,
      settings: preset.site.settings ? { ...preset.site.settings } : undefined,
    },
    featured_slides: preset.featured_slides?.map((slide) => ({ ...slide })),
    time_sales: cloneStarterTimeSales(preset.time_sales),
    widgets: cloneStarterWidgets(preset.widgets),
    mixed_content_order: cloneStarterMixedContentOrder(preset.mixed_content_order),
    chefs: preset.chefs.map((chef) => ({ ...chef })),
    events: preset.events.map((event) => ({ ...event })),
    socialLinks: preset.socialLinks.map((link) => ({ ...link })),
    pages: preset.pages.map((page) => ({
      ...page,
      direct_items: page.direct_items?.map((menuItem) => ({
        ...menuItem,
        price_options: cloneStarterPriceOptions(menuItem.price_options),
        price_column_values: cloneStarterPriceColumnValues(menuItem.price_column_values),
      })),
      categories: page.categories.map((category) => ({
        ...category,
        price_columns: cloneStarterPriceColumns(category.price_columns),
        items: category.items.map((menuItem) => ({
          ...menuItem,
          price_options: cloneStarterPriceOptions(menuItem.price_options),
          price_column_values: cloneStarterPriceColumnValues(menuItem.price_column_values),
        })),
      })),
    })),
  };
}

function getStarterTimeSaleCampaignWindow(timeSale?: Pick<StarterTimeSale, "duration_minutes">, now = new Date()) {
  const start = Number.isFinite(now.getTime()) ? now : new Date();
  const end = new Date(start.getTime());
  const durationMinutes = timeSale?.duration_minutes;
  if (typeof durationMinutes === "number" && Number.isFinite(durationMinutes) && durationMinutes > 0) {
    end.setMinutes(end.getMinutes() + durationMinutes);
  } else {
    end.setDate(end.getDate() + 30);
  }
  return {
    startsAt: start.toISOString(),
    endsAt: end.toISOString(),
  };
}

function getStarterFeaturedItemNames(preset: StarterPreset) {
  const names = [
    preset.featured_item_name,
    ...(preset.featured_slides ?? []).map((slide) => slide.featured_item_name),
    ...preset.pages.flatMap((page) =>
      [
        ...(page.direct_items ?? []),
        ...page.categories.flatMap((category) => category.items),
      ]
        .filter((menuItem) => menuItem.recommended === true)
        .map((menuItem) => menuItem.name)
    ),
  ].filter((name): name is string => Boolean(name));

  return Array.from(new Set(names));
}

export function getStarterFeaturedSlides(preset: StarterPreset): StarterFeaturedSlide[] {
  return [...(preset.featured_slides ?? [])].sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id));
}

export function resolveStarterFeaturedSlides<T extends { id: string; name: string; visible?: boolean | null }>(
  preset: StarterPreset,
  items: T[],
  starterItemIds?: ReadonlyMap<string, string>
): ResolvedStarterFeaturedSlide[] {
  const itemByName = new Map(items.filter(item => item.visible !== false).map(item => [item.name, item.id]));
  const itemByKey = starterItemIds ?? new Map(preset.pages.flatMap(page => page.categories.flatMap(category => category.items)).flatMap(item => {
    const id = itemByName.get(item.name);
    return item.key && id ? [[item.key, id] as const] : [];
  }));
  return resolveStarterFeaturedSlidesByKey(preset, itemByKey, itemByName);
}

function resolveStarterFeaturedSlidesByKey(
  preset: StarterPreset,
  itemIdByStarterKey: ReadonlyMap<string, string>,
  itemIdByName: ReadonlyMap<string, string>
): ResolvedStarterFeaturedSlide[] {
  return getStarterFeaturedSlides(preset).map((slide, index) => ({
    id: slide.id,
    image_url: slide.image_url,
    image_path: slide.image_path ?? null,
    featured_item_id:
      (slide.featured_item_key ? itemIdByStarterKey.get(slide.featured_item_key) ?? null : null) ??
      (slide.featured_item_name ? itemIdByName.get(slide.featured_item_name) ?? null : null) ??
      null,
    sort_order: index,
  }));
}

export function getFirstCompleteStarterFeaturedSlide(slides: ResolvedStarterFeaturedSlide[]) {
  return slides.find((slide) => Boolean(slide.image_url && slide.featured_item_id)) ?? null;
}

export function getFirstStarterFeaturedImageSlide(slides: ResolvedStarterFeaturedSlide[]) {
  return slides.find((slide) => Boolean(slide.image_url)) ?? null;
}

const cafeDesignAStarterPreset: StarterPreset = {
  key: "cafe",
  template_key: "cafe_design_a",
  site: CAFE_DESIGN_A_STITCH_SAMPLE.site,
  featured_item_name: "리얼 맛차 라떼",
  featured_item_key: "real-matcha-latte",
  featured_slides: CAFE_DESIGN_A_STITCH_SAMPLE.featured_slides.map((slide) => ({ ...slide })),
  time_sales: cloneStarterTimeSales(CAFE_DESIGN_A_STITCH_SAMPLE.time_sales),
  widgets: cloneStarterWidgets(CAFE_DESIGN_A_STITCH_SAMPLE.widgets),
  mixed_content_order: cloneStarterMixedContentOrder(CAFE_DESIGN_A_STITCH_SAMPLE.mixed_content_order),
  sample_items_visible: true,
  chefs: [],
  events: [],
  socialLinks: [],
  pages: [
    {
      key: "main-menu",
      title: "메뉴 페이지 1",
      legacy_section_key: "main_menu",
      categories: CAFE_DESIGN_A_STITCH_SAMPLE.pages.flatMap((page) =>
        page.categories.map((category) => ({
          key: "key" in category ? category.key : undefined,
          name: category.name,
          section_key: "section_key" in category ? (category.section_key as MenuSectionKey) : (page.legacy_section_key as MenuSectionKey),
          description: "description" in category ? (category.description as string | null | undefined) : undefined,
          description_visible: "description_visible" in category ? (category.description_visible as boolean | undefined) : undefined,
          price_columns: "price_columns" in category ? cloneStarterPriceColumns(category.price_columns) : undefined,
          items: category.items.map((menuItem) => {
            const sourceItem = menuItem as Partial<StarterItem> & Pick<StarterItem, "name" | "price" | "description">;
            return {
              key: sourceItem.key,
              name: sourceItem.name,
              set_name: sourceItem.set_name,
              price: sourceItem.price,
              price_label: sourceItem.price_label,
              price_note: sourceItem.price_note,
              portion_label: sourceItem.portion_label,
              description: sourceItem.description,
              image_url: sourceItem.image_url,
              badge_label: sourceItem.badge_label,
              recommended: sourceItem.recommended,
              is_sold_out: sourceItem.is_sold_out ?? false,
              price_options: cloneStarterPriceOptions(sourceItem.price_options),
              price_column_values: cloneStarterPriceColumnValues(sourceItem.price_column_values),
            };
          }),
        }))
      ),
    },
  ],
};

const loopBagelStarterPreset: StarterPreset = {
  key: "fast_food",
  template_key: "fast_food_loop_bagel_a",
  site: {
    restaurant_name: "LOOP BAGEL",
    restaurant_category: "패스트푸드",
    restaurant_type: "fast_food",
    menu_cover_label: "BAGEL & COFFEE",
    intro_title: "LOOP BAGEL",
    intro_description: "매일 구운 쫄깃한 베이글과 산뜻한 크림치즈, 커피를 빠르고 즐겁게 만나는 베이글 숍입니다.",
    brand_description: "루프베이글은 매일 구운 베이글과 다채로운 크림치즈, 든든한 샌드위치를 경쾌하게 제안합니다.",
    menu_cover_title: "LOOP BAGEL",
    menu_cover_description: "매일 구운 베이글과 산뜻한 크림치즈, 커피를 빠르고 즐겁게 만나는 베이글 숍입니다.",
    about_description: "좋은 반죽을 천천히 숙성하고 매일 아침 쫄깃하게 굽습니다.",
    opening_hours: "매일 08:00 - 20:00",
    restaurant_address: "서울시 예시구 루프로 24",
    restaurant_phone: "02-0000-0000",
    cover_image_url: LOOP_BAGEL_FEATURED_PLAIN_IMAGE,
    settings: {
      typography: {
        korean_font_key: "pretendard",
        english_font_key: "bagel-fat-one",
        font_size_scale_key: "m",
      },
      footer_notice_1: "Wi-Fi · LOOP_BAGEL",
      footer_notice_2: "Instagram · @loop.bagel",
      footer_notice_3: "베이글은 매일 한정 수량으로 굽습니다.",
    },
  },
  menu_cover_enabled: true,
  menu_cover_visible_pc: true,
  menu_cover_visible_tablet: true,
  menu_cover_visible_mobile: true,
  featured_item_name: "플레인 베이글",
  featured_item_key: "plain-bagel",
  featured_slides: [
    {
      id: "loop-bagel-featured-plain-bagel",
      image_url: LOOP_BAGEL_FEATURED_PLAIN_IMAGE,
      image_path: null,
      featured_item_key: "plain-bagel",
      featured_item_name: "플레인 베이글",
      sort_order: 0,
    },
    {
      id: "loop-bagel-featured-baked-fresh",
      image_url: LOOP_BAGEL_FEATURED_FRESH_IMAGE,
      image_path: null,
      sort_order: 1,
    },
  ],
  time_sales: [
    {
      key: "egg-cheese-morning-deal",
      name: "에그 햄치즈 베이글 시즌 특가",
      schedule_type: "once",
      badge_text: "SALE",
      badge_background_color: "#4354EF",
      time_display_mode: "message",
      time_display_text: "이번 시즌에만",
      targets: [{ target_item_key: "egg-cheese-bagel", target_item_name: "에그 햄치즈 베이글", sale_price: 5900 }],
    },
    {
      key: "plain-cream-cheese-closeout",
      name: "플레인 크림치즈 재고 할인",
      schedule_type: "once",
      duration_minutes: 60,
      badge_text: "SALE",
      badge_background_color: "#4354EF",
      time_display_mode: "countdown",
      targets: [
        { target_item_key: "plain-cream-cheese", target_item_name: "플레인 크림치즈", target_price_column_key: "40g", sale_price: 1000 },
        { target_item_key: "plain-cream-cheese", target_item_name: "플레인 크림치즈", target_price_column_key: "80g", sale_price: 1500 },
      ],
    },
  ],
  widgets: [],
  mixed_content_order: [
    { block_type: "category", page_key: "main-menu", category_key: "classic-bagels", sort_order: 0 },
    { block_type: "category", page_key: "main-menu", category_key: "bagel-sandwiches", sort_order: 1 },
    { block_type: "category", page_key: "main-menu", category_key: "cream-cheese", sort_order: 2 },
    { block_type: "category", page_key: "main-menu", category_key: "coffee-drinks", sort_order: 3 },
  ],
  sample_items_visible: true,
  chefs: [],
  events: [],
  socialLinks: [],
  pages: [
    {
      key: "main-menu",
      title: "메뉴 페이지 1",
      legacy_section_key: "main_menu",
      categories: [
        {
          key: "classic-bagels",
          name: "CLASSIC BAGELS",
          section_key: "main_menu",
          items: [
            item("플레인 베이글", 3200, "담백한 풍미와 쫄깃한 식감을 그대로 즐기는 기본 베이글", {
              key: "plain-bagel", image_url: LOOP_BAGEL_CLASSIC_PLAIN_IMAGE,
            }),
            item("어니언 베이글", 3800, "달콤하게 구운 양파 토핑의 깊은 풍미를 더한 베이글", {
              key: "onion-bagel", image_url: LOOP_BAGEL_ONION_IMAGE,
            }),
            item("블루베리 베이글", 4200, "블루베리를 반죽에 듬뿍 넣어 은은하게 달콤한 베이글", {
              key: "blueberry-bagel", image_url: LOOP_BAGEL_BLUEBERRY_IMAGE,
            }),
            item("블랙 올리브 베이글", 4300, "짭조름한 블랙 올리브를 넣어 담백하게 구운 세이보리 베이글", {
              key: "black-olive-bagel", image_url: LOOP_BAGEL_BLACK_OLIVE_IMAGE,
            }),
            item("체더 치즈 베이글", 4500, "고소한 체더 치즈를 반죽과 토핑에 더해 짭짤하게 구운 베이글", {
              key: "cheddar-cheese-bagel", image_url: LOOP_BAGEL_CHEDDAR_CHEESE_IMAGE,
            }),
            item("세서미 베이글", 4200, "고소한 참깨를 듬뿍 묻혀 구운 쫄깃한 베이글", {key:"sesame-bagel",image_url:"/menu-templates/fast_food_loop_bagel_a/sesame-bagel.webp"}),
          ],
        },
        {
          key: "bagel-sandwiches",
          name: "BAGEL SANDWICHES",
          section_key: "main_menu",
          items: [
            item("에그 햄치즈 베이글", 6900, "에그와 햄, 체더 치즈를 담은 든든한 베이글 샌드위치", {
              key: "egg-cheese-bagel", image_url: LOOP_BAGEL_EGG_HAM_CHEESE_IMAGE,
            }),
            item("바질 치킨 베이글", 7900, "로스트 치킨과 바질 페스토, 토마토를 담은 산뜻한 샌드위치", {
              key: "basil-chicken-bagel", image_url: LOOP_BAGEL_BASIL_CHICKEN_IMAGE, badge_label: "NEW",
            }),
            item("살몬 딜 베이글", 8900, "훈제 연어와 딜 크림치즈, 케이퍼를 겹겹이 담은 클래식 조합", {
              key: "salmon-dill-bagel", image_url: LOOP_BAGEL_SALMON_DILL_IMAGE,
            }),
            item("머쉬룸 멜트 베이글", 7600, "버터에 구운 버섯과 녹인 치즈, 캐러멜라이즈드 어니언의 깊은 풍미", {
              key: "mushroom-melt-bagel", image_url: LOOP_BAGEL_MUSHROOM_MELT_IMAGE,
            }),
          ],
        },
        {
          key: "cream-cheese",
          name: "CREAM CHEESE",
          section_key: "main_menu",
          items: [
            item("플레인 크림치즈", 1500, "", {
              key: "plain-cream-cheese", image_url: LOOP_BAGEL_PLAIN_CREAM_CHEESE_IMAGE,
            }),
            item("쪽파 크림치즈", 1900, "", {
              key: "scallion-cream-cheese", image_url: LOOP_BAGEL_SCALLION_CREAM_CHEESE_IMAGE,
            }),
            item("허니 월넛 크림치즈", 2200, "", {
              key: "honey-walnut-cream-cheese", image_url: LOOP_BAGEL_HONEY_WALNUT_CREAM_CHEESE_IMAGE,
            }),
            item("스트로베리 크림치즈", 2500, "", {key:"strawberry-cream-cheese",image_url:"/menu-templates/fast_food_loop_bagel_a/strawberry-cream-cheese.webp"}),
          ],
        },
        {
          key: "coffee-drinks",
          name: "COFFEE & DRINKS",
          section_key: "dessert_drink",
          items: [
            item("아메리카노", 3500, "", {
              key: "americano",
            }),
            item("카페 라떼", 4300, "", {
              key: "cafe-latte",
            }),
            item("바닐라 빈 라떼", 5200, "", {
              key: "vanilla-bean-latte",
            }),
            item("레몬 스파클링", 5200, "", {
              key: "lemon-sparkling", price_note: "ICE ONLY",
            }),
          ],
        },
      ],
    },
  ],
};

const cafeMochaForestStarterPreset: StarterPreset = cloneStarterPresetForTemplate(cafeDesignAStarterPreset, "cafe_mocha_forest_a");
const cafeSundayLineStarterPreset: StarterPreset = cloneStarterPresetForTemplate(cafeDesignAStarterPreset, "cafe_sunday_line_a");
const cafeRoundFocusStarterPreset: StarterPreset = cloneStarterPresetForTemplate(cafeDesignAStarterPreset, "cafe_round_focus_a");

cafeMochaForestStarterPreset.site = {
  ...cafeMochaForestStarterPreset.site,
  restaurant_name: "MELLOW",
  intro_title: "MELLOW",
  menu_cover_title: "MELLOW",
  logo_url: "/menu-templates/cafe_mocha_forest_a/mellow-logo-resized.png",
  cover_image_url: "",
  brand_description: "깊은 로스팅 향과 초콜릿의 풍미를 편안하게 즐길 수 있는 어두운 숲의 무드를 담은 커피 바입니다.",
  intro_description: "깊은 로스팅 향과 초콜릿의 풍미를 담은 커피 바입니다.",
  menu_cover_description: "깊은 로스팅 향과 초콜릿의 풍미를 담은 커피 바입니다.",
  settings: {
    ...(cafeMochaForestStarterPreset.site.settings ?? {}),
    typography: {
      korean_font_key: "pretendard",
      english_font_key: getDefaultEnglishFontForTemplate("cafe_mocha_forest_a").value,
      font_size_scale_key: "m",
    },
    logo_replaces_name: true,
    footer_notice_1: "Wi-Fi · MELLOW_GUEST",
    footer_notice_2: "Instagram · @mellow",
    footer_notice_3: "디카페인 원두로 변경 가능합니다.",
  },
};
cafeMochaForestStarterPreset.time_sales = [
  {
    key: "americano-morning-deal",
    name: "아메리카노 시즌 특가",
    schedule_type: "once",
    badge_text: "시즌 특가",
    badge_background_color: MELLOW_COLORS.ink,
    time_display_mode: "message",
    time_display_text: "이번 시즌에만",
    targets: [
      { target_item_key: "americano", target_item_name: "아메리카노", sale_price: 3000 },
    ],
  },
  {
    key: "dark-chocolate-brownie-closeout",
    name: "다크 초콜릿 브라우니 재고 마감",
    schedule_type: "once",
    duration_minutes: 60,
    badge_text: "재고 마감",
    badge_background_color: MELLOW_COLORS.ink,
    time_display_mode: "countdown",
    targets: [{ target_item_key: "dark-chocolate-brownie", target_item_name: "다크 초콜릿 브라우니", sale_price: 3200 }],
  },
];
cafeMochaForestStarterPreset.widgets = [
  {
    key: "mocha-forest-image-widget",
    page_key: "main-menu",
    type: "image",
    title: null,
    description: null,
    image_url: "/menu-templates/cafe_mocha_forest_a/mellow-widget-resized.png",
    image_path: null,
    sort_order: 5,
    visible: true,
    settings: {
      aspectRatio: "2:1",
      objectFit: "contain",
      objectPosition: "bottom-right",
      textAlign: "left",
      placement: "flow",
      altText: "mellow 베이커리 일러스트",
    },
  },
];
cafeMochaForestStarterPreset.mixed_content_order = [
  { block_type: "category", page_key: "main-menu", category_key: "signature-coffee", sort_order: 0, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "classic-coffee", sort_order: 1, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "non-coffee", sort_order: 2, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "ade", sort_order: 3, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "bakery", sort_order: 4, visible: true },
  { block_type: "widget", page_key: "main-menu", widget_key: "mocha-forest-image-widget", sort_order: 5, visible: true },
];
cafeMochaForestStarterPreset.pages = [
  {
    key: "main-menu",
    title: "메뉴 페이지 1",
    legacy_section_key: "main_menu",
    categories: [
      {
        key: "signature-coffee",
        name: "forest signature",
        section_key: "main_menu",
        items: [
          item("포레스트 모카", 6500, "다크 초콜릿과 에스프레소에 부드러운 크림을 더한 시그니처 모카", {
            key: "forest-mocha",
            price_note: "ICE ONLY",
            badge_label: "시그니처",
            recommended: true,
          }),
          item("헤이즐넛 크림 라떼", 6300, "구운 헤이즐넛 크림과 진한 에스프레소의 고소한 조화", {
            key: "hazelnut-cream-latte",
            price_note: "ICE ONLY",
            badge_label: "베스트",
            recommended: true,
          }),
          item("말차 클라우드", 6500, "제주 말차 라떼 위에 가벼운 크림을 올린 부드러운 한 잔", {
            key: "matcha-cloud",
            price_note: "ICE ONLY",
          }),
          item("솔티드 크림 모카", 6500, "진한 초콜릿과 에스프레소에 소금 크림을 더한 모카", {key:"salt-cream-mocha"}),
        ],
      },
      {
        key: "classic-coffee",
        name: "espresso",
        section_key: "main_menu",
        items: [
          item("아메리카노", 4000, "다크 초콜릿처럼 묵직한 단맛과 깊은 로스팅 향", {
            key: "americano",
          }),
          item("카페 라떼", 5000, "진한 에스프레소와 고소한 우유의 부드러운 균형", {
            key: "cafe-latte",
          }),
          item("플랫화이트", 5200, "더블 샷과 촘촘한 밀크폼이 어우러진 진한 커피", {
            key: "flat-white",
          }),
          item("메이플 오트 라떼", 5800, "은은한 메이플 단맛과 고소한 오트 밀크의 조화", {
            key: "maple-oat-latte",
          }),
          item("바닐라 크림 콜드브루", 5900, "부드러운 콜드브루 위에 바닐라 크림을 올린 커피", {
            key: "vanilla-cream-cold-brew",
          }),
          item("에스프레소 콘파냐", 4800, "진한 에스프레소 위에 부드러운 생크림을 올린 커피", {key:"espresso-con-panna"}),
        ],
      },
      {
        key: "non-coffee",
        name: "chocolate",
        section_key: "dessert_drink",
        items: [
          item("다크 초콜릿 라떼", 5800, "진한 다크 카카오의 깊고 묵직한 풍미", {
            key: "dark-chocolate-latte",
          }),
          item("솔티드 카라멜 초콜릿", 6200, "진한 초콜릿과 솔티드 카라멜의 달콤짭짤한 조화", {
            key: "salted-caramel-chocolate",
          }),
          item("카카오 오트 밀크", 6000, "카카오와 고소한 오트 밀크를 담은 부드러운 음료", {
            key: "cacao-oat-milk",
          }),
          item("오렌지 모카 밀크", 6100, "부드러운 초콜릿 밀크에 은은한 오렌지 향을 더한 음료", {
            key: "orange-mocha-milk",
          }),
        ],
      },
      {
        key: "ade",
        name: "tea & ade",
        section_key: "dessert_drink",
        items: [
          item("블랙티 플럼 에이드", 5800, "홍차와 자두의 산뜻한 향을 담은 탄산 에이드", { key: "black-tea-plum-ade" }),
          item("레몬 진저 티", 5500, "레몬과 생강을 따뜻하게 우려낸 향긋한 티", { key: "lemon-ginger-tea" }),
          item("캐모마일 애플 티", 5500, "캐모마일과 사과 향이 편안하게 어우러진 블렌드 티", { key: "chamomile-apple-tea" }),
          item("히비스커스 베리 티", 5500, "히비스커스와 베리의 새콤한 향이 어우러진 블렌드 티", {key:"hibiscus-berry-tea"}),
        ],
      },
      {
        key: "bakery",
        name: "dessert",
        section_key: "dessert_drink",
        items: [
          item("다크 초콜릿 브라우니", 4500, "진한 다크 초콜릿을 넣어 촉촉하게 구운 브라우니", { key: "dark-chocolate-brownie" }),
          item("헤이즐넛 휘낭시에", 3800, "구운 헤이즐넛과 버터 풍미가 진한 휘낭시에", { key: "hazelnut-financier" }),
          item("포레스트 티라미수", 6200, "에스프레소와 다크 카카오를 층층이 담은 티라미수", { key: "forest-tiramisu" }),
          item("헤이즐넛 쿠키", 3800, "구운 헤이즐넛과 초콜릿을 넣어 바삭하게 구운 쿠키", {key:"hazelnut-cookie"}),
        ],
      },
    ],
  },
];

const cafeBrewChapterStarterPreset: StarterPreset = {
  key: "cafe",
  template_key: "cafe_brew_chapter_a",
  site: {
    ...CAFE_DESIGN_A_STITCH_SAMPLE.site,
    restaurant_name: "MAISON ECLAT",
    intro_title: "MAISON ECLAT",
    menu_cover_title: "MAISON ECLAT",
    brand_description: "계절의 흐름과 식재료의 결을 한 접시씩 섬세하게 풀어내는 컨템포러리 다이닝입니다.",
    intro_description: "계절의 흐름과 식재료의 결을 한 접시씩 섬세하게 풀어내는 컨템포러리 다이닝입니다.",
    menu_cover_description: "계절의 흐름과 식재료의 결을 한 접시씩 섬세하게 풀어내는 컨템포러리 다이닝입니다.",
    cover_image_url: BREW_CHAPTER_COVER_IMAGE,
    settings: {
      ...(CAFE_DESIGN_A_STITCH_SAMPLE.site.settings ?? {}),
      footer_notice_1: "DINNER · 17:30–22:00",
      footer_notice_2: "Reservation · @maison.eclat",
      footer_notice_3: "알레르기 및 식이 제한은 주문 전 직원에게 알려주세요.",
    },
  },
  featured_item_name: "에클라 시그니처 코스",
  featured_item_key: "eclat-signature-course",
  featured_slides: [
    {
      id: "brew-chapter-featured-eclat-signature-course",
      image_url: BREW_CHAPTER_COVER_IMAGE,
      image_path: null,
      featured_item_key: "eclat-signature-course",
      featured_item_name: "에클라 시그니처 코스",
      sort_order: 0,
    },
  ],
  time_sales: [
    {
      key: "season-dinner-course-early-dining",
      name: "시즌 디너 코스 EARLY DINING",
      schedule_type: "daily_window",
      daily_start_time: "17:30:00",
      daily_end_time: "18:30:00",
      badge_text: "EARLY DINING",
      badge_background_color: "#263A31",
      time_display_mode: "message_and_countdown",
      time_display_text: "18:30 이전 주문 시 적용",
      targets: [
        { target_item_key: "season-dinner-course", target_item_name: "시즌 디너 코스", sale_price: 98000 },
      ],
    },
  ],
  mixed_content_order: [
    { block_type: "category", page_key: "menu-book", category_key: "tasting-course", sort_order: 0, visible: true },
    { block_type: "category", page_key: "menu-book", category_key: "starter", sort_order: 1, visible: true },
    { block_type: "category", page_key: "menu-book", category_key: "main", sort_order: 2, visible: true },
    { block_type: "category", page_key: "menu-book", category_key: "dessert", sort_order: 3, visible: true },
    { block_type: "category", page_key: "menu-book", category_key: "pairing", sort_order: 4, visible: true },
  ],
  sample_items_visible: true,
  chefs: [],
  events: [],
  socialLinks: [],
  pages: [
    {
      key: "menu-book",
      title: "MENU",
      legacy_section_key: "main_menu",
      categories: [
        {
          key: "tasting-course",
          name: "TASTING COURSE",
          section_key: "main_menu",
          items: [
            item("에클라 시그니처 코스", 145000, "계절의 흐름을 담은 여섯 가지 코스와 메인, 디저트 구성", {
              key: "eclat-signature-course",
              set_name: "ÉCLAT SIGNATURE COURSE",
              badge_label: "SIGNATURE",
              recommended: true,
              image_url: BREW_CHAPTER_SIGNATURE_ITEM_IMAGE,
            }),
            item("시즌 디너 코스", 118000, "제철 식재료의 질감과 온도를 차분하게 풀어낸 디너 코스", {
              key: "season-dinner-course",
              set_name: "SEASONAL DINNER COURSE",
              badge_label: "BEST",
            }),
            item("베지터블 테이스팅", 105000, "채소와 허브, 곡물의 풍미를 중심으로 구성한 테이스팅 코스", {
              key: "vegetable-tasting",
              set_name: "VEGETABLE TASTING",
            }),
            item("시푸드 테이스팅", 145000, "제철 해산물의 풍미를 여섯 접시로 풀어낸 코스", {key:"seafood-tasting",set_name:"SEAFOOD TASTING"}),
          ],
        },
        {
          key: "starter",
          name: "STARTER",
          section_key: "main_menu",
          items: [
            item("숙성 방어와 유자", 28000, "숙성한 방어와 유자 향, 무 피클을 곁들인 스타터", {
              key: "aged-yellowtail-yuzu",
              set_name: "AGED YELLOWTAIL & YUZU",
              badge_label: "NEW",
              image_url: BREW_CHAPTER_STARTER_ITEM_IMAGE,
            }),
            item("화이트 아스파라거스", 26000, "화이트 아스파라거스와 헤이즐넛, 가벼운 버터 소스", {
              key: "white-asparagus",
              set_name: "WHITE ASPARAGUS",
              is_sold_out: true,
            }),
            item("랍스터 비스크", 32000, "랍스터 향을 진하게 우려낸 비스크와 허브 오일", {
              key: "lobster-bisque",
              set_name: "LOBSTER BISQUE",
            }),
            item("비트 타르타르", 24000, "천천히 구운 비트와 사과, 홀스래디시 크림", {key:"beet-tartare",set_name:"BEET TARTARE"}),
          ],
        },
        {
          key: "main",
          name: "MAIN",
          section_key: "main_menu",
          items: [
            item("오리 가슴살과 체리", 46000, "천천히 익힌 오리 가슴살과 체리 소스, 구운 비트", {
              key: "duck-breast-cherry",
              set_name: "DUCK BREAST & CHERRY",
            }),
            item("한우 채끝과 셀러리악", 58000, "숯불에 구운 한우 채끝과 셀러리악 퓌레", {
              key: "hanwoo-striploin-celeriac",
              set_name: "HANWOO STRIPLOIN & CELERIAC",
              image_url: BREW_CHAPTER_MAIN_ITEM_IMAGE,
            }),
            item("제철 생선과 샤프란", 44000, "제철 생선과 샤프란 소스, 펜넬", {
              key: "seasonal-fish-saffron",
              set_name: "MARKET FISH & SAFFRON",
              price_label: "MARKET PRICE",
            }),
            item("양 등심과 허브", 49000, "허브 향을 더한 양 등심과 구운 뿌리채소", {key:"lamb-loin",set_name:"LAMB LOIN & HERBS"}),
          ],
        },
        {
          key: "dessert",
          name: "DESSERT",
          section_key: "dessert_drink",
          items: [
            item("바닐라 밀푀유", 16000, "바닐라 크림과 캐러멜라이즈드 페이스트리", {
              key: "vanilla-mille-feuille",
              set_name: "VANILLA MILLE-FEUILLE",
            }),
            item("다크 초콜릿 테린", 18000, "카카오의 깊은 풍미와 올리브 오일, 소금", {
              key: "dark-chocolate-terrine",
              set_name: "DARK CHOCOLATE TERRINE",
            }),
            item("제철 과일 파블로바", 17000, "제철 과일과 머랭, 가벼운 허브 크림", {
              key: "seasonal-fruit-pavlova",
              set_name: "SEASONAL FRUIT PAVLOVA",
            }),
            item("레몬 무스", 16000, "레몬 커드와 가벼운 무스, 바삭한 크럼블", {key:"lemon-mousse",set_name:"LEMON MOUSSE"}),
          ],
        },
        {
          key: "pairing",
          name: "PAIRING",
          section_key: "dessert_drink",
          price_columns: [
            { key: "three-glasses", label: "3 GLASSES" },
            { key: "five-glasses", label: "5 GLASSES" },
          ],
          items: [
            item("와인 페어링", 68000, "코스 흐름에 맞춘 다섯 잔의 와인 페어링", {
              key: "wine-pairing-five-glasses",
              set_name: "WINE PAIRING",
              price_column_values: [
                { key: "three-glasses", price: 42000 },
                { key: "five-glasses", price: 68000 },
              ],
            }),
            item("논알코올 페어링", 38000, "발효 음료와 차, 허브로 구성한 논알코올 페어링", {
              key: "non-alcohol-pairing",
              set_name: "ZERO-PROOF PAIRING",
              price_column_values: [
                { key: "three-glasses", price: 24000 },
                { key: "five-glasses", price: 38000 },
              ],
            }),
            item("티 페어링", 28000, "메뉴의 향과 온도에 맞춘 세 가지 티 페어링", {
              key: "tea-pairing",
              set_name: "TEA PAIRING",
              price_column_values: [
                { key: "three-glasses", price: 18000 },
                { key: "five-glasses", price: 28000 },
              ],
            }),
            item("스파클링 페어링", 38000, "코스에 어울리는 세 가지 스파클링 와인", {key:"sparkling-pairing",set_name:"SPARKLING PAIRING"}),
          ],
        },
      ],
    },
  ],
};

cafeSundayLineStarterPreset.site = {
  ...cafeSundayLineStarterPreset.site,
  restaurant_name: "Mello Crema",
  intro_title: "Mello Crema",
  menu_cover_title: "Mello Crema",
  menu_cover_label: "COFFEE & CREAM",
  cover_image_url: "/menu-templates/cafe_sunday_line_a/mello-crema-cream-latte.png",
  about_description: "부드러운 크림과 깊은 커피 향으로 일상에 편안한 한 잔을 더합니다.",
  brand_description: "진한 에스프레소에 부드러운 크림을 올리고, 매일 구운 베이커리를 곁들입니다. 좋아하는 한 잔과 함께 일상에 작은 여유를 전하는 멜로크레마입니다.",
  intro_description: "에스프레소와 크림, 갓 구운 베이커리를 느긋하게 즐기는 카페입니다.",
  menu_cover_description: "에스프레소와 크림, 갓 구운 베이커리를 느긋하게 즐기는 카페입니다.",
  settings: {
    ...(cafeSundayLineStarterPreset.site.settings ?? {}),
    typography: { korean_font_key: "pretendard", english_font_key: "alata", font_size_scale_key: "m" },
    footer_notice_1: "Wi-Fi · MELLO_CREMA_GUEST",
    footer_notice_2: "Instagram · @mello.crema",
    footer_notice_3: "반려동물은 야외 좌석만 이용 가능합니다.",
  },
};
cafeSundayLineStarterPreset.featured_item_name = "멜로우 크림 라떼";
cafeSundayLineStarterPreset.featured_item_key = "mello-cream-latte";
cafeSundayLineStarterPreset.featured_slides = [
  {
    id: "mello-crema-featured-cream-latte",
    image_url: "/menu-templates/cafe_sunday_line_a/mello-crema-cream-latte.png",
    image_path: null,
    featured_item_key: "mello-cream-latte",
    featured_item_name: "멜로우 크림 라떼",
    sort_order: 0,
  },
  {
    id: "mello-crema-featured-brown-sugar-latte",
    image_url: "/menu-templates/cafe_sunday_line_a/mello-crema-brown-sugar-latte.png",
    image_path: null,
    featured_item_key: "brown-sugar-cream-latte",
    featured_item_name: "브라운 슈가 크림 라떼",
    sort_order: 1,
  },
];
cafeSundayLineStarterPreset.time_sales = [
  {
    key: "americano-morning-deal",
    name: "아메리카노 시즌 특가",
    schedule_type: "once",
    badge_text: "시즌 특가",
    badge_background_color: "#F76A03",
    time_display_mode: "message",
    time_display_text: "이번 시즌에만",
    targets: [
      { target_item_key: "americano", target_item_name: "아메리카노", target_price_column_key: "hot", sale_price: 3500 },
      { target_item_key: "americano", target_item_name: "아메리카노", target_price_column_key: "ice", sale_price: 4000 },
    ],
  },
  {
    key: "brown-butter-scone-closeout",
    name: "브라운 버터 스콘 재고 마감",
    schedule_type: "once",
    duration_minutes: 60,
    badge_text: "재고 마감",
    badge_background_color: "#F76A03",
    time_display_mode: "countdown",
    targets: [
      { target_item_key: "brown-butter-scone", target_item_name: "브라운 버터 스콘", sale_price: 3800 },
    ],
  },
];
cafeSundayLineStarterPreset.mixed_content_order = [
  { block_type: "category", page_key: "main-menu", category_key: "signature", sort_order: 0, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "coffee", sort_order: 1, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "non-coffee", sort_order: 2, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "tea-ade", sort_order: 3, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "bakery-dessert", sort_order: 4, visible: true },
];
cafeSundayLineStarterPreset.pages = [
  {
    key: "main-menu",
    title: "메뉴 페이지 1",
    legacy_section_key: "main_menu",
    categories: [
      {
        key: "signature",
        name: "Signature Coffee",
        section_key: "main_menu",
        items: [
          item("멜로우 크림 라떼", 6500, "고소한 크림과 에스프레소를 부드럽게 즐기는 시그니처 라떼", {
            key: "mello-cream-latte",
            badge_label: "SIGNATURE",
            recommended: true,
          }),
          item("솔티드 메이플 라떼", 6800, "메이플의 은은한 단맛과 소금 크림을 더한 라떼", {
            key: "salted-maple-latte",
            badge_label: "BEST",
          }),
          item("오렌지 바닐라 콜드브루", 6800, "오렌지 향과 바닐라 크림을 더한 부드러운 콜드브루", {
            key: "orange-vanilla-cold-brew",
            badge_label: "NEW",
          }),
          item("브라운 슈가 크림 라떼", 6800, "브라운 슈가의 깊은 단맛과 부드러운 크림이 어우러진 라떼", { key: "brown-sugar-cream-latte" }),
        ],
      },
      {
        key: "coffee",
        name: "Coffee",
        section_key: "main_menu",
        price_columns: [
          { key: "hot", label: "HOT" },
          { key: "ice", label: "ICE" },
        ],
        items: [
          item("아메리카노", 4500, "균형 잡힌 고소함과 깔끔한 끝맛", {
            key: "americano",
            price_column_values: [
              { key: "hot", price: 4500 },
              { key: "ice", price: 5000 },
            ],
          }),
          item("카페 라떼", 5500, "진한 에스프레소와 부드러운 우유", {
            key: "cafe-latte",
            price_column_values: [
              { key: "hot", price: 5500 },
              { key: "ice", price: 6000 },
            ],
          }),
          item("플랫화이트", 5300, "진한 에스프레소와 촘촘한 밀크폼의 조화", {
            key: "flat-white",
          }),
          item("바닐라 라떼", 5800, "바닐라 빈의 은은한 향을 더한 부드러운 카페 라떼", { key: "vanilla-latte" }),
        ],
      },
      {
        key: "non-coffee",
        name: "Non-coffee",
        section_key: "main_menu",
        price_columns: [
          { key: "hot", label: "HOT" },
          { key: "ice", label: "ICE" },
        ],
        items: [
          item("말차 크림 라떼", 6500, "제주 말차와 담백한 크림의 조화", {
            key: "matcha-cream-latte",
            price_column_values: [
              { key: "hot", price: 6500 },
              { key: "ice", price: 7000 },
            ],
          }),
          item("다크 초콜릿 밀크", 6000, "진한 다크 초콜릿과 부드러운 우유를 담은 음료", {
            key: "dark-chocolate-milk",
          }),
        ],
      },
      {
        key: "tea-ade",
        name: "Tea & Ade",
        section_key: "dessert_drink",
        items: [
          item("자몽 로즈마리 에이드", 6300, "생자몽과 로즈마리 향이 산뜻한 에이드", {
            key: "grapefruit-rosemary-ade",
          }),
          item("캐모마일 시트러스 티", 5800, "캐모마일과 감귤 향을 담은 블렌드 티", {
            key: "chamomile-citrus-tea",
          }),
          item("얼그레이 피치 티", 5800, "얼그레이 향과 복숭아의 은은한 단맛", {
            key: "earl-grey-peach-tea",
          }),
          item("레몬 민트 에이드", 6200, "상큼한 레몬과 산뜻한 민트를 담은 탄산 에이드", { key: "lemon-mint-ade" }),
        ],
      },
      {
        key: "bakery-dessert",
        name: "Bakery & Dessert",
        section_key: "dessert_drink",
        items: [
          item("브라운 버터 스콘", 4800, "고소한 브라운 버터 풍미의 바삭한 스콘", {
            key: "brown-butter-scone",
          }),
          item("레몬 마들렌", 3800, "레몬 향을 담아 촉촉하게 구운 마들렌", {
            key: "lemon-madeleine",
          }),
          item("피칸 카라멜 타르트", 6200, "고소한 피칸과 카라멜을 담은 바삭한 타르트", {
            key: "pecan-caramel-tart",
          }),
          item("바닐라 푸딩", 5500, "바닐라 빈과 생크림으로 부드럽게 만든 푸딩", {
            key: "vanilla-pudding",
          }),
          item("당근 크림치즈 케이크", 6200, "향신료를 더한 당근 케이크와 부드러운 크림치즈", {
            key: "carrot-cream-cheese-cake",
          }),
          item("피스타치오 쿠키", 3800, "피스타치오를 듬뿍 넣어 고소하게 구운 쿠키", {
            key: "pistachio-cookie",
          }),
        ],
      },
    ],
  },
];

const cafeVanGoghStarterPreset: StarterPreset = cloneStarterPresetForTemplate(cafeSundayLineStarterPreset, "cafe_van_gogh_a");

// Van Gogh renewal (2026-12-16): an Italian trattoria on the same top-row list shell.
// Only preview-settable design values (colours, fonts, chips, decorations) change its look.
const VAN_GOGH_RED = "#C8191F";
cafeVanGoghStarterPreset.site = {
  ...cafeVanGoghStarterPreset.site,
  restaurant_name: "VAN GOGH",
  restaurant_category: "이탈리안",
  restaurant_type: "restaurant",
  intro_title: "VAN GOGH",
  menu_cover_title: "VAN GOGH",
  brand_description: "매일 아침 뽑은 생면과 장작 화덕에서 구운 피자를 내는 동네 트라토리아입니다. 이탈리아 시골 식당처럼 편하게 나눠 먹는 한 끼를 준비합니다.",
  intro_description: "직접 뽑은 생면과 화덕 피자를 내는 동네 트라토리아입니다.",
  menu_cover_description: "직접 뽑은 생면과 화덕 피자를 내는 동네 트라토리아입니다.",
  about_description: "제철 재료와 오래 끓인 소스로 이탈리아 가정식의 편안한 맛을 냅니다.",
  cover_image_url: "",
  settings: {
    ...(cafeVanGoghStarterPreset.site.settings ?? {}),
    footer_notice_1: "브레이크 타임 15:00 – 17:00",
    footer_notice_2: "모든 파스타는 매일 아침 직접 뽑은 생면으로 만들어요.",
    footer_notice_3: "Instagram · @vangogh.trattoria",
    typography: {
      korean_font_key: "pretendard",
      english_font_key: "yeseva-one",
      font_size_scale_key: "m",
    },
  },
};
// Category underline and thin rules between dishes, as on a printed trattoria menu.
cafeVanGoghStarterPreset.decorations = {
  categoryUnderline: { visible: true, color: "#D9D9D9" },
  itemDivider: { visible: true, color: "#D9D9D9" },
  priceLeader: { visible: false },
  columnDivider: { visible: false },
};
// Red store and dish names; category names and option columns in near-black (the Order button follows this ink); prices in gray.
cafeVanGoghStarterPreset.design_overrides = {
  backgroundColor: "#FAFAF8",
  koreanFont: "pretendard",
  englishFont: "yeseva-one",
  textColorGroupsVersion: 2,
  textColors: {
    brand: VAN_GOGH_RED,
    category: "#2B2B2B",
    product: VAN_GOGH_RED,
    price: "#4A4A4A",
    representative: "#4A4A4A",
    supporting: "#757575",
    information: "#6B6B6B",
  },
  chipColors: {
    generalBackground: VAN_GOGH_RED,
    generalText: "#FFFFFF",
    saleBackground: VAN_GOGH_RED,
    saleText: "#FFFFFF",
  },
};
cafeVanGoghStarterPreset.widgets = [];
cafeVanGoghStarterPreset.time_sales = [
  {
    key: "carbonara-lunch",
    name: "카르보나라 시즌 특가",
    schedule_type: "once",
    badge_text: "SPECIALE",
    badge_background_color: VAN_GOGH_RED,
    time_display_mode: "message",
    time_display_text: "이번 시즌에만",
    targets: [
      { target_item_key: "carbonara", target_item_name: "카르보나라", sale_price: 15000 },
    ],
  },
  {
    key: "tiramisu-last-call",
    name: "티라미수 오늘 마지막 주문",
    schedule_type: "once",
    duration_minutes: 60,
    badge_text: "LAST CALL",
    badge_background_color: VAN_GOGH_RED,
    time_display_mode: "countdown",
    targets: [
      { target_item_key: "tiramisu", target_item_name: "티라미수", sale_price: 7000 },
    ],
  },
];
cafeVanGoghStarterPreset.mixed_content_order = [
  { block_type: "category", page_key: "main-menu", category_key: "antipasti", sort_order: 0, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "pasta", sort_order: 1, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "pizza", sort_order: 2, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "secondi", sort_order: 3, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "dolci", sort_order: 4, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "bevande", sort_order: 5, visible: true },
];
cafeVanGoghStarterPreset.pages = [
  {
    key: "main-menu",
    title: "메뉴 페이지 1",
    legacy_section_key: "main_menu",
    categories: [
      {
        key: "antipasti",
        name: "ANTIPASTI",
        section_key: "main_menu",
        items: [
          item("부라타 카프레제", 19000, "갓 만든 부라타 치즈를 가르면 흘러나오는 크림에 제철 토마토와 바질, 엑스트라 버진 올리브유를 곁들였습니다", { key: "burrata-caprese", image_url: "/menu-templates/cafe_van_gogh_a/burrata-caprese.jpg" }),
          item("프로슈토 에 멜로네", 21000, "18개월 숙성한 파르마산 프로슈토를 달콤한 멜론 위에 얹어 짭조름함과 단맛을 함께 즐기는 전채입니다", { key: "prosciutto-melone", image_url: "/menu-templates/cafe_van_gogh_a/prosciutto-melone.jpg" }),
          item("브루스케타 트리오", 14000, "구운 사워도우 위에 토마토 바질, 버섯 트러플, 리코타 꿀 세 가지 토핑을 올려 한 입씩 나눠 먹기 좋습니다", { key: "bruschetta-trio", image_url: "/menu-templates/cafe_van_gogh_a/bruschetta-trio.jpg" }),
          item("아란치니", 13000, "라구 소스와 모차렐라를 채운 리소토 볼을 바삭하게 튀겨 매콤한 아라비아타 소스와 함께 냅니다", { key: "arancini", image_url: "/menu-templates/cafe_van_gogh_a/arancini.jpg" }),
        ],
      },
      {
        key: "pasta",
        name: "PASTA",
        section_key: "main_menu",
        items: [
          item("카초 에 페페", 18000, "생면 톤나렐리에 페코리노 로마노와 굵게 간 후추만으로 맛을 낸 로마식 파스타로 단순하지만 깊은 맛입니다", { key: "cacio-e-pepe", image_url: "/menu-templates/cafe_van_gogh_a/cacio-e-pepe.jpg" }),
          item("카르보나라", 19000, "관찰레와 달걀 노른자, 페코리노 치즈로 크림 없이 진하게 만드는 정통 방식의 카르보나라입니다", { key: "carbonara", image_url: "/menu-templates/cafe_van_gogh_a/carbonara.jpg" }),
          item("봉골레", 21000, "바지락을 화이트 와인과 마늘로 쪄 낸 국물에 링귀네를 버무리고 이탈리안 파슬리로 향을 더했습니다", { key: "vongole", image_url: "/menu-templates/cafe_van_gogh_a/vongole.jpg" }),
          item("탈리아텔레 알 라구", 22000, "소고기와 돼지고기를 레드 와인에 네 시간 동안 끓인 볼로냐식 라구를 넓은 생면 탈리아텔레에 얹었습니다", { key: "tagliatelle-ragu", image_url: "/menu-templates/cafe_van_gogh_a/tagliatelle-ragu.jpg" }),
        ],
      },
      {
        key: "pizza",
        name: "PIZZA",
        section_key: "main_menu",
        items: [
          item("마르게리타", 18000, "산 마르차노 토마토 소스와 생 모차렐라, 바질만 올려 장작 화덕에서 90초 동안 구워 낸 나폴리 피자입니다", { key: "margherita", image_url: "/menu-templates/cafe_van_gogh_a/margherita.jpg" }),
          item("디아볼라", 20000, "매콤한 살라미와 칼라브리아 고추 오일을 더해 끝맛이 알싸하게 남는 피자로 맥주와 잘 어울립니다", { key: "diavola", image_url: "/menu-templates/cafe_van_gogh_a/diavola.jpg" }),
          item("콰트로 포르마지", 22000, "모차렐라, 고르곤졸라, 탈레지오, 파르미지아노 네 가지 치즈를 올리고 꿀을 곁들여 단짠으로 즐깁니다", { key: "quattro-formaggi", image_url: "/menu-templates/cafe_van_gogh_a/quattro-formaggi.jpg" }),
          item("프로슈토 에 루콜라", 23000, "화덕에서 막 나온 피자 위에 프로슈토와 루콜라, 파르미지아노를 듬뿍 얹어 신선하게 마무리했습니다", { key: "prosciutto-rucola", image_url: "/menu-templates/cafe_van_gogh_a/prosciutto-rucola.jpg" }),
        ],
      },
      {
        key: "secondi",
        name: "SECONDI",
        section_key: "dessert_drink",
        items: [
          item("비스테카 알라 피오렌티나", 58000, "두툼한 티본 스테이크를 숯불에 구워 굵은 소금과 로즈메리, 올리브유만으로 피렌체식으로 냅니다", { key: "bistecca", image_url: "/menu-templates/cafe_van_gogh_a/bistecca.jpg", price_note: "WITH SIDE" }),
          item("살팀보카", 29000, "얇게 편 송아지 고기에 프로슈토와 세이지를 얹어 버터와 화이트 와인 소스로 부드럽게 익혔습니다", { key: "saltimbocca", image_url: "/menu-templates/cafe_van_gogh_a/saltimbocca.jpg", price_note: "WITH SIDE" }),
          item("오소부코", 34000, "송아지 정강이를 채소와 토마토에 오래 끓여 뼈 속 골수까지 부드럽게 즐기는 밀라노식 찜 요리입니다", { key: "ossobuco", image_url: "/menu-templates/cafe_van_gogh_a/ossobuco.jpg", price_note: "WITH SIDE" }),
          item("해산물 그릴", 32000, "오늘 들어온 새우와 오징어, 흰살생선을 숯불에 굽고 레몬과 허브 살사 베르데를 곁들였습니다", { key: "grigliata-mare", image_url: "/menu-templates/cafe_van_gogh_a/grigliata-mare.jpg", price_note: "WITH SIDE" }),
        ],
      },
      {
        key: "dolci",
        name: "DOLCI",
        section_key: "dessert_drink",
        items: [
          item("티라미수", 9000, "에스프레소에 적신 사보이아르디와 마스카르포네 크림을 겹겹이 쌓아 하루 동안 숙성한 하우스 티라미수입니다", { key: "tiramisu", image_url: "/menu-templates/cafe_van_gogh_a/tiramisu.jpg" }),
          item("판나코타", 8000, "바닐라 빈을 넣어 부드럽게 굳힌 크림 푸딩에 새콤한 베리 콤포트를 얹어 산뜻하게 마무리합니다", { key: "panna-cotta", image_url: "/menu-templates/cafe_van_gogh_a/panna-cotta.jpg" }),
          item("칸놀리", 8000, "바삭한 원통 모양 과자 안에 리코타 크림과 피스타치오, 초콜릿 칩을 채운 시칠리아 디저트입니다", { key: "cannoli", image_url: "/menu-templates/cafe_van_gogh_a/cannoli.jpg" }),
          item("아포가토", 7000, "바닐라 젤라토 위에 갓 추출한 에스프레소를 부어 따뜻함과 차가움을 한 번에 즐기는 디저트입니다", { key: "affogato", image_url: "/menu-templates/cafe_van_gogh_a/affogato.jpg" }),
        ],
      },
      {
        key: "bevande",
        name: "BEVANDE",
        section_key: "dessert_drink",
        items: [
          item("하우스 레드 와인", 9000, "토스카나 산조베제로 만든 글라스 와인으로 붉은 과실 향과 부드러운 탄닌이 라구 파스타와 잘 어울립니다", { key: "house-red-wine" }),
          item("하우스 화이트 와인", 9000, "산뜻한 산미의 피노 그리지오 글라스 와인으로 봉골레와 해산물 요리에 잘 어울립니다", { key: "house-white-wine" }),
          item("프로세코", 11000, "베네토에서 온 가볍고 섬세한 기포의 스파클링 와인으로 식전주로 즐기기 좋습니다", { key: "prosecco" }),
          item("아페롤 스프리츠", 13000, "아페롤과 프로세코, 탄산수에 오렌지 슬라이스를 띄운 쌉싸름하고 상큼한 이탈리아 식전 칵테일입니다", { key: "aperol-spritz" }),
          item("레모나타", 7000, "시칠리아 레몬을 직접 짜서 탄산수와 섞은 논알코올 레모네이드로 입안을 개운하게 합니다", { key: "limonata" }),
          item("에스프레소", 4000, "식사 끝에 마시기 좋은 진하고 짧은 이탈리아식 에스프레소 한 잔입니다", { key: "espresso" }),
        ],
      },
    ],
  },
];

cafeRoundFocusStarterPreset.site = {
  ...cafeRoundFocusStarterPreset.site,
  restaurant_name: "ROSY ORANGE",
  restaurant_category: "바/주점",
  restaurant_type: "pub_bar",
  intro_title: "ROSY ORANGE",
  menu_cover_title: "ROSY ORANGE",
  brand_description: "선명한 시트러스와 깊은 스피릿이 어우러지는 감각적인 칵테일 바입니다.",
  intro_description: "선명한 시트러스와 깊은 스피릿이 어우러지는 감각적인 칵테일 바입니다.",
  menu_cover_description: "선명한 시트러스와 깊은 스피릿이 어우러지는 감각적인 칵테일 바입니다.",
  cover_image_url: "",
  settings: {
    ...(cafeRoundFocusStarterPreset.site.settings ?? {}),
    typography: {
      korean_font_key: "pretendard",
      english_font_key: "aboreto",
      font_size_scale_key: "m",
    },
    footer_notice_1: "Wi-Fi · ROSY_GUEST",
    footer_notice_2: "Instagram · @rosy.orange",
    footer_notice_3: "논알코올 칵테일로 변경 가능합니다.",
  },
};
cafeRoundFocusStarterPreset.menu_cover_enabled = false;
cafeRoundFocusStarterPreset.featured_item_name = undefined;
cafeRoundFocusStarterPreset.featured_item_key = undefined;
cafeRoundFocusStarterPreset.featured_slides = [];
cafeRoundFocusStarterPreset.widgets = [];
cafeRoundFocusStarterPreset.time_sales = [
  {
    key: "classic-highball-happy-hour",
    name: "클래식 하이볼 시즌 특가",
    schedule_type: "once",
    badge_text: "SPECIAL",
    badge_background_color: "#F47A32",
    time_display_mode: "message",
    time_display_text: "이번 시즌에만",
    targets: [
      { target_item_key: "classic-highball", target_item_name: "클래식 하이볼", sale_price: 7000 },
    ],
  },
  {
    key: "truffle-fries-last-call",
    name: "트러플 감자튀김 라스트 콜",
    schedule_type: "once",
    duration_minutes: 60,
    badge_text: "LAST CALL",
    badge_background_color: "#F47A32",
    time_display_mode: "countdown",
    targets: [
      { target_item_key: "truffle-fries", target_item_name: "트러플 감자튀김", sale_price: 7000 },
    ],
  },
];
cafeRoundFocusStarterPreset.mixed_content_order = [
  { block_type: "category", page_key: "main-menu", category_key: "signature-cocktails", sort_order: 0, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "highball", sort_order: 1, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "wine-beer", sort_order: 2, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "zero-proof", sort_order: 3, visible: true },
  { block_type: "category", page_key: "main-menu", category_key: "bar-bites", sort_order: 4, visible: true },
];
cafeRoundFocusStarterPreset.pages = [
  {
    key: "main-menu",
    title: "메뉴 페이지 1",
    legacy_section_key: "main_menu",
    categories: [
      {
        key: "signature-cocktails",
        name: "SIGNATURE COCKTAILS",
        section_key: "main_menu",
        items: [
          item("로지 오렌지", 14000, "오렌지 비터와 허브, 스파클링 와인이 어우러진 시그니처 칵테일", {
            key: "rosy-orange",
            badge_label: "SIGNATURE",
            image_url: "/menu-templates/cafe_round_focus_a/rosy-orange-cocktail.jpg",
          }),
          item("브라운 슈가 러시안", 15000, "보드카와 커피 리큐어에 브라운 슈가 크림을 더한 부드러운 칵테일", {
            key: "brown-sugar-russian",
            badge_label: "BEST",
            image_url: "/menu-templates/cafe_round_focus_a/brown-sugar-russian.jpg",
          }),
          item("바질 진 토닉", 13500, "진과 토닉에 바질과 라임 향을 더한 산뜻한 시그니처", {
            key: "basil-gin-tonic",
            badge_label: "NEW",
            image_url: "/menu-templates/cafe_round_focus_a/basil-gin-tonic.jpg",
          }),
          item("블러드 오렌지 스프리츠", 14000, "블러드 오렌지와 스파클링 와인의 산뜻한 만남", {key:"blood-orange-spritz", image_url: STARTER_PLACEHOLDERS.item}),
        ],
      },
      {
        key: "highball",
        name: "HIGHBALL",
        section_key: "main_menu",
        items: [
          item("클래식 하이볼", 9000, "위스키와 탄산을 깔끔하게 즐기는 정통 하이볼", {
            key: "classic-highball",
          }),
          item("유자 진저 하이볼", 10500, "유자의 산뜻함과 진저의 알싸함을 더한 하이볼", {
            key: "yuja-ginger-highball",
          }),
          item("얼그레이 하이볼", 11000, "얼그레이 향과 위스키가 은은하게 이어지는 하이볼", {
            key: "earl-grey-highball",
          }),
          item("피치 우롱 하이볼", 10500, "복숭아의 달콤함과 우롱차의 깊은 향을 담은 하이볼", {
            key: "peach-oolong-highball",
          }),
        ],
      },
      {
        key: "wine-beer",
        name: "WINE & BEER",
        section_key: "main_menu",
        items: [
          item("하우스 레드 와인", 9000, "잘 익은 붉은 과실 향과 부드러운 탄닌의 글라스 와인", {
            key: "house-red-wine",
          }),
          item("하우스 화이트 와인", 9000, "산뜻한 산미와 가벼운 꽃향이 어우러진 글라스 와인", {
            key: "house-white-wine",
          }),
          item("스파클링 와인", 11000, "섬세한 기포와 드라이한 마무리가 돋보이는 스파클링", {
            key: "sparkling-wine",
          }),
          item("크래프트 라거", 8500, "고소한 몰트와 산뜻한 홉 향의 청량한 라거", {
            key: "craft-lager",
          }),
        ],
      },
      {
        key: "zero-proof",
        name: "ZERO PROOF",
        section_key: "dessert_drink",
        items: [
          item("로지 시트러스 소다", 7500, "오렌지와 자몽을 탄산으로 가볍게 즐기는 시트러스 소다", {
            key: "rosy-citrus-soda",
          }),
          item("진저 라임 토닉", 7000, "생강의 알싸함과 라임의 산미가 또렷한 토닉", {
            key: "ginger-lime-tonic",
          }),
          item("얼그레이 피치 티", 6500, "베르가못 향과 복숭아의 달콤함이 어우러진 아이스 티", {
            key: "earl-grey-peach-tea",
          }),
          item("무알코올 모히토", 8000, "민트와 라임을 시원하게 살린 제로 프루프 모히토", {
            key: "virgin-mojito",
          }),
        ],
      },
      {
        key: "bar-bites",
        name: "BAR BITES",
        section_key: "dessert_drink",
        items: [
          item("트러플 감자튀김", 9000, "바삭한 감자튀김에 트러플 향과 파르메산을 더한 안주", {
            key: "truffle-fries",
            image_url: "/menu-templates/cafe_round_focus_a/truffle-fries.jpg",
          }),
          item("하몽 & 올리브", 12000, "짭조름한 하몽과 허브에 절인 올리브 플레이트", {
            key: "jamon-olives",
            image_url: "/menu-templates/cafe_round_focus_a/jamon-olives.jpg",
          }),
          item("스파이시 치킨 윙", 14000, "매콤달콤한 글레이즈를 입혀 구운 치킨 윙", {
            key: "spicy-chicken-wings",
            image_url: "/menu-templates/cafe_round_focus_a/spicy-chicken-wings.jpg",
          }),
          item("치즈 플래터", 18000, "세 가지 치즈와 크래커, 제철 과일을 곁들인 플래터", {
            key: "cheese-platter",
            image_url: "/menu-templates/cafe_round_focus_a/cheese-platter.jpg",
          }),
        ],
      },
    ],
  },
];

const cafeNoirAStarterPreset: StarterPreset = {
  key: "cafe",
  site: {
    restaurant_name: "NOIR CAFE",
    restaurant_category: "카페",
    restaurant_type: "cafe",
    menu_cover_label: "",
    intro_title: "NOIR CAFE",
    intro_description: "cold desserts & coffee",
    brand_description: "cold desserts & coffee",
    menu_cover_title: "",
    menu_cover_description: "",
    about_description: "차분한 온도의 커피와 디저트를 전하는 미니멀 카페입니다.",
    opening_hours: "Everyday 10:00 - 21:00",
    restaurant_address: "14, Artimenu-ro, Seoul",
    restaurant_phone: "02-0000-0000",
    cover_image_url: "",
    logo_url: "/menu-templates/cafe_noir_a/noir-logo2.png",
    logo_path: null,
    settings: {
      logo_replaces_name: true,
      footer_notice_1: "차분한 온도의 커피와 디저트를 전하는 미니멀 카페입니다.",
      footer_notice_2: "Address · 14, Artimenu-ro, Seoul",
      footer_notice_3: "QUIET SIPS. SOFT FINISH.",
    },
  },
  featured_item_name: "Vanilla Pudding",
  sample_items_visible: true,
  chefs: [],
  events: [],
  socialLinks: [],
  pages: [
    {
      title: "MENU",
      legacy_section_key: "main_menu",
      categories: [
        {
          name: "HOT COFFEE",
          section_key: "main_menu",
          items: [
            item("Espresso", 3800, "짙고 선명한 첫 모금", { price_label: "3.8" }),
            item("Americano", 4500, "깔끔한 산미와 고소한 밸런스", { price_label: "4.5" }),
            item("Flat White", 5200, "부드러운 우유와 에스프레소", { price_label: "5.2" }),
            item("Vanilla Latte", 5800, "바닐라빈의 은은한 단맛", { price_label: "5.8" }),
          ],
        },
        {
          name: "ICED COFFEE",
          section_key: "main_menu",
          items: [
            item("Iced Americano", 4500, "차갑고 산뜻한 데일리 커피", { price_label: "4.5" }),
            item("Iced Latte", 5200, "고소한 우유와 에스프레소", { price_label: "5.2" }),
            item("Cold Brew", 5500, "천천히 추출한 부드러운 커피", { price_label: "5.5" }),
            item("Cream Cold Brew", 6200, "차가운 크림과 콜드브루", { price_label: "6.2" }),
          ],
        },
        {
          name: "DESSERT",
          section_key: "dessert_drink",
          items: [
            item("Vanilla Pudding", 5800, "부드러운 바닐라 커스터드", { price_label: "5.8", recommended: true }),
            item("Caramel Financier", 4200, "짭조름한 캐러멜 풍미", { price_label: "4.2", badge_label: "인기", recommended: true }),
            item("Lemon Pound", 4800, "상큼한 레몬 아이싱", { price_label: "4.8" }),
            item("Tiramisu Roll", 6500, "마스카포네 크림과 커피 향", { price_label: "6.5" }),
            item("Seasonal Tart", 7200, "제철 과일과 바삭한 타르트지", { price_label: "7.2" }),
            item("Butter Scone", 4600, "담백한 버터와 크림", { price_label: "4.6" }),
          ],
        },
        {
          name: "ADD ONS",
          section_key: "dessert_drink",
          items: [
            item("Oat Milk", 800, "고소한 식물성 우유", { price_label: "+0.8" }),
            item("Almond Milk", 800, "은은한 견과 향", { price_label: "+0.8" }),
            item("Extra Shot", 700, "진한 한 샷 추가", { price_label: "+0.7" }),
            item("Vanilla Syrup", 600, "바닐라 단맛", { price_label: "+0.6" }),
            item("Ice Cream", 1500, "차가운 바닐라", { price_label: "+1.5" }),
            item("Cream Topping", 1200, "가벼운 수제 크림", { price_label: "+1.2" }),
          ],
        },
      ],
    },
  ],
};

const diningAubeTableStarterPreset: StarterPreset = {
  key: "fine_dining",
  template_key: "dining_aube_table_a",
  site: {
    ...CAFE_DESIGN_A_STITCH_SAMPLE.site,
    restaurant_name: "오브 테이블",
    restaurant_category: "파인다이닝",
    restaurant_type: "fine_dining",
    menu_cover_label: "",
    intro_title: "오브 테이블",
    intro_description: "계절의 온도와 식재료의 결을 한 접시씩 섬세하게 풀어냅니다.",
    brand_description: "제철 산지의 식재료를 절제된 조리와 섬세한 서비스로 완성하는 컨템포러리 다이닝입니다.",
    menu_cover_title: "THE MENU",
    menu_cover_description: "오브 테이블 스페셜 코스 & 셰프 셀렉션",
    about_description: "한 접시에서 다음 접시로 이어지는 계절의 흐름을 소개합니다.",
    opening_hours: "Dinner 17:30–22:00",
    restaurant_address: "서울시 예시구 아티메뉴로 10",
    restaurant_phone: "02-0000-0000",
    cover_image_url: AUBE_TABLE_COVER_IMAGE,
    logo_url: null,
    logo_path: null,
    settings: {
      footer_notice_1: "Dinner · 17:30–22:00",
      footer_notice_2: "Reservation only",
      footer_notice_3: "알레르기 및 식이 제한은 예약 시 알려주세요.",
    },
  },
  featured_item_name: undefined,
  sample_items_visible: true,
  chefs: [],
  events: [],
  socialLinks: [],
  pages: [
    {
      key: "signature-menu",
      title: "Signature Course",
      description: "오브 테이블의 계절을 가장 온전히 경험하는 시그니처 코스",
      description_visible: true,
      layout_columns: 1,
      text_alignment: "center",
      legacy_section_key: "main_menu",
      categories: [
        {
          key: "aube-signature-course",
          name: "Aube signature",
          description: "제철 산지의 식재료를 여덟 장면으로 풀어낸 디너 코스",
          description_visible: true,
          course_price: 185000,
          course_price_label: "₩185,000",
          course_price_visible: true,
          course_price_description: "1인 기준 · 와인 페어링 + ₩120,000",
          course_price_description_visible: true,
          items: [
            item("Amuse-bouche", 18000, "제주 성게 · 감태 · 유자"),
            item("Cold starter", 32000, "숙성 방어 · 무 · 캐비아"),
            item("Warm starter", 34000, "화이트 아스파라거스 · 헤이즐넛"),
            item("Fish", 52000, "제주 옥돔 · 조개 · 샤프란"),
            item("Main", 78000, "한우 안심 · 셀러리악 · 트러플"),
            item("Dessert", 22000, "금귤 · 바닐라 · 올리브 오일"),
          ],
        },
      ],
    },
    {
      key: "a-la-carte-menu",
      title: "A La Carte Menu",
      description: "오늘의 식재료를 취향에 따라 선택하는 단품 메뉴",
      description_visible: true,
      layout_columns: 2,
      text_alignment: "left",
      legacy_section_key: "main_menu",
      categories: [
        {
          key: "starter-course",
          name: "Starter",
          description: "식사의 시작을 여는 가벼운 접시",
          description_visible: false,
          course_price: null,
          course_price_label: null,
          course_price_visible: false,
          course_price_description: null,
          course_price_description_visible: false,
          items: [
            item("관자와 시금치", 32000, "가리비 관자 · 시금치 퓌레 · 레몬 버터", { badge_label: "시즌" }),
            item("랍스터 비스크", 28000, "랍스터 · 코냑 · 펜넬"),
          ],
        },
        {
          key: "main-course",
          name: "Main",
          description: "제철 식재료의 풍미를 깊게 담은 메인",
          description_visible: false,
          course_price: null,
          course_price_label: null,
          course_price_visible: false,
          course_price_description: null,
          course_price_description_visible: false,
          items: [
            item("제주 옥돔", 52000, "조개 육수 · 샤프란 · 제철 채소"),
            item("한우 안심", 78000, "셀러리악 · 트러플 · 레드 와인 소스", { badge_label: "SIGNATURE" }),
          ],
        },
        {
          key: "dessert-course",
          name: "Dessert",
          description: "계절의 여운을 남기는 디저트",
          description_visible: false,
          course_price: null,
          course_price_label: null,
          course_price_visible: false,
          course_price_description: null,
          course_price_description_visible: false,
          items: [
            item("금귤과 바닐라", 18000, "금귤 · 마다가스카르 바닐라 · 올리브 오일"),
            item("초콜릿과 헤이즐넛", 19000, "다크 초콜릿 · 헤이즐넛 · 에스프레소"),
          ],
        },
      ],
    },
    {
      key: "beverage-menu",
      title: "Drink Menu",
      description: "요리의 흐름을 이어주는 와인과 논알코올 셀렉션",
      description_visible: true,
      layout_columns: 2,
      text_alignment: "left",
      legacy_section_key: "dessert_drink",
      categories: [
        {
          key: "wine-selection",
          name: "Wine",
          description: "소믈리에가 고른 글라스와 보틀 셀렉션",
          description_visible: false,
          course_price: null,
          course_price_label: null,
          course_price_visible: false,
          course_price_description: null,
          course_price_description_visible: false,
          items: [
            item("Champagne", 35000, "Brut NV · France", { price_options: [
              { label: "Glass", price: 35000 },
              { label: "Bottle", price: 210000 },
            ] }),
            item("Chardonnay", 28000, "Bourgogne · France", { price_options: [
              { label: "Glass", price: 28000 },
              { label: "Bottle", price: 165000 },
            ] }),
            item("Pinot noir", 30000, "Bourgogne · France", { price_options: [
              { label: "Glass", price: 30000 },
              { label: "Bottle", price: 180000 },
            ] }),
            item("Cabernet sauvignon", 32000, "Bordeaux · France", {key:"cabernet-sauvignon",set_name:"CABERNET SAUVIGNON",price_options:[{label:"Glass",price:32000},{label:"Bottle",price:190000}]}),
          ],
        },
        {
          key: "non-alcohol-selection",
          name: "Non-alcohol",
          description: "차와 발효 음료로 구성한 페어링",
          description_visible: false,
          course_price: null,
          course_price_label: null,
          course_price_visible: false,
          course_price_description: null,
          course_price_description_visible: false,
          items: [
            item("Seasonal mocktail", 18000, "제철 과실과 허브로 완성한 논알코올 칵테일", { badge_label: "추천" }),
            item("Sparkling tea", 16000, "제철 허브와 차를 발효한 스파클링 티"),
            item("Mineral water", 9000, "Still / Sparkling"),
            item("Kombucha", 12000, "제철 과일로 발효한 산뜻한 콤부차", {key:"kombucha",set_name:"KOMBUCHA"}),
          ],
        },
      ],
    },
  ],
};

const diningAubeTableBStarterPreset: StarterPreset = {
  key: "fine_dining",
  template_key: "dining_aube_table_b",
  site: {
    ...CAFE_DESIGN_A_STITCH_SAMPLE.site,
    restaurant_name: "메종 마레",
    restaurant_category: "파인다이닝",
    restaurant_type: "fine_dining",
    menu_cover_label: "",
    intro_title: "메종 마레",
    intro_description: "불과 숲, 제철의 풍경을 한 접시마다 현대적인 감각으로 풀어냅니다.",
    brand_description: "프렌치 조리의 섬세함에 한국의 계절감을 더한 컨템포러리 다이닝입니다.",
    menu_cover_title: "MAISON MARAIS",
    menu_cover_description: "계절의 풍경을 담은 모던 프렌치 다이닝",
    about_description: "정교한 소스와 제철 식재료가 만드는 저녁의 흐름을 소개합니다.",
    opening_hours: "Dinner 18:00–22:30",
    restaurant_address: "서울시 예시구 마레길 12",
    restaurant_phone: "02-0000-0000",
    cover_image_url: AUBE_TABLE_COVER_IMAGE,
    logo_url: null,
    logo_path: null,
    settings: {
      footer_notice_1: "Dinner · 18:00–22:30",
      footer_notice_2: "Reservation only",
      footer_notice_3: "알레르기 및 식이 제한은 예약 시 알려주세요.",
      typography: {
        korean_font_key: "pretendard",
        english_font_key: "fahkwang",
        font_size_scale_key: "m",
      },
    },
  },
  featured_item_name: undefined,
  sample_items_visible: true,
  chefs: [],
  events: [],
  socialLinks: [],
  pages: [
    {
      key: "chefs-tasting",
      title: "Chef's Tasting",
      description: "메종 마레의 계절을 여섯 장면으로 경험하는 디너 코스",
      description_visible: true,
      layout_columns: 1,
      text_alignment: "center",
      legacy_section_key: "main_menu",
      categories: [
        {
          key: "marais-evening-course",
          name: "Marais evening",
          description: "숲과 바다, 불의 온도를 따라 이어지는 셰프 테이스팅",
          description_visible: true,
          course_price: 178000,
          course_price_label: "₩178,000",
          course_price_visible: true,
          course_price_description: "1인 기준 · 와인 페어링 + ₩95,000",
          course_price_description_visible: true,
          items: [
            item("첫 인사", 16000, "참돔 · 청사과 · 딜"),
            item("차가운 전채", 36000, "대게 · 콜라비 · 캐비아"),
            item("따뜻한 전채", 32000, "아티초크 · 모렐 · 콩테"),
            item("바다", 48000, "제주 옥돔 · 홍합 · 샤프란"),
            item("불", 72000, "한우 채끝 · 셀러리악 · 마데이라"),
            item("마무리", 22000, "딸기 · 루바브 · 바질"),
          ],
        },
      ],
    },
    {
      key: "seasonal-plates",
      title: "Seasonal Plates",
      description: "오늘의 재료와 취향에 맞춰 고르는 메종 마레의 단품 요리",
      description_visible: true,
      layout_columns: 2,
      text_alignment: "left",
      legacy_section_key: "main_menu",
      categories: [
        {
          key: "from-the-garden",
          name: "From the garden",
          description: "계절 채소의 질감과 향을 살린 가벼운 접시",
          description_visible: false,
          course_price: null,
          course_price_label: null,
          course_price_visible: false,
          course_price_description: null,
          course_price_description_visible: false,
          items: [
            item("화이트 아스파라거스", 31000, "헤이즐넛 · 레몬 버베나 · 브라운 버터", { badge_label: "시즌" }),
            item("비트와 염소 치즈", 26000, "라즈베리 · 월넛 · 레드 와인 비네거"),
          ],
        },
        {
          key: "from-the-sea",
          name: "From the sea",
          description: "제철 해산물과 섬세한 소스의 조화",
          description_visible: false,
          course_price: null,
          course_price_label: null,
          course_price_visible: false,
          course_price_description: null,
          course_price_description_visible: false,
          items: [
            item("제주 옥돔과 뵈르 블랑", 54000, "홍합 · 펜넬 · 사프란 오일"),
            item("가리비와 샴페인 소스", 48000, "콜리플라워 · 캐비아 · 차이브"),
          ],
        },
        {
          key: "from-the-land",
          name: "From the land",
          description: "불의 온도로 풍미를 완성한 메인 요리",
          description_visible: false,
          course_price: null,
          course_price_label: null,
          course_price_visible: false,
          course_price_description: null,
          course_price_description_visible: false,
          items: [
            item("오리 가슴살", 58000, "무화과 · 엔다이브 · 주니퍼 주", { badge_label: "SIGNATURE" }),
            item("한우 채끝", 76000, "셀러리악 · 트러플 · 마데이라 소스"),
          ],
        },
      ],
    },
    {
      key: "wine-and-pairing",
      title: "Wine & Pairing",
      description: "요리의 여운을 이어주는 와인과 논알코올 페어링",
      description_visible: true,
      layout_columns: 2,
      text_alignment: "left",
      legacy_section_key: "dessert_drink",
      categories: [
        {
          key: "champagne-and-white",
          name: "Champagne & White",
          description: "섬세한 산도와 향을 중심으로 고른 셀렉션",
          description_visible: false,
          course_price: null,
          course_price_label: null,
          course_price_visible: false,
          course_price_description: null,
          course_price_description_visible: false,
          items: [
            item("Pierre Gimonnet Brut", 32000, "Cuis · Champagne", { price_options: [
              { label: "Glass", price: 32000 },
              { label: "Bottle", price: 190000 },
            ] }),
            item("Chablis Premier Cru", 27000, "Burgundy · France", { price_options: [
              { label: "Glass", price: 27000 },
              { label: "Bottle", price: 158000 },
            ] }),
          ],
        },
        {
          key: "red-wine",
          name: "Red Wine",
          description: "우아한 질감과 긴 여운을 지닌 레드 와인",
          description_visible: false,
          course_price: null,
          course_price_label: null,
          course_price_visible: false,
          course_price_description: null,
          course_price_description_visible: false,
          items: [
            item("Pinot Noir Vieilles Vignes", 29000, "Burgundy · France", { price_options: [
              { label: "Glass", price: 29000 },
              { label: "Bottle", price: 172000 },
            ] }),
            item("Saint-Émilion Grand Cru", 31000, "Bordeaux · France", { price_options: [
              { label: "Glass", price: 31000 },
              { label: "Bottle", price: 185000 },
            ] }),
          ],
        },
        {
          key: "zero-proof",
          name: "Zero Proof",
          description: "차와 허브, 제철 과실을 활용한 논알코올 셀렉션",
          description_visible: false,
          course_price: null,
          course_price_label: null,
          course_price_visible: false,
          course_price_description: null,
          course_price_description_visible: false,
          items: [
            item("Pear & verbena", 17000, "배 · 레몬 버베나 · 토닉", { badge_label: "추천" }),
            item("Fermented tea", 15000, "우롱차 · 살구 · 자스민"),
          ],
        },
      ],
    },
  ],
};

// Maison Marais renewal (2026-12-16): a printed menu card — cream paper, burgundy leather, brown Fahkwang titles.
// Only preview-settable design values change; the sidebar layout, pages and data shape stay as they were.
const MAISON_BROWN = "#6B4226";
const MAISON_BURGUNDY = "#5E1A24";
diningAubeTableBStarterPreset.design_overrides = {
  backgroundColor: "#F4EFE6",
  sidebarBackgroundColor: MAISON_BURGUNDY,
  sidebarActiveColor: "#7E2E39",
  sidebarTextColor: "#F4EFE6",
  coverDescriptionColor: "#7A6656",
  koreanFont: "pretendard",
  englishFont: "fahkwang",
  commonFonts: true,
  textColorGroupsVersion: 2,
  diningTextColorGroupsVersion: 3,
  textColors: {
    brand: MAISON_BROWN,
    pageTitle: MAISON_BROWN,
    category: MAISON_BROWN,
    product: MAISON_BROWN,
    price: "#4A2F1D",
    supporting: "#7A6656",
    information: "#7A6656",
  },
  chipColors: {
    generalBackground: MAISON_BROWN,
    generalBorder: MAISON_BROWN,
    generalText: "#F2C46B",
  },
};
// Thin warm rules beside category names and between categories, as on the printed card; no dot leaders.
diningAubeTableBStarterPreset.decorations = {
  categorySideLine: { visible: true, width: 1, style: "solid", color: "#CDBBA6" },
  categoryDivider: { visible: true, width: 1, style: "solid", color: "#CDBBA6" },
  priceLeader: { visible: false },
};
// The cover is the cream paper card itself (no photo), so it reads apart from AUBE TABLE's photo cover.
diningAubeTableBStarterPreset.cover_background = { color: "#F4EFE6", opacity: 100, image_visible: false };
// The printed card is text only: dishes start without images (an explicit null, not the placeholder).
for (const page of diningAubeTableBStarterPreset.pages) for (const category of page.categories) for (const menuItem of category.items) menuItem.image_url = null;

const templateStarterPresets: Partial<Record<string, StarterPreset>> = {
  cafe_design_a: cafeDesignAStarterPreset,
  cafe_mocha_forest_a: cafeMochaForestStarterPreset,
  cafe_sunday_line_a: cafeSundayLineStarterPreset,
  cafe_van_gogh_a: cafeVanGoghStarterPreset,
  restaurant_aonami_a: AONAMI_STARTER,
  restaurant_hanago_a: HANAGO_STARTER,
  fast_food_pauls_burger_a: PAULS_BURGER_STARTER,
  restaurant_gnq_a: GNQ_STARTER,
  restaurant_toriclub_a: TORICLUB_STARTER,
  restaurant_aged_hanwoo_a: AGED_HANWOO_STARTER,
  cafe_round_focus_a: cafeRoundFocusStarterPreset,
  restaurant_onue_a: ONUE_STARTER,
  fast_food_loop_bagel_a: loopBagelStarterPreset,
  cafe_brew_chapter_a: cafeBrewChapterStarterPreset,
  dining_aube_table_a: diningAubeTableStarterPreset,
  dining_aube_table_b: diningAubeTableBStarterPreset,
  dining_saladia_a: SALADIA_STARTER,
  dining_suachu_a: SUACHU_STARTER,
  dining_artiplate_a: ARTIPLATE_STARTER,
  dining_maison_hazel_a: MAISON_HAZEL_STARTER,
  dining_wild_crust_a: WILD_CRUST_STARTER,
  cafe_noir_a: cafeNoirAStarterPreset,
};

// These designs start with the representative area off; its photos and their products are ready for when the owner turns it on.
for (const key of STARTER_COVER_KEYS) {
  const preset = templateStarterPresets[key]!;
  const items = preset.pages.flatMap((page) => page.categories.flatMap((category) => category.items));
  const slides = getStarterCoverPhotos(key).map(({ imageUrl, menu, chip }, index) => {
    const product = items.find((candidate) => candidate.name === menu)!;
    product.badge_label ||= chip;
    return { id: `${key}-featured-${product.key}`, image_url: imageUrl, image_path: null, featured_item_key: product.key, featured_item_name: menu, sort_order: index };
  });
  Object.assign(preset, {
    menu_cover_enabled: false, menu_cover_visible_pc: true, menu_cover_visible_tablet: true, menu_cover_visible_mobile: true,
    featured_item_key: slides[0].featured_item_key, featured_item_name: slides[0].featured_item_name, featured_slides: slides,
  });
}

// Full feature starters: these examples are provisioned only for new menus.
// Existing customer data and Mocha's approved character-only widget stay intact.
for (const key of ["cafe_design_a", "cafe_sunday_line_a", "cafe_van_gogh_a", "cafe_round_focus_a", "fast_food_loop_bagel_a", "restaurant_onue_a", "dining_aube_table_a", "dining_aube_table_b"]) {
  const preset = templateStarterPresets[key]!;
  const pageKey = preset.pages[0].key;
  const existing = preset.widgets?.length ? preset.widgets : [{ key: `${key}-store-guide`, page_key: pageKey, sort_order: 1000 }];
  preset.widgets = existing.map(widget => ({ ...widget, type: "image_text", title: "title" in widget && widget.title || "매장 이용 안내", description: "description" in widget && widget.description || "계절 메뉴와 매장 소식을 확인해 주세요.", image_url: "image_url" in widget && widget.image_url || "/placeholders/starter/default-basic-cover.svg", settings: { ...("settings" in widget ? widget.settings : {}), placement: "flow", aspectRatio: "3:1", objectFit: "cover", objectPosition: "center", textAlign: "left" } }));
  if (preset.mixed_content_order) {
    for (const widget of preset.widgets) if (!preset.mixed_content_order.some(block => block.block_type === "widget" && block.widget_key === widget.key)) preset.mixed_content_order.push({ block_type: "widget", page_key: widget.page_key ?? pageKey, widget_key: widget.key, sort_order: 1000 + preset.mixed_content_order.length });
  }
}
for (const [key, sales] of Object.entries(DINING_STARTER_SALES)) templateStarterPresets[key]!.time_sales = sales;
// Van Gogh shows REGULAR/LARGE price columns on its pizzas, with its original cover OFF by default.
{
  const pizza = cafeVanGoghStarterPreset.pages[0].categories.find(category => category.key === "pizza")!;
  pizza.price_columns = [{ key: "regular", label: "REGULAR" }, { key: "large", label: "LARGE" }];
  for (const item of pizza.items) item.price_column_values = [{ key: "regular", price: item.price }, { key: "large", price: item.price + 8000 }];
}

// Complete category-wide Basic examples in starter data, never customer data.
const basicPriceExamples: [StarterPreset, string, readonly string[], string][] = [
  [cafeDesignAStarterPreset, "classic-coffee", ["HOT", "ICE"], "signature-coffee"],
  [cafeMochaForestStarterPreset, "non-coffee", ["HOT", "ICE"], "signature-coffee"],
  [cafeSundayLineStarterPreset, "coffee", ["HOT", "ICE"], "signature"],
  [cafeVanGoghStarterPreset, "pizza", ["REGULAR", "LARGE"], "secondi"],
  [cafeRoundFocusStarterPreset, "zero-proof", ["REGULAR", "LARGE"], "signature-cocktails"],
  [loopBagelStarterPreset, "cream-cheese", ["40g", "80g"], "coffee-drinks"],
  [ONUE_STARTER, "wine", ["Glass", "Bottle"], "drinks"],
];
for (const [preset, optionCategoryKey, optionLabels, noteCategoryKey] of basicPriceExamples) {
  for (const page of preset.pages) {
    const optionCategory = page.categories.find(category => category.key === optionCategoryKey);
    if (optionCategory && !optionCategory.price_columns?.length) optionCategory.price_columns = optionLabels.map(label => ({ key: label.toLowerCase(), label }));
    for (const category of page.categories) {
      if (category.price_columns?.length) for (const menuItem of category.items) {
        const existing = new Map(menuItem.price_column_values?.map(value => [value.key, value]));
        menuItem.price_column_values = category.price_columns.map((column, index) => existing.get(column.key) ?? ({ key: column.key, price: menuItem.price + index * (preset === cafeRoundFocusStarterPreset ? 2000 : 500) }));
      }
      const firstNote = category.items.find(menuItem => menuItem.price_note)?.price_note;
      if (category.key !== noteCategoryKey && !firstNote) continue;
      for (const menuItem of category.items) {
        if (menuItem.price_note) continue;
        menuItem.price_note = category.key === "coffee-drinks" ? "HOT / ICE"
          : preset === ONUE_STARTER && menuItem.key === "americano" ? "HOT / ICE"
          : firstNote || "ICE ONLY";
      }
    }
  }
}

const starterPresets: Partial<Record<StarterPresetKey, StarterPreset>> & { cafe: StarterPreset } = {
  cafe: {
    key: "cafe",
    site: {
      restaurant_name: "아티메뉴 카페",
      restaurant_category: "카페",
      restaurant_type: "cafe",
      menu_cover_label: "SPECIALTY COFFEE",
      intro_title: "따뜻한 커피와 디저트가 있는 공간",
      intro_description: "하루의 여유를 채워주는 커피와 디저트를 준비했습니다.",
      brand_description: "아티메뉴 카페는 편안한 분위기 속에서 커피와 디저트를 즐길 수 있는 공간입니다.",
      menu_cover_title: "Cafe Menu",
      menu_cover_description: "시그니처 음료부터 디저트까지, 오늘의 취향에 맞는 메뉴를 골라보세요.",
      about_description: "커피 한 잔의 여유와 함께 머물기 좋은 공간을 지향합니다.",
      opening_hours: "매일 10:00 - 21:00",
      restaurant_address: "서울시 예시구 아티메뉴로 1",
      restaurant_phone: "02-0000-0000",
      cover_image_url: "/placeholders/starter/cafe-cover.svg",
    },
    chefs: [
      {
        chef_name: "아티메뉴 바리스타",
        chef_role: "Head Barista",
        chef_description: "매일 균형 잡힌 커피와 음료를 준비합니다.",
      },
    ],
    events: [
      {
        event_title: "시그니처 음료 프로모션",
        event_subtitle: "처음 방문한 고객을 위한 추천 메뉴",
        event_description: "시그니처 음료와 디저트를 함께 즐겨보세요.",
        event_period: "상시 진행",
        event_benefit: "추천 세트 이용 시 할인 혜택",
        event_detail: "매장 상황에 따라 구성은 달라질 수 있습니다.",
        event_regular_price_label: "12,000원",
        event_sale_price_label: "10,000원",
      },
    ],
    socialLinks: [
      { type: "instagram", label: "인스타그램", display_name: "@artimenu_cafe", url: "https://instagram.com/example" },
      { type: "blog", label: "블로그", display_name: "아티메뉴 카페 블로그", url: "https://example.com/blog" },
    ],
    pages: [
      {
        title: "시그니처",
        legacy_section_key: "main_menu",
        categories: [
          {
            name: "시그니처 메뉴",
            items: [
              item("시그니처 크림 라떼", 6500, "부드러운 크림과 에스프레소가 어우러진 대표 메뉴", {
                portion_label: "HOT / ICE",
                recommended: true,
                price_options: [
                  { label: "HOT", price: 6500, price_label: "6,500원" },
                  { label: "ICE", price: 6800, price_label: "6,800원" },
                ],
              }),
              item("아인슈페너", 6500, "진한 커피 위에 부드러운 크림을 올린 시그니처 음료", { portion_label: "ICE", recommended: true }),
            ],
          },
        ],
      },
      {
        title: "커피",
        legacy_section_key: "main_menu",
        categories: [
          {
            name: "에스프레소",
            items: [
              item("아메리카노", 4500, "깔끔한 산미와 고소한 밸런스의 기본 커피", {
                portion_label: "HOT / ICE",
                price_options: [
                  { label: "HOT", price: 4000, price_label: "4,000원" },
                  { label: "ICE", price: 4500, price_label: "4,500원" },
                ],
              }),
              item("에스프레소", 4000, "진한 커피의 향을 짧고 강하게 즐기는 메뉴"),
              item("콜드브루", 5500, "천천히 추출해 부드럽게 즐기는 콜드브루", { portion_label: "ICE" }),
              item("에스프레소 마키아토", 4500, "진한 에스프레소에 부드러운 우유 거품을 더한 커피", {key:"espresso-macchiato",set_name:"ESPRESSO MACCHIATO"}),
            ],
          },
          {
            name: "라떼",
            items: [
              item("카페라떼", 5500, "부드러운 우유와 에스프레소가 어우러진 라떼", {
                portion_label: "HOT / ICE",
                price_options: [
                  { label: "HOT", price: 4800, price_label: "4,800원" },
                  { label: "ICE", price: 5300, price_label: "5,300원" },
                ],
              }),
              item("바닐라라떼", 6000, "달콤한 바닐라 향을 더한 라떼", { portion_label: "HOT / ICE" }),
              item("오트 라떼", 6500, "오트 밀크로 만든 부드러운 라떼", { portion_label: "HOT / ICE" }),
              item("카라멜 라떼", 6500, "카라멜의 은은한 단맛을 더한 카페 라떼", {key:"caramel-latte",set_name:"CARAMEL LATTE"}),
            ],
          },
        ],
      },
      {
        title: "논커피",
        legacy_section_key: "dessert_drink",
        categories: [
          {
            name: "논커피",
            items: [
              item("말차 라떼", 6000, "진한 말차와 우유가 어우러진 음료", { portion_label: "HOT / ICE" }),
              item("초코 라떼", 5800, "달콤한 초콜릿 풍미의 음료", { portion_label: "HOT / ICE" }),
              item("딸기 라떼", 6500, "딸기와 우유가 어우러진 시즌 음료", { portion_label: "ICE" }),
              item("호지차 라떼", 6000, "볶은 찻잎의 고소한 향을 담은 밀크 라떼", {key:"roasted-hojicha-latte",set_name:"ROASTED HOJICHA LATTE"}),
            ],
          },
          {
            name: "티 / 에이드",
            items: [
              item("레몬 에이드", 6000, "상큼한 레몬으로 만든 에이드", { portion_label: "ICE" }),
              item("자몽 에이드", 6200, "자몽의 산뜻함을 담은 에이드", { portion_label: "ICE" }),
            ],
          },
        ],
      },
      {
        title: "디저트",
        legacy_section_key: "dessert_drink",
        categories: [
          {
            name: "디저트",
            items: [
              item("바스크 치즈케이크", 7500, "진한 치즈 풍미의 부드러운 디저트", { recommended: true }),
              item("티라미수", 7800, "커피 향과 크림이 어우러진 디저트"),
              item("소금빵", 3800, "겉은 바삭하고 속은 촉촉한 베이커리 메뉴"),
              item("휘낭시에", 3500, "고소한 버터 향의 구움과자"),
            ],
          },
        ],
      },
    ],
  },
  brunch: {
    key: "brunch",
    site: {
      restaurant_name: "아티메뉴 브런치",
      restaurant_category: "브런치",
      restaurant_type: "brunch",
      menu_cover_label: "BRUNCH CAFE",
      intro_title: "여유로운 하루를 여는 브런치",
      intro_description: "브런치 플레이트와 음료, 디저트를 함께 즐겨보세요.",
      brand_description: "아티메뉴 브런치는 편안한 공간에서 여유로운 식사를 제안합니다.",
      menu_cover_title: "Brunch Menu",
      menu_cover_description: "브런치 메뉴와 샐러드, 음료를 확인해보세요.",
      about_description: "여유로운 식사와 대화를 위한 브런치 공간입니다.",
      opening_hours: "매일 09:00 - 16:00",
      restaurant_address: "서울시 예시구 브런치로 8",
      restaurant_phone: "02-0000-0000",
      cover_image_url: "/placeholders/starter/brunch-cover.svg",
    },
    chefs: [
      {
        chef_name: "아티메뉴 브런치팀",
        chef_role: "Brunch Team",
        chef_description: "신선한 재료로 브런치 메뉴를 준비합니다.",
      },
    ],
    events: [
      {
        event_title: "브런치 세트 추천",
        event_subtitle: "음료와 함께 즐기는 구성",
        event_description: "브런치 메뉴와 음료를 함께 즐길 수 있는 구성을 준비했습니다.",
        event_period: "상시 진행",
        event_benefit: "세트 이용 시 음료 할인",
        event_detail: "세트 구성은 매장 상황에 따라 달라질 수 있습니다.",
        event_regular_price_label: "19,000원",
        event_sale_price_label: "16,000원",
      },
    ],
    socialLinks: [
      { type: "instagram", label: "인스타그램", display_name: "@artimenu_brunch", url: "https://instagram.com/example" },
      { type: "threads", label: "스레드", display_name: "@artimenu_brunch", url: "https://threads.net/@example" },
    ],
    pages: [
      {
        title: "브런치",
        legacy_section_key: "main_menu",
        categories: [
          {
            name: "브런치 플레이트",
            items: [
              item("에그 베네딕트", 14500, "수란과 홀랜다이즈 소스를 곁들인 브런치 메뉴", { recommended: true }),
              item("아보카도 플레이트", 15500, "아보카도와 신선한 채소를 곁들인 플레이트", { recommended: true }),
            ],
          },
          {
            name: "토스트",
            items: [
              item("프렌치 토스트", 12000, "부드러운 식감과 달콤한 풍미의 토스트", { recommended: true }),
              item("아보카도 오픈 샌드위치", 13500, "아보카도와 신선한 채소를 올린 오픈 샌드위치"),
              item("햄치즈 토스트", 11000, "햄과 치즈를 따뜻하게 구운 토스트"),
              item("머쉬룸 토스트", 12000, "구운 버섯과 치즈를 올린 사워도우 토스트", {key:"mushroom-toast",set_name:"MUSHROOM TOAST"}),
            ],
          },
        ],
      },
      {
        title: "샐러드 / 사이드",
        legacy_section_key: "main_menu",
        categories: [
          {
            name: "샐러드",
            items: [
              item("아보카도 샐러드", 13500, "신선한 채소와 아보카도를 곁들인 샐러드"),
              item("리코타 치즈 샐러드", 14000, "리코타 치즈와 채소가 어우러진 샐러드"),
            ],
          },
          {
            name: "사이드",
            items: [
              item("오늘의 수프", 6500, "브런치와 함께 곁들이기 좋은 따뜻한 수프"),
              item("감자튀김", 7000, "바삭하게 튀긴 사이드 메뉴"),
            ],
          },
        ],
      },
      {
        title: "디저트",
        legacy_section_key: "dessert_drink",
        categories: [
          {
            name: "디저트",
            items: [
              item("팬케이크", 11500, "부드럽고 달콤한 팬케이크"),
              item("그래놀라 요거트", 9000, "그래놀라와 요거트를 곁들인 디저트"),
              item("스콘", 4500, "담백하게 즐기기 좋은 베이커리"),
              item("레몬 파운드 케이크", 5500, "레몬 향과 버터 풍미를 담아 촉촉하게 구운 케이크", {key:"lemon-pound-cake",set_name:"LEMON POUND CAKE"}),
            ],
          },
        ],
      },
      {
        title: "음료",
        legacy_section_key: "dessert_drink",
        categories: [
          {
            name: "커피 / 음료",
            items: [
              item("아메리카노", 4500, "브런치와 함께 즐기기 좋은 커피", { portion_label: "HOT / ICE" }),
              item("카페라떼", 5500, "부드러운 라떼", { portion_label: "HOT / ICE" }),
              item("오렌지 주스", 6000, "상큼한 과일 주스"),
              item("레몬 에이드", 6500, "상큼한 에이드"),
            ],
          },
        ],
      },
    ],
  },
  fine_dining: {
    key: "fine_dining",
    site: {
      restaurant_name: "아티메뉴 다이닝",
      restaurant_category: "파인다이닝",
      restaurant_type: "fine_dining",
      menu_cover_label: "FINE DINING",
      intro_title: "계절의 흐름을 담은 다이닝",
      intro_description: "정성스럽게 준비한 코스와 페어링을 경험해보세요.",
      brand_description: "아티메뉴 다이닝은 재료의 계절감과 섬세한 서비스를 중요하게 생각합니다.",
      menu_cover_title: "Dining Course",
      menu_cover_description: "런치와 디너 코스, 페어링 메뉴를 확인해보세요.",
      about_description: "셰프의 해석이 담긴 메뉴와 편안한 서비스를 제공하는 다이닝 공간입니다.",
      opening_hours: "Lunch 12:00 - 15:00 / Dinner 18:00 - 22:00",
      restaurant_address: "서울시 예시구 다이닝로 10",
      restaurant_phone: "02-0000-0000",
      cover_image_url: "/placeholders/starter/fine-dining-cover.svg",
    },
    chefs: [
      {
        chef_name: "김테이블",
        chef_role: "Executive Chef",
        chef_description: "계절 재료를 바탕으로 코스 메뉴를 구성합니다.",
      },
      {
        chef_name: "이씬",
        chef_role: "Sommelier",
        chef_description: "메뉴와 어울리는 와인 및 논알콜 페어링을 제안합니다.",
      },
    ],
    events: [
      {
        event_title: "시즌 테이스팅 코스",
        event_subtitle: "계절 한정 코스",
        event_description: "제철 재료를 활용한 시즌 테이스팅 코스를 선보입니다.",
        event_period: "시즌 한정",
        event_benefit: "예약 고객 한정 페어링 옵션 제공",
        event_detail: "자세한 구성은 매장 상황에 따라 달라질 수 있습니다.",
        event_regular_price_label: "159,000원",
        event_sale_price_label: "129,000원",
      },
    ],
    socialLinks: [
      { type: "instagram", label: "인스타그램", display_name: "@artimenu_dining", url: "https://instagram.com/example" },
    ],
    pages: [
      {
        title: "코스 메뉴",
        legacy_section_key: "set_menu",
        categories: [
          {
            name: "런치 코스",
            section_key: "set_menu",
            items: [
              item("런치 코스", 69000, "계절 재료를 활용한 가벼운 코스 구성", { recommended: true }),
              item("런치 테이스팅", 89000, "시그니처 구성을 가볍게 경험할 수 있는 런치 코스"),
            ],
          },
          {
            name: "디너 코스",
            section_key: "set_menu",
            items: [
              item("디너 코스", 129000, "셰프의 시그니처 메뉴를 중심으로 구성한 디너 코스", { recommended: true }),
              item("시그니처 디너 코스", 159000, "계절 재료와 셰프의 해석을 담은 시그니처 코스", { recommended: true }),
            ],
          },
        ],
      },
      {
        title: "단품 메뉴",
        legacy_section_key: "main_menu",
        categories: [
          {
            name: "시그니처 단품",
            items: [
              item("오늘의 생선 요리", 42000, "계절 생선과 소스를 곁들인 단품 메뉴"),
              item("한우 스테이크", 68000, "한우를 사용한 메인 스테이크", { portion_label: "180g", recommended: true }),
              item("계절 리조또", 32000, "계절 재료를 활용한 리조또"),
              item("허브 로스트 오리", 38000, "허브 향을 더한 오리 가슴살과 제철 채소", {key:"roasted-duck",set_name:"HERB ROASTED DUCK"}),
            ],
          },
        ],
      },
      {
        title: "와인 / 페어링",
        legacy_section_key: "dessert_drink",
        categories: [
          {
            name: "페어링",
            items: [
              item("와인 페어링 3잔", 45000, "코스와 어울리는 와인 3잔 구성"),
              item("와인 페어링 5잔", 70000, "디너 코스와 함께 즐기는 와인 5잔 구성"),
              item("논알콜 페어링", 38000, "차와 주스를 활용한 논알콜 페어링"),
              item("티 페어링", 28000, "코스의 향과 온도에 맞춰 준비한 세 가지 차", {key:"tea-pairing",set_name:"TEA PAIRING"}),
            ],
          },
          {
            name: "음료",
            items: [
              item("스파클링 워터", 9000, "식사와 함께 즐기기 좋은 음료"),
              item("하우스 티", 8000, "식후에 즐기기 좋은 티"),
            ],
          },
        ],
      },
      {
        title: "디저트 / 음료",
        legacy_section_key: "dessert_drink",
        categories: [
          {
            name: "디저트",
            items: [
              item("오늘의 디저트", 18000, "셰프가 준비한 계절 디저트"),
              item("초콜릿 무스", 16000, "진한 초콜릿 풍미의 디저트"),
            ],
          },
        ],
      },
    ],
  },
  casual_dining: {
    key: "casual_dining",
    site: {
      restaurant_name: "아티메뉴 키친",
      restaurant_category: "캐주얼다이닝",
      restaurant_type: "casual_dining",
      menu_cover_label: "CASUAL DINING",
      intro_title: "편안하게 즐기는 다이닝 메뉴",
      intro_description: "스테이크, 파스타, 피자와 함께하는 캐주얼한 식사 공간입니다.",
      brand_description: "아티메뉴 키친은 누구나 편하게 즐길 수 있는 다이닝 메뉴를 제공합니다.",
      menu_cover_title: "Casual Dining Menu",
      menu_cover_description: "대표 메뉴와 메인 메뉴, 사이드와 음료를 확인해보세요.",
      about_description: "편안한 분위기에서 다양한 메뉴를 즐길 수 있는 캐주얼 다이닝 공간입니다.",
      opening_hours: "매일 11:30 - 22:00",
      restaurant_address: "서울시 예시구 키친로 15",
      restaurant_phone: "02-0000-0000",
      cover_image_url: "/placeholders/starter/casual-dining-cover.svg",
    },
    chefs: [
      {
        chef_name: "박테이블",
        chef_role: "Kitchen Manager",
        chef_description: "편안하게 즐길 수 있는 메인 메뉴를 준비합니다.",
      },
    ],
    events: [
      {
        event_title: "런치 스페셜",
        event_subtitle: "평일 점심 추천 메뉴",
        event_description: "평일 점심 시간에 즐기기 좋은 런치 구성을 준비했습니다.",
        event_period: "평일 점심",
        event_benefit: "런치 메뉴 할인",
        event_detail: "매장 운영 상황에 따라 제공 시간이 달라질 수 있습니다.",
        event_regular_price_label: "19,000원",
        event_sale_price_label: "15,000원",
      },
    ],
    socialLinks: [
      { type: "instagram", label: "인스타그램", display_name: "@artimenu_kitchen", url: "https://instagram.com/example" },
      { type: "blog", label: "블로그", display_name: "아티메뉴 키친 소식", url: "https://example.com/blog" },
    ],
    pages: [
      {
        title: "대표 메뉴",
        legacy_section_key: "main_menu",
        categories: [
          {
            name: "추천 메뉴",
            items: [
              item("트러플 크림 파스타", 19000, "진한 크림 소스와 트러플 향이 어우러진 대표 메뉴", { recommended: true }),
              item("하우스 스테이크", 32000, "아티메뉴 하우스 스타일 스테이크", { portion_label: "200g", recommended: true }),
            ],
          },
        ],
      },
      {
        title: "메인 메뉴",
        legacy_section_key: "main_menu",
        categories: [
          {
            name: "스테이크",
            items: [
              item("채끝 스테이크", 32000, "부드러운 식감의 채끝 스테이크", { portion_label: "200g", recommended: true }),
              item("치킨 스테이크", 22000, "담백한 닭고기와 소스를 곁들인 메인 메뉴"),
            ],
          },
          {
            name: "라이스 / 플레이트",
            items: [
              item("갈릭 쉬림프 라이스", 16000, "갈릭 향이 살아있는 쉬림프 라이스"),
              item("비프 필라프", 15000, "고소하게 볶아낸 비프 필라프"),
            ],
          },
        ],
      },
      {
        title: "파스타 / 피자",
        legacy_section_key: "main_menu",
        categories: [
          {
            name: "파스타",
            items: [
              item("토마토 해산물 파스타", 18000, "신선한 해산물과 토마토 소스를 곁들인 파스타"),
              item("알리오 올리오", 15000, "마늘과 올리브오일의 풍미를 살린 파스타"),
              item("로제 파스타", 17000, "부드러운 로제 소스의 파스타"),
              item("봉골레 파스타", 18000, "조개 육수와 올리브오일의 깔끔한 파스타"),
            ],
          },
          {
            name: "피자",
            items: [
              item("마르게리타 피자", 19000, "토마토와 바질, 치즈가 어우러진 피자"),
              item("페퍼로니 피자", 21000, "페퍼로니를 듬뿍 올린 피자"),
              item("고르곤졸라 피자", 20000, "치즈 풍미와 꿀을 곁들이는 피자"),
              item("머쉬룸 피자", 21000, "구운 버섯과 모차렐라를 듬뿍 올린 피자", {key:"mushroom-pizza",set_name:"MUSHROOM PIZZA"}),
            ],
          },
        ],
      },
      {
        title: "사이드 / 음료",
        legacy_section_key: "dessert_drink",
        categories: [
          {
            name: "샐러드",
            items: [
              item("리코타 치즈 샐러드", 14000, "신선한 채소와 리코타 치즈를 곁들인 샐러드"),
              item("시저 샐러드", 13000, "클래식하게 즐기는 시저 샐러드"),
            ],
          },
          {
            name: "사이드",
            items: [
              item("감자튀김", 7000, "바삭하게 튀긴 사이드 메뉴"),
              item("갈릭 브레드", 6500, "마늘 향이 풍부한 브레드"),
            ],
          },
          {
            name: "음료",
            items: [
              item("하우스 에이드", 6500, "상큼하게 즐기는 에이드"),
              item("탄산음료", 3500, "콜라, 사이다 중 선택"),
              item("아이스티", 4000, "가볍게 즐기기 좋은 음료"),
              item("레몬 민트 소다", 6500, "레몬과 민트를 더한 산뜻한 탄산음료", {key:"lemon-mint-soda",set_name:"LEMON MINT SODA"}),
            ],
          },
        ],
      },
    ],
  },
  fast_food: {
    key: "fast_food",
    site: {
      restaurant_name: "아티메뉴 버거",
      restaurant_category: "패스트푸드",
      restaurant_type: "fast_food",
      menu_cover_label: "FAST & CASUAL",
      intro_title: "빠르고 맛있게 즐기는 메뉴",
      intro_description: "버거, 치킨, 사이드와 음료를 간편하게 확인해보세요.",
      brand_description: "아티메뉴 버거는 빠르고 간편하게 즐길 수 있는 메뉴를 제공합니다.",
      menu_cover_title: "Fast Food Menu",
      menu_cover_description: "세트 메뉴부터 단품, 사이드와 음료까지 한눈에 확인하세요.",
      about_description: "간편하고 빠르게 즐길 수 있는 패스트푸드 메뉴를 제공합니다.",
      opening_hours: "매일 10:00 - 22:00",
      restaurant_address: "서울시 예시구 버거로 20",
      restaurant_phone: "02-0000-0000",
      cover_image_url: "/placeholders/starter/fast-food-cover.svg",
    },
    chefs: [
      {
        chef_name: "아티메뉴 크루",
        chef_role: "Store Crew",
        chef_description: "빠르고 맛있는 메뉴 제공을 위해 준비합니다.",
      },
    ],
    events: [
      {
        event_title: "세트 메뉴 프로모션",
        event_subtitle: "인기 세트 추천",
        event_description: "인기 세트 메뉴를 더 합리적으로 즐겨보세요.",
        event_period: "상시 진행",
        event_benefit: "세트 메뉴 할인",
        event_detail: "구성은 매장 상황에 따라 달라질 수 있습니다.",
        event_regular_price_label: "11,900원",
        event_sale_price_label: "9,900원",
      },
    ],
    socialLinks: [
      { type: "instagram", label: "인스타그램", display_name: "@artimenu_burger", url: "https://instagram.com/example" },
    ],
    pages: [
      {
        title: "세트 메뉴",
        legacy_section_key: "set_menu",
        categories: [
          {
            name: "버거 세트",
            section_key: "set_menu",
            items: [
              item("클래식 버거 세트", 8900, "버거, 감자튀김, 음료가 포함된 기본 세트", { recommended: true }),
              item("치즈 버거 세트", 9900, "치즈 버거와 사이드가 포함된 세트"),
              item("시그니처 버거 세트", 11900, "대표 버거와 사이드가 포함된 세트", { recommended: true }),
              item("머쉬룸 버거 세트", 10900, "구운 버섯을 더한 버거와 감자튀김, 음료 세트", {key:"mushroom-burger-set",set_name:"MUSHROOM BURGER SET"}),
            ],
          },
          {
            name: "치킨 세트",
            section_key: "set_menu",
            items: [
              item("치킨 박스 세트", 12900, "치킨과 사이드가 함께 구성된 세트"),
              item("텐더 세트", 10900, "치킨 텐더와 음료가 포함된 세트"),
            ],
          },
        ],
      },
      {
        title: "버거 / 샌드위치",
        legacy_section_key: "main_menu",
        categories: [
          {
            name: "버거",
            items: [
              item("클래식 버거", 5900, "기본에 충실한 클래식 버거"),
              item("치즈 버거", 6900, "고소한 치즈를 더한 버거"),
              item("베이컨 버거", 7900, "베이컨을 더한 풍성한 버거"),
              item("시그니처 버거", 8900, "매장의 대표 소스를 더한 버거", { recommended: true }),
            ],
          },
          {
            name: "샌드위치",
            items: [
              item("치킨 샌드위치", 7500, "바삭한 치킨을 넣은 샌드위치"),
              item("불고기 샌드위치", 7800, "불고기 풍미를 담은 샌드위치"),
            ],
          },
        ],
      },
      {
        title: "치킨 / 스낵",
        legacy_section_key: "main_menu",
        categories: [
          {
            name: "치킨",
            items: [
              item("크리스피 치킨", 7900, "바삭한 식감의 치킨 메뉴", { recommended: true }),
              item("치킨 텐더", 6900, "가볍게 즐기기 좋은 텐더"),
              item("치킨 윙", 8500, "매콤하게 즐기는 윙 메뉴"),
              item("허니 치킨", 8500, "꿀 소스를 가볍게 입힌 바삭한 순살 치킨", {key:"honey-chicken",set_name:"HONEY CHICKEN"}),
            ],
          },
          {
            name: "스낵",
            items: [
              item("치즈스틱", 3500, "치즈가 들어간 스낵"),
              item("너겟", 4500, "한입 크기의 치킨 너겟"),
            ],
          },
        ],
      },
      {
        title: "사이드 / 음료",
        legacy_section_key: "dessert_drink",
        categories: [
          {
            name: "사이드",
            items: [
              item("감자튀김", 3500, "바삭하게 튀긴 기본 사이드"),
              item("어니언링", 4000, "양파를 바삭하게 튀긴 사이드"),
              item("콘샐러드", 3000, "가볍게 곁들이기 좋은 사이드"),
              item("치즈 프라이", 4500, "따뜻한 감자튀김에 체더 치즈 소스를 더한 사이드", {key:"cheese-fries",set_name:"CHEESE FRIES"}),
            ],
          },
          {
            name: "음료",
            items: [
              item("탄산음료", 2500, "콜라, 사이다 중 선택"),
              item("아이스티", 3000, "시원하게 즐기는 음료"),
              item("오렌지 주스", 3500, "상큼한 과일 주스"),
              item("레모네이드", 3500, "레몬의 산뜻한 맛을 담은 시원한 음료", {key:"lemonade",set_name:"LEMONADE"}),
            ],
          },
          {
            name: "디저트",
            items: [
              item("소프트 아이스크림", 2500, "부드러운 아이스크림"),
              item("애플파이", 3000, "따뜻한 사과 필링이 들어간 디저트"),
            ],
          },
        ],
      },
    ],
  },
};

export function getStarterPreset(templateKey?: string | null, restaurantCategory?: string | null, templateCategory?: string | null, designId?: string | null): StarterPreset {
  const native = getRendererStarterPreset(templateKey, restaurantCategory, templateCategory);
  // Display has no preset of its own, so its key comes from the request, not from the fallback sample.
  const rendererKey = templateKey && isDisplayMenuATemplateKey(templateKey) ? templateKey : native.template_key;
  const design = getDefaultDesignReview(designId ?? undefined, rendererKey ?? "");
  const sample = design ? getRendererStarterPreset(getStandardDesignSampleTemplateKey(design)) : native;
  return buildStandardDesignStarter(sample, designId, rendererKey);
}

function getRendererStarterPreset(templateKey?: string | null, restaurantCategory?: string | null, templateCategory?: string | null): StarterPreset {
  const normalizedTemplateKey = templateKey?.trim().toLowerCase() ?? "";
  const templatePreset = normalizedTemplateKey ? templateStarterPresets[normalizedTemplateKey === "cafe_real_matcha_paged_test" ? "cafe_design_a" : normalizedTemplateKey] : null;
  if (templatePreset) {
    // Secondary names stay off at first; the preview toggle fills them from registered translations.
    // Callers may edit the result, so never hand out the shared starter source.
    return normalizedTemplateKey === "cafe_mocha_forest_a" ? cloneStarterPresetForTemplate(templatePreset, normalizedTemplateKey) : structuredClone(templatePreset);
  }

  if (isTemplateCategoryKey(templateCategory ?? "")) {
    return starterPresets[templateCategory as TemplateCategoryKey] ?? starterPresets.cafe;
  }

  const categoryFromTemplateKey = getTemplateCategoryFromKey(templateKey);
  if (categoryFromTemplateKey) {
    return starterPresets[categoryFromTemplateKey] ?? starterPresets.cafe;
  }

  const source = `${templateKey ?? ""} ${restaurantCategory ?? ""}`.toLowerCase();

  if (source.includes("cafe") || source.includes("카페")) return starterPresets.cafe;
  if (source.includes("casual_dining") || source.includes("casual") || source.includes("캐주얼다이닝") || source.includes("캐주얼")) {
    return starterPresets.casual_dining ?? starterPresets.cafe;
  }
  if (source.includes("fast_food") || source.includes("fastfood") || source.includes("패스트푸드")) return starterPresets.fast_food ?? starterPresets.cafe;
  if (source.includes("brunch") || source.includes("브런치")) return starterPresets.brunch ?? starterPresets.cafe;
  if (source.includes("fine_dining") || source.includes("fine") || source.includes("dining") || source.includes("파인다이닝")) {
    return starterPresets.fine_dining ?? starterPresets.cafe;
  }

  return starterPresets.cafe;
}

function hasValue(value: string | null | undefined) {
  return Boolean(value?.trim());
}

function valueOrDefault(value: string | null | undefined, defaultValue: string) {
  return hasValue(value) ? value : defaultValue;
}

function valueOrNullableDefault(value: string | null | undefined, defaultValue: string | null) {
  return hasValue(value) ? value : defaultValue;
}

function pageSettingsAreEmpty(settings: Json | null | undefined) {
  return !settings || (typeof settings === "object" && !Array.isArray(settings) && Object.keys(settings).length === 0);
}

function getJsonRecord(value: Json | null | undefined): Record<string, Json> {
  return value && typeof value === "object" && !Array.isArray(value) ? { ...(value as Record<string, Json>) } : {};
}

/** Catalog and newly provisioned menus use the same initial display settings. */
export function getStarterPageSettings(preset: StarterPreset, serviceType: StarterServiceType = "menu") {
  const useLeanPreset = shouldUseLeanStarterPreset(serviceType);
  const starterPageSettings = useLeanPreset ? MENU_SCREEN_STARTER_PAGE_SETTINGS : STARTER_PAGE_SETTINGS;
  return {
    ...starterPageSettings,
    design: { ...starterPageSettings.design, ...(preset.design_id === "basic-upper-left" ? { backgroundColor: CORNER_PANEL_BACKGROUND, auxiliaryBackgroundColor: "#FFFFFF", representativeAlignment: "center" as const } : {}), pcTabletLayoutMode: getDefaultPcTabletLayoutMode(preset.template_key), appearance: getTemplateMenuAppearance(preset.template_key, preset.design_id), ...(preset.design_overrides && !preset.design_id ? structuredClone(preset.design_overrides) : {}), ...(preset.decorations && !preset.design_id ? { decorations: structuredClone(preset.decorations) } : {}) },
    multi_page_cover_background_opacity: preset.design_id ? 90 : 75,
    menu_cover_enabled: preset.menu_cover_enabled ?? starterPageSettings.menu_cover_enabled,
    menu_cover_visible_pc: preset.menu_cover_visible_pc ?? starterPageSettings.menu_cover_visible_pc,
    menu_cover_visible_tablet: preset.menu_cover_visible_tablet ?? starterPageSettings.menu_cover_visible_tablet,
    menu_cover_visible_mobile: preset.menu_cover_visible_mobile ?? starterPageSettings.menu_cover_visible_mobile,
    ...(preset.design_id ? { cover_image_visible: preset.template_key === "cafe_design_a", multi_page_cover_background_color: "#ffffff" } : {}),
    ...(isAubeTableTemplate(preset.template_key) && !preset.design_id
      ? { multi_page_cover_background_color: getAubeTableDefaultCoverBackgroundColor(preset.template_key) }
      : {}),
    ...(preset.cover_background && !preset.design_id
      ? { multi_page_cover_background_color: preset.cover_background.color, multi_page_cover_background_opacity: preset.cover_background.opacity, ...(preset.cover_background.image_visible === false ? { cover_image_visible: false } : {}), ...(preset.cover_background.text_visible === false ? { cover_text_visible: false } : {}) }
      : {}),
  };
}

async function applyStarterSiteDefaults(
  supabase: SupabaseClient,
  menuSiteId: string,
  preset: StarterPreset,
  serviceType: StarterServiceType
) {
  const useLeanPreset = shouldUseLeanStarterPreset(serviceType);
  const resolvedStarterPageSettings = getStarterPageSettings(preset, serviceType);
  const presetSettings = getJsonRecord((preset.site.settings ?? null) as Json | null);
  const siteSelect =
    "restaurant_name, restaurant_category, restaurant_type, restaurant_address, restaurant_phone, intro_title, intro_description, brand_description, menu_cover_label, menu_cover_title, menu_cover_description, about_description, opening_hours, map_url, logo_url, logo_path, cover_image_url, cover_image_path, page_settings, settings";
  const legacySiteSelect =
    "restaurant_name, restaurant_category, restaurant_address, restaurant_phone, intro_title, intro_description, brand_description, menu_cover_title, menu_cover_description, about_description, opening_hours, map_url, logo_url, logo_path, cover_image_url, cover_image_path, page_settings, settings";

  const primaryResult = await supabase
    .from("menu_sites")
    .select(siteSelect)
    .eq("id", menuSiteId)
    .maybeSingle();
  let site = primaryResult.data as Partial<MenuSiteUpdate> | null;
  let error = primaryResult.error;

  const siteErrorMessage = error?.message.toLowerCase() ?? "";
  if (error && ["restaurant_type", "menu_cover_label"].some((column) => siteErrorMessage.includes(column))) {
    const fallbackResult = await supabase.from("menu_sites").select(legacySiteSelect).eq("id", menuSiteId).maybeSingle();
    site = fallbackResult.data as Partial<MenuSiteUpdate> | null;
    error = fallbackResult.error;
  }

  if (error) {
    throw new Error(`기본 메뉴판 정보 확인에 실패했습니다: ${error?.message ?? "알 수 없는 오류"}`);
  }

  const existingSettings = getJsonRecord(site?.settings as Json | null | undefined);
  const nextSettings = { ...presetSettings, ...existingSettings };
  if (getSinglePageStarterTranslations(preset.template_key) || isAubeTableTemplate(preset.template_key)) {
    nextSettings.enabled_locales = ["ko", ...SINGLE_PAGE_STARTER_TRANSLATION_LOCALES];
  }
  const hasPresetLogoPath = Object.prototype.hasOwnProperty.call(preset.site, "logo_path");
  const presetLogoUrl = getStarterLogoUrl(preset);
  const presetLogoPath = hasPresetLogoPath ? (preset.site.logo_path ?? null) : null;

  const payload: MenuSiteUpdate = {
    restaurant_name: valueOrDefault(site?.restaurant_name, preset.site.restaurant_name),
    restaurant_category: valueOrDefault(site?.restaurant_category, preset.site.restaurant_category),
    restaurant_type: valueOrDefault(site?.restaurant_type, preset.site.restaurant_type),
    menu_cover_label: valueOrDefault(site?.menu_cover_label, preset.site.menu_cover_label),
    intro_title: useLeanPreset ? (site?.intro_title ?? null) : valueOrDefault(site?.intro_title, preset.site.intro_title),
    intro_description: useLeanPreset ? (site?.intro_description ?? null) : valueOrDefault(site?.intro_description, preset.site.intro_description),
    brand_description: shouldApplyLeanStoreDescription(preset, serviceType)
      ? valueOrDefault(site?.brand_description, preset.site.brand_description)
      : (site?.brand_description ?? null),
    menu_cover_title: valueOrDefault(site?.menu_cover_title, preset.site.menu_cover_title),
    menu_cover_description: valueOrDefault(site?.menu_cover_description, preset.site.menu_cover_description),
    about_description: useLeanPreset ? (site?.about_description ?? null) : valueOrDefault(site?.about_description, preset.site.about_description),
    opening_hours: valueOrDefault(site?.opening_hours, preset.site.opening_hours),
    restaurant_address: valueOrDefault(site?.restaurant_address, preset.site.restaurant_address),
    restaurant_phone: valueOrDefault(site?.restaurant_phone, preset.site.restaurant_phone),
    map_url: site?.map_url ?? null,
    logo_url: valueOrNullableDefault(site?.logo_url, presetLogoUrl),
    logo_path: valueOrNullableDefault(site?.logo_path, presetLogoPath),
    cover_image_url: valueOrDefault(site?.cover_image_url, preset.site.cover_image_url),
    cover_image_path: site?.cover_image_path ?? null,
    page_settings: pageSettingsAreEmpty(site?.page_settings) ? (resolvedStarterPageSettings as unknown as Json) : site?.page_settings,
    ...(Object.keys(nextSettings).length > 0 ? { settings: nextSettings } : {}),
    updated_at: new Date().toISOString(),
  };

  let { error: updateError } = await supabase.from("menu_sites").update(payload).eq("id", menuSiteId);

  const updateErrorMessage = updateError?.message.toLowerCase() ?? "";
  if (updateError && ["restaurant_type", "menu_cover_label"].some((column) => updateErrorMessage.includes(column))) {
    const legacyPayload: MenuSiteUpdate = { ...payload };
    delete legacyPayload.restaurant_type;
    delete legacyPayload.menu_cover_label;
    const fallbackResult = await supabase.from("menu_sites").update(legacyPayload).eq("id", menuSiteId);
    updateError = fallbackResult.error;
  }

  if (updateError) {
    throw new Error(`기본 메뉴판 정보 저장에 실패했습니다: ${updateError?.message ?? "알 수 없는 오류"}`);
  }
}

async function createDisplayMenuAStarterData(
  supabase: SupabaseClient,
  menuSiteId: string,
  templateKey: TemplateKey,
  options: CreateStarterMenuDataOptions = {}
) {
  const standardDesign = getDefaultDesignReview(options.designId ?? undefined, templateKey);
  const designer = isDisplayDesignerTemplate(templateKey) ? buildDisplayDesignerPreviewData(templateKey) : null;
  const previewData = designer ?? (standardDesign ? buildDisplayStandardPreviewData(standardDesign) : buildDisplayMenuAPreviewData());
  let translationOptions: unknown[] = [];
  const translationPromotions: unknown[] = [];
  const { count, error: countError } = await supabase
    .from("menu_pages")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuSiteId);

  if (countError) {
    throw new Error(`Display 기본 메뉴 중복 확인에 실패했습니다: ${countError.message}`);
  }

  if ((count ?? 0) > 0 && !options.force) {
    return { created: false, presetKey: "display", pageCount: 0, categoryCount: 0, itemCount: 0, chefCount: 0, eventCount: 0, socialLinkCount: 0 };
  }

  if (options.applySiteDefaults !== false) {
    const { data: site, error: siteError } = await supabase
      .from("menu_sites")
      .select("restaurant_name, restaurant_category, restaurant_type, restaurant_address, restaurant_phone, page_settings, settings")
      .eq("id", menuSiteId)
      .maybeSingle();

    if (siteError) {
      throw new Error(`Display 기본 메뉴판 정보 확인에 실패했습니다: ${siteError.message}`);
    }

    const sitePayload: MenuSiteUpdate = {
      restaurant_name: valueOrDefault(site?.restaurant_name, previewData.menuSite.restaurant_name ?? "ArtiMenu Display Cafe"),
      restaurant_category: valueOrDefault(site?.restaurant_category, designer?.menuSite.restaurant_category ?? (standardDesign ? "음식점" : "디스플레이")),
      restaurant_type: valueOrDefault(site?.restaurant_type, designer?.menuSite.restaurant_type ?? (standardDesign ? "restaurant" : "cafe")),
      settings: { ...getJsonRecord(site?.settings), ...(standardDesign ? { ...getNeutralDesignAppearance(), menu_design_id: standardDesign.id } : {}), enabled_locales: ["ko", ...SINGLE_PAGE_STARTER_TRANSLATION_LOCALES] },
      restaurant_address: site?.restaurant_address ?? "",
      restaurant_phone: site?.restaurant_phone ?? "",
      page_settings: pageSettingsAreEmpty(site?.page_settings) ? (previewData.menuSite.page_settings as Json) : site?.page_settings,
      updated_at: new Date().toISOString(),
    };

    const { error: updateError } = await supabase.from("menu_sites").update(sitePayload).eq("id", menuSiteId);
    if (updateError) {
      throw new Error(`Display 기본 메뉴판 정보 저장에 실패했습니다: ${updateError.message}`);
    }
  }

  const pageInserts: MenuPageInsert[] = previewData.pages.map((page) => ({
    menu_site_id: menuSiteId,
    title: page.title,
    description: page.description,
    description_visible: page.description_visible,
    display_settings: page.display_settings as Json,
    legacy_section_key: page.legacy_section_key,
    visible: page.visible,
    sort_order: page.sort_order,
  }));

  const { data: insertedPages, error: pagesError } = await supabase
    .from("menu_pages")
    .insert(pageInserts)
    .select("id, title, sort_order");

  if (pagesError) {
    throw new Error(`Display 기본 페이지 생성에 실패했습니다: ${pagesError.message}`);
  }

  const pageIdByPreviewId = new Map(
    previewData.pages.flatMap((page) => {
      const insertedPage = (insertedPages ?? []).find((row) => row.title === page.title && row.sort_order === page.sort_order);
      return insertedPage ? [[page.id, insertedPage.id]] : [];
    })
  );

  const categoryInserts: MenuCategoryInsert[] = previewData.categories.map((category) => ({
    menu_site_id: menuSiteId,
    menu_page_id: category.menu_page_id ? pageIdByPreviewId.get(category.menu_page_id) ?? null : null,
    name: category.name,
    description: null,
    description_visible: false,
    section_key: "main_menu",
    visible: category.visible,
    sort_order: category.sort_order,
  }));

  const { data: insertedCategories, error: categoriesError } = await supabase
    .from("menu_categories")
    .insert(categoryInserts)
    .select("id, name, menu_page_id, sort_order");

  if (categoriesError) {
    throw new Error(`Display 기본 카테고리 생성에 실패했습니다: ${categoriesError.message}`);
  }

  const categoryIdByPreviewId = new Map(
    previewData.categories.flatMap((category) => {
      const menuPageId = category.menu_page_id ? pageIdByPreviewId.get(category.menu_page_id) ?? null : null;
      const insertedCategory = (insertedCategories ?? []).find((row) => (
        row.name === category.name &&
        row.menu_page_id === menuPageId &&
        row.sort_order === category.sort_order
      ));
      return insertedCategory ? [[category.id, insertedCategory.id]] : [];
    })
  );

  const priceColumnInserts: MenuCategoryPriceColumnInsert[] = previewData.categories.flatMap((category) => {
    const categoryId = categoryIdByPreviewId.get(category.id);
    if (!categoryId) return [];

    return category.priceColumns.map((column) => ({
      menu_site_id: menuSiteId,
      category_id: categoryId,
      key: column.key,
      label: column.label,
      visible: column.visible,
      sort_order: column.sortOrder,
    }));
  });
  const priceColumnIdByPreviewId = new Map<string, string>();

  if (priceColumnInserts.length > 0) {
    const { data: insertedPriceColumns, error: priceColumnsError } = await supabase
      .from("menu_category_price_columns")
      .insert(priceColumnInserts)
      .select("id, category_id, key");

    if (priceColumnsError) {
      throw new Error(`Display 기본 가격 열 생성에 실패했습니다: ${priceColumnsError.message}`);
    }

    for (const category of previewData.categories) {
      const categoryId = categoryIdByPreviewId.get(category.id);
      if (!categoryId) continue;
      for (const column of category.priceColumns) {
        const insertedColumn = (insertedPriceColumns ?? []).find((row) => row.category_id === categoryId && row.key === column.key);
        if (insertedColumn) priceColumnIdByPreviewId.set(column.id, insertedColumn.id);
      }
    }
  }

  const itemInserts: MenuItemInsert[] = previewData.items.map((item) => ({
    menu_site_id: menuSiteId,
    category_id: item.category_id ? categoryIdByPreviewId.get(item.category_id) ?? null : null,
    name: item.name,
    set_name: item.set_name ?? null,
    description: null,
    price: item.price,
    price_label: item.price_label,
    portion_label: null,
    image_url: item.image_url,
    image_path: null,
    badge_label: item.badge_label,
    recommended: item.recommended,
    price_visible: item.price_visible,
    portion_visible: false,
    traits_visible: false,
    visible: item.visible,
    sort_order: item.sort_order,
  }));

  let { data: insertedItems, error: itemsError } = await supabase
    .from("menu_items")
    .insert(itemInserts)
    .select("id, name, category_id, menu_page_id, sort_order");

  if (
    itemsError &&
    (itemsError.message.toLowerCase().includes("badge_label") ||
      itemsError.message.toLowerCase().includes("could not find") ||
      itemsError.code === "42703")
  ) {
    const fallbackItemInserts = itemInserts.map((menuItem) => {
      const fallbackMenuItem = { ...menuItem };
      delete fallbackMenuItem.badge_label;
      return fallbackMenuItem;
    });
    const fallbackResult = await supabase.from("menu_items").insert(fallbackItemInserts).select("id, name, category_id, menu_page_id, sort_order");
    insertedItems = fallbackResult.data;
    itemsError = fallbackResult.error;
  }

  if (itemsError) {
    throw new Error(`Display 기본 아이템 생성에 실패했습니다: ${itemsError.message}`);
  }

  const itemIdByPreviewId = new Map(
    previewData.items.flatMap((item) => {
      const categoryId = item.category_id ? categoryIdByPreviewId.get(item.category_id) ?? null : null;
      const insertedItem = (insertedItems ?? []).find((row) => (
        row.name === item.name &&
        row.category_id === categoryId &&
        row.sort_order === item.sort_order
      ));
      return insertedItem ? [[item.id, insertedItem.id]] : [];
    })
  );

  const priceColumnValueInserts: MenuItemPriceColumnValueInsert[] = previewData.items.flatMap((item) => {
    const menuItemId = itemIdByPreviewId.get(item.id);
    if (!menuItemId) return [];

    return item.priceColumnValues.flatMap((value) => {
      const priceColumnId = priceColumnIdByPreviewId.get(value.priceColumnId);
      if (!priceColumnId) return [];
      return [{
        menu_item_id: menuItemId,
        price_column_id: priceColumnId,
        price: value.price,
        price_label: value.priceLabel,
        visible: value.visible,
      }];
    });
  });

  if (priceColumnValueInserts.length > 0) {
    const { error: priceColumnValuesError } = await supabase
      .from("menu_item_price_column_values")
      .insert(priceColumnValueInserts);

    if (priceColumnValuesError) {
      throw new Error(`Display 기본 가격 열 값 생성에 실패했습니다: ${priceColumnValuesError.message}`);
    }
  }

  const priceOptionInserts: MenuItemPriceOptionInsert[] = previewData.priceOptions.flatMap((option) => {
    const menuItemId = itemIdByPreviewId.get(option.menu_item_id);
    if (!menuItemId) return [];

    return [{
      menu_site_id: menuSiteId,
      menu_item_id: menuItemId,
      label: option.label,
      price: option.price,
      price_label: option.price_label,
      visible: option.visible,
      sort_order: option.sort_order,
    }];
  });

  if (priceOptionInserts.length > 0) {
    const { data: options, error: priceOptionsError } = await supabase.from("menu_item_price_options").insert(priceOptionInserts).select("id, menu_item_id, label, sort_order");
    translationOptions = options ?? [];

    if (
      priceOptionsError &&
      !priceOptionsError.message.toLowerCase().includes("menu_item_price_options") &&
      !priceOptionsError.message.toLowerCase().includes("does not exist") &&
      priceOptionsError.code !== "42P01"
    ) {
      throw new Error(`Display 기본 가격 옵션 생성에 실패했습니다: ${priceOptionsError.message}`);
    }
  }

  for (const timeSale of previewData.timeSales) {
    const resolvedTargets = timeSale.items.flatMap((target) => {
      const menuItemId = itemIdByPreviewId.get(target.menuItemId);
      if (!menuItemId || target.salePrice == null) return [];
      const resolvedPriceColumnId = target.priceColumnId ? priceColumnIdByPreviewId.get(target.priceColumnId) : null;
      if (target.priceColumnId && !resolvedPriceColumnId) return [];
      return [{
        menuItemId,
        priceColumnId: resolvedPriceColumnId ?? null,
        salePrice: target.salePrice,
        salePriceLabel: target.salePriceLabel,
        visible: target.visible,
      }];
    });
    if (resolvedTargets.length === 0) continue;

    const campaignWindow = getStarterTimeSaleCampaignWindow(timeSale.timeDisplayMode === "countdown" ? { duration_minutes: DISPLAY_STARTER_COUNTDOWN_MINUTES } : undefined);
    const promotionSettings: Record<string, Json> = {
      time_display_mode: timeSale.timeDisplayMode,
      badge_text: timeSale.badgeText,
      badge_background_color: timeSale.badgeBackgroundColor,
    };
    if (timeSale.displayText) promotionSettings.time_display_text = timeSale.displayText;

    const { data: promotion, error: promotionError } = await supabase
      .from("menu_promotions")
      .insert({
        menu_site_id: menuSiteId,
        type: TIME_SALE_TYPE,
        name: timeSale.name,
        active: true,
        schedule_type: "once",
        starts_at: campaignWindow.startsAt,
        ends_at: campaignWindow.endsAt,
        daily_start_time: null,
        daily_end_time: null,
        timezone: TIME_SALE_TIMEZONE,
        settings: promotionSettings as Json,
      } satisfies MenuPromotionInsert)
      .select("id")
      .single();

    if (promotionError) {
      if (promotionError.code === "42P01" || promotionError.message.toLowerCase().includes("menu_promotions")) continue;
      throw new Error(`Display default sale creation failed: ${promotionError.message}`);
    }

    translationPromotions.push({ id: promotion.id, name: timeSale.name });
    const promotionItems: MenuPromotionItemInsert[] = resolvedTargets.map((target) => ({
        promotion_id: promotion.id,
        menu_item_id: target.menuItemId,
        price_column_id: target.priceColumnId,
        sale_price: target.salePrice,
        sale_price_label: target.salePriceLabel,
        visible: target.visible,
      }));

    const { error: promotionItemError } = await supabase.from("menu_promotion_items").insert(promotionItems);
    if (
      promotionItemError &&
      promotionItemError.code !== "42P01" &&
      !promotionItemError.message.toLowerCase().includes("menu_promotion_items")
    ) {
      throw new Error(`Display default sale target creation failed: ${promotionItemError.message}`);
    }
  }

  await createCatalogStarterTranslations({ supabase, menuSiteId, templateKey, source: previewData,
    records: { pages: insertedPages ?? [], categories: insertedCategories ?? [], items: insertedItems ?? [], options: translationOptions, promotions: translationPromotions } });

  return {
    created: true,
    presetKey: "display",
    pageCount: pageInserts.length,
    categoryCount: categoryInserts.length,
    itemCount: itemInserts.length,
    chefCount: 0,
    eventCount: 0,
    socialLinkCount: 0,
  };
}

export async function createStarterMenuData(
  supabase: SupabaseClient,
  menuSiteId: string,
  templateKey?: string | null,
  restaurantCategory?: string | null,
  templateCategory?: string | null,
  productKey?: string | null,
  options: CreateStarterMenuDataOptions = {}
) {
  if (isDisplayMenuATemplateKey(templateKey)) {
    return createDisplayMenuAStarterData(supabase, menuSiteId, templateKey as TemplateKey, options);
  }

  const preset = getStarterPreset(templateKey, restaurantCategory, templateCategory, options.designId);
  if (isCafeAStarterTemplateKey(templateKey) && preset.pages.length !== 1) {
    throw new Error("CafeA starter family 기본 메뉴는 메뉴 페이지 1개로만 생성되어야 합니다.");
  }

  const serviceType = getStarterServiceType(productKey);
  const useLeanPreset = shouldUseLeanStarterPreset(serviceType);
  const starterMenuItemsVisible = preset.sample_items_visible ?? !useLeanPreset;
  const maxPriceOptionsPerItem = getTemplateCapabilities(templateKey).maxPriceOptionsPerItem ?? MENU_LIMITS.maxPriceOptionsPerItem;
  const { count, error: countError } = await supabase
    .from("menu_pages")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", menuSiteId);

  if (countError) {
    throw new Error(`기본 메뉴 중복 확인에 실패했습니다: ${countError.message}`);
  }

  if ((count ?? 0) > 0 && !options.force) {
    return { created: false, presetKey: preset.key, pageCount: 0, categoryCount: 0, itemCount: 0, chefCount: 0, eventCount: 0, socialLinkCount: 0 };
  }

  if (options.applySiteDefaults !== false) {
    await applyStarterSiteDefaults(supabase, menuSiteId, preset, serviceType);
  }

  const pageInserts: AubeTableMenuPageInsert[] = preset.pages.map((page, index) => ({
    menu_site_id: menuSiteId,
    title: page.title,
    description: page.description ?? null,
    description_visible: page.description_visible ?? Boolean(page.description),
    legacy_section_key: page.legacy_section_key,
    visible: true,
    sort_order: index,
    ...(isAubeTableTemplate(templateKey)
      ? {
          layout_columns: page.layout_columns ?? 1,
          text_alignment: page.text_alignment ?? "left",
        }
      : {}),
  }));

  const { data: pages, error: pagesError } = await supabase.from("menu_pages").insert(pageInserts as never).select("id, title, sort_order");

  if (pagesError) {
    throw new Error(`기본 메뉴 페이지 생성에 실패했습니다: ${pagesError.message}`);
  }

  const pageIdByTitle = new Map((pages ?? []).map((page) => [page.title, page.id]));
  const pageIdByStarterKey = new Map<string, string>();
  preset.pages.forEach((page) => {
    const pageId = pageIdByTitle.get(page.title);
    if (page.key && pageId) pageIdByStarterKey.set(page.key, pageId);
  });
  let translationWidgets: unknown[] = [];
  let translationOptions: unknown[] = [];
  const translationPromotions: unknown[] = [];
  // Catalog samples and purchased menus share the registered widget configuration.
  // Existing menus return above; never refill or replace a customer's widgets.
  if (getTemplateCapabilities(templateKey).menuWidgets.enabled && preset.widgets?.length) {
    const widgetInserts: Database["public"]["Tables"]["menu_widgets"]["Insert"][] = preset.widgets.map((widget, index) => {
      const pageId = widget.page_key ? pageIdByStarterKey.get(widget.page_key) : pages?.[0]?.id;
      if (!pageId) throw new Error("기본 위젯을 연결할 메뉴 페이지를 찾을 수 없습니다.");
      return {
        menu_site_id: menuSiteId, menu_page_id: pageId, widget_type: widget.type,
        title: widget.type === "image" ? null : widget.title ?? null,
        description: widget.type === "image" ? null : widget.description ?? null,
        image_url: widget.type === "text" ? null : widget.image_url ?? null,
        image_path: widget.type === "text" ? null : widget.image_path ?? null,
        sort_order: widget.sort_order ?? index,
        visible: widget.visible ?? templateKey === "cafe_mocha_forest_a",
        settings: { schemaVersion: MENU_WIDGET_SETTINGS_VERSION, ...widget.settings },
      };
    });
    const { data: widgets, error: widgetsError } = await supabase.from("menu_widgets").insert(widgetInserts).select("id, menu_page_id, sort_order");
    translationWidgets = widgets ?? [];
    if (widgetsError) throw new Error(`기본 위젯 생성에 실패했습니다: ${widgetsError.message}`);
  }

  const categoryInserts: AubeTableMenuCategoryInsert[] = preset.pages.flatMap((page) => {
    const pageId = pageIdByTitle.get(page.title);
    return page.categories.map((category, index) => ({
      menu_site_id: menuSiteId,
      menu_page_id: pageId ?? null,
      name: category.name,
      description: category.description ?? null,
      description_visible: category.description_visible ?? Boolean(category.description),
      section_key: category.section_key ?? page.legacy_section_key,
      visible: true,
      sort_order: index + 1,
      ...(isAubeTableTemplate(templateKey)
        ? {
            course_price: category.course_price ?? null,
            course_price_label: category.course_price_label ?? null,
            course_price_visible: category.course_price_visible ?? true,
            course_price_description: category.course_price_description ?? null,
            course_price_description_visible: category.course_price_description_visible ?? true,
            ...starterCourseOrderColumns(preset.template_key ?? templateKey, category),
          }
        : {}),
    }));
  });

  const { data: categories, error: categoriesError } = await supabase
    .from("menu_categories")
    .insert(categoryInserts as never)
    .select("id, name, menu_page_id, sort_order");

  if (categoriesError) {
    throw new Error(`기본 메뉴 카테고리 생성에 실패했습니다: ${categoriesError.message}`);
  }

  const categoryIdByKey = new Map((categories ?? []).map((category) => [`${category.menu_page_id ?? ""}:${category.name}`, category.id]));
  const categoryIdByStarterKey = new Map<string, string>();
  preset.pages.forEach((page) => {
    const pageId = pageIdByTitle.get(page.title) ?? "";
    page.categories.forEach((category) => {
      const categoryId = categoryIdByKey.get(`${pageId}:${category.name}`);
      if (category.key && categoryId) categoryIdByStarterKey.set(category.key, categoryId);
    });
  });
  const categoryPriceColumnInserts: MenuCategoryPriceColumnInsert[] = preset.pages.flatMap((page) => {
    const pageId = pageIdByTitle.get(page.title) ?? "";
    return page.categories.flatMap((category) => {
      const categoryId = categoryIdByKey.get(`${pageId}:${category.name}`);
      if (!categoryId || !category.price_columns?.length) return [];

      return category.price_columns.map((column, index) => ({
        menu_site_id: menuSiteId,
        category_id: categoryId,
        key: column.key,
        label: column.label,
        visible: column.visible ?? true,
        sort_order: index,
      }));
    });
  });

  let insertedPriceColumns:
    | Array<Pick<Database["public"]["Tables"]["menu_category_price_columns"]["Row"], "id" | "category_id" | "key">>
    | null = null;
  if (categoryPriceColumnInserts.length > 0) {
    const { data, error } = await supabase
      .from("menu_category_price_columns")
      .insert(categoryPriceColumnInserts)
      .select("id, category_id, key");

    if (error && error.code !== "42P01" && !error.message.toLowerCase().includes("menu_category_price_columns")) {
      throw new Error(`기본 가격 컬럼 생성에 실패했습니다: ${error.message}`);
    }

    insertedPriceColumns = data;
  }

  const priceColumnIdByKey = new Map(
    (insertedPriceColumns ?? []).map((column) => [`${column.category_id}:${column.key}`, column.id])
  );
  const itemInserts: AubeTableMenuItemInsert[] = preset.pages.flatMap((page) => {
    const pageId = pageIdByTitle.get(page.title) ?? "";
    const courseItems = page.categories.flatMap((category) => {
      const categoryId = categoryIdByKey.get(`${pageId}:${category.name}`) ?? null;
      return category.items.map((menuItem, index) => ({
        menu_site_id: menuSiteId,
        category_id: categoryId,
        ...(isAubeTableTemplate(templateKey) ? { menu_page_id: pageId || null } : {}),
        name: menuItem.name,
        set_name: menuItem.set_name ?? null,
        description: menuItem.description,
        price: menuItem.price,
        price_label: menuItem.price_label ?? null,
        price_note: menuItem.price_note ?? null,
        portion_label: menuItem.portion_label ?? null,
        image_url: getStarterItemImage(preset, menuItem),
        image_path: null,
        badge_label: menuItem.badge_label ?? (menuItem.recommended ? "추천" : null),
        recommended: menuItem.recommended ?? false,
        is_sold_out: menuItem.is_sold_out ?? false,
        price_visible:
          menuItem.price_visible ??
          !(isAubeTableTemplate(templateKey) && menuItem.price === 0 && !menuItem.price_label),
        portion_visible: Boolean(menuItem.portion_label),
        traits_visible: true,
        visible: starterMenuItemsVisible,
        sort_order: index + 1,
        // Sample order options (담기 choices); the same source feeds the catalog preview.
        order_customization: getStarterItemOrderCustomization(preset.template_key ?? templateKey, category, menuItem,
          key => priceColumnIdByKey.get(`${categoryId}:${key}`)) as Json | null,
      }));
    });
    const directItems = (page.direct_items ?? []).map((menuItem, index) => ({
      menu_site_id: menuSiteId,
      menu_page_id: pageId || null,
      category_id: null,
      name: menuItem.name,
      set_name: menuItem.set_name ?? null,
      description: menuItem.description,
      price: menuItem.price,
      price_label: menuItem.price_label ?? null,
      price_note: menuItem.price_note ?? null,
      portion_label: menuItem.portion_label ?? null,
      image_url: menuItem.image_url ?? null,
      image_path: null,
      badge_label: menuItem.badge_label ?? (menuItem.recommended ? "추천" : null),
      recommended: menuItem.recommended ?? false,
      is_sold_out: menuItem.is_sold_out ?? false,
      price_visible: menuItem.price_visible ?? true,
      portion_visible: Boolean(menuItem.portion_label),
      traits_visible: true,
      visible: starterMenuItemsVisible,
      sort_order: index + 1,
    } satisfies AubeTableMenuItemInsert));
    return [...courseItems, ...directItems];
  });

  let { data: insertedItems, error: itemsError } = await supabase.from("menu_items").insert(itemInserts as never).select("id, name, category_id, menu_page_id, sort_order");

  if (
    itemsError &&
    (itemsError.message.toLowerCase().includes("badge_label") ||
      itemsError.message.toLowerCase().includes("could not find") ||
      itemsError.code === "42703")
  ) {
    const fallbackItemInserts = itemInserts.map((menuItem) => {
      const fallbackMenuItem = { ...menuItem };
      delete fallbackMenuItem.badge_label;
      return fallbackMenuItem;
    });
    const fallbackResult = await supabase.from("menu_items").insert(fallbackItemInserts as never).select("id, name, category_id, menu_page_id, sort_order");
    insertedItems = fallbackResult.data;
    itemsError = fallbackResult.error;
  }

  if (itemsError) {
    throw new Error(`기본 메뉴 아이템 생성에 실패했습니다: ${itemsError.message}`);
  }

  // Names can repeat inside a starter category; preserve each inserted row.
  const itemIdByKey = new Map((insertedItems ?? []).map((menuItem) => [`${menuItem.category_id ?? ""}:${menuItem.sort_order}:${menuItem.name}`, menuItem.id]));
  const itemIdByStarterKey = new Map<string, string>();
  const itemIdByName = new Map<string, string>();
  preset.pages.forEach((page) => {
    const pageId = pageIdByTitle.get(page.title) ?? "";
    page.categories.forEach((category) => {
      const categoryId = categoryIdByKey.get(`${pageId}:${category.name}`) ?? "";
      category.items.forEach((menuItem, index) => {
        const insertedItemId = itemIdByKey.get(`${categoryId}:${index + 1}:${menuItem.name}`);
        if (!insertedItemId) return;
        if (menuItem.key) itemIdByStarterKey.set(menuItem.key, insertedItemId);
        itemIdByName.set(menuItem.name, insertedItemId);
      });
    });
  });

  const starterFeaturedSlides = resolveStarterFeaturedSlidesByKey(preset, itemIdByStarterKey, itemIdByName);
  const firstCompleteStarterFeaturedSlide = getFirstCompleteStarterFeaturedSlide(starterFeaturedSlides);
  const firstStarterFeaturedImageSlide = getFirstStarterFeaturedImageSlide(starterFeaturedSlides);
  const starterFeaturedItemNames = getStarterFeaturedItemNames(preset);
  if (starterFeaturedItemNames.length > 0 || starterFeaturedSlides.length > 0) {
    const featuredItemId =
      firstCompleteStarterFeaturedSlide?.featured_item_id ??
      (preset.featured_item_key ? itemIdByStarterKey.get(preset.featured_item_key) ?? null : null) ??
      (preset.featured_item_name ? itemIdByName.get(preset.featured_item_name) ?? null : null) ??
      starterFeaturedItemNames.map((name) => itemIdByName.get(name) ?? null).find((id): id is string => Boolean(id)) ??
      null;

    if (featuredItemId || firstStarterFeaturedImageSlide) {
      const { data: siteSettings, error: siteSettingsError } = await supabase
        .from("menu_sites")
        .select("page_settings")
        .eq("id", menuSiteId)
        .maybeSingle();

      if (siteSettingsError) {
        throw new Error(`대표 추천 메뉴 기본값 확인에 실패했습니다: ${siteSettingsError.message}`);
      }

      const nextPageSettings = {
        ...getJsonRecord(siteSettings?.page_settings),
        featured_item_enabled: Boolean(featuredItemId) && preset.design_id !== "basic-upper-left",
        featured_item_id: featuredItemId,
        ...(starterFeaturedSlides.length > 0 ? { featured_slides: starterFeaturedSlides as unknown as Json } : {}),
      } satisfies Record<string, Json>;

      const { error: featuredSettingsError } = await supabase
        .from("menu_sites")
        .update({
          ...(firstStarterFeaturedImageSlide
            ? {
                cover_image_url: firstStarterFeaturedImageSlide.image_url,
                cover_image_path: firstStarterFeaturedImageSlide.image_path,
              }
            : {}),
          page_settings: nextPageSettings as Json,
          updated_at: new Date().toISOString(),
        })
        .eq("id", menuSiteId);

      if (featuredSettingsError) {
        throw new Error(`대표 추천 메뉴 기본값 저장에 실패했습니다: ${featuredSettingsError.message}`);
      }
    }
  }

  const priceColumnValueInserts: MenuItemPriceColumnValueInsert[] = preset.pages.flatMap((page) => {
    const pageId = pageIdByTitle.get(page.title) ?? "";
    return page.categories.flatMap((category) => {
      const categoryId = categoryIdByKey.get(`${pageId}:${category.name}`) ?? "";
      return category.items.flatMap((menuItem, itemIndex) => {
        const menuItemId = itemIdByKey.get(`${categoryId}:${itemIndex + 1}:${menuItem.name}`);
        if (!menuItemId || !menuItem.price_column_values?.length) return [];

        return menuItem.price_column_values.flatMap((columnValue) => {
          const priceColumnId = priceColumnIdByKey.get(`${categoryId}:${columnValue.key}`);
          const hasPrice = typeof columnValue.price === "number" && Number.isFinite(columnValue.price);
          if (!priceColumnId || !hasPrice) return [];

          return [{
            menu_item_id: menuItemId,
            price_column_id: priceColumnId,
            price: columnValue.price ?? null,
            price_label: columnValue.price_label ?? null,
            visible: columnValue.visible ?? true,
          }];
        });
      });
    });
  });

  if (priceColumnValueInserts.length > 0) {
    const { error } = await supabase.from("menu_item_price_column_values").insert(priceColumnValueInserts);

    if (error && error.code !== "42P01" && !error.message.toLowerCase().includes("menu_item_price_column_values")) {
      throw new Error(`기본 옵션 컬럼 가격 생성에 실패했습니다: ${error.message}`);
    }
  }

  const priceOptionInserts: MenuItemPriceOptionInsert[] = preset.pages.flatMap((page) => {
    const pageId = pageIdByTitle.get(page.title) ?? "";
    return page.categories.flatMap((category) => {
      const categoryId = categoryIdByKey.get(`${pageId}:${category.name}`) ?? "";
      return category.items.flatMap((menuItem, itemIndex) => {
        const menuItemId = itemIdByKey.get(`${categoryId}:${itemIndex + 1}:${menuItem.name}`);
        if (!menuItemId || !menuItem.price_options?.length) return [];

        return menuItem.price_options.slice(0, maxPriceOptionsPerItem).map((option, index) => ({
          menu_site_id: menuSiteId,
          menu_item_id: menuItemId,
          label: option.label,
          price: option.price ?? null,
          price_label: option.price_label ?? null,
          visible: true,
          sort_order: index + 1,
        }));
      });
    });
  });

  if (priceOptionInserts.length > 0) {
    const { data: options, error: priceOptionsError } = await supabase.from("menu_item_price_options").insert(priceOptionInserts).select("id, menu_item_id, label, sort_order");
    translationOptions = options ?? [];

    if (
      priceOptionsError &&
      !priceOptionsError.message.toLowerCase().includes("menu_item_price_options") &&
      !priceOptionsError.message.toLowerCase().includes("does not exist") &&
      priceOptionsError.code !== "42P01"
    ) {
      throw new Error(`기본 가격 옵션 생성에 실패했습니다: ${priceOptionsError.message}`);
    }
  }

  const starterTimeSales = preset.time_sales ?? [];
  if (starterTimeSales.length > 0) {
    for (const timeSale of starterTimeSales) {
      const campaignWindow = getStarterTimeSaleCampaignWindow(timeSale);
      const resolvedTargets = (timeSale.targets ?? []).flatMap((saleTarget) => {
        const targetItems = preset.pages.flatMap((page) => {
          const pageId = pageIdByTitle.get(page.title) ?? "";
          return page.categories.flatMap((category) => {
            const categoryId = categoryIdByKey.get(`${pageId}:${category.name}`) ?? "";
            const starterItemIndex = category.items.findIndex((menuItem) =>
              saleTarget.target_item_key
                ? menuItem.key === saleTarget.target_item_key
                : menuItem.name === saleTarget.target_item_name
            );
            const starterItem = category.items[starterItemIndex];
            const menuItemId = starterItem ? itemIdByKey.get(`${categoryId}:${starterItemIndex + 1}:${starterItem.name}`) : null;
            return menuItemId ? [{ categoryId, menuItemId }] : [];
          });
        });
        const target = targetItems[0];
        if (!target) return [];

        const priceColumnId = saleTarget.target_price_column_key
          ? priceColumnIdByKey.get(`${target.categoryId}:${saleTarget.target_price_column_key}`) ?? null
          : null;
        if (saleTarget.target_price_column_key && !priceColumnId) return [];

        return [{
          menuItemId: target.menuItemId,
          priceColumnId,
          salePrice: saleTarget.sale_price,
          salePriceLabel: saleTarget.sale_price_label ?? null,
        }];
      });
      if (resolvedTargets.length === 0) continue;

      const promotionSettings: Record<string, Json> = {
        time_display_mode: timeSale.time_display_mode ?? DEFAULT_TIME_SALE_DISPLAY_MODE,
        badge_text: timeSale.badge_text ?? DEFAULT_TIME_SALE_BADGE_TEXT,
        badge_background_color: timeSale.badge_background_color ?? DEFAULT_TIME_SALE_BADGE_BACKGROUND_COLOR,
      };
      if (timeSale.time_display_text) {
        promotionSettings.time_display_text = timeSale.time_display_text;
      }

      const promotionPayload: MenuPromotionInsert = {
        menu_site_id: menuSiteId,
        type: TIME_SALE_TYPE,
        name: timeSale.name,
        active: true,
        schedule_type: timeSale.schedule_type ?? "daily_window",
        starts_at: campaignWindow.startsAt,
        ends_at: campaignWindow.endsAt,
        daily_start_time: timeSale.daily_start_time ?? null,
        daily_end_time: timeSale.daily_end_time ?? null,
        timezone: TIME_SALE_TIMEZONE,
        settings: promotionSettings as Json,
      };

      const { data: promotion, error: promotionError } = await supabase
        .from("menu_promotions")
        .insert(promotionPayload)
        .select("id")
        .single();

      if (promotionError) {
        if (promotionError.code === "42P01" || promotionError.message.toLowerCase().includes("menu_promotions")) continue;
        throw new Error(`기본 타임세일 생성에 실패했습니다: ${promotionError.message}`);
      }
      translationPromotions.push({ id: promotion.id, name: timeSale.name });

      const promotionItemPayload: MenuPromotionItemInsert[] = resolvedTargets.map((target) => ({
        promotion_id: promotion.id,
        menu_item_id: target.menuItemId,
        price_column_id: target.priceColumnId,
        sale_price: target.salePrice,
        sale_price_label: target.salePriceLabel,
        visible: true,
      }));
      const { error: promotionItemError } = await supabase
        .from("menu_promotion_items")
        .insert(promotionItemPayload);

      if (
        promotionItemError &&
        promotionItemError.code !== "42P01" &&
        !promotionItemError.message.toLowerCase().includes("menu_promotion_items")
      ) {
        throw new Error(`기본 타임세일 대상 생성에 실패했습니다: ${promotionItemError.message}`);
      }
    }
  }

  if (preset.template_key && (getSinglePageStarterTranslations(preset.template_key) || isAubeTableTemplate(preset.template_key))) {
    await createCatalogStarterTranslations({ supabase, menuSiteId, templateKey: preset.template_key as TemplateKey, designId: preset.design_id,
      records: { pages: pages ?? [], categories: categories ?? [], items: insertedItems ?? [], options: translationOptions, widgets: translationWidgets, promotions: translationPromotions } });
  }

  const includeAuxiliaryContent = options.includeAuxiliaryContent !== false;
  const chefInserts: MenuChefInsert[] = useLeanPreset || !includeAuxiliaryContent
    ? []
    : preset.chefs.slice(0, MENU_LIMITS.maxChefsPerSite).map((chef, index) => ({
        menu_site_id: menuSiteId,
        chef_name: chef.chef_name,
        chef_role: chef.chef_role,
        chef_description: chef.chef_description,
        chef_image_url: STARTER_PLACEHOLDERS.chef,
        chef_image_path: null,
        visible: true,
        sort_order: index + 1,
      }));

  if (chefInserts.length > 0) {
    const { error: chefsError } = await supabase.from("menu_chefs").insert(chefInserts);

    if (chefsError) {
      throw new Error(`기본 셰프/인물 정보 생성에 실패했습니다: ${chefsError.message}`);
    }
  }

  const eventInserts: MenuEventInsert[] = useLeanPreset || !includeAuxiliaryContent
    ? []
    : preset.events.slice(0, MENU_LIMITS.maxEventsPerSite).map((event, index) => ({
        menu_site_id: menuSiteId,
        event_title: event.event_title,
        event_subtitle: event.event_subtitle,
        event_description: event.event_description,
        event_period: event.event_period,
        event_image_url: STARTER_PLACEHOLDERS.event,
        event_image_path: null,
        event_benefit: event.event_benefit,
        event_detail: event.event_detail,
        event_regular_price_label: event.event_regular_price_label,
        event_sale_price_label: event.event_sale_price_label,
        event_price_visible: true,
        visible: true,
        sort_order: index + 1,
      }));

  if (eventInserts.length > 0) {
    const { error: eventsError } = await supabase.from("menu_events").insert(eventInserts);

    if (eventsError) {
      throw new Error(`기본 이벤트 생성에 실패했습니다: ${eventsError.message}`);
    }
  }

  const socialLinkInserts: MenuSocialLinkInsert[] = useLeanPreset || !includeAuxiliaryContent
    ? []
    : preset.socialLinks.slice(0, MENU_LIMITS.maxSocialLinksPerSite).map((link, index) => ({
        menu_site_id: menuSiteId,
        type: link.type,
        label: link.label,
        display_name: link.display_name,
        url: link.url,
        visible: true,
        sort_order: index,
      }));

  if (socialLinkInserts.length > 0) {
    const { error: socialLinksError } = await supabase.from("menu_social_links").insert(socialLinkInserts);

    if (socialLinksError) {
      throw new Error(`기본 SNS 링크 생성에 실패했습니다: ${socialLinksError.message}`);
    }
  }

  return {
    created: true,
    presetKey: preset.key,
    pageCount: pageInserts.length,
    categoryCount: categoryInserts.length,
    itemCount: itemInserts.length,
    chefCount: chefInserts.length,
    eventCount: eventInserts.length,
    socialLinkCount: socialLinkInserts.length,
  };
}
