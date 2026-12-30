import type { StarterItem, StarterPreset } from "@/lib/menu-starter-presets";

/**
 * TORICLUB (2026-12-30): a designer album for yakitori bars. White paper, black ink and thin rules only; the pictures are pen
 * drawings an owner can replace with their own photos.
 */
const INK = "#111111";
const dish = (key: string, name: string, set_name: string, price: number, description: string, options: Partial<StarterItem> = {}): StarterItem =>
  ({ key, name, set_name, price, description, image_url: `/menu-templates/restaurant_toriclub_a/${key}.webp`, ...options });
const page = "main-menu";
const categories: StarterPreset["pages"][number]["categories"] = [
  { key: "tori", name: "TORI SKEWERS", section_key: "main_menu", description: "가격은 꼬치 한 개 기준이에요", items: [
    dish("momo", "모모", "もも", 3500, "육즙이 살아 있는 닭다리살 숯불구이"),
    dish("negima", "네기마", "ねぎま", 3800, "닭다리살 사이에 달큼한 대파를 끼운 꼬치", { badge_label: "인기" }),
    dish("tsukune", "츠쿠네", "つくね", 4500, "곱게 다진 닭고기를 빚어 달콤한 타레를 발라"),
    dish("kawa", "토리카와", "皮", 3500, "여러 번 구워 기름을 뺀 바삭한 닭껍질"),
  ] },
  { key: "grill", name: "MORE SKEWERS", section_key: "main_menu", description: "가격은 꼬치 한 개 기준이에요", items: [
    dish("tebasaki", "테바사키", "手羽先", 4200, "소금만 뿌려 노릇하게 구운 닭날개"),
    dish("butabara", "부타바라", "豚バラ", 4000, "고소한 기름이 배어 나오는 도톰한 삼겹살"),
    dish("shiitake", "시이타케", "椎茸", 3500, "폰즈를 살짝 떨어뜨린 향긋한 표고버섯"),
    dish("tomato-bacon", "토마토 베이컨", "トマト", 4000, "새콤한 방울토마토를 베이컨으로 돌돌 말아"),
  ] },
  { key: "sides", name: "SIDES", section_key: "main_menu", items: [
    dish("edamame", "에다마메", "枝豆", 5000, "굵은소금을 뿌려 따뜻하게 내는 풋콩"),
    dish("karaage", "치킨 가라아게", "唐揚げ", 12000, "간장과 생강에 재워 바삭하게 튀긴 닭다리살", { price_note: "5 PCS" }),
    dish("potato-salad", "포테이토 샐러드", "ポテサラ", 7000, "거칠게 으깬 감자에 오이와 당근을 넣은 샐러드"),
    dish("cucumber", "오이 무침", "きゅうり", 5500, "두드린 오이를 참기름과 참깨에 버무린 안주"),
  ] },
  { key: "rice", name: "RICE & NOODLES", section_key: "main_menu", items: [
    dish("oyakodon", "오야코동", "親子丼", 12000, "숯불에 구운 닭고기를 부드러운 달걀로 덮은 덮밥", { badge_label: "추천" }),
    dish("yaki-onigiri", "야키오니기리", "焼おにぎり", 6000, "간장을 발라 가며 노릇하게 구운 주먹밥", { price_note: "2 PCS" }),
    dish("tori-ramen", "토리 라멘", "鶏ラーメン", 13000, "닭뼈를 오래 끓인 진한 국물에 닭고기와 반숙 달걀"),
    dish("miso-soup", "미소시루", "味噌汁", 3000, "두부와 쪽파를 넣어 담백하게 끓인 된장국"),
  ] },
  { key: "drinks", name: "DRINKS", section_key: "dessert_drink", items: [
    dish("highball", "레몬 하이볼", "ハイボール", 9000, "위스키에 탄산과 레몬을 더한 시원한 한 잔"),
    dish("draft-beer", "생맥주", "生ビール", 7000, "차갑게 식힌 잔에 고운 거품을 올린 생맥주"),
    dish("sake", "도쿠리 사케", "日本酒", 15000, "꼬치와 잘 어울리는 깔끔한 맛의 준마이"),
    dish("oolong", "우롱차", "ウーロン茶", 4000, "기름진 입안을 개운하게 씻어 주는 냉차"),
  ] },
];

export const TORICLUB_STARTER: StarterPreset = {
  key: "restaurant",
  sample_items_visible: true,
  template_key: "restaurant_toriclub_a",
  site: {
    restaurant_name: "TORICLUB",
    restaurant_category: "야키토리",
    restaurant_type: "restaurant",
    menu_cover_label: "",
    intro_title: "TORICLUB",
    intro_description: "숯불에 굽는 꼬치와 시원한 한 잔을 즐기는 야키토리 바입니다.",
    brand_description: "숯불 앞에서 한 꼬치씩 정성껏 굽습니다. 좋아하는 꼬치를 골라 시원한 한 잔과 즐겨 보세요.",
    menu_cover_title: "TORICLUB",
    menu_cover_description: "숯불에 굽는 꼬치와 시원한 한 잔을 즐기는 야키토리 바입니다.",
    about_description: "매일 손질한 닭고기를 숯불에 구워 냅니다.",
    opening_hours: "매일 17:00 - 24:00",
    restaurant_address: "",
    restaurant_phone: "",
    cover_image_url: "",
    logo_url: "/menu-templates/restaurant_toriclub_a/toriclub-logo.png",
    logo_path: null,
    settings: {
      logo_replaces_name: true,
      footer_notice_1: "마지막 주문 23:00",
      footer_notice_2: "주류는 19세 이상만 주문할 수 있어요.",
      footer_notice_3: "Instagram · @toriclub.bar",
      typography: { korean_font_key: "pretendard", english_font_key: "rocknroll-one", font_size_scale_key: "m" },
    },
  },
  menu_cover_enabled: false,
  menu_cover_visible_pc: false,
  menu_cover_visible_tablet: false,
  menu_cover_visible_mobile: false,
  featured_slides: [],
  widgets: [],
  // One thin black rule between categories, like the printed grid of the reference.
  decorations: { categoryUnderline: { visible: false }, categoryDivider: { visible: true, width: 1, color: INK } },
  design_overrides: {
    backgroundColor: "#FFFFFF",
    koreanFont: "pretendard",
    englishFont: "rocknroll-one",
    textColorGroupsVersion: 2,
    textColors: { brand: INK, category: INK, product: INK, price: INK, representative: INK, supporting: "#3D3D3D", information: INK },
    chipColors: { generalBackground: INK, generalText: "#FFFFFF", saleBackground: INK, saleText: "#FFFFFF" },
  },
  time_sales: [
    { key: "tsukune-today", name: "츠쿠네 오늘 할인", schedule_type: "once", duration_minutes: 90, badge_text: "오늘만", badge_background_color: INK,
      time_display_mode: "countdown", targets: [{ target_item_key: "tsukune", target_item_name: "츠쿠네", sale_price: 3500 }] },
    { key: "draft-beer-happy-hour", name: "생맥주 해피아워", schedule_type: "once", badge_text: "해피아워", badge_background_color: INK,
      time_display_mode: "message", time_display_text: "매일 오후 5시–7시", targets: [{ target_item_key: "draft-beer", target_item_name: "생맥주", sale_price: 5000 }] },
  ],
  mixed_content_order: categories.map((category, index) => ({ block_type: "category", page_key: page, category_key: category.key!, sort_order: index, visible: true })),
  chefs: [],
  events: [],
  socialLinks: [],
  pages: [{ key: page, title: "메뉴 페이지 1", legacy_section_key: "main_menu", categories }],
};
