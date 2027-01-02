import type { CSSProperties } from "react";
import { getBasicTimeSaleFont } from "./basic-time-sale-font";
import { MELLOW_COLORS } from "./mocha-forest-panels";

import {
  ENGLISH_FONT_OPTIONS as REGISTERED_ENGLISH_FONT_OPTIONS,
  KOREAN_FONT_OPTIONS as REGISTERED_KOREAN_FONT_OPTIONS,
  getCustomEnglishFontValue,
  getDefaultKoreanFontForTemplate,
  getDefaultEnglishFontForTemplate,
  getEnglishFontOption,
  getFontLoadAssets,
  getHanFontOption,
  getKoreanFontOption,
  getSafeEnglishFontValueForTemplate,
  getCustomKoreanFontValue,
  isEnglishFontValue,
  isKoreanFontValue,
  type FontLoadAssets,
  type FontCategoryKey,
  type EnglishFontValue,
  type KoreanFontValue,
} from "@/lib/font-options";

export type KoreanFontKey = KoreanFontValue;
export type EnglishFontKey = EnglishFontValue;
export type FontSizeScaleKey = "s" | "m" | "l";
export type TypographyRoleKey = "brand" | "category" | "itemName" | "supporting" | "price";
export type TypographyRoleSizeKey = "inherit" | "s" | "m" | "l";
export type TypographyRoleWeightKey = "inherit" | "regular" | "medium" | "bold";
export type TypographyRoleFontKey = KoreanFontKey | EnglishFontKey;

export type TypographyRoleSetting = {
  font_ko_key: KoreanFontKey | null;
  font_en_key: EnglishFontKey | null;
  color: string | null;
  size: TypographyRoleSizeKey;
  weight: TypographyRoleWeightKey;
};

export type TypographyRoleSettings = Record<TypographyRoleKey, TypographyRoleSetting>;

export type TypographySettings = {
  korean_font_key: KoreanFontKey;
  english_font_key: EnglishFontKey;
  font_size_scale_key: FontSizeScaleKey;
  typography_roles: TypographyRoleSettings;
};

export type FontOption<Key extends string> = {
  key: Key;
  label: string;
  sample: string;
  category: FontCategoryKey;
  fontFamily: string;
};

export const KOREAN_FONT_OPTIONS: readonly FontOption<KoreanFontKey>[] = REGISTERED_KOREAN_FONT_OPTIONS.map((option) => ({
  key: option.value,
  label: option.label,
  sample: "아메리카노 4,500",
  category: option.category,
  fontFamily: option.fontFamily,
}));

export const ENGLISH_FONT_OPTIONS: readonly FontOption<EnglishFontKey>[] = REGISTERED_ENGLISH_FONT_OPTIONS.map((option) => ({
  key: option.value,
  label: option.label,
  sample: "Signature Coffee 5,500",
  category: option.category,
  fontFamily: option.fontFamily,
}));

export const FONT_SIZE_SCALE_OPTIONS = [
  { key: "s", label: "S", description: "조금 더 작게", scale: 0.92 },
  { key: "m", label: "M", description: "기본 크기", scale: 1 },
  { key: "l", label: "L", description: "조금 더 크게", scale: 1.08 },
] as const satisfies readonly { key: FontSizeScaleKey; label: string; description: string; scale: number }[];

export const DISPLAY_FONT_SIZE_SCALE_OPTIONS = [
  { key: "s", label: "S", description: "조금 더 작게", scale: 0.88 },
  { key: "m", label: "M", description: "기본 크기", scale: 1 },
  { key: "l", label: "L", description: "조금 더 크게", scale: 1.16 },
] as const satisfies readonly { key: FontSizeScaleKey; label: string; description: string; scale: number }[];

export const TYPOGRAPHY_ROLE_KEYS = ["brand", "category", "itemName", "supporting", "price"] as const satisfies readonly TypographyRoleKey[];

export const TYPOGRAPHY_ROLE_SIZE_OPTIONS = [
  { key: "inherit", label: "전체 설정", scale: 1 },
  { key: "s", label: "S", scale: 0.94 },
  { key: "m", label: "M", scale: 1 },
  { key: "l", label: "L", scale: 1.06 },
] as const satisfies readonly { key: TypographyRoleSizeKey; label: string; scale: number }[];

export const TYPOGRAPHY_ROLE_WEIGHT_OPTIONS = [
  { key: "inherit", label: "기본 굵기", value: null },
  { key: "regular", label: "보통", value: "400" },
  { key: "medium", label: "중간", value: "500" },
  { key: "bold", label: "굵게", value: "700" },
] as const satisfies readonly { key: TypographyRoleWeightKey; label: string; value: string | null }[];

