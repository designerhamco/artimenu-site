import type { StarterItem, StarterPreset } from "@/lib/menu-starter-presets";

/**
 * AGED HANWOO (2026-12-30): a designer album for aged beef restaurants, on the standard first-column album. A near-black rail
 * with three product photos beside an ivory page; copper is used for the small type only.
 */
const BLACK = "#0F0C0B", IVORY = "#E9E5DF", INK = "#1B1614", COPPER = "#8F4A24";
const asset = (name: string) => `/menu-templates/restaurant_aged_hanwoo_a/${name}.webp`;
const dish = (key: string, name: string, set_name: string, price: number, description: string, options: Partial<StarterItem> = {}): StarterItem =>
  ({ key, name, set_name, price, description, image_url: asset(key), ...options });
const page = "main-menu";
const categories: StarterPreset["pages"][number]["categories"] = [
  { key: "aged", name: "숙성한우", section_key: "main_menu", description: "1℃에서 21일 이상 천천히 숙성했어요", items: [
    dish("sirloin", "숙성 등심", "Aged Sirloin", 48000, "진한 육향과 고른 마블링이 살아 있는 등심", { price_note: "130g", badge_label: "추천" }),
    dish("tenderloin", "숙성 안심", "Aged Tenderloin", 52000, "결이 고와 가장 부드럽고 담백한 안심", { price_note: "130g" }),
    dish("striploin", "숙성 채끝", "Aged Striploin", 50000, "고소한 지방과 쫄깃한 식감이 어우러진 채끝", { price_note: "130g" }),
    dish("chuck-flap-tail", "숙성 살치살", "Aged Chuck Flap Tail", 55000, "눈꽃처럼 고운 마블링이 입안에서 녹는 살치살", { price_note: "130g" }),
    dish("ribeye-cap", "새우살", "Ribeye Cap", 58000, "소 한 마리에서 조금만 나오는 진한 풍미의 부위", { price_note: "130g" }),
    dish("short-rib", "꽃갈비", "Short Rib", 62000, "다이아몬드 칼집을 넣어 부드럽게 구워지는 갈비", { price_note: "150g" }),
  ] },
  { key: "meals", name: "단품과 식사", section_key: "main_menu", items: [
    dish("tomahawk", "토마호크", "Tomahawk Steak", 168000, "뼈째 숙성해 여럿이 함께 즐기는 대표 메뉴", { price_note: "800g" }),
    dish("yukhoe", "한우 육회", "Hanwoo Tartare", 38000, "신선한 우둔살에 배와 잣, 노른자를 곁들인 육회", { price_note: "150g", badge_label: "인기" }),
    dish("doenjang-stew", "한우 된장찌개", "Beef Doenjang Stew", 12000, "한우 차돌과 두부를 넣어 구수하게 끓인 찌개"),
    dish("naengmyeon", "평양냉면", "Pyongyang Naengmyeon", 15000, "맑은 양지 육수에 메밀면을 만 슴슴한 냉면"),
    dish("brisket-fried-rice", "차돌 깍두기볶음밥", "Brisket Kimchi Rice", 13000, "차돌 기름에 깍두기를 볶아 낸 고소한 마무리"),
    dish("steamed-egg", "폭탄 달걀찜", "Steamed Egg", 8000, "뚝배기에 봉긋하게 부풀려 낸 부드러운 달걀찜"),
  ] },
  { key: "drinks", name: "음료와 주류", section_key: "dessert_drink", items: [
    dish("red-wine", "하우스 레드 와인", "House Red Wine", 16000, "한우의 고소함과 잘 어울리는 묵직한 레드", { price_note: "GLASS" }),
    dish("soju", "증류식 소주", "Distilled Soju", 32000, "쌀로 빚어 향이 맑고 끝이 깨끗한 소주", { price_note: "375ml" }),
    dish("yuzu-highball", "유자 하이볼", "Yuzu Highball", 13000, "고흥 유자의 향긋함을 더한 산뜻한 하이볼"),
    dish("pear-tea", "배숙차", "Pear Ginger Tea", 8000, "배와 생강을 은은하게 달여 입안을 정리하는 차"),
  ] },
];

