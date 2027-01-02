import { TYPOGRAPHY_ROLE_KEYS } from './template-typography-presets';
import { BADGE_STYLE_KEYS } from './template-badge-styles';

/** Plain black-and-white type and chips of the 기본 디자인 templates. */
export function getNeutralDesignAppearance() {
  const roles=Object.fromEntries(TYPOGRAPHY_ROLE_KEYS.map(role=>[role,{font_ko_key:'pretendard',font_en_key:'pretendard',size:'inherit',weight:role==='brand'||role==='category'?'bold':role==='supporting'?'regular':'medium',color:role==='supporting'?'#606561':'#191c1b'}]));
  return {typography:{korean_font_key:'pretendard',english_font_key:'pretendard',font_size_scale_key:'m',typography_roles:roles},badge_styles:Object.fromEntries(BADGE_STYLE_KEYS.map(key=>[key,{background_color:'#191c1b',text_color:'#ffffff'}]))};
}
