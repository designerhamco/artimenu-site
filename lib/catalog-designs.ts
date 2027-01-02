import { TEMPLATE_RELEASE_DATES } from './template-release';
import { getFixedOnePageLayoutShell, getOnePageTopRowAlignment, type OnePageLayoutShell } from "./one-page-layout-shells";
import { getCatalogTemplateName } from "./catalog-template-names";
import { getCatalogFacets, normalizeCatalogSearch, normalizeCatalogSelections, CATALOG_MOODS, CATALOG_COLORS, type CatalogFacets, type CatalogMoodFilter, type CatalogColorFilter } from "./catalog-facets";
import { DEFAULT_DESIGN_REVIEWS, MENU_LAYOUTS, RETIRED_STANDARD_DESIGN_IDS, getDefaultDesignReviewUrl, getDesignerAlbumLayout, isAlbumMenuDesign, type MenuLayoutId } from './menu-design-policy';
import { getDiningTemplateTier } from './dining-product-tiers';
import { getMenuPlanMonthlyPrice } from './menu-plan-pricing';
import { getTemplatePreviewRouteKey, templateCatalog, type TemplateCategoryKey } from './templates';

export type CatalogService = 'basic' | 'dining' | 'display';
export function normalizeCatalogService(value: unknown): CatalogService {
  return value === "dining" || value === "display" ? value : "basic";
}

