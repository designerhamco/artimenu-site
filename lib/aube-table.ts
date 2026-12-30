export const AUBE_TABLE_TEMPLATE_KEY = "dining_aube_table_a" as const;
export const AUBE_TABLE_TEMPLATE_KEYS = [
  AUBE_TABLE_TEMPLATE_KEY,
  "dining_aube_table_b",
  "dining_saladia_a",
  "dining_suachu_a",
  "dining_artiplate_a",
  "dining_maison_hazel_a",
  "dining_wild_crust_a",
] as const;
export const AUBE_TABLE_MAX_MENU_PAGES = 10;
export const AUBE_TABLE_DEFAULT_COVER_BACKGROUND_COLOR = "#0D172A";
export const AUBE_TABLE_B_DEFAULT_COVER_BACKGROUND_COLOR = "#401E24";
export const AUBE_TABLE_DEFAULT_COVER_BACKGROUND_OPACITY = 75;
export const AUBE_TABLE_SWIPE_OFFSET_THRESHOLD = 64;
export const AUBE_TABLE_SWIPE_VELOCITY_THRESHOLD = 520;

export type AubeTablePageLayoutColumns = 1 | 2;
export type AubeTableTextAlignment = "left" | "center";

export type AubeTablePageLike = {
  id: string;
  title: string;
  visible: boolean;
  sort_order: number;
  created_at?: string;
};

export type AubeTableCategoryLike = {
  id: string;
  menu_page_id: string | null;
  name: string;
  visible: boolean;
};

export type AubeTableCourseDisplayLike = {
  course_price?: number | null;
  course_price_label?: string | null;
};

export type AubeTableItemLike = {
  id: string;
  menu_page_id?: string | null;
  category_id: string | null;
  visible: boolean;
};

export type AubeTableNavigationUnit =
  | { type: "cover"; id: "cover"; label: "커버" }
  | { type: "page"; id: string; pageId: string; label: string };

export function isAubeTableTemplate(templateKey: string | null | undefined) {
  const normalizedTemplateKey = templateKey?.trim().toLowerCase();
  return AUBE_TABLE_TEMPLATE_KEYS.some((key) => key === normalizedTemplateKey);
}

/** Left navigation (메종 마레, SALADIA, ARTIPLATE); every other Dining template turns whole pages. */
export function isDiningSidebarTemplate(templateKey: string | null | undefined) {
  const key = templateKey?.trim().toLowerCase();
  return key === "dining_aube_table_b" || key === "dining_saladia_a" || key === "dining_artiplate_a";
}

export type DiningNativeColors = { page: string; cover: string; coverDescription: string; pageTitle: string; price: string; description: string; chipInk: string; sidebar: string; sidebarActive: string; sidebarText: string };
/** Colours a Dining template shows until the owner saves their own (DiningAubeTableA.css draws the same values). */
const DINING_NATIVE_COLORS: Record<(typeof AUBE_TABLE_TEMPLATE_KEYS)[number], DiningNativeColors> = {
  dining_aube_table_a: { page: "#FFFFFF", cover: AUBE_TABLE_DEFAULT_COVER_BACKGROUND_COLOR, coverDescription: "#FFFFFF", pageTitle: "#C5A165", price: "#C5A165", description: "#72757D", chipInk: "#70737A", sidebar: "#401E24", sidebarActive: "#A66D52", sidebarText: "#F8F1E8" },
  dining_aube_table_b: { page: "#F7F2EA", cover: AUBE_TABLE_B_DEFAULT_COVER_BACKGROUND_COLOR, coverDescription: "#FFFFFF", pageTitle: "#A66D52", price: "#A66D52", description: "#756B68", chipInk: "#756A66", sidebar: "#401E24", sidebarActive: "#A66D52", sidebarText: "#F8F1E8" },
  dining_saladia_a: { page: "#F3F5E8", cover: "#F3F5E8", coverDescription: "#1D2B1F", pageTitle: "#1B1B18", price: "#1B1B18", description: "#2F4F3C", chipInk: "#2F4F3C", sidebar: "#E4EAD2", sidebarActive: "#DDE650", sidebarText: "#1D2B1F" },
  dining_suachu_a: { page: "#EBE4D8", cover: "#7A1318", coverDescription: "#F6E7CE", pageTitle: "#BC3820", price: "#BC3820", description: "#5B4E45", chipInk: "#5B4E45", sidebar: "#7A1318", sidebarActive: "#BC3820", sidebarText: "#F6E7CE" },
  dining_artiplate_a: { page: "#F6F0E6", cover: "#F6F0E6", coverDescription: "#231512", pageTitle: "#CB3D0C", price: "#231512", description: "#6B5148", chipInk: "#6B5148", sidebar: "#4A170E", sidebarActive: "#CB3D0C", sidebarText: "#F6E3CF" },
  dining_maison_hazel_a: { page: "#F4F2ED", cover: "#2A100D", coverDescription: "#F1E4D3", pageTitle: "#1F1C19", price: "#1F1C19", description: "#5C554E", chipInk: "#5C554E", sidebar: "#2A100D", sidebarActive: "#5A1F1B", sidebarText: "#F1E4D3" },
  dining_wild_crust_a: { page: "#FFFFFF", cover: "#FFFFFF", coverDescription: "#121212", pageTitle: "#121212", price: "#121212", description: "#4B4B4B", chipInk: "#4B4B4B", sidebar: "#FFFFFF", sidebarActive: "#121212", sidebarText: "#121212" },
};
export function getDiningNativeColors(templateKey: string | null | undefined): DiningNativeColors {
  return DINING_NATIVE_COLORS[templateKey?.trim().toLowerCase() as keyof typeof DINING_NATIVE_COLORS] ?? DINING_NATIVE_COLORS[AUBE_TABLE_TEMPLATE_KEY];
}

