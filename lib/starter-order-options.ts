import type { MenuOrderCustomization, MenuOrderOptionGroup } from "./menu-order-customization";

/**
 * Order options of the starter menus (템플릿 샘플). One source for the catalog
 * preview and for a newly created menu, so both show the same 담기 choices.
 * Existing purchased menus are never touched. Every name here needs its English,
 * Japanese and Chinese copy in lib/order-option-copy.ts.
 */
type StarterOrderGroup = {
  name: string;
  required?: boolean;
  /** How many choices can be picked. Default 1. */
  max?: number;
  /** Price column keys (e.g. "ice", "set") this group applies to. Skipped when the category has no such column. */
  scope?: string[];
  choices: [name: string, price: number][];
};
type StarterOrderEntry = { groups: StarterOrderGroup[]; allowRequest?: boolean };
/** Category options apply to every item; `items` (by starter key or name) replaces them, `null` removes them. */
type StarterCategoryOrderOptions = StarterOrderEntry & { items?: Record<string, StarterOrderEntry | null>; course?: StarterOrderEntry };

const group = (name: string, choices: [string, number][], rest: Omit<StarterOrderGroup, "name" | "choices"> = {}): StarterOrderGroup => ({ name, choices, ...rest });

const COFFEE_EXTRA = group("커피 옵션", [["샷 추가", 500], ["디카페인 변경", 500]], { max: 2 });
const MILK = group("우유 변경", [["오트 밀크", 700], ["두유", 500], ["저지방 우유", 0]]);
const ICE = group("얼음", [["얼음 적게", 0], ["얼음 많이", 0]]);
const ICE_ONLY = group("얼음", [["얼음 적게", 0], ["얼음 많이", 0]], { scope: ["ice"] });
const SWEETNESS = group("당도", [["덜 달게", 0], ["달지 않게", 0]]);
const CREAM_EXTRA = group("추가 옵션", [["샷 추가", 500], ["크림 추가", 700]], { max: 2 });
const BAKERY_SIDE = group("곁들임 추가", [["버터", 500], ["딸기잼", 500], ["생크림", 1000]], { max: 2 });
const DONENESS = group("굽기", [["미디엄 레어", 0], ["미디엄", 0], ["미디엄 웰던", 0], ["웰던", 0]], { required: true });
const DIPPING = group("디핑 소스", [["케첩", 0], ["트러플 마요", 0], ["갈릭 아이올리", 0]], { required: true });

const CAFE: Record<string, StarterCategoryOrderOptions> = {
  coffee: { groups: [COFFEE_EXTRA, MILK, ICE_ONLY] },
  signature: { groups: [CREAM_EXTRA, SWEETNESS] },
  nonCoffee: { groups: [MILK, SWEETNESS, ICE_ONLY] },
  ade: { groups: [SWEETNESS, ICE] },
  bakery: { groups: [BAKERY_SIDE] },
};

const FOCACCIA = group("빵 추가", [["포카치아", 2500]]);
const DIM_SUM_SAUCE = group("소스", [["간장 소스", 0], ["고추기름", 0]], { max: 2 });
const FLOWER_BUNS = group("추가", [["꽃빵 튀김", 4000]]);