export const DEFAULT_TYPOGRAPHY_PRESET: TypographySettings = {
  korean_font_key: "pretendard",
  english_font_key: "outfit",
  font_size_scale_key: "m",
  typography_roles: createDefaultTypographyRoleSettings(),
};

export const TEMPLATE_TYPOGRAPHY_PRESETS: Record<string, Partial<TypographySettings>> = {
  restaurant_onue_a: {
    korean_font_key: "pretendard", english_font_key: "tenor-sans", font_size_scale_key: "m",
    typography_roles: { ...createDefaultTypographyRoleSettings(),
      brand: { ...createDefaultTypographyRoleSettings().brand, color: "#FFF9EE" },
      category: { ...createDefaultTypographyRoleSettings().category, color: "#713F36" },
    },
  },
  dining_aube_table_a: {
    korean_font_key: "pretendard",
    english_font_key: "tenor-sans",
    font_size_scale_key: "m",
  },
  dining_aube_table_b: {
    korean_font_key: "noto-serif-kr",
    english_font_key: "cormorant-garamond",
    font_size_scale_key: "m",
  },
  dining_saladia_a: {
    korean_font_key: "pretendard",
    english_font_key: "figtree",
    font_size_scale_key: "m",
    typography_roles: {
      brand: { ...createDefaultTypographyRoleSettings().brand, color: "#1B1B18" },
      category: { ...createDefaultTypographyRoleSettings().category, color: "#1B1B18" },
      itemName: { ...createDefaultTypographyRoleSettings().itemName, color: "#1B1B18" },
      supporting: { ...createDefaultTypographyRoleSettings().supporting, color: "#2F4F3C" },
      price: { ...createDefaultTypographyRoleSettings().price, color: "#1B1B18" },
    },
  },
  dining_suachu_a: {
    korean_font_key: "noto-serif-kr",
    english_font_key: "eb-garamond",
    font_size_scale_key: "m",
    typography_roles: {
      brand: { ...createDefaultTypographyRoleSettings().brand, color: "#F6E7CE" },
      category: { ...createDefaultTypographyRoleSettings().category, color: "#BC3820" },
      itemName: { ...createDefaultTypographyRoleSettings().itemName, color: "#1E1916" },
      supporting: { ...createDefaultTypographyRoleSettings().supporting, color: "#5B4E45" },
      price: { ...createDefaultTypographyRoleSettings().price, color: "#BC3820" },
    },
  },
  dining_artiplate_a: {
    korean_font_key: "pretendard",
    english_font_key: "young-serif",
    font_size_scale_key: "m",
    typography_roles: {
      brand: { ...createDefaultTypographyRoleSettings().brand, color: "#CB3D0C" },
      category: { ...createDefaultTypographyRoleSettings().category, color: "#231512" },
      itemName: { ...createDefaultTypographyRoleSettings().itemName, color: "#231512" },
      supporting: { ...createDefaultTypographyRoleSettings().supporting, color: "#6B5148" },
      price: { ...createDefaultTypographyRoleSettings().price, color: "#231512" },
    },
  },
  dining_maison_hazel_a: {
    korean_font_key: "nanum-myeongjo",
    english_font_key: "forum",
    font_size_scale_key: "m",
    typography_roles: {
      brand: { ...createDefaultTypographyRoleSettings().brand, color: "#F1E4D3" },
      category: { ...createDefaultTypographyRoleSettings().category, color: "#1F1C19" },
      itemName: { ...createDefaultTypographyRoleSettings().itemName, color: "#1F1C19" },
      supporting: { ...createDefaultTypographyRoleSettings().supporting, color: "#5C554E" },
      price: { ...createDefaultTypographyRoleSettings().price, color: "#1F1C19" },
    },
  },
  dining_wild_crust_a: {
    korean_font_key: "pretendard",
    english_font_key: "walter-turncoat",
    font_size_scale_key: "m",
    typography_roles: {
      brand: { ...createDefaultTypographyRoleSettings().brand, color: "#121212" },
      category: { ...createDefaultTypographyRoleSettings().category, color: "#121212" },
      itemName: { ...createDefaultTypographyRoleSettings().itemName, color: "#121212" },
      supporting: { ...createDefaultTypographyRoleSettings().supporting, color: "#4B4B4B" },
      price: { ...createDefaultTypographyRoleSettings().price, color: "#121212" },
    },
  },
  cafe_design_a: {
    korean_font_key: "pretendard",
    english_font_key: "oswald",
    font_size_scale_key: "m",
  },

  cafe_mocha_forest_a: {
    korean_font_key: "pretendard",
    english_font_key: getDefaultEnglishFontForTemplate("cafe_mocha_forest_a").value,
    font_size_scale_key: "m",
    typography_roles: Object.fromEntries(TYPOGRAPHY_ROLE_KEYS.map(role => [role, { ...createDefaultTypographyRoleSettings()[role], color: MELLOW_COLORS.ink }])) as TypographyRoleSettings,
  },
  cafe_sunday_line_a: {
    korean_font_key: "pretendard",
    english_font_key: "alata",
    font_size_scale_key: "m",
    typography_roles: {
      ...createDefaultTypographyRoleSettings(),
      brand: {
        ...createDefaultTypographyRoleSettings().brand,
        color: "#2237A0",
      },
      category: {
        ...createDefaultTypographyRoleSettings().category,
        color: "#2237A0",
      },
      itemName: {
        ...createDefaultTypographyRoleSettings().itemName,
        color: "#2237A0",
      },
      price: {
        ...createDefaultTypographyRoleSettings().price,
        color: "#2237A0",
      },
    },
  },
  cafe_van_gogh_a: {
    korean_font_key: "pretendard",
    english_font_key: getDefaultEnglishFontForTemplate("cafe_van_gogh_a").value,
    font_size_scale_key: "m",
    typography_roles: {
      brand: { ...createDefaultTypographyRoleSettings().brand, color: "#000000" },
      category: { ...createDefaultTypographyRoleSettings().category, color: "#000000" },
      itemName: { ...createDefaultTypographyRoleSettings().itemName, color: "#000000" },
      supporting: { ...createDefaultTypographyRoleSettings().supporting, color: "#000000" },
      price: { ...createDefaultTypographyRoleSettings().price, color: "#000000" },
    },
  },
  restaurant_aonami_a: {
    korean_font_key: "pretendard",
    english_font_key: getDefaultEnglishFontForTemplate("restaurant_aonami_a").value,
    font_size_scale_key: "m",
    typography_roles: {
      brand: { ...createDefaultTypographyRoleSettings().brand, color: "#234A73" },
      category: { ...createDefaultTypographyRoleSettings().category, color: "#234A73" },
      itemName: { ...createDefaultTypographyRoleSettings().itemName, color: "#1C1C1C" },
      supporting: { ...createDefaultTypographyRoleSettings().supporting, color: "#1C1C1C" },
      price: { ...createDefaultTypographyRoleSettings().price, color: "#1C1C1C" },
    },
  },
  restaurant_hanago_a: {
    korean_font_key: "pretendard",
    english_font_key: getDefaultEnglishFontForTemplate("restaurant_hanago_a").value,
    font_size_scale_key: "m",
    typography_roles: {
      brand: { ...createDefaultTypographyRoleSettings().brand, color: "#234A73" },
      category: { ...createDefaultTypographyRoleSettings().category, color: "#234A73" },
      itemName: { ...createDefaultTypographyRoleSettings().itemName, color: "#1C1C1C" },
      supporting: { ...createDefaultTypographyRoleSettings().supporting, color: "#1C1C1C" },
      price: { ...createDefaultTypographyRoleSettings().price, color: "#1C1C1C" },
    },
  },
  fast_food_pauls_burger_a: {
    korean_font_key: "pretendard",
    english_font_key: getDefaultEnglishFontForTemplate("fast_food_pauls_burger_a").value,
    font_size_scale_key: "m",
    typography_roles: {
      brand: { ...createDefaultTypographyRoleSettings().brand, color: "#FFFFFF" },
      category: { ...createDefaultTypographyRoleSettings().category, color: "#C4161C" },
      itemName: { ...createDefaultTypographyRoleSettings().itemName, color: "#C4161C" },
      supporting: { ...createDefaultTypographyRoleSettings().supporting, color: "#C4161C" },
      price: { ...createDefaultTypographyRoleSettings().price, color: "#C4161C" },
    },
  },
  restaurant_gnq_a: {
    korean_font_key: "pretendard",
    english_font_key: getDefaultEnglishFontForTemplate("restaurant_gnq_a").value,
    font_size_scale_key: "m",
    typography_roles: {
      brand: { ...createDefaultTypographyRoleSettings().brand, color: "#C81E26" },
      category: { ...createDefaultTypographyRoleSettings().category, color: "#C81E26" },
      itemName: { ...createDefaultTypographyRoleSettings().itemName, color: "#C81E26" },
      supporting: { ...createDefaultTypographyRoleSettings().supporting, color: "#C81E26" },
      price: { ...createDefaultTypographyRoleSettings().price, color: "#C81E26" },
    },
  },
  restaurant_toriclub_a: {
    korean_font_key: "pretendard",
    english_font_key: getDefaultEnglishFontForTemplate("restaurant_toriclub_a").value,
    font_size_scale_key: "m",
    typography_roles: {
      brand: { ...createDefaultTypographyRoleSettings().brand, color: "#111111" },
      category: { ...createDefaultTypographyRoleSettings().category, color: "#111111" },
      itemName: { ...createDefaultTypographyRoleSettings().itemName, color: "#111111" },
      supporting: { ...createDefaultTypographyRoleSettings().supporting, color: "#111111" },
      price: { ...createDefaultTypographyRoleSettings().price, color: "#111111" },
    },
  },
  restaurant_aged_hanwoo_a: {
    korean_font_key: "gowun-batang",
    english_font_key: getDefaultEnglishFontForTemplate("restaurant_aged_hanwoo_a").value,
    font_size_scale_key: "m",
    typography_roles: {
      brand: { ...createDefaultTypographyRoleSettings().brand, color: "#E9E5DF" },
      category: { ...createDefaultTypographyRoleSettings().category, color: "#1B1614" },
      itemName: { ...createDefaultTypographyRoleSettings().itemName, color: "#1B1614" },
      supporting: { ...createDefaultTypographyRoleSettings().supporting, color: "#1B1614" },
      price: { ...createDefaultTypographyRoleSettings().price, color: "#1B1614" },
    },
  },
  cafe_round_focus_a: {
    korean_font_key: "pretendard",
    english_font_key: "aboreto",
    font_size_scale_key: "m",
  },
  fast_food_loop_bagel_a: {
    korean_font_key: "pretendard",
    english_font_key: "bagel-fat-one",
    font_size_scale_key: "m",
    typography_roles: {
      ...createDefaultTypographyRoleSettings(),
      brand: {
        ...createDefaultTypographyRoleSettings().brand,
        color: "#4354EF",
      },
      category: {
        ...createDefaultTypographyRoleSettings().category,
        color: "#4354EF",
      },
    },
  },
  cafe_brew_chapter_a: {
    korean_font_key: "pretendard",
    english_font_key: "alata",
    font_size_scale_key: "m",
  },
  cafe_noir_a: {
    korean_font_key: "pretendard",
    english_font_key: "cutive-mono",
    font_size_scale_key: "m",
  },
  cafe_design_b: {
    korean_font_key: "pretendard",
    english_font_key: "outfit",
    font_size_scale_key: "m",
  },
  cafe_design_c: {
    korean_font_key: "pretendard",
    english_font_key: "outfit",
    font_size_scale_key: "m",
  },
  display_menu_a: {
    english_font_key: "alata",
  },
  display_burger_a: {
    english_font_key: "outfit",
  },
  display_bakery_a: {
    english_font_key: "pretendard",
  },
  fine_dining_design_a: {
    korean_font_key: "noto-serif-kr",
    english_font_key: "playfair-display",
    font_size_scale_key: "m",
  },
  fast_food_design_a: {
    korean_font_key: "noto-sans-kr",
    english_font_key: "montserrat",
    font_size_scale_key: "s",
  },
};

