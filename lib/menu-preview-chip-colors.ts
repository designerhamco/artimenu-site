import { normalizeBackgroundColor } from "./template-background-colors";
import { getReadableTextColorForTimeSaleBadge } from "./menu-time-sales";

export const PREVIEW_CHIP_COLOR_KEYS = ["generalBackground", "generalText", "generalBorder", "saleBackground", "saleText"] as const;
export type PreviewChipColors = Partial<Record<typeof PREVIEW_CHIP_COLOR_KEYS[number], string>>;
export function readPreviewChipColors(raw: unknown): PreviewChipColors {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
  const result: PreviewChipColors = {};
  for (const key of PREVIEW_CHIP_COLOR_KEYS) {
    const color = normalizeBackgroundColor(source[key]);
    if (color) result[key] = color;
  }
  return result;
}
/** A newly chosen background picks its own readable text (as the options panel shows), not the text saved for the old one. */
export function mergePreviewChipColors(saved: PreviewChipColors, chosen: PreviewChipColors): PreviewChipColors {
  const base = { ...saved };
  if (chosen.generalBackground) { delete base.generalText; delete base.generalBorder; }
  if (chosen.saleBackground) delete base.saleText;
  return { ...base, ...chosen };
}
export function resolvePreviewChipColors(value: PreviewChipColors): PreviewChipColors {
  return { ...value,
    ...(value.generalBackground && !value.generalText ? { generalText: getReadableTextColorForTimeSaleBadge(value.generalBackground) } : {}),
    ...(value.saleBackground && !value.saleText ? { saleText: getReadableTextColorForTimeSaleBadge(value.saleBackground) } : {}),
  };
}
