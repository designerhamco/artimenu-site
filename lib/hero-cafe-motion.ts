import photoGeometry from "./hero-photo-geometry.json";
/** Marketing-only geometry in the shared1536×1024 camera plane. */
export type HeroPoint = readonly [number, number];
export type HeroQuad = readonly [HeroPoint, HeroPoint, HeroPoint, HeroPoint];
export type HeroScreenRect = { left: number; top: number; width: number; height: number };
export const HERO_CAFE_CHAPTERS = [
  { label: "천장형 디스플레이", title: "큰 화면으로 보여주는 우리 매장 메뉴", body: "천장에 설치한 디스플레이에 메뉴판을 띄워, 멀리 있는 손님에게도 메뉴를 보여주세요.", image: "venue", focus: [1010, 480], mobileFocus: [950, 410], zoom: 1 },
  { label: "카운터 태블릿", title: "카운터에 놓고 보여주는 메뉴판", body: "카운터나 테이블에 태블릿을 거치해, 손님이 메뉴를 직접 살펴볼 수 있게 하세요.", image: "counter", focus: [1010, 515], mobileFocus: [1030, 500], zoom: 1.08 },
  { label: "테이블 태블릿", title: "손님께 직접 건네는 태블릿 메뉴판", body: "자리에 앉은 손님께 태블릿을 건네, 메뉴를 편하게 살펴보도록 안내하세요.", image: "dining", focus: [920, 540], mobileFocus: [920, 525], zoom: 1.04 },
  { label: "QR 모바일 메뉴판", title: "QR을 찍으면, 내 휴대폰이 메뉴판", body: "테이블 위 QR코드를 찍으면, 손님 휴대폰에서 바로 메뉴판이 열려요.", image: "phone", focus: [880, 500], mobileFocus: [860, 490], zoom: 1 },
] as const;
export const HERO_CAFE_PHOTOS = { venue: "venue.webp", counter: "counter.webp", dining: "dining.webp", phone: "phone-v3.webp" } as const;
/** Measured from the approved flat photos; all UI shares the unchanged1536×1024 camera plane. */
const measuredScreen = (scene: keyof typeof photoGeometry, index = 0) => photoGeometry[scene].screens[index] as unknown as HeroQuad;
export const HERO_CAFE_SCREENS = {
  televisions: [measuredScreen("venue",0),measuredScreen("venue",1),measuredScreen("venue",2)] as readonly HeroQuad[],
  venueTablet: measuredScreen("venue",3),
  counter: measuredScreen("counter"),
  dining: measuredScreen("dining"),
  phone: measuredScreen("phone"),
  qrCode: measuredScreen("phone",1),
};
/** Narrative seconds each scene's timeline is authored in (camera, cues, captured states). */
export const HERO_CHAPTER_DURATION_MS = [12000, 46000, 36000, 66000] as const;
/** 2026-12-17: the hero plays by itself in one screen; real time per scene, repeating. */
export const HERO_CHAPTER_PLAYBACK_MS = [4000, 7000, 7000, 10000] as const;
export const HERO_PLAYBACK_MS = HERO_CHAPTER_PLAYBACK_MS.reduce((sum, length) => sum + length, 0);
export function heroPlaybackStartMs(chapter: number) {
  const index = Math.max(0, Math.min(HERO_CAFE_CHAPTERS.length - 1, Number.isFinite(chapter) ? Math.floor(chapter) : 0));
  return HERO_CHAPTER_PLAYBACK_MS.slice(0, index).reduce((sum, length) => sum + length, 0);
}
/** Elapsed playback time → current scene and its 0–1 position; wraps after the last scene. */
export function heroPlaybackAt(elapsedMs: number) {
  const safe = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
  let position = safe % HERO_PLAYBACK_MS;
  for (let chapter = 0; chapter < HERO_CHAPTER_PLAYBACK_MS.length; chapter++) {
    const length = HERO_CHAPTER_PLAYBACK_MS[chapter];
    if (position < length) return { chapter, fraction: position / length };
    position -= length;
  }
  return { chapter: 0, fraction: 0 };
}
/** Pinned scroll distance → scene, in four equal steps. */
export function heroSceneAtScroll(scrolled: number, travel: number) {
  if (!(travel > 0) || !Number.isFinite(scrolled)) return 0;
  return Math.max(0, Math.min(HERO_CAFE_CHAPTERS.length - 1, Math.floor(scrolled / travel * HERO_CAFE_CHAPTERS.length)));
}
/**
 * Where the page rests for a scene, as a share of the pinned distance. A third into its step, so a small scroll back
 * (a finger or trackpad settling) does not fall into the scene before and play it again.
 */
