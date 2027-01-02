/**
 * 이용가이드 '테이블 등록하고 QR 받기' · '주문 받기 켜기' · '만들고 공개하기' 장면의 사진: 시험용 테이블 배치(/__qa/ops-tables?guide=1)에서
 * 실제로 룸과 테이블을 더해 가며, 시험용 요약(/__qa/ops-summary?guide=…)과 REAL MATCHA 휴대폰 화면과 함께 찍는다.
 * 화면이 바뀌면 다시 찍는다. 출력된 좌표(1440×900 기준)는 AmShopSetupScene의 TAPS에 적는다.
 * Usage: GUIDE_BASE_URL=http://127.0.0.1:3000 node scripts/capture-guide-shop.mjs [outDir]
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const base = process.env.GUIDE_BASE_URL || 'http://127.0.0.1:3000';
const out = process.argv[2] || 'public/guides/shop';
// '만들고 공개하기'(AmPublishScene)는 편집기 장면의 사진 폴더를 쓴다.
const editor = process.argv[2] || 'public/guides/editor';
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const shots = [], taps = {};
const HIDE = 'nextjs-portal, [data-sonner-toaster] { display: none !important; }';
const open = async (path, options) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, locale: 'ko-KR', reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  return { page, go: async () => { await page.goto(`${base}${path}`, { waitUntil: 'load', timeout: 120000 }); await page.evaluate(() => document.fonts.ready); await page.addStyleTag({ content: HIDE }); await page.waitForTimeout(2000); } };
};
const shoot = async (page, name) => { await page.mouse.move(5, 895); await page.waitForTimeout(400); shots.push([name, await page.screenshot({ type: 'jpeg', quality: 84 })]); };
const center = async (key, locator) => { const box = await locator.boundingBox(); taps[key] = [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)]; };

async function tables() {
  const { page, go } = await open('/__qa/ops-tables?guide=1');
  await page.route('**/api/menu-sites/*/qr', route => route.fulfill({ json: {
    menuSite: { id: 'sample', name: 'REAL MATCHA', slug: 'real-matcha', status: 'published' }, canDownloadRepresentativeQr: true, representativeQrDisabledReason: null,
    canManageTables: true, tableQrUnavailableReason: null, publicBaseUrl: 'https://artimenu.kr', rooms: [{ id: 'room', name: '룸 1' }],
    tables: [1, 2, 3].map(n => ({ id: `t${n}`, label: `테이블 ${n}`, status: 'active', qrPath: `/m/real-matcha?t=sample${n}`, roomId: 'room' })),
  } }));
  await go();
  const room = page.getByRole('button', { name: '룸 추가', exact: true });
  await center('room', room); await shoot(page, 'tables-empty');
  await room.click();
  const cells = page.getByRole('button', { name: /추가/ }).filter({ hasText: '추가' }).and(page.locator('[class*=am-floor] button, [class*=am-floor] *'));
  await page.waitForTimeout(800);
  await center('cell', cells.first()); await shoot(page, 'tables-room');
  const name = page.getByRole('textbox', { name: '테이블 이름' }), add = page.locator('.am-floor-regpanel').getByRole('button', { name: '추가', exact: true });
  for (const n of [1, 2, 3]) {
    await cells.first().click();
    await page.waitForTimeout(300);
    if (n === 1) { await center('name', name); await shoot(page, 'tables-cell'); }
    await name.fill(`테이블 ${n}`);
    if (n === 1) { await center('add', add); await shoot(page, 'tables-name'); }
    await add.click();
    await page.waitForTimeout(500);
    if (n === 1) await shoot(page, 'tables-one');
  }
  const save = page.getByRole('button', { name: '배치도 저장' });
  await page.keyboard.press('Escape');
  await center('save', save); await shoot(page, 'tables-three');
  await save.click();
  const all = page.getByRole('button', { name: 'QR 모두 받기' });
  await all.waitFor();
  await page.waitForTimeout(600);
  await center('qr', all); await shoot(page, 'tables-saved');
  await all.click();
  await page.getByRole('dialog').waitFor();
  await page.waitForTimeout(1200);
  await center('zip', page.getByRole('dialog').getByRole('button', { name: /모두 받기/ }).first()); await shoot(page, 'tables-qr');
}
async function summary(state) {
  const { page, go } = await open(`/__qa/ops-summary?guide=${state}`);
  await go();
  if (state === 'before') await center('switch', page.getByRole('switch', { name: '전체 주문 기능 사용' }));
  await shoot(page, `summary-${state}`);
}
async function phone(name, query) {
  const { page, go } = await open(`/templates/cafe_design_a/preview?device=mobile&view=actual&embedded=1&timeSalesPreview=off${query}`, { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await go();
  if (name !== 'phone-top') await page.getByText('클래식 버터 스콘').first().evaluate(el => window.scrollBy(0, el.getBoundingClientRect().top - 330));
  await page.waitForTimeout(500);
  shots.push([name, await page.screenshot({ type: 'jpeg', quality: 86 })]);
}
const results = await Promise.allSettled([tables(), summary('before'), summary('on'), summary('after'), phone('phone-top', ''), phone('phone-off', ''), phone('phone-on', '&orderPreview=on')]);
await browser.close();
// Written at the end: a file changing in public/ makes the dev server reload the open pages.
await Promise.all(shots.map(([name, data]) => writeFile(`${out}/${name}.jpg`, data)));
const top = shots.find(([name]) => name === 'phone-top');
if (top) await writeFile(`${editor}/publish-menu.jpg`, top[1]);
console.log(JSON.stringify(taps));
for (const result of results) if (result.status === 'rejected') { console.error(result.reason); process.exitCode = 1; }
