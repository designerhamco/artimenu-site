import type { StarterItem, StarterPreset } from "@/lib/menu-starter-presets";

/**
 * ARTIPLATE (2026-12-30): a designer album for brunch cafes, on the standard left-navigation album. Each plate sits on one of four
 * solid colour tiles; the cover is one picture (kraft paper, a huge orange retro serif title tucked behind three plates), so its text is switched off (커버 페이지 › 글자 표시).
 */
const INK = "#231512", ORANGE = "#CB3D0C", PAPER = "#F6F0E6", MAROON = "#4A170E", BROWN = "#6B5148";
const asset = (name: string) => `/menu-templates/dining_artiplate_a/${name}.webp`;
const dish = (key: string, name: string, set_name: string, price: number, description: string, options: Partial<StarterItem> = {}): StarterItem =>
  ({ key, name, set_name, price, description, image_url: asset(key), ...options });
const sizes = (first: string, second: string) => (price: number, larger: number) => ({ price_options: [{ label: first, price }, { label: second, price: larger }] });
const regular = sizes("R", "L");
const hot = sizes("HOT", "ICE");

export const ARTIPLATE_STARTER: StarterPreset = {
  key: "fine_dining",
  template_key: "dining_artiplate_a",
  sample_items_visible: true,
  site: {
    restaurant_name: "ARTIPLATE",
    restaurant_category: "브런치 카페",
    restaurant_type: "fine_dining",
    menu_cover_label: "",
    intro_title: "ARTIPLATE",
    intro_description: "색이 살아 있는 접시로 하루를 여는 브런치 카페예요.",
    brand_description: "계절 채소와 신선한 달걀로 만든 브런치를 하루 종일 만날 수 있어요.",
    menu_cover_title: "Artiplate.",
    menu_cover_description: "오늘도 한 접시 가득, 맛있는 하루",
    about_description: "접시마다 그날 들어온 재료를 가장 잘 어울리는 색으로 담아요.",
    opening_hours: "매일 08:00 - 21:00",
    restaurant_address: "",
    restaurant_phone: "",
    cover_image_url: asset("cover"),
    logo_url: null,
    logo_path: null,
    settings: {
      footer_notice_1: "마지막 주문은 저녁 8시 30분이에요",
      footer_notice_2: "달걀 익힘 정도는 주문할 때 알려 주세요",
      footer_notice_3: "알레르기가 있으면 직원에게 말씀해 주세요",
      // Off while the cover picture speaks for itself; the owner switches each one on under 안내 문구.
      footer_notice_1_visible: false,
      footer_notice_2_visible: false,
      footer_notice_3_visible: false,
      typography: { korean_font_key: "pretendard", english_font_key: "young-serif", font_size_scale_key: "m" },
    },
  },
  widgets: [],
  chefs: [],
  events: [],
  socialLinks: [],
  design_overrides: {
    backgroundColor: PAPER,
    sidebarBackgroundColor: MAROON,
    sidebarActiveColor: ORANGE,
    sidebarTextColor: "#F6E3CF",
    coverDescriptionColor: INK,
    koreanFont: "pretendard",
    englishFont: "young-serif",
    commonFonts: true,
    textColorGroupsVersion: 2,
    diningTextColorGroupsVersion: 3,
    textColors: { brand: ORANGE, pageTitle: ORANGE, category: INK, product: INK, price: INK, representative: INK, supporting: BROWN, information: INK },
    chipColors: { generalBackground: ORANGE, generalBorder: ORANGE, generalText: "#FFFFFF" },
  },
  decorations: { categorySideLine: { visible: false }, categoryUnderline: { visible: false }, categoryDivider: { visible: false } },
  cover_background: { color: "#EFE4D0", opacity: 0, text_visible: false },
  pages: [
    {
      key: "brunch", title: "All-Day Brunch", description: "달걀 한 알까지 주문이 들어오면 그때 조리해요", description_visible: true,
      layout_columns: 1, text_alignment: "left", legacy_section_key: "main_menu",
      categories: [
        { key: "plates", name: "브런치 플레이트", items: [
          dish("eggs-benedict", "에그 베네딕트", "EGGS BENEDICT", 16500, "수란과 햄에 레몬 향 홀랜다이즈를 듬뿍 올렸어요", { badge_label: "인기" }),
          dish("shakshuka", "샥슈카", "SHAKSHUKA", 15500, "토마토와 파프리카를 뭉근히 끓여 달걀 세 개를 올려요"),
          dish("avocado-toast", "아보카도 토스트", "AVOCADO TOAST", 14000, "바삭한 사워도우에 아보카도와 반숙 달걀, 래디시"),
          dish("mushroom-omelette", "버섯 오믈렛", "MUSHROOM OMELETTE", 15000, "버터에 볶은 버섯을 가득 넣은 폭신한 오믈렛"),
          dish("green-bean-eggs", "그린빈 수란", "GREEN BEANS & EGGS", 13500, "아삭한 그린빈과 수란에 구운 아몬드와 칠리를 더해요"),
          dish("french-toast", "브리오슈 프렌치 토스트", "BRIOCHE FRENCH TOAST", 14500, "두툼한 브리오슈에 딸기와 블루베리, 메이플 시럽"),
          dish("steak-eggs", "스테이크 앤 에그", "STEAK & EGGS", 24000, "미디엄 레어로 구운 스테이크 180g과 달걀, 알감자"),
          dish("salmon-rosti", "훈제연어 뢰스티", "SMOKED SALMON ROSTI", 17000, "바삭한 감자 뢰스티에 훈제연어와 사워크림, 딜"),
        ] },
      ],
    },
    {
      key: "pasta", title: "Pasta & Bowls", description: "오전 11시부터 준비되는 든든한 한 접시", description_visible: true,
      layout_columns: 1, text_alignment: "left", legacy_section_key: "main_menu",
      categories: [
        { key: "pasta", name: "파스타", items: [
          dish("tomato-spaghetti", "토마토 바질 스파게티", "TOMATO BASIL SPAGHETTI", 15000, "천천히 졸인 토마토소스에 바질과 파르메산", { ...regular(15000, 18000) }),
          dish("mushroom-rigatoni", "머쉬룸 크림 리가토니", "MUSHROOM CREAM RIGATONI", 17000, "볶은 버섯과 크림을 진하게 머금은 리가토니", { ...regular(17000, 20000) }),
          dish("pesto-fusilli", "바질 페스토 푸실리", "BASIL PESTO FUSILLI", 16000, "바질 페스토와 방울토마토, 고소한 잣", { ...regular(16000, 19000) }),
          dish("shrimp-linguine", "레몬 새우 링귀네", "LEMON SHRIMP LINGUINE", 18500, "구운 새우와 레몬을 올린 산뜻한 오일 파스타", { ...regular(18500, 21500) }),
        ] },
        { key: "bowls", name: "샐러드와 리소토", items: [
          dish("burrata-tomato", "부라타 토마토 샐러드", "BURRATA & TOMATO", 18000, "색색의 토마토 위에 크리미한 부라타를 통째로"),
          dish("pumpkin-risotto", "단호박 리소토", "PUMPKIN RISOTTO", 17500, "달큰한 단호박에 바삭한 세이지와 파르메산", { badge_label: "시즌 한정" }),
        ] },
      ],
    },
    {
      key: "sweets", title: "Sweets", description: "매장에서 매일 아침 구워요", description_visible: true,
      layout_columns: 1, text_alignment: "left", legacy_section_key: "main_menu",
      categories: [
        { key: "sweets", name: "디저트", items: [
          dish("basque-cheesecake", "바스크 치즈케이크", "BASQUE CHEESECAKE", 8500, "겉은 진하게 굽고 속은 촉촉하게 남긴 치즈케이크"),
          dish("lemon-tart", "레몬 머랭 타르트", "LEMON MERINGUE TART", 9000, "새콤한 레몬 크림에 불에 그을린 머랭"),
          dish("tiramisu", "티라미수", "TIRAMISU", 8500, "에스프레소를 적신 시트와 마스카포네 크림"),
          dish("apple-crumble", "애플 크럼블", "APPLE CRUMBLE", 9500, "따뜻한 사과 크럼블에 바닐라 아이스크림"),
        ] },
      ],
    },
    {
      key: "drinks", title: "Drinks", description: "브런치에 곁들이기 좋은 커피와 주스", description_visible: true,
      layout_columns: 1, text_alignment: "left", legacy_section_key: "dessert_drink",
      categories: [
        { key: "coffee", name: "커피와 티", items: [
          dish("americano", "아메리카노", "AMERICANO", 4800, "초콜릿처럼 묵직하고 고소한 하우스 블렌드", { ...hot(4800, 5300) }),
          dish("latte", "카페 라테", "CAFFE LATTE", 5500, "부드러운 우유 거품을 올린 진한 라테", { ...hot(5500, 6000) }),
          dish("cappuccino", "카푸치노", "CAPPUCCINO", 5500, "도톰한 거품에 카카오를 살짝 뿌려요", { ...hot(5500, 6000) }),
          dish("hibiscus-tea", "히비스커스 티", "HIBISCUS TEA", 6000, "새콤하게 우린 히비스커스에 민트를 띄워요", { ...hot(6000, 6500) }),
        ] },
        { key: "drinks", name: "주스와 칵테일", items: [
          dish("orange-juice", "착즙 오렌지 주스", "FRESH ORANGE JUICE", 7000, "주문하면 바로 짜는 오렌지 100% 주스"),
          dish("mimosa", "미모사", "MIMOSA", 11000, "스파클링 와인에 갓 짠 오렌지 주스를 더해요"),
        ] },
      ],
    },
  ],
};
