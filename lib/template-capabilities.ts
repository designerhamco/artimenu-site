import { MAX_MENU_WIDGETS_PER_PAGE, MENU_WIDGET_TYPES, type MenuWidgetType } from "@/lib/menu-widgets";

export type TemplateMenuCoverMode = "none" | "section" | "page";

export type TemplateMenuCoverCapabilities = {
  coverMode: TemplateMenuCoverMode;
  usesStoreName: boolean;
  usesStoreDescription: boolean;
  usesCoverLabel: boolean;
  usesCoverTitle: boolean;
  usesCoverDescription: boolean;
  usesCoverImage: boolean;
  usesFeaturedItem: boolean;
};

export type TemplateMenuWidgetCapabilities = {
  enabled: boolean;
  maxPerPage: number;
  supportedTypes: readonly MenuWidgetType[];
};

export type TemplateMultiPageCapabilities = {
  enabled: boolean;
  fixedShell: "menu_book" | "fine_dining_book" | "fine_dining_sidebar";
  coverPage: "single_optional";
  menuSectionPaginationUnit: "single" | "page";
  eventPaginationUnit: "none" | "per_event";
  desktopMenuLayout: "category_nav_and_single_column" | "page_configurable_one_or_two_columns";
  tabletMenuLayout: "category_nav_and_single_column" | "page_configurable_one_or_two_columns";
  mobileMenuLayout: "sticky_category_tabs" | "single_column" | "page_scroll_tabs";
  globalPagination: "fixed_bottom" | "sidebar_and_mobile_tabs";
};

export type TemplateCapabilities = {
  typographyFontSizeControl?: "hidden" | "simple";
  logoImage: boolean;
  brandLogo: boolean;
  brandLogoReplacesName: boolean;
  footerStoreInfo: boolean;
  footerSocialLinks: boolean;
  menuItemImages: boolean;
  pageDescription: boolean;
  categoryDescription: boolean;
  itemDescription: boolean;
  originInfo: boolean;
  itemBadges: boolean;
  itemBadgeColorControl?: boolean;
  itemTraits: boolean;
  priceOptions: boolean;
  categoryPriceOptionColumns: boolean;
  itemPortionLabel: boolean;
  splitImageText: boolean;
  promotionText: boolean;
  maxPriceOptionsPerItem: number;
  featuredItemHero: boolean;
  featuredItemCarousel?: boolean;
  featuredItemMaxSlides?: number;
  chefs: boolean;
  events: boolean;
  socialLinks: boolean;
  menuCover: TemplateMenuCoverCapabilities;
  supportsBasicPriceColumns?: boolean;
  maxCategoryPriceColumns?: number;
  supportsPriceDisplayMode?: boolean;
  supportsPriceNote?: boolean;
  supportsPriceNoteWithPriceColumns?: boolean;
  defaultPriceDisplayMode?: "compact_decimal" | "krw";
  menuWidgets: TemplateMenuWidgetCapabilities;
  multiPage?: TemplateMultiPageCapabilities;
};

export type BasicPricingCapabilities = {
  supportsBasicPriceColumns: boolean;
  maxCategoryPriceColumns: number;
  supportsPriceDisplayMode: boolean;
  supportsPriceNote: boolean;
  supportsPriceNoteWithPriceColumns: boolean;
  defaultPriceDisplayMode: "compact_decimal" | "krw";
};

export const DEFAULT_TEMPLATE_MENU_COVER_CAPABILITIES: TemplateMenuCoverCapabilities = {
  coverMode: "section",
  usesStoreName: false,
  usesStoreDescription: false,
  usesCoverLabel: true,
  usesCoverTitle: true,
  usesCoverDescription: true,
  usesCoverImage: true,
  usesFeaturedItem: true,
};

export const DEFAULT_TEMPLATE_MENU_WIDGET_CAPABILITIES: TemplateMenuWidgetCapabilities = {
  enabled: false,
  maxPerPage: 0,
  supportedTypes: [],
};

