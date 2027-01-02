import type { CSSProperties } from "react";

import type { FontLoadAssets } from "@/lib/font-options";
import { getDefaultDesignReview } from "@/lib/menu-design-policy";
import { menuColorContrast } from "@/lib/menu-interaction-theme";
import { resolvedMenuTextColors } from "@/lib/menu-text-colors";
import { getCustomBackgroundColor } from "@/lib/template-background-colors";
import {
  getCustomTypographySettings,
  getEnglishFontLoadAssets,
  getKoreanFontLoadAssets,
  getTypographyCssVariables,
  mergeTypographySettings,
} from "@/lib/template-typography-presets";

export type PickupBoardTheme = {
  /** summer_blue = Display's own board; template = Basic/Dining light board with the menu's accent; neutral = unknown templates. */
  key: "summer_blue" | "template" | "neutral";
  templateKey: string;
  fontAssets: FontLoadAssets[];
  typographyStyle: Record<string, string | number>;
  palette: {
    canvas: string;
    surface: string;
    text: string;
    mutedText: string;
    accent: string;
    accentSoft: string;
    accentBorder: string;
    inverseText: string;
  };
};

type PickupBoardThemeDefinition = Pick<PickupBoardTheme, "key" | "palette">;

const NEUTRAL_THEME: PickupBoardThemeDefinition = {
  key: "neutral",
  palette: {
    canvas: "#F5F3EE",
    surface: "#FFFFFF",
    text: "#18181B",
    mutedText: "#71717A",
    accent: "#18181B",
    accentSoft: "#F4F4F5",
    accentBorder: "#D4D4D8",
    inverseText: "#FFFFFF",
  },
};

const PICKUP_BOARD_TEMPLATE_THEMES: Readonly<Record<string, PickupBoardThemeDefinition>> = {
  display_menu_a: {
    key: "summer_blue",
    palette: {
      canvas: "#EFF7F6",
      surface: "#FFFFFF",
      text: "#17211F",
      mutedText: "#5F6F6B",
      accent: "#007C89",
      accentSoft: "#D7F4F3",
      accentBorder: "#88DAD7",
      inverseText: "#FFFFFF",
    },
  },
};

/**
 * Basic/Dining boards (2026-12-07, user chose "밝은 공통 바탕 + 템플릿 강조색"): one light board for every store,
 * coloured by a single accent — the colour the menu uses for its Order button (Basic: category ink, Dining:
 * page-title ink). A colour the owner saved in the design editor wins, so the board follows it; otherwise the
 * template's own accent, sampled from the rendered template. An accent must read on white (4.5:1); if it does
 * not, the next candidate is used (saved page colour, then the template's main colour).
 */
const NATIVE_ACCENTS: Readonly<Record<string, readonly string[]>> = {
  cafe_design_a: ["#191C1B"], // REAL MATCHA
  cafe_mocha_forest_a: ["#ECEAB7", "#792839"], // MELLOW: light-yellow ink on wine
  cafe_sunday_line_a: ["#2237A0"], // MELLO CREMA
  cafe_van_gogh_a: ["#000000"], // VAN GOGH
  restaurant_aonami_a: ["#234A73"], // AONAMI
  restaurant_hanago_a: ["#234A73"], // HANAGO
  fast_food_pauls_burger_a: ["#C4161C"], // PAUL'S BURGER
  restaurant_gnq_a: ["#C81E26"], // GNQ
  restaurant_toriclub_a: ["#111111"], // TORICLUB
  restaurant_aged_hanwoo_a: ["#1B1614"], // AGED HANWOO
  cafe_round_focus_a: ["#A42E2E"], // ROSY ORANGE
  fast_food_loop_bagel_a: ["#4354EF"], // LOOP BAGEL
  restaurant_onue_a: ["#713F36"], // ONUE TABLE
  dining_aube_table_a: ["#C5A165", "#0D172A"], // AUBE TABLE: gold on navy
  dining_aube_table_b: ["#A66D52", "#401E24"], // MAISON MARAIS: copper on wine
  dining_saladia_a: ["#DDE650", "#1D2B1F"], // SALADIA: lime on deep green
  dining_suachu_a: ["#BC3820", "#7A1318"], // SUACHU: vermilion on wine red
  dining_artiplate_a: ["#CB3D0C", "#4A170E"], // ARTIPLATE: orange on maroon
  dining_maison_hazel_a: ["#5A1F1B", "#2A100D"], // MAISON HAZEL: wine red
  dining_wild_crust_a: ["#121212"], // WILD CRUST
  display_burger_a: ["#C4161C"], // RED BUN
  display_bakery_a: ["#191C1B"], // SLOW OVEN
};
const LIGHT_BOARD = { canvas: "#F5F5F3", surface: "#FFFFFF", text: "#191C1B", mutedText: "#6B6B6B", inverseText: "#FFFFFF" } as const;
const NEUTRAL_ACCENT = "#191C1B";