const fontSizeScaleKeys = new Set<FontSizeScaleKey>(FONT_SIZE_SCALE_OPTIONS.map((option) => option.key));
const typographyRoleSizeKeys = new Set<TypographyRoleSizeKey>(TYPOGRAPHY_ROLE_SIZE_OPTIONS.map((option) => option.key));
const typographyRoleWeightKeys = new Set<TypographyRoleWeightKey>(TYPOGRAPHY_ROLE_WEIGHT_OPTIONS.map((option) => option.key));

function usesCafeARoleTypographyPolicy(templateKey?: string | null) {
  return (
    templateKey === "restaurant_onue_a" ||
    templateKey === "cafe_design_a" ||
    templateKey === "cafe_mocha_forest_a" ||
    templateKey === "cafe_sunday_line_a" ||
    templateKey === "cafe_van_gogh_a" ||
    templateKey === "restaurant_aonami_a" ||
    templateKey === "restaurant_hanago_a" ||
    templateKey === "fast_food_pauls_burger_a" ||
    templateKey === "restaurant_gnq_a" ||
    templateKey === "restaurant_toriclub_a" ||
    templateKey === "restaurant_aged_hanwoo_a" ||
    templateKey === "cafe_round_focus_a" ||
    templateKey === "fast_food_loop_bagel_a" ||
    templateKey === "cafe_brew_chapter_a"
  );
}

