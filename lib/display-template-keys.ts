/**
 * Every Display template shares one renderer (DisplayMenuA) and one set of features; only the starter content and this
 * built-in look differ (2027-01-02). Anything an owner can change in 디자인 편집 starts from the look and is saved over it.
 */
export const DISPLAY_TEMPLATE_KEYS = ["display_menu_a", "display_burger_a", "display_bakery_a"] as const;
export type DisplayTemplateKey = typeof DISPLAY_TEMPLATE_KEYS[number];

export const isDisplayMenuTemplate = (templateKey: string | null | undefined): boolean =>
  (DISPLAY_TEMPLATE_KEYS as readonly string[]).includes(templateKey ?? "");

export type DisplayTemplateLook = {
  colors: { page: string; category: string; product: string; price: string; supporting: string };
  /** Lines drawn before the owner chooses any. */
  lines: { categoryUnderline?: true; columnDivider?: 1 | 2 | 3 };
  /** Weight of names, categories and prices when the design has one of its own. */
  fontWeight?: number;
};

const SUMMER_BLUE: DisplayTemplateLook = {
  colors: { page: "#FFFFFF", category: "#007C89", product: "#17211F", price: "#17211F", supporting: "#5F6F6B" },
  lines: { categoryUnderline: true },
};

export const DISPLAY_TEMPLATE_LOOKS: Readonly<Record<DisplayTemplateKey, DisplayTemplateLook>> = {
  display_menu_a: SUMMER_BLUE,
  display_burger_a: {
    colors: { page: "#FFFFFF", category: "#C4161C", product: "#C4161C", price: "#C4161C", supporting: "#8C5A57" },
    lines: {},
  },
  display_bakery_a: {
    colors: { page: "#FFFFFF", category: "#191C1B", product: "#191C1B", price: "#191C1B", supporting: "#606561" },
    lines: { columnDivider: 1 },
    fontWeight: 400,
  },
};

export const getDisplayTemplateLook = (templateKey: string | null | undefined): DisplayTemplateLook =>
  DISPLAY_TEMPLATE_LOOKS[templateKey as DisplayTemplateKey] ?? SUMMER_BLUE;
