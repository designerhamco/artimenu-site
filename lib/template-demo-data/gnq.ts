import type { StarterItem, StarterPreset } from "@/lib/menu-starter-presets";

/**
 * GNQ (2026-12-30): a designer album for Hong Kong and Taiwan style restaurants. Ivory paper, red names and green double lines
 * are all editor-settable values; the two small seals are part of each picture file.
 */
const RED = "#C81E26";
const GREEN = "#109A4C";
/** A little deeper than the rules so white chip copy stays readable. */
const GREEN_CHIP = "#0C7C3D";
const PAPER = "#F3EDDF";
const dish = (key: string, name: string, set_name: string, price: number, description: string, options: Partial<StarterItem> = {}): StarterItem =>
  ({ key, name, set_name, price, description, image_url: `/menu-templates/restaurant_gnq_a/${key}.webp`, ...options });
const page = "main-menu";
const categories: StarterPreset["pages"][number]["categories"] = [
  { key: "dimsum", name: "DIM SUM", section_key: "main_menu", description: "주문이 들어오면 바로 쪄서 대나무 찜기째 내요", items: [
    dish("hagao", "하가우", "蝦餃", 8000, "탱글한 새우를 투명한 피로 감싼 새우 딤섬", { price_note: "4 PCS" }),
    dish("xiaolongbao", "샤오롱바오", "小籠包", 8500, "얇은 피 속에 뜨거운 육즙을 가득 담은 만두", { price_note: "5 PCS" }),
    dish("siumai", "슈마이", "燒賣", 8000, "돼지고기와 새우를 다져 넣고 날치알을 올린 딤섬", { price_note: "4 PCS" }),
    dish("chashaobao", "차슈바오", "叉燒包", 7500, "달콤한 차슈를 넣어 폭신하게 부풀린 찐빵", { price_note: "3 PCS" }),
  ] },
  { key: "noodles", name: "NOODLES", section_key: "main_menu", items: [
    dish("beef-noodle", "대만식 우육면", "紅燒牛肉麵", 12000, "푹 삶은 소고기와 청경채를 올린 진한 간장 국물 면", { badge_label: "인기" }),
    dish("wonton-noodle", "새우 완탕면", "鮮蝦雲吞麵", 11000, "새우 완탕과 가는 달걀면을 담은 맑은 국물 면"),
    dish("dandan", "탄탄면", "擔擔麵", 10500, "다진 고기와 땅콩, 고추기름을 비벼 먹는 매콤한 면"),
    dish("beef-chow-fun", "소고기 볶음 쌀국수", "乾炒牛河", 13000, "넓적한 쌀면을 소고기, 숙주와 센 불에 볶은 홍콩식 면"),
  ] },
  { key: "mains", name: "MAINS", section_key: "main_menu", items: [
    dish("guobaorou", "꿔바로우", "鍋包肉", 19000, "넓게 편 돼지고기를 바삭하게 튀겨 새콤달콤한 소스에", { badge_label: "추천" }),
    dish("mapo-tofu", "마파두부", "麻婆豆腐", 16000, "부드러운 두부에 다진 고기와 얼얼한 고추 소스를 더해"),
    dish("cream-shrimp", "크림새우", "奶油蝦球", 21000, "바삭하게 튀긴 새우를 고소한 크림소스에 버무려"),
    dish("dongpo", "동파육", "東坡肉", 24000, "간장과 술에 오래 조려 젓가락으로 잘리는 삼겹살"),
  ] },
  { key: "rice", name: "RICE", section_key: "main_menu", items: [
    dish("chashao-rice", "차슈 덮밥", "叉燒飯", 12000, "윤기 나게 구운 차슈를 도톰하게 썰어 밥 위에"),
    dish("lurou-rice", "루로우판", "滷肉飯", 9500, "잘게 썬 삼겹살 간장 조림과 반숙 달걀을 올린 대만 덮밥"),
    dish("shrimp-fried-rice", "새우 볶음밥", "蝦仁炒飯", 11000, "통새우와 달걀을 센 불에 고슬고슬하게 볶은 밥"),
    dish("duck-rice", "오리구이 덮밥", "燒鴨飯", 15000, "껍질을 바삭하게 구운 오리를 썰어 올린 홍콩식 덮밥"),
  ] },
  { key: "sweets", name: "SWEETS & TEA", section_key: "dessert_drink", items: [
    dish("mango-sago", "망고 사고", "楊枝甘露", 7000, "망고와 코코넛 밀크에 사고 펄을 넣은 차가운 디저트"),
    dish("egg-tart", "에그타르트", "蛋撻", 6500, "겹겹이 바삭한 타르트에 부드러운 커스터드를 채워", { price_note: "3 PCS" }),
    dish("milk-tea", "홍콩 밀크티", "港式奶茶", 5000, "진하게 우린 홍차에 연유를 넣어 부드럽고 달콤하게"),
    dish("bubble-tea", "버블 밀크티", "珍珠奶茶", 5500, "쫀득한 타피오카 펄을 듬뿍 넣은 대만식 밀크티"),
  ] },
];

