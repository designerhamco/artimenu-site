import type { SceneStep } from "./basic-page";

/** 디스플레이 소개 페이지 (2026-12-29, canvas Display · DisplayM): copy, pictures and scene timing. See docs/display-page.md. */
export const DISPLAY_ASSETS = "/assets/display-v1/";

/** What one page of the menu can show; `video` plays promo.mp4. */
export const DISPLAY_LAYOUTS = [
  { name: "메뉴", picture: "screen-menu" },
  { name: "사진과 메뉴", picture: "screen-split" },
  { name: "사진", picture: "screen-photo" },
  { name: "영상", picture: "video" },
] as const;

/** Pages 1, 2 and 3 of the same menu, one for each TV. */
export const DISPLAY_TV_PAGES = ["screen-photo", "screen-split", "screen-menu"] as const;
export const DISPLAY_TV_NAMES = ["첫 번째 TV", "두 번째 TV", "세 번째 TV"] as const;
/** `k` is "TV-page", both from 0: each TV in turn is moved on to its own page. */
export const TV_SCENE: readonly SceneStep[] = DISPLAY_TV_PAGES.flatMap((_, tv) => [
  { ms: 900, k: `${tv}-0` },
  ...Array.from({ length: tv }, (__, page): SceneStep[] => [{ ms: 200, k: `${tv}-${page}`, hit: true }, { ms: 750, k: `${tv}-${page + 1}` }]).flat(),
  { ms: tv === 2 ? 2700 : 500, k: `${tv}-${tv}` },
]);
/** The page TV `index` shows while TV `tv` is on `page`; TVs whose turn has not come show the first page. */
export const tvPage = (index: number, tv: number, page: number) => (index < tv ? index : index === tv ? page : 0);

/** Size of the drawing for each TV, against the largest. */
export const DISPLAY_SIZES = [[43, .56], [55, .74], [75, 1]] as const;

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
