import { getTemplateCapabilities } from "./template-capabilities";
import {
  getTemplateType,
  getTemplateTypeLabel,
  getTemplateTypeShortDescription,
  getSupportedServices,
  isTemplateSupportedForService as isTemplateKeySupportedForService,
  type TemplateServiceType,
  type TemplateType,
} from "@/lib/template-types";

export const TEMPLATE_CATEGORIES = [
  {
    key: "cafe",
    label: "카페",
    templates: [
      { key: "cafe_design_a", label: "REAL MATCHA", design: "design_a" },
      { key: "cafe_real_matcha_paged_test", label: "리얼맛차 · 스크롤 테스트", design: "design_a" },

      { key: "cafe_mocha_forest_a", label: "MELLOW", design: "design_a" },
      { key: "cafe_sunday_line_a", label: "멜로크레마", design: "design_a" },
      { key: "cafe_van_gogh_a", label: "Van Gogh", design: "design_a" },
      { key: "cafe_brew_chapter_a", label: "브루 챕터", design: "design_a" },
      { key: "cafe_noir_a", label: "누아 메뉴", design: "design_a" },
      { key: "cafe_design_b", label: "Cafe Design B", design: "design_b" },
      { key: "cafe_design_c", label: "Cafe Design C", design: "design_c" },
    ],
  },
  {
    key: "display",
    label: "디스플레이",
    templates: [
      { key: "display_menu_a", label: "썸머 블루", design: "design_a" },
      { key: "display_burger_a", label: "RED BUN", design: "design_a" },
      { key: "display_bakery_a", label: "SLOW OVEN", design: "design_a" },
    ],
  },
  {
    key: "bakery",
    label: "베이커리",
    templates: [],
  },
  {
    key: "dessert",
    label: "디저트샵",
    templates: [],
  },
  {
    key: "restaurant",
    label: "식당",
    templates: [
      { key: "restaurant_onue_a", label: "온유 테이블", design: "design_a" },
      { key: "restaurant_gnq_a", label: "GNQ", design: "design_a" },
      { key: "restaurant_aged_hanwoo_a", label: "AGED HANWOO", design: "design_a" },
    ],
  },
  {
    key: "japanese",
    label: "일식",
    templates: [
      { key: "restaurant_aonami_a", label: "AONAMI", design: "design_a" },
      { key: "restaurant_hanago_a", label: "HANAGO", design: "design_a" },
      { key: "restaurant_toriclub_a", label: "TORICLUB", design: "design_a" },
    ],
  },
  {
    key: "fine_dining",
    label: "파인다이닝",
    templates: [
      { key: "dining_aube_table_a", label: "오브 테이블", design: "design_a" },
      { key: "dining_aube_table_b", label: "메종 마레", design: "design_b" },
      { key: "dining_saladia_a", label: "SALADIA", design: "design_a" },
      { key: "dining_suachu_a", label: "SUACHU", design: "design_a" },
      { key: "dining_artiplate_a", label: "ARTIPLATE", design: "design_a" },
      { key: "dining_maison_hazel_a", label: "MAISON HAZEL", design: "design_a" },
      { key: "dining_wild_crust_a", label: "WILD CRUST", design: "design_a" },
      { key: "fine_dining_design_a", label: "Fine Dining Design A", design: "design_a" },
      { key: "fine_dining_design_b", label: "Fine Dining Design B", design: "design_b" },
    ],
  },
  {
    key: "casual_dining",
    label: "캐주얼다이닝",
    templates: [
      { key: "casual_dining_design_a", label: "Casual Dining Design A", design: "design_a" },
      { key: "casual_dining_design_b", label: "Casual Dining Design B", design: "design_b" },
    ],
  },
  {
    key: "fast_food",
    label: "패스트푸드",
    templates: [
      { key: "fast_food_loop_bagel_a", label: "루프베이글", design: "design_a" },
      { key: "fast_food_pauls_burger_a", label: "PAUL'S BURGER", design: "design_a" },
      { key: "fast_food_design_a", label: "Fast Food Design A", design: "design_a" },
      { key: "fast_food_design_b", label: "Fast Food Design B", design: "design_b" },
    ],
  },
  {
    key: "brunch",
    label: "브런치",
    templates: [
      { key: "brunch_design_a", label: "Brunch Design A", design: "design_a" },
      { key: "brunch_design_b", label: "Brunch Design B", design: "design_b" },
    ],
  },
  {
    key: "pub_bar",
    label: "주점/바",
    templates: [
      { key: "cafe_round_focus_a", label: "ROSY ORANGE", design: "design_a" },
    ],
  },
  {
    key: "hair_salon",
    label: "미용실/헤어샵",
    templates: [],
  },
  {
    key: "nail_shop",
    label: "네일샵",
    templates: [],
  },
  {
    key: "beauty_esthetic",
    label: "피부관리/에스테틱",
    templates: [],
  },
  {
    key: "workshop_class",
    label: "공방/클래스",
    templates: [],
  },
  {
    key: "fitness_pt",
    label: "피트니스/PT",
    templates: [],
  },
  {
    key: "pet_shop",
    label: "펫샵/애견미용",
    templates: [],
  },
  {
    key: "clinic",
    label: "병원/클리닉",
    templates: [],
  },
  {
    key: "popup_event",
    label: "팝업/행사",
    templates: [],
  },
  {
    key: "etc",
    label: "기타",
    templates: [],
  },
] as const;

