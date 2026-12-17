import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { HERO_CAFE_CHAPTERS } from "./hero-cafe-motion";
import { HERO_VIDEO_CHAPTER_SECONDS, HERO_VIDEO_DURATION, HERO_VIDEO_EDGES, heroVideoChapterAt, pickHeroVideoSource } from "./hero-video";

test("the film has one length per hero scene and ends with a short hold", () => {
  assert.equal(HERO_VIDEO_CHAPTER_SECONDS.length, HERO_CAFE_CHAPTERS.length);
  assert.deepEqual(HERO_VIDEO_EDGES, [0, 6, 22, 34, 56]);
  assert.equal(HERO_VIDEO_DURATION, 57.5);
});

test("playback time maps to the scene and its progress", () => {
  assert.deepEqual(heroVideoChapterAt(0), { chapter: 0, fraction: 0 });
  assert.deepEqual(heroVideoChapterAt(3), { chapter: 0, fraction: 0.5 });
  assert.deepEqual(heroVideoChapterAt(22), { chapter: 2, fraction: 0 });
  assert.deepEqual(heroVideoChapterAt(57.4), { chapter: 3, fraction: 1 });
  assert.deepEqual(heroVideoChapterAt(Number.NaN), { chapter: 0, fraction: 0 });
});

test("portrait screens get the portrait film and sharp screens the large one", () => {
  assert.equal(pickHeroVideoSource(390, 844, 3), "mobile");
  assert.equal(pickHeroVideoSource(768, 1024, 2), "mobile");
  assert.equal(pickHeroVideoSource(1366, 768, 1), "1280");
  assert.equal(pickHeroVideoSource(1440, 900, 2), "1920");
  assert.equal(pickHeroVideoSource(1920, 1080, 1), "1920");
  assert.equal(pickHeroVideoSource(1024, 768, 2), "1280");
});

test("recorder lengths and the published films stay in step with the timeline", () => {
  const recorder = readFileSync(new URL("../scripts/record-hero-video.mjs", import.meta.url), "utf8");
  assert.match(recorder, /HERO_DURATIONS \?\? "\[6,16,12,22\]"/);
  assert.match(recorder, /HERO_HOLD_END \?\? 1\.5/);
  for (const name of ["hero-1920.mp4", "hero-1280.mp4", "hero-mobile.mp4", "poster-1920.jpg", "poster-1280.jpg", "poster-mobile.jpg"]) {
    const size = statSync(new URL(`../public/assets/hero-video-v1/${name}`, import.meta.url)).size;
    assert.ok(size < 20_000_000, `${name} stays light enough for the first screen`);
  }
});

test("the home page plays the film, not the scroll-driven scenes", () => {
  const pages = readFileSync(new URL("../components/marketing/MarketingPages.tsx", import.meta.url), "utf8");
  assert.match(pages, /<HomeHeroVideo \/>/);
  assert.doesNotMatch(pages, /HomeHeroMotion/);
  const hero = readFileSync(new URL("../components/marketing/HomeHeroVideo.tsx", import.meta.url), "utf8");
  assert.match(hero, /muted\s+loop\s+playsInline/);
  assert.match(hero, /autoPlay=\{!reduced\}/);
  assert.match(hero, /data-hero-playback/);
});
