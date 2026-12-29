import type { SceneStep } from "./basic-page";
import { CARD_PAYMENT_PROVIDERS } from "./card-terminal-setup";

/** 주문·주방 관리 소개 페이지 (2026-12-29, canvas OpsNew · OpsNewM): copy, pictures and scene timing. See docs/operations-page.md. */
export const OPERATIONS_ASSETS = "/assets/operations-v1/";

/** Until one payment company is connected for real, the page says that paying on the reader is being prepared. */
export const CARD_READER_READY = CARD_PAYMENT_PROVIDERS.some(provider => provider.state === "ready");

export const HERO_SCREENS = ["counter0", "counter1", "counter2", "kitchen1", "kitchen2", "pickup1", "pickup2"] as const;
/** Every scene starts over from its first step and rests on its last one. */
export const HERO_SCENE: readonly SceneStep[] = [
  { ms: 1900, k: "counter2" }, { ms: 1900, k: "kitchen1" }, { ms: 1900, k: "kitchen2" }, { ms: 1900, k: "pickup1" },
  { ms: 1900, k: "pickup2" }, { ms: 1300, k: "counter0" }, { ms: 2600, k: "counter1" },
];

/** One day of one store: the name on the line, what it does, and the time of day in minutes. */
export const DAY_STEPS = [
  { name: "테이블", line: "매장 모양 그대로 끌어서 놓아요", at: 540 },
  { name: "설정", line: "소리와 자동 인쇄는 한 번만 정해요", at: 570 },
  { name: "주문", line: "손님이 고르면 바로 뜨고, 늦으면 빨갛게 보여요", at: 730 },
  { name: "호출", line: "누가 부르는지, 누가 가는지 보여요", at: 744 },
  { name: "알림", line: "대기판에 띄우고 알림톡도 보내요", at: 751 },
  { name: "결제", line: "쓰던 카드 리더기로 바로 결제해요", at: 785 },
  { name: "마감", line: "오늘 얼마 팔았는지 저절로 정리돼요", at: 1320 },
] as const;
/** The clock moves in five-minute steps on the way and shows the exact time at each stop. */
export function dayClock(position: number) {
  const from = Math.max(0, Math.min(DAY_STEPS.length - 2, Math.floor(position))), part = Math.max(0, Math.min(1, position - from));
  const start = DAY_STEPS[from].at, end = DAY_STEPS[from + 1].at;
  const minutes = part === 0 ? start : part === 1 ? end : Math.round((start + (end - start) * part) / 5) * 5;
  const hour = Math.floor(minutes / 60);
  return `${hour < 12 ? "오전" : "오후"} ${hour > 12 ? hour - 12 : hour}:${String(minutes % 60).padStart(2, "0")}`;
}

/** 테이블5 is picked up and put down; `typed` is its cell on a grid of three columns. */
export const TABLE_SCENE: readonly SceneStep[] = [8, 4, 5, 8].flatMap((cell, index, cells): SceneStep[] => index === 0 ? [] : [
  { ms: 300, k: "table", typed: cells[index - 1], hit: true }, { ms: 800, k: "table", typed: cell, hit: true }, { ms: 1300, k: "table", typed: cell },
]);
export const SOUND_NAMES = ["딩동", "벨 두 번", "짧은 삑"] as const;
export const SOUND_SCENE: readonly SceneStep[] = [1, 2, 0].map(typed => ({ ms: 1700, k: "sound", typed }));

export const STAFF_LINES = ["점장님은 주문을 받고,", "홀 직원은 부른 테이블로 가고,", "바리스타는 음료만,", "주방 직원은 음식만 봐요.", "사장님은 매출만 보면 돼요."] as const;
export const STAFF_SCENE: readonly SceneStep[] = [1, 2, 3, 4, 0].map(typed => ({ ms: 1900, k: "staff", typed }));

/** 1…3 the fixed cooks, 4 the order comes in, 5…7 its lines get their names. */
export const FIXED_SCENE: readonly SceneStep[] = [800, 450, 450, 1050, 600, 300, 300, 3700].map((ms, typed) => ({ ms, k: "fixed", typed }));
/** 1 the line is split in two, 2…4 the flags. */
export const SPLIT_SCENE: readonly SceneStep[] = [{ ms: 1700, k: "split", typed: 0 }, { ms: 300, k: "split", typed: 0, hit: true }, { ms: 1300, k: "split", typed: 1 }, { ms: 650, k: "split", typed: 2 }, { ms: 650, k: "split", typed: 3 }, { ms: 3000, k: "split", typed: 4 }];
/** 1 only my lines are left, 2…3 the flags. */
export const MINE_SCENE: readonly SceneStep[] = [{ ms: 1700, k: "mine", typed: 0 }, { ms: 300, k: "mine", typed: 0, hit: true }, { ms: 1300, k: "mine", typed: 1 }, { ms: 700, k: "mine", typed: 2 }, { ms: 3100, k: "mine", typed: 3 }];
export const FILTER_NAMES = ["메인", "전채", "디저트"] as const;
/** -1 shows every kind. */
export const FILTER_SCENE: readonly SceneStep[] = [0, 1, -1].map(typed => ({ ms: 2500, k: "filter", typed }));

export const OPERATIONS_INCLUDED = ["주문", "주방", "호출", "완료 알림", "테이블 배치", "매출"] as const;
export const INCLUDED_SCENE: readonly SceneStep[] = [600, 420, 420, 420, 420, 420, 3600].map((ms, typed) => ({ ms, k: "included", typed }));