/** Starter cover tint: templates whose cover picture is finished artwork show it without a colour over it. */
const UNTINTED_COVER_TEMPLATES = new Set(["dining_saladia_a", "dining_suachu_a", "dining_artiplate_a", "dining_maison_hazel_a", "dining_wild_crust_a"]);
export function getDiningStarterCoverOpacity(templateKey: string | null | undefined) {
  const key = templateKey?.trim().toLowerCase();
  return UNTINTED_COVER_TEMPLATES.has(key ?? "") ? 0 : AUBE_TABLE_DEFAULT_COVER_BACKGROUND_OPACITY;
}

export function getAubeTableDefaultCoverBackgroundColor(templateKey: string | null | undefined) {
  return getDiningNativeColors(templateKey).cover;
}

export function normalizeAubeTableLayoutColumns(value: unknown): AubeTablePageLayoutColumns {
  return value === 2 ? 2 : 1;
}

export function normalizeAubeTableTextAlignment(value: unknown): AubeTableTextAlignment {
  return value === "center" ? "center" : "left";
}

export function normalizeAubeTableCoverBackgroundColor(value: unknown) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)
    ? value.toUpperCase()
    : AUBE_TABLE_DEFAULT_COVER_BACKGROUND_COLOR;
}

export function normalizeAubeTableCoverBackgroundOpacity(value: unknown) {
  const numericValue = typeof value === "number"
    ? value
    : typeof value === "string" && value.trim()
      ? Number(value)
      : Number.NaN;

  return Number.isFinite(numericValue)
    ? Math.min(100, Math.max(0, Math.round(numericValue)))
    : AUBE_TABLE_DEFAULT_COVER_BACKGROUND_OPACITY;
}

export function shouldUseAubeTableCoverLogo(
  logoUrl: string | null | undefined,
  failedLogoUrl: string | null,
) {
  return Boolean(logoUrl?.trim() && logoUrl !== failedLogoUrl);
}

export function shouldShowAubeTableCourseItemImages(course: AubeTableCourseDisplayLike) {
  const hasConfiguredCoursePrice = course.course_price != null || Boolean(course.course_price_label?.trim());
  return !hasConfiguredCoursePrice;
}

/** Where a Dining page's blocks land in its grid. A priced 코스 and every block of a 1-column page take a whole row;
 * ordinary categories of a 2-column page pair up. `dividerBefore` marks two adjacent categories (never a widget) and
 * `rowBoundary` says whether that pair also starts a new row on a 2-column page (phones always stack, so every
 * `dividerBefore` is a boundary there). `columnRule` places the 2-column 세로선 (see below). */
export function planAubeTablePageBlocks(blocks: readonly { type: "category" | "widget"; full?: boolean }[], columns: 1 | 2) {
  let filled = 0, previous: { category: boolean; full: boolean } | undefined;
  const plan = blocks.map(block => {
    const category = block.type === "category", full = !category || columns === 1 || block.full === true;
    const dividerBefore = category && previous?.category === true;
    const rowBoundary = dividerBefore && (full || previous!.full || filled === 0);
    const column = full ? null : filled === 0 ? 1 as const : 2 as const;
    filled = full ? 0 : (filled + 1) % 2;
    previous = { category, full };
    return { column, dividerBefore, rowBoundary };
  });
  // 열 사이 세로선 runs as one line through consecutive paired rows: "through" reaches across the gap to the next
  // row, "row" ends the line, and "tail" continues it beside a last category that has no partner on its right.
  return plan.map((block, index) => {
    const next = plan[index + 1], previous = plan[index - 1];
    const columnRule = block.column === 2 ? (next?.column === 1 ? "through" as const : "row" as const)
      : block.column === 1 && next?.column !== 2 && previous?.column === 2 ? "tail" as const : null;
    return { ...block, columnRule };
  });
}

