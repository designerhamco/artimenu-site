import type { SceneStep } from "./basic-page";
import type { HeroQuad } from "./hero-cafe-motion";

/** 다이닝 소개 페이지 (2026-12-29, canvas Dining · DiningM): copy, pictures and scene timing. See docs/dining-page.md. */
export const DINING_ASSETS = "/assets/dining-v1/";

/** The menu's own pages, in turning order: 커버 · 코스 · 단품 · 와인. Files are tablet-0…3 and phone-0…3. */
export const DINING_PAGES = [0, 1, 2, 3] as const;
export const DINING_TURN_MS = 3400;
/** After the last page the first one follows once more, so the menu keeps turning the same way. */
export const nextDiningPage = (at: number) => (at >= DINING_PAGES.length ? 0 : at + 1);

/** The two screens in hero.webp (2520 × 1620), drawn 1417px wide; corners clockwise from the top left. */
export const DINING_HERO_SCALE = 1417 / 2520;
export const DINING_HERO_SCREENS = {
  tablet: { width: 1442, height: 1000, quad: [[387.5, 271.6], [1651.8, 279], [1665, 1142.4], [405.7, 1191.1]] },
  phone: { width: 462, height: 1000, quad: [[1757.9, 418], [2138.9, 419.5], [2124.7, 1240.8], [1745.1, 1227.9]] },
} as const satisfies Record<string, { width: number; height: number; quad: HeroQuad }>;

/** Prices of the 오브테이블 starter; 스테이크 and 플레이트 are examples. A category has up to three price options. */
export const DINING_PRICE_SETS: readonly { title: string; options: readonly string[]; rows: readonly (readonly [string, readonly string[]])[] }[] = [
  { title: "Wine", options: ["Glass", "Bottle"], rows: [["Champagne", ["35,000", "210,000"]], ["Chardonnay", ["28,000", "165,000"]], ["Pinot noir", ["30,000", "180,000"]]] },
  { title: "Steak", options: ["200g", "300g"], rows: [["한우 안심", ["78,000", "112,000"]], ["한우 채끝", ["72,000", "104,000"]], ["양갈비", ["52,000", "74,000"]]] },
  { title: "Sharing plate", options: ["2인", "3인", "4인"], rows: [["해산물 플래터", ["68,000", "98,000", "126,000"]], ["샤퀴테리 보드", ["42,000", "60,000", "76,000"]]] },
];

export const DINING_COURSE = { name: "시그니처 코스", price: 185000, options: [["와인 페어링", 120000, "+120,000원"], ["메인 굽기", 0, "미디엄 레어"]] } as const;
export const courseTotal = (picked: number) => DINING_COURSE.options.slice(0, picked).reduce<number>((sum, [, price]) => sum + price, DINING_COURSE.price);

/** First pages of four menus on sale, matching cover-0…3 and cover-phone-0…3. */
export const DINING_COVERS = ["SUACHU", "AUBE TABLE", "SALADIA", "MAISON MARAIS"] as const;

export const DINING_PASTED = ["관자와 시금치 32,000원", "랍스터 비스크 28,000원", "제주 옥돔 52,000원", "한우 안심 78,000원"].join("\n");
export const DINING_POURS = [["Glass", 28000], ["Bottle", 165000]] as const;
/** `k` is the chosen pour. */
export const POUR_SCENE: readonly SceneStep[] = [{ ms: 200, k: "0", hit: true }, { ms: 1700, k: "0" }, { ms: 200, k: "1", hit: true }, { ms: 1300, k: "1" }, { ms: 200, k: "1", typed: 1, hit: true }, { ms: 1900, k: "1" }];

/** In the order they come forward. */
export const DINING_LOOKS = [1, 2, 3, 0, 5, 4].map(name => `${DINING_ASSETS}look-${name}.webp`);