const LEGACY_KOREAN_FONT_KEY_MAP: Record<string, KoreanFontKey> = {
  default_ko: "pretendard",
  clean_gothic_ko: "noto-sans-kr",
  soft_gothic_ko: "gothic-a1",
  emotional_serif_ko: "noto-serif-kr",
  modern_gothic_ko: "ibm-plex-sans-kr",
};

const LEGACY_ENGLISH_FONT_KEY_MAP: Record<string, EnglishFontKey> = {
  default_en: "outfit",
  modern_sans_en: "outfit",
  classic_serif_en: "libre-baskerville",
  clean_grotesk_en: "manrope",
  elegant_serif_en: "playfair-display",
};

export function isFontSizeScaleKey(value: unknown): value is FontSizeScaleKey {
  return typeof value === "string" && fontSizeScaleKeys.has(value as FontSizeScaleKey);
}

function normalizeLegacyFontSizeScaleKey(value: unknown): FontSizeScaleKey | null {
  if (typeof value !== "string") return null;

  switch (value.trim().toLowerCase()) {
    case "xs":
    case "s":
      return "s";
    case "m":
      return "m";
    case "l":
    case "xl":
      return "l";
    default:
      return null;
  }
}

export function normalizeFontSizeScaleKey(value: unknown, fallback: FontSizeScaleKey = "m"): FontSizeScaleKey {
  return normalizeLegacyFontSizeScaleKey(value) ?? normalizeLegacyFontSizeScaleKey(fallback) ?? "m";
}