export const LEGACY_TEMPLATE_KEYS = ["design_a", "design_b", "design_c"] as const;

export type TemplateCategoryKey = (typeof TEMPLATE_CATEGORIES)[number]["key"];
export type TemplateCategoryFilterKey = TemplateCategoryKey | "all";
export type LegacyTemplateKey = (typeof LEGACY_TEMPLATE_KEYS)[number];
export type TemplateKey = (typeof TEMPLATE_CATEGORIES)[number]["templates"][number]["key"];
export type AnyTemplateKey = TemplateKey | LegacyTemplateKey;
export type TemplateDesignKey = (typeof TEMPLATE_CATEGORIES)[number]["templates"][number]["design"];
export type TemplateServiceKey = TemplateServiceType;
export type TemplateCatalogStatus = "available" | "coming_soon" | "hidden" | "retired";
export type { TemplateType };

const TEMPLATE_PREVIEW_ROUTE_KEY_BY_TEMPLATE_KEY: Partial<Record<TemplateKey, string>> = {
  cafe_design_a: "cafe_real_matcha_a",
  cafe_sunday_line_a: "cafe_sunday_roasters_a",
  cafe_van_gogh_a: "cafe_van_gogh_a",
  fast_food_loop_bagel_a: "fast_food_loop_bagel_a",
};

const TEMPLATE_KEY_BY_PREVIEW_ROUTE_KEY = Object.fromEntries(
  Object.entries(TEMPLATE_PREVIEW_ROUTE_KEY_BY_TEMPLATE_KEY).map(([templateKey, routeKey]) => [routeKey, templateKey]),
) as Record<string, TemplateKey>;

export const BASIC_TEMPLATE_CATEGORY_GROUPS = [
  { key: "cafe_bakery", label: "카페·베이커리", categoryKeys: ["cafe", "bakery", "dessert"] },
  { key: "food_dining", label: "레스토랑·다이닝", categoryKeys: ["restaurant", "brunch", "casual_dining", "fine_dining"] },
  { key: "japanese", label: "일식", categoryKeys: ["japanese"] },
  { key: "pub_bar", label: "바·주점", categoryKeys: ["pub_bar"] },
  { key: "fast_food", label: "패스트푸드·분식", categoryKeys: ["fast_food"] },
] as const satisfies readonly {
  key: string;
  label: string;
  categoryKeys: readonly TemplateCategoryKey[];
}[];

export type BasicTemplateCategoryGroupKey = (typeof BASIC_TEMPLATE_CATEGORY_GROUPS)[number]["key"];

export function getTemplateCategoryKeysForBasicGroup(groupKey: BasicTemplateCategoryGroupKey): readonly TemplateCategoryKey[] {
  return BASIC_TEMPLATE_CATEGORY_GROUPS.find((group) => group.key === groupKey)?.categoryKeys ?? BASIC_TEMPLATE_CATEGORY_GROUPS[0].categoryKeys;
}

