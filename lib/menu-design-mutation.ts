import { getDefaultDesignReview } from "./menu-design-policy";
import { menuSurfaceRecord, withMenuSurfaceSettings } from "./menu-design-surfaces";
import type { Json } from "./supabase/types";
import { isAubeTableTemplate, getAubeTableDefaultCoverBackgroundColor, getDiningStarterCoverOpacity, normalizeAubeTableCoverBackgroundOpacity } from "./aube-table";
import { getCatalogDesign } from './catalog-designs';
import { getNeutralDesignAppearance } from './neutral-design-appearance';
import { getTemplateStarterLook } from './template-starter-look';
export { getNeutralDesignAppearance };
const record=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?{...value as Record<string,unknown>}:{};
/** The cover tint strength a design's catalog preview shows. */
function defaultCoverOpacity(standard: boolean, templateKey: string) {
  return standard ? 90 : getTemplateStarterLook(templateKey).coverOpacity ?? getDiningStarterCoverOpacity(templateKey);
}
/** Presentation only. Menu items, categories, pages, addresses and subscription
 * fields are deliberately outside this mutation. The caller validates access. */
export function buildMenuDesignMutation(input:{settings:unknown;pageSettings:unknown;templateKey:string;brandColor:string|null;targetId:string}): {settings:Record<string,unknown>;pageSettings:Record<string,unknown>;brandColor:string|null} {
  const design=getCatalogDesign(input.targetId);if(!design)throw new Error('선택한 디자인을 찾을 수 없어요.');
  const settings=record(input.settings),page=record(input.pageSettings),previous=String(settings.menu_design_id??input.templateKey);
  const snapshots=record(settings.menu_design_snapshots);
  snapshots[previous]={design:record(page.design),typography:settings.typography??null,badge_styles:settings.badge_styles??null,brand_color:input.brandColor,...(isAubeTableTemplate(input.templateKey)?{cover_background_color:page.multi_page_cover_background_color,cover_background_opacity:normalizeAubeTableCoverBackgroundOpacity(page.multi_page_cover_background_opacity)}: {})};
  const saved=record(snapshots[design.id]),hasSaved=Object.keys(saved).length>0;
  // First time on a designer template: start with the look of its catalog preview, like a new purchase.
  const starter=!hasSaved&&design.kind==='designer'?getTemplateStarterLook(design.templateKey):null;
  // 커버 배경 진하기 is kept per design too; snapshots from before 2027-01-03 have none and start from the design's own default.
  const coverOpacity=()=>typeof saved.cover_background_opacity==='number'?saved.cover_background_opacity:defaultCoverOpacity(design.kind==='standard',design.templateKey);
  const appearance=hasSaved?{typography:saved.typography,badge_styles:saved.badge_styles}:design.kind==='standard'?getNeutralDesignAppearance():{typography:starter?.typography??null,badge_styles:null};
  return {settings:{...settings,...appearance,menu_design_id:design.id,menu_design_snapshots:snapshots},
    pageSettings:{...page,...(isAubeTableTemplate(design.templateKey)?{multi_page_cover_background_color:hasSaved && typeof saved.cover_background_color === "string"?saved.cover_background_color:design.kind==='standard'?'#FFFFFF':starter?.coverBackground??getAubeTableDefaultCoverBackgroundColor(design.templateKey),multi_page_cover_background_opacity:coverOpacity()}:{}),design:hasSaved?record(saved.design):design.kind==='standard'?{backgroundColor:'#ffffff'}:starter?.design??{}},
    brandColor:hasSaved?(typeof saved.brand_color==='string'?saved.brand_color:null):design.kind==='standard'?'#191c1b':null};
}

/** Reset presentation overrides without mutating the source or touching menu content. */
export function buildMenuDesignReset(templateKey: string, savedSettings: unknown, savedPageSettings: unknown) {
  const settings = menuSurfaceRecord(savedSettings);
  const pageSettings = withMenuSurfaceSettings(savedPageSettings, savedSettings, templateKey, {});
  // Dining 커버 배경색 진하기 belongs to the design editor (2026-12-03): restore the starter value with the colours.
  if (isAubeTableTemplate(templateKey)) {
    const designId = menuSurfaceRecord(savedSettings).menu_design_id;
    pageSettings.multi_page_cover_background_opacity = defaultCoverOpacity(Boolean(getDefaultDesignReview(typeof designId === "string" ? designId : undefined, templateKey)), templateKey);
  }

  delete settings.badge_styles;
  delete settings.typography;
  delete pageSettings.badge_styles;
  delete pageSettings.typography;
  const designSettings = menuSurfaceRecord(pageSettings.design);
  delete designSettings.appearance;
  delete designSettings.chipColors;
  delete designSettings.patternBands;
  delete designSettings.decorations;
  delete designSettings.backgroundColor;
  delete designSettings.koreanFont;
  delete designSettings.englishFont;
  delete designSettings.fontSizeScale;
  delete designSettings.commonFonts;
  delete designSettings.textColors;
  delete designSettings.textColorGroupsVersion;
  delete designSettings.displayDesignVersion;
  delete designSettings.typographyRoles;
  delete designSettings.typography_roles;
  delete designSettings.onePageLayoutShell;
  delete designSettings.one_page_layout_shell;
  const neutral = getDefaultDesignReview(typeof settings.menu_design_id === "string" ? settings.menu_design_id : undefined, templateKey);
  // Back to the catalog preview look, the same values a new purchase gets.
  if (!neutral) {
    const starter = getTemplateStarterLook(templateKey);
    Object.assign(designSettings, starter.design);
    if (starter.typography) settings.typography = starter.typography;
    if (isAubeTableTemplate(templateKey) && starter.coverBackground) pageSettings.multi_page_cover_background_color = starter.coverBackground;
  }
  if (Object.keys(designSettings).length > 0) {
    pageSettings.design = designSettings;
  } else {
    delete pageSettings.design;
  }
  delete pageSettings.backgroundColor;
  delete pageSettings.koreanFont;
  delete pageSettings.englishFont;
  delete pageSettings.fontSizeScale;
  delete pageSettings.typographyRoles;
  delete pageSettings.typography_roles;
  delete pageSettings.onePageLayoutShell;
  delete pageSettings.one_page_layout_shell;

  if (neutral) {
    const appearance = getNeutralDesignAppearance();
    settings.typography = appearance.typography;
    settings.badge_styles = appearance.badge_styles;
  }

  return { settings: settings as Record<string, Json>, pageSettings: pageSettings as Record<string, Json> };
}
