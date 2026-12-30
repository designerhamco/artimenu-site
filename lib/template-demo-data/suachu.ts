import type { StarterItem, StarterPreset } from "@/lib/menu-starter-presets";

/**
 * SUACHU (2026-12-30): a designer album for fine Chinese dining, on the standard full-page album. Dishes sit on a red brush ring
 * drawn into each photo, over a paper-coloured page; the cover is a wine-red picture with cream lettering.
 */
const RED = "#BC3820", INK = "#1E1916", CREAM = "#F6E7CE", PAPER = "#EBE4D8", BROWN = "#5B4E45";
const asset = (name: string) => `/menu-templates/dining_suachu_a/${name}.webp`;
const dish = (key: string, name: string, set_name: string, price: number, description: string, options: Partial<StarterItem> = {}): StarterItem =>
  ({ key, name, set_name, price, description, image_url: asset(key), ...options });
const step = (key: string, name: string, price: number, description: string): StarterItem => ({ key, name, price, description, image_url: null });

export const SUACHU_STARTER: StarterPreset = {
  key: "fine_dining",
  template_key: "dining_suachu_a",
  sample_items_visible: true,
  site: {
    restaurant_name: "SUACHU",
    restaurant_category: "중식 다이닝",
    restaurant_type: "fine_dining",
    menu_cover_label: "",
    intro_title: "SUACHU",
    intro_description: "불과 향으로 완성하는 중식을 한 접시씩 내는 고급 중식당입니다.",
    brand_description: "센 불의 향과 오래 우린 육수로 중식의 깊은 맛을 담아냅니다.",
    menu_cover_title: "SUACHU",
    menu_cover_description: "불의 향을 담아 한 접시씩 정성껏 내어 드립니다",
    about_description: "매일 아침 들여온 재료로 그날의 요리를 준비합니다.",
    opening_hours: "매일 11:30 - 22:00",
    restaurant_address: "",
    restaurant_phone: "",
    cover_image_url: asset("cover"),
    logo_url: null,
    logo_path: null,
    settings: {
      footer_notice_1: "베이징 덕은 40분 전에 주문해 주세요",
      footer_notice_2: "매운맛은 조절해 드려요",
      footer_notice_3: "알레르기가 있으면 직원에게 말씀해 주세요",
      // Off while the cover picture speaks for itself; the owner switches each one on under 안내 문구.
      footer_notice_1_visible: false,
      footer_notice_2_visible: false,
      footer_notice_3_visible: false,
      typography: { korean_font_key: "noto-serif-kr", english_font_key: "eb-garamond", font_size_scale_key: "m" },
    },
  },
  widgets: [],
  chefs: [],
  events: [],
  socialLinks: [],
  design_overrides: {
    backgroundColor: PAPER,
    coverDescriptionColor: CREAM,
    koreanFont: "noto-serif-kr",
    englishFont: "eb-garamond",
    commonFonts: true,
    textColorGroupsVersion: 2,
    diningTextColorGroupsVersion: 3,
    textColors: { brand: CREAM, pageTitle: RED, category: INK, product: INK, price: RED, representative: CREAM, supporting: BROWN, information: BROWN },
    chipColors: { generalBackground: RED, generalBorder: RED, generalText: "#FFFFFF" },
  },
  decorations: { categorySideLine: { visible: true, width: 1, style: "solid", color: RED }, categoryUnderline: { visible: false }, categoryDivider: { visible: false } },
  cover_background: { color: "#7A1318", opacity: 0 },
  pages: [
    {
      key: "to-begin", title: "To begin", description: "차가운 요리와 갓 쪄 낸 딤섬", description_visible: true,
      layout_columns: 1, text_alignment: "left", legacy_section_key: "main_menu",
      categories: [
        { key: "starters", name: "전채와 딤섬", items: [
          dish("jellyfish", "해파리 새우 냉채", "JELLYFISH & SHRIMP", 32000, "아삭한 오이와 해파리에 겨자 소스를 더한 냉채", { badge_label: "추천" }),
          dish("five-spice-beef", "오향장육", "FIVE-SPICE BEEF", 35000, "다섯 가지 향신료에 졸여 얇게 저민 아롱사태"),
          dish("century-egg-tofu", "피단 두부", "CENTURY EGG TOFU", 18000, "차가운 연두부에 피단과 간장 소스를 올린 전채"),
          dish("smashed-cucumber", "마라 오이무침", "MALA CUCUMBER", 12000, "두드린 오이에 마늘과 고추기름을 버무린 찬"),
          dish("xiaolongbao", "샤오롱바오", "XIAOLONGBAO", 14000, "얇은 피 안에 뜨거운 육즙을 가득 담은 만두"),
          dish("hagao", "하가우", "HAR GOW", 15000, "투명한 피에 통새우를 넣어 찐 딤섬"),
          dish("siu-mai", "시우마이", "SIU MAI", 14000, "돼지고기와 새우를 다져 노란 피로 감싼 딤섬", { badge_label: "추천" }),
          dish("spring-rolls", "춘권", "SPRING ROLLS", 12000, "채소를 듬뿍 넣어 바삭하게 튀긴 춘권"),
        ] },
      ],
    },
    {
      key: "from-the-wok", title: "From the wok", description: "센 불에 볶고 오래 조려 낸 요리와 식사", description_visible: true,
      layout_columns: 1, text_alignment: "left", legacy_section_key: "main_menu",
      categories: [
        { key: "mains", name: "요리", items: [
          dish("chili-shrimp", "칠리 새우", "CHILI SHRIMP", 42000, "탱글한 새우를 매콤달콤한 칠리 소스에 볶아"),
          dish("cream-shrimp", "크림 새우", "CREAM SHRIMP", 42000, "바삭한 새우에 부드러운 크림 소스와 견과류", { badge_label: "인기" }),
          dish("braised-seafood", "전가복", "BRAISED TREASURES", 85000, "전복과 해삼, 관자를 진한 소스에 졸인 보양 요리"),
          dish("steamed-fish", "광둥식 농어찜", "STEAMED SEA BASS", 78000, "담백하게 찐 농어에 생강과 대파, 뜨거운 기름"),
          dish("peking-duck", "베이징 덕", "PEKING DUCK", 98000, "껍질을 바삭하게 구워 얇게 저며 내는 오리", { badge_label: "SIGNATURE" }),
          dish("dongpo-pork", "동파육", "DONGPO PORK", 52000, "네 시간 넘게 조려 젓가락으로 갈라지는 삼겹살"),
          dish("guobaorou", "꿔바로우", "GUOBAOROU", 36000, "찹쌀 반죽으로 튀겨 새콤달콤한 소스를 입힌 돼지고기"),
          dish("chili-chicken", "깐풍기", "SPICY GARLIC CHICKEN", 38000, "마늘과 마른 고추를 센 불에 볶아 향을 입힌 닭고기"),
        ] },
        { key: "rice", name: "면과 밥", items: [
          dish("jjamppong", "해물 짬뽕", "SEAFOOD JJAMPPONG", 16000, "불향을 입힌 채소와 해산물로 끓인 얼큰한 국물", { badge_label: "인기" }),
          dish("jajangmyeon", "유니짜장", "JAJANGMYEON", 12000, "곱게 다진 고기와 춘장을 볶아 부드러운 짜장면"),
          dish("crab-fried-rice", "게살 볶음밥", "CRAB FRIED RICE", 18000, "게살과 달걀을 고슬고슬하게 볶은 밥"),
          dish("mapo-tofu", "마파두부", "MAPO TOFU", 28000, "산초 향이 얼얼한 사천식 두부 요리"),
        ] },
      ],
    },
    {
      key: "sweets", title: "Sweets", description: "달콤하게 마무리하는 후식", description_visible: true,
      layout_columns: 1, text_alignment: "left", legacy_section_key: "dessert_drink",
      categories: [
        { key: "dessert", name: "후식", items: [
          dish("mango-pudding", "망고 푸딩", "MANGO PUDDING", 9000, "잘 익은 망고를 갈아 차게 굳힌 후식"),
          dish("sesame-balls", "참깨 경단", "SESAME BALLS", 10000, "겉은 바삭하고 속은 달콤한 팥을 채운 경단"),
          dish("almond-tofu", "행인두부", "ALMOND TOFU", 9000, "살구씨 향이 은은한 부드러운 두부 모양 푸딩"),
          dish("egg-tarts", "에그 타르트", "EGG TARTS", 11000, "겹겹이 바삭한 반죽에 커스터드를 채워 구운 타르트"),
        ] },
      ],
    },
    {
      key: "course", title: "Chef's course", description: "셰프가 고른 여섯 접시를 차례로 내어 드려요", description_visible: true,
      layout_columns: 1, text_alignment: "center", legacy_section_key: "main_menu",
      categories: [
        { key: "suachu-course", name: "수아추 코스", description: "그날의 재료로 차린 여섯 접시", description_visible: true, course_price: 88000, course_price_label: "₩88,000", course_price_visible: true, course_price_description: "1인 기준 · 2인부터 주문할 수 있어요", course_price_description_visible: true, items: [
          step("course-1", "첫 번째", 12000, "새콤한 해파리 냉채"),
          step("course-2", "두 번째", 15000, "부드러운 게살 수프"),
          step("course-3", "세 번째", 18000, "크림 새우와 칠리 새우"),
          step("course-4", "네 번째", 22000, "베이징 덕과 밀전병"),
          step("course-5", "다섯 번째", 12000, "유니짜장 또는 해물 짬뽕"),
          step("course-6", "여섯 번째", 9000, "망고 푸딩과 재스민차"),
        ] },
      ],
    },
  ],
};