export type CatalogKind = 'standard' | 'designer';
type CatalogItemLayout = 'list' | 'album';
/** One choice of the 레이아웃 filter: a structure with its item layout, e.g. "1열 고정형 · 리스트형". */
export type CatalogLayoutKey = MenuLayoutId | `${MenuLayoutId}-album`;
export type CatalogLayoutFilter = 'all' | CatalogItemLayout | CatalogLayoutKey;
export function getCatalogLayoutKey(layout: MenuLayoutId, itemLayout: CatalogItemLayout): CatalogLayoutKey {
  return itemLayout === 'album' ? `${layout}-album` : layout;
}
export function getCatalogLayoutLabel(layout: MenuLayoutId, itemLayout: CatalogItemLayout) {
  return `${MENU_LAYOUTS[layout].label} · ${itemLayout === 'album' ? '앨범형' : '리스트형'}`;
}
// `list` and `album` stay readable: older links (?layout=album) mean every structure of that item layout.
export const CATALOG_LAYOUT_FILTERS: readonly { key: CatalogLayoutFilter; label: string }[] = [
  {key:'all',label:'전체'},
  {key:'list',label:'리스트형'},
  {key:'album',label:'앨범형'},
  ...(Object.keys(MENU_LAYOUTS) as MenuLayoutId[]).flatMap(layout => (['list', 'album'] as const)
    .map(itemLayout => ({key:getCatalogLayoutKey(layout, itemLayout),label:getCatalogLayoutLabel(layout, itemLayout)}))),
];
export function normalizeCatalogLayoutFilter(value: unknown): CatalogLayoutFilter {
  return CATALOG_LAYOUT_FILTERS.find(option => option.key === value)?.key ?? 'all';
}
export type CatalogImage = { src: string; label: string; motion?: string };
export type CatalogDesign = CatalogFacets & {
  id: string; name: string; description: string; service: CatalogService; kind: CatalogKind;
  templateKey: string; structureLabel: string; layoutKey: CatalogLayoutKey; itemLayout: CatalogItemLayout; categories: TemplateCategoryKey[];
  categoryLabel: string; image: string; images: readonly CatalogImage[]; previewHref: string; detailHref: string; startHref: string;
};
export const CATALOG_INDUSTRIES = [
  {key:'all',label:'전체',categories:[]},
  {key:'cafe_bakery',label:'카페베이커리',categories:['cafe','bakery','dessert']},
  {key:'restaurant_dining',label:'레스토랑다이닝',categories:['restaurant','brunch','casual_dining','fine_dining']},
  {key:'japanese',label:'일식',categories:['japanese']},
  {key:'pub_bar',label:'바주점',categories:['pub_bar']},
  {key:'quick_meal',label:'패스트푸드분식',categories:['fast_food']},
] as const;
export type CatalogIndustry = typeof CATALOG_INDUSTRIES[number]['key'];
export function getCatalogIndustryLabel(categories: readonly TemplateCategoryKey[], fallback: string) {
  return CATALOG_INDUSTRIES.filter(industry=>industry.key!=='all'&&industry.categories.some(category=>categories.includes(category)))
    .map(industry=>industry.label).join(' · ') || fallback;
}
export function getCatalogPricing(service: 'basic'|'dining', _kind: CatalogKind) {
  return {regularMonthly:getMenuPlanMonthlyPrice(service,'all','regular'),earlyBirdMonthly:getMenuPlanMonthlyPrice(service,'all','earlyBird')};
}
export function getCatalogStartHref(service: CatalogService, templateKey: string, designId: string) {
  if(service==='display') return `/apply/display?template=${templateKey}${designId===templateKey?'':`&design=${designId}`}`;
  return `/apply/basic?${new URLSearchParams({product:service==='dining'?'business_basic_multi_monthly':'business_basic_single_monthly',template:templateKey,design:designId})}`;
}
// Card metadata follows the renderer's registered shell; it never configures it.
const shellLayouts: Record<OnePageLayoutShell, MenuLayoutId> = {
  brand_left_rail: "basic-first-column", brand_top_band: "basic-top-row",
  brand_center_rail: "basic-center-column", brand_center_column: "basic-center-column", brand_panel_flow: "basic-upper-left",
};
function designerLayout(templateKey: string, service: CatalogService): MenuLayoutId {
  if (service === "display") return "display-screen";
  if (service === "dining") {
    const design = DEFAULT_DESIGN_REVIEWS.find(item => item.renderer === templateKey);
    return (design ?? getDesignerAlbumLayout(templateKey))?.layout ?? "dining-full-page";
  }
  const shell = getFixedOnePageLayoutShell(templateKey);
  return shell === "brand_top_band" && getOnePageTopRowAlignment(templateKey) === "left" ? "basic-top-row-left-logo" : shellLayouts[shell];
}
// One thumbnail per standard design on the site's light gray (2026-12-29): Basic = tablet + phone, Dining = a tablet turning its pages.
function standardThumbnail(id: string, service: string): CatalogImage {
  // Retired design: no longer selectable, kept for menus that still use it.
  if (id === "basic-center-column") return { src: "/template-previews/default-basic-center-column-20261119-current.jpg", label: "메뉴판 디자인" };
  const base = `/template-previews/default-${id}`;
  if (service === "display") return { src: `${base}-screens-20261230.jpg`, label: "TV 화면 3대" };
  return service === "dining"
    ? { src: `${base}-tablet-20261229.jpg`, label: "태블릿 메뉴판", motion: `${base}-tablet-motion-20261229.webp` }
    : { src: `${base}-devices-20261229.jpg`, label: "태블릿과 모바일 메뉴판" };
}
const standards: CatalogDesign[]=DEFAULT_DESIGN_REVIEWS.map(design=>{
  const service=MENU_LAYOUTS[design.layout].service;
  const thumbnail=standardThumbnail(design.id, service);
  return {...getCatalogFacets(design.renderer, "standard"),id:design.id,name:getCatalogLayoutLabel(design.layout,design.itemLayout),
    description:design.itemLayout==='album'?'상품 사진을 중심으로 메뉴를 보여주는 기본 디자인입니다. 색상과 서체를 매장에 맞게 꾸며보세요.':'흰 배경과 검정 글자를 바탕으로 메뉴를 정갈하게 보여주는 기본 디자인입니다.',
    service,kind:'standard',templateKey:design.renderer,structureLabel:MENU_LAYOUTS[design.layout].label,layoutKey:getCatalogLayoutKey(design.layout,design.itemLayout),itemLayout:design.itemLayout,categories:[],categoryLabel:'기본 디자인',
    image:thumbnail.src,
    images:[thumbnail],previewHref:getDefaultDesignReviewUrl(design),detailHref:`/templates/${design.id}`,
    startHref:getCatalogStartHref(service,design.renderer,design.id)};
});
// Catalog cards, detail galleries and checkout media share the same image.
const catalogImages: Readonly<Partial<Record<string, string>>> = {
  cafe_real_matcha_a: '/template-previews/cafe_real_matcha_a-mobile-qr-20261111.jpg',
  cafe_sunday_roasters_a: '/template-previews/cafe_sunday_roasters_a-tablet-20261113.jpg',
};
const catalogGalleries: Readonly<Partial<Record<string, readonly CatalogImage[]>>> = {
  cafe_sunday_roasters_a: [
    { src: '/template-previews/cafe_sunday_roasters_a-tablet-20261113.jpg', label: '태블릿 스탠드' },
    { src: '/template-previews/cafe_sunday_roasters_a-mobile-20261229.jpg', label: '모바일 QR 메뉴' },
    { src: '/template-previews/cafe_sunday_roasters_a-tablet-kiosk-20261113.jpg', label: '태블릿 키오스크' },
    { src: '/template-previews/cafe_sunday_roasters_a-desktop-20261229.jpg', label: 'PC 메뉴 모니터' },
  ],
  cafe_real_matcha_a: [
    { src: '/template-previews/cafe_real_matcha_a-mobile-qr-20261111.jpg', label: '모바일 QR 메뉴' },
    { src: '/template-previews/cafe_real_matcha_a-desktop-20261113.jpg', label: 'PC 메뉴 모니터' },
    { src: '/template-previews/cafe_real_matcha_a-tablet-stand-20261111-v2.jpg', label: '태블릿 스탠드' },
    { src: '/template-previews/cafe_real_matcha_a-tablet-kiosk-20261229.jpg', label: '태블릿 키오스크' },
  ],
  cafe_mocha_forest_a: [
    { src: '/template-previews/cafe_mocha_forest_a-desktop-20261229.jpg', label: 'PC 메뉴 모니터' },
    { src: '/template-previews/cafe_mocha_forest_a-mobile-20261229.jpg', label: '모바일 QR 메뉴' },
    { src: '/template-previews/cafe_mocha_forest_a-tablet-stand-20261229.jpg', label: '태블릿 스탠드' },
    { src: '/template-previews/cafe_mocha_forest_a-tablet-kiosk-20261229.jpg', label: '태블릿 키오스크' },
  ],
  cafe_van_gogh_a: [
    { src: '/template-previews/cafe_van_gogh_a-desktop-20261229b.jpg', label: 'PC 메뉴 모니터' },
    { src: '/template-previews/cafe_van_gogh_a-mobile-20261229b.jpg', label: '모바일 QR 메뉴' },
    { src: '/template-previews/cafe_van_gogh_a-tablet-stand-20261229b.jpg', label: '태블릿 스탠드' },
    { src: '/template-previews/cafe_van_gogh_a-tablet-kiosk-20261229b.jpg', label: '태블릿 키오스크' },
  ],
  restaurant_onue_a: [
    { src: '/template-previews/restaurant_onue_a-tablet-stand-20261229.jpg', label: '태블릿 스탠드' },
    { src: '/template-previews/restaurant_onue_a-mobile-20261229.jpg', label: '모바일 QR 메뉴' },
    { src: '/template-previews/restaurant_onue_a-desktop-20261229.jpg', label: 'PC 메뉴 모니터' },
    { src: '/template-previews/restaurant_onue_a-tablet-kiosk-20261229.jpg', label: '태블릿 키오스크' },
  ],
  restaurant_aonami_a: [
    { src: '/template-previews/restaurant_aonami_a-mobile-20261230.jpg', label: '모바일 QR 메뉴' },
    { src: '/template-previews/restaurant_aonami_a-desktop-20261230.jpg', label: 'PC 메뉴 모니터' },
    { src: '/template-previews/restaurant_aonami_a-tablet-stand-20261230.jpg', label: '태블릿 스탠드' },
    { src: '/template-previews/restaurant_aonami_a-tablet-kiosk-20261230.jpg', label: '태블릿 키오스크' },
  ],
  restaurant_hanago_a: [
    { src: '/template-previews/restaurant_hanago_a-tablet-kiosk-20261230.jpg', label: '태블릿 키오스크' },
    { src: '/template-previews/restaurant_hanago_a-mobile-20261230.jpg', label: '모바일 QR 메뉴' },
    { src: '/template-previews/restaurant_hanago_a-desktop-20261230.jpg', label: 'PC 메뉴 모니터' },
    { src: '/template-previews/restaurant_hanago_a-tablet-stand-20261230.jpg', label: '태블릿 스탠드' },
  ],
  fast_food_pauls_burger_a: [
    { src: '/template-previews/fast_food_pauls_burger_a-desktop-20261230.jpg', label: 'PC 메뉴 모니터' },
    { src: '/template-previews/fast_food_pauls_burger_a-tablet-stand-20261230.jpg', label: '태블릿 스탠드' },
    { src: '/template-previews/fast_food_pauls_burger_a-mobile-20261230.jpg', label: '모바일 QR 메뉴' },
    { src: '/template-previews/fast_food_pauls_burger_a-tablet-kiosk-20261230.jpg', label: '태블릿 키오스크' },
  ],
  restaurant_gnq_a: [
    { src: '/template-previews/restaurant_gnq_a-desktop-20261230.jpg', label: 'PC 메뉴 모니터' },
    { src: '/template-previews/restaurant_gnq_a-mobile-20261230.jpg', label: '모바일 QR 메뉴' },
    { src: '/template-previews/restaurant_gnq_a-tablet-stand-20261230.jpg', label: '태블릿 스탠드' },
    { src: '/template-previews/restaurant_gnq_a-tablet-kiosk-20261230.jpg', label: '태블릿 키오스크' },
  ],
  restaurant_toriclub_a: [
    { src: '/template-previews/restaurant_toriclub_a-mobile-20261230.jpg', label: '모바일 QR 메뉴' },
    { src: '/template-previews/restaurant_toriclub_a-desktop-20261230.jpg', label: 'PC 메뉴 모니터' },
    { src: '/template-previews/restaurant_toriclub_a-tablet-stand-20261230.jpg', label: '태블릿 스탠드' },
    { src: '/template-previews/restaurant_toriclub_a-tablet-kiosk-20261230.jpg', label: '태블릿 키오스크' },
  ],
  restaurant_aged_hanwoo_a: [
    { src: '/template-previews/restaurant_aged_hanwoo_a-tablet-stand-20261230.jpg', label: '태블릿 스탠드' },
    { src: '/template-previews/restaurant_aged_hanwoo_a-desktop-20261230.jpg', label: 'PC 메뉴 모니터' },
    { src: '/template-previews/restaurant_aged_hanwoo_a-mobile-20261230.jpg', label: '모바일 QR 메뉴' },
    { src: '/template-previews/restaurant_aged_hanwoo_a-tablet-kiosk-20261230.jpg', label: '태블릿 키오스크' },
  ],
  fast_food_loop_bagel_a: [
    { src: '/template-previews/fast_food_loop_bagel_a-mobile-20261229b.jpg', label: '모바일 QR 메뉴' },
    { src: '/template-previews/fast_food_loop_bagel_a-desktop-20261229b.jpg', label: 'PC 메뉴 모니터' },
    { src: '/template-previews/fast_food_loop_bagel_a-tablet-stand-20261229b.jpg', label: '태블릿 스탠드' },
    { src: '/template-previews/fast_food_loop_bagel_a-tablet-kiosk-20261229b.jpg', label: '태블릿 키오스크' },
  ],
  // One moving thumbnail each (2026-12-29): the tablet turns through the menu pages, the left monitor plays the video.
  dining_aube_table_a: [
    { src: '/template-previews/dining_aube_table_a-tablet-hands-20261229b.jpg', label: '손에 든 태블릿 메뉴판', motion: '/template-previews/dining_aube_table_a-tablet-hands-motion-20261229b.webp' },
  ],
  dining_aube_table_b: [
    { src: '/template-previews/dining_aube_table_b-tablet-hands-20261229.jpg', label: '손에 든 태블릿 메뉴판', motion: '/template-previews/dining_aube_table_b-tablet-hands-motion-20261229.webp' },
  ],
  dining_saladia_a: [
    { src: '/template-previews/dining_saladia_a-tablet-hands-20261230.jpg', label: '손에 든 태블릿 메뉴판', motion: '/template-previews/dining_saladia_a-tablet-hands-motion-20261230.webp' },
  ],
  dining_suachu_a: [
    { src: '/template-previews/dining_suachu_a-tablet-hands-20261230b.jpg', label: '손에 든 태블릿 메뉴판', motion: '/template-previews/dining_suachu_a-tablet-hands-motion-20261230b.webp' },
  ],
  dining_artiplate_a: [
    { src: '/template-previews/dining_artiplate_a-tablet-hands-20261231.jpg', label: '손에 든 태블릿 메뉴판', motion: '/template-previews/dining_artiplate_a-tablet-hands-motion-20261231.webp' },
  ],
  dining_maison_hazel_a: [
    { src: '/template-previews/dining_maison_hazel_a-tablet-hands-20261231.jpg', label: '손에 든 태블릿 메뉴판', motion: '/template-previews/dining_maison_hazel_a-tablet-hands-motion-20261231.webp' },
  ],
  dining_wild_crust_a: [
    { src: '/template-previews/dining_wild_crust_a-tablet-hands-20261231.jpg', label: '손에 든 태블릿 메뉴판', motion: '/template-previews/dining_wild_crust_a-tablet-hands-motion-20261231.webp' },
  ],
  display_menu_a: [
    { src: '/template-previews/display_menu_a-ceiling-three-20270102b.jpg', label: '천장 모니터 3대', motion: '/template-previews/display_menu_a-ceiling-three-motion-20270102b.webp' },
  ],
  display_burger_a: [
    { src: '/template-previews/display_burger_a-ceiling-three-20270102.jpg', label: '천장 모니터 3대', motion: '/template-previews/display_burger_a-ceiling-three-motion-20270102.webp' },
  ],
  display_bakery_a: [
    { src: '/template-previews/display_bakery_a-ceiling-three-20270102.jpg', label: '천장 모니터 3대', motion: '/template-previews/display_bakery_a-ceiling-three-motion-20270102.webp' },
  ],
};
const designers: CatalogDesign[]=templateCatalog.filter(t=>t.status==='available'||t.key==='cafe_round_focus_a').map(t=>{
  const service=t.service==='display'?'display':getDiningTemplateTier(t.key)==='multi'?'dining':'basic';
  const route=getTemplatePreviewRouteKey(t.key);
  const facets=getCatalogFacets(t.key,"designer");
  const layout=designerLayout(t.key,service);
  const itemLayout=isAlbumMenuDesign(t.key)?'album':'list';
  const categories=facets.industries?[...facets.industries]:[...t.categories];
  const images=catalogGalleries[route]??[{src:catalogImages[route]??`/template-previews/${route}.jpg`,label:"메뉴판 디자인"}];
  return {...facets,id:t.key,name:getCatalogTemplateName(t.key,t.name),description:t.description,service,kind:'designer',templateKey:t.key,structureLabel:MENU_LAYOUTS[layout].label,layoutKey:getCatalogLayoutKey(layout,itemLayout),itemLayout,categories,categoryLabel:getCatalogIndustryLabel(categories,t.categoryLabel),
    image:images[0].src,images,previewHref:`/templates/${route}/preview`,detailHref:`/templates/${route}`,startHref:getCatalogStartHref(service,t.key,t.key)};
});
const registeredDesigns: readonly CatalogDesign[] = [...standards, ...designers];
const availableRendererKeys = new Set<string>(templateCatalog.filter(template => template.status === "available").map(template => template.key));

