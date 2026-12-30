import { CORNER_PANEL_BACKGROUND } from "./one-page-panel-flow";
import { getTemplateCapabilities } from "./template-capabilities";
import { getAubeTableDefaultCoverBackgroundColor, getDiningNativeColors, isAubeTableTemplate, isDiningSidebarTemplate } from "./aube-table";
import { getFixedOnePageLayoutShell, getOnePageTopRowAlignment } from "./one-page-layout-shells";
import { getDefaultDesignReview, getDesignerAlbumLayout } from "./menu-design-policy";
import { MOCHA_FOREST_PANEL_COLORS } from "./mocha-forest-panels";
import { getTemplateDefaultBackgroundColor, normalizeBackgroundColor } from "./template-background-colors";

export const REPRESENTATIVE_ALIGNMENTS = ["left", "center", "right"] as const;
export type RepresentativeAlignment = typeof REPRESENTATIVE_ALIGNMENTS[number];
export type MenuSurfaceSettings = {
  pageBackground?: string; auxiliaryBackground?: string; coverBackground?: string;
  sidebarBackground?: string; sidebarActive?: string; sidebarText?: string; coverDescriptionColor?: string; representativeAlignment?: RepresentativeAlignment;
};
export const menuSurfaceRecord = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? { ...value as Record<string, unknown> } : {};
export function menuSurfaceSupport(templateKey: string) {
  return { basic: getTemplateCapabilities(templateKey).menuCover.coverMode === "section", dining: isAubeTableTemplate(templateKey), sidebar: isDiningSidebarTemplate(templateKey) };
}
/** The three-cell desktop/tablet header has template-owned alignment. */
export function getFixedHeaderIdentityAlignment(templateKey: string, settings: unknown = {}): "left" | "center" | undefined {
  const designId = menuSurfaceRecord(settings).menu_design_id;
  const design = getDefaultDesignReview(typeof designId === "string" ? designId : undefined, templateKey);
  if (design) return design.layout === "basic-top-row-left-logo" ? "left" : design.layout === "basic-top-row" ? "center" : undefined;
  return getFixedOnePageLayoutShell(templateKey) === "brand_top_band" ? getOnePageTopRowAlignment(templateKey) : undefined;
}
export function hasFixedHeaderAlignment(templateKey: string, settings: unknown = {}) {
  return getFixedHeaderIdentityAlignment(templateKey, settings) !== undefined;
}
/** This fallback never writes settings. Fixed desktop headers ignore it;
 * mobile left-logo identities start centered and keep an explicit saved choice. */