function channels(hex: string) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** `amount` of `top` over `base`, as #RRGGBB. */
export function mixPickupColour(top: string, base: string, amount: number) {
  const a = channels(top), b = channels(base);
  return `#${a.map((value, index) => Math.round(value * amount + b[index] * (1 - amount)).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

function savedDesignId(settings: unknown) {
  const id = settings && typeof settings === "object" && !Array.isArray(settings) ? (settings as Record<string, unknown>).menu_design_id : undefined;
  return typeof id === "string" ? id : undefined;
}

/** First candidate that reads on the white board (4.5:1 against white, so white text reads on it too). */
export function pickPickupAccent(candidates: Array<string | null | undefined>) {
  return candidates.find((colour): colour is string => Boolean(colour && /^#[0-9A-Fa-f]{6}$/.test(colour)
    && menuColorContrast(colour, "#FFFFFF") >= 4.5))?.toUpperCase() ?? NEUTRAL_ACCENT;
}

function lightBoardTheme(accent: string): PickupBoardThemeDefinition {
  return {
    key: "template",
    palette: {
      ...LIGHT_BOARD,
      accent,
      accentSoft: mixPickupColour(accent, "#FFFFFF", 0.08),
      accentBorder: mixPickupColour(accent, "#FFFFFF", 0.3),
    },
  };
}

function toSerializableTypographyStyle(style: CSSProperties) {
  return Object.entries(style).reduce<Record<string, string | number>>((result, [key, value]) => {
    if (typeof value === "string" || typeof value === "number") result[key] = value;
    return result;
  }, {});
}

export function resolvePickupBoardTheme({
  templateKey,
  settings,
  pageSettings,
}: {
  templateKey: string | null | undefined;
  settings?: unknown;
  pageSettings?: unknown;
}): PickupBoardTheme {
  const normalizedTemplateKey = templateKey?.trim() || "unknown";
  const native = NATIVE_ACCENTS[normalizedTemplateKey];
  const standardDesign = Boolean(getDefaultDesignReview(savedDesignId(settings), normalizedTemplateKey));
  const dining = normalizedTemplateKey.startsWith("dining_");
  const saved = resolvedMenuTextColors(pageSettings, dining);
  const definition = PICKUP_BOARD_TEMPLATE_THEMES[normalizedTemplateKey]
    ?? (native ? lightBoardTheme(pickPickupAccent([
      dining ? saved.pageTitle : saved.category,
      getCustomBackgroundColor(pageSettings),
      ...(standardDesign ? [] : native),
    ])) : NEUTRAL_THEME);
  const customTypography = getCustomTypographySettings(settings, pageSettings);
  const typography = mergeTypographySettings(normalizedTemplateKey, customTypography);

  return {
    key: definition.key,
    templateKey: normalizedTemplateKey,
    palette: { ...definition.palette },
    typographyStyle: toSerializableTypographyStyle(
      getTypographyCssVariables(typography, normalizedTemplateKey),
    ),
    fontAssets: [
      getKoreanFontLoadAssets(typography.korean_font_key),
      getEnglishFontLoadAssets(typography.english_font_key),
    ],
  };
}
