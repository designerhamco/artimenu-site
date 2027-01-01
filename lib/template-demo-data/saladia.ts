import type { StarterItem, StarterPreset } from "@/lib/menu-starter-presets";

/**
 * SALADIA (2026-12-30): a designer album for salad and brunch cafes, on the standard left-navigation album. Cream page, rounded
 * photo tiles and lime as the only accent. The cover is one picture, so its text is switched off (커버 페이지 › 글자 표시).
 */
const INK = "#1B1B18", FOREST = "#2F4F3C", LIME = "#DDE650", CREAM = "#F3F5E8";
const asset = (name: string) => `/menu-templates/dining_saladia_a/${name}.webp`;
const dish = (key: string, name: string, set_name: string, price: number, description: string, options: Partial<StarterItem> = {}): StarterItem =>
  ({ key, name, set_name, price, description, image_url: asset(key), ...options });

export const SALADIA_STARTER: StarterPreset = {
  key: "fine_dining",
  template_key: "dining_saladia_a",
  sample_items_visible: true,
  site: {
    restaurant_name: "SALADIA",
    restaurant_category: "브런치 카페",
    restaurant_type: "fine_dining",
    menu_cover_label: "",
    intro_title: "SALADIA",
    intro_description: "아침마다 손질한 채소로 만드는 샐러드와 브런치 카페입니다.",
    brand_description: "신선한 채소와 든든한 한 그릇으로 하루를 가볍게 시작하세요.",
    menu_cover_title: "SALADIA",
    menu_cover_description: "신선한 샐러드와 느긋한 브런치",
    about_description: "그날 들어온 채소와 과일을 그날 모두 씁니다.",
    opening_hours: "매일 08:00 - 20:00",
    restaurant_address: "",
    restaurant_phone: "",
    cover_image_url: asset("cover"),
    logo_url: null,
    logo_path: null,
    settings: {
      footer_notice_1: "채소는 매일 아침 손질해요",
      footer_notice_2: "드레싱은 따로 담아 드릴 수 있어요",
      footer_notice_3: "알레르기가 있으면 직원에게 말씀해 주세요",
      // Off while the cover picture speaks for itself; the owner switches each one on under 안내 문구.
      footer_notice_1_visible: false,
      footer_notice_2_visible: false,
      footer_notice_3_visible: false,
      typography: { korean_font_key: "pretendard", english_font_key: "figtree", font_size_scale_key: "m" },
    },
  },
  widgets: [],
  chefs: [],
  events: [],
  socialLinks: [],
  design_overrides: {
    backgroundColor: CREAM,
    sidebarBackgroundColor: "#E4EAD2",
    sidebarActiveColor: LIME,
    sidebarTextColor: "#1D2B1F",
    coverDescriptionColor: "#1D2B1F",
    koreanFont: "pretendard",
    englishFont: "figtree",
    commonFonts: true,
    textColorGroupsVersion: 2,
    diningTextColorGroupsVersion: 3,
    textColors: { brand: INK, pageTitle: INK, category: INK, product: INK, price: INK, supporting: FOREST, information: FOREST },
    chipColors: { generalBackground: LIME, generalBorder: LIME, generalText: INK },
  },
  decorations: { categorySideLine: { visible: false }, categoryUnderline: { visible: false }, categoryDivider: { visible: false } },
  cover_background: { color: CREAM, opacity: 0, text_visible: false },
  pages: [
    {
      key: "salads", title: "Salads", description: "아침마다 손질한 채소로 한 그릇을 가득 채워요", description_visible: true,
      layout_columns: 1, text_alignment: "left", legacy_section_key: "main_menu",
      categories: [
        { key: "signature", name: "시그니처 볼", items: [
          dish("harvest-bowl", "하베스트 볼", "HARVEST BOWL", 13900, "구운 닭고기, 고구마, 사과, 염소치즈, 와일드 라이스 · 685 kcal", { price_options: [{ label: "R", price: 13900 }, { label: "L", price: 16900 }], badge_label: "인기" }),
          dish("shrimp-taco-bowl", "쉬림프 타코 볼", "SHRIMP TACO BOWL", 14900, "그릴드 새우, 아보카도, 적양배추, 옥수수, 토르티야 칩 · 640 kcal", { price_options: [{ label: "R", price: 14900 }, { label: "L", price: 17900 }] }),
          dish("portobello-bowl", "포토벨로 두부 볼", "PORTOBELLO TOFU BOWL", 12900, "포토벨로 버섯, 구운 두부, 비트, 오이, 와일드 라이스 · 560 kcal", { price_options: [{ label: "R", price: 12900 }, { label: "L", price: 15900 }], badge_label: "비건" }),
          dish("pesto-chicken-bowl", "치킨 페스토 볼", "CHICKEN PESTO BOWL", 13900, "구운 닭고기, 방울토마토, 브로콜리, 파르메산, 바질 페스토 · 610 kcal", { price_options: [{ label: "R", price: 13900 }, { label: "L", price: 16900 }] }),
          dish("salmon-poke-bowl", "연어 포케 볼", "SALMON POKE BOWL", 15900, "생연어, 에다마메, 래디시, 해초, 현미밥 · 590 kcal", { price_options: [{ label: "R", price: 15900 }, { label: "L", price: 18900 }] }),
          dish("greek-bowl", "그릭 페타 볼", "GREEK FETA BOWL", 12900, "페타 치즈, 올리브, 토마토, 오이, 적양파 · 430 kcal", { price_options: [{ label: "R", price: 12900 }, { label: "L", price: 15900 }] }),
        ] },
      ],
    },
    {
      key: "brunch", title: "Brunch", description: "오후 3시까지 느긋하게 즐기는 브런치", description_visible: true,
      layout_columns: 1, text_alignment: "left", legacy_section_key: "main_menu",
      categories: [
        { key: "brunch", name: "브런치 플레이트", items: [
          dish("avocado-toast", "아보카도 토스트", "AVOCADO TOAST", 12000, "사워도우에 으깬 아보카도와 수란, 래디시", { badge_label: "추천" }),
          dish("eggs-benedict", "연어 에그 베네딕트", "SALMON BENEDICT", 16000, "훈제 연어와 수란에 부드러운 홀랜다이즈"),
          dish("shakshuka", "샥슈카", "SHAKSHUKA", 15000, "토마토와 파프리카를 뭉근히 끓여 달걀을 올린 팬"),
          dish("cheese-panini", "치즈 바질 파니니", "CHEESE BASIL PANINI", 11000, "세 가지 치즈와 바질을 넣고 바삭하게 누른 빵"),
          dish("french-toast", "베리 프렌치 토스트", "BERRY FRENCH TOAST", 14000, "두툼한 브리오슈에 생베리와 메이플 시럽"),
          dish("ricotta-pancakes", "리코타 팬케이크", "RICOTTA PANCAKES", 14500, "리코타를 넣어 폭신한 팬케이크와 블루베리"),
        ] },
      ],
    },
    {
      key: "sides", title: "Soup & Sides", description: "샐러드에 곁들이면 더 든든한 메뉴", description_visible: true,
      layout_columns: 1, text_alignment: "left", legacy_section_key: "main_menu",
      categories: [
        { key: "sides", name: "수프와 사이드", items: [
          dish("yogurt-bowl", "그릭 요거트 볼", "GREEK YOGURT BOWL", 9500, "그래놀라와 딸기, 블루베리에 꿀을 두른 요거트"),
          dish("tomato-soup", "토마토 바질 수프", "TOMATO BASIL SOUP", 7500, "잘 익은 토마토를 오래 끓여 크림을 두른 수프"),
          dish("sweet-potato", "구운 고구마 웨지", "SWEET POTATO WEDGES", 6500, "바다소금을 뿌린 고구마와 요거트 딥"),
          dish("grilled-broccoli", "그릴드 브로콜리", "GRILLED BROCCOLI", 7000, "센 불에 구워 레몬과 칠리를 더한 브로콜리"),
          dish("pumpkin-soup", "단호박 수프", "PUMPKIN SOUP", 7500, "단호박을 곱게 갈아 호박씨를 올린 수프"),
          dish("hummus-pita", "후무스 & 피타", "HUMMUS & PITA", 9000, "병아리콩을 곱게 갈아 따뜻한 피타와 내는 딥"),
        ] },
      ],
    },
    {
      key: "drinks", title: "Drinks", description: "직접 짠 주스와 매일 내리는 커피", description_visible: true,
      layout_columns: 1, text_alignment: "left", legacy_section_key: "dessert_drink",
      categories: [
        { key: "drinks", name: "음료", items: [
          dish("green-juice", "그린 주스", "GREEN JUICE", 7500, "케일과 사과, 셀러리를 주문 즉시 짜요", { badge_label: "추천" }),
          dish("grapefruit-ade", "자몽 에이드", "GRAPEFRUIT ADE", 6500, "생자몽을 듬뿍 넣은 산뜻한 에이드"),
          dish("americano", "아이스 아메리카노", "ICED AMERICANO", 4500, "견과류 향이 고소한 하우스 블렌드"),
          dish("matcha-latte", "아이스 말차 라떼", "ICED MATCHA LATTE", 6500, "진하게 갠 말차에 차가운 우유를 더해요"),
        ] },
      ],
    },
  ],
};
