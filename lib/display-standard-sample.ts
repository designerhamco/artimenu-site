import { getBasicStandardCategories } from "./basic-standard-sample";
import type { DefaultDesignReview } from "./menu-design-policy";
import type { SupportedLocale } from "./locales";
import type { StarterCategory } from "./menu-starter-presets";

export type DisplayStandardPage = { title: string; type: "menu" | "split" | "promotion"; categories: StarterCategory[] };

export function isDisplayStandardDesign(design: Pick<DefaultDesignReview, "layout"> | null | undefined) {
  return design?.layout === "display-screen";
}

/** 디스플레이 기본 디자인의 샘플. 베이직 기본 디자인과 같은 메뉴를 쓴다. */
export function getDisplayStandardPages(album: boolean): DisplayStandardPage[] {
  const [main, sides, desserts, drinks] = getBasicStandardCategories(!album);
  const pick = (category: StarterCategory, name: string): StarterCategory => ({ ...category, key: `recommended-${category.key}`, name, items: category.items.slice(0, 4) });
  const promotion: DisplayStandardPage = { title: "프로모션", type: "promotion", categories: [] };
  return album
    ? [{ title: "식사 메뉴", type: "menu", categories: [main, sides] }, { title: "디저트·음료", type: "menu", categories: [desserts, drinks] }, { title: "추천 메뉴", type: "split", categories: [pick(main, "RECOMMENDED")] }, promotion]
    : [{ title: "전체 메뉴", type: "menu", categories: [main, sides, desserts, drinks] }, { title: "추천 메뉴", type: "split", categories: [pick(main, "RECOMMENDED"), pick(desserts, "DESSERTS")] }, promotion];
}

/** Words only the Display sample uses; menu names come from the shared Basic standard translations. */
export const DISPLAY_STANDARD_COPY: Record<Exclude<SupportedLocale, "ko">, Record<string, string>> = {
  en: { "전체 메뉴": "Full Menu", "식사 메뉴": "Meals", "디저트·음료": "Desserts & Drinks", "추천 메뉴": "Recommended", "프로모션": "Promotion" },
  zh: { "전체 메뉴": "全部菜单", "식사 메뉴": "餐点", "디저트·음료": "甜点与饮品", "추천 메뉴": "推荐菜单", "프로모션": "活动", RECOMMENDED: "推荐" },
  ja: { "전체 메뉴": "全メニュー", "식사 메뉴": "お食事", "디저트·음료": "デザート・ドリンク", "추천 메뉴": "おすすめメニュー", "프로모션": "プロモーション", RECOMMENDED: "おすすめ" },
};
