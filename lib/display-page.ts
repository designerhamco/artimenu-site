import type { SceneStep } from "./basic-page";

/** 디스플레이 소개 페이지 (2026-12-29, canvas Display · DisplayM): copy, pictures and scene timing. See docs/display-page.md. */
export const DISPLAY_ASSETS = "/assets/display-v1/";

/** A video goes up, then plays. `typed` is the percent sent. */
export const VIDEO_SCENE: readonly SceneStep[] = [{ ms: 900, k: "menu", typed: 0 }, ...[18, 41, 67, 88, 100].map((typed): SceneStep => ({ ms: 300, k: "menu", typed })), { ms: 8000, k: "video", typed: 100 }];

/** One TV for each kind of page; "video" plays promo.mp4. */
export const DISPLAY_KINDS = [["메뉴", "screen-menu"], ["사진", "page-pancake"], ["영상", "video"], ["사진과 메뉴", "page-dessert"]] as const;

/** Eight pages of one menu, the most it can hold (MENU_LIMITS.maxPagesPerSite), one for each TV. */
export const DISPLAY_PAGES = ["screen-menu", "screen-split", "page-ade", "page-brunch", "page-pancake", "page-dessert", "promo", "page-set"] as const;
/** `k` is how many TVs are on. */
export const PAGES_SCENE: readonly SceneStep[] = [{ ms: 500, k: "0" }, ...DISPLAY_PAGES.map((_, index): SceneStep => ({ ms: index === DISPLAY_PAGES.length - 1 ? 5000 : 380, k: String(index + 1) }))];

export const DISPLAY_ADDRESS = "artimenu-site.vercel.app/menu/summer-blue";
export const ADDRESS_SCENE: readonly SceneStep[] = [
  { ms: 700, k: "type", typed: 0 },
  ...Array.from(DISPLAY_ADDRESS, (_, index): SceneStep => ({ ms: 55, k: "type", typed: index + 1 })),
  { ms: 400, k: "type", typed: DISPLAY_ADDRESS.length }, { ms: 3600, k: "done" },
];
export const SOLD_SCENE: readonly SceneStep[] = [{ ms: 1500, k: "off" }, { ms: 3000, k: "done" }];
export const BOARD_SCENE: readonly SceneStep[] = [{ ms: 1500, k: "wait" }, { ms: 200, k: "wait", hit: true }, { ms: 3300, k: "done" }];

/** Seconds left of the example sale; it starts again after a while. */
export const SALE_LEFT = 3593;
export const nextSaleLeft = (left: number) => (left > 3500 ? left - 1 : SALE_LEFT);
export const saleClock = (left: number) => `00:${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;

/** The same menu in four colour and font sets: picture, ground, heading ink. */
export const DISPLAY_COLORS = [["screen-menu", "#fff", "#007c89"], ["look-1", "#15181c", "#f2b84b"], ["look-2", "#f7f0e4", "#8c3b1b"], ["look-3", "#123b2e", "#f1dfa6"]] as const;

export const DISPLAY_PASTED = ["아메리카노 4,500원", "바닐라 빈 라떼 5,500원", "버터 스콘 4,500원", "바스크 치즈케이크 7,200원"].join("\n");

/** In the order they come forward. look-1…5 are 썸머블루 recoloured, to be replaced as new 디스플레이 designs go on sale. */
export const DISPLAY_LOOKS = ["look-1", "screen-split", "look-2", "look-4", "look-3", "look-5"].map(name => `${DISPLAY_ASSETS}${name}.webp`);
