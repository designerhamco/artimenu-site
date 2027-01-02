import { getDisplayTemplateLook, type DisplayTemplateLook } from "./display-template-keys";
import { normalizeMenuAppearance, readMenuAppearance } from "./menu-appearance";
import { getSafeEnglishFontValueForTemplate } from "./font-options";
import { normalizeMenuDecorations, type MenuDecorations, type MenuDecorationLine, type MenuLineDecoration } from "./menu-decorations";
import { mergePreviewChipColors, readPreviewChipColors } from "./menu-preview-chip-colors";
import type { PreviewDesign } from "./menu-preview-design";
import { normalizeMenuTextColors, type MenuTextColorGroup, type MenuTextColors } from "./menu-text-colors";
import { normalizeBackgroundColor } from "./template-background-colors";

export const DISPLAY_MENU_TEMPLATE_KEY = "display_menu_a";
export { isDisplayMenuTemplate } from "./display-template-keys";

/** 썸머블루의 원래 색. 고른 색이 없으면 언제나 이 값으로 보인다. */
export const DISPLAY_NATIVE_COLORS = getDisplayTemplateLook(DISPLAY_MENU_TEMPLATE_KEY).colors;
/** 기본 디자인(리스트형·앨범형)의 색: 흰 배경과 검정 글자. */
export const DISPLAY_STANDARD_COLORS = { page: "#FFFFFF", category: "#191C1B", product: "#191C1B", price: "#191C1B", supporting: "#606561" } as const;
export const getDisplayNativeColors = (templateKey: string | null | undefined, standard: boolean): DisplayTemplateLook["colors"] => standard ? DISPLAY_STANDARD_COLORS : getDisplayTemplateLook(templateKey).colors;

/** 저장한 장식 위에 템플릿이 처음부터 그리는 선을 채운다. 사장님이 고른 값이 언제나 먼저다. */
export function withNativeDisplayLines(decorations: MenuDecorations, templateKey: string | null | undefined, standard: boolean): MenuDecorations {
  if (standard) return decorations;
  const { lines } = getDisplayTemplateLook(templateKey);
  return {
    ...decorations,
    categoryUnderline: { visible: Boolean(lines.categoryUnderline), ...decorations.categoryUnderline },
    ...(lines.columnDivider ? { columnDivider: { visible: true, width: lines.columnDivider, ...decorations.columnDivider } } : {}),
  };
}
/** 디자인 편집이 보여 주는 원래 선 두께. */
export const getDisplayNativeStrokes = (templateKey: string | null | undefined, standard: boolean) => {
  const width = standard ? undefined : getDisplayTemplateLook(templateKey).lines.columnDivider;
  return width ? { ...DISPLAY_NATIVE_STROKES, columnDivider: { ...DISPLAY_NATIVE_STROKES.columnDivider, width } } : DISPLAY_NATIVE_STROKES;
};
export const DISPLAY_TEXT_COLOR_GROUPS = ["category", "product", "price", "supporting"] as const satisfies readonly MenuTextColorGroup[];
/** 스타터의 일반 텍스트칩은 한 색(연한 민트)이고 할인 칩은 저마다의 색(진한 파랑)을 쓴다 (2026-12-29). */
export const DISPLAY_STARTER_CHIP_COLORS = { generalBackground: "#B8F1EA", generalText: "#064E52" } as const;
/** 1080p 기준 두께. 화면이 커지면 같은 비율로 굵어진다. */
export const DISPLAY_NATIVE_STROKES = {
  categoryUnderline: { width: 2, style: "solid" },
  columnDivider: { width: 2, style: "solid" },
  priceLeader: { width: 2, style: "dotted" },
} as const satisfies Partial<Record<MenuDecorationLine, Required<Pick<MenuLineDecoration, "width" | "style">>>>;

const record = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};

export type DisplayMenuDesign = { pageBackground?: string; textColors: MenuTextColors; decorations: MenuDecorations };