export function isDisplayTypographyTemplate(templateKey?: string | null) {
  return templateKey?.trim().toLowerCase().startsWith("display_") ?? false;
}

export function normalizeFontSizeScaleKeyForTemplate(
  value: unknown,
  templateKey?: string | null,
  fallback: FontSizeScaleKey = "m"
): FontSizeScaleKey {
  if (!isDisplayTypographyTemplate(templateKey)) return "m";
  return normalizeFontSizeScaleKey(value, fallback);
}

function getRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

export function createDefaultTypographyRoleSettings(): TypographyRoleSettings {
  return TYPOGRAPHY_ROLE_KEYS.reduce((settings, role) => {
    settings[role] = {
      font_ko_key: null,
      font_en_key: null,
      color: null,
      size: "inherit",
      weight: "inherit",
    };
    return settings;
  }, {} as TypographyRoleSettings);
}

export function getDefaultTypographyPreset(templateKey?: string | null): TypographySettings {
  const preset = templateKey ? TEMPLATE_TYPOGRAPHY_PRESETS[templateKey] : null;

  return {
    korean_font_key: preset?.korean_font_key ?? getDefaultKoreanFontForTemplate(templateKey).value,
    english_font_key: preset?.english_font_key ?? getDefaultEnglishFontForTemplate(templateKey).value,
    font_size_scale_key: normalizeFontSizeScaleKeyForTemplate(
      preset?.font_size_scale_key ?? DEFAULT_TYPOGRAPHY_PRESET.font_size_scale_key,
      templateKey
    ),
    typography_roles: normalizeTypographyRoleSettings(preset?.typography_roles, templateKey),
  };
}

function normalizeKoreanFontKey(value: unknown): KoreanFontKey | null {
  if (isKoreanFontValue(value)) return value;
  if (typeof value === "string") return LEGACY_KOREAN_FONT_KEY_MAP[value] ?? null;
  return null;
}

function normalizeEnglishFontKey(value: unknown): EnglishFontKey | null {
  if (isEnglishFontValue(value)) return value;
  if (typeof value === "string") return LEGACY_ENGLISH_FONT_KEY_MAP[value] ?? null;
  return null;
}

function normalizeTypographyRoleSize(value: unknown): TypographyRoleSizeKey {
  if (typeof value !== "string") return "inherit";
  const normalized = value.trim().toLowerCase();
  return typographyRoleSizeKeys.has(normalized as TypographyRoleSizeKey) ? (normalized as TypographyRoleSizeKey) : "inherit";
}

function normalizeTypographyRoleWeight(value: unknown): TypographyRoleWeightKey {
  if (typeof value !== "string") return "inherit";
  const normalized = value.trim().toLowerCase();
  return typographyRoleWeightKeys.has(normalized as TypographyRoleWeightKey) ? (normalized as TypographyRoleWeightKey) : "inherit";
}

function normalizeTypographyRoleKoreanFontKey(value: unknown): KoreanFontKey | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  if (!normalized || normalized === "inherit") return null;
  return isKoreanFontValue(normalized) ? normalized : null;
}

function normalizeTypographyRoleEnglishFontKey(value: unknown, templateKey?: string | null): EnglishFontKey | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  if (!normalized || normalized === "inherit") return null;
  if (isEnglishFontValue(normalized)) return getSafeEnglishFontValueForTemplate(templateKey, normalized);
  return null;
}

function normalizeTypographyRoleColor(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return /^#[0-9a-fA-F]{6}$/.test(normalized) ? normalized.toUpperCase() : null;
}

