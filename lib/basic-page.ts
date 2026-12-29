/** 베이직 소개 페이지 (2026-12-29, canvas Basic · BasicM): copy, pictures and scene timing. See docs/basic-page.md. */
export const BASIC_ASSETS = "/assets/basic-v1/";

export const BASIC_PLACES = [
  { file: "place-phone", name: "테이블에 QR 한 장", text: "손님 휴대폰으로 바로 열려요.", alt: "휴대폰에 메뉴판이 열려 있고 테이블에 QR 카드가 놓인 모습", at: "42%" },
  { file: "place-monitor", name: "카운터 모니터", text: "주문하는 자리에서 한눈에 보여요.", alt: "카운터 모니터에 메뉴판을 띄운 모습", at: "50%" },
  { file: "place-tablet", name: "테이블 위 태블릿", text: "자리에 앉아 큰 화면으로 봐요.", alt: "거치대에 세운 태블릿에 메뉴판이 보이는 모습", at: "50%" },
  { file: "place-stand", name: "입구 스탠드", text: "들어오면서 먼저 골라요.", alt: "스탠드에 단 태블릿이 매장 입구에 선 모습", at: "78%" },
] as const;

export const BASIC_LOOKS = ["mellow", "loop", "matcha", "crema", "onue", "vangogh"] as const;
/** Place of picture `index` after `turns` moves: 0 in front, 1 and 5 beside it, the rest hidden. */
export const lookPlace = (index: number, turns: number) => (((index - turns) % BASIC_LOOKS.length) + BASIC_LOOKS.length) % BASIC_LOOKS.length;

export const BASIC_PASTED = ["아메리카노 4,500원", "카페라떼 5,000원", "바스크 치즈케이크 6,500원", "티라미수 7,000원"].join("\n");

/** One moment of a scene: how long it stays, and what the drawing shows meanwhile. */
export type SceneStep = { ms: number; k: string; hit?: boolean; typed?: number };
type Scene = readonly SceneStep[];

/** Someone pastes `text`, presses the button and the menu comes out sorted. The last step of a scene is also what people who ask for less motion see. */
export function pasteScene(text: string): Scene {
  const typing: SceneStep[] = Array.from({ length: Math.ceil(text.length / 3) }, (_, index) => ({ ms: 55, k: "type", typed: Math.min(text.length, (index + 1) * 3) }));
  return [{ ms: 700, k: "type", typed: 0 }, ...typing, { ms: 950, k: "point" }, { ms: 200, k: "point", hit: true }, { ms: 1300, k: "work" }, { ms: 3800, k: "done" }];
}
export const QR_SCENE: Scene = [{ ms: 900, k: "menu" }, { ms: 950, k: "menuPoint" }, { ms: 200, k: "menuPoint", hit: true }, { ms: 700, k: "list" }, { ms: 900, k: "listPoint" }, { ms: 200, k: "listPoint", hit: true }, { ms: 3600, k: "done" }];
export const PHOTO_SCENE: Scene = [{ ms: 1300, k: "list" }, { ms: 900, k: "point" }, { ms: 200, k: "point", hit: true }, { ms: 3400, k: "done" }];
export const CALL_SCENE: Scene = [{ ms: 1100, k: "ask" }, { ms: 200, k: "pick", hit: true }, { ms: 850, k: "pick" }, { ms: 3600, k: "done" }];
/** `k` counts the options picked so far. */
export const ORDER_SCENE: Scene = [{ ms: 1400, k: "0" }, { ms: 200, k: "1", hit: true }, { ms: 950, k: "1" }, { ms: 200, k: "2", hit: true }, { ms: 1300, k: "2" }, { ms: 200, k: "2", typed: 1, hit: true }, { ms: 2400, k: "2" }];

export const BASIC_ORDER: { name: string; price: number; options: readonly (readonly [string, number])[] } = { name: "바닐라 휘낭시에", price: 3500, options: [["딸기잼", 500], ["생크림", 1000]] };
export const orderTotal = (picked: number) => BASIC_ORDER.options.slice(0, picked).reduce((sum, [, price]) => sum + price, BASIC_ORDER.price);
export const won = (value: number) => value.toLocaleString("ko-KR");