/** 예전 디스플레이 디자인 폼이 남긴 (화면에 쓰이지 않던) 색은 읽지 않는다. 새 편집기로 저장한 값에만 버전이 있다. */
export function readDisplayMenuDesign(pageSettings: unknown): DisplayMenuDesign {
  const design = record(record(pageSettings).design);
  if (design.displayDesignVersion !== 1) return { textColors: {}, decorations: {} };
  const colors = normalizeMenuTextColors(design.textColors);
  const decorations = normalizeMenuDecorations(design.decorations);
  return {
    pageBackground: normalizeBackgroundColor(design.backgroundColor) ?? undefined,
    textColors: Object.fromEntries(DISPLAY_TEXT_COLOR_GROUPS.flatMap(group => colors[group] ? [[group, colors[group]]] : [])),
    decorations: {
      ...(decorations.categoryUnderline ? { categoryUnderline: decorations.categoryUnderline } : {}),
      ...(decorations.columnDivider ? { columnDivider: decorations.columnDivider } : {}),
      ...(decorations.priceLeader ? { priceLeader: decorations.priceLeader } : {}),
    },
  };
}

/** 미리보기와 최종 저장이 함께 쓰는 한 가지 규칙. 디스플레이에 없는 항목(정렬·보조 배경 등)은 버린다. */
export function applyDisplayDesignDraft(pageSettings: unknown, draft: PreviewDesign): Record<string, unknown> {
  const page = { ...record(pageSettings) }, design = { ...record(page.design) };
  if (draft.fontFamily?.ko) design.koreanFont = draft.fontFamily.ko;
  if (draft.fontFamily?.en) design.englishFont = getSafeEnglishFontValueForTemplate(DISPLAY_MENU_TEMPLATE_KEY, draft.fontFamily.en);
  if (draft.fontSizeScale) design.fontSizeScale = draft.fontSizeScale;
  if (draft.pageBackground || draft.textColors || draft.decorations) {
    const saved = readDisplayMenuDesign(page);
    const textColors = { ...saved.textColors, ...draft.textColors };
    const next = readDisplayMenuDesign({ design: { displayDesignVersion: 1, backgroundColor: draft.pageBackground ?? saved.pageBackground, textColors, decorations: draft.decorations ?? saved.decorations } });
    for (const key of ["backgroundColor", "textColors", "textColorGroupsVersion", "decorations"]) delete design[key];
    design.displayDesignVersion = 1;
    if (next.pageBackground) design.backgroundColor = next.pageBackground;
    if (Object.keys(next.textColors).length) Object.assign(design, { textColors: next.textColors, textColorGroupsVersion: 2 });
    if (Object.keys(next.decorations).length) design.decorations = next.decorations;
  }
  if (draft.chipColors) {
    const next = mergePreviewChipColors(readPreviewChipColors(design.chipColors), draft.chipColors);
    delete next.generalBorder;
    design.chipColors = next;
  }
  if (draft.chipShape) design.appearance = normalizeMenuAppearance({ ...readMenuAppearance(page), chipShape: draft.chipShape });
  return Object.keys(design).length ? { ...page, design } : page;
}

/** n px at 1080p, thicker in proportion on larger TVs. */
export const displayStrokeWidth = (width: number) => `max(${width}px, ${Number((width * 0.092593).toFixed(5))}vh)`;

/** 고른 값에 썸머블루 기본값을 채운, 실제로 그릴 선. 끈 선은 undefined. */
export function resolveDisplayStroke(decorations: MenuDecorations, key: keyof typeof DISPLAY_NATIVE_STROKES): { width: string; style: NonNullable<MenuLineDecoration["style"]>; color?: string } | undefined {
  const line = decorations[key], native = DISPLAY_NATIVE_STROKES[key];
  if (!(line?.visible ?? key === "categoryUnderline")) return;
  return { width: displayStrokeWidth(line?.width ?? native.width), style: line?.style ?? native.style, color: line?.color };
}
