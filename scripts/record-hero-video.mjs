// Films the former scroll-driven home hero (/__qa/hero-scene, dev only) into frames
// for public/assets/hero-video-v1. Scene lengths must match HERO_VIDEO_CHAPTER_SECONDS
// and HERO_VIDEO_HOLD_END_SECONDS in lib/hero-video.ts.
//
//   HERO_CHANNEL=chromium node scripts/record-hero-video.mjs /tmp/rec-pc 1920 1080 1 http://localhost:3210/__qa/hero-scene
//   HERO_CHANNEL=chromium node scripts/record-hero-video.mjs /tmp/rec-mobile 390 844 2 http://localhost:3210/__qa/hero-scene
//   swift scripts/encode-hero-video.swift /tmp/rec-pc public/assets/hero-video-v1/hero-1920.mp4 1920 1080 2400000
//   swift scripts/encode-hero-video.swift /tmp/rec-pc public/assets/hero-video-v1/hero-1280.mp4 1280 720 1400000
//   swift scripts/encode-hero-video.swift /tmp/rec-mobile public/assets/hero-video-v1/hero-mobile.mp4 780 1688 1300000
//
// HERO_CHANNEL=chromium uses the new headless mode, which records at ~90 fps here;
// the old headless shell managed ~14 fps. The first published film (2026-12-17) was
// recorded from the production home page before this change.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const [out, w, h, dpr, url = "http://localhost:3210/__qa/hero-scene"] = process.argv.slice(2);
const width = Number(w), height = Number(h), scale = Number(dpr);
const DURATIONS = JSON.parse(process.env.HERO_DURATIONS ?? "[6,16,12,22]");
const HOLD_END = Number(process.env.HERO_HOLD_END ?? 1.5);
fs.mkdirSync(path.join(out, "frames"), { recursive: true });

const browser = await chromium.launch({ channel: process.env.HERO_CHANNEL || undefined, headless: process.env.HERO_HEADED !== "1", args: ["--use-angle=metal", "--enable-gpu-rasterization", "--ignore-gpu-blocklist","--autoplay-policy=no-user-gesture-required", "--force-color-profile=srgb"] });
const mobile = width < 768;
const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: mobile, hasTouch: mobile, reducedMotion: "no-preference" });
const page = await context.newPage();
await page.goto(url, { waitUntil: "networkidle", timeout: 120000 });
await page.addStyleTag({ content: `
  html{scroll-behavior:auto!important}
  [data-site-header],.site-support-launcher,.site-scroll-top,[data-home-scroll-hint],[data-hero-copy],
  [class*="HomeHeroMotion_shade"],[class*="HomeHeroMotion_headerShade"]{visibility:hidden!important}
`});

await page.evaluate(() => {
  const L = [1.6, 5.06, 2.8, 6.6], T = L.reduce((a, b) => a + b, 0);
  const at = (i, f) => (L.slice(0, i).reduce((a, b) => a + b, 0) + L[i] * Math.min(1, Math.max(0, f))) / T;
  window.__heroScrollFor = (i, f) => {
    const root = document.querySelector("[data-hero-motion]");
    const stage = root.firstElementChild;
    const top = window.scrollY + root.getBoundingClientRect().top;
    return top + (root.offsetHeight - stage.offsetHeight) * at(i, f) + 0.5;
  };
  window.__drive = (durations, holdEnd, speed = 1) => new Promise(resolve => {
    const edges = [0]; durations.forEach(d => edges.push(edges.at(-1) + d));
    const total = edges.at(-1) + holdEnd;
    const start = performance.now();
    const startWall = Date.now() / 1000;
    const marks = [];
    const tick = () => {
      const t = (performance.now() - start) / 1000 * speed;
      let i = durations.length - 1;
      for (let k = 0; k < durations.length; k++) if (t < edges[k + 1]) { i = k; break; }
      const f = Math.min(1, (t - edges[i]) / durations[i]);
      window.scrollTo({ top: window.__heroScrollFor(i, f), behavior: "instant" });
      marks.push([performance.now(), i, f]);
      if (t < total) requestAnimationFrame(tick); else resolve({ total, edges, startWall });
    };
    window.scrollTo({ top: window.__heroScrollFor(0, 0), behavior: "instant" });
    requestAnimationFrame(tick);
  });
});

// Warm every chapter's photos and live previews into the cache.
console.log("warm-up");
for (const [i, steps] of [[0, 4], [1, 10], [2, 8], [3, 12]]) {
  for (let s = 0; s <= steps; s++) {
    await page.evaluate(([i, f]) => window.scrollTo({ top: window.__heroScrollFor(i, f), behavior: "instant" }), [i, s / steps]);
    await page.waitForTimeout(s === 0 ? 3500 : 700);
  }
}
await page.evaluate(() => window.scrollTo({ top: window.__heroScrollFor(0, 0), behavior: "instant" }));
await page.waitForTimeout(4000);

const cdp = await context.newCDPSession(page);
const frames = [];
let n = 0;
cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
  const file = `f${String(n++).padStart(5, "0")}.jpg`;
  fs.writeFileSync(path.join(out, "frames", file), Buffer.from(data, "base64"));
  frames.push({ file, t: metadata.timestamp });
  cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
});
await cdp.send("Page.startScreencast", { format: "jpeg", quality: Number(process.env.HERO_JPEG ?? 88), everyNthFrame: 1, maxWidth: width * scale, maxHeight: height * scale });
await page.waitForTimeout(600);
const t0 = Date.now() / 1000;
const result = await page.evaluate(([d, h]) => window.__drive(d, h), [DURATIONS, HOLD_END]);
await page.waitForTimeout(300);
await cdp.send("Page.stopScreencast");
await page.waitForTimeout(500);
fs.writeFileSync(path.join(out, "frames.json"), JSON.stringify({ t0, durations: DURATIONS, holdEnd: HOLD_END, ...result, width: width * scale, height: height * scale, frames }, null, 0));
const span = frames.at(-1).t - frames[0].t;
console.log(`frames ${frames.length} over ${span.toFixed(1)}s → ${(frames.length / span).toFixed(1)} fps`);
await browser.close();
