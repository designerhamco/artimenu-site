import { DEFAULT_MENU_PAGE_DISPLAY_SETTINGS, DEFAULT_PROMOTION_PAGE_DISPLAY_SETTINGS, serializeMenuPageDisplaySettings } from "../display-page-settings";
import { getTemplateMenuAppearance } from "../menu-appearance";
import type { MenuPageData } from "../menu-page-data";
import { getDefaultPageSettings } from "../../types/menu";
import { buildDisplayMenuAPreviewData, DISPLAY_STARTER_COUNTDOWN_MINUTES, type DisplayMenuAQaCase } from "./display-menu-a";

/**
 * RED BUN (버거 · 앨범형) and SLOW OVEN (베이커리 · 브런치 · 리스트형), 2027-01-03.
 * Each shows every Display page type once: 메뉴만, 사진 왼쪽, 사진만, 사진 오른쪽, 영상. General chips share one colour and sale
 * chips another; one sale shows a message and one a countdown, so the preview's options all have something to act on.
 */
type Sale = { price: number; badge: string; countdown?: true };
type Item = { key?: string; name: string; en: string; price: number | readonly (number | null)[]; badge?: string; sale?: Sale };
type Category = { name: string; columns?: readonly string[]; items: readonly Item[] };
type Page = { title: string; categories?: readonly Category[]; photo?: { file: string; side: "left" | "right" }; image?: string; video?: string };
type Starter = {
  name: string; category: string; type: string; description: string; address: string; hours: string;
  brandColor: string; saleColor: string; photos: boolean; pages: readonly Page[];
};
export type DisplayDesignerTemplateKey = "display_burger_a" | "display_bakery_a";

const item = (name: string, en: string, price: Item["price"], more: Omit<Item, "name" | "en" | "price"> = {}): Item => ({ name, en, price, ...more });