export const DEFAULT_TEMPLATE_CAPABILITIES: TemplateCapabilities = {
  typographyFontSizeControl: "hidden",
  logoImage: true,
  brandLogo: false,
  brandLogoReplacesName: false,
  footerStoreInfo: false,
  footerSocialLinks: false,
  menuItemImages: true,
  pageDescription: true,
  categoryDescription: true,
  itemDescription: true,
  originInfo: true,
  itemBadges: true,
  itemBadgeColorControl: true,
  itemTraits: true,
  priceOptions: true,
  categoryPriceOptionColumns: false,
  itemPortionLabel: true,
  splitImageText: true,
  promotionText: true,
  maxPriceOptionsPerItem: 5,
  featuredItemHero: true,
  featuredItemCarousel: false,
  featuredItemMaxSlides: 1,
  chefs: true,
  events: true,
  socialLinks: true,
  menuCover: DEFAULT_TEMPLATE_MENU_COVER_CAPABILITIES,
  supportsBasicPriceColumns: false,
  maxCategoryPriceColumns: 0,
  supportsPriceDisplayMode: false,
  supportsPriceNote: false,
  supportsPriceNoteWithPriceColumns: false,
  defaultPriceDisplayMode: "krw",
  menuWidgets: DEFAULT_TEMPLATE_MENU_WIDGET_CAPABILITIES,
  multiPage: undefined,
};

