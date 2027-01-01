/**
 * 이용가이드 '주문 옵션' 장면의 손님 휴대폰 화면: REAL MATCHA 미리보기에서 크루아상을 담는 실제 화면을 단계별로 찍는다.
 * 담기 창이나 메뉴판이 바뀌면 다시 찍는다. 출력된 좌표(390×780 기준)는 AmOrderOptionScene의 PHONE_TAPS에 적는다.
 * Usage: GUIDE_BASE_URL=http://127.0.0.1:3000 node scripts/capture-guide-order.mjs [outDir]
 */
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const base = process.env.GUIDE_BASE_URL || 'http://127.0.0.1:3000';
const out = process.argv[2] || 'public/guides/editor';
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: 'reduce' });
const page = await context.newPage();
await page.goto(`${base}/templates/cafe_design_a/preview?device=mobile&view=actual&embedded=1&orderPreview=on`, { waitUntil: 'load', timeout: 120000 });
await page.evaluate(() => document.fonts.ready);
await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
await page.waitForTimeout(2500);

const taps = {};
const shoot = async name => { await page.waitForTimeout(500); await page.screenshot({ path: `${out}/order-${name}.jpg`, type: 'jpeg', quality: 86 }); };
const center = async (key, locator) => {
  const box = await locator.boundingBox();
  taps[key] = [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
};
const add = page.locator('button[aria-label="버터 크루아상 담기"]:visible').first();
await add.evaluate(el => el.scrollIntoView({ block: 'center' }));
await page.waitForTimeout(500);
await center('add', add);
await shoot('menu');
await add.click();
const group = page.locator('[data-order-option-group]');
await group.waitFor();
const choice = name => group.getByRole('button', { name });
const submit = page.getByRole('button', { name: /장바구니 담기$/ });
await center('first', choice('버터')); await center('second', choice('생크림'));
await shoot('sheet');
await choice('버터').click();
await shoot('one');
await choice('생크림').click();
await center('submit', submit);
await shoot('two');
await submit.click();
await shoot('added');
console.log(JSON.stringify(taps));
await browser.close();