const DISPLAY_DESIGNER_STARTERS: Record<DisplayDesignerTemplateKey, Starter> = {
  display_burger_a: {
    name: "RED BUN", category: "패스트푸드", type: "restaurant", description: "두툼한 패티와 갓 구운 번으로 만드는 버거 가게입니다.", address: "서울시 예시구 레드로 8", hours: "매일 11:00 - 21:00",
    brandColor: "#C4161C", saleColor: "#C4161C", photos: true,
    pages: [
      { title: "버거", categories: [{ name: "BURGERS", items: [
        item("클래식 치즈버거", "CLASSIC CHEESEBURGER", 7900, { key: "classic-cheeseburger", badge: "인기" }),
        item("더블 치즈버거", "DOUBLE CHEESEBURGER", 10900, { key: "double-cheeseburger" }),
        item("베이컨 치즈버거", "BACON CHEESEBURGER", 9900, { key: "bacon-cheeseburger", sale: { price: 8500, badge: "시즌 특가" } }),
        item("머쉬룸 스위스 버거", "MUSHROOM SWISS", 9900, { key: "mushroom-swiss" }),
        item("크리스피 치킨버거", "CRISPY CHICKEN", 8500, { key: "crispy-chicken" }),
        item("피쉬버거", "FISH BURGER", 8500, { key: "fish-burger" }),
      ] }] },
      { title: "핫도그·샌드위치", photo: { file: "split-hot-dogs", side: "left" }, categories: [{ name: "HOT DOGS & SANDWICHES", columns: ["단품", "세트"], items: [
        item("칠리 치즈 도그", "CHILI CHEESE DOG", [6900, 9900], { key: "chili-cheese-dog", badge: "추천" }),
        item("클래식 핫도그", "CLASSIC HOT DOG", [5500, 8500], { key: "classic-hot-dog" }),
        item("치즈 도그", "CHEESE DOG", [6500, 9500], { key: "cheese-dog" }),
        item("치즈스테이크", "CHEESESTEAK", [9500, 12500], { key: "cheesesteak" }),
      ] }] },
      { title: "신메뉴 홍보", image: "promo-hot-chicken" },
      { title: "사이드·음료", photo: { file: "split-snacks", side: "right" }, categories: [
        { name: "SIDES", items: [
          item("감자튀김", "FRENCH FRIES", 3500, { key: "french-fries" }),
          item("어니언링", "ONION RINGS", 4500, { key: "onion-rings", sale: { price: 3500, badge: "오늘 특가", countdown: true } }),
        ] },
        { name: "DRINKS", items: [
          item("콜라", "COLA", 2500, { key: "cola" }),
          item("딸기 쉐이크", "STRAWBERRY SHAKE", 5500, { key: "strawberry-shake", badge: "NEW" }),
        ] },
      ] },
      { title: "버거 영상", video: "burger" },
    ],
  },
  display_bakery_a: {
    name: "SLOW OVEN", category: "카페", type: "cafe", description: "매일 아침 빵을 굽고 천천히 브런치를 준비하는 베이커리 카페입니다.", address: "서울시 예시구 오븐로 20", hours: "매일 09:00 - 21:00",
    brandColor: "#191C1B", saleColor: "#A8452C", photos: false,
    pages: [
      { title: "커피·베이커리", categories: [
        { name: "COFFEE", columns: ["HOT", "ICE"], items: [
          item("아메리카노", "AMERICANO", [4500, 4800]), item("카페 라떼", "CAFE LATTE", [5000, 5300]),
          item("바닐라 라떼", "VANILLA LATTE", [5500, 5800], { badge: "인기" }), item("플랫 화이트", "FLAT WHITE", [5200, null]), item("카푸치노", "CAPPUCCINO", [5000, null]), item("콜드브루", "COLD BREW", [null, 5300]),
        ] },
        { name: "TEA & ADE", items: [item("얼그레이", "EARL GREY", 5000), item("말차 라떼", "MATCHA LATTE", 5800), item("레몬 에이드", "LEMON ADE", 6000), item("자몽 에이드", "GRAPEFRUIT ADE", 6000)] },
        { name: "BAKERY", items: [
          item("버터 크루아상", "BUTTER CROISSANT", 4200, { badge: "BEST" }), item("소금빵", "SALT BREAD", 3500), item("뺑 오 쇼콜라", "PAIN AU CHOCOLAT", 4800),
          item("시나몬 롤", "CINNAMON ROLL", 5200, { sale: { price: 4500, badge: "시즌 특가" } }), item("치아바타", "CIABATTA", 4500), item("앙버터", "RED BEAN BUTTER", 5500),
        ] },
        { name: "SANDWICH", items: [item("햄 치즈 샌드위치", "HAM & CHEESE", 8500), item("연어 베이글", "SALMON BAGEL", 9800), item("에그 샌드위치", "EGG SANDWICH", 7500), item("바질 치킨 샌드위치", "BASIL CHICKEN", 8900)] },
      ] },
      { title: "브런치", photo: { file: "split-brunch", side: "left" }, categories: [{ name: "BRUNCH", items: [
        item("프렌치 토스트", "FRENCH TOAST", 14000), item("아보카도 토스트", "AVOCADO TOAST", 13500), item("에그 베네딕트", "EGGS BENEDICT", 15500),
        item("버섯 오믈렛", "MUSHROOM OMELETTE", 14500), item("샥슈카", "SHAKSHUKA", 15000, { badge: "추천" }), item("팬케이크", "PANCAKES", 13000),
      ] }] },
      { title: "베이커리 홍보", image: "promo-bread" },
      { title: "디저트", photo: { file: "split-dessert", side: "right" }, categories: [
        { name: "DESSERT", columns: ["조각", "홀"], items: [
          item("티라미수", "TIRAMISU", [7500, 42000], { badge: "NEW" }), item("치즈케이크", "CHEESECAKE", [7000, 39000]),
          item("레몬 타르트", "LEMON TART", [6800, 38000]), item("당근 케이크", "CARROT CAKE", [6500, 36000]),
        ] },
        { name: "COOKIE & SCONE", items: [item("초코칩 쿠키", "CHOCOLATE CHIP COOKIE", 3500), item("버터 스콘", "BUTTER SCONE", 4000, { sale: { price: 3200, badge: "오늘 특가", countdown: true } })] },
      ] },
      { title: "커피 영상", video: "espresso" },
    ],
  },
};