export const TEMPLATE_CAPABILITIES: Record<string, TemplateCapabilities> = {
  display_menu_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    typographyFontSizeControl: "simple",
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: false,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: false,
    categoryDescription: false,
    itemDescription: false,
    originInfo: false,
    itemBadges: true,
    itemTraits: false,
    priceOptions: true,
    categoryPriceOptionColumns: true,
    itemPortionLabel: false,
    splitImageText: false,
    promotionText: false,
    maxPriceOptionsPerItem: 3,
    supportsBasicPriceColumns: true,
    maxCategoryPriceColumns: 3,
    supportsPriceDisplayMode: true,
    defaultPriceDisplayMode: "compact_decimal",
    featuredItemHero: false,
    chefs: false,
    events: false,
    socialLinks: false,
    menuCover: {
      coverMode: "none",
      usesStoreName: false,
      usesStoreDescription: false,
      usesCoverLabel: false,
      usesCoverTitle: false,
      usesCoverDescription: false,
      usesCoverImage: false,
      usesFeaturedItem: false,
    },
  },
  cafe_design_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: false,
    categoryDescription: true,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    maxPriceOptionsPerItem: 3,
    featuredItemCarousel: true,
    featuredItemMaxSlides: 5,
    supportsBasicPriceColumns: true,
    maxCategoryPriceColumns: 3,
    supportsPriceDisplayMode: true,
    supportsPriceNote: true,
    supportsPriceNoteWithPriceColumns: false,
    defaultPriceDisplayMode: "compact_decimal",
    menuWidgets: {
      enabled: true,
      maxPerPage: MAX_MENU_WIDGETS_PER_PAGE,
      supportedTypes: MENU_WIDGET_TYPES,
    },
    chefs: false,
    events: false,
    socialLinks: false,
    menuCover: {
      coverMode: "section",
      usesStoreName: true,
      usesStoreDescription: true,
      usesCoverLabel: false,
      usesCoverTitle: false,
      usesCoverDescription: false,
      usesCoverImage: true,
      usesFeaturedItem: true,
    },
  },
  cafe_mocha_forest_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: false,
    categoryDescription: true,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    maxPriceOptionsPerItem: 3,
    featuredItemCarousel: true,
    featuredItemMaxSlides: 5,
    supportsBasicPriceColumns: true,
    maxCategoryPriceColumns: 3,
    supportsPriceDisplayMode: true,
    supportsPriceNote: true,
    supportsPriceNoteWithPriceColumns: false,
    defaultPriceDisplayMode: "compact_decimal",
    menuWidgets: {
      enabled: true,
      maxPerPage: MAX_MENU_WIDGETS_PER_PAGE,
      supportedTypes: MENU_WIDGET_TYPES,
    },
    chefs: false,
    events: false,
    socialLinks: false,
    menuCover: {
      coverMode: "section",
      usesStoreName: true,
      usesStoreDescription: true,
      usesCoverLabel: false,
      usesCoverTitle: false,
      usesCoverDescription: false,
      usesCoverImage: true,
      usesFeaturedItem: true,
    },
  },
  cafe_sunday_line_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: false,
    categoryDescription: true,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    maxPriceOptionsPerItem: 3,
    featuredItemCarousel: true,
    featuredItemMaxSlides: 5,
    supportsBasicPriceColumns: true,
    maxCategoryPriceColumns: 3,
    supportsPriceDisplayMode: true,
    supportsPriceNote: true,
    supportsPriceNoteWithPriceColumns: false,
    defaultPriceDisplayMode: "compact_decimal",
    menuWidgets: {
      enabled: true,
      maxPerPage: MAX_MENU_WIDGETS_PER_PAGE,
      supportedTypes: MENU_WIDGET_TYPES,
    },
    chefs: false,
    events: false,
    socialLinks: false,
    menuCover: {
      coverMode: "section",
      usesStoreName: true,
      usesStoreDescription: true,
      usesCoverLabel: false,
      usesCoverTitle: false,
      usesCoverDescription: false,
      usesCoverImage: true,
      usesFeaturedItem: true,
    },
  },
  cafe_van_gogh_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: false,
    categoryDescription: true,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    maxPriceOptionsPerItem: 3,
    featuredItemCarousel: true,
    featuredItemMaxSlides: 5,
    supportsBasicPriceColumns: true,
    maxCategoryPriceColumns: 3,
    supportsPriceDisplayMode: true,
    supportsPriceNote: true,
    supportsPriceNoteWithPriceColumns: false,
    defaultPriceDisplayMode: "compact_decimal",
    menuWidgets: {
      enabled: true,
      maxPerPage: MAX_MENU_WIDGETS_PER_PAGE,
      supportedTypes: MENU_WIDGET_TYPES,
    },
    chefs: false,
    events: false,
    socialLinks: false,
    menuCover: {
      coverMode: "section",
      usesStoreName: true,
      usesStoreDescription: true,
      usesCoverLabel: false,
      usesCoverTitle: false,
      usesCoverDescription: false,
      usesCoverImage: true,
      usesFeaturedItem: true,
    },
  },
  restaurant_aonami_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: false,
    categoryDescription: true,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    maxPriceOptionsPerItem: 3,
    featuredItemCarousel: true,
    featuredItemMaxSlides: 5,
    supportsBasicPriceColumns: true,
    maxCategoryPriceColumns: 3,
    supportsPriceDisplayMode: true,
    supportsPriceNote: true,
    supportsPriceNoteWithPriceColumns: false,
    defaultPriceDisplayMode: "compact_decimal",
    menuWidgets: {
      enabled: true,
      maxPerPage: MAX_MENU_WIDGETS_PER_PAGE,
      supportedTypes: MENU_WIDGET_TYPES,
    },
    chefs: false,
    events: false,
    socialLinks: false,
    menuCover: {
      coverMode: "section",
      usesStoreName: true,
      usesStoreDescription: true,
      usesCoverLabel: false,
      usesCoverTitle: false,
      usesCoverDescription: false,
      usesCoverImage: true,
      usesFeaturedItem: true,
    },
  },
  restaurant_hanago_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: false,
    categoryDescription: true,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    maxPriceOptionsPerItem: 3,
    featuredItemCarousel: true,
    featuredItemMaxSlides: 5,
    supportsBasicPriceColumns: true,
    maxCategoryPriceColumns: 3,
    supportsPriceDisplayMode: true,
    supportsPriceNote: true,
    supportsPriceNoteWithPriceColumns: false,
    defaultPriceDisplayMode: "compact_decimal",
    menuWidgets: {
      enabled: true,
      maxPerPage: MAX_MENU_WIDGETS_PER_PAGE,
      supportedTypes: MENU_WIDGET_TYPES,
    },
    chefs: false,
    events: false,
    socialLinks: false,
    menuCover: {
      coverMode: "section",
      usesStoreName: true,
      usesStoreDescription: true,
      usesCoverLabel: false,
      usesCoverTitle: false,
      usesCoverDescription: false,
      usesCoverImage: true,
      usesFeaturedItem: true,
    },
  },
  fast_food_pauls_burger_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: false,
    categoryDescription: true,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    maxPriceOptionsPerItem: 3,
    featuredItemCarousel: true,
    featuredItemMaxSlides: 5,
    supportsBasicPriceColumns: true,
    maxCategoryPriceColumns: 3,
    supportsPriceDisplayMode: true,
    supportsPriceNote: true,
    supportsPriceNoteWithPriceColumns: false,
    defaultPriceDisplayMode: "compact_decimal",
    menuWidgets: {
      enabled: true,
      maxPerPage: MAX_MENU_WIDGETS_PER_PAGE,
      supportedTypes: MENU_WIDGET_TYPES,
    },
    chefs: false,
    events: false,
    socialLinks: false,
    menuCover: {
      coverMode: "section",
      usesStoreName: true,
      usesStoreDescription: true,
      usesCoverLabel: false,
      usesCoverTitle: false,
      usesCoverDescription: false,
      usesCoverImage: true,
      usesFeaturedItem: true,
    },
  },
  restaurant_gnq_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: false,
    categoryDescription: true,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    maxPriceOptionsPerItem: 3,
    featuredItemCarousel: true,
    featuredItemMaxSlides: 5,
    supportsBasicPriceColumns: true,
    maxCategoryPriceColumns: 3,
    supportsPriceDisplayMode: true,
    supportsPriceNote: true,
    supportsPriceNoteWithPriceColumns: false,
    defaultPriceDisplayMode: "compact_decimal",
    menuWidgets: {
      enabled: true,
      maxPerPage: MAX_MENU_WIDGETS_PER_PAGE,
      supportedTypes: MENU_WIDGET_TYPES,
    },
    chefs: false,
    events: false,
    socialLinks: false,
    menuCover: {
      coverMode: "section",
      usesStoreName: true,
      usesStoreDescription: true,
      usesCoverLabel: false,
      usesCoverTitle: false,
      usesCoverDescription: false,
      usesCoverImage: true,
      usesFeaturedItem: true,
    },
  },
  restaurant_toriclub_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: false,
    categoryDescription: true,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    maxPriceOptionsPerItem: 3,
    featuredItemCarousel: true,
    featuredItemMaxSlides: 5,
    supportsBasicPriceColumns: true,
    maxCategoryPriceColumns: 3,
    supportsPriceDisplayMode: true,
    supportsPriceNote: true,
    supportsPriceNoteWithPriceColumns: false,
    defaultPriceDisplayMode: "compact_decimal",
    menuWidgets: {
      enabled: true,
      maxPerPage: MAX_MENU_WIDGETS_PER_PAGE,
      supportedTypes: MENU_WIDGET_TYPES,
    },
    chefs: false,
    events: false,
    socialLinks: false,
    menuCover: {
      coverMode: "section",
      usesStoreName: true,
      usesStoreDescription: true,
      usesCoverLabel: false,
      usesCoverTitle: false,
      usesCoverDescription: false,
      usesCoverImage: true,
      usesFeaturedItem: true,
    },
  },
  restaurant_aged_hanwoo_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: false,
    categoryDescription: true,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    maxPriceOptionsPerItem: 3,
    featuredItemCarousel: true,
    featuredItemMaxSlides: 5,
    supportsBasicPriceColumns: true,
    maxCategoryPriceColumns: 3,
    supportsPriceDisplayMode: true,
    supportsPriceNote: true,
    supportsPriceNoteWithPriceColumns: false,
    defaultPriceDisplayMode: "compact_decimal",
    menuWidgets: {
      enabled: true,
      maxPerPage: MAX_MENU_WIDGETS_PER_PAGE,
      supportedTypes: MENU_WIDGET_TYPES,
    },
    chefs: false,
    events: false,
    socialLinks: false,
    menuCover: {
      coverMode: "section",
      usesStoreName: true,
      usesStoreDescription: true,
      usesCoverLabel: false,
      usesCoverTitle: false,
      usesCoverDescription: false,
      usesCoverImage: true,
      usesFeaturedItem: true,
    },
  },
  cafe_round_focus_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: false,
    categoryDescription: true,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    maxPriceOptionsPerItem: 3,
    featuredItemCarousel: true,
    featuredItemMaxSlides: 5,
    supportsBasicPriceColumns: true,
    maxCategoryPriceColumns: 3,
    supportsPriceDisplayMode: true,
    supportsPriceNote: true,
    supportsPriceNoteWithPriceColumns: false,
    defaultPriceDisplayMode: "compact_decimal",
    menuWidgets: {
      enabled: true,
      maxPerPage: MAX_MENU_WIDGETS_PER_PAGE,
      supportedTypes: MENU_WIDGET_TYPES,
    },
    chefs: false,
    events: false,
    socialLinks: false,
    menuCover: {
      coverMode: "section",
      usesStoreName: true,
      usesStoreDescription: true,
      usesCoverLabel: false,
      usesCoverTitle: false,
      usesCoverDescription: false,
      usesCoverImage: true,
      usesFeaturedItem: true,
    },
  },
  cafe_brew_chapter_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: false,
    categoryDescription: true,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    maxPriceOptionsPerItem: 3,
    featuredItemHero: false,
    featuredItemCarousel: true,
    featuredItemMaxSlides: 1,
    supportsBasicPriceColumns: true,
    maxCategoryPriceColumns: 3,
    supportsPriceDisplayMode: true,
    supportsPriceNote: true,
    supportsPriceNoteWithPriceColumns: false,
    defaultPriceDisplayMode: "compact_decimal",
    menuWidgets: {
      enabled: false,
      maxPerPage: 0,
      supportedTypes: [],
    },
    chefs: false,
    events: false,
    socialLinks: false,
    menuCover: {
      coverMode: "page",
      usesStoreName: true,
      usesStoreDescription: true,
      usesCoverLabel: false,
      usesCoverTitle: false,
      usesCoverDescription: false,
      usesCoverImage: true,
      usesFeaturedItem: false,
    },
    multiPage: {
      enabled: true,
      fixedShell: "menu_book",
      coverPage: "single_optional",
      menuSectionPaginationUnit: "single",
      eventPaginationUnit: "none",
      desktopMenuLayout: "category_nav_and_single_column",
      tabletMenuLayout: "category_nav_and_single_column",
      mobileMenuLayout: "sticky_category_tabs",
      globalPagination: "fixed_bottom",
    },
  },
  dining_aube_table_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    // Dining 텍스트칩 colours are one design setting (background / border / text), not per badge.
    itemBadgeColorControl: false,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: true,
    categoryDescription: true,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    priceOptions: true,
    categoryPriceOptionColumns: true,
    itemPortionLabel: true,
    maxPriceOptionsPerItem: 3,
    featuredItemHero: false,
    chefs: false,
    events: false,
    socialLinks: false,
    menuWidgets: {
      enabled: true,
      maxPerPage: 3,
      supportedTypes: ["text", "image", "image_text"],
    },
    menuCover: {
      coverMode: "page",
      usesStoreName: false,
      usesStoreDescription: false,
      usesCoverLabel: false,
      usesCoverTitle: true,
      usesCoverDescription: true,
      usesCoverImage: true,
      usesFeaturedItem: false,
    },
    multiPage: {
      enabled: true,
      fixedShell: "fine_dining_book",
      coverPage: "single_optional",
      menuSectionPaginationUnit: "page",
      eventPaginationUnit: "none",
      desktopMenuLayout: "page_configurable_one_or_two_columns",
      tabletMenuLayout: "page_configurable_one_or_two_columns",
      mobileMenuLayout: "single_column",
      globalPagination: "fixed_bottom",
    },
  },
  dining_aube_table_b: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    // Dining 텍스트칩 colours are one design setting (background / border / text), not per badge.
    itemBadgeColorControl: false,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: true,
    categoryDescription: true,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    priceOptions: true,
    categoryPriceOptionColumns: true,
    itemPortionLabel: true,
    maxPriceOptionsPerItem: 3,
    featuredItemHero: false,
    chefs: false,
    events: false,
    socialLinks: false,
    menuWidgets: {
      enabled: true,
      maxPerPage: 3,
      supportedTypes: ["text", "image", "image_text"],
    },
    menuCover: {
      coverMode: "page",
      usesStoreName: false,
      usesStoreDescription: false,
      usesCoverLabel: false,
      usesCoverTitle: true,
      usesCoverDescription: true,
      usesCoverImage: true,
      usesFeaturedItem: false,
    },
    multiPage: {
      enabled: true,
      fixedShell: "fine_dining_sidebar",
      coverPage: "single_optional",
      menuSectionPaginationUnit: "page",
      eventPaginationUnit: "none",
      desktopMenuLayout: "page_configurable_one_or_two_columns",
      tabletMenuLayout: "page_configurable_one_or_two_columns",
      mobileMenuLayout: "page_scroll_tabs",
      globalPagination: "sidebar_and_mobile_tabs",
    },
  },
  dining_saladia_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    // Dining 텍스트칩 colours are one design setting (background / border / text), not per badge.
    itemBadgeColorControl: false,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: true,
    categoryDescription: true,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    priceOptions: true,
    categoryPriceOptionColumns: true,
    itemPortionLabel: true,
    maxPriceOptionsPerItem: 3,
    featuredItemHero: false,
    chefs: false,
    events: false,
    socialLinks: false,
    menuWidgets: {
      enabled: true,
      maxPerPage: 3,
      supportedTypes: ["text", "image", "image_text"],
    },
    menuCover: {
      coverMode: "page",
      usesStoreName: false,
      usesStoreDescription: false,
      usesCoverLabel: false,
      usesCoverTitle: true,
      usesCoverDescription: true,
      usesCoverImage: true,
      usesFeaturedItem: false,
    },
    multiPage: {
      enabled: true,
      fixedShell: "fine_dining_sidebar",
      coverPage: "single_optional",
      menuSectionPaginationUnit: "page",
      eventPaginationUnit: "none",
      desktopMenuLayout: "page_configurable_one_or_two_columns",
      tabletMenuLayout: "page_configurable_one_or_two_columns",
      mobileMenuLayout: "page_scroll_tabs",
      globalPagination: "sidebar_and_mobile_tabs",
    },
  },
  dining_suachu_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    // Dining 텍스트칩 colours are one design setting (background / border / text), not per badge.
    itemBadgeColorControl: false,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: true,
    pageDescription: true,
    categoryDescription: true,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    priceOptions: true,
    categoryPriceOptionColumns: true,
    itemPortionLabel: true,
    maxPriceOptionsPerItem: 3,
    featuredItemHero: false,
    chefs: false,
    events: false,
    socialLinks: false,
    menuWidgets: {
      enabled: true,
      maxPerPage: 3,
      supportedTypes: ["text", "image", "image_text"],
    },
    menuCover: {
      coverMode: "page",
      usesStoreName: false,
      usesStoreDescription: false,
      usesCoverLabel: false,
      usesCoverTitle: true,
      usesCoverDescription: true,
      usesCoverImage: true,
      usesFeaturedItem: false,
    },
    multiPage: {
      enabled: true,
      fixedShell: "fine_dining_book",
      coverPage: "single_optional",
      menuSectionPaginationUnit: "page",
      eventPaginationUnit: "none",
      desktopMenuLayout: "page_configurable_one_or_two_columns",
      tabletMenuLayout: "page_configurable_one_or_two_columns",
      mobileMenuLayout: "single_column",
      globalPagination: "fixed_bottom",
    },
  },
  cafe_noir_a: {
    ...DEFAULT_TEMPLATE_CAPABILITIES,
    logoImage: false,
    brandLogo: true,
    brandLogoReplacesName: true,
    footerStoreInfo: true,
    footerSocialLinks: false,
    menuItemImages: false,
    pageDescription: false,
    categoryDescription: false,
    itemDescription: true,
    originInfo: false,
    itemTraits: false,
    itemBadgeColorControl: false,
    priceOptions: false,
    itemPortionLabel: false,
    maxPriceOptionsPerItem: 3,
    featuredItemHero: false,
    chefs: false,
    events: false,
    socialLinks: false,
    menuCover: {
      coverMode: "none",
      usesStoreName: false,
      usesStoreDescription: false,
      usesCoverLabel: false,
      usesCoverTitle: false,
      usesCoverDescription: false,
      usesCoverImage: false,
      usesFeaturedItem: false,
    },
  },
  cafe_design_b: {
    logoImage: true,
    brandLogo: false,
    brandLogoReplacesName: false,
    footerStoreInfo: false,
    footerSocialLinks: false,
    menuItemImages: false,
    pageDescription: true,
    categoryDescription: true,
    itemDescription: true,
    originInfo: true,
    itemBadges: true,
    itemTraits: false,
    priceOptions: true,
    categoryPriceOptionColumns: false,
    itemPortionLabel: true,
    splitImageText: true,
    promotionText: true,
    maxPriceOptionsPerItem: 5,
    featuredItemHero: false,
    chefs: false,
    events: true,
    socialLinks: true,
    menuWidgets: DEFAULT_TEMPLATE_MENU_WIDGET_CAPABILITIES,
    menuCover: {
      ...DEFAULT_TEMPLATE_MENU_COVER_CAPABILITIES,
      coverMode: "section",
      usesCoverImage: true,
      usesFeaturedItem: false,
    },
  },
  cafe_design_c: DEFAULT_TEMPLATE_CAPABILITIES,
  fine_dining_design_a: DEFAULT_TEMPLATE_CAPABILITIES,
  fine_dining_design_b: DEFAULT_TEMPLATE_CAPABILITIES,
  casual_dining_design_a: DEFAULT_TEMPLATE_CAPABILITIES,
  casual_dining_design_b: DEFAULT_TEMPLATE_CAPABILITIES,
  fast_food_design_a: DEFAULT_TEMPLATE_CAPABILITIES,
  fast_food_design_b: DEFAULT_TEMPLATE_CAPABILITIES,
  brunch_design_a: DEFAULT_TEMPLATE_CAPABILITIES,
  brunch_design_b: DEFAULT_TEMPLATE_CAPABILITIES,
};

