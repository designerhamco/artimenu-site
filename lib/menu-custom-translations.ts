import type { SupportedLocale } from "./locales";
import { translateMenuText } from "./menu-ui-copy";
import { translateOrderOption } from "./order-option-copy";

/**
 * Translations of the short names an owner makes up: order option groups and choices, price columns (HOT / 레귤러)
 * and call items. Kept in `menu_sites.settings.custom_translations` by the exact Korean name, so a name used on
 * many menus is translated once (2026-12-29). A name without its own translation uses the built-in dictionary.
 */
export const CUSTOM_TRANSLATIONS_KEY = "custom_translations";
export const CUSTOM_TRANSLATION_MAX_LENGTH = 60;
export const CUSTOM_TRANSLATION_KINDS = ["option", "priceColumn", "callItem"] as const;
export type CustomTranslationKind = (typeof CUSTOM_TRANSLATION_KINDS)[number];
export type CustomTranslationLocale = Exclude<SupportedLocale, "ko">;
export type CustomTranslationTexts = Partial<Record<CustomTranslationLocale, string>>;
type CustomTranslations = Record<CustomTranslationKind, Map<string, CustomTranslationTexts>>;

const LOCALES: readonly CustomTranslationLocale[] = ["en", "zh", "ja"];

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function readCustomTranslations(settings: unknown): CustomTranslations {
  const saved = record(record(settings)[CUSTOM_TRANSLATIONS_KEY]);
  const read = (kind: CustomTranslationKind) => new Map(Object.entries(record(saved[kind])).flatMap(([name, value]) => {
    const texts = record(value);
    const clean: CustomTranslationTexts = {};
    for (const locale of LOCALES) {
      const text = texts[locale];
      if (typeof text === "string" && text.trim()) clean[locale] = text.trim();
    }
    return Object.keys(clean).length > 0 ? [[name, clean] as const] : [];
  }));
  return { option: read("option"), priceColumn: read("priceColumn"), callItem: read("callItem") };
}

function write(settings: unknown, translations: CustomTranslations): Record<string, unknown> {
  return {
    ...record(settings),
    [CUSTOM_TRANSLATIONS_KEY]: Object.fromEntries(CUSTOM_TRANSLATION_KINDS.map(kind => [kind, Object.fromEntries(translations[kind])])),
  };
}

/** What customers see for a name without its own translation, or "" when the dictionary does not know it. */
export function getBuiltInTranslation(kind: CustomTranslationKind, name: string, locale: CustomTranslationLocale): string {
  const text = kind === "option" ? translateOrderOption(name, locale) : translateMenuText(name, locale);
  return text === name ? "" : text;
}

/** The owner's names of one kind in one language, ready to hand to a customer screen. */
export function getCustomCopy(settings: unknown, kinds: readonly CustomTranslationKind[], locale: SupportedLocale | undefined): Record<string, string> {
  if (!locale || locale === "ko") return {};
  const saved = readCustomTranslations(settings);
  // Written last to first, so the kind listed first keeps a name two kinds share.
  return Object.fromEntries([...kinds].reverse().flatMap(kind => [...saved[kind]].flatMap(([name, texts]) => {
    const text = texts[locale];
    return text ? [[name, text] as const] : [];
  })));
}

export function translateCustomName(name: string, copy: Record<string, string> | undefined): string | undefined {
  return copy && Object.hasOwn(copy, name) ? copy[name] : undefined;
}

/** Saves the edited names; a text equal to the built-in one, or an empty one, is not stored. */
export function withCustomTranslations(
  settings: unknown,
  edits: readonly { kind: CustomTranslationKind; name: string; translations: CustomTranslationTexts }[],
): Record<string, unknown> {
  const saved = readCustomTranslations(settings);
  for (const { kind, name, translations } of edits) {
    const texts: CustomTranslationTexts = {};
    for (const locale of LOCALES) {
      const text = translations[locale]?.trim();
      if (text && text !== getBuiltInTranslation(kind, name, locale)) texts[locale] = text;
    }
    if (Object.keys(texts).length > 0) saved[kind].set(name, texts);
    else saved[kind].delete(name);
  }
  return write(settings, saved);
}

/** 메뉴 가져오기: option and price column names come with the menus; the target's call items are its own. */
export function copyCustomTranslations(target: unknown, source: unknown): Record<string, unknown> {
  const next = readCustomTranslations(target), from = readCustomTranslations(source);
  for (const kind of ["option", "priceColumn"] as const) for (const [name, texts] of from[kind]) next[kind].set(name, texts);
  return write(target, next);
}