export const isDisplayDesignerTemplate = (templateKey: string | null | undefined): templateKey is DisplayDesignerTemplateKey =>
  Boolean(templateKey && Object.hasOwn(DISPLAY_DESIGNER_STARTERS, templateKey));

function pageDisplaySettings(page: Page, asset: (file: string) => string) {
  if (page.video || page.image) return serializeMenuPageDisplaySettings({
    ...DEFAULT_PROMOTION_PAGE_DISPLAY_SETTINGS,
    promotion: {
      ...DEFAULT_PROMOTION_PAGE_DISPLAY_SETTINGS.promotion, title: null, description: null, mediaPath: null, videoPath: null,
      ...(page.video ? { mediaType: "video", mediaUrl: null, videoUrl: asset(`${page.video}.mp4`), videoSource: "url" }
        : { mediaType: "image", mediaUrl: asset(`${page.image}.webp`), videoUrl: null, videoSource: null }),
    },
  });
  if (page.photo) return serializeMenuPageDisplaySettings({
    ...DEFAULT_MENU_PAGE_DISPLAY_SETTINGS, menuLayoutType: "split_image_menu", splitImagePosition: page.photo.side,
    splitImage: { url: asset(`${page.photo.file}.webp`), path: null, title: null, description: null, position: page.photo.side },
  });
  return serializeMenuPageDisplaySettings(DEFAULT_MENU_PAGE_DISPLAY_SETTINGS);
}

