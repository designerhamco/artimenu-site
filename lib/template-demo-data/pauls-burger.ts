import type { StarterItem, StarterPreset } from "@/lib/menu-starter-presets";

/**
 * PAUL'S BURGER (2026-12-30): a designer album for burger shops. The red top row is the auxiliary background and its white
 * copy the representative, store name and notice colours, so an owner can change every part of the look in the editor.
 */
const RED = "#C4161C";
const dish = (key: string, name: string, price: number, description: string, options: Partial<StarterItem> = {}): StarterItem =>
  ({ key, name, price, description, image_url: `/menu-templates/fast_food_pauls_burger_a/${key}.webp`, ...options });
const page = "main-menu";
const categories: StarterPreset["pages"][number]["categories"] = [
  { key: "burgers", name: "BURGERS", section_key: "main_menu", description: "패티는 매일 아침 매장에서 빚어요", items: [
    dish("classic-cheeseburger", "폴스 클래식 버거", 8900, "치즈와 양상추, 토마토, 피클을 올린 기본 버거", { badge_label: "인기" }),
    dish("double-cheeseburger", "더블 치즈버거", 11900, "두툼한 패티 두 장에 녹진한 체더치즈를 겹겹이"),
    dish("bacon-cheeseburger", "베이컨 치즈버거", 11500, "바삭하게 구운 베이컨과 체더치즈, 양파의 고소한 맛"),
    dish("mushroom-swiss", "머쉬룸 스위스 버거", 11500, "버터에 볶은 양송이와 부드럽게 녹은 스위스 치즈"),
  ] },
  { key: "chicken-fish", name: "CHICKEN & FISH", section_key: "main_menu", items: [
    dish("crispy-chicken", "크리스피 치킨버거", 9500, "바삭한 닭다리살 튀김에 피클과 마요네즈를 더한 버거"),
    dish("hot-chicken", "핫 치킨버거", 9900, "매콤한 소스를 입힌 치킨에 아삭한 코울슬로를 듬뿍"),
    dish("fish-burger", "피쉬버거", 9500, "노릇하게 튀긴 흰살생선에 타르타르소스를 넉넉히"),
    dish("eggplant-cutlet", "가지 커틀릿 버거", 9000, "바삭한 가지튀김과 토마토소스, 모차렐라의 조합"),
  ] },
  { key: "sandwich", name: "SANDWICH & HOT DOG", section_key: "main_menu", items: [
    dish("pastrami", "파스트라미 샌드위치", 13500, "얇게 썬 훈제 파스트라미를 산처럼 쌓고 머스터드를 더해", { badge_label: "추천" }),
    dish("cheesesteak", "필리 치즈스테이크", 12900, "얇은 소고기와 구운 양파, 피망에 치즈를 녹여 낸 샌드위치"),
    dish("hot-dog", "클래식 핫도그", 6500, "육즙 가득한 소시지에 노란 머스터드를 한 줄"),
    dish("chili-cheese-dog", "칠리 치즈독", 7900, "진한 미트 칠리와 체더치즈, 다진 양파를 얹은 핫도그"),
  ] },
  { key: "sides", name: "SIDES", section_key: "dessert_drink", items: [
    dish("french-fries", "클래식 프라이", 4000, "얇게 썰어 두 번 튀겨 낸 바삭한 감자튀김"),
    dish("onion-rings", "어니언링", 5000, "달큼한 양파에 두툼한 튀김옷을 입힌 바삭한 링", { price_note: "6 PCS" }),
    dish("chili-cheese-fries", "칠리 치즈 프라이", 7500, "감자튀김 위에 미트 칠리와 체더치즈를 듬뿍"),
    dish("chicken-tenders", "치킨 텐더", 7900, "닭안심을 바삭하게 튀겨 랜치소스와 함께", { price_note: "5 PCS" }),
  ] },
  { key: "drinks", name: "SHAKES & DRINKS", section_key: "dessert_drink", items: [
    dish("vanilla-shake", "바닐라 밀크셰이크", 6000, "바닐라 아이스크림을 진하게 갈고 휘핑크림을 올린 셰이크"),
    dish("strawberry-shake", "딸기 밀크셰이크", 6500, "딸기를 듬뿍 넣어 상큼하고 달콤한 셰이크"),
    dish("cola", "콜라", 2500, "얼음을 가득 채운 시원한 콜라"),
    dish("lemonade", "레모네이드", 4500, "레몬을 짜 넣어 새콤하고 청량한 음료"),
  ] },
];

