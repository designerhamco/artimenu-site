import type { SupportedLocale } from "./locales";
import { formatMenuMoney, translateMenuText } from "./menu-ui-copy";

/**
 * English · Japanese · Chinese names of the starter order options (lib/starter-order-options.ts), matched by the exact
 * Korean name. Kept apart from MENU_UI_COPY so short words ("추가", "소스") never change other menu text.
 * A name the owner typed that is not listed here shows as typed.
 */
export const ORDER_OPTION_COPY: Record<string, readonly [string, string, string]> = {
  // Group names
  "가격 옵션": ["Price option", "価格オプション", "价格选项"],
  "곁들임 추가": ["Add a side", "付け合わせを追加", "加配料"],
  "굽기": ["Doneness", "焼き加減", "熟度"],
  "당도": ["Sweetness", "甘さ", "甜度"],
  "드레싱": ["Dressing", "ドレッシング", "沙拉酱"],
  "디핑 소스": ["Dipping sauce", "ディップソース", "蘸酱"],
  "메인 굽기": ["Main doneness", "メインの焼き加減", "主菜熟度"],
  "면 변경": ["Change pasta", "パスタの変更", "更换面条"],
  "베이글 옵션": ["Bagel options", "ベーグルオプション", "贝果选项"],
  "빵 추가": ["Add bread", "パンを追加", "加面包"],
  "사이드": ["Side", "サイド", "配菜"],
  "세트 음료": ["Set drink", "セットドリンク", "套餐饮品"],
  "소스": ["Sauce", "ソース", "酱汁"],
  "얼음": ["Ice", "氷", "冰量"],
  "우유 변경": ["Change milk", "ミルクの変更", "更换牛奶"],
  "음료 추가": ["Add a drink", "ドリンクを追加", "加饮品"],
  "추가": ["Extras", "追加", "加料"],
  "추가 선택": ["Extras", "追加", "加料"],
  "추가 옵션": ["Extras", "追加オプション", "加料选项"],
  "추가 토핑": ["Extra toppings", "追加トッピング", "加配料"],
  "커피 옵션": ["Coffee options", "コーヒーオプション", "咖啡选项"],
  "크림치즈 추가": ["Add cream cheese", "クリームチーズを追加", "加奶油奶酪"],
  "토핑 추가": ["Add toppings", "トッピングを追加", "加配料"],
  "페어링": ["Pairing", "ペアリング", "配酒"],
  // Choices
  "갈릭 아이올리": ["Garlic aioli", "ガーリックアイオリ", "蒜香蛋黄酱"],
  "계란 프라이": ["Fried egg", "目玉焼き", "煎蛋"],
  "공깃밥": ["Steamed rice", "ライス", "米饭"],
  "구운 감자": ["Roasted potatoes", "ローストポテト", "烤土豆"],
  "구운 채소": ["Roasted vegetables", "ロースト野菜", "烤时蔬"],
  "그린 샐러드": ["Green salad", "グリーンサラダ", "田园沙拉"],
  "그릴 치킨": ["Grilled chicken", "グリルチキン", "烤鸡肉"],
  "논알코올 페어링": ["Non-alcoholic pairing", "ノンアルコールペアリング", "无酒精配饮"],
  "달지 않게": ["Unsweetened", "甘さなし", "不加糖"],
  "덜 달게": ["Less sweet", "甘さ控えめ", "少糖"],
  "두유": ["Soy milk", "豆乳", "豆奶"],
  "디저트 와인": ["Dessert wine", "デザートワイン", "甜酒"],
  "디카페인 변경": ["Switch to decaf", "デカフェに変更", "换成低因咖啡"],
  "딸기잼": ["Strawberry jam", "いちごジャム", "草莓果酱"],
  "레드와인 소스": ["Red wine sauce", "赤ワインソース", "红酒酱汁"],
  "레몬 스파클링 세트": ["Lemon sparkling set", "レモンスパークリングセット", "柠檬气泡饮套餐"],
  "레몬 에이드": ["Lemon ade", "レモンエード", "柠檬气泡饮"],
  "루콜라": ["Arugula", "ルッコラ", "芝麻菜"],
  "리가토니": ["Rigatoni", "リガトーニ", "粗管面"],
  "링귀네": ["Linguine", "リングイネ", "扁意面"],
  "말차 샷 추가": ["Extra matcha shot", "抹茶ショットを追加", "加一份抹茶"],
  "면 추가": ["Extra pasta", "麺を追加", "加面"],
  "미디엄": ["Medium", "ミディアム", "五分熟"],
  "미디엄 레어": ["Medium rare", "ミディアムレア", "三分熟"],
  "미디엄 웰던": ["Medium well", "ミディアムウェルダン", "七分熟"],
  "바닐라 아이스크림": ["Vanilla ice cream", "バニラアイスクリーム", "香草冰淇淋"],
  "반으로 커팅": ["Cut in half", "半分にカット", "对半切开"],
  "발사믹": ["Balsamic", "バルサミコ", "意大利香醋"],
  "버터": ["Butter", "バター", "黄油"],
  "버팔로 모차렐라": ["Buffalo mozzarella", "水牛モッツァレラ", "水牛马苏里拉奶酪"],
  "베이컨": ["Bacon", "ベーコン", "培根"],
  "부라타 치즈": ["Burrata", "ブッラータチーズ", "布拉塔奶酪"],
  "살라미": ["Salami", "サラミ", "萨拉米香肠"],
  "생크림": ["Whipped cream", "生クリーム", "鲜奶油"],
  "샷 추가": ["Extra shot", "ショットを追加", "加一份浓缩"],
  "시저": ["Caesar", "シーザー", "凯撒酱"],
  "아메리카노 세트": ["Americano set", "アメリカーノセット", "美式咖啡套餐"],
  "아보카도": ["Avocado", "アボカド", "牛油果"],
  "아이스티": ["Iced tea", "アイスティー", "冰茶"],
  "얼음 많이": ["Extra ice", "氷多め", "多冰"],
  "얼음 적게": ["Less ice", "氷少なめ", "少冰"],
  "에스프레소": ["Espresso", "エスプレッソ", "意式浓缩咖啡"],
  "오리엔탈": ["Asian-style", "和風", "和风酱"],
  "오트 밀크": ["Oat milk", "オーツミルク", "燕麦奶"],
  "와인 페어링": ["Wine pairing", "ワインペアリング", "葡萄酒搭配"],
  "웰던": ["Well done", "ウェルダン", "全熟"],
  "자몽 에이드": ["Grapefruit ade", "グレープフルーツエード", "西柚气泡饮"],
  "저지방 우유": ["Low-fat milk", "低脂肪牛乳", "低脂牛奶"],
  "쪽파 크림치즈": ["Chive cream cheese", "チャイブクリームチーズ", "香葱奶油奶酪"],
  "체더 치즈": ["Cheddar", "チェダーチーズ", "切达奶酪"],
  "치즈 추가": ["Extra cheese", "チーズを追加", "加奶酪"],
  "케첩": ["Ketchup", "ケチャップ", "番茄酱"],
  "크림 추가": ["Extra cream", "クリームを追加", "加奶油"],
  "탄산수": ["Sparkling water", "炭酸水", "气泡水"],
  "토스팅": ["Toasted", "トースト", "烘烤"],
  "트러플 마요": ["Truffle mayo", "トリュフマヨ", "松露蛋黄酱"],
  "트러플 오일": ["Truffle oil", "トリュフオイル", "松露油"],
  "트러플 추가": ["Add truffle", "トリュフを追加", "加松露"],
  "파르미지아노 추가": ["Extra Parmigiano", "パルミジャーノを追加", "加帕玛森奶酪"],
  "페퍼 소스": ["Pepper sauce", "ペッパーソース", "黑胡椒酱"],
  "포카치아": ["Focaccia", "フォカッチャ", "佛卡夏面包"],
  "플레인 크림치즈": ["Plain cream cheese", "プレーンクリームチーズ", "原味奶油奶酪"],
  "허니 월넛 크림치즈": ["Honey walnut cream cheese", "ハニーウォルナッツクリームチーズ", "蜂蜜核桃奶油奶酪"],
  // AONAMI
  "와사비": ["Wasabi", "わさび", "芥末"],
  "온도": ["Temperature", "温度", "温度"],
  "생와사비": ["Fresh wasabi", "生わさび", "现磨芥末"],
  "밥 추가": ["Extra rice", "ごはん追加", "加米饭"],
  "와사비 적게": ["Less wasabi", "わさび少なめ", "少芥末"],
  "와사비 빼기": ["No wasabi", "さび抜き", "不要芥末"],
  "날치알": ["Flying fish roe", "とびこ", "飞鱼籽"],
  "온천 달걀": ["Onsen egg", "温泉卵", "温泉蛋"],
  "미소국": ["Miso soup", "味噌汁", "味噌汤"],
  "따뜻하게": ["Hot", "ホット", "热"],
  "차갑게": ["Cold", "アイス", "冰"],
  // PAUL'S BURGER
  "세트 변경": ["Make it a set", "セットに変更", "换成套餐"],
  "감자튀김 + 콜라": ["Fries + cola", "ポテト＋コーラ", "薯条＋可乐"],
  "어니언링 + 콜라": ["Onion rings + cola", "オニオンリング＋コーラ", "洋葱圈＋可乐"],
  "패티 추가": ["Extra patty", "パティを追加", "加一片肉饼"],
  "빼기": ["Leave out", "抜き", "不要"],
  "피클 빼기": ["No pickles", "ピクルス抜き", "不要酸黄瓜"],
  "양파 빼기": ["No onion", "玉ねぎ抜き", "不要洋葱"],
  // GNQ
  "간장 소스": ["Soy sauce", "醤油だれ", "酱油"],
  "고추기름": ["Chili oil", "ラー油", "辣油"],
  "맵기": ["Spice level", "辛さ", "辣度"],
  "순한맛": ["Mild", "甘口", "微辣"],
  "보통맛": ["Medium", "普通", "中辣"],
  "매운맛": ["Hot & spicy", "辛口", "特辣"],
  "면 사리 추가": ["Extra noodles", "麺を追加", "加面"],
  "고수 추가": ["Add cilantro", "パクチー追加", "加香菜"],
  "소고기 추가": ["Extra beef", "牛肉を追加", "加牛肉"],
  "꽃빵 튀김": ["Fried mantou buns", "揚げ花巻", "炸银丝卷"],
  "피타 추가": ["Extra pita", "ピタ追加", "加皮塔饼"],
  "달걀 추가": ["Add egg", "卵を追加", "加蛋"],
  "곱빼기": ["Large portion", "大盛り", "加大份"],
  "펄 추가": ["Extra pearls", "タピオカ追加", "加珍珠"],
  // TORICLUB
  "양념": ["Seasoning", "味付け", "调味"],
  "소금": ["Salt (shio)", "塩", "盐味"],
  "타레": ["Sweet soy (tare)", "たれ", "酱汁味"],
  "달걀노른자": ["Egg yolk", "卵黄", "蛋黄"],
  "레몬 추가": ["Extra lemon", "レモン追加", "加柠檬"],
  "마요네즈": ["Mayonnaise", "マヨネーズ", "蛋黄酱"],
  // ARTIPLATE
  "레어": ["Rare", "レア", "一分熟"],
  "훈제 연어": ["Smoked salmon", "スモークサーモン", "烟熏三文鱼"],
  // SUACHU
  "식사 선택": ["Choose a main", "お食事を選ぶ", "选择主食"],
  "유니짜장": ["Jajangmyeon", "ユニジャージャー麺", "肉末炸酱面"],
  "해물 짬뽕": ["Seafood jjamppong", "海鮮ちゃんぽん", "海鲜辣汤面"],
};

