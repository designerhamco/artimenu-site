import { MELLOW_COLORS } from "./mocha-forest-panels";

const FALLBACK_BACKGROUND_COLOR = "#FFFFFF";

const TEMPLATE_DEFAULT_BACKGROUND_COLORS: Record<string, string> = {
  restaurant_onue_a: "#33221E",
  cafe_design_a: "#FFFFFF",
  cafe_mocha_forest_a: MELLOW_COLORS.background,
  cafe_sunday_line_a: "#FAF8F1",
  cafe_van_gogh_a: "#FFFFFF",
  restaurant_aonami_a: "#FFFFFF",
  restaurant_hanago_a: "#FFFFFF",
  fast_food_pauls_burger_a: "#FFFFFF",
  restaurant_gnq_a: "#F3EDDF",
  restaurant_toriclub_a: "#FFFFFF",
  restaurant_aged_hanwoo_a: "#E9E5DF",
  cafe_round_focus_a: "#FFFFFF",
  fast_food_loop_bagel_a: "#FFFFFF",
  cafe_noir_a: "#FFFFFF",
  cafe_design_b: "#FFF7ED",
  cafe_design_c: "#F8FAFC",
  fine_dining_design_a: "#F7F3EA",
  fine_dining_design_b: "#F7F3EA",
  casual_dining_design_a: "#F8FAFC",
  casual_dining_design_b: "#F8FAFC",
  fast_food_design_a: "#FFF7D6",
  fast_food_design_b: "#FFF7D6",
  brunch_design_a: "#F8F4EC",
  brunch_design_b: "#F8F4EC",
};

function getRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

export function normalizeBackgroundColor(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const color = value.trim();
  return /^#[0-9A-Fa-f]{6}$/.test(color) ? color.toUpperCase() : null;
}

export function getTemplateDefaultBackgroundColor(templateKey?: string | null): string {
  if (!templateKey) return FALLBACK_BACKGROUND_COLOR;

  return TEMPLATE_DEFAULT_BACKGROUND_COLORS[templateKey] ?? FALLBACK_BACKGROUND_COLOR;
}

export function getCustomBackgroundColor(pageSettings: unknown): string | null {
  const pageSettingsRecord = getRecord(pageSettings);
  if (!pageSettingsRecord) return null;

  const designRecord = getRecord(pageSettingsRecord.design);
  return normalizeBackgroundColor(designRecord?.backgroundColor) ?? normalizeBackgroundColor(pageSettingsRecord.backgroundColor);
}

export function getResolvedBackgroundColor(templateKey: string | null | undefined, pageSettings: unknown): string {
  return getCustomBackgroundColor(pageSettings) ?? getTemplateDefaultBackgroundColor(templateKey);
}

/** "#RRGGBB" as "r, g, b", for CSS that needs the same colour at several opacities. */
export function getColorChannels(color: string): string {
  return [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16)).join(", ");
}

/** Optional secondary surfaces share the same saved Design JSON as page paper. */
export function getMenuDesignBackgrounds(templateKey: string, pageSettings: unknown) {
  const design = getRecord(getRecord(pageSettings)?.design);
  const page = getCustomBackgroundColor(pageSettings);
  const auxiliary = normalizeBackgroundColor(design?.auxiliaryBackgroundColor);
  const sidebar = normalizeBackgroundColor(design?.sidebarBackgroundColor);
  const sidebarActive = normalizeBackgroundColor(design?.sidebarActiveColor), sidebarText = normalizeBackgroundColor(design?.sidebarTextColor);
  const nativePage = getTemplateDefaultBackgroundColor(templateKey);
  const nativeColoredPanel = templateKey === "cafe_round_focus_a"; // MELLOW now shares one page/auxiliary surface.
  return {
    page,
    auxiliary,
    sidebar,
    sidebarActive,
    sidebarText,
    coloredPanel: auxiliary
      ? auxiliary !== (page ?? nativePage).toUpperCase()
      : nativeColoredPanel,
  };
}
