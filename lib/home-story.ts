/** Home page story (2026-12-29, canvas "토스오더 스타일"): copy, pictures and scroll maths. See docs/home-page.md. */
export const HOME_ASSETS = "/assets/home-v1/";
/** A picture and its smaller phone copy (`home-v1/phone/`), picked by the browser; `phoneWidth` is the copy's real width. */
export const homePicture = (file: string, width: number, phoneWidth: number) => ({ src: `${HOME_ASSETS}${file}.webp`, srcSet: `${HOME_ASSETS}phone/${file}.webp ${phoneWidth}w, ${HOME_ASSETS}${file}.webp ${width}w`, sizes: `(max-width: 767px) ${Math.floor(phoneWidth / 3)}px, ${width}px` });

/** Pinned sections read their place from rect ratios, so CSS zoom never changes the result. */
export function pinnedPosition(sectionTop: number, sectionHeight: number, pinHeight: number, steps: number) {
  const travel = sectionHeight - pinHeight;
  if (!(travel > 0) || !Number.isFinite(sectionTop) || steps < 2) return 0;
  return Math.max(0, Math.min(steps - 1, (-sectionTop / travel) * (steps - 1)));
}
/** Hold on each step, then move: the middle of the way carries the whole change. */
export function heldPosition(position: number, rest: number, smooth = false) {
  const from = Math.floor(position), part = Math.max(0, Math.min(1, (position - from - rest) / (1 - rest * 2)));
  return from + (smooth ? part * part * (3 - 2 * part) : part);
}

export const TURN_DEVICES = 4;
export const TURN_FRAMES = 73;
/** Phones have little memory: every second frame, from the smaller pictures in `phone/`. */
export const TURN_PHONE_STEP = 2;
const FRAMES_PER_DEVICE = (TURN_FRAMES - 1) / (TURN_DEVICES - 1);
export const turnFrame = (position: number) => Math.max(0, Math.min(TURN_FRAMES - 1, Math.round(position * FRAMES_PER_DEVICE)));

export const HOME_SERVICES = [
  { id: "basic", name: "베이직", lines: ["한 장에 다 보여주는 메뉴판이에요.", "카페 · 베이커리 · 분식에 잘 맞아요."] },
  { id: "dining", name: "다이닝", lines: ["한 장씩 넘겨 보는 메뉴판이에요.", "레스토랑 · 와인바 · 코스 식당에 잘 맞아요."] },
  { id: "display", name: "디스플레이", lines: ["멀리서도 한눈에 보이는 메뉴판이에요.", "TV를 거는 매장에 잘 맞아요."] },
] as const;

export const WALL_TEMPLATES = [
  ["matcha", "리얼 맛차"], ["aube", "오브테이블"], ["loop", "루프 베이글"], ["mellow", "멜로우"], ["summer", "썸머블루"],
  ["crema", "멜로 크레마"], ["maison", "메종 마레"], ["vangogh", "반 고흐"], ["summer-menu", "썸머블루 메뉴"],
] as const;

export type LookKey = "bg" | "ink" | "en" | "ko" | "round" | "chip" | "line" | "align" | "desc";
export type LookStep = { key: LookKey | null; tab: 0 | 1 | 2; value: string | number; say: string; hue?: number; at?: readonly [number, number] };
/** One option changes at a time; step n shows picture look-n with every change up to n. */
export const LOOK_STEPS: readonly LookStep[] = [
  { key: null, tab: 1, value: "", say: "배경색부터 선 하나까지, 직접 바꿔 보세요." },
  { key: "bg", tab: 1, value: "#F1F6EF", say: "배경색은 원하는 색 어떤 것이든 넣을 수 있어요.", hue: 103, at: [.06, .05] },
  { key: "ink", tab: 1, value: "#1F5B3A", say: "글자색은 가게명, 메뉴명, 가격마다 따로 정할 수 있어요.", hue: 147, at: [.66, .64] },
  { key: "en", tab: 1, value: 1, say: "영문 서체를 바꾸면 가게 이름부터 달라져요." },
  { key: "ko", tab: 1, value: 3, say: "한글 서체도 따로 고를 수 있어요." },
  { key: "round", tab: 1, value: 1, say: "사진 모서리는 둥글게도, 반듯하게도 할 수 있어요." },
  { key: "chip", tab: 1, value: 1, say: "시그니처, 베스트 같은 표시도 모양과 색을 바꿀 수 있어요." },
  { key: "line", tab: 2, value: 2, say: "카테고리와 메뉴 사이의 선도 고를 수 있어요." },
  { key: "bg", tab: 1, value: "#FDFAF3", say: "마음이 바뀌면 언제든 다른 색으로 바꾸면 돼요.", hue: 42, at: [.06, .03] },
  { key: "ink", tab: 1, value: "#5A3A28", say: "글자색만 살짝 바꿔도 느낌이 달라져요.", hue: 22, at: [.56, .65] },
  { key: "en", tab: 1, value: 2, say: "서체 하나로 가게 분위기가 달라져요." },
  { key: "align", tab: 1, value: 1, say: "가게 이름은 왼쪽, 가운데, 오른쪽에 둘 수 있어요." },
  { key: "desc", tab: 0, value: 0, say: "메뉴 설명은 보여줘도, 숨겨도 돼요." },
];
export type LookValues = Record<LookKey, string | number>;
export function lookValuesAt(step: number): LookValues {
  const values: LookValues = { bg: "#FFFFFF", ink: "#191C1B", en: 0, ko: 0, round: 0, chip: 0, line: 0, align: 0, desc: 1 };
  for (const item of LOOK_STEPS.slice(0, step + 1)) if (item.key) values[item.key] = item.value;
  return values;
}
