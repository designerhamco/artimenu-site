import { getDiningNativeColors } from "./aube-table";
import { getDefaultDesignReview } from "./menu-design-policy";
import { isAubeTableTemplate } from "./aube-table";
import { readPreviewChipColors, resolvePreviewChipColors } from "./menu-preview-chip-colors";
import { getReadableTextColorForTimeSaleBadge } from "./menu-time-sales";
import { resolvedMenuTextColors } from "./menu-text-colors";
import { BADGE_STYLE_KEYS, getCustomBadgeStyles, mergeBadgeStyles, type BadgeStyleKey, type BadgeStyles } from "./template-badge-styles";
import { getMenuDesignBackgrounds, normalizeBackgroundColor } from "./template-background-colors";
import { getCustomTypographySettings, mergeTypographySettings } from "./template-typography-presets";

/** 텍스트칩 색 (2026-12-29): 칩 종류별 색은 메뉴판 구성의 배지에서만 저장한다.
 * 예전 디자인 편집이 남긴 공통 색(design.chipColors)은 처음 칩 색을 바꿀 때 칩 종류별 색으로 옮긴다. */
type Row = Record<string, unknown>;
const record = (value: unknown): Row => value && typeof value === "object" && !Array.isArray(value) ? { ...value as Row } : {};
const GENERAL = ["generalBackground", "generalText", "generalBorder"] as const;
const SALE = ["saleBackground", "saleText"] as const;

/** Dining chips are outlined; every colour is optional and a missing one keeps the template look. */
export type DiningChipStyle = { background_color?: string; text_color?: string; border_color?: string };
export type DiningChipStyles = Partial<Record<BadgeStyleKey, DiningChipStyle>>;
export type BadgeStyleDraft = { styleKey: BadgeStyleKey; backgroundColor?: string; textColor: string; borderColor?: string };

const savedChips = (pageSettings: unknown) => readPreviewChipColors(record(record(pageSettings).design).chipColors);
const definedOnly = <T extends Row>(value: T) => Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as T;

/** Dining entries carry `outline: true`; the filled badge_styles of a standard design are not Dining choices. */
export function readDiningChipStyles(settings: unknown): DiningChipStyles {
  const source = record(record(settings).badge_styles);
  return Object.fromEntries(BADGE_STYLE_KEYS.flatMap(key => {
    const entry = record(source[key]);
    if (entry.outline !== true) return [];
    const style = definedOnly({
      background_color: normalizeBackgroundColor(entry.background_color) ?? undefined,
      text_color: normalizeBackgroundColor(entry.text_color) ?? undefined,
      border_color: normalizeBackgroundColor(entry.border_color) ?? undefined,
    });
    return Object.keys(style).length ? [[key, style]] : [];
  }));
}

/** Same rule as the scope CSS: a background picks readable text and borders itself. */
export function resolveDiningChipStyle(style: DiningChipStyle): DiningChipStyle {
  const { background_color: background, text_color: text, border_color: border } = style;
  return definedOnly({
    background_color: background,
    text_color: text ?? (background ? getReadableTextColorForTimeSaleBadge(background) : undefined),
    border_color: border ?? background,
  });
}

function generalDiningStyle(pageSettings: unknown): DiningChipStyle {
  const chips = savedChips(pageSettings);
  return definedOnly({ background_color: chips.generalBackground, text_color: chips.generalText, border_color: chips.generalBorder });
}

/** What each chip kind looks like now, for the editor (Basic and Display). */
export function resolveSavedBadgeStyles(templateKey: string | null | undefined, settings: unknown, pageSettings: unknown): BadgeStyles {
  const styles = mergeBadgeStyles(templateKey, getCustomBadgeStyles(settings, pageSettings));
  const chips = resolvePreviewChipColors(savedChips(pageSettings));
  return Object.fromEntries(BADGE_STYLE_KEYS.map(key => [key, {
    background_color: chips.generalBackground ?? styles[key].background_color,
    text_color: chips.generalText ?? styles[key].text_color,
  }])) as BadgeStyles;
}

export type DiningChipEditorColors = { page: string; ink: string; styles: DiningChipStyles };
/** Dining: the saved choices per kind plus the page colour and ink the template chip uses. */
export function getDiningChipEditorColors(templateKey: string, settings: unknown, pageSettings: unknown): DiningChipEditorColors {
  const designId = record(settings).menu_design_id;
  const neutral = Boolean(getDefaultDesignReview(typeof designId === "string" ? designId : undefined, templateKey));
  const native = getDiningNativeColors(templateKey);
  const typography = mergeTypographySettings(templateKey, getCustomTypographySettings(settings, pageSettings));
  const general = generalDiningStyle(pageSettings), saved = readDiningChipStyles(settings);
  return {
    page: getMenuDesignBackgrounds(templateKey, pageSettings).page ?? (neutral ? "#FFFFFF" : native.page),
    ink: resolvedMenuTextColors(pageSettings, true).supporting ?? typography.typography_roles.supporting.color ?? (neutral ? "#606561" : native.chipInk),
    styles: Object.fromEntries(BADGE_STYLE_KEYS.flatMap(key => {
      const style = { ...saved[key], ...general };
      return Object.keys(style).length ? [[key, style]] : [];
    })),
  };
}