export function normalizeTypographyRoleSettings(value: unknown, templateKey?: string | null): TypographyRoleSettings {
  const defaults = createDefaultTypographyRoleSettings();
  const record = getRecord(value);
  if (!record) return defaults;

  TYPOGRAPHY_ROLE_KEYS.forEach((role) => {
    const rawRole = getRecord(record[role]);
    if (!rawRole) return;
    const legacyFontKey = rawRole.font_key ?? rawRole.fontKey;
    defaults[role] = {
      font_ko_key: normalizeTypographyRoleKoreanFontKey(rawRole.font_ko_key ?? rawRole.fontKoKey) ?? normalizeTypographyRoleKoreanFontKey(legacyFontKey),
      font_en_key:
        normalizeTypographyRoleEnglishFontKey(rawRole.font_en_key ?? rawRole.fontEnKey, templateKey) ??
        normalizeTypographyRoleEnglishFontKey(legacyFontKey, templateKey),
      color: normalizeTypographyRoleColor(rawRole.color),
      size: normalizeTypographyRoleSize(rawRole.size),
      weight: normalizeTypographyRoleWeight(rawRole.weight),
    };
  });

  return defaults;
}

/** Common font controls preserve each role's color, size and weight. */
export function withCommonTypographyFonts(settings: TypographyRoleSettings): TypographyRoleSettings {
  return Object.fromEntries(TYPOGRAPHY_ROLE_KEYS.map(role => [role, { ...settings[role], font_ko_key: null, font_en_key: null }])) as TypographyRoleSettings;
}

export function hasCustomTypographyRoleSettings(settings: TypographyRoleSettings): boolean {
  return TYPOGRAPHY_ROLE_KEYS.some((role) => {
    const setting = settings[role];
    return Boolean(setting.font_ko_key) || Boolean(setting.font_en_key) || Boolean(setting.color) || setting.size !== "inherit" || setting.weight !== "inherit";
  });
}

export function normalizeTypographySettings(value: unknown): Partial<TypographySettings> | null {
  const record = getRecord(value);
  if (!record) return null;

  const settings: Partial<TypographySettings> = {};

  const koreanFontKey = normalizeKoreanFontKey(record.korean_font_key);
  const englishFontKey = normalizeEnglishFontKey(record.english_font_key);
  if (koreanFontKey) settings.korean_font_key = koreanFontKey;
  if (englishFontKey) settings.english_font_key = englishFontKey;
  if ("font_size_scale_key" in record) settings.font_size_scale_key = normalizeFontSizeScaleKey(record.font_size_scale_key);
  if ("typography_roles" in record) settings.typography_roles = normalizeTypographyRoleSettings(record.typography_roles);
  if ("typographyRoles" in record) settings.typography_roles = normalizeTypographyRoleSettings(record.typographyRoles);

  return Object.keys(settings).length > 0 ? settings : null;
}

export function getCustomTypographySettings(settings: unknown, pageSettings?: unknown): Partial<TypographySettings> | null {
  const settingsRecord = getRecord(settings);
  const pageSettingsRecord = getRecord(pageSettings);
  const designRecord = getRecord(pageSettingsRecord?.design);
  const designKoreanFont = getCustomKoreanFontValue(pageSettings);
  const designEnglishFont = getCustomEnglishFontValue(pageSettings);
  const designFontSizeScale =
    designRecord && "fontSizeScale" in designRecord
      ? normalizeFontSizeScaleKey(designRecord.fontSizeScale)
      : designRecord && "font_size_scale_key" in designRecord
        ? normalizeFontSizeScaleKey(designRecord.font_size_scale_key)
        : null;
  const legacyTypography = normalizeTypographySettings(settingsRecord?.typography) ?? normalizeTypographySettings(pageSettingsRecord?.typography);
  const designTypographyRoles = designRecord
    ? normalizeTypographyRoleSettings(designRecord.typographyRoles ?? designRecord.typography_roles)
    : null;
  const mergedSettings = {
    ...(legacyTypography ?? {}),
    ...(designKoreanFont ? { korean_font_key: designKoreanFont } : {}),
    ...(designEnglishFont ? { english_font_key: designEnglishFont } : {}),
    ...(designFontSizeScale ? { font_size_scale_key: designFontSizeScale } : {}),
    ...(designTypographyRoles && hasCustomTypographyRoleSettings(designTypographyRoles) ? { typography_roles: designTypographyRoles } : {}),
  } satisfies Partial<TypographySettings>;

  if (designRecord?.commonFonts === true) {
    mergedSettings.typography_roles = withCommonTypographyFonts(mergedSettings.typography_roles ?? createDefaultTypographyRoleSettings());
  }
  return Object.keys(mergedSettings).length > 0 ? mergedSettings : null;
}

