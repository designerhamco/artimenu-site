import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import MenuAppearanceSettingsForm from "../components/mypage/menu-editor/MenuAppearanceSettingsForm";
import TypographySettingsForm from "../components/mypage/menu-editor/TypographySettingsForm";
import { getDefaultTypographyPreset, normalizeTypographyRoleSettings } from "./template-typography-presets";
import { getKoreanFontOption, getEnglishFontOption } from "./font-options";
import PreviewDesignOptions from "../components/menu/PreviewDesignOptions";
import { buildMenuDesignReset } from "./menu-design-mutation";
import { buildTemplatePreviewUrl } from "./menu-preview-devices";
import { IMAGE_RADIUS_KEYS, IMAGE_RADIUS_PRESETS, imageRadiusPreset, unifiedAppearanceRadius, withUnifiedAppearanceRadius, menuAppearanceFromForm, menuAppearancePreview, menuAppearanceStyle, normalizeMenuAppearance, readMenuAppearance } from "./menu-appearance";
function form(radii: Record<string,string> = {}) { const f=new FormData(); f.set("menu_appearance_present","1"); f.set("chip_shape","template"); f.set("album_image_ratio","1:1");for(const [key,value]of Object.entries(radii))f.set(`image_radius_${key}`,value);return f; }
test("absent appearance leaves every native radius and chip shape in control",()=>{const a=readMenuAppearance({design:{backgroundColor:'#123456'}});assert.deepEqual(a.imageRadii,{});assert.equal(a.chipShape,'template');assert.deepEqual(menuAppearanceStyle(a,true,false),{});assert.equal(menuAppearanceFromForm(new FormData()),undefined);});
test("appearance round-trips zero and maximum radii through the saved JSON without modifying unrelated design",()=>{const f=form({item:'0',cover:'32',advertisement:'16',widget:'8',logo:'4'});f.set('chip_shape','pill');f.set('album_image_ratio','4:5');const appearance=menuAppearanceFromForm(f)!;const original={design:{backgroundColor:'#abcdef',typographyRoles:{supporting:{color:'#345678'}}},other:{enabled:true}};const saved={...original,design:{...original.design,appearance}};assert.deepEqual(readMenuAppearance(JSON.parse(JSON.stringify(saved))),appearance);assert.deepEqual(original.design,{backgroundColor:'#abcdef',typographyRoles:{supporting:{color:'#345678'}}});assert.equal(appearance.imageRadii.item,0);assert.equal(appearance.imageRadii.cover,32);});
test("invalid posted radii/shapes cannot reach persistence",()=>{for(const radius of ['-1','33','1.5','NaN','Infinity','1px','<script>'])assert.throws(()=>menuAppearanceFromForm(form({item:radius})));const f=form();f.set('chip_shape','unknown');assert.throws(()=>menuAppearanceFromForm(f));f.set('chip_shape','soft');f.set('album_image_ratio','16:9');assert.throws(()=>menuAppearanceFromForm(f));});
test("malformed stored data falls back safely and unsupported renderers opt out of shapes",()=>{const a=normalizeMenuAppearance({imageRadii:{item:999,cover:-1,widget:'12',advertisement:NaN,logo:4},chipShape:'oops',albumImageRatio:'oops'});assert.deepEqual(a.imageRadii,{logo:4});assert.equal(a.chipShape,'template');assert.deepEqual(menuAppearanceStyle(a,false,false),{});assert.deepEqual(menuAppearanceStyle({...a,albumImageRatio:'5:4'},false,true),{'--menu-album-image-ratio':'5 / 4'});});
test("catalog album choices preserve shapes and source and cannot affect lists",()=>{const original={design:{appearance:{imageRadii:{item:7},chipShape:'soft',albumImageRatio:'1:1'}}};assert.equal(readMenuAppearance(menuAppearancePreview(original,{albumImageRatio:'4:5'},true)).albumImageRatio,'4:5');assert.equal(readMenuAppearance(menuAppearancePreview(original,{albumImageRatio:'4:5'},false)).albumImageRatio,'1:1');assert.equal(readMenuAppearance(original).imageRadii.item,7);const zero=readMenuAppearance(menuAppearancePreview(original,{appearanceQa:'zero'},false));for(const key of IMAGE_RADIUS_KEYS)assert.equal(zero.imageRadii[key],0);});
test("Basic and Dining editors preserve saved fields while exposing one shared radius control",()=>{for(const basic of [true,false]){const html=renderToStaticMarkup(createElement(MenuAppearanceSettingsForm,{initial:normalizeMenuAppearance({imageRadii:{item:12,cover:16}}),basic,album:true,formId:'design-settings-form'}));for(const key of IMAGE_RADIUS_KEYS)assert.ok(html.includes(`name="image_radius_${key}"`));assert.ok(!html.includes('type="number"'));assert.ok(!html.includes('type="range"'));for(const preset of IMAGE_RADIUS_PRESETS)assert.ok(html.includes(preset.label));assert.ok(html.includes('기존 설정 유지'));assert.ok(html.includes('value="12"'));assert.ok(html.includes('name="chip_shape"'));assert.ok(html.includes('name="album_image_ratio"'));assert.ok(html.includes('value="4:5"'));assert.ok(html.includes('value="5:4"'));assert.equal((html.match(/aria-label="이미지·텍스트칩 라운드"/g)||[]).length,1);assert.ok(!html.includes('로고 이미지 라운드'));assert.ok(!html.includes('텍스트칩 모양<select'));assert.ok(!html.includes('커버 이미지 라운드'));}});
test("Basic design reset only writes through the authorized final save", () => {
  const source = fs.readFileSync("app/mypage/menus/actions.ts", "utf8");
  const save = source.slice(source.indexOf("export async function updateDesignSettingsAction"), source.indexOf("export async function resetMenuCoverToPresetAction"));
  assert.ok(save.indexOf("requireOwnedMenuSite(menuId)") < save.indexOf("buildMenuDesignReset"));
  assert.match(save, /formData.get\("basic_design_reset"\) === "1"/);
  assert.match(save, /settings: restoredDesign.settings/);
  assert.match(save, /page_settings: pageSettings/);
  assert.match(save, /\.eq\("id", menuId\)/);
  const reset = source.slice(source.indexOf("export async function resetDesignSettingsToTemplateDefaultAction"), source.indexOf("async function assertCategoryBelongsToMenuSite"));
  assert.match(reset, /isTemplateSupportedForService\(menuSite.template_key, "basic"\)[\s\S]+designReset=1[\s\S]+\.update\(/);
});

test("template reset removes saved design overrides and keeps menu content", () => {
  const settings = { order: { call: true }, typography: { korean_font_key: "pretendard" }, badge_styles: { featured: "#123456" } };
  const pageSettings = {
    featured_slides: [{ featured_item_id: "item" }],
    design: { commonFonts: true, appearance: { chipShape: "pills" }, patternBands: { enabled: true }, backgroundColor: "#123456", extra: { retained: true } },
  };
  const original = structuredClone({ settings, pageSettings });
  const restored = buildMenuDesignReset("cafe_design_a", settings, pageSettings);
  assert.deepEqual(restored, {
    settings: { order: settings.order },
    pageSettings: { featured_slides: pageSettings.featured_slides, design: { extra: { retained: true } } },
  });
  assert.deepEqual({ settings, pageSettings }, original);
});

test("album ratio survives frame, feature and tablet orientation navigation",()=>{const url=new URL(buildTemplatePreviewUrl('cafe_design_a',{design:'basic-first-column-album',albumImageRatio:'4:5',appearanceQa:'custom',imagesPreview:'on'},{device:'tablet',orientation:'portrait',actual:true}),'https://example.test');assert.equal(url.searchParams.get('albumImageRatio'),'4:5');assert.equal(url.searchParams.get('appearanceQa'),'custom');assert.equal(url.searchParams.get('orientation'),'portrait');assert.equal(url.searchParams.get('view'),'actual');});

test("shared image presets preserve native defaults and legacy saved radii",()=>{
 assert.equal(imageRadiusPreset(undefined),'template');
 for(const preset of IMAGE_RADIUS_PRESETS){assert.equal(imageRadiusPreset(preset.radius),preset.value);if(preset.radius!==undefined){const saved=menuAppearanceFromForm(form({item:String(preset.radius)}))!;assert.equal(saved.imageRadii.item,preset.radius);}}
 for(const radius of [4,7,12,20,32])assert.equal(imageRadiusPreset(radius),'saved');
});


test("list editors retain a saved album ratio without presenting an inactive ratio selector",()=>{
 const html=renderToStaticMarkup(createElement(MenuAppearanceSettingsForm,{initial:normalizeMenuAppearance({albumImageRatio:'4:5'}),basic:true,album:false,formId:'design-settings-form'}));
 assert.ok(html.includes('type="hidden" form="design-settings-form" name="album_image_ratio" value="4:5"'));
 assert.ok(!html.includes('앨범형 상품 이미지 비율'));
});

test("Dining preview keeps its full-bleed cover square and places representative copy color before shape controls",()=>{
 const html=renderToStaticMarkup(createElement(PreviewDesignOptions,{value:{},defaults:{textColors:{},textColorDefaults:{price:"#C5A165",pageTitle:"#C5A165",sectionDescription:"#72757D",brand:"#111111",category:"#222222",product:"#111111",representative:"#333333",supporting:"#333333",information:"#333333"},fontFamily:{ko:"pretendard",en:"outfit"},chipColors:{generalBackground:'#111111',generalText:'#FFFFFF',saleBackground:'#885533',saleText:'#FFFFFF'},fonts:{brand:{ko:'pretendard',en:'outfit',color:'#111111'},category:{ko:'pretendard',en:'outfit',color:'#222222'},other:{ko:'pretendard',en:'outfit',color:'#333333'}},colors:{page:'#FFFFFF',auxiliary:'#FFFFFF',cover:'#FFFFFF',coverOpacity:75,sidebar:'#F4F5F3',sidebarActive:'#A66D52',sidebarText:'#F8F1E8',coverDescription:'#606561'},appearance:normalizeMenuAppearance({})},templateKey:'dining_aube_table_a',album:false,dining:true,disabled:false,onChange:()=>{}}));
 assert.ok(html.indexOf('가게 설명·안내')>0);
 assert.ok(!html.includes('커버 소개 글자색 선택'));
 assert.ok(html.indexOf('가게 설명·안내')<html.indexOf('이미지·텍스트칩 라운드'));
 assert.ok(!html.includes('aria-label="커버 이미지 라운드"'));
});

test("album preview presents image ratio as its own section before image radii",()=>{
 const html=renderToStaticMarkup(createElement(PreviewDesignOptions,{value:{},defaults:{textColors:{},textColorDefaults:{price:"#C5A165",pageTitle:"#C5A165",sectionDescription:"#72757D",brand:"#111111",category:"#222222",product:"#111111",representative:"#333333",supporting:"#333333",information:"#333333"},fontFamily:{ko:"pretendard",en:"outfit"},chipColors:{generalBackground:'#111111',generalText:'#FFFFFF',saleBackground:'#885533',saleText:'#FFFFFF'},fonts:{brand:{ko:'pretendard',en:'outfit',color:'#111111'},category:{ko:'pretendard',en:'outfit',color:'#222222'},other:{ko:'pretendard',en:'outfit',color:'#333333'}},colors:{page:'#FFFFFF',auxiliary:'#FFFFFF',cover:'#FFFFFF',coverOpacity:75,sidebar:'#F4F5F3',sidebarActive:'#A66D52',sidebarText:'#F8F1E8',coverDescription:'#606561'},appearance:normalizeMenuAppearance({})},templateKey:'cafe_design_a',album:true,dining:false,disabled:false,onChange:()=>{}}));
 assert.ok(html.includes('앨범형 상품 이미지'));
 assert.ok(html.indexOf('앨범형 상품 이미지')<html.indexOf('이미지·텍스트칩 라운드'));
 assert.ok(html.includes('aria-label="앨범형 상품 이미지 비율"'));
});


test("one shared radius changes every supported image and chip while preserving logos, ratios and source", () => {
  const original = normalizeMenuAppearance({ imageRadii: { advertisement: 12, cover: 20, item: 7, widget: 4, logo: 9 }, chipShape: "rounded", albumImageRatio: "4:5" });
  const snapshot = structuredClone(original);
  assert.equal(unifiedAppearanceRadius(original, true).mixed, true);
  for (const basic of [true, false]) {
    const next = withUnifiedAppearanceRadius(original, 8, basic);
    for (const key of ["advertisement", "item", "widget"] as const) assert.equal(next.imageRadii[key], 8);
    assert.equal(next.imageRadii.cover, basic ? 8 : 20);
    assert.equal(next.imageRadii.logo, 9);
    assert.equal(next.chipShape, "soft");
    assert.equal(next.albumImageRatio, "4:5");
    assert.deepEqual(unifiedAppearanceRadius(next, basic), { radius: 8, mixed: false });
    const reset = withUnifiedAppearanceRadius(next, undefined, basic);
    assert.deepEqual(reset.imageRadii, basic ? { logo: 9 } : { cover: 20, logo: 9 });
    assert.equal(reset.chipShape, "template");
  }
  assert.deepEqual(original, snapshot);
});

test("a missing auxiliary swatch has a no-color marker while explicit white stays solid", async () => {
 const {default:PreviewColorPicker}=await import("../components/menu/PreviewColorPicker");
 const absent=renderToStaticMarkup(createElement(PreviewColorPicker,{label:"보조 배경색",defaultColor:null,disabled:false,onChange:()=>{}}));
 assert.match(absent,/data-color-empty="true"/);
 assert.match(absent,/title="색상 없음"/);
 const white=renderToStaticMarkup(createElement(PreviewColorPicker,{label:"보조 배경색",defaultColor:null,value:"#FFFFFF",disabled:false,onChange:()=>{}}));
 assert.doesNotMatch(white,/data-color-empty/);
 assert.match(white,/background-color:#FFFFFF/);
});


test("editor exposes two common font pickers and submits inherited role fonts", () => {
 const defaults=getDefaultTypographyPreset("cafe_design_a");
 const roles=normalizeTypographyRoleSettings({brand:{font_en_key:"mogra",color:"#123456"},category:{font_en_key:"carme",color:"#654321"}});
 const html=renderToStaticMarkup(createElement(TypographySettingsForm,{formId:"design-settings-form",initialFont:getKoreanFontOption("pretendard")!,defaultFont:getKoreanFontOption("pretendard")!,initialEnglishFont:getEnglishFontOption("alata")!,defaultEnglishFont:getEnglishFontOption("outfit")!,hasCustomKoreanFont:true,hasCustomEnglishFont:true,initialFontSizeScale:defaults.font_size_scale_key,initialRoleSettings:roles,templateType:"menu",templateKey:"cafe_design_a"}));
 assert.equal((html.match(/name="korean_font_key"/g)||[]).length,1);
 assert.equal((html.match(/name="english_font_key"/g)||[]).length,1);
 assert.match(html,/name="common_fonts_present" value="1"/);
 assert.match(html,/name="english_font_key" value="alata"/);
 assert.match(html,/name="typography_role_brand_font_en_key" value=""/);
 assert.match(html,/name="typography_role_category_font_en_key" value=""/);
 assert.match(html,/name="typography_role_brand_color" value="#123456"/);
 assert.match(html,/name="text_color_information"/);assert.match(html,/하단 안내·위젯 글자색 선택/);assert.match(html,/공통 한글 서체/);assert.match(html,/공통 영문 서체/);
 const source=fs.readFileSync("app/mypage/menus/actions.ts","utf8");
 const save=source.slice(source.indexOf("export async function updateDesignSettingsAction"),source.indexOf("export async function resetMenuCoverToPresetAction"));
 assert.ok(save.includes('designSettings.commonFonts = true'));

});