/** A priced 코스 as an order line ("시그니처 · 코스"); a translated name that already says it is not doubled ("招牌套餐"). */
export function getCourseOrderName(name: string, locale: SupportedLocale = "ko"): string {
  if (locale === "ko") return `${name} · 코스`;
  const label = translateMenuText("코스", locale);
  return name.toLowerCase().includes(label.toLowerCase()) ? name : `${name} · ${label}`;
}

const REQUEST_LABEL = "요청사항";

/** The name of an option group or choice in the menu language: the owner's own translation, the dictionary, else as typed. */
export function translateOrderOption(name: string, locale: SupportedLocale, own?: Record<string, string>): string {
  if (locale === "ko") return name;
  if (own && Object.hasOwn(own, name)) return own[name];
  const copy = Object.hasOwn(ORDER_OPTION_COPY, name) ? ORDER_OPTION_COPY[name] : undefined;
  return copy ? copy[locale === "en" ? 0 : locale === "ja" ? 1 : 2] : translateMenuText(name, locale);
}

/**
 * One saved option line of a cart or order ("추가 토핑: 살라미 (+3,000원)", "요청사항: …") in the menu language.
 * What the customer typed as a request is never changed.
 */
export function translateOrderOptionLine(line: string, locale: SupportedLocale, own?: Record<string, string>): string {
  if (locale === "ko") return line;
  const at = line.indexOf(": ");
  if (at < 0) return translateOrderOption(line, locale, own);
  const group = line.slice(0, at), rest = line.slice(at + 2);
  if (group === REQUEST_LABEL) return `${translateMenuText(group, locale)}: ${rest}`;
  const price = / \(\+([\d,]+)원\)$/.exec(rest);
  const choice = translateOrderOption(price ? rest.slice(0, price.index) : rest, locale, own);
  return `${translateOrderOption(group, locale, own)}: ${choice}${price ? ` (+${formatMenuMoney(Number(price[1].replaceAll(",", "")), locale)})` : ""}`;
}