export function getBasicTemplateCategoryGroupLabel(groupKey: BasicTemplateCategoryGroupKey) {
  return BASIC_TEMPLATE_CATEGORY_GROUPS.find((group) => group.key === groupKey)?.label ?? BASIC_TEMPLATE_CATEGORY_GROUPS[0].label;
}

export function getBasicTemplateCategoryLabel(categoryKey?: string | null) {
  const matchedGroup = BASIC_TEMPLATE_CATEGORY_GROUPS.find((group) =>
    group.categoryKeys.some((key) => key === categoryKey)
  );

  return matchedGroup?.label ?? BASIC_TEMPLATE_CATEGORY_GROUPS[0].label;
}

export const DISPLAY_TEMPLATE_CATEGORY_GROUPS = [
  { key: "display_cafe_bakery", label: "카페/베이커리", categoryKeys: ["display", "cafe", "bakery", "dessert"] },
  { key: "display_food_dining", label: "음식점/다이닝", categoryKeys: ["restaurant", "brunch", "casual_dining", "fine_dining", "pub_bar"] },
  { key: "display_fast_food", label: "패스트푸드/분식", categoryKeys: ["fast_food"] },
  { key: "display_foodcourt", label: "푸드코트/복합매장", categoryKeys: [] },
] as const satisfies readonly {
  key: string;
  label: string;
  categoryKeys: readonly TemplateCategoryKey[];
}[];

export type DisplayTemplateCategoryGroupKey = (typeof DISPLAY_TEMPLATE_CATEGORY_GROUPS)[number]["key"];

export function getTemplateCategoryKeysForDisplayGroup(groupKey: DisplayTemplateCategoryGroupKey): readonly TemplateCategoryKey[] {
  return DISPLAY_TEMPLATE_CATEGORY_GROUPS.find((group) => group.key === groupKey)?.categoryKeys ?? DISPLAY_TEMPLATE_CATEGORY_GROUPS[0].categoryKeys;
}

export function getDisplayTemplateCategoryLabel(categoryKey?: string | null) {
  const matchedGroup = DISPLAY_TEMPLATE_CATEGORY_GROUPS.find((group) =>
    group.categoryKeys.some((key) => key === categoryKey)
  );

  return matchedGroup?.label ?? DISPLAY_TEMPLATE_CATEGORY_GROUPS[0].label;
}

const templateToneByDesign: Record<TemplateDesignKey, "light" | "warm" | "dark"> = {
  design_a: "light",
  design_b: "warm",
  design_c: "dark",
};

const templateBadgeByDesign: Record<TemplateDesignKey, string> = {
  design_a: "추천",
  design_b: "비주얼",
  design_c: "프리미엄",
};

const templateDescriptionByDesign: Record<TemplateDesignKey, string> = {
  design_a: "깔끔하고 범용적인 기본 메뉴판 템플릿입니다. 메뉴 수가 많아도 빠르게 훑어보기 좋습니다.",
  design_b: "대표 이미지와 추천 메뉴를 강조하는 템플릿입니다. 사진 중심 메뉴판에 어울립니다.",
  design_c: "코스, 스토리, 브랜드 분위기를 차분하게 보여주는 프리미엄 다이닝 템플릿입니다.",
};

