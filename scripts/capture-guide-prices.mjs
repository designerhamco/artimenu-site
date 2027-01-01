/**
 * 이용가이드 '기간할인' · '옵션 컬럼' 장면의 손님 휴대폰 화면: REAL MATCHA 미리보기에서 할인과 가격 옵션을 끈 모습과 켠 모습을
 * 같은 자리에서 찍는다. 할인은 카운트다운이 움직이도록 1초 간격으로 네 장을 찍는다. 메뉴판이 바뀌면 다시 찍는다.
 * Usage: GUIDE_BASE_URL=http://127.0.0.1:3000 node scripts/capture-guide-prices.mjs [outDir]
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const base = process.env.GUIDE_BASE_URL || 'http://127.0.0.1:3000';
const out = process.argv[2] || 'public/guides/editor';
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: 'reduce' });

/** Opens the menu and puts `heading` at the same height in every picture. */
const open = async (query, heading, top) => {
  const page = await context.newPage();
  await page.goto(`${base}/templates/cafe_design_a/preview?device=mobile&view=actual&embedded=1${query}`, { waitUntil: 'load', timeout: 120000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(2000);
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  const title = page.getByText(heading, { exact: true }).locator('visible=true').first();
  // The slides above can change height, so every picture is lined up again.
  page.align = () => title.evaluate((el, y) => {
    let box = el.parentElement;
    while (box && !(box.scrollHeight > box.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
    (box || document.scrollingElement).scrollBy({ top: el.getBoundingClientRect().top - y, behavior: 'instant' });
    return Math.round(el.getBoundingClientRect().top);
  }, top);
  await page.align(); await page.waitForTimeout(300);
  console.log(query || '(기본)', heading, await page.align());
  return page;
};
// Written at the end: a file changing in public/ makes the dev server reload the open page.
const shots = new Map();
const shoot = async (page, name) => { await page.align(); shots.set(name, await page.screenshot({ type: 'jpeg', quality: 86 })); };

const off = await open('&timeSalesPreview=off', 'BAKERY', 480);
await shoot(off, 'sale-off');
await off.close();
const sale = await open('', 'BAKERY', 480);
for (let index = 1; index <= 4; index += 1) {
  await shoot(sale, `sale-${index}`);
  const now = await sale.evaluate(() => document.body.innerText.match(/\d\d:\d\d:\d\d/)?.[0]);
  if (!now) throw new Error('카운트다운이 보이지 않아요');
  console.log(index, now);
  await sale.waitForFunction(before => { const text = document.body.innerText.match(/\d\d:\d\d:\d\d/)?.[0]; return text && text !== before; }, now, { timeout: 5000 });
}
await sale.close();
await shoot(await open('&timeSalesPreview=off&priceOptionsPreview=off', 'CLASSIC COFFEE', 480), 'columns-off');
await shoot(await open('&timeSalesPreview=off', 'CLASSIC COFFEE', 480), 'columns-on');
await browser.close();
await Promise.all([...shots].map(([name, data]) => writeFile(`${out}/${name}.jpg`, data)));