export function heroSceneScroll(chapter: number) {
  return chapter <= 0 ? 0 : (chapter + 1 / 3) / HERO_CAFE_CHAPTERS.length;
}
export const HERO_COUNTER_TIMELINE = { browse: [5, 21], focus: [21, 27], zoom: [28, 36] } as const;
export const HERO_SALE_HIGHLIGHT = { start: 36.5, end: 45.5, cycles: 3, spread: 14 } as const;
export function heroSaleHighlightAt(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < HERO_SALE_HIGHLIGHT.start || seconds >= HERO_SALE_HIGHLIGHT.end) return null;
  const phase = ((seconds - HERO_SALE_HIGHLIGHT.start) / (HERO_SALE_HIGHLIGHT.end - HERO_SALE_HIGHLIGHT.start) * HERO_SALE_HIGHLIGHT.cycles) % 1;
  return { spread: phase * HERO_SALE_HIGHLIGHT.spread, opacity: .9 * (1 - phase) };
}
export const HERO_PHONE_TIMELINE = {
  qr: [.4, 5.8], camera: [5, 9], browse: [9, 20], reposition: [20, 22],
  item: [22, 28, 29], add: [29, 35, 36], cart: [36, 42, 43],
  typing: [44, 51], order: [53, 60, 62],
} as const;
export function heroTween(time: number, start: number, end: number) {
  const t = clampHeroProgress((time - start) / (end - start));
  return t * t * (3 - 2 * t);
}
export function heroSaleZoom(seconds: number, width: number) { return heroTween(seconds, ...HERO_COUNTER_TIMELINE.zoom) * (width < 1024 ? 1.8 : .8); }
/** Three templates appear once each; the opening never wraps back to the first. */
export function heroTemplateAt(progress: number) { return Math.min(HERO_TEMPLATE_SCREENS.length - 1, Math.floor(clampHeroProgress(progress) * HERO_TEMPLATE_SCREENS.length)); }
/** Repeating ripples are sampled from the scene position, so seeking holds/reverses them. */
export function heroPulseAt(progress: number, cycles = 3) { return progress < 0 || progress >= 1 ? 0 : 1 - (clampHeroProgress(progress) * cycles) % 1; }
export function heroPhoneValue(seconds: number) { return "01000000000".slice(0, Math.floor(clampHeroProgress((seconds - HERO_PHONE_TIMELINE.typing[0]) / (HERO_PHONE_TIMELINE.typing[1] - HERO_PHONE_TIMELINE.typing[0])) * 11 + 1e-7)); }
/** Completed chapters stay full; the current one fills with its playback position. */
export function heroSegmentProgressAt(segment: number, chapter: number, progress: number) {
  return segment < chapter ? 1 : segment === chapter ? clampHeroProgress(progress) : 0;
}
export function heroDemoPhase(kind: "counter" | "dining" | "phone", seconds: number) {
  const boundaries = kind === "dining" ? [6, 11, 18, 25, 31] : kind === "phone" ? [HERO_PHONE_TIMELINE.item[1], HERO_PHONE_TIMELINE.add[1], HERO_PHONE_TIMELINE.cart[1], HERO_PHONE_TIMELINE.typing[1], HERO_PHONE_TIMELINE.order[1]] : [];
  return boundaries.filter(boundary => seconds >= boundary).length;
}

export const HERO_TEMPLATE_SCREENS = ["matcha", "rosy", "loop"] as const;
export const clampHeroProgress = (value: number) => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));

/** Scale in photo coordinates so every sticker edge retains its original angle. */
export function heroScaleQuad(quad: HeroQuad, scale: number): HeroQuad {
  const center = quad.reduce(([x,y], point) => [x + point[0] / 4, y + point[1] / 4], [0,0]);
  return quad.map(([x,y]) => [center[0] + (x - center[0]) * scale, center[1] + (y - center[1]) * scale]) as unknown as HeroQuad;
}

/** A projective transform maps all four real screen corners without changing renderer geometry. */
export function heroScreenMatrix(quad: HeroQuad, width: number, height: number): string {
  const source = [[0,0],[width,0],[width,height],[0,height]];
  const rows: number[][] = [];
  source.forEach(([x,y], i) => {
    const [u,v] = quad[i];
    rows.push([x,y,1,0,0,0,-u*x,-u*y,u], [0,0,0,x,y,1,-v*x,-v*y,v]);
  });
  for (let i=0; i<8; i++) {
    let pivot=i;
    for (let j=i+1;j<8;j++) if (Math.abs(rows[j][i]) > Math.abs(rows[pivot][i])) pivot=j;
    [rows[i],rows[pivot]]=[rows[pivot],rows[i]];
    if (Math.abs(rows[i][i]) < 1e-10) throw new Error("Invalid hero screen geometry");
    const divisor=rows[i][i]; rows[i]=rows[i].map(value=>value/divisor);
    for (let j=0;j<8;j++) if(j!==i) { const factor=rows[j][i]; rows[j]=rows[j].map((value,k)=>value-factor*rows[i][k]); }
  }
  const [a,b,c,d,e,f,g,h]=rows.map(row=>row[8]);
  return `matrix3d(${[a,d,0,g,b,e,0,h,0,0,1,0,c,f,0,1].join(",")})`;
}
