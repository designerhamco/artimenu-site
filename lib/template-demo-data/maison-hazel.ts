import type { StarterItem, StarterPreset } from "@/lib/menu-starter-presets";

/**
 * MAISON HAZEL (2026-12-30): a designer list for French fine dining, on the full-page Dining layout. Black type centred on
 * off-white paper, with one engraved illustration (image widget) between the two categories of every page.
 */
const INK = "#1F1C19", PAPER = "#F4F2ED", CREAM = "#F1E4D3", GREY = "#5C554E", WINE = "#5A1F1B";
const asset = (name: string) => `/menu-templates/dining_maison_hazel_a/${name}.webp`;
const dish = (key: string, name: string, set_name: string, price: number, description: string, options: Partial<StarterItem> = {}): StarterItem =>
  ({ key, name, set_name, price, description, image_url: null, ...options });
const step = (key: string, name: string, set_name: string, description: string): StarterItem => ({ key, name, set_name, price: 0, description, image_url: null });
const sizes = (first: string, second: string) => (price: number, larger: number) => ({ price_options: [{ label: first, price }, { label: second, price: larger }] });
const glass = sizes("Glass", "Bottle");

export const MAISON_HAZEL_STARTER: StarterPreset = {
  key: "fine_dining",
  template_key: "dining_maison_hazel_a",
  sample_items_visible: true,
  site: {
    restaurant_name: "MAISON HAZEL",
    restaurant_category: "프렌치 파인다이닝",
    restaurant_type: "fine_dining",
    menu_cover_label: "",
    intro_title: "MAISON HAZEL",
    intro_description: "촛불 아래에서 정통 프렌치 코스를 내는 파인다이닝입니다.",
    brand_description: "오래된 프렌치 조리법에 우리 계절의 재료를 더해 한 접시씩 냅니다.",
    menu_cover_title: "MAISON HAZEL",
    menu_cover_description: "촛불 아래, 천천히 이어지는 프렌치 디너",
    about_description: "헤이즐넛 나무가 있던 오래된 집에서 이름을 가져왔습니다.",
    opening_hours: "화-일 12:00 - 22:00",
    restaurant_address: "",
    restaurant_phone: "",
    cover_image_url: asset("cover"),
    logo_url: null,
    logo_path: null,
    settings: {
      footer_notice_1: "예약 시간 15분 전부터 입장하실 수 있습니다",
      footer_notice_2: "알레르기와 못 드시는 재료를 미리 알려 주세요",
      footer_notice_3: "와인 반입은 한 병당 50,000원입니다",
      typography: { korean_font_key: "nanum-myeongjo", english_font_key: "forum", font_size_scale_key: "m" },
    },
  },
  widgets: [
    { key: "hazel-chandelier", page_key: "course", type: "image", title: null, description: null, image_url: asset("chandelier"), image_path: null, sort_order: 1, visible: true, settings: { aspectRatio: "3:1", objectFit: "contain", objectPosition: "center", textAlign: "center", placement: "flow", altText: "샹들리에 일러스트" } },
    { key: "hazel-shell", page_key: "carte", type: "image", title: null, description: null, image_url: asset("shell"), image_path: null, sort_order: 1, visible: true, settings: { aspectRatio: "3:1", objectFit: "contain", objectPosition: "center", textAlign: "center", placement: "flow", altText: "조개와 꽃 장식 일러스트" } },
    { key: "hazel-candelabra", page_key: "dessert", type: "image", title: null, description: null, image_url: asset("candelabra"), image_path: null, sort_order: 1, visible: true, settings: { aspectRatio: "3:1", objectFit: "contain", objectPosition: "center", textAlign: "center", placement: "flow", altText: "촛대와 헤이즐넛 가지 일러스트" } },
    { key: "hazel-wine", page_key: "wine", type: "image", title: null, description: null, image_url: asset("wine"), image_path: null, sort_order: 1, visible: true, settings: { aspectRatio: "3:1", objectFit: "contain", objectPosition: "center", textAlign: "center", placement: "flow", altText: "와인과 포도 덩굴 일러스트" } },
  ],
  chefs: [],
  events: [],
  socialLinks: [],
  design_overrides: {
    backgroundColor: PAPER,
    coverDescriptionColor: CREAM,
    koreanFont: "nanum-myeongjo",
    englishFont: "forum",
    commonFonts: true,
    textColorGroupsVersion: 2,
    diningTextColorGroupsVersion: 3,
    textColors: { brand: CREAM, pageTitle: INK, category: INK, product: INK, price: INK, representative: CREAM, supporting: GREY, information: CREAM },
    chipColors: { generalBorder: WINE, generalText: WINE },
  },
  decorations: { categorySideLine: { visible: false }, categoryUnderline: { visible: false }, categoryDivider: { visible: false } },
  cover_background: { color: "#2A100D", opacity: 0 },
  pages: [
    {
      key: "course", title: "Table d’Hôte", description: "한 계절을 천천히 따라가는 메종의 코스", description_visible: true,
      layout_columns: 1, text_alignment: "center", legacy_section_key: "main_menu",
      categories: [
        { key: "lunch", name: "런치 코스", description: "계절 재료로 차린 네 접시의 점심", description_visible: true, course_price: 78000, course_price_label: "₩78,000", course_price_visible: true, course_price_description: "1인 기준 · 정오부터 오후 2시까지", course_price_description_visible: true, items: [
          step("l-amuse", "아뮈즈 부슈", "AMUSE-BOUCHE", "헤이즐넛 튀일 · 염소치즈"),
          step("l-trout", "송어 콩피", "TROUT CONFIT", "오이 · 딜 · 크렘 프레슈"),
          step("l-guinea", "뿔닭 로스트", "ROAST GUINEA FOWL", "버섯 · 뱅 존 소스"),
          step("l-paris-brest", "파리 브레스트", "PARIS-BREST", "헤이즐넛 프랄리네"),
        ] },
        { key: "dinner", name: "디너 코스", description: "헤이즐넛 향으로 시작해 수플레로 끝나는 여섯 접시", description_visible: true, course_price: 165000, course_price_label: "₩165,000", course_price_visible: true, course_price_description: "1인 기준 · 와인 페어링 + ₩98,000", course_price_description_visible: true, items: [
          step("d-amuse", "세 가지 작은 접시", "THREE SMALL BITES", "셰프의 첫 인사"),
          step("d-scallop", "가리비 카르파초", "SCALLOP CARPACCIO", "헤이즐넛 오일 · 감귤 · 캐비아"),
          step("d-onion", "양파 콩소메", "ONION CONSOMME", "콩테 치즈 · 트러플"),
          step("d-turbot", "광어 뵈르 블랑", "TURBOT BEURRE BLANC", "샴페인 · 리크 · 차이브"),
          step("d-beef", "한우 안심", "HANWOO TENDERLOIN", "셀러리악 · 보르들레즈 소스"),
          step("d-dessert", "헤이즐넛 수플레", "HAZELNUT SOUFFLE", "바닐라 아이스크림"),
        ] },
      ],
    },
    {
      key: "carte", title: "À la Carte", description: "코스 대신 한 접시씩 고를 수 있어요", description_visible: true,
      layout_columns: 1, text_alignment: "center", legacy_section_key: "main_menu",
      categories: [
        { key: "hors", name: "오르되브르", items: [
          dish("foie-gras", "푸아그라 테린", "FOIE GRAS TERRINE", 38000, "무화과 잼 · 브리오슈"),
          dish("beef-tartare", "비프 타르타르", "BEEF TARTARE", 32000, "케이퍼 · 노른자 · 감자칩"),
          dish("onion-soup", "그라탱 어니언 수프", "FRENCH ONION SOUP", 24000, "오래 볶은 양파 · 콩테 치즈"),
          dish("burgundy-snails", "부르고뉴 달팽이", "BURGUNDY SNAILS", 29000, "마늘 허브 버터 · 6개"),
        ] },
        { key: "plats", name: "메인 요리", items: [
          dish("lobster", "랍스터 테르미도르", "LOBSTER THERMIDOR", 89000, "코냑 크림 · 그뤼에르"),
          dish("duck-breast", "오리 가슴살 로스트", "ROAST DUCK BREAST", 58000, "체리 · 비트 · 오리 주"),
          dish("beef-rossini", "안심 로시니", "TENDERLOIN ROSSINI", 98000, "푸아그라 · 트러플 · 마데이라 소스", { badge_label: "시그니처" }),
          dish("sea-bass", "농어 푸알레", "PAN-SEARED SEA BASS", 54000, "펜넬 · 홍합 · 사프란"),
        ] },
      ],
    },
    {
      key: "dessert", title: "Fromage & Dessert", description: "식사의 마지막을 천천히 마무리하는 시간", description_visible: true,
      layout_columns: 1, text_alignment: "center", legacy_section_key: "dessert_drink",
      categories: [
        { key: "fromage", name: "치즈", items: [
          dish("cheese-three", "치즈 세 가지", "THREE CHEESES", 26000, "콩테 · 브리 · 로크포르"),
          dish("cheese-five", "치즈 다섯 가지", "FIVE CHEESES", 38000, "메종이 숙성한 치즈와 꿀"),
        ] },
        { key: "dessert", name: "디저트", items: [
          dish("hazelnut-paris-brest", "헤이즐넛 파리 브레스트", "HAZELNUT PARIS-BREST", 18000, "프랄리네 크림 · 구운 헤이즐넛", { badge_label: "시그니처" }),
          dish("creme-brulee", "크렘 브륄레", "CREME BRULEE", 15000, "마다가스카르 바닐라"),
          dish("tarte-tatin", "타르트 타탱", "TARTE TATIN", 17000, "캐러멜 사과 · 크렘 프레슈"),
          dish("chocolate-souffle", "초콜릿 수플레", "CHOCOLATE SOUFFLE", 19000, "주문 후 20분 · 바닐라 소스"),
        ] },
      ],
    },
    {
      key: "wine", title: "Cave à Vin", description: "소믈리에가 요리에 맞춰 고른 와인", description_visible: true,
      layout_columns: 1, text_alignment: "center", legacy_section_key: "dessert_drink",
      categories: [
        { key: "white", name: "샴페인과 화이트", items: [
          dish("champagne", "브뤼 샴페인", "CHAMPAGNE BRUT", 28000, "상파뉴 · 청사과와 구운 빵의 향", { ...glass(28000, 160000) }),
          dish("chablis", "샤블리", "CHABLIS", 22000, "부르고뉴 · 단단한 미네랄과 산도", { ...glass(22000, 120000) }),
        ] },
        { key: "red", name: "레드", items: [
          dish("pinot-noir", "부르고뉴 피노 누아", "BOURGOGNE PINOT NOIR", 24000, "부르고뉴 · 붉은 과실과 젖은 숲", { ...glass(24000, 135000) }),
          dish("saint-emilion", "생테밀리옹 그랑 크뤼", "SAINT-EMILION GRAND CRU", 29000, "보르도 · 자두와 삼나무의 긴 여운", { ...glass(29000, 170000) }),
        ] },
      ],
    },
  ],
};
