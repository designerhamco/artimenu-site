import { menuSurfaceRecord } from "./menu-design-surfaces";
import { buildStarterPreviewData } from "./template-starter-preview";
import type { TemplateKey } from "./templates";

export type TemplateStarterLook = { design: Record<string, unknown>; typography: Record<string, unknown> | null; coverBackground?: string; coverOpacity?: number };

/**
 * The colours, fonts, chips and decorations a new purchase of a designer template starts with (the catalog preview look).
 * A template swap and a design reset use the same values. Image shapes and the layout mode are left out: a missing value already means the template default.
 */
export function getTemplateStarterLook(templateKey: string): TemplateStarterLook {
  const site = buildStarterPreviewData(templateKey as TemplateKey).menuSite;
  const design = menuSurfaceRecord(structuredClone(menuSurfaceRecord(site.page_settings).design));
  delete design.appearance;
  delete design.pcTabletLayoutMode;
  const typography = menuSurfaceRecord(menuSurfaceRecord(site.settings).typography);
  const { multi_page_cover_background_color: cover, multi_page_cover_background_opacity: opacity } = menuSurfaceRecord(site.page_settings);
  return { design, typography: Object.keys(typography).length ? structuredClone(typography) : null, ...(typeof cover === "string" ? { coverBackground: cover } : {}), ...(typeof opacity === "number" ? { coverOpacity: opacity } : {}) };
}