const TEMPLATE_CAPABILITY_ALIASES: Record<string, keyof typeof TEMPLATE_CAPABILITIES> = {
  restaurant_onue_a: "cafe_design_a",

  cafea: "cafe_design_a",
  cafe_a: "cafe_design_a",
  cafe_design_a: "cafe_design_a",
  cafe_mocha_forest_a: "cafe_mocha_forest_a",
  cafe_sunday_line_a: "cafe_sunday_line_a",
  cafe_van_gogh_a: "cafe_van_gogh_a",
  restaurant_aonami_a: "restaurant_aonami_a",
  restaurant_hanago_a: "restaurant_hanago_a",
  fast_food_pauls_burger_a: "fast_food_pauls_burger_a",
  restaurant_gnq_a: "restaurant_gnq_a",
  restaurant_toriclub_a: "restaurant_toriclub_a",
  restaurant_aged_hanwoo_a: "restaurant_aged_hanwoo_a",
  cafe_round_focus_a: "cafe_round_focus_a",
  fast_food_loop_bagel_a: "cafe_design_a",
  cafe_brew_chapter_a: "cafe_brew_chapter_a",
  dining_aube_table_a: "dining_aube_table_a",
  dining_aube_table_b: "dining_aube_table_b",
  dining_saladia_a: "dining_saladia_a",
  dining_suachu_a: "dining_suachu_a",
  cafe_noir_a: "cafe_noir_a",
};