const TEMPLATE_OPTIONS: Record<string, Record<string, StarterCategoryOrderOptions>> = {
  cafe_design_a: {
    "signature-coffee": { groups: [group("추가 옵션", [["말차 샷 추가", 800], ["크림 추가", 700]], { max: 2 }), MILK] },
    "classic-coffee": CAFE.coffee,
    "non-coffee": CAFE.nonCoffee,
    ade: CAFE.ade,
    bakery: CAFE.bakery,
  },
  cafe_mocha_forest_a: {
    "signature-coffee": CAFE.signature,
    "classic-coffee": CAFE.coffee,
    "non-coffee": CAFE.nonCoffee,
    ade: CAFE.ade,
    bakery: CAFE.bakery,
  },
  cafe_sunday_line_a: {
    signature: CAFE.signature,
    coffee: CAFE.coffee,
    "non-coffee": CAFE.nonCoffee,
    "tea-ade": CAFE.ade,
    "bakery-dessert": CAFE.bakery,
  },
  cafe_van_gogh_a: {
    antipasti: { allowRequest: true, groups: [group("빵 추가", [["포카치아", 3000]])] },
    pasta: { groups: [
      group("면 변경", [["리가토니", 0], ["링귀네", 0]]),
      group("추가", [["치즈 추가", 2000], ["트러플 추가", 6000]], { max: 2 }),
    ] },
    pizza: { groups: [group("추가 토핑", [["버팔로 모차렐라", 4000], ["살라미", 3000], ["루콜라", 2000]], { max: 3 })] },
    secondi: { allowRequest: true, groups: [group("사이드", [["구운 감자", 0], ["그린 샐러드", 0], ["구운 채소", 0]], { required: true })] },
    dolci: { groups: [group("음료 추가", [["에스프레소", 3000], ["디저트 와인", 9000]], { max: 2 })] },
    bevande: { groups: [], items: {
      "aperol-spritz": { groups: [ICE] },
      limonata: { groups: [SWEETNESS, ICE] },
      espresso: { groups: [group("커피 옵션", [["샷 추가", 500], ["디카페인 변경", 500]], { max: 2 })] },
    } },
  },
  restaurant_aonami_a: {
    sashimi: { allowRequest: true, groups: [group("추가", [["생와사비", 1000], ["밥 추가", 2000]], { max: 2 })] },
    sushi: { groups: [group("와사비", [["와사비 적게", 0], ["와사비 빼기", 0]])] },
    maki: { groups: [group("추가 토핑", [["날치알", 1500], ["아보카도", 2000]], { max: 2 })] },
    donburi: { allowRequest: true, groups: [group("추가", [["밥 추가", 2000], ["온천 달걀", 1500], ["미소국", 2000]], { max: 3 })] },
    drink: { groups: [ICE], items: { "draft-beer": null, hojicha: { groups: [group("온도", [["따뜻하게", 0], ["차갑게", 0]], { required: true })] } } },
  },
  restaurant_hanago_a: {
    signature: { allowRequest: true, groups: [], items: {
      "sashimi-moriawase": { groups: [group("추가", [["생와사비", 1000], ["밥 추가", 2000]], { max: 2 })] },
      "salmon-sushi": { groups: [group("와사비", [["와사비 적게", 0], ["와사비 빼기", 0]])] },
      "kaisen-don": { allowRequest: true, groups: [group("추가", [["밥 추가", 2000], ["온천 달걀", 1500], ["미소국", 2000]], { max: 3 })] },
      "ebi-ten-roll": { groups: [group("추가 토핑", [["날치알", 1500], ["아보카도", 2000]], { max: 2 })] },
    } },
    sashimi: { allowRequest: true, groups: [group("추가", [["생와사비", 1000], ["밥 추가", 2000]], { max: 2 })] },
    sushi: { groups: [group("와사비", [["와사비 적게", 0], ["와사비 빼기", 0]])] },
    "roll-donburi": { allowRequest: true, groups: [group("추가", [["밥 추가", 2000], ["온천 달걀", 1500], ["미소국", 2000]], { max: 3 })], items: {
      "salmon-avocado-roll": { groups: [group("추가 토핑", [["날치알", 1500], ["아보카도", 2000]], { max: 2 })] },
      futomaki: { groups: [group("추가 토핑", [["날치알", 1500], ["아보카도", 2000]], { max: 2 })] },
    } },
    drink: { groups: [], items: {
      "yuzu-highball": { groups: [ICE] },
      "cold-sake": { groups: [group("온도", [["따뜻하게", 0], ["차갑게", 0]], { required: true })] },
      hojicha: { groups: [group("온도", [["따뜻하게", 0], ["차갑게", 0]], { required: true })] },
    } },
  },
  fast_food_pauls_burger_a: {
    burgers: { allowRequest: true, groups: [
      group("세트 변경", [["감자튀김 + 콜라", 4500], ["어니언링 + 콜라", 5500]]),
      group("추가 토핑", [["패티 추가", 3500], ["베이컨", 2000], ["치즈 추가", 1000]], { max: 3 }),
      group("빼기", [["피클 빼기", 0], ["양파 빼기", 0]], { max: 2 }),
    ] },
    "chicken-fish": { allowRequest: true, groups: [
      group("세트 변경", [["감자튀김 + 콜라", 4500], ["어니언링 + 콜라", 5500]]),
      group("추가 토핑", [["베이컨", 2000], ["치즈 추가", 1000]], { max: 2 }),
    ] },
    sandwich: { allowRequest: true, groups: [
      group("세트 변경", [["감자튀김 + 콜라", 4500], ["어니언링 + 콜라", 5500]]),
      group("빼기", [["피클 빼기", 0], ["양파 빼기", 0]], { max: 2 }),
    ] },
    sides: { groups: [DIPPING], items: { "chili-cheese-fries": { groups: [group("추가 토핑", [["베이컨", 2000], ["치즈 추가", 1000]], { max: 2 })] } } },
    drinks: { groups: [ICE], items: {
      "vanilla-shake": { groups: [group("추가 옵션", [["생크림", 1000], ["샷 추가", 500]], { max: 2 })] },
      "strawberry-shake": { groups: [group("추가 옵션", [["생크림", 1000]])] },
    } },
  },
  restaurant_gnq_a: {
    dimsum: { groups: [group("소스", [["간장 소스", 0], ["고추기름", 0]], { max: 2 })] },
    noodles: { allowRequest: true, groups: [
      group("맵기", [["순한맛", 0], ["보통맛", 0], ["매운맛", 0]]),
      group("추가", [["면 사리 추가", 2000], ["고수 추가", 500]], { max: 2 }),
    ], items: { "beef-noodle": { groups: [group("추가", [["소고기 추가", 4000], ["면 사리 추가", 2000], ["고수 추가", 500]], { max: 3 })] } } },
    mains: { allowRequest: true, groups: [group("추가", [["공깃밥", 1000], ["꽃빵 튀김", 4000]], { max: 2 })] },
    rice: { groups: [group("추가", [["달걀 추가", 1000], ["곱빼기", 2000]], { max: 2 })] },
    sweets: { groups: [], items: {
      "milk-tea": { groups: [group("온도", [["따뜻하게", 0], ["차갑게", 500]], { required: true })] },
      "bubble-tea": { groups: [SWEETNESS, group("추가", [["펄 추가", 500]])] },
    } },
  },
  restaurant_toriclub_a: {
    tori: { allowRequest: true, groups: [group("양념", [["소금", 0], ["타레", 0]], { required: true })], items: { tsukune: { groups: [group("추가", [["달걀노른자", 1000]])] } } },
    grill: { groups: [group("양념", [["소금", 0], ["타레", 0]], { required: true })] },
    sides: { allowRequest: true, groups: [], items: { karaage: { groups: [group("추가", [["레몬 추가", 500], ["마요네즈", 500]], { max: 2 })] } } },
    rice: { allowRequest: true, groups: [], items: {
      oyakodon: { groups: [group("추가", [["밥 추가", 2000], ["온천 달걀", 1500], ["미소국", 2000]], { max: 3 })] },
      "tori-ramen": { groups: [group("추가", [["면 사리 추가", 2000], ["온천 달걀", 1500]], { max: 2 })] },
    } },
    drinks: { groups: [ICE], items: { "draft-beer": null, sake: { groups: [group("온도", [["따뜻하게", 0], ["차갑게", 0]], { required: true })] } } },
  },
  restaurant_aged_hanwoo_a: {
    aged: { allowRequest: true, groups: [DONENESS, group("곁들임 추가", [["구운 채소", 6000], ["생와사비", 2000]], { max: 2 })] },
    meals: { allowRequest: true, groups: [], items: {
      tomahawk: { groups: [DONENESS, group("곁들임 추가", [["구운 채소", 6000], ["생와사비", 2000]], { max: 2 })] },
      yukhoe: { groups: [group("추가", [["달걀노른자", 1000]])] },
      "doenjang-stew": { groups: [group("추가", [["공깃밥", 1000], ["소고기 추가", 5000]], { max: 2 })] },
      naengmyeon: { groups: [group("추가", [["면 사리 추가", 3000], ["달걀 추가", 1000]], { max: 2 })] },
    } },
    drinks: { groups: [], items: {
      "yuzu-highball": { groups: [ICE] },
      "pear-tea": { groups: [group("온도", [["따뜻하게", 0], ["차갑게", 0]], { required: true })] },
    } },
  },
  dining_saladia_a: {
    signature: { allowRequest: true, groups: [group("드레싱", [["발사믹", 0], ["시저", 0], ["오리엔탈", 0]], { required: true }), group("추가 토핑", [["아보카도", 2500], ["그릴 치킨", 3500]], { max: 2 })] },
    brunch: { allowRequest: true, groups: [group("추가", [["베이컨", 3000], ["아보카도", 2500]], { max: 2 })], items: {
      "french-toast": { groups: [group("추가", [["바닐라 아이스크림", 2500]])] },
      "ricotta-pancakes": { groups: [group("추가", [["바닐라 아이스크림", 2500]])] },
    } },
    sides: { groups: [], items: { "tomato-soup": { groups: [FOCACCIA] }, "pumpkin-soup": { groups: [FOCACCIA] }, "hummus-pita": { groups: [group("추가", [["피타 추가", 2000]])] } } },
    drinks: { groups: [ICE], items: { americano: { groups: [COFFEE_EXTRA, ICE] }, "matcha-latte": { groups: [MILK, ICE] } } },
  },
  dining_suachu_a: {
    starters: { allowRequest: true, groups: [], items: {
      xiaolongbao: { groups: [DIM_SUM_SAUCE] }, hagao: { groups: [DIM_SUM_SAUCE] }, "siu-mai": { groups: [DIM_SUM_SAUCE] }, "spring-rolls": { groups: [DIM_SUM_SAUCE] },
    } },
    mains: { allowRequest: true, groups: [], items: { "chili-shrimp": { groups: [FLOWER_BUNS] }, "dongpo-pork": { groups: [FLOWER_BUNS] } } },
    rice: { allowRequest: true, groups: [], items: {
      jjamppong: { groups: [group("맵기", [["순한맛", 0], ["보통맛", 0], ["매운맛", 0]], { required: true }), group("추가", [["곱빼기", 3000]])] },
      jajangmyeon: { groups: [group("추가", [["곱빼기", 3000], ["계란 프라이", 1000]], { max: 2 })] },
      "mapo-tofu": { groups: [group("추가", [["공깃밥", 1000]])] },
    } },
    "suachu-course": { groups: [], course: { allowRequest: true, groups: [group("식사 선택", [["유니짜장", 0], ["해물 짬뽕", 0]], { required: true })] } },
  },
  dining_artiplate_a: {
    plates: { allowRequest: true, groups: [], items: {
      "eggs-benedict": { groups: [group("추가", [["훈제 연어", 4000], ["아보카도", 2500]], { max: 2 })] },
      "avocado-toast": { groups: [group("추가", [["훈제 연어", 4000], ["달걀 추가", 1500]], { max: 2 })] },
      "mushroom-omelette": { groups: [group("추가", [["베이컨", 3000], ["아보카도", 2500]], { max: 2 })] },
      "french-toast": { groups: [group("추가", [["바닐라 아이스크림", 2500]])] },
      "steak-eggs": { groups: [group("굽기", [["레어", 0], ["미디엄 레어", 0], ["미디엄", 0], ["웰던", 0]], { required: true })] },
    } },
    pasta: { allowRequest: true, groups: [group("추가", [["그릴 치킨", 3500], ["베이컨", 3000]], { max: 2 })] },
    bowls: { allowRequest: true, groups: [] },
    coffee: { groups: [], items: { americano: { groups: [COFFEE_EXTRA] }, latte: { groups: [MILK] }, cappuccino: { groups: [MILK] } } },
  },
  dining_maison_hazel_a: {
    lunch: { groups: [], course: { allowRequest: true, groups: [group("페어링", [["논알코올 페어링", 32000]])] } },
    dinner: { groups: [], course: { allowRequest: true, groups: [group("페어링", [["와인 페어링", 98000], ["논알코올 페어링", 58000]]), group("메인 굽기", [["미디엄 레어", 0], ["미디엄", 0], ["웰던", 0]], { required: true })] } },
    plats: { allowRequest: true, groups: [], items: {
      "beef-rossini": { groups: [group("굽기", [["레어", 0], ["미디엄 레어", 0], ["미디엄", 0], ["웰던", 0]], { required: true })] },
    } },
    hors: { allowRequest: true, groups: [] },
  },
  dining_wild_crust_a: {
    sandwiches: { allowRequest: true, groups: [group("추가", [["아보카도", 2500], ["베이컨", 3000], ["달걀 추가", 1500]], { max: 3 })] },
    morning: { allowRequest: true, groups: [group("추가", [["아보카도", 2500], ["베이컨", 3000]], { max: 2 })] },
    sides: { groups: [], items: { "tomato-soup": { groups: [FOCACCIA] } } },
    coffee: { groups: [], items: { "iced-americano": { groups: [COFFEE_EXTRA, ICE] }, "iced-latte": { groups: [MILK, ICE] } } },
  },
  fast_food_loop_bagel_a: {
    "classic-bagels": { groups: [
      group("베이글 옵션", [["토스팅", 0], ["반으로 커팅", 0]], { max: 2 }),
      group("크림치즈 추가", [["플레인 크림치즈", 1500], ["쪽파 크림치즈", 1900], ["허니 월넛 크림치즈", 2200]]),
    ] },
    "bagel-sandwiches": { allowRequest: true, groups: [
      group("추가 토핑", [["체더 치즈", 1000], ["베이컨", 1500], ["아보카도", 2000]], { max: 3 }),
      group("세트 음료", [["아메리카노 세트", 2500], ["레몬 스파클링 세트", 3500]]),
    ] },
    "coffee-drinks": { groups: [COFFEE_EXTRA, ICE], items: { "lemon-sparkling": { groups: [SWEETNESS, ICE] } } },
  },
  restaurant_onue_a: {
    starters: { groups: [], items: {
      salad: { groups: [group("토핑 추가", [["그릴 치킨", 4000], ["부라타 치즈", 5000]], { max: 2 })] },
      "roasted-beet-salad": { groups: [group("토핑 추가", [["그릴 치킨", 4000], ["부라타 치즈", 5000]], { max: 2 })] },
    } },
    mains: { allowRequest: true, groups: [group("추가 선택", [["면 추가", 3000], ["파르미지아노 추가", 2000]], { max: 2 })], items: {
      steak: { allowRequest: true, groups: [DONENESS, group("소스", [["레드와인 소스", 0], ["페퍼 소스", 0]])] },
      risotto: { allowRequest: true, groups: [group("추가 선택", [["파르미지아노 추가", 2000], ["트러플 오일", 3000]], { max: 2 })] },
    } },
    sides: { groups: [], items: { fries: { groups: [DIPPING] } } },
    drinks: { groups: [], items: {
      americano: { groups: [COFFEE_EXTRA, ICE] },
      ade: { groups: [SWEETNESS, ICE] },
      "lemon-mint-soda": { groups: [SWEETNESS, ICE] },
    } },
  },
};