/** The template's quiet border: the text colour at 40% on the page. */
export function diningChipBorder(text: string, page: string) {
  const channel = (color: string, index: number) => parseInt(color.slice(1 + index * 2, 3 + index * 2), 16);
  return `#${[0, 1, 2].map(index => Math.round(channel(text, index) * .4 + channel(page, index) * .6).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

function withoutChips(pageSettings: unknown, keys: readonly string[]) {
  const page = record(pageSettings), design = record(page.design), chips = record(design.chipColors);
  keys.forEach(key => delete chips[key]);
  if (Object.keys(chips).length) design.chipColors = chips; else delete design.chipColors;
  return { ...page, design };
}

/** Save chosen kinds. A colour that covered every kind first becomes each kind's own colour, so only the chosen kinds change. */
export function saveBadgeStyleDrafts({ templateKey, settings, pageSettings, drafts }: { templateKey: string; settings: unknown; pageSettings: unknown; drafts: BadgeStyleDraft[] }): { settings: Row; pageSettings: Row; pageChanged: boolean } {
  const nextSettings = record(settings), styles = record(nextSettings.badge_styles);
  if (!drafts.length) return { settings: nextSettings, pageSettings: record(pageSettings), pageChanged: false };
  const dining = isAubeTableTemplate(templateKey);
  const chips = savedChips(pageSettings);
  const covered = GENERAL.some(key => chips[key] !== undefined);
  if (covered && dining) {
    const saved = readDiningChipStyles(settings), general = generalDiningStyle(pageSettings);
    BADGE_STYLE_KEYS.forEach(key => { styles[key] = { ...saved[key], ...general, outline: true }; });
  } else if (covered) {
    Object.assign(styles, resolveSavedBadgeStyles(templateKey, settings, pageSettings));
  }
  drafts.forEach(draft => {
    styles[draft.styleKey] = dining
      ? { ...(draft.backgroundColor ? { background_color: draft.backgroundColor.toUpperCase() } : {}), text_color: draft.textColor.toUpperCase(), ...(draft.borderColor ? { border_color: draft.borderColor.toUpperCase() } : {}), outline: true }
      : { background_color: (draft.backgroundColor ?? "").toUpperCase(), text_color: draft.textColor.toUpperCase() };
  });
  nextSettings.badge_styles = styles;
  return { settings: nextSettings, pageSettings: covered ? withoutChips(pageSettings, GENERAL) : record(pageSettings), pageChanged: covered };
}

/** A sale colour that covered every sale (old design editor or a starter). */
export function readSharedSaleChip(pageSettings: unknown): { background?: string; text?: string } {
  const chips = resolvePreviewChipColors(savedChips(pageSettings));
  return definedOnly({ background: chips.saleBackground, text: chips.saleText });
}

type SaleChip = { background?: string; text?: string };
/** Colours a new sale starts with: the menu's own sale chips (switched-on ones first, the most used colour), then the template's sample sale. */
export function pickNewSaleChip({ shared, sales, sampleBackground }: { shared: SaleChip; sales: { enabled: boolean; badgeBackgroundColor: string; badgeTextColor?: string }[]; sampleBackground?: string }): SaleChip {
  if (shared.background) return shared;
  const on = sales.filter(sale => sale.enabled), counts = new Map<string, { chip: SaleChip; count: number }>();
  (on.length ? on : sales).forEach(({ badgeBackgroundColor: background, badgeTextColor: text }) => {
    if (!background) return;
    const key = `${background}/${text ?? ""}`.toUpperCase(), entry = counts.get(key);
    counts.set(key, { chip: { background, text }, count: (entry?.count ?? 0) + 1 });
  });
  const used = [...counts.values()].reduce<{ chip: SaleChip; count: number } | null>((best, entry) => !best || entry.count > best.count ? entry : best, null);
  return definedOnly({ ...(used?.chip ?? { background: sampleBackground }), ...definedOnly({ text: shared.text }) });
}

/** Sale row settings with the colours the shared sale colour was showing. */
export function withSharedSaleChip(saleSettings: unknown, shared: { background?: string; text?: string }): Row {
  return { ...record(saleSettings), ...(shared.background ? { badge_background_color: shared.background } : {}), ...(shared.text ? { badge_text_color: shared.text } : {}) };
}

export const withoutSharedSaleChip = (pageSettings: unknown) => withoutChips(pageSettings, SALE);
