import type { StarterItem, StarterPreset } from "@/lib/menu-starter-presets";

/**
 * HANAGO (2026-12-30): the first designer album, a Japanese menu led by its dish photographs. It keeps the shared top-row
 * album layout; only values an owner can set (logo, colours, fonts, chips, photo ratio, pattern band) give it its look.
 */
const NAVY = "#234A73";
const RED = "#BF3238";
const dish = (key: string, name: string, price: number, description: string, image: string, options: Partial<StarterItem> = {}): StarterItem =>
  ({ key, name, price, description, image_url: `/menu-templates/restaurant_hanago_a/${image}.webp`, ...options });
const page = "main-menu";
const categories: StarterPreset["pages"][number]["categories"] = [
  { key: "signature", name: "SIGNATURE", section_key: "main_menu", items: [
    dish("sashimi-moriawase", "모둠 사시미", 48000, "그날 들어온 생선 네 가지를 두툼하게 썰어 한 접시에", "moriawase", { badge_label: "추천" }),
    dish("salmon-sushi", "연어 스시", 7000, "숙성한 연어를 도톰하게 올린 스시 두 점", "salmon-sushi"),
    dish("kaisen-don", "카이센동", 24000, "참치와 연어, 단새우, 연어알을 가득 올린 해산물 덮밥", "kaisen-don", { badge_label: "인기" }),
    dish("ebi-ten-roll", "새우튀김 롤", 17000, "갓 튀긴 새우를 통째로 말아 낸 바삭한 롤", "ebi-ten-roll", { price_note: "8 PCS" }),
  ] },
  { key: "sashimi", name: "SASHIMI", section_key: "main_menu", items: [
    dish("salmon-sashimi", "연어 사시미", 24000, "저온에서 하루 숙성해 부드럽고 고소한 연어", "salmon-sashimi"),
    dish("akami-sashimi", "참치 붉은살 사시미", 29000, "담백하고 진한 맛의 참치 붉은살을 도톰하게", "akami-sashimi"),
    dish("hirame-usuzukuri", "광어 우스즈쿠리", 28000, "얇게 뜬 광어에 실파를 곁들인 산뜻한 맛", "hirame-usuzukuri"),
    dish("hotate-sashimi", "가리비 관자", 22000, "두툼한 관자에 레몬과 소금을 살짝 곁들인 접시", "hotate-sashimi"),
  ] },
  { key: "sushi", name: "SUSHI", section_key: "main_menu", description: "모든 스시는 두 점씩 나옵니다", items: [
    dish("otoro-sushi", "참치 뱃살 스시", 16000, "입안에서 부드럽게 녹는 참치 뱃살", "otoro-sushi"),
    dish("unagi-sushi", "장어 스시", 9000, "달콤한 소스를 발라 구운 민물장어", "unagi-sushi"),
    dish("amaebi-sushi", "단새우 스시", 9000, "달고 촉촉한 생새우를 그대로", "amaebi-sushi"),
    dish("tamago-sushi", "달걀 스시", 5000, "도톰하고 폭신한 일본식 달걀구이", "tamago-sushi"),
  ] },
  { key: "roll-donburi", name: "ROLL & DONBURI", section_key: "dessert_drink", items: [
    dish("salmon-avocado-roll", "연어 아보카도 롤", 19000, "연어와 아보카도를 말아 참깨를 뿌린 롤", "salmon-avocado-roll", { price_note: "8 PCS" }),
    dish("futomaki", "후토마키", 21000, "달걀과 참치, 오이, 표고버섯을 넣어 두툼하게 만 김밥", "futomaki"),
    dish("unagi-don", "우나기동", 29000, "숯불에 구운 민물장어에 달콤한 소스를 바른 덮밥", "unagi-don"),
    dish("katsu-don", "가츠동", 13000, "두툼한 돈가스를 달걀과 양파로 촉촉하게 덮은 한 그릇", "katsu-don"),
  ] },
  { key: "drink", name: "DRINK", section_key: "dessert_drink", items: [
    dish("draft-beer", "생맥주", 7000, "차갑게 따른 부드러운 거품의 생맥주", "draft-beer"),
    dish("yuzu-highball", "유자 하이볼", 9000, "유자 향이 산뜻한 청량한 하이볼", "yuzu-highball"),
    dish("cold-sake", "사케 한 병", 18000, "은은한 쌀 향의 깔끔한 준마이 사케", "cold-sake"),
    dish("hojicha", "호지차", 4000, "구수하게 볶은 찻잎을 우린 따뜻한 차", "hojicha"),
  ] },
];

export const HANAGO_STARTER: StarterPreset = {
  key: "restaurant",
  sample_items_visible: true,
  template_key: "restaurant_hanago_a",
  site: {
    restaurant_name: "HANAGO",
    restaurant_category: "일식",
    restaurant_type: "japanese",
    menu_cover_label: "",
    intro_title: "HANAGO",
    intro_description: "제철 사시미와 스시, 든든한 덮밥을 정성껏 담아냅니다.",
    brand_description: "꽃을 담듯 한 접시씩 정성껏 차립니다. 제철 사시미와 스시, 든든한 덮밥을 편안하게 즐겨 보세요.",
    menu_cover_title: "HANAGO",
    menu_cover_description: "제철 사시미와 스시, 든든한 덮밥을 정성껏 담아냅니다.",
    about_description: "그날 가장 좋은 재료를 골라 꽃처럼 단정하게 담습니다.",
    opening_hours: "매일 11:30 - 22:00",
    restaurant_address: "",
    restaurant_phone: "",
    cover_image_url: "",
    logo_url: "/menu-templates/restaurant_hanago_a/hanago-logo.png",
    logo_path: null,
    settings: {
      logo_replaces_name: true,
      footer_notice_1: "브레이크 타임 15:00 – 17:00",
      footer_notice_2: "포장도 할 수 있어요.",
      footer_notice_3: "Instagram · @hanago.sushi",
      typography: { korean_font_key: "pretendard", english_font_key: "oswald", font_size_scale_key: "m" },
    },
  },
  menu_cover_enabled: false,
  menu_cover_visible_pc: false,
  menu_cover_visible_tablet: false,
  menu_cover_visible_mobile: false,
  featured_slides: [],
  widgets: [],
  decorations: { categoryUnderline: { visible: false }, categoryDivider: { visible: false } },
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
    { key: "ebi-ten-roll-today", name: "새우튀김 롤 오늘 할인", schedule_type: "once", duration_minutes: 90, badge_text: "오늘만", badge_background_color: RED,
      time_display_mode: "countdown", targets: [{ target_item_key: "ebi-ten-roll", target_item_name: "새우튀김 롤", sale_price: 14000 }] },
    { key: "katsu-don-lunch", name: "가츠동 평일 점심 할인", schedule_type: "once", badge_text: "런치", badge_background_color: RED,
      time_display_mode: "message", time_display_text: "평일 점심 11시 30분부터 3시까지", targets: [{ target_item_key: "katsu-don", target_item_name: "가츠동", sale_price: 11000 }] },
  ],
  mixed_content_order: categories.map((category, index) => ({ block_type: "category", page_key: page, category_key: category.key!, sort_order: index, visible: true })),
  chefs: [],
  events: [],
  socialLinks: [],
  pages: [{ key: page, title: "메뉴 페이지 1", legacy_section_key: "main_menu", categories }],
};