// Newest release first; designs without a date (released before the list existed) keep the registered order after them.
const releaseDate = (id: string) => TEMPLATE_RELEASE_DATES[id] ?? '';
const releaseOrder = Object.keys(TEMPLATE_RELEASE_DATES);
export const catalogDesigns = registeredDesigns.filter(design =>
  availableRendererKeys.has(design.templateKey) && !RETIRED_STANDARD_DESIGN_IDS.has(design.id),
)
  .sort((a, b) => releaseDate(b.id).localeCompare(releaseDate(a.id)) || releaseOrder.indexOf(b.id) - releaseOrder.indexOf(a.id));

function findCatalogDesign(designs: readonly CatalogDesign[], id: unknown) {
  if (typeof id !== "string") return null;
  return designs.find(design => design.id === id || design.detailHref === `/templates/${id}`) ?? null;
}

/** Registered design metadata is also needed by saved menus and purchase recovery. */
export function getCatalogDesign(id: unknown) {
  return findCatalogDesign(registeredDesigns, id);
}

export function getSelectableCatalogDesign(id: unknown) {
  return findCatalogDesign(catalogDesigns, id);
}
export type CatalogFilters = {
  industry: Exclude<CatalogIndustry, "all">[];
  layout: Exclude<CatalogLayoutFilter, "all">[];
  mood: Exclude<CatalogMoodFilter, "all">[];
  color: Exclude<CatalogColorFilter, "all">[];
};
export function normalizeCatalogFilters(input: { industry?: unknown; layout?: unknown; mood?: unknown; color?: unknown }, kind: CatalogKind): CatalogFilters {
  return {
    industry: kind === "standard" ? [] : normalizeCatalogSelections(input.industry, CATALOG_INDUSTRIES),
    layout: normalizeCatalogSelections(input.layout ?? (kind === "standard" ? input.industry : undefined), CATALOG_LAYOUT_FILTERS),
    mood: kind === "standard" ? [] : normalizeCatalogSelections(input.mood, CATALOG_MOODS),
    color: kind === "standard" ? [] : normalizeCatalogSelections(input.color, CATALOG_COLORS),
  };
}
/** 레이아웃 choices of one catalog tab: only the structures its templates really have. */
export function getCatalogLayoutOptions(service: CatalogService, kind: CatalogKind) {
  const used = new Map<string, CatalogItemLayout>(catalogDesigns.filter(design => design.service === service && design.kind === kind).map(design => [design.layoutKey, design.itemLayout]));
  return CATALOG_LAYOUT_FILTERS.flatMap(({ key, label }) => {
    const itemLayout = used.get(key);
    return itemLayout ? [{ key: key as CatalogLayoutKey, label, itemLayout }] : [];
  });
}
/** Keeps only the choices this tab offers; an older `list`/`album` link becomes its structures. */
export function resolveCatalogLayouts(layout: readonly CatalogLayoutFilter[], service: CatalogService, kind: CatalogKind): CatalogLayoutKey[] {
  return getCatalogLayoutOptions(service, kind).filter(option => layout.includes(option.key) || layout.includes(option.itemLayout)).map(option => option.key);
}
export function filterCatalogDesigns(service: CatalogService, kind: CatalogKind, filter: string | readonly string[] = 'all', layout: CatalogLayoutFilter | readonly CatalogLayoutFilter[] = 'all', facets: { mood?: CatalogMoodFilter | readonly CatalogMoodFilter[]; color?: CatalogColorFilter | readonly CatalogColorFilter[]; query?: string } = {}) {
  const search = normalizeCatalogSearch(facets.query);
  const selections = normalizeCatalogFilters({ industry: filter, layout: layout === "all" ? undefined : layout, ...facets }, kind);
  return catalogDesigns.filter(design => design.service === service && design.kind === kind)
    .filter(design => !selections.industry.length || selections.industry.some(key => CATALOG_INDUSTRIES.find(industry => industry.key === key)!.categories.some(category => design.categories.includes(category as TemplateCategoryKey))))
    .filter(design => !selections.layout.length || selections.layout.includes(design.itemLayout) || selections.layout.includes(design.layoutKey))
    .filter(design => !selections.mood.length || selections.mood.some(mood => design.moods.includes(mood)))
    .filter(design => !selections.color.length || selections.color.some(color => design.colors.includes(color)))
    .filter(design => !search || [design.name, ...(design.searchNames ?? [])].some(name => normalizeCatalogSearch(name).includes(search)));
}