export function sortAubeTablePages<T extends AubeTablePageLike>(pages: readonly T[]) {
  return [...pages].sort((left, right) => {
    if (left.sort_order !== right.sort_order) return left.sort_order - right.sort_order;
    const createdAt = (left.created_at ?? "").localeCompare(right.created_at ?? "");
    return createdAt || left.title.localeCompare(right.title, "ko");
  });
}

export function buildAubeTableNavigationUnits(
  coverEnabled: boolean,
  pages: readonly AubeTablePageLike[],
): AubeTableNavigationUnit[] {
  const menuPageUnits = sortAubeTablePages(pages)
    .filter((page) => page.visible)
    .map((page) => ({
      type: "page" as const,
      id: `page:${page.id}`,
      pageId: page.id,
      label: page.title.trim() || "메뉴",
    }));

  return [
    ...(coverEnabled ? [{ type: "cover" as const, id: "cover" as const, label: "커버" as const }] : []),
    ...menuPageUnits,
  ];
}

export function getAubeTableSwipeTargetIndex({
  currentIndex,
  unitCount,
  offsetX,
  velocityX,
}: {
  currentIndex: number;
  unitCount: number;
  offsetX: number;
  velocityX: number;
}) {
  const lastIndex = Math.max(0, unitCount - 1);
  const safeCurrentIndex = Math.min(lastIndex, Math.max(0, currentIndex));
  const horizontalIntent = Math.abs(offsetX) >= AUBE_TABLE_SWIPE_OFFSET_THRESHOLD
    ? offsetX
    : Math.abs(velocityX) >= AUBE_TABLE_SWIPE_VELOCITY_THRESHOLD
      ? velocityX
      : 0;

  if (horizontalIntent === 0) return safeCurrentIndex;
  const requestedIndex = safeCurrentIndex + (horizontalIntent < 0 ? 1 : -1);
  return Math.min(lastIndex, Math.max(0, requestedIndex));
}

export function getAubeTableItemPageId(
  item: AubeTableItemLike,
  categoryById: ReadonlyMap<string, AubeTableCategoryLike>,
) {
  if (item.category_id) return categoryById.get(item.category_id)?.menu_page_id ?? null;
  return item.menu_page_id ?? null;
}

export function validateAubeTablePublishStructure({
  pages,
  categories,
  items,
}: {
  pages: readonly AubeTablePageLike[];
  categories: readonly AubeTableCategoryLike[];
  items: readonly AubeTableItemLike[];
}) {
  const visiblePages = sortAubeTablePages(pages).filter((page) => page.visible);
  if (visiblePages.length === 0) return "노출 중인 메뉴 페이지가 1개 이상 필요합니다.";
  if (visiblePages.length > AUBE_TABLE_MAX_MENU_PAGES) {
    return `메뉴 페이지는 최대 ${AUBE_TABLE_MAX_MENU_PAGES}개까지 노출할 수 있습니다.`;
  }

  const visiblePageIds = new Set(visiblePages.map((page) => page.id));
  const visibleItems = items.filter((item) => item.visible);
  const visibleItemCountByCategoryId = new Map<string, number>();

  for (const item of visibleItems) {
    if (item.category_id) {
      visibleItemCountByCategoryId.set(item.category_id, (visibleItemCountByCategoryId.get(item.category_id) ?? 0) + 1);
    }
  }

  for (const course of categories) {
    if (!course.visible || !course.menu_page_id || !visiblePageIds.has(course.menu_page_id)) continue;
    if ((visibleItemCountByCategoryId.get(course.id) ?? 0) === 0) {
      return `노출 중인 코스 “${course.name}”에 노출 메뉴를 1개 이상 등록해주세요.`;
    }
  }

  const categoryById = new Map(categories.map((category) => [category.id, category]));
  for (const item of visibleItems) {
    const pageId = getAubeTableItemPageId(item, categoryById);
    if (!pageId || !visiblePageIds.has(pageId)) {
      return "노출 메뉴는 노출 중인 메뉴 페이지 또는 코스에 포함되어야 합니다.";
    }
  }

  return null;
}
