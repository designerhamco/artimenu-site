/**
 * 이용가이드 다이닝 '커버 페이지 · 페이지 · 코스'와 디스플레이 '페이지 만들기' 장면의 손님 화면: 메종 헤이즐 · 오브테이블을 태블릿
 * 크기로, 썸머블루를 TV 비율로 찍는다. 장면에서 넣지 않는 사진 · 할인은 끄고 찍는다. 메뉴판이 바뀌면 다시 찍는다.
 * Usage: GUIDE_BASE_URL=http://127.0.0.1:3000 node scripts/capture-guide-pages.mjs [outDir]
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const base = process.env.GUIDE_BASE_URL || 'http://127.0.0.1:3000';
const out = process.argv[2] || 'public/guides/editor';
const PLAIN = '&imagesPreview=off&timeSalesPreview=off';
const JOBS = [
  ['cover-off', 'dining_maison_hazel_a', `&coverPreview=off${PLAIN}`],
  ['cover-on', 'dining_maison_hazel_a', ''],
  ['dining-course', 'dining_aube_table_a', `&page=1${PLAIN}`],
  ['dining-page', 'dining_aube_table_a', `&page=2${PLAIN}`],
  ['display-full', 'display_menu_a', '&page=3&timeSalesPreview=off'],
  ['display-split', 'display_menu_a', '&page=2&timeSalesPreview=off'],
  ['display-promo', 'display_menu_a', '&page=1'],
];
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const shots = await Promise.all(JOBS.map(async ([name, template, query]) => {
  const tv = template.startsWith('display');
  const context = await browser.newContext({ viewport: tv ? { width: 1280, height: 720 } : { width: 1024, height: 640 }, deviceScaleFactor: 1.5, locale: 'ko-KR', reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(`${base}/templates/${template}/preview?device=${tv ? 'pc' : 'tablet'}&view=actual&embedded=1${query}`, { waitUntil: 'load', timeout: 120000 });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  await page.waitForTimeout(3500);
  console.log(name, await page.evaluate(() => [...document.images].map(image => new URL(image.currentSrc || image.src).pathname).slice(0, 2)));
  return [name, await page.screenshot({ type: 'jpeg', quality: 84 })];
}));
await browser.close();
// Written at the end: a file changing in public/ makes the dev server reload the open pages.
await Promise.all(shots.map(([name, data]) => writeFile(`${out}/${name}.jpg`, data)));