const templateDescriptionByKey: Partial<Record<string, string>> = {
  restaurant_onue_a: "따뜻한 배경 위의 흰 패널과 첫 패널 상단의 대표영역으로 구성한 레스토랑 다이닝 메뉴판입니다.",
  cafe_design_a: "선명한 그린 포인트와 맛차 시그니처 메뉴를 중심으로 구성한 카페 메뉴판입니다.",
  cafe_mocha_forest_a: "자주색 배경과 연한 노랑 글자, 상단 로고로 구성한 카페/베이커리 메뉴판입니다.",
  cafe_sunday_line_a: "선명한 블루와 Alata 영문 서체, 크림 라떼 이미지를 담은 멜로크레마 카페 메뉴판입니다.",
  cafe_van_gogh_a: "흰 지면에 붉은 디스플레이 서체와 가는 구분선으로 파스타·피자를 정갈하게 보여주는 이탈리안 트라토리아 메뉴판입니다.",
  restaurant_aonami_a: "흰 지면에 남색 글자, 위아래 물결무늬 띠와 금색 도미 로고로 구성한 일식 메뉴판입니다. 스시·사시미부터 덮밥과 사케까지 많은 메뉴를 한눈에 보여줍니다.",
  restaurant_hanago_a: "메뉴마다 큰 사진을 보여주는 앨범형 일식 메뉴판입니다. 흰 지면과 남색 글자, 위아래 물결무늬 띠에 금색 국화 로고를 더해 사시미와 스시, 덮밥을 먹음직스럽게 담아냅니다.",
  fast_food_pauls_burger_a: "빨간 상단에 흰 필기체 로고를 얹은 앨범형 버거 메뉴판입니다. 하얀 지면에 빨간 접시에 담은 버거와 사이드 사진을 크게 보여주는 미국식 레트로 스타일입니다.",
  restaurant_gnq_a: "아이보리 지면에 빨간 붓글씨 간판과 초록 겹선을 얹은 앨범형 메뉴판입니다. 딤섬과 면, 덮밥 사진을 큼직하게 보여주는 홍콩·대만 식당 스타일입니다.",
  restaurant_toriclub_a: "하얀 지면에 검은 손글씨 로고와 펜 그림을 얹은 앨범형 메뉴판입니다. 가는 선으로 나눈 인쇄물 같은 구성으로 꼬치와 안주, 술을 담백하게 보여줍니다.",
  restaurant_aged_hanwoo_a: "검은 대표 사진 곁에 상아색 지면을 둔 앨범형 메뉴판입니다. 숙성한우의 결과 마블링을 큰 사진으로 보여주고, 부위와 중량을 차분하게 정리합니다.",
  cafe_round_focus_a: "오렌지 그라데이션 브랜드 영역을 중앙 축에 두고 칵테일과 하이볼, 바 푸드를 좌우로 나누는 바·주점 메뉴판입니다.",
  fast_food_loop_bagel_a: "블루 체커보드 포인트와 베이글 사진을 중심으로 구성한 밝고 경쾌한 패스트푸드 메뉴판입니다.",
  cafe_brew_chapter_a: "메뉴 페이지를 장처럼 넘기며 보는 멀티 페이지 카페 메뉴판입니다.",
  dining_aube_table_a: "커버와 여러 메뉴 페이지로 코스의 흐름을 섬세하게 보여주는 파인다이닝 메뉴판입니다.",
  dining_aube_table_b: "버건디 사이드 메뉴와 크림색 지면, 갈색 영문 제목으로 인쇄 메뉴판처럼 구성한 모던 프렌치 멀티페이지 메뉴판입니다.",
  dining_saladia_a: "연한 크림빛 지면에 둥근 사진 타일과 라임색 포인트를 더한 앨범형 다이닝 메뉴판입니다. 왼쪽 메뉴에서 샐러드와 브런치, 음료를 골라 볼 수 있습니다.",
  dining_suachu_a: "붉은 붓 자국 위에 요리 사진을 올린 앨범형 다이닝 메뉴판입니다. 진홍빛 커버와 한지 같은 지면으로 고급 중식당의 코스와 요리를 한 장씩 보여줍니다.",
  dining_artiplate_a: "단색 타일 위에 접시를 올린 앨범형 다이닝 메뉴판입니다. 주황빛 레트로 제목과 적갈색 왼쪽 메뉴로 브런치와 파스타, 디저트를 경쾌하게 보여줍니다.",
  dining_maison_hazel_a: "검은 글씨와 손으로 그린 듯한 일러스트로 구성한 리스트형 다이닝 메뉴판입니다. 촛불을 켠 커버와 가운데 정렬한 지면으로 정통 프렌치 코스를 차분하게 보여줍니다.",
  dining_wild_crust_a: "하얀 지면에 포카치아 샌드위치 사진을 크게 올린 앨범형 다이닝 메뉴판입니다. 손글씨 로고와 영문 글씨로 자유로운 샌드위치 카페 분위기를 담았습니다.",
  cafe_noir_a: "화이트 배경과 절제된 타이포그래피로 구성한 에디토리얼 카페 메뉴판입니다.\n커피와 디저트 메뉴를 여러 열로 정갈하게 보여줍니다.",
  display_menu_a: "시원하고 선명한 화면 구성이 돋보이는 디스플레이 템플릿입니다.\n카페와 베이커리 매장의 메뉴를 TV·모니터에 보기 좋게 보여줍니다.",
  display_burger_a: "흰 바탕에 빨간 글자와 큼직한 메뉴 사진을 올린 앨범형 디스플레이 템플릿입니다.\n버거와 핫도그, 사이드, 음료를 메뉴 포스터와 함께 경쾌하게 보여줍니다.",
  display_bakery_a: "가는 글자와 얇은 구분선으로 정돈한 리스트형 디스플레이 템플릿입니다.\n대형 카페와 베이커리, 브런치 매장의 많은 메뉴를 사진과 함께 차분하게 보여줍니다.",
};

