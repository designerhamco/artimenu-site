import type { StarterItem, StarterPreset } from "@/lib/menu-starter-presets";

/**
 * WILD CRUST (2026-12-30): a designer album for sandwich cafes, on the standard full-page album. Cut-out focaccia sandwiches on a
 * pure white page with hand-lettered black English; the cover is one picture (hand-painted logo above
 * one huge sandwich), so its text is switched off (커버 페이지 › 글자 표시).
 */
const INK = "#121212", GREY = "#4B4B4B", LEAF = "#D9E86B";
const asset = (name: string) => `/menu-templates/dining_wild_crust_a/${name}.webp`;
const dish = (key: string, name: string, set_name: string, price: number, description: string, options: Partial<StarterItem> = {}): StarterItem =>
  ({ key, name, set_name, price, description, image_url: asset(key), ...options });
const sizes = (first: string, second: string) => (price: number, larger: number) => ({ price_options: [{ label: first, price }, { label: second, price: larger }] });
const regular = sizes("R", "L");

export const WILD_CRUST_STARTER: StarterPreset = {
  key: "fine_dining",
  template_key: "dining_wild_crust_a",
  sample_items_visible: true,
  site: {
    restaurant_name: "WILD CRUST",
    restaurant_category: "샌드위치 카페",
    restaurant_type: "fine_dining",
    menu_cover_label: "",
    intro_title: "WILD CRUST",
    intro_description: "겉은 거칠고 속은 촉촉한 포카치아로 만드는 샌드위치 카페예요.",
    brand_description: "매일 아침 구운 포카치아에 신선한 재료를 가득 채워요.",
    menu_cover_title: "WILD CRUST",
    menu_cover_description: "거친 크러스트, 더 거침없는 속재료",
    about_description: "하루 동안 천천히 발효한 반죽만 써요.",
    opening_hours: "매일 08:00 - 19:00",
    restaurant_address: "",
    restaurant_phone: "",
    cover_image_url: asset("cover"),
    logo_url: asset("logo"),
    logo_path: null,
    settings: {
      footer_notice_1: "빵이 떨어지면 일찍 문을 닫아요",
      footer_notice_2: "포장 주문도 할 수 있어요",
      footer_notice_3: "알레르기가 있으면 직원에게 말씀해 주세요",
      // Off while the cover picture speaks for itself; the owner switches each one on under 안내 문구.
      footer_notice_1_visible: false,
      footer_notice_2_visible: false,
      footer_notice_3_visible: false,
      typography: { korean_font_key: "pretendard", english_font_key: "walter-turncoat", font_size_scale_key: "m" },
    },
  },
  widgets: [
    { key: "wild-bake-times", page_key: "sandwiches", type: "text", title: "빵 나오는 시간", description: "오전 8시와 낮 12시, 오후 4시에 갓 구운 포카치아가 나와요. 준비한 빵이 떨어지면 일찍 닫을 수 있어요.", sort_order: 2, visible: true, settings: { textAlign: "left", placement: "flow" } },
  ],
  chefs: [],
  events: [],
  socialLinks: [],
  design_overrides: {
    backgroundColor: "#FFFFFF",
    coverDescriptionColor: INK,
    koreanFont: "pretendard",
    englishFont: "walter-turncoat",
    commonFonts: true,
    textColorGroupsVersion: 2,
    diningTextColorGroupsVersion: 3,
    textColors: { brand: INK, pageTitle: INK, category: INK, product: INK, price: INK, representative: INK, supporting: GREY, information: GREY },
    chipColors: { generalBackground: LEAF, generalBorder: LEAF, generalText: INK },
  },
  decorations: { categorySideLine: { visible: true, width: 2, style: "solid", color: INK }, categoryUnderline: { visible: false }, categoryDivider: { visible: false } },
  cover_background: { color: "#FFFFFF", opacity: 0, text_visible: false },
  pages: [
    {
      key: "sandwiches", title: "Sandwiches", description: "매일 굽는 포카치아 사이에 재료를 아낌없이 넣어요", description_visible: true,
      layout_columns: 1, text_alignment: "left", legacy_section_key: "main_menu",
      categories: [
        { key: "sandwiches", name: "포카치아 샌드위치", items: [
          dish("roast-beef", "로스트 비프 루콜라", "ROAST BEEF & ARUGULA", 13900, "얇게 저민 로스트 비프와 루콜라, 홀스래디시 크림", { badge_label: "인기" }),
          dish("mortadella-burrata", "모르타델라 부라타", "MORTADELLA & BURRATA", 14900, "모르타델라에 부라타와 피스타치오를 가득"),
          dish("caprese", "카프레제", "CAPRESE", 11900, "생모차렐라와 잘 익은 토마토, 바질 페스토"),
          dish("pesto-chicken", "페스토 치킨", "PESTO CHICKEN", 12900, "그릴에 구운 닭가슴살과 선드라이 토마토"),
          dish("turkey-avocado", "터키 아보카도", "TURKEY AVOCADO", 13500, "훈제 터키와 아보카도, 바삭한 베이컨"),
          dish("salmon-dill", "훈제연어 딜", "SMOKED SALMON DILL", 14500, "훈제연어와 딜 크림치즈, 케이퍼와 적양파"),
          dish("grilled-veggie", "구운 채소 후무스", "GRILLED VEGGIE HUMMUS", 11900, "가지와 호박, 파프리카를 구워 후무스와 함께", { badge_label: "비건" }),
          dish("truffle-mushroom", "트러플 버섯 멜트", "TRUFFLE MUSHROOM MELT", 13900, "볶은 버섯에 녹인 치즈와 트러플 오일"),
        ] },
      ],
    },
    {
      key: "morning", title: "Morning", description: "오전 11시까지 주문할 수 있는 가벼운 아침", description_visible: true,
      layout_columns: 1, text_alignment: "left", legacy_section_key: "main_menu",
      categories: [
        { key: "morning", name: "모닝 샌드위치", items: [
          dish("egg-bacon", "에그 베이컨", "EGG & BACON", 8900, "부드러운 스크램블에 두툼한 베이컨"),
          dish("ham-cheese", "햄 치즈 멜트", "HAM & CHEESE MELT", 8500, "구운 햄과 길게 늘어나는 그뤼에르 치즈"),
          dish("egg-salad", "에그 샐러드", "EGG SALAD", 7900, "큼직하게 으깬 달걀과 차이브 마요네즈"),
          dish("banana-peanut", "바나나 피넛버터", "BANANA PEANUT BUTTER", 7500, "고소한 땅콩버터에 바나나와 꿀"),
        ] },
      ],
    },
    {
      key: "sides", title: "Sides", description: "샌드위치 옆에 하나 더", description_visible: true,
      layout_columns: 1, text_alignment: "left", legacy_section_key: "main_menu",
      categories: [
        { key: "sides", name: "사이드", items: [
          dish("potato-chips", "와일드 칩스", "WILD CHIPS", 4500, "두껍게 썰어 튀기고 바다소금을 뿌려요"),
          dish("tomato-soup", "토마토 수프", "TOMATO SOUP", 6500, "포카치아를 찍어 먹기 좋은 진한 수프"),
          dish("caesar-salad", "시저 샐러드", "CAESAR SALAD", 8900, "로메인과 포카치아 크루통, 파르메산"),
          dish("focaccia-bites", "포카치아 바이츠", "FOCACCIA BITES", 5500, "로즈메리 오일을 두른 한입 포카치아"),
        ] },
      ],
    },
    {
      key: "drinks", title: "Slush & Drinks", description: "빵만큼 신경 써서 만드는 차가운 음료", description_visible: true,
      layout_columns: 1, text_alignment: "left", legacy_section_key: "dessert_drink",
      categories: [
        { key: "slush", name: "슬러시", items: [
          dish("lemon-slush", "레몬 슬러시", "LEMON SLUSH", 5500, "레몬을 통째로 갈아 넣은 새콤한 슬러시", { ...regular(5500, 6500) }),
          dish("strawberry-slush", "딸기 슬러시", "STRAWBERRY SLUSH", 5900, "달콤한 딸기를 듬뿍 얼려 갈았어요", { ...regular(5900, 6900) }),
          dish("peach-slush", "복숭아 슬러시", "PEACH SLUSH", 5900, "향긋한 백도로 만든 부드러운 슬러시", { ...regular(5900, 6900) }),
          dish("grape-slush", "포도 슬러시", "GRAPE SLUSH", 5900, "진한 포도즙을 그대로 얼린 슬러시", { ...regular(5900, 6900) }),
        ] },
        { key: "coffee", name: "커피와 탄산", items: [
          dish("iced-americano", "아이스 아메리카노", "ICED AMERICANO", 4500, "샌드위치와 잘 맞는 깔끔한 블렌드"),
          dish("iced-latte", "아이스 라테", "ICED LATTE", 5000, "고소한 우유에 진한 에스프레소"),
          dish("lemonade", "수제 레모네이드", "HOMEMADE LEMONADE", 5500, "직접 담근 레몬청에 탄산을 더해요"),
          dish("craft-cola", "크래프트 콜라", "CRAFT COLA", 5500, "향신료와 레몬 껍질로 끓인 콜라 시럽"),
        ] },
      ],
    },
  ],
};
