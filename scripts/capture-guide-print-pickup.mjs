/**
 * 이용가이드 '영수증 인쇄하기' · '픽업 요청 쓰기' 장면(AmPrintPickupScene)의 사진: 시험용 설정 · 카운터 · 픽업 요청 · 고객 대기판과
 * 실제 주문서 종이(/__qa/receipt)를 찍는다. 저장하거나 인쇄하지 않는다. 화면이 바뀌면 다시 찍고, 출력된 좌표를 AmShopSetupScene의 TAPS에 적는다.
 * Usage: GUIDE_BASE_URL=http://127.0.0.1:3000 node scripts/capture-guide-print-pickup.mjs [outDir]
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const base = process.env.GUIDE_BASE_URL || 'http://127.0.0.1:3000';
const out = process.argv[2] || 'public/guides/shop';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const shots = [], taps = {};
const center = async (key, locator) => { const box = await locator.boundingBox(); taps[key] = [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)]; };
const screen = (path, work) => async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, locale: 'ko-KR', reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  // Headless Chrome always blocks alerts; a store that set its device up does not see that red notice.
  await page.addInitScript(() => Object.defineProperty(Notification, 'permission', { get: () => 'granted' }));
  await page.goto(base + path, { waitUntil: 'load', timeout: 120000 });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: 'nextjs-portal, [data-sonner-toaster] { display: none !important; }' });
  await page.waitForTimeout(5000);
  await work(page, async name => { await page.evaluate(() => document.activeElement?.blur()); await page.mouse.move(5, 885); await page.waitForTimeout(500); shots.push([name, await page.screenshot({ type: 'jpeg', quality: 84 })]); });
  await context.close();
};
const button = (page, name) => page.getByRole('button', { name }).first();
const plain = (path, name) => screen(path, (page, shoot) => shoot(name));
const jobs = [
  screen('/__qa/ops-settings?guide=1', async (page, shoot) => {
    const device = page.getByText('이 기기', { exact: true }).first();
    await center('rDevice', device); await shoot('settings-order');
    const pickup = page.getByText('손님이 가지러 와요', { exact: true });
    await pickup.scrollIntoViewIfNeeded(); await pickup.evaluate(el => window.scrollBy(0, el.getBoundingClientRect().top - 380)); await page.waitForTimeout(300);
    await center('uMode', pickup); await shoot('settings-serving');
    await pickup.click(); await page.waitForTimeout(400);
    await center('uSave', page.getByRole('button', { name: '저장', exact: true }).first()); await shoot('settings-pickup');
  }),
  screen('/__qa/ops-settings?guide=1&tab=notifications', async (page, shoot) => {
    const test = button(page, '시험 인쇄');
    await test.evaluate(el => window.scrollBy(0, el.getBoundingClientRect().top - 330)); await page.waitForTimeout(300);
    await center('rPaper', button(page, /^80/)); await center('rTest', test);
    const auto = page.getByRole('switch', { name: /자동 인쇄/ });
    await center('rAuto', auto); await shoot('print-settings');
    await auto.click(); await shoot('print-auto');
  }),
  screen('/__qa/receipt?view=dialog', async (page, shoot) => { await center('rPrinter', page.locator('[data-printer]')); await center('rPrint', page.locator('[data-print]')); await shoot('print-dialog'); }),
  plain('/__qa/receipt?view=kitchen', 'paper-kitchen'), plain('/__qa/receipt?view=bill', 'paper-bill'),
  screen('/__qa/ops-counter?guide=flow-served', async page => { await page.getByRole('button', { name: '테이블 2 주문 보기' }).click(); await page.waitForTimeout(500); await center('rBill', page.getByRole('button', { name: '청구서', exact: true })); }),
  screen('/__qa/ops-pickup?guide=waiting', async (page, shoot) => { await center('uCall', button(page, '대기판에 띄우기')); await shoot('pickup-waiting'); }),
  screen('/__qa/ops-pickup?guide=called', async (page, shoot) => { await center('uBoard', page.getByRole('link', { name: /고객 대기판 열기/ })); await center('uDone', page.locator('.am-pk-card').getByRole('button', { name: '픽업 완료' })); await shoot('pickup-called'); }),
  plain('/__qa/ops-pickup?guide=done', 'pickup-done'),
  plain('/__qa/pickup-board?template=cafe_design_a&guide=1', 'pickup-board'),
];
const failed = [];
await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()().catch(error => failed.push(error)); }));
await browser.close();
// Written at the end: a file changing in public/ makes the dev server reload the open pages.
await Promise.all(shots.map(([name, data]) => writeFile(`${out}/${name}.jpg`, data)));
console.log(JSON.stringify(taps));
for (const error of failed) { console.error(error.message.slice(0, 500)); process.exitCode = 1; }