const templatePreviewImageByKey: Partial<Record<string, string>> = {
  restaurant_onue_a: "/menu-templates/dining_aube_table_a/aube-table-cover.png",
  cafe_design_a: "/menu-templates/cafe_design_a/black-sesame-featured.jpg",
  dining_aube_table_a: "/menu-templates/dining_aube_table_a/aube-table-cover.png",
  display_menu_a: "/menu-templates/display_menu_a/summer-blue-grapefruit-ade.webp",
  display_burger_a: "/menu-templates/display_burger_a/split-hot-dogs.webp",
  display_bakery_a: "/menu-templates/display_bakery_a/split-brunch.webp",
};

const availableTemplateKeys = [
  "restaurant_onue_a",
  "cafe_design_a",
  "cafe_mocha_forest_a",
  "cafe_sunday_line_a",
  "cafe_van_gogh_a",
  "restaurant_aonami_a",
  "restaurant_hanago_a",
  "fast_food_pauls_burger_a",
  "restaurant_gnq_a",
  "restaurant_toriclub_a",
  "restaurant_aged_hanwoo_a",
  "fast_food_loop_bagel_a",
  "dining_aube_table_a",
  "dining_aube_table_b",
  "dining_saladia_a",
  "dining_suachu_a",
  "dining_artiplate_a",
  "dining_maison_hazel_a",
  "dining_wild_crust_a",
  "display_menu_a",
  "display_burger_a",
  "display_bakery_a",
] as const satisfies readonly string[];
const hiddenTemplateKeys = ["cafe_real_matcha_paged_test"] as const satisfies readonly string[];
// Retired templates keep their renderer keys for saved menus and direct previews.
const retiredTemplateKeys = ["cafe_noir_a", "cafe_brew_chapter_a", "cafe_round_focus_a"] as const satisfies readonly string[];

const featuredHomeTemplateKeys = [
  "cafe_design_a",
  "cafe_design_b",
  "cafe_design_c",
  "casual_dining_design_a",
] as const satisfies readonly string[];

const featuredBasicTemplateKeys = [
  "cafe_design_a",
  "cafe_design_b",
  "cafe_design_c",
  "fine_dining_design_a",
  "casual_dining_design_a",
  "fast_food_design_a",
  "brunch_design_a",
] as const satisfies readonly string[];

const featuredDisplayTemplateKeys = [
  "display_menu_a",
  "display_burger_a",
  "display_bakery_a",
] as const satisfies readonly string[];

function getTemplateCatalogStatus(templateKey: string): TemplateCatalogStatus {
  if (retiredTemplateKeys.includes(templateKey as (typeof retiredTemplateKeys)[number])) return "retired";
  if (hiddenTemplateKeys.includes(templateKey as (typeof hiddenTemplateKeys)[number])) return "hidden";
  return availableTemplateKeys.includes(templateKey as (typeof availableTemplateKeys)[number]) ? "available" : "coming_soon";
}

export const templateCategoryFilters = [
  { key: "all", label: "전체" },
  ...TEMPLATE_CATEGORIES.map((category) => ({ key: category.key, label: category.label })),
] as const;