export function buildDisplayDesignerPreviewData(templateKey: DisplayDesignerTemplateKey, qaCase: DisplayMenuAQaCase | null = null): MenuPageData {
  const starter = DISPLAY_DESIGNER_STARTERS[templateKey], base = buildDisplayMenuAPreviewData(qaCase);
  const slug = templateKey.replaceAll("_", "-"), siteId = `template-preview-${slug}`;
  const asset = (file: string) => `/menu-templates/${templateKey}/${file}`;
  const pageSettings = { ...getDefaultPageSettings(), design: { appearance: getTemplateMenuAppearance(templateKey) } } as MenuPageData["pageSettings"];
  const menuSite: MenuPageData["menuSite"] = {
    ...base.menuSite, id: siteId, name: starter.name, slug: `preview-${slug}`, template_key: templateKey, brand_color: starter.brandColor,
    business_name: starter.name, restaurant_name: starter.name, restaurant_category: starter.category, restaurant_type: starter.type,
    business_address: starter.address, restaurant_address: starter.address, brand_description: starter.description, opening_hours: starter.hours,
    page_settings: pageSettings, settings: {},
  };
  // Layout checks reuse the 썸머블루 quantity cases with this template's look.
  if (qaCase) return { ...base, menuSite, pageSettings, items: base.items.map(row => ({ ...row, image_url: starter.photos ? asset("classic-cheeseburger.webp") : null })) };

  const pages: MenuPageData["pages"] = [], categories: MenuPageData["categories"] = [], items: MenuPageData["items"] = [], timeSales: MenuPageData["timeSales"] = [];
  starter.pages.forEach((page, pageIndex) => {
    const pageId = `${siteId}-page-${pageIndex}`;
    pages.push({ ...base.pages[0], id: pageId, title: page.title, sort_order: pageIndex, display_settings: pageDisplaySettings(page, asset) });
    (page.categories ?? []).forEach((category, categoryIndex) => {
      const categoryId = `${siteId}-category-${pageIndex}-${categoryIndex}`;
      const columnId = (index: number) => `${categoryId}-price-column-${index + 1}`;
      categories.push({
        ...base.categories[0], id: categoryId, menu_page_id: pageId, name: category.name, sort_order: categoryIndex + 1,
        priceColumns: (category.columns ?? []).map((label, index) => ({ id: columnId(index), categoryId, key: `option-${index + 1}`, label, sortOrder: index + 1, visible: true })),
      });
      category.items.forEach((row, itemIndex) => {
        const id = `${siteId}-item-${pageIndex}-${categoryIndex}-${itemIndex}`, prices = typeof row.price === "number" ? null : row.price;
        items.push({
          ...base.items[0], id, category_id: categoryId, name: row.name, set_name: row.en, price: typeof row.price === "number" ? row.price : row.price.find(price => price != null) ?? 0, price_label: null,
          image_url: starter.photos ? asset(`${row.key}.webp`) : null, badge: row.badge ?? null, badge_label: row.badge ?? null,
          recommended: false, is_best: false, is_sold_out: false, sort_order: itemIndex + 1,
          priceColumnValues: (prices ?? []).flatMap((price, index) => price == null ? [] : [{ id: `${id}-value-${index + 1}`, priceColumnId: columnId(index), price, priceLabel: null, visible: true }]),
        });
        if (!row.sale) return;
        const { sale } = row;
        timeSales.push({
          ...base.timeSales[0], id: `${id}-time-sale`, name: `${row.name} ${sale.badge}`, badgeText: sale.badge, badgeBackgroundColor: starter.saleColor,
          timeDisplayMode: sale.countdown ? "countdown" : "message", displayText: sale.countdown ? null : "이번 시즌에만",
          ...(sale.countdown ? { startsAt: new Date(base.initialNowMs).toISOString(), endsAt: new Date(base.initialNowMs + DISPLAY_STARTER_COUNTDOWN_MINUTES * 60_000).toISOString() } : {}),
          items: [{ id: `${id}-time-sale-target`, menuItemId: id, priceColumnId: null, salePrice: sale.price, salePriceLabel: null, visible: true }],
        });
      });
    });
  });
  return { ...base, menuSite, pageSettings, pages, categories, items, priceOptions: [], timeSales };
}

