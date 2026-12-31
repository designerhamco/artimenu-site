import type { StarterTimeSale } from "@/lib/menu-starter-presets";

const NOTE = "이번 시즌에만";

/** One quiet sample sale: words instead of a countdown, on a dish sold on its own (never inside a priced 코스). */
function sale(key: string, item: { key?: string; name: string }, salePrice: number, badge: string, color: string): StarterTimeSale {
  return {
    key, name: `${item.name} ${badge}`, schedule_type: "once", badge_text: badge, badge_background_color: color,
    time_display_mode: "message", time_display_text: NOTE,
    targets: [{ target_item_key: item.key, target_item_name: item.name, sale_price: salePrice }],
  };
}

/** Each sale chip has its own colour, apart from the template's general chip. */
export const DINING_STARTER_SALES: Record<string, StarterTimeSale[]> = {
  dining_aube_table_a: [sale("aube-chocolate-sale", { name: "초콜릿과 헤이즐넛" }, 16000, "시즌 특가", "#7A4A2E")],
  dining_aube_table_b: [sale("marais-beet-sale", { name: "비트와 염소 치즈" }, 22000, "제철 특가", "#8C2F39")],
  dining_saladia_a: [sale("saladia-toast-sale", { key: "french-toast", name: "베리 프렌치 토스트" }, 11900, "브런치 특가", "#B8432B")],
  dining_suachu_a: [sale("suachu-xiaolongbao-sale", { key: "xiaolongbao", name: "샤오롱바오" }, 11000, "딤섬 특가", "#1F5C4D")],
  dining_artiplate_a: [sale("artiplate-lemon-tart-sale", { key: "lemon-tart", name: "레몬 머랭 타르트" }, 7500, "디저트 특가", "#55652B")],
  dining_maison_hazel_a: [sale("hazel-brulee-sale", { key: "creme-brulee", name: "크렘 브륄레" }, 12000, "시즌 특가", "#7A5230")],
  dining_wild_crust_a: [sale("wild-ham-cheese-sale", { key: "ham-cheese", name: "햄 치즈 멜트" }, 6900, "모닝 특가", "#C93A1E")],
};

export const DINING_SALE_COPY: Record<"en" | "zh" | "ja", Record<string, string>> = {
  en: { [NOTE]: "This season only", "시즌 특가": "Season offer", "제철 특가": "Seasonal offer", "브런치 특가": "Brunch offer", "딤섬 특가": "Dim sum offer", "디저트 특가": "Dessert offer", "모닝 특가": "Morning offer" },
  zh: { [NOTE]: "仅限本季", "시즌 특가": "季节特惠", "제철 특가": "时令特惠", "브런치 특가": "早午餐特惠", "딤섬 특가": "点心特惠", "디저트 특가": "甜点特惠", "모닝 특가": "早餐特惠" },
  ja: { [NOTE]: "今シーズン限定", "시즌 특가": "シーズン特価", "제철 특가": "旬の特価", "브런치 특가": "ブランチ特価", "딤섬 특가": "点心特価", "디저트 특가": "デザート特価", "모닝 특가": "モーニング特価" },
};
