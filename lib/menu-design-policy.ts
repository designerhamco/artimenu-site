/** Template appearance/classification is independent of service pricing. */
export type MenuService = "basic" | "dining";
export type MenuTemplateService = MenuService | "display";
export type MenuDesignAccess = "standard" | "all";
export const MENU_LAYOUTS = {
  "basic-first-column": { service: "basic", label: "1열 고정형" },
  "basic-top-row": { service: "basic", label: "상단행 고정형" },
  "basic-top-row-left-logo": { service: "basic", label: "상단행 고정형(왼쪽 로고)" },
  "basic-center-column": { service: "basic", label: "중앙열 고정형" },
  "basic-upper-left": { service: "basic", label: "좌상단 배치형" },
  "dining-full-page": { service: "dining", label: "전면 페이지형" },
  "dining-sidebar": { service: "dining", label: "좌측 내비게이션형" },
  "display-screen": { service: "display", label: "TV·모니터형" },
} as const;
export type MenuLayoutId = keyof typeof MENU_LAYOUTS;

export type MenuDesign = {
  id: string;
  label: string;
  layout: MenuLayoutId;
  kind: "standard" | "designer";
};

/** Access only; publication, ownership and payment checks remain separate gates. */
export function canUseMenuDesign(service: MenuTemplateService, _access: MenuDesignAccess, design: MenuDesign) {
  return MENU_LAYOUTS[design.layout].service === service;
}

// Keep the legacy design entry so saved menus still resolve their original layout.
export const RETIRED_STANDARD_DESIGN_IDS: ReadonlySet<string> = new Set(["basic-center-column"]);

export const DEFAULT_DESIGN_REVIEWS = [
  { id: "basic-first-column", label: "베이직 기본 디자인", layout: "basic-first-column", kind: "standard", renderer: "cafe_design_a", itemLayout: "list" },
  { id: "basic-top-row", label: "베이직 기본 디자인", layout: "basic-top-row", kind: "standard", renderer: "cafe_design_a", itemLayout: "list" },
  { id: "basic-top-row-left-logo", label: "베이직 기본 디자인", layout: "basic-top-row-left-logo", kind: "standard", renderer: "cafe_design_a", itemLayout: "list" },
  { id: "basic-center-column", label: "베이직 기본 디자인", layout: "basic-center-column", kind: "standard", renderer: "cafe_design_a", itemLayout: "list" },
  { id: "basic-upper-left", label: "베이직 기본 디자인", layout: "basic-upper-left", kind: "standard", renderer: "cafe_design_a", itemLayout: "list" },
  { id: "dining-full-page", label: "다이닝 기본 디자인", layout: "dining-full-page", kind: "standard", renderer: "dining_aube_table_a", itemLayout: "list" },
  { id: "dining-sidebar", label: "다이닝 기본 디자인", layout: "dining-sidebar", kind: "standard", renderer: "dining_aube_table_b", itemLayout: "list" },
  { id: "basic-first-column-album", label: "베이직 기본 디자인 · 앨범형", layout: "basic-first-column", kind: "standard", renderer: "cafe_design_a", itemLayout: "album" },
  { id: "basic-top-row-album", label: "베이직 기본 디자인 · 앨범형", layout: "basic-top-row", kind: "standard", renderer: "cafe_design_a", itemLayout: "album" },
  { id: "dining-full-page-album", label: "다이닝 기본 디자인 · 앨범형", layout: "dining-full-page", kind: "standard", renderer: "dining_aube_table_a", itemLayout: "album" },
  { id: "dining-sidebar-album", label: "다이닝 기본 디자인 · 앨범형", layout: "dining-sidebar", kind: "standard", renderer: "dining_aube_table_b", itemLayout: "album" },
  { id: "display-screen", label: "디스플레이 기본 디자인", layout: "display-screen", kind: "standard", renderer: "display_menu_a", itemLayout: "list" },
  { id: "display-screen-album", label: "디스플레이 기본 디자인 · 앨범형", layout: "display-screen", kind: "standard", renderer: "display_menu_a", itemLayout: "album" },
] as const satisfies readonly (MenuDesign & { renderer: string; itemLayout: "list" | "album" })[];
export type DefaultDesignReview = typeof DEFAULT_DESIGN_REVIEWS[number];

export function getDefaultDesignReview(value: string | undefined, renderer: string): DefaultDesignReview | undefined {
  return DEFAULT_DESIGN_REVIEWS.find(design => design.id === value && design.renderer === renderer);
}

/**
 * Designer templates that show their menus as an album (2026-12-30: HANAGO is the first). They borrow the standard album's
 * layout only; every other rule still treats them as designer templates, never as a standard design.
 */
const DESIGNER_ALBUMS: Readonly<Record<string, DefaultDesignReview["id"]>> = { restaurant_hanago_a: "basic-top-row-album", fast_food_pauls_burger_a: "basic-top-row-album", restaurant_gnq_a: "basic-top-row-album", restaurant_toriclub_a: "basic-top-row-album", restaurant_aged_hanwoo_a: "basic-first-column-album", dining_saladia_a: "dining-sidebar-album", dining_suachu_a: "dining-full-page-album", dining_artiplate_a: "dining-sidebar-album", dining_wild_crust_a: "dining-full-page-album", display_burger_a: "display-screen-album" };
export function getDesignerAlbumLayout(templateKey: string | null | undefined): DefaultDesignReview | undefined {
  const id = templateKey ? DESIGNER_ALBUMS[templateKey] : undefined;
  return id ? DEFAULT_DESIGN_REVIEWS.find(design => design.id === id) : undefined;
}
/** Album or list, for a standard design (by its saved design id) and for a designer template alike. */
export function isAlbumMenuDesign(templateKey: string | null | undefined, designId?: unknown): boolean {
  const design = getDefaultDesignReview(typeof designId === "string" ? designId : undefined, templateKey ?? "") ?? getDesignerAlbumLayout(templateKey);
  return design?.itemLayout === "album";
}

export function getDefaultDesignReviewUrl(design: DefaultDesignReview) {
  // Display has no device, layout-mode or order/call choices.
  if (design.layout === "display-screen") return `/templates/${design.renderer}/preview?design=${design.id}`;
  return `/templates/${design.renderer}/preview?design=${design.id}&device=tablet&layoutMode=orderedBalancedFit&callPreview=on&orderPreview=on`;
}