const PAIRING = (wine: number, zeroProof: number) => group("페어링", [["와인 페어링", wine], ["논알코올 페어링", zeroProof]]);
const COURSE_MAIN = group("메인 굽기", [["미디엄 레어", 0], ["미디엄", 0], ["웰던", 0]], { required: true });

/** Category keys shared by the default (기본 디자인) starters and both Dining starters. */
const COMMON_OPTIONS: Record<string, StarterCategoryOrderOptions> = {
  "basic-main": { allowRequest: true, groups: [
    group("세트 음료", [["레몬 에이드", 0], ["자몽 에이드", 0], ["아이스티", 0], ["탄산수", 0]], { required: true, scope: ["set"] }),
    group("추가 선택", [["치즈 추가", 1500], ["계란 프라이", 1000], ["공깃밥", 1000]], { max: 2 }),
  ] },
  "basic-sides": { groups: [], items: {
    "green-salad": { groups: [group("드레싱", [["발사믹", 0], ["오리엔탈", 0], ["시저", 0]], { required: true })] },
    fries: { groups: [DIPPING] },
  } },
  "basic-desserts": { groups: [], items: {
    "chocolate-brownie": { groups: [group("곁들임 추가", [["바닐라 아이스크림", 2000], ["생크림", 1000]], { max: 2 })] },
    cheesecake: { groups: [group("곁들임 추가", [["바닐라 아이스크림", 2000], ["생크림", 1000]], { max: 2 })] },
  } },
  "basic-drinks": { groups: [ICE], items: { "sparkling-water": null } },
  "aube-signature-course": { groups: [], course: { allowRequest: true, groups: [PAIRING(120000, 70000), COURSE_MAIN] } },
  "main-course": { groups: [], items: { "한우 안심": { allowRequest: true, groups: [DONENESS] } } },
  "marais-evening-course": { groups: [], course: { allowRequest: true, groups: [PAIRING(95000, 55000), COURSE_MAIN] } },
  "from-the-land": { groups: [], items: {
    "한우 채끝": { allowRequest: true, groups: [DONENESS] },
    "오리 가슴살": { allowRequest: true, groups: [group("굽기", [["미디엄", 0], ["웰던", 0]], { required: true })] },
  } },
};

