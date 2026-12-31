import edgeProfiles from "./hero-photo-edge-profiles.json";
import { HERO_CAFE_SCREENS } from "./hero-cafe-motion";

/** A centered 16:10 notebook frame scales with height, never ultrawide width. */
export function heroLandscapeFrame(width: number, height: number) {
  const frameWidth = Math.min(width, height * 1.6);
  return { width: frameWidth, left: (width - frameWidth) / 2 };
}

export function heroLandscapeScale(width: number, height: number) {
  return Math.max(heroLandscapeFrame(width, height).width / 1536, height / 1024);
}

/** Local frame coordinates preserve the authored notebook camera and device/UI plane. */
export function heroLandscapePosition(width: number, height: number, scale: number, focus: readonly number[]) {
  return {
    x: Math.min(0, Math.max(width - 1536 * scale, width * .66 - focus[0] * scale)),
    y: Math.min(0, Math.max(height - 1024 * scale, height * .53 - focus[1] * scale)),
  };
}

const televisionXs = HERO_CAFE_SCREENS.televisions.flatMap(quad => quad.map(([x]) => x));
const televisionLeft = Math.min(...televisionXs);
const televisionRight = Math.max(...televisionXs);

/** The opening's three televisions are centered as one group in the extended photo. */
export function heroOpeningCamera(width: number, height: number, desiredScale: number, focus: readonly number[]) {
  const frame = heroLandscapeFrame(width, height);
  const scale = Math.min(desiredScale, width * .94 / (televisionRight - televisionLeft));
  return {
    x: frame.width / 2 - (televisionLeft + televisionRight) / 2 * scale,
    y: heroLandscapePosition(frame.width, height, scale, focus).y,
    scale,
  };
}
const scenes = ["venue", "counter", "dining", "phone"] as const;
function compositionSources(profile: keyof typeof edgeProfiles.variants) {
  return Object.fromEntries(scenes.map(scene => [scene, `/assets/hero-cafe-v8/${scene}${profile === "normal" ? "" : `-${profile}`}-composition.webp`])) as Record<typeof scenes[number], string>;
}

/** One finished photo; browser-selected edges never change the camera or source pixels.
 * 2026-12-17: served as WebP flattened from the SVG source (scripts/build-hero-composition-webp.mjs), so the edge blur is not recomputed while the camera moves. */
export const HERO_COMPOSITIONS = compositionSources("normal");
export const HERO_RESPONSIVE_COMPOSITIONS = (["ultrawide", "wide"] as const).map(profile => ({
  profile,
  media: edgeProfiles.variants[profile].media,
  sources: compositionSources(profile),
}));

/** 2026-12-18 hero (canvas HeroLeft): each device's screen center in photo coordinates. */
export const HERO_DEVICE_CENTERS = {
  venue: [1020, 450], counter: [1045, 495], dining: [830, 530], phone: [945, 485],
} as const satisfies Record<typeof scenes[number], readonly [number, number]>;
/** Stacked (phone) layout scale per scene at a 390×844 screen: the whole device fits the width (2026-12-30; was cropped). */
export const HERO_STACKED_SCALES = { venue: .285, counter: .46, dining: .41, phone: .52 } as const;
/** Stacked photos (2026-12-31): cut from the full photo without the edge blur, so a phone shows no empty dark band. The part each
 * one covers in photo coordinates; the opening goes on past the photo's own top (-256) and bottom (1280). Built by scripts/build-hero-stacked.mjs. */
export const HERO_STACKED_PHOTOS = {
  venue: { x: -120, y: -576, width: 2280, height: 2336 }, counter: { x: 295, y: -256, width: 1500, height: 1536 },
  dining: { x: 10, y: -256, width: 1640, height: 1536 }, phone: { x: 255, y: -256, width: 1400, height: 1536 },
} as const satisfies Record<typeof scenes[number], { x: number; y: number; width: number; height: number }>;
export const heroStackedPhoto = (scene: typeof scenes[number]) => `/assets/hero-stacked-v1/${scene}.webp`;
/** Beside the copy: photo scale and place on the home column per scene (2026-12-30; every scene was 1.06 at 80.5%). */
export const HERO_SIDE_FRAMES = {
  venue: { scale: .74, x: .755 }, counter: { scale: 1, x: .7 }, dining: { scale: .98, x: .7 }, phone: { scale: 1.06, x: .78 },
} as const satisfies Record<typeof scenes[number], { scale: number; x: number }>;
/** Each scene grows slowly to this scale while it plays. */
export const HERO_SCENE_GROWTH = 1.07;

export type HeroViewport = { width: number; height: number; contentLeft: number; contentWidth: number; stacked: boolean };

/** Where a scene's device sits: beside the copy at 52% height, or above the copy when stacked. Beside the copy the photo
 * always covers the screen; when stacked it covers both sides and the top, and fades into the dark copy area below. */
export function heroDeviceCamera(view: HeroViewport, scene: typeof scenes[number], focus: readonly number[], zoom = 1) {
  const { width, height, contentLeft, contentWidth, stacked } = view;
  const photo = HERO_STACKED_PHOTOS[scene];
  const base = stacked
    ? Math.max(HERO_STACKED_SCALES[scene] * Math.min(width / 390, height / 844), width / photo.width)
    : HERO_SIDE_FRAMES[scene].scale * Math.min(height / 1024, width / 1638);
  const scale = base * zoom;
  const target = stacked ? [width / 2, height * .37] : [contentLeft + contentWidth * HERO_SIDE_FRAMES[scene].x, height * .52];
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  return {
    x: stacked ? clamp(target[0] - focus[0] * scale, width - (photo.x + photo.width) * scale, -photo.x * scale) : clamp(target[0] - focus[0] * scale, width - 3072 * scale, 1536 * scale),
    y: stacked ? Math.min(-photo.y * scale, target[1] - focus[1] * scale) : clamp(target[1] - focus[1] * scale, height - 1280 * scale, 256 * scale),
    scale,
  };
}
