import type { CSSProperties } from "react";

import type { FontLoadAssets } from "@/lib/font-options";
import { getDefaultDesignReview } from "@/lib/menu-design-policy";
import {
  getCustomTypographySettings,
  getEnglishFontLoadAssets,
  getKoreanFontLoadAssets,
  getTypographyCssVariables,
  mergeTypographySettings,
} from "@/lib/template-typography-presets";

export type PickupBoardTheme = {
  /** summer_blue = Display's own board; template = Basic/Dining native template colours; neutral = standard designs and unknown templates. */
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
 * Basic/Dining boards follow the template's own colours (2026-12-07, user: "픽업 대기판 템플릿 색").
 * Values are sampled from each template's rendered menu: page paper, ink and the Order button colour
 * (Dining: the cover). Softer tints are mixed from these so every template keeps the same contrast rules.
 * Saved colour edits are not followed; standard (neutral) designs keep the neutral board.
 */
type TemplateBoardColours = { canvas: string; surface: string; text: string; accent: string; inverseText: string };

const PICKUP_BOARD_NATIVE_COLOURS: Readonly<Record<string, TemplateBoardColours>> = {
  cafe_design_a: { canvas: "#F3F4F2", surface: "#FFFFFF", text: "#191C1B", accent: "#191C1B", inverseText: "#FFFFFF" }, // REAL MATCHA
  cafe_mocha_forest_a: { canvas: "#792839", surface: "#6A2232", text: "#ECEAB7", accent: "#ECEAB7", inverseText: "#792839" }, // MELLOW
  cafe_sunday_line_a: { canvas: "#FAF8F1", surface: "#FFFFFF", text: "#2237A0", accent: "#2237A0", inverseText: "#FAF8F1" }, // MELLO CREMA
  cafe_van_gogh_a: { canvas: "#F4F4F4", surface: "#FFFFFF", text: "#000000", accent: "#000000", inverseText: "#FFFFFF" }, // VAN GOGH
  cafe_round_focus_a: { canvas: "#FBF5F2", surface: "#FFFFFF", text: "#17130F", accent: "#A42E2E", inverseText: "#FFFFFF" }, // ROSY ORANGE
  fast_food_loop_bagel_a: { canvas: "#F3F4FE", surface: "#FFFFFF", text: "#191C1B", accent: "#4354EF", inverseText: "#FFFFFF" }, // LOOP BAGEL
  restaurant_onue_a: { canvas: "#33221E", surface: "#402C27", text: "#FFF9EE", accent: "#FFF9EE", inverseText: "#33221E" }, // ONUE TABLE
  dining_aube_table_a: { canvas: "#0D172A", surface: "#142139", text: "#F5F0E6", accent: "#C5A165", inverseText: "#0D172A" }, // AUBE TABLE
  dining_aube_table_b: { canvas: "#401E24", surface: "#4D262D", text: "#F8EFE8", accent: "#B07A5E", inverseText: "#1E0C10" }, // MAISON MARAIS (copper #A66D52, a step lighter so the ready card reads)
};

function channels(hex: string) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** `amount` of `top` over `base`, as #RRGGBB. */
export function mixPickupColour(top: string, base: string, amount: number) {
  const a = channels(top), b = channels(base);
  return `#${a.map((value, index) => Math.round(value * amount + b[index] * (1 - amount)).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

function templateBoardTheme(colours: TemplateBoardColours): PickupBoardThemeDefinition {
  return {
    key: "template",
    palette: {
      canvas: colours.canvas,
      surface: colours.surface,
      text: colours.text,
      mutedText: mixPickupColour(colours.text, colours.surface, 0.68),
      accent: colours.accent,
      accentSoft: mixPickupColour(colours.accent, colours.surface, 0.1),
      accentBorder: mixPickupColour(colours.accent, colours.surface, 0.32),
      inverseText: colours.inverseText,
    },
  };
}

function savedDesignId(settings: unknown) {
  const id = settings && typeof settings === "object" && !Array.isArray(settings) ? (settings as Record<string, unknown>).menu_design_id : undefined;
  return typeof id === "string" ? id : undefined;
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
  const native = PICKUP_BOARD_NATIVE_COLOURS[normalizedTemplateKey];
  const standardDesign = Boolean(getDefaultDesignReview(savedDesignId(settings), normalizedTemplateKey));
  const definition = PICKUP_BOARD_TEMPLATE_THEMES[normalizedTemplateKey]
    ?? (native && !standardDesign ? templateBoardTheme(native) : NEUTRAL_THEME);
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