export const templateCatalog = TEMPLATE_CATEGORIES.flatMap((category) =>
  category.templates.map((template, templateIndex) => {
    const templateType = getTemplateType(template.key);
    const supportedServices = getSupportedServices(template.key);
    const primaryService: TemplateServiceKey = supportedServices.includes("display") && !supportedServices.includes("basic")
      ? "display"
      : "basic";
    const status = getTemplateCatalogStatus(template.key);

    return {
      key: template.key,
      templateKey: template.key,
      service: primaryService,
      serviceLabel: primaryService === "display" ? "디스플레이" : getTemplateCapabilities(template.key).multiPage?.enabled ? "다이닝" : "베이직",
      name: template.label,
      displayName: template.label,
      label: template.label,
      template_category: category.key,
      categoryLabel: category.label,
      design: template.design,
      description: templateType === "price_list"
        ? getTemplateTypeShortDescription("price_list")
        : templateDescriptionByKey[template.key] ?? templateDescriptionByDesign[template.design],
      categories: [category.key],
      categoryLabels: [category.label],
      badge: templateBadgeByDesign[template.design],
      template_type: templateType,
      templateType,
      templateTypeLabel: getTemplateTypeLabel(templateType),
      supported_services: supportedServices,
      supportedServices,
      status,
      active: status === "available",
      featuredHome: featuredHomeTemplateKeys.includes(template.key as (typeof featuredHomeTemplateKeys)[number]),
      featuredBasic: featuredBasicTemplateKeys.includes(template.key as (typeof featuredBasicTemplateKeys)[number]),
      featuredDisplay: featuredDisplayTemplateKeys.includes(template.key as (typeof featuredDisplayTemplateKeys)[number]),
      sortOrder: TEMPLATE_CATEGORIES.findIndex((entry) => entry.key === category.key) * 100 + templateIndex,
      thumbnailTone: templateToneByDesign[template.design],
      thumbnailUrl: null,
      previewImage: templatePreviewImageByKey[template.key] ?? null,
    };
  })
);

export const TEMPLATE_CATALOG = templateCatalog;

export type TemplateCatalogItem = (typeof templateCatalog)[number];

export const templateKeys = templateCatalog.map((template) => template.key) as TemplateKey[];
export const templateCategoryKeys = TEMPLATE_CATEGORIES.map((category) => category.key) as TemplateCategoryKey[];

export function isTemplateCategoryKey(value: string): value is TemplateCategoryKey {
  return templateCategoryKeys.includes(value as TemplateCategoryKey);
}

export function isLegacyTemplateKey(value: string): value is LegacyTemplateKey {
  return LEGACY_TEMPLATE_KEYS.includes(value as LegacyTemplateKey);
}

export function isValidTemplateKey(value: string): value is TemplateKey {
  return templateKeys.includes(value as TemplateKey);
}

export function getTemplatePreviewRouteKey(templateKey: string): string {
  return TEMPLATE_PREVIEW_ROUTE_KEY_BY_TEMPLATE_KEY[templateKey as TemplateKey] ?? templateKey;
}

export function resolveTemplatePreviewRouteKey(routeKey: string): TemplateKey | null {
  if (isValidTemplateKey(routeKey)) return routeKey;
  return TEMPLATE_KEY_BY_PREVIEW_ROUTE_KEY[routeKey] ?? null;
}

export function isKnownTemplateKey(value: string): value is AnyTemplateKey {
  return isValidTemplateKey(value) || isLegacyTemplateKey(value);
}

export function getTemplateCategoryLabel(categoryKey?: string | null) {
  return TEMPLATE_CATEGORIES.find((category) => category.key === categoryKey)?.label ?? "카페";
}

