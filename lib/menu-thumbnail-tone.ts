import { resolvedMenuTextColors } from "@/lib/menu-text-colors";
import { getCustomBackgroundColor } from "@/lib/template-background-colors";
import { getDefaultDesignReview } from "@/lib/menu-design-policy";

/**
 * Backdrop colour of a My Menu card (2026-12-30): the owner's saved page colour, then the saved category (Dining: page
 * title) colour, then the template's own colour; white, gray and black are skipped. The hue stays, the strength is one
 * light, calm step, so device frames stay readable and cards sit well side by side.
 */
const TEMPLATE_COLORS: Readonly<Record<string, string>> = {
  cafe_design_a: "#0B7A3B", // REAL MATCHA
  cafe_mocha_forest_a: "#792839", // MELLOW
  cafe_sunday_line_a: "#2237A0", // MELLO CREMA
  cafe_van_gogh_a: "#C4202B", // VAN GOGH
  restaurant_aonami_a: "#234A73", // AONAMI
  restaurant_hanago_a: "#234A73", // HANAGO
  fast_food_pauls_burger_a: "#C4161C", // PAUL'S BURGER
  restaurant_gnq_a: "#C81E26", // GNQ
  restaurant_toriclub_a: "#111111", // TORICLUB
  restaurant_aged_hanwoo_a: "#1B1614", // AGED HANWOO
  cafe_round_focus_a: "#D9692F", // ROSY ORANGE
  fast_food_loop_bagel_a: "#4354EF", // LOOP BAGEL
  restaurant_onue_a: "#713F36", // ONUE TABLE
  dining_aube_table_a: "#C5A165", // AUBE TABLE
  dining_aube_table_b: "#6E2A35", // MAISON MARAIS
  dining_saladia_a: "#8FA62E", // SALADIA
  dining_suachu_a: "#BC3820", // SUACHU
  dining_artiplate_a: "#CB3D0C", // ARTIPLATE
  dining_maison_hazel_a: "#5A1F1B", // MAISON HAZEL
  dining_wild_crust_a: "#C98A3A", // WILD CRUST
  display_menu_a: "#007C89", // SUMMER BLUE
  display_burger_a: "#C4161C", // RED BUN
  display_bakery_a: "#A8452C", // SLOW OVEN
};
const LIGHTNESS = 0.87;
const NEUTRAL = "#e9e6e1";

const toLinear = (value: number) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const toByte = (value: number) => Math.round(255 * Math.min(1, Math.max(0, value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055)));

function toOklab(red: number, green: number, blue: number) {
  const [r, g, b] = [red, green, blue].map(value => toLinear(value / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return { a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s };
}

function toHex(lightness: number, a: number, b: number) {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return `#${[4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    .map(value => toByte(value).toString(16).padStart(2, "0")).join("")}`;
}

export function getMenuThumbnailTone({ templateKey, settings, pageSettings }: { templateKey: string | null | undefined; settings?: unknown; pageSettings?: unknown }): string {
  const key = templateKey?.trim() ?? "";
  const saved = resolvedMenuTextColors(pageSettings, key.startsWith("dining_"));
  const designId = settings && typeof settings === "object" && !Array.isArray(settings) ? (settings as Record<string, unknown>).menu_design_id : undefined;
  const standard = Boolean(getDefaultDesignReview(typeof designId === "string" ? designId : undefined, key));
  for (const color of [getCustomBackgroundColor(pageSettings), key.startsWith("dining_") ? saved.pageTitle : saved.category, standard ? undefined : TEMPLATE_COLORS[key]]) {
    if (!color || !/^#[0-9a-f]{6}$/i.test(color)) continue;
    const value = Number.parseInt(color.slice(1), 16);
    const { a, b } = toOklab((value >> 16) & 255, (value >> 8) & 255, value & 255);
    const chroma = Math.hypot(a, b);
    if (chroma < 0.03) continue;
    const soft = Math.min(0.045, chroma * 0.5);
    return toHex(LIGHTNESS, (a / chroma) * soft, (b / chroma) * soft);
  }
  return NEUTRAL;
}
