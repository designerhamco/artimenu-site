import { getDefaultDesignReview } from "./menu-design-policy";
import { menuSurfaceRecord, withMenuSurfaceSettings } from "./menu-design-surfaces";
import type { Json } from "./supabase/types";
import { isAubeTableTemplate, getAubeTableDefaultCoverBackgroundColor, getDiningStarterCoverOpacity } from "./aube-table";
import { getCatalogDesign } from './catalog-designs';
import { TYPOGRAPHY_ROLE_KEYS } from './template-typography-presets';
import { BADGE_STYLE_KEYS } from './template-badge-styles';
import { DISPLAY_MENU_TEMPLATE_KEY, DISPLAY_STARTER_CHIP_COLORS } from './display-menu-design';
const record=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?{...value as Record<string,unknown>}:{};
export function getNeutralDesignAppearance() {
  const roles=Object.fromEntries(TYPOGRAPHY_ROLE_KEYS.map(role=>[role,{font_ko_key:'pretendard',font_en_key:'pretendard',size:'inherit',weight:role==='brand'||role==='category'?'bold':role==='supporting'?'regular':'medium',color:role==='supporting'?'#606561':'#191c1b'}]));
  return {typography:{korean_font_key:'pretendard',english_font_key:'pretendard',font_size_scale_key:'m',typography_roles:roles},badge_styles:Object.fromEntries(BADGE_STYLE_KEYS.map(key=>[key,{background_color:'#191c1b',text_color:'#ffffff'}]))};
}
/** Presentation only. Menu items, categories, pages, addresses and subscription
 * fields are deliberately outside this mutation. The caller validates access. */
export function buildMenuDesignMutation(input:{settings:unknown;pageSettings:unknown;templateKey:string;brandColor:string|null;targetId:string}): {settings:Record<string,unknown>;pageSettings:Record<string,unknown>;brandColor:string|null} {
  const design=getCatalogDesign(input.targetId);if(!design)throw new Error('선택한 디자인을 찾을 수 없어요.');
  const settings=record(input.settings),page=record(input.pageSettings),previous=String(settings.menu_design_id??input.templateKey);
  const snapshots=record(settings.menu_design_snapshots);
  snapshots[previous]={design:record(page.design),typography:settings.typography??null,badge_styles:settings.badge_styles??null,brand_color:input.brandColor,...(isAubeTableTemplate(input.templateKey)?{cover_background_color:page.multi_page_cover_background_color}: {})};
  const saved=record(snapshots[design.id]),hasSaved=Object.keys(saved).length>0;
  const appearance=hasSaved?{typography:saved.typography,badge_styles:saved.badge_styles}:design.kind==='standard'?getNeutralDesignAppearance():{typography:null,badge_styles:null};
  return {settings:{...settings,...appearance,menu_design_id:design.id,menu_design_snapshots:snapshots},
    pageSettings:{...page,...(isAubeTableTemplate(design.templateKey)?{multi_page_cover_background_color:hasSaved && typeof saved.cover_background_color === "string"?saved.cover_background_color:design.kind==='standard'?'#FFFFFF':getAubeTableDefaultCoverBackgroundColor(design.templateKey)}:{}),design:hasSaved?record(saved.design):design.kind==='standard'?{backgroundColor:'#ffffff'}:{}},
    brandColor:hasSaved?(typeof saved.brand_color==='string'?saved.brand_color:null):design.kind==='standard'?'#191c1b':null};
}

/** Reset presentation overrides without mutating the source or touching menu content. */
export function buildMenuDesignReset(templateKey: string, savedSettings: unknown, savedPageSettings: unknown) {
  const settings = menuSurfaceRecord(savedSettings);
  const pageSettings = withMenuSurfaceSettings(savedPageSettings, savedSettings, templateKey, {});
  // Dining 커버 배경색 진하기 belongs to the design editor (2026-12-03): restore the starter value with the colours.
  if (isAubeTableTemplate(templateKey)) {
    const designId = menuSurfaceRecord(savedSettings).menu_design_id;
    pageSettings.multi_page_cover_background_opacity = getDefaultDesignReview(typeof designId === "string" ? designId : undefined, templateKey) ? 90 : getDiningStarterCoverOpacity(templateKey);
  }

  delete settings.badge_styles;
  delete settings.typography;
  delete pageSettings.badge_styles;
  delete pageSettings.typography;
  const designSettings = menuSurfaceRecord(pageSettings.design);
  delete designSettings.appearance;
  delete designSettings.chipColors;
  // 썸머블루 starter chips share one colour; the other Display templates keep theirs in the template badge styles.
  if (templateKey === DISPLAY_MENU_TEMPLATE_KEY && !getDefaultDesignReview(typeof settings.menu_design_id === "string" ? settings.menu_design_id : undefined, templateKey)) designSettings.chipColors = { ...DISPLAY_STARTER_CHIP_COLORS };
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

  if (getDefaultDesignReview(typeof settings.menu_design_id === "string" ? settings.menu_design_id : undefined, templateKey)) {
    const neutral = getNeutralDesignAppearance();
    settings.typography = neutral.typography;
    settings.badge_styles = neutral.badge_styles;
  }

  return { settings: settings as Record<string, Json>, pageSettings: pageSettings as Record<string, Json> };
}