export const PAULS_BURGER_STARTER: StarterPreset = {
  key: "fast_food",
  sample_items_visible: true,
  template_key: "fast_food_pauls_burger_a",
  site: {
    restaurant_name: "PAUL'S BURGER",
    restaurant_category: "수제버거",
    restaurant_type: "fast_food",
    menu_cover_label: "",
    intro_title: "PAUL'S BURGER",
    intro_description: "매일 빚는 패티와 갓 구운 번으로 만드는 수제버거 가게입니다.",
    brand_description: "매일 아침 빚은 패티를 뜨거운 철판에 꾹 눌러 굽습니다. 갓 만든 버거를 양손 가득 즐겨 보세요.",
    menu_cover_title: "PAUL'S BURGER",
    menu_cover_description: "매일 빚는 패티와 갓 구운 번으로 만드는 수제버거 가게입니다.",
    about_description: "좋은 고기와 신선한 채소로 정직한 버거를 만듭니다.",
    opening_hours: "매일 11:00 - 21:00",
    restaurant_address: "",
    restaurant_phone: "",
    cover_image_url: "",
    logo_url: "/menu-templates/fast_food_pauls_burger_a/pauls-burger-logo.png",
    logo_path: null,
    settings: {
      logo_replaces_name: true,
      footer_notice_1: "마지막 주문 20:30",
      footer_notice_2: "모든 메뉴는 포장할 수 있어요.",
      footer_notice_3: "Instagram · @pauls.burger",
      typography: { korean_font_key: "pretendard", english_font_key: "lilita-one", font_size_scale_key: "m" },
    },
  },
  menu_cover_enabled: false,
  menu_cover_visible_pc: false,
  menu_cover_visible_tablet: false,
  menu_cover_visible_mobile: false,
  featured_slides: [],
  widgets: [],
  // The reference separates its rows with one thin line.
  decorations: { categoryUnderline: { visible: false }, categoryDivider: { visible: true, width: 1, color: "#D9C9C7" } },
  design_overrides: {
    backgroundColor: "#FFFFFF",
    auxiliaryBackgroundColor: RED,
    koreanFont: "pretendard",
    englishFont: "lilita-one",
    textColorGroupsVersion: 2,
    textColors: { brand: "#FFFFFF", category: RED, product: RED, price: "#1F1B1A", representative: "#FFFFFF", supporting: "#4F4746", information: "#1F1B1A" },
    chipColors: { generalBackground: "#FFFFFF", generalText: RED, saleBackground: RED, saleText: "#FFFFFF" },
  },
  time_sales: [
    { key: "double-cheeseburger-today", name: "더블 치즈버거 오늘 할인", schedule_type: "once", duration_minutes: 90, badge_text: "오늘만", badge_background_color: RED,
      time_display_mode: "countdown", targets: [{ target_item_key: "double-cheeseburger", target_item_name: "더블 치즈버거", sale_price: 9900 }] },
    { key: "hot-dog-happy-hour", name: "클래식 핫도그 해피아워", schedule_type: "once", badge_text: "해피아워", badge_background_color: RED,
      time_display_mode: "message", time_display_text: "매일 오후 3시부터 5시까지", targets: [{ target_item_key: "hot-dog", target_item_name: "클래식 핫도그", sale_price: 4900 }] },
  ],
  mixed_content_order: categories.map((category, index) => ({ block_type: "category", page_key: page, category_key: category.key!, sort_order: index, visible: true })),
  chefs: [],
  events: [],
  socialLinks: [],
  pages: [{ key: page, title: "메뉴 페이지 1", legacy_section_key: "main_menu", categories }],
};