export const GNQ_STARTER: StarterPreset = {
  key: "restaurant",
  sample_items_visible: true,
  template_key: "restaurant_gnq_a",
  site: {
    restaurant_name: "GNQ",
    restaurant_category: "홍콩·대만 음식점",
    restaurant_type: "restaurant",
    menu_cover_label: "",
    intro_title: "GNQ",
    intro_description: "딤섬과 우육면, 꿔바로우를 내는 홍콩·대만식 작은 식당입니다.",
    brand_description: "홍콩 골목과 대만 야시장의 맛을 한 상에 담았습니다. 갓 찐 딤섬과 뜨끈한 우육면을 즐겨 보세요.",
    menu_cover_title: "GNQ",
    menu_cover_description: "딤섬과 우육면, 꿔바로우를 내는 홍콩·대만식 작은 식당입니다.",
    about_description: "매일 우려내는 육수와 센 불로 볶는 요리를 소중하게 생각합니다.",
    opening_hours: "매일 11:30 - 21:30",
    restaurant_address: "",
    restaurant_phone: "",
    cover_image_url: "",
    logo_url: "/menu-templates/restaurant_gnq_a/gnq-logo.png",
    logo_path: null,
    settings: {
      logo_replaces_name: true,
      footer_notice_1: "마지막 주문 21:00",
      footer_notice_2: "견과류 알레르기가 있으면 알려 주세요.",
      footer_notice_3: "Instagram · @gnq.eatery",
      typography: { korean_font_key: "pretendard", english_font_key: "viga", font_size_scale_key: "m" },
    },
  },
  menu_cover_enabled: false,
  menu_cover_visible_pc: false,
  menu_cover_visible_tablet: false,
  menu_cover_visible_mobile: false,
  featured_slides: [],
  widgets: [],
  // Green rules, like the framed signs of the reference.
  decorations: { categoryUnderline: { visible: false }, categoryDivider: { visible: true, width: 2, color: GREEN } },
  design_overrides: {
    backgroundColor: PAPER,
    koreanFont: "pretendard",
    englishFont: "viga",
    textColorGroupsVersion: 2,
    textColors: { brand: RED, category: RED, product: RED, price: "#1F1B1A", representative: "#2B2622", supporting: "#5A5048", information: "#2B2622" },
    chipColors: { generalBackground: GREEN_CHIP, generalText: "#FFFFFF", saleBackground: RED, saleText: "#FFFFFF" },
  },
  time_sales: [
    { key: "wonton-noodle-today", name: "새우 완탕면 오늘 할인", schedule_type: "once", duration_minutes: 90, badge_text: "오늘만", badge_background_color: RED,
      time_display_mode: "countdown", targets: [{ target_item_key: "wonton-noodle", target_item_name: "새우 완탕면", sale_price: 9000 }] },
    { key: "xiaolongbao-dimsum-hour", name: "샤오롱바오 딤섬 타임", schedule_type: "once", badge_text: "딤섬 타임", badge_background_color: RED,
      time_display_mode: "message", time_display_text: "평일 오후 3시–5시", targets: [{ target_item_key: "xiaolongbao", target_item_name: "샤오롱바오", sale_price: 6900 }] },
  ],
  mixed_content_order: categories.map((category, index) => ({ block_type: "category", page_key: page, category_key: category.key!, sort_order: index, visible: true })),
  chefs: [],
  events: [],
  socialLinks: [],
  pages: [{ key: page, title: "메뉴 페이지 1", legacy_section_key: "main_menu", categories }],
};
