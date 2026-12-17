// Play Store pictures for the ArtiMenu Android app: icon 512, feature graphic 1024x500, tablet and phone screenshots
// from the dev-only store-operations fixtures (/__qa/ops-*). With the dev server on port 3418, run from the repo root:
//   node android/store/make-store-assets.mjs "$PWD"
// See docs/android-play-release.md.
import { chromium } from "playwright";
import path from "node:path";

const root = process.argv[2];
const out = path.join(root, "android/store");
const base = "http://localhost:3418";
const glyph = "M61.35 61.41 66.29 72H71.28L54.51 36H51.94L36.72 72H39.09L43.61 61.41ZM60.27 59.09H44.59L51.99 41.76H52.2Z";
const dot = "M76.5,66.9a2.6,2.6 0 1,0 0,5.2a2.6,2.6 0 1,0 0,-5.2z";
const mark = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 108 108">
  <rect width="108" height="108" fill="#000"/><path fill="#fff" d="${glyph}"/><path fill="#FF4600" d="${dot}"/></svg>`;
const fonts = `<style>
@import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css');
html,body{margin:0;padding:0}
</style>`;

const browser = await chromium.launch();

// Icon 512x512 (full square; Play rounds the corners itself).
{
  const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
  await page.setContent(`<!doctype html><html><head>${fonts}</head><body>${mark(512)}</body></html>`);
  await page.screenshot({ path: path.join(out, "icon-512.png"), omitBackground: false });
  await page.close();
}

// Feature graphic 1024x500.
{
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 } });
  await page.setContent(`<!doctype html><html><head>${fonts}<style>
    body{width:1024px;height:500px;background:#000;color:#fff;font-family:Pretendard,sans-serif;display:flex;align-items:center;gap:56px;padding:0 88px;box-sizing:border-box}
    .t{display:grid;gap:18px}
    h1{margin:0;font-size:56px;font-weight:700;letter-spacing:-0.02em}
    p{margin:0;font-size:26px;color:#cfcfcf;line-height:1.45}
    b{color:#FF4600;font-weight:700}
  </style></head><body>${mark(220)}<div class="t"><h1>아티메뉴 매장 운영</h1>
  <p>주문 · 주방 · 픽업 · 호출을 한 화면에서<br>영수증 프린터와 카드 단말기까지</p></div></body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(out, "feature-graphic-1024x500.png") });
  await page.close();
}

const hideDev = "nextjs-portal{display:none!important}";
async function shot(name, url, viewport, scale) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: scale, isMobile: viewport.width < 600, hasTouch: viewport.width < 600 });
  await page.goto(base + url, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: hideDev });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(out, "screenshots", name) });
  await page.close();
}

// Tablet 16:9 (2560x1440) and phone 9:16 (1080x1920).
const tablet = { width: 1280, height: 720 };
await shot("tablet-1-counter.png", "/__qa/ops-counter", tablet, 2);
await shot("tablet-2-kitchen.png", "/__qa/ops-kitchen", tablet, 2);
await shot("tablet-3-pickup.png", "/__qa/ops-pickup", tablet, 2);
await shot("tablet-4-calls.png", "/__qa/ops-calls", tablet, 2);
await shot("tablet-5-sales.png", "/__qa/ops-sales", tablet, 2);
await shot("tablet-6-tables.png", "/__qa/ops-tables", tablet, 2);
const phone = { width: 360, height: 640 };
await shot("phone-1-counter.png", "/__qa/ops-counter", phone, 3);
await shot("phone-2-kitchen.png", "/__qa/ops-kitchen", phone, 3);
await shot("phone-3-pickup.png", "/__qa/ops-pickup", phone, 3);

await browser.close();
console.log("done");
