import type { StarterItem, StarterPreset } from "@/lib/menu-starter-presets";

/**
 * AONAMI (2026-12-30): a printed Japanese menu on the shared top-row list shell. Only values an owner can set
 * (logo, colours, fonts, chips, decorations, pattern band) give it its look. Text only: dishes start without pictures.
 */
const NAVY = "#234A73";
const RED = "#BF3238";
const dish = (key: string, name: string, price: number, description = "", options: Partial<StarterItem> = {}): StarterItem =>
  ({ key, name, price, description, image_url: null, ...options });
const sake = (key: string, name: string, glass: number, bottle: number, description: string) =>
  dish(key, name, glass, description, { price_column_values: [{ key: "glass", price: glass }, { key: "bottle", price: bottle }] });
const roll = (key: string, name: string, price: number, description: string) => dish(key, name, price, description, { price_note: "8 PCS" });
const page = "main-menu";
const categories: StarterPreset["pages"][number]["categories"] = [
  { key: "appetizer", name: "APPETIZER", section_key: "main_menu", items: [
    dish("edamame", "에다마메", 5000),
    dish("tako-wasabi", "타코 와사비", 8000, "", { badge_label: "인기" }),
    dish("agedashi-tofu", "아게다시 도후", 9000),
    dish("nasu-dengaku", "나스 덴가쿠", 10000),
    dish("chawanmushi", "자완무시", 6000),
    dish("karaage", "치킨 가라아게", 14000),
  ] },
  { key: "sashimi", name: "SASHIMI", section_key: "main_menu", items: [
    dish("sashimi-moriawase", "모둠 사시미", 48000, "그날 들어온 생선 다섯 가지를 두툼하게 썰어 한 접시에", { badge_label: "추천" }),
    dish("sake-sashimi", "연어 사시미", 24000, "저온에서 하루 숙성해 부드럽고 고소한 연어"),
    dish("hirame-usuzukuri", "광어 우스즈쿠리", 28000, "얇게 뜬 광어에 폰즈와 실파를 곁들인 산뜻한 맛"),
    dish("hotate-sashimi", "가리비 관자", 22000, "두툼한 북해도산 관자에 유자 소금을 살짝"),
  ] },
  { key: "sushi", name: "SUSHI", section_key: "main_menu", description: "모든 스시는 두 점씩 나옵니다", items: [
    dish("sushi-sake", "연어", 7000, "", { set_name: "SHAKE" }),
    dish("sushi-hirame", "광어", 8000, "", { set_name: "HIRAME" }),
    dish("sushi-akami", "참치 붉은살", 9000, "", { set_name: "AKAMI" }),
    dish("sushi-otoro", "참치 뱃살", 16000, "", { set_name: "OTORO" }),
    dish("sushi-hotate", "가리비", 8000, "", { set_name: "HOTATE" }),
    dish("sushi-amaebi", "단새우", 9000, "", { set_name: "AMAEBI" }),
    dish("sushi-unagi", "장어", 9000, "", { set_name: "UNAGI" }),
    dish("sushi-tamago", "달걀", 5000, "", { set_name: "TAMAGO" }),
  ] },
  { key: "maki", name: "MAKIMONO", section_key: "main_menu", items: [
    roll("salmon-avocado-roll", "연어 아보카도 롤", 19000, "연어와 아보카도를 말아 참깨를 듬뿍 묻힌 롤"),
    roll("spicy-tuna-roll", "스파이시 참치 롤", 18000, "매콤하게 버무린 참치에 바삭한 튀김을 더한 롤"),
    roll("ebi-ten-roll", "새우튀김 롤", 17000, "갓 튀긴 새우를 통째로 말아 낸 바삭한 롤"),
    roll("futomaki", "후토마키", 21000, "달걀과 참치, 박고지를 넣어 두툼하게 만 김밥"),
  ] },
  { key: "donburi", name: "DONBURI", section_key: "dessert_drink", items: [
    dish("kaisen-don", "카이센동", 24000, "참치와 연어, 단새우, 연어알을 가득 올린 해산물 덮밥"),
    dish("sake-don", "사케동", 17000, "간장에 재운 연어와 양파, 와사비를 올린 연어 덮밥"),
    dish("unagi-don", "우나기동", 29000, "숯불에 구운 민물장어에 달콤한 소스를 바른 덮밥"),
    dish("katsu-don", "가츠동", 13000, "두툼한 돈가스를 달걀과 양파로 촉촉하게 덮은 한 그릇"),
  ] },
  { key: "dessert", name: "DESSERT", section_key: "dessert_drink", items: [
    dish("matcha-ice-cream", "말차 아이스크림", 5000),
    dish("warabi-mochi", "와라비 모찌", 7000),
    dish("yuzu-sorbet", "유자 셔벗", 6000),
    dish("dorayaki", "도라야키", 5000),
  ] },
  { key: "sake", name: "SAKE", section_key: "dessert_drink", price_columns: [{ key: "glass", label: "GLASS" }, { key: "bottle", label: "BOTTLE" }], items: [
    sake("junmai", "준마이", 9000, 58000, "쌀의 감칠맛이 또렷한 담백한 술"),
    sake("junmai-ginjo", "준마이 긴조", 12000, 78000, "은은한 과실 향이 도는 산뜻한 술"),
    sake("junmai-daiginjo", "준마이 다이긴조", 16000, 110000, "맑고 화사한 향이 길게 남는 술"),
    sake("nigori", "니고리", 11000, 68000, "쌀 앙금이 남아 부드럽고 달콤한 술"),
  ] },
  { key: "drink", name: "DRINK", section_key: "dessert_drink", items: [
    dish("draft-beer", "생맥주", 7000),
    dish("yuzu-highball", "유자 하이볼", 9000),
    dish("umeshu-soda", "매실주 소다", 9000),
    dish("hojicha", "호지차", 4000),
  ] },
];

