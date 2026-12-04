import { normalizeMenuAppearance, readMenuAppearance } from "./menu-appearance";
import { menuSurfaceRecord, readMenuSurfaceSettings, withMenuSurfaceSettings } from "./menu-design-surfaces";
import { readPreviewDesign } from "./menu-preview-design";
import { readPreviewChipColors } from "./menu-preview-chip-colors";
import { resolvedMenuTextColors } from "./menu-text-colors";
import { getSafeEnglishFontValueForTemplate } from "./font-options";
import { supportsMenuDecorations } from "./menu-decorations";
import { isAubeTableTemplate } from "./aube-table";

/** Use the same settings for the editable preview and its final save. */
export function applyBasicEditorPreviewDesign(pageSettings: unknown, settings: unknown, templateKey: string, raw: unknown, album: boolean) {
  const draft = readPreviewDesign(raw);
  let page = menuSurfaceRecord(pageSettings);
  if (templateKey === "display_menu_a") {
    // Display design editor (2026-12-03): the same saved keys as the old Display 디자인 form
    // (design.koreanFont / englishFont / fontSizeScale). Display owns its palette, so colours are not editable.
    const design = menuSurfaceRecord(page.design);
    if (draft.fontFamily?.ko) design.koreanFont = draft.fontFamily.ko;
    if (draft.fontFamily?.en) design.englishFont = getSafeEnglishFontValueForTemplate(templateKey, draft.fontFamily.en);
    if (draft.fontSizeScale) design.fontSizeScale = draft.fontSizeScale;
    return Object.keys(design).length ? { ...page, design } : page;
  }
  const dining = isAubeTableTemplate(templateKey);
  if (dining && (draft.pageBackground || draft.coverBackground || draft.sidebarBackground || draft.sidebarActive || draft.sidebarText || draft.coverDescriptionColor)) {
    // Dining design editor (2026-12-03): the same surface keys as the old Dining 디자인 form.
    const saved = readMenuSurfaceSettings(page);
    page = withMenuSurfaceSettings(page, settings, templateKey, {
      ...saved,
      ...(draft.pageBackground && { pageBackground: draft.pageBackground }),
      ...(draft.coverBackground && { coverBackground: draft.coverBackground }),
      ...(draft.sidebarBackground && { sidebarBackground: draft.sidebarBackground }),
      ...(draft.sidebarActive && { sidebarActive: draft.sidebarActive }),
      ...(draft.sidebarText && { sidebarText: draft.sidebarText }),
      ...(draft.coverDescriptionColor && { coverDescriptionColor: draft.coverDescriptionColor }),
    });
  }
  // 커버 배경색 진하기 moved here from the 커버 페이지 tab; same key as before.
  if (dining && draft.coverBackgroundOpacity !== undefined) page = { ...page, multi_page_cover_background_opacity: draft.coverBackgroundOpacity };
  if (!dining && (draft.pageBackground || draft.auxiliaryBackground || draft.representativeAlignment)) {
    page = withMenuSurfaceSettings(page, settings, templateKey, {
      ...readMenuSurfaceSettings(page),
      ...(draft.pageBackground && { pageBackground: draft.pageBackground }),
      ...(draft.auxiliaryBackground && { auxiliaryBackground: draft.auxiliaryBackground }),
      ...(draft.representativeAlignment && { representativeAlignment: draft.representativeAlignment }),
    });
  }

  const design = menuSurfaceRecord(page.design);
  if (draft.decorations && supportsMenuDecorations(templateKey)) design.decorations = draft.decorations;
  if (draft.fontFamily) {
    design.commonFonts = true;
    if (draft.fontFamily.ko) design.koreanFont = draft.fontFamily.ko;
    if (draft.fontFamily.en) design.englishFont = getSafeEnglishFontValueForTemplate(templateKey, draft.fontFamily.en);
  }
  if (draft.textColors) {
    design.textColors = { ...resolvedMenuTextColors(page, dining), ...draft.textColors };
    design.textColorGroupsVersion = 2;
    if (dining) {
      // Same independent Dining groups as the preview (version 3): obsolete sectionDescription is dropped.
      design.diningTextColorGroupsVersion = 3;
      const colors = design.textColors as Record<string, unknown>;
      delete colors.sectionDescription;
      if (!draft.textColors.supporting) delete colors.supporting;
      if (!draft.textColors.price) delete colors.price;
    }
  }
  if (draft.chipColors) {
    // Dining 텍스트칩 (2026-12-04) has no time-sale chip: only the general background, border and text colours are stored.
    const next = { ...readPreviewChipColors(design.chipColors), ...draft.chipColors };
    if (dining) { delete next.saleBackground; delete next.saleText; } else delete next.generalBorder;
    design.chipColors = next;
  }
  if (draft.imageRadii || draft.chipShape || (album && draft.albumImageRatio)) {
    const saved = readMenuAppearance(page);
    design.appearance = normalizeMenuAppearance({
      imageRadii: { ...saved.imageRadii, ...draft.imageRadii },
      chipShape: draft.chipShape ?? saved.chipShape,
      albumImageRatio: album ? draft.albumImageRatio ?? saved.albumImageRatio : saved.albumImageRatio,
    });
  }
  return Object.keys(design).length ? { ...page, design } : page;
}