type Copy = Record<string, string>;
const COPY_ROWS: readonly (readonly [ko: string, en: string, zh: string, ja: string])[] = [
  ["RED BUN", "RED BUN", "RED BUN", "RED BUN"], ["SLOW OVEN", "SLOW OVEN", "SLOW OVEN", "SLOW OVEN"],
  ["패스트푸드", "Fast food", "快餐", "ファストフード"], ["카페", "Cafe", "咖啡馆", "カフェ"],
  ["두툼한 패티와 갓 구운 번으로 만드는 버거 가게입니다.", "A burger shop with thick patties and freshly baked buns.", "用厚实肉饼和新鲜出炉的面包制作汉堡的小店。", "厚みのあるパティと焼きたてのバンズで作るバーガーショップです。"],
  ["매일 아침 빵을 굽고 천천히 브런치를 준비하는 베이커리 카페입니다.", "A bakery cafe baking bread every morning and taking its time over brunch.", "每天清晨烤制面包、用心准备早午餐的烘焙咖啡馆。", "毎朝パンを焼き、ゆっくりとブランチを仕込むベーカリーカフェです。"],
  ["서울시 예시구 레드로 8", "8 Red-ro, Yesi-gu, Seoul", "首尔市示例区 Red路 8", "ソウル市イェシ区 レッド路 8"], ["서울시 예시구 오븐로 20", "20 Oven-ro, Yesi-gu, Seoul", "首尔市示例区 Oven路 20", "ソウル市イェシ区 オーブン路 20"],
  ["매일 11:00 - 21:00", "Daily 11:00 - 21:00", "每日 11:00 - 21:00", "毎日 11:00 - 21:00"], ["매일 09:00 - 21:00", "Daily 09:00 - 21:00", "每日 09:00 - 21:00", "毎日 09:00 - 21:00"],
  ["디스플레이 메뉴보드 미리보기", "Digital menu board preview", "电子菜单屏预览", "デジタルメニューボードプレビュー"],
  ["버거", "Burgers", "汉堡", "バーガー"], ["핫도그·샌드위치", "Hot dogs & sandwiches", "热狗·三明治", "ホットドッグ・サンドイッチ"], ["신메뉴 홍보", "New menu", "新品推荐", "新メニューのご案内"],
  ["사이드·음료", "Sides & drinks", "小食·饮料", "サイド・ドリンク"], ["버거 영상", "Burger video", "汉堡视频", "バーガー動画"],
  ["커피·베이커리", "Coffee & bakery", "咖啡·烘焙", "コーヒー・ベーカリー"], ["브런치", "Brunch", "早午餐", "ブランチ"], ["베이커리 홍보", "From the oven", "烘焙推荐", "ベーカリーのご案内"],
  ["디저트", "Desserts", "甜点", "デザート"], ["커피 영상", "Coffee video", "咖啡视频", "コーヒー動画"],
  ["BURGERS", "BURGERS", "汉堡", "バーガー"], ["HOT DOGS & SANDWICHES", "HOT DOGS & SANDWICHES", "热狗与三明治", "ホットドッグ＆サンドイッチ"], ["SIDES", "SIDES", "小食", "サイド"], ["DRINKS", "DRINKS", "饮料", "ドリンク"],
  ["COFFEE", "COFFEE", "咖啡", "コーヒー"], ["TEA & ADE", "TEA & ADE", "茶与气泡饮", "ティー＆エード"], ["BAKERY", "BAKERY", "烘焙", "ベーカリー"], ["SANDWICH", "SANDWICH", "三明治", "サンドイッチ"],
  ["BRUNCH", "BRUNCH", "早午餐", "ブランチ"], ["DESSERT", "DESSERT", "甜点", "デザート"], ["COOKIE & SCONE", "COOKIE & SCONE", "曲奇与司康", "クッキー＆スコーン"],
  ["클래식 치즈버거", "Classic Cheeseburger", "经典芝士汉堡", "クラシックチーズバーガー"], ["더블 치즈버거", "Double Cheeseburger", "双层芝士汉堡", "ダブルチーズバーガー"],
  ["베이컨 치즈버거", "Bacon Cheeseburger", "培根芝士汉堡", "ベーコンチーズバーガー"], ["머쉬룸 스위스 버거", "Mushroom Swiss", "蘑菇瑞士芝士汉堡", "マッシュルームスイスバーガー"],
  ["크리스피 치킨버거", "Crispy Chicken", "香脆鸡肉汉堡", "クリスピーチキンバーガー"], ["피쉬버거", "Fish Burger", "鱼排汉堡", "フィッシュバーガー"],
  ["칠리 치즈 도그", "Chili Cheese Dog", "辣味芝士热狗", "チリチーズドッグ"], ["클래식 핫도그", "Classic Hot Dog", "经典热狗", "クラシックホットドッグ"], ["치즈 도그", "Cheese Dog", "芝士热狗", "チーズドッグ"], ["치즈스테이크", "Cheesesteak", "芝士牛排三明治", "チーズステーキ"],
  ["감자튀김", "French Fries", "薯条", "フライドポテト"], ["어니언링", "Onion Rings", "洋葱圈", "オニオンリング"], ["콜라", "Cola", "可乐", "コーラ"], ["딸기 쉐이크", "Strawberry Shake", "草莓奶昔", "ストロベリーシェイク"],
  ["아메리카노", "Americano", "美式咖啡", "アメリカーノ"], ["카페 라떼", "Cafe Latte", "拿铁咖啡", "カフェラテ"], ["바닐라 라떼", "Vanilla Latte", "香草拿铁", "バニララテ"], ["플랫 화이트", "Flat White", "馥芮白", "フラットホワイト"], ["콜드브루", "Cold Brew", "冷萃咖啡", "コールドブリュー"], ["카푸치노", "Cappuccino", "卡布奇诺", "カプチーノ"], ["자몽 에이드", "Grapefruit Ade", "西柚气泡饮", "グレープフルーツエード"], ["앙버터", "Red Bean Butter", "红豆黄油面包", "あんバター"], ["바질 치킨 샌드위치", "Basil Chicken", "罗勒鸡肉三明治", "バジルチキンサンド"],
  ["얼그레이", "Earl Grey", "伯爵茶", "アールグレイ"], ["말차 라떼", "Matcha Latte", "抹茶拿铁", "抹茶ラテ"], ["레몬 에이드", "Lemon Ade", "柠檬气泡饮", "レモンエード"],
  ["버터 크루아상", "Butter Croissant", "黄油可颂", "バタークロワッサン"], ["소금빵", "Salt Bread", "海盐面包", "塩パン"], ["뺑 오 쇼콜라", "Pain au Chocolat", "巧克力可颂", "パン・オ・ショコラ"], ["시나몬 롤", "Cinnamon Roll", "肉桂卷", "シナモンロール"], ["치아바타", "Ciabatta", "恰巴塔", "チャバタ"],
  ["햄 치즈 샌드위치", "Ham & Cheese", "火腿芝士三明治", "ハムチーズサンド"], ["연어 베이글", "Salmon Bagel", "三文鱼贝果", "サーモンベーグル"], ["에그 샌드위치", "Egg Sandwich", "鸡蛋三明治", "エッグサンド"],
  ["프렌치 토스트", "French Toast", "法式吐司", "フレンチトースト"], ["아보카도 토스트", "Avocado Toast", "牛油果吐司", "アボカドトースト"], ["에그 베네딕트", "Eggs Benedict", "班尼迪克蛋", "エッグベネディクト"], ["버섯 오믈렛", "Mushroom Omelette", "蘑菇欧姆蛋", "マッシュルームオムレツ"], ["샥슈카", "Shakshuka", "北非蛋", "シャクシュカ"], ["팬케이크", "Pancakes", "松饼", "パンケーキ"],
  ["티라미수", "Tiramisu", "提拉米苏", "ティラミス"], ["치즈케이크", "Cheesecake", "芝士蛋糕", "チーズケーキ"], ["레몬 타르트", "Lemon Tart", "柠檬挞", "レモンタルト"], ["당근 케이크", "Carrot Cake", "胡萝卜蛋糕", "キャロットケーキ"], ["초코칩 쿠키", "Chocolate Chip Cookie", "巧克力豆曲奇", "チョコチップクッキー"], ["버터 스콘", "Butter Scone", "黄油司康", "バタースコーン"],
  ["시즌 특가", "Season deal", "季节特惠", "シーズン特価"], ["오늘 특가", "Today only", "今日特惠", "本日の特価"], ["이번 시즌에만", "This season only", "仅限本季", "今シーズン限定"],
  ["베이컨 치즈버거 시즌 특가", "Bacon Cheeseburger season deal", "培根芝士汉堡季节特惠", "ベーコンチーズバーガー シーズン特価"], ["어니언링 오늘 특가", "Onion Rings today only", "洋葱圈今日特惠", "オニオンリング 本日の特価"],
  ["시나몬 롤 시즌 특가", "Cinnamon Roll season deal", "肉桂卷季节特惠", "シナモンロール シーズン特価"], ["버터 스콘 오늘 특가", "Butter Scone today only", "黄油司康今日特惠", "バタースコーン 本日の特価"],
];
const column = (index: 1 | 2 | 3): Copy => Object.fromEntries(COPY_ROWS.map(row => [row[0], row[index]]));
export const DISPLAY_DESIGNER_COPY: Record<"en" | "zh" | "ja", Copy> = { en: column(1), zh: column(2), ja: column(3) };