export const AGED_HANWOO_STARTER: StarterPreset = {
  key: "restaurant",
  sample_items_visible: true,
  template_key: "restaurant_aged_hanwoo_a",
  site: {
    restaurant_name: "AGED HANWOO",
    restaurant_category: "숙성 한우 전문점",
    restaurant_type: "restaurant",
    menu_cover_label: "",
    intro_title: "AGED HANWOO",
    intro_description: "저온에서 천천히 숙성한 한우를 부위별로 내는 한우 전문점입니다.",
    brand_description: "1℃ 저온에서 천천히 숙성해 한우 본연의 깊은 맛을 끌어올립니다.",
    menu_cover_title: "AGED HANWOO",
    menu_cover_description: "저온에서 천천히 숙성한 한우를 부위별로 내는 한우 전문점입니다.",
    about_description: "등급과 마블링을 꼼꼼히 살펴 고른 한우만 숙성합니다.",
    opening_hours: "매일 11:30 - 22:00",
    restaurant_address: "",
    restaurant_phone: "",
    cover_image_url: "",
    logo_url: "",
    logo_path: null,
    settings: {
      footer_notice_1: "마지막 주문 21:00",
      footer_notice_2: "소고기 원산지: 국내산 한우",
      footer_notice_3: "Instagram · @aged.hanwoo",
      typography: { korean_font_key: "gowun-batang", english_font_key: "lora", font_size_scale_key: "m" },
    },
  },
  menu_cover_enabled: true,
  menu_cover_visible_pc: true,
  menu_cover_visible_tablet: true,
  menu_cover_visible_mobile: true,
  featured_slides: [
    { id: "aged-hanwoo-featured-sirloin", image_url: asset("hero-1"), image_path: null, featured_item_key: "sirloin", featured_item_name: "숙성 등심", sort_order: 0 },
    { id: "aged-hanwoo-featured-tomahawk", image_url: asset("hero-2"), image_path: null, featured_item_key: "tomahawk", featured_item_name: "토마호크", sort_order: 1 },
    { id: "aged-hanwoo-featured-yukhoe", image_url: asset("hero-3"), image_path: null, featured_item_key: "yukhoe", featured_item_name: "한우 육회", sort_order: 2 },
  ],
  widgets: [],
  decorations: { categoryUnderline: { visible: true, width: 1, color: INK }, categoryDivider: { visible: false } },
  design_overrides: {
    backgroundColor: IVORY,
    auxiliaryBackgroundColor: BLACK,
    koreanFont: "gowun-batang",
    englishFont: "lora",
    textColorGroupsVersion: 2,
    textColors: { brand: IVORY, category: INK, product: INK, price: INK, representative: IVORY, supporting: COPPER, information: "#5E534B" },
    chipColors: { generalBackground: COPPER, generalText: "#FFFFFF", saleBackground: INK, saleText: "#FFFFFF" },
  },
  time_sales: [
    { key: "striploin-today", name: "숙성 채끝 오늘 할인", schedule_type: "once", duration_minutes: 120, badge_text: "오늘의 부위", badge_background_color: INK,
      time_display_mode: "countdown", targets: [{ target_item_key: "striploin", target_item_name: "숙성 채끝", sale_price: 44000 }] },
    { key: "red-wine-evening", name: "하우스 와인 평일 할인", schedule_type: "once", badge_text: "평일 할인", badge_background_color: INK,
      time_display_mode: "message", time_display_text: "평일 오후 5시–7시", targets: [{ target_item_key: "red-wine", target_item_name: "하우스 레드 와인", sale_price: 12000 }] },
  ],
  mixed_content_order: categories.map((category, index) => ({ block_type: "category", page_key: page, category_key: category.key!, sort_order: index, visible: true })),
  chefs: [],
  events: [],
  socialLinks: [],
  pages: [{ key: page, title: "메뉴 페이지 1", legacy_section_key: "main_menu", categories }],
};
