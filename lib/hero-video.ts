/**
 * Home hero as one recorded film (2026-12-17). The four scenes of the former
 * scroll-driven hero are recorded at these lengths by scripts/record-hero-video.mjs
 * and play as a muted loop; the page itself scrolls normally.
 */
export const HERO_VIDEO_ASSETS = "/assets/hero-video-v1/";
/** Seconds each scene takes in the film, in HERO_CAFE_CHAPTERS order. */
export const HERO_VIDEO_CHAPTER_SECONDS = [6, 16, 12, 22] as const;
/** The finished QR order stays on screen this long before the loop restarts. */
export const HERO_VIDEO_HOLD_END_SECONDS = 1.5;
export const HERO_VIDEO_EDGES: readonly number[] = HERO_VIDEO_CHAPTER_SECONDS.reduce<number[]>((edges, seconds) => [...edges, edges[edges.length - 1] + seconds], [0]);
export const HERO_VIDEO_DURATION = HERO_VIDEO_EDGES[HERO_VIDEO_EDGES.length - 1] + HERO_VIDEO_HOLD_END_SECONDS;

export type HeroVideoSource = "mobile" | "1280" | "1920";

/** Scene and progress inside it for a playback time; the end hold belongs to the last scene. */
export function heroVideoChapterAt(seconds: number) {
  const last = HERO_VIDEO_CHAPTER_SECONDS.length - 1;
  const time = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  let chapter = last;
  for (let index = 0; index < last; index++) if (time < HERO_VIDEO_EDGES[index + 1]) { chapter = index; break; }
  const fraction = Math.min(1, (time - HERO_VIDEO_EDGES[chapter]) / HERO_VIDEO_CHAPTER_SECONDS[chapter]);
  return { chapter, fraction };
}

/** Portrait screens get the portrait film; landscape picks the size its pixels need. */
export function pickHeroVideoSource(width: number, height: number, pixelRatio = 1): HeroVideoSource {
  if (height > width) return "mobile";
  return width * Math.max(1, pixelRatio) > 1600 && width >= 1280 ? "1920" : "1280";
}

export function heroVideoSrc(source: HeroVideoSource) {
  return `${HERO_VIDEO_ASSETS}hero-${source}.mp4`;
}
