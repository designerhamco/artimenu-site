/**
 * 이용가이드 그림 목록의 대표 그림: 가이드마다 장면의 결과 화면(움직임 줄이기의 멈춘 장면)을 자막 아래부터 찍는다.
 * 끝에 영상 길이를 적어 주니 lib/usage-guides.ts의 CARDS와 맞춘다. 장면이 바뀌면 다시 찍는다.
 * Usage: GUIDE_BASE_URL=http://127.0.0.1:3000 node scripts/capture-guide-posters.mjs [outDir]
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const base = process.env.GUIDE_BASE_URL || 'http://127.0.0.1:3000';
const out = process.argv[2] || 'public/guides/posters';
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1.2, locale: 'ko-KR', reducedMotion: 'reduce' });
const list = await context.newPage();
const ids = [];
const collect = async () => ids.push(...await list.$$eval('[data-guide-card]', cards => cards.map(card => card.dataset.guideCard)));
for (const plan of ['basic', 'dining', 'display']) {
  await list.goto(`${base}/guides?plan=${plan}`, { waitUntil: 'load', timeout: 60000 });
  await list.waitForTimeout(1500);
  await collect();
}
for (const track of (await list.getByRole('group', { name: '가이드 종류' }).getByRole('button').all()).slice(1)) {
  await track.click();
  await collect();
}
// 다이닝의 공통 가이드는 베이직 그림을 함께 쓴다 (OWN은 메뉴판 종류마다 그림이 따로 있다).
const OWN = ['basic-publish', 'basic-design', 'basic-ad', 'basic-language'];
const shared = new Set(ids.filter(id => id.startsWith('basic-') && !OWN.includes(id)).map(id => id.replace('basic-', 'dining-')));
await list.close();
const shots = [];
// GUIDE_ONLY=basic-publish,basic-table 처럼 적으면 그 가이드만 찍는다.
const only = process.env.GUIDE_ONLY?.split(',');
const queue = ids.filter(id => !shared.has(id) && (!only || only.includes(id)));
await Promise.all([0, 1, 2, 3].map(async () => {
  while (queue.length) {
    const id = queue.shift(), page = await context.newPage();
    await page.goto(`${base}/guides?plan=${id.split('-')[0]}#${id}`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => Number(document.querySelector('[data-gs="seek"]')?.max) > 1000);
    await page.addStyleTag({ content: 'nextjs-portal, .am-gs-bar, .am-gs-shade, header, [class*=Launcher] { display: none !important; }' });
    await page.waitForTimeout(1500);
    const scene = page.locator('.am-gs');
    await scene.scrollIntoViewIfNeeded();
    const box = await scene.boundingBox(), strip = box.height * (117 / 900);
    shots.push([id, await page.screenshot({ type: 'jpeg', quality: 82, clip: { x: box.x + 1, y: box.y + strip, width: box.width - 2, height: box.height - strip - 1 } })]);
    console.log(id, (await page.locator('[data-gs="time"]').textContent()).split('/').at(-1).trim());
    await page.close();
  }
}));
await browser.close();
// Written at the end: a file changing in public/ makes the dev server reload the open pages.
await Promise.all(shots.map(([id, data]) => writeFile(`${out}/${id}.jpg`, data)));
