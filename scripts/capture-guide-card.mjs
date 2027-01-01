/**
 * 이용가이드 '카드 단말기로 결제하기' 장면의 카운터 화면: 시험용 카운터(/__qa/ops-counter?guide=…)에서 결제 팝업까지 단계별로 찍는다.
 * 카운터나 결제 팝업이 바뀌면 다시 찍는다. 출력된 좌표(1440×900 기준)는 AmCardTerminalScene의 TAPS에 적는다.
 * Usage: GUIDE_BASE_URL=http://127.0.0.1:3000 node scripts/capture-guide-card.mjs [outDir]
 */
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const base = process.env.GUIDE_BASE_URL || 'http://127.0.0.1:3000';
const out = process.argv[2] || 'public/guides/card';
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, locale: 'ko-KR', reducedMotion: 'reduce' });
const page = await context.newPage();
page.setDefaultTimeout(8000);
const open = async state => {
  await page.goto(`${base}/__qa/ops-counter?guide=${state}`, { waitUntil: 'load', timeout: 120000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(2000);
};
const shoot = async name => { await page.mouse.move(5, 895); await page.waitForTimeout(500); await page.evaluate(() => document.querySelectorAll('nextjs-portal').forEach(el => el.remove())); await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 84 }); };
const taps = {};
const center = async (key, locator) => {
  const box = await locator.boundingBox();
  taps[key] = [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
};
await open('before');
await page.getByRole('button', { name: 'T2 주문 보기' }).click();
const pay = page.getByRole('button', { name: '결제하기' }).first();
await pay.waitFor();
await center('pay', pay);
await shoot('drawer');
await pay.click();
const dialog = page.getByRole('dialog');
await dialog.waitFor();
await center('card', dialog.getByText('카드', { exact: true }).first());
await center('done', dialog.getByRole('button', { name: /결제했어요/ }));
await dialog.getByText('카드', { exact: true }).first().click();
await shoot('dialog');
await open('after');
await shoot('after');
console.log(JSON.stringify(taps));
await browser.close();