function normalizeTemplateCapabilityKey(templateKey: string | null | undefined) {
  return templateKey?.trim().toLowerCase().replace(/[\s-]+/g, "_") ?? "";
}

export function getTemplateCapabilities(templateKey: string | null | undefined): TemplateCapabilities {
  if (!templateKey) {
    return DEFAULT_TEMPLATE_CAPABILITIES;
  }

  const normalizedKey = normalizeTemplateCapabilityKey(templateKey);
  const capabilityKey = normalizedKey === "cafe_real_matcha_paged_test" ? "cafe_design_a" : TEMPLATE_CAPABILITY_ALIASES[normalizedKey] ?? normalizedKey;

  return TEMPLATE_CAPABILITIES[capabilityKey] ?? DEFAULT_TEMPLATE_CAPABILITIES;
}

export function getBasicPricingCapabilities(templateKey: string | null | undefined): BasicPricingCapabilities {
  const capabilities = getTemplateCapabilities(templateKey);
  const supportsBasicPriceColumns = Boolean(capabilities.supportsBasicPriceColumns);

  return {
    supportsBasicPriceColumns,
    maxCategoryPriceColumns: supportsBasicPriceColumns
      ? Math.max(0, capabilities.maxCategoryPriceColumns ?? 3)
      : 0,
    supportsPriceDisplayMode: Boolean(capabilities.supportsPriceDisplayMode),
    supportsPriceNote: Boolean(capabilities.supportsPriceNote),
    supportsPriceNoteWithPriceColumns: Boolean(capabilities.supportsPriceNoteWithPriceColumns),
    defaultPriceDisplayMode: capabilities.defaultPriceDisplayMode === "compact_decimal" ? "compact_decimal" : "krw",
  };
}

export function getCoverTabLabel(coverMode: TemplateMenuCoverMode): string | null {
  if (coverMode === "none") return null;
  if (coverMode === "section") return "대표 영역";
  return "커버 이미지";
}

export function getCoverToggleLabel(coverMode: TemplateMenuCoverMode): string {
  if (coverMode === "page") return "커버 페이지 사용";
  return "대표 영역 사용";
}

export function getCoverDescription(coverMode: TemplateMenuCoverMode): string {
  if (coverMode === "section") {
    return "메뉴판의 대표 영역에 표시할 이미지를 설정합니다. 이미지만 보여주거나 대표 상품 정보를 함께 표시할 수 있습니다.";
  }

  if (coverMode === "page") {
    return "메뉴판 앞에 표시되는 커버 이미지와 소개 내용을 설정합니다. 사용하지 않으면 손님은 바로 메뉴 페이지부터 보게 됩니다.";
  }

  return "";
}