export function mergeTypographySettings(templateKey?: string | null, customTypography?: unknown): TypographySettings {
  const defaults = getDefaultTypographyPreset(templateKey);
  const custom = normalizeTypographySettings(customTypography);

  return {
    korean_font_key: custom?.korean_font_key ?? defaults.korean_font_key,
    english_font_key: getSafeEnglishFontValueForTemplate(templateKey, custom?.english_font_key ?? defaults.english_font_key),
    font_size_scale_key: normalizeFontSizeScaleKeyForTemplate(custom?.font_size_scale_key ?? defaults.font_size_scale_key, templateKey),
    typography_roles: normalizeTypographyRoleSettings(custom?.typography_roles ?? defaults.typography_roles, templateKey),
  };
}

export function getFontSizeScaleOptionsForTemplate(templateKey?: string | null) {
  return isDisplayTypographyTemplate(templateKey) ? DISPLAY_FONT_SIZE_SCALE_OPTIONS : FONT_SIZE_SCALE_OPTIONS;
}

export function getFontSizeMultiplier(scaleKey: FontSizeScaleKey, templateKey?: string | null) {
  const normalized = normalizeFontSizeScaleKeyForTemplate(scaleKey, templateKey);
  return getFontSizeScaleOptionsForTemplate(templateKey).find((option) => option.key === normalized)?.scale ?? 1;
}

export function getKoreanFontFamily(fontKey: KoreanFontKey) {
  return getKoreanFontOption(fontKey)?.fontFamily ?? getDefaultKoreanFontForTemplate().fontFamily;
}

export function getKoreanFontLoadAssets(fontKey: KoreanFontKey): FontLoadAssets {
  return getFontLoadAssets(getKoreanFontOption(fontKey) ?? getDefaultKoreanFontForTemplate());
}

export function getEnglishFontFamily(fontKey: EnglishFontKey) {
  return getEnglishFontOption(fontKey)?.fontFamily ?? getDefaultEnglishFontForTemplate().fontFamily;
}

/** Extra fonts a Chinese or Japanese menu needs for the common and per-role Korean fonts. */
export function getHanFontLoadAssets(settings: TypographySettings, locale: string | null | undefined): FontLoadAssets[] {
  const keys = [settings.korean_font_key, ...TYPOGRAPHY_ROLE_KEYS.map((role) => settings.typography_roles[role].font_ko_key)];
  return keys.flatMap((key) => (key ? getHanFontOption(locale, key)?.assets ?? [] : []));
}

export function getEnglishFontLoadAssets(fontKey: EnglishFontKey): FontLoadAssets {
  return getFontLoadAssets(getEnglishFontOption(fontKey) ?? getDefaultEnglishFontForTemplate());
}

function getTypographyRoleSizeMultiplier(sizeKey: TypographyRoleSizeKey) {
  return TYPOGRAPHY_ROLE_SIZE_OPTIONS.find((option) => option.key === sizeKey)?.scale ?? 1;
}

function getTypographyRoleWeightValue(weightKey: TypographyRoleWeightKey) {
  return TYPOGRAPHY_ROLE_WEIGHT_OPTIONS.find((option) => option.key === weightKey)?.value ?? null;
}

export function getTypographyRoleFontLoadAssets(settings: TypographyRoleSettings): FontLoadAssets[] {
  const assets = new Map<string, FontLoadAssets>();
  TYPOGRAPHY_ROLE_KEYS.forEach((role) => {
    const { font_ko_key: koreanFontKey, font_en_key: englishFontKey } = settings[role];
    if (koreanFontKey) {
      const koreanAsset = getFontLoadAssets(getKoreanFontOption(koreanFontKey) ?? getDefaultKoreanFontForTemplate());
      assets.set(koreanAsset.key, koreanAsset);
    }
    if (englishFontKey) {
      const englishAsset = getFontLoadAssets(getEnglishFontOption(englishFontKey) ?? getDefaultEnglishFontForTemplate());
      assets.set(englishAsset.key, englishAsset);
    }
  });
  return [...assets.values()];
}

