/**
 * 이용가이드 '카운터에서 주문 처리하기' · '주방 화면 쓰기' · '호출 처리하기' 장면의 사진: 시험용 카운터(/__qa/ops-counter?guide=flow-…) ·
 * 주방(/__qa/ops-kitchen?guide=…) · 호출(/__qa/ops-calls?guide=…)을 단계마다 찍고, REAL MATCHA 휴대폰의 호출 창을 함께 찍는다.
 * 화면이 바뀌면 다시 찍는다. 출력된 좌표(1440×900 기준)는 AmShopSetupScene의 TAPS에 적는다.
 * Usage: GUIDE_BASE_URL=http://127.0.0.1:3000 node scripts/capture-guide-service.mjs [outDir]
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const base = process.env.GUIDE_BASE_URL || 'http://127.0.0.1:3000';
const out = process.argv[2] || 'public/guides/shop';
await mkdir(out, { recursive: true });
// Sound allowed, as on a store's device once pressed, so the '소리가 꺼져 있어요' band never enters the pictures.
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const shots = [], taps = {};
const center = async (key, locator) => { const box = await locator.boundingBox(); taps[key] = [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)]; };
const screen = async (path, work, options) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, locale: 'ko-KR', reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  await page.goto(`${base}${path}`, { waitUntil: 'load', timeout: 120000 });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: 'nextjs-portal, [data-sonner-toaster] { display: none !important; }' });
  await page.waitForTimeout(2000);
  await work(page, async name => { await page.mouse.move(5, 775); await page.waitForTimeout(500); shots.push([name, await page.screenshot({ type: 'jpeg', quality: 84 })]); });
  await context.close();
};
const counter = (stage, work) => () => screen(`/__qa/ops-counter?guide=flow${stage ? `-${stage}` : ''}`, work);
const openTable = page => page.getByRole('button', { name: '테이블 2 주문 보기' }).click();
const button = (page, name) => page.getByRole('button', { name }).first();
const ticket = page => page.locator('.am-kt').filter({ hasText: '#1056' });
const kitchen = (stage, work) => () => screen(`/__qa/ops-kitchen?guide=${stage}`, async (page, shoot) => { await work?.(page); await shoot(`kitchen-${stage}`); });
const calls = (stage, work) => () => screen(`/__qa/ops-calls?guide=${stage}`, async (page, shoot) => { await work?.(page); await shoot(`calls-${stage}`); });
const jobs = [
  counter('', async (page, shoot) => { await center('cDirect', button(page, '직접 주문 받기')); await shoot('counter-none'); }),
  counter('new', async (page, shoot) => {
    await shoot('counter-new'); await center('cTable', page.locator('.am-ops-gt-nmtx', { hasText: '테이블 2' }).first());
    await openTable(page); await center('cAccept', button(page, '접수하기')); await shoot('counter-open');
  }),
  counter('accepted', async (page, shoot) => { await openTable(page); await shoot('counter-accepted'); }),
  counter('ready', async (page, shoot) => { await shoot('counter-ready-board'); await openTable(page); await center('cServe', button(page, '픽업·서빙 완료')); await shoot('counter-ready'); }),
  counter('served', async (page, shoot) => {
    await openTable(page); const pay = button(page, '결제하기'); await center('cPay', pay); await shoot('counter-served');
    await pay.click(); const dialog = page.getByRole('dialog'); await dialog.getByText('카드', { exact: true }).first().click();
    await center('cPaid', dialog.getByRole('button', { name: /결제했어요/ })); await shoot('counter-pay');
  }),
  kitchen('before'),
  kitchen('new', page => center('kStart', ticket(page).getByRole('button', { name: /조리 시작/ }))),
  kitchen('cooking', async page => { const flags = ticket(page).getByRole('button', { name: /아메리카노|크루아상/ }); await center('kFlag1', flags.nth(0)); await center('kFlag2', flags.nth(1)); }),
  kitchen('flag'),
  kitchen('checked', page => center('kDone', ticket(page).getByRole('button', { name: /조리 완료/ }).last())),
  kitchen('ready'),
  calls('before'),
  calls('new', page => center('aCheck', button(page, /확인하러/))),
  calls('checking', page => center('aDone', button(page, /처리 완료/))),
  calls('done'),
  () => screen('/templates/cafe_design_a/preview?device=mobile&view=actual&embedded=1&timeSalesPreview=off&callPreview=on', async (page, shoot) => {
    await shoot('phone-call');
    await button(page, /직원 호출/).click();
    // The preview-only line is not on a real customer's phone.
    await page.getByText('미리보기 화면입니다').evaluate(el => { el.style.visibility = 'hidden'; });
    await shoot('phone-call-sheet');
  }, { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }),
];
const failed = [];
await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()().catch(error => failed.push(error)); }));
await browser.close();
// Written at the end: a file changing in public/ makes the dev server reload the open pages.
await Promise.all(shots.map(([name, data]) => writeFile(`${out}/${name}.jpg`, data)));
console.log(JSON.stringify(taps));
for (const error of failed) { console.error(error.message.slice(0, 500)); process.exitCode = 1; }