function findCategoryOptions(templateKey: string | null | undefined, categoryKey: string | null | undefined) {
  if (!categoryKey) return null;
  return TEMPLATE_OPTIONS[templateKey ?? ""]?.[categoryKey] ?? COMMON_OPTIONS[categoryKey] ?? null;
}

function toGroups(groups: StarterOrderGroup[], resolvePriceColumnId?: (key: string) => string | undefined): MenuOrderOptionGroup[] {
  return groups.flatMap((entry, groupIndex): MenuOrderOptionGroup[] => {
    const priceColumnIds = entry.scope?.flatMap(key => resolvePriceColumnId?.(key) ?? []);
    // A scoped group needs every one of its price columns; without them it would wrongly apply to all prices.
    if (entry.scope && priceColumnIds?.length !== entry.scope.length) return [];
    const id = `g${groupIndex + 1}`;
    return [{
      id,
      name: entry.name,
      required: entry.required ?? false,
      max: Math.min(entry.max ?? 1, entry.choices.length),
      ...(priceColumnIds?.length ? { priceColumnIds } : {}),
      choices: entry.choices.map(([name, price], choiceIndex) => ({ id: `${id}c${choiceIndex + 1}`, name, price })),
    }];
  });
}

/** `order_customization` of one starter menu item, or null when the item has no order options. */
export function getStarterItemOrderCustomization(
  templateKey: string | null | undefined,
  category: { key?: string; course_price?: number | null },
  item: { key?: string; name: string },
  resolvePriceColumnId?: (key: string) => string | undefined,
): MenuOrderCustomization | null {
  // Menus inside a priced course are ordered through the course, never on their own.
  if (category.course_price != null && category.course_price > 0) return null;
  const options = findCategoryOptions(templateKey, category.key);
  if (!options) return null;
  const override = options.items && (item.key && item.key in options.items ? options.items[item.key]
    : item.name in options.items ? options.items[item.name] : undefined);
  if (override === null) return null;
  const entry = override ?? options;
  const groups = toGroups(entry.groups, resolvePriceColumnId);
  if (groups.length === 0 && !entry.allowRequest) return null;
  return { title: "", choices: [], allowRequest: entry.allowRequest ?? false, ...(groups.length > 0 ? { groups } : {}) };
}

/** Order options of a starter 코스 (priced Dining category), or null when it has none. */
export function getStarterCourseOrderOptions(
  templateKey: string | null | undefined,
  category: { key?: string; course_price?: number | null },
): { groups: MenuOrderOptionGroup[]; allowRequest: boolean } | null {
  if (!(category.course_price != null && category.course_price > 0)) return null;
  const course = findCategoryOptions(templateKey, category.key)?.course;
  if (!course) return null;
  return { groups: toGroups(course.groups), allowRequest: course.allowRequest ?? false };
}