/** Pass `locale` to draw Chinese and Japanese text with a complete font (see getHanFontOption). */
export function getTypographyCssVariables(settings: TypographySettings, templateKey?: string | null, locale?: string | null): CSSProperties {
  const koreanFamily = (fontKey: KoreanFontKey) => [getHanFontOption(locale, fontKey)?.family, getKoreanFontFamily(fontKey)].filter(Boolean).join(", ");
  const timeSaleFont = getBasicTimeSaleFont(settings.korean_font_key);
  const cssVariables: Record<string, string> = {
    "--menu-font-ko": koreanFamily(settings.korean_font_key),
    "--menu-font-en": getEnglishFontFamily(settings.english_font_key),
    "--menu-font-size-scale": String(getFontSizeMultiplier(settings.font_size_scale_key, templateKey)),
    "--menu-time-sale-font-weight": String(timeSaleFont.weight),
    "--menu-time-sale-font-family": timeSaleFont.family,
  };

  // Notices always use Pretendard and time-sale copy has its own heavy face, so both take the menu's complete font too.
  const hanFont = getHanFontOption(locale, settings.korean_font_key);
  if (hanFont) {
    cssVariables["--menu-font-han"] = hanFont.family;
    cssVariables["--menu-time-sale-font-family"] = `${hanFont.family}, ${timeSaleFont.family}`;
  }

  TYPOGRAPHY_ROLE_KEYS.forEach((role) => {
    const setting = settings.typography_roles[role];
    const cssRoleKey = role.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
    const effectiveEnglishFontKey = setting.font_en_key ?? settings.english_font_key;
    const fontOpticalScale = role === "brand" || role === "category"
      ? getEnglishFontOpticalSizeScale(effectiveEnglishFontKey, role)
      : 1;
    cssVariables[`--menu-role-${cssRoleKey}-size-scale`] = usesCafeARoleTypographyPolicy(templateKey)
      ? String(fontOpticalScale)
      : String(getTypographyRoleSizeMultiplier(setting.size) * fontOpticalScale);
    if (setting.font_ko_key) cssVariables[`--menu-role-${cssRoleKey}-font-ko`] = koreanFamily(setting.font_ko_key);
    if (setting.font_en_key) cssVariables[`--menu-role-${cssRoleKey}-font-en`] = getEnglishFontFamily(setting.font_en_key);
    cssVariables[`--menu-role-${cssRoleKey}-font-family`] =
      `var(--menu-role-${cssRoleKey}-font-en, var(--menu-font-en)), var(--menu-role-${cssRoleKey}-font-ko, var(--menu-font-ko)), system-ui, sans-serif`;
    if (setting.color) cssVariables[`--menu-role-${cssRoleKey}-color`] = setting.color;
    const weightValue = usesCafeARoleTypographyPolicy(templateKey) ? null : getTypographyRoleWeightValue(setting.weight);
    if (weightValue) cssVariables[`--menu-role-${cssRoleKey}-font-weight`] = weightValue;
  });

  return cssVariables as CSSProperties;
}

/** Font-family metric correction shared by every template using the font. */
export function getEnglishFontOpticalSizeScale(
  fontKey?: string | null,
  role: "brand" | "category" = "category",
) {
  if (fontKey !== "darumadrop-one") return 1;
  // Darumadrop One's painted uppercase body is short inside its nominal line
  // box. Keep the mobile short-brand result within the 72px visual ceiling,
  // while category headings need a little more compensation at 26px.
  return role === "brand" ? 1.1 : 1.18;
}

/** Scope custom text colors explicitly; absent settings retain every native palette. */
export function getTypographyCustomColorRoles(settings: TypographySettings): string | undefined {
  return (["itemName", "supporting", "price"] as const).filter(role => settings.typography_roles[role].color).join(" ") || undefined;
}

/** Distinguish explicit title edits from a skin's default contrast palette. */
export function getTypographyTitleColorOverrides(templateKey: string, pageSettings: unknown) {
  const roles = getCustomTypographySettings({},pageSettings)?.typography_roles;
  const native = getDefaultTypographyPreset(templateKey).typography_roles;
  const previewTargets = getRecord(getRecord(pageSettings)?.design)?.previewTitleColorRoles;
  const colors: Partial<Record<"brand" | "category",string>> = {};
  for (const role of ["brand","category"] as const) {
    const color = roles?.[role]?.color;
    if (color && (Array.isArray(previewTargets) ? previewTargets.includes(role) : color.toUpperCase() !== native[role].color?.toUpperCase())) colors[role] = color;
  }
  return colors;
}

export function getCafeATypographyRolePayload(roleSettings: TypographyRoleSettings) {
  const payload = TYPOGRAPHY_ROLE_KEYS.reduce((roles, role) => {
    const setting = roleSettings[role];
    const rolePayload: Record<string, string> = {};

    if (setting.font_ko_key) {
      rolePayload.font_ko_key = setting.font_ko_key;
    }

    if (setting.font_en_key) {
      rolePayload.font_en_key = setting.font_en_key;
    }

    if (setting.color) {
      rolePayload.color = setting.color;
    }

    if (Object.keys(rolePayload).length > 0) {
      roles[role] = rolePayload;
    }

    return roles;
  }, {} as Record<string, Record<string, string>>);

  return Object.keys(payload).length > 0 ? payload : null;
}