export function getDefaultRepresentativeAlignment(templateKey: string, settings: unknown = {}): RepresentativeAlignment | undefined {
  return menuSurfaceRecord(settings).menu_design_id === "basic-upper-left" || getDesignerAlbumLayout(templateKey)?.layout === "basic-top-row" || getFixedHeaderIdentityAlignment(templateKey, settings) === "left" ? "center" : undefined;
}
export function readMenuSurfaceSettings(pageSettings: unknown): MenuSurfaceSettings {
  const page = menuSurfaceRecord(pageSettings), design = menuSurfaceRecord(page.design), result: MenuSurfaceSettings = {};
  for (const [key, stored] of [["pageBackground", "backgroundColor"], ["auxiliaryBackground", "auxiliaryBackgroundColor"], ["sidebarBackground", "sidebarBackgroundColor"], ["sidebarActive", "sidebarActiveColor"], ["sidebarText", "sidebarTextColor"], ["coverDescriptionColor", "coverDescriptionColor"]] as const) {
    const color = normalizeBackgroundColor(design[stored] ?? (key === "pageBackground" ? page.backgroundColor : undefined));
    if (color) result[key] = color;
  }
  const cover = normalizeBackgroundColor(page.multi_page_cover_background_color);
  if (cover) result.coverBackground = cover;
  if (REPRESENTATIVE_ALIGNMENTS.includes(design.representativeAlignment as RepresentativeAlignment)) result.representativeAlignment = design.representativeAlignment as RepresentativeAlignment;
  return result;
}
export function menuSurfaceDefaults(templateKey: string, settings: unknown = {}) {
  const raw = menuSurfaceRecord(settings), neutral = Boolean(getDefaultDesignReview(typeof raw.menu_design_id === "string" ? raw.menu_design_id : undefined, templateKey));
  const dining = getDiningNativeColors(templateKey);
  const page = raw.menu_design_id === "basic-upper-left" ? CORNER_PANEL_BACKGROUND : neutral ? "#FFFFFF" : templateKey === "cafe_mocha_forest_a" ? MOCHA_FOREST_PANEL_COLORS.ivory : isAubeTableTemplate(templateKey) ? getDiningNativeColors(templateKey).page : getTemplateDefaultBackgroundColor(templateKey);
  return { pageBackground: page, auxiliaryBackground: raw.menu_design_id === "basic-upper-left" ? "#FFFFFF" : templateKey === "cafe_mocha_forest_a" && !neutral ? MOCHA_FOREST_PANEL_COLORS.brown : templateKey === "cafe_round_focus_a" && !neutral ? page : null,
    coverBackground: neutral ? "#FFFFFF" : getAubeTableDefaultCoverBackgroundColor(templateKey), sidebarBackground: neutral ? "#F4F5F3" : dining.sidebar, sidebarActive: neutral ? "#191C1B" : dining.sidebarActive, sidebarText: neutral ? "#191C1B" : dining.sidebarText, coverDescriptionColor: neutral ? "#606561" : dining.coverDescription };
}
/** Older forms do not clear optional surfaces. Only submitted controls can edit them. */
export function menuSurfaceSettingsFromForm(form: Pick<FormData, "get">, templateKey: string): MenuSurfaceSettings | undefined {
  if (form.get("menu_surfaces_present") !== "1") return undefined;
  const support = menuSurfaceSupport(templateKey);
  if (!support.basic && !support.dining) return undefined;
  const result: MenuSurfaceSettings = {};
  const keys = ["pageBackground", ...(support.basic ? ["auxiliaryBackground"] : ["coverBackground", "coverDescriptionColor"]), ...(support.sidebar ? ["sidebarBackground", "sidebarActive", "sidebarText"] : [])] as (keyof Omit<MenuSurfaceSettings, "representativeAlignment">)[];
  for (const key of keys) {
    const value = form.get(`surface_${key}`);
    if (value === "" || value == null) continue;
    const color = normalizeBackgroundColor(value);
    if (!color) throw new Error("색상은 #RRGGBB 형식으로 선택해 주세요.");
    result[key] = color;
  }
  if (support.basic) {
    const align = form.get("representative_alignment");
    if (align && align !== "template") {
      if (!REPRESENTATIVE_ALIGNMENTS.includes(align as RepresentativeAlignment)) throw new Error("대표영역 정렬 선택값을 확인해 주세요.");
      result.representativeAlignment = align as RepresentativeAlignment;
    }
  }
  return result;
}
/** Presentation JSON only; preserve content, opacity, appearance and unknown keys. */
export function withMenuSurfaceSettings(pageSettings: unknown, settings: unknown, templateKey: string, value: MenuSurfaceSettings) {
  const page = menuSurfaceRecord(pageSettings), design = menuSurfaceRecord(page.design), support = menuSurfaceSupport(templateKey);
  const assign = (key: string, next: string | undefined) => { if (next) design[key] = next; else delete design[key]; };
  if (!support.basic && !support.dining) return page;
  assign("backgroundColor", value.pageBackground); delete page.backgroundColor;
  if (support.basic) { assign("auxiliaryBackgroundColor", value.auxiliaryBackground); assign("representativeAlignment", value.representativeAlignment); }
  if (support.dining) {
    page.multi_page_cover_background_color = value.coverBackground ?? menuSurfaceDefaults(templateKey, settings).coverBackground;
    assign("coverDescriptionColor", value.coverDescriptionColor);
    if (support.sidebar) { assign("sidebarBackgroundColor", value.sidebarBackground); assign("sidebarActiveColor", value.sidebarActive); assign("sidebarTextColor", value.sidebarText); }
  }
  page.design = design;
  return page;
}