export const AONAMI_STARTER: StarterPreset = {
  key: "restaurant",
  sample_items_visible: true,
  template_key: "restaurant_aonami_a",
  site: {
    restaurant_name: "AONAMI",
    restaurant_category: "일식",
    restaurant_type: "japanese",
    menu_cover_label: "",
    intro_title: "AONAMI",
    intro_description: "제철 생선과 따뜻한 밥으로 정성껏 쥐는 동네 스시야입니다.",
    brand_description: "매일 아침 들여온 제철 생선과 따뜻한 밥으로 한 점씩 정성껏 쥡니다. 스시와 사케를 편안하게 즐기는 동네 스시야입니다.",
    menu_cover_title: "AONAMI",
    menu_cover_description: "제철 생선과 따뜻한 밥으로 정성껏 쥐는 동네 스시야입니다.",
    about_description: "그날 가장 좋은 생선을 골라 단정한 한 접시로 냅니다.",
    opening_hours: "매일 11:30 - 22:00",
    restaurant_address: "",
    restaurant_phone: "",
    cover_image_url: "",
    logo_url: "/menu-templates/restaurant_aonami_a/aonami-logo.png",
    logo_path: null,
    settings: {
      logo_replaces_name: true,
      footer_notice_1: "브레이크 타임 15:00 – 17:00",
      footer_notice_2: "생선은 매일 조금씩 달라져요.",
      footer_notice_3: "Instagram · @aonami.sushi",
      typography: { korean_font_key: "pretendard", english_font_key: "oswald", font_size_scale_key: "m" },
    },
  },
  menu_cover_enabled: false,
  menu_cover_visible_pc: false,
  menu_cover_visible_tablet: false,
  menu_cover_visible_mobile: false,
  featured_slides: [],
  widgets: [],
  decorations: {
    priceLeader: { visible: true, width: 1, style: "dotted", color: "#8C97A3" },
    categoryUnderline: { visible: false },
    categoryDivider: { visible: false },
    itemDivider: { visible: false },
    columnDivider: { visible: false },
  },
  design_overrides: {
    backgroundColor: "#FFFFFF",
    koreanFont: "pretendard",
    englishFont: "oswald",
    textColorGroupsVersion: 2,
    textColors: { brand: NAVY, category: NAVY, product: "#1C1C1C", price: "#1C1C1C", representative: "#4A4A4A", supporting: "#666666", information: "#666666" },
    // General chips read as plain red words, like the "Recommended" mark on a printed menu.
    chipColors: { generalBackground: "#FFFFFF", generalText: RED, saleBackground: RED, saleText: "#FFFFFF" },
  },
  time_sales: [
    { key: "salmon-roll-today", name: "연어 아보카도 롤 오늘 할인", schedule_type: "once", duration_minutes: 90, badge_text: "오늘만", badge_background_color: RED,
      time_display_mode: "countdown", targets: [{ target_item_key: "salmon-avocado-roll", target_item_name: "연어 아보카도 롤", sale_price: 15000 }] },
    { key: "sake-don-lunch", name: "사케동 평일 점심 할인", schedule_type: "once", badge_text: "런치", badge_background_color: RED,
      time_display_mode: "message", time_display_text: "평일 점심 11시 30분부터 3시까지", targets: [{ target_item_key: "sake-don", target_item_name: "사케동", sale_price: 14000 }] },
  ],
  mixed_content_order: categories.map((category, index) => ({ block_type: "category", page_key: page, category_key: category.key!, sort_order: index, visible: true })),
  chefs: [],
  events: [],
  socialLinks: [],
  pages: [{ key: page, title: "메뉴 페이지 1", legacy_section_key: "main_menu", categories }],
};
