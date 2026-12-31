/** Phone and portrait hero photos: a sharp cut of each full source photo with the scene's first menu screen already in it.
 * The opening goes on above and below the photo with its softened edge rows (no generated picture).
 * The bottom already fades into the stage's floor colour (#17110e), so the page needs no mask over the photo.
 * Usage: node scripts/build-hero-stacked.mjs */
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';
const require = createRequire(import.meta.url);
require('tsx/cjs');
const { chromium } = require('@playwright/test');
const { HERO_CAFE_SCREENS: Q, HERO_TEMPLATE_SCREENS, heroScreenMatrix } = require('../lib/hero-cafe-motion.ts');
const { HERO_STACKED_PHOTOS, heroStackedPhoto } = require('../lib/hero-background-layout.ts');
const { HERO_COUNTER_CAPTURE: C } = require('../lib/hero-mobile-stills.ts');
const url = async (file, type) => `data:image/${type};base64,${(await readFile(file)).toString('base64')}`;
const still = name => url(`public/assets/hero-mobile-v1/${name}.webp`, 'webp');
const put = (src, x, y, w, h) => `<img src="${src}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">`;
const screen = (quad, w, h, inner) => `<div class="s" style="width:${w}px;height:${h}px;transform:${heroScreenMatrix(quad, w, h)}">${inner}</div>`;
const capture = await url(`public/assets/hero-cafe-v1/screen-${HERO_TEMPLATE_SCREENS[0]}.webp`, 'webp');
const screens = {
  venue: [...Q.televisions, Q.venueTablet].map(quad => screen(quad, 1280, 800, put(capture, 0, 0, 1280, 800))).join(''),
  counter: screen(Q.counter, 1280, 800, put(await still('counter-identity-1'), 0, 0, 345, 800) + `<div class="w" style="left:${C.menu.left}px;top:${C.menu.top}px;width:${C.menu.width}px;height:${C.menu.height}px">${put(await still('counter-menu'), 0, 0, C.menu.width, C.menu.contentHeight)}</div>`),
  dining: screen(Q.dining, 820, 512, put(await still('dining-cover'), 0, 0, 820, 512)),
  phone: screen(Q.phone, 390, 900, put(await still('phone-menu-0'), 0, 0, 390, 900) + put(await still('phone-order-0'), 24, 836, 342, 52)),
};
const DENSITY = { venue: .8, counter: 1, dining: 1, phone: 1.1 };
await mkdir('public/assets/hero-stacked-v1', { recursive: true });
const browser = await chromium.launch();
await Promise.all(Object.entries(HERO_STACKED_PHOTOS).map(async ([scene, box]) => {
  const density = DENSITY[scene], source = `assets/hero-photo-sources-v7/${scene}.jpg`;
  const mask = scene === 'venue' ? '' : `mask:url(${await url(`public/assets/hero-cafe-v7/${scene}-screen-mask.png`, 'png')}) -1536px -256px / 4608px 1536px no-repeat`;
  const page = await browser.newPage({ viewport: { width: box.width, height: box.height }, deviceScaleFactor: density });
  // Rows of the photo's own edge, smoothed sideways and drawn over the missing height.
  const edge = async (top, rows) => `data:image/png;base64,${(await sharp(source).extract({ left: 0, top, width: 4344, height: rows }).resize(576, 1, { fit: 'fill' }).blur(14).png().toBuffer()).toString('base64')}`;
  const extend = scene !== 'venue' ? '' : put(await edge(0, 10), -1536, box.y, 4608, -256 - box.y + 160) + put(await edge(1400, 48), -1536, 1000, 4608, box.y + box.height - 1000);
  await page.setContent(`<style>html,body{margin:0;overflow:hidden}.c{position:absolute;left:${-box.x}px;top:${-box.y}px}.c img,.s,.w,.m{position:absolute;max-width:none}.f{position:absolute;inset:0;background:linear-gradient(transparent 80%,#17110e 99%)}.s{left:0;top:0;transform-origin:0 0;overflow:hidden;background:#f9faf7}.w{overflow:hidden}.m{left:0;top:0;width:1536px;height:1024px;${mask}}.p{left:-1536px;top:-256px;width:4608px;height:1536px${scene === 'venue' ? ';mask-image:linear-gradient(transparent,#000 9%,#000 84%,transparent)' : ''}}</style><div class="c">${extend}<img class="p" src="${await url(source, 'jpeg')}"><div class="m">${screens[scene]}</div></div><div class="f"></div>`);
  await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())));
  const target = `public${heroStackedPhoto(scene)}`;
  const info = await sharp(await page.screenshot()).webp({ quality: 82, effort: 6, smartSubsample: true }).toFile(target);
  console.log(target, info.width, info.height, Math.round(info.size / 1024) + 'KB');
}));
await browser.close();