export function getTemplateCategoryFromKey(templateKey?: string | null): TemplateCategoryKey | null {
  if (!templateKey) return null;

  const matchedTemplate = templateCatalog.find((template) => template.key === templateKey);
  if (matchedTemplate) return matchedTemplate.template_category;

  if (templateKey.startsWith("cafe_")) return "cafe";
  if (templateKey.startsWith("display_")) return "display";
  if (templateKey.startsWith("bakery_")) return "bakery";
  if (templateKey.startsWith("dessert_")) return "dessert";
  if (templateKey.startsWith("restaurant_")) return "restaurant";
  if (templateKey.startsWith("japanese_")) return "japanese";
  if (templateKey.startsWith("fine_dining_")) return "fine_dining";
  if (templateKey.startsWith("casual_dining_")) return "casual_dining";
  if (templateKey.startsWith("fast_food_")) return "fast_food";
  if (templateKey.startsWith("brunch_")) return "brunch";
  if (templateKey.startsWith("pub_bar_")) return "pub_bar";
  if (templateKey.startsWith("hair_salon_")) return "hair_salon";
  if (templateKey.startsWith("nail_shop_")) return "nail_shop";
  if (templateKey.startsWith("beauty_esthetic_")) return "beauty_esthetic";
  if (templateKey.startsWith("workshop_class_")) return "workshop_class";
  if (templateKey.startsWith("fitness_pt_")) return "fitness_pt";
  if (templateKey.startsWith("pet_shop_")) return "pet_shop";
  if (templateKey.startsWith("clinic_")) return "clinic";
  if (templateKey.startsWith("popup_event_")) return "popup_event";
  if (templateKey.startsWith("etc_")) return "etc";

  return null;
}

export function getTemplateByKey(templateKey?: string | null, templateCategory?: string | null) {
  const normalizedKey = normalizeTemplateKey(templateKey, templateCategory);
  return templateCatalog.find((template) => template.key === normalizedKey) ?? templateCatalog[0];
}

export function normalizeTemplateKey(templateKey?: string | null, templateCategory?: string | null): TemplateKey {
  const key = templateKey?.trim() ?? "";
  if (isValidTemplateKey(key)) return key;

  const category = isTemplateCategoryKey(templateCategory ?? "") ? (templateCategory as TemplateCategoryKey) : "cafe";
  if (isLegacyTemplateKey(key)) {
    const candidate = `${category}_${key}` as TemplateKey;
    return isValidTemplateKey(candidate) ? candidate : `${category}_design_a` as TemplateKey;
  }

  return "cafe_design_a";
}

export function getTemplateDisplayName(templateKey?: string | null, templateCategory?: string | null) {
  const template = getTemplateByKey(templateKey, templateCategory);
  return `${getTemplateCategoryLabel(template.template_category)} / ${template.label}`;
}

export function getTemplateDesignKey(templateKey?: string | null, templateCategory?: string | null): TemplateDesignKey {
  return getTemplateByKey(templateKey, templateCategory).design;
}

function sortTemplateCatalogItems(templates: readonly TemplateCatalogItem[]): TemplateCatalogItem[] {
  return [...templates].sort((left, right) => left.sortOrder - right.sortOrder);
}

export function getAllTemplates(): TemplateCatalogItem[] {
  return sortTemplateCatalogItems(TEMPLATE_CATALOG);
}

export function getTemplatesForService(serviceType: TemplateServiceType): TemplateCatalogItem[] {
  return getAllTemplates().filter((template) => template.supportedServices.includes(serviceType));
}

export function getAvailableTemplatesForService(serviceType: TemplateServiceType): TemplateCatalogItem[] {
  return getTemplatesForService(serviceType).filter((template) => template.status === "available");
}

export function getFeaturedTemplatesForHome(): TemplateCatalogItem[] {
  return getAllTemplates().filter((template) => template.featuredHome && template.status !== "hidden" && template.status !== "retired");
}

export function getFeaturedTemplatesForBasicPage(): TemplateCatalogItem[] {
  return getAllTemplates().filter((template) => (
    template.featuredBasic &&
    template.status !== "hidden" &&
    template.status !== "retired" &&
    template.supportedServices.includes("basic")
  ));
}

export function getFeaturedTemplatesForDisplayPage(): TemplateCatalogItem[] {
  return getAllTemplates().filter((template) => (
    template.featuredDisplay &&
    template.status !== "hidden" &&
    template.status !== "retired" &&
    template.templateType !== "schedule" &&
    template.supportedServices.includes("display")
  ));
}

export function isTemplateSupportedForService(templateKey: string | null | undefined, serviceType: TemplateServiceType): boolean {
  return isTemplateKeySupportedForService(templateKey, serviceType);
}
