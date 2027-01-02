/**
 * 이용가이드 '결제 내역 보기' · '구독 해지하기' 장면(AmBillingScene)의 사진: 시험용 구독/결제 내역(/__qa/billing)에서 창을 실제로 열며 찍는다.
 * 해지는 보내지 않는다. 화면이 바뀌면 다시 찍고, 출력된 좌표를 AmShopSetupScene의 TAPS에 적는다.
 * Usage: GUIDE_BASE_URL=http://127.0.0.1:3000 node scripts/capture-guide-billing.mjs [outDir]
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const base = process.env.GUIDE_BASE_URL || 'http://127.0.0.1:3000';
const out = process.argv[2] || 'public/guides/shop';
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const shots = [], taps = {};
const open = async view => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, locale: 'ko-KR', reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  await page.route('**/api/business-subscriptions/**', route => route.abort());
  await page.goto(`${base}/__qa/billing?view=${view}`, { waitUntil: 'load', timeout: 120000 });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: 'nextjs-portal, [data-sonner-toaster], [data-promo-band], .am-promo { display: none !important; }' });
  await page.getByRole('button', { name: '구독 관리' }).first().waitFor();
  await page.waitForTimeout(2000);
  // The fixture has no account, so the header shows the signed-in words of My Page.
  await page.evaluate(() => { for (const el of document.querySelectorAll('a')) if (el.textContent.trim() === '로그인·회원가입') el.textContent = '내 메뉴판'; });
  // Headless Chrome writes an empty date as mm/dd/yyyy; a Korean Chrome writes it like this.
  await page.evaluate(() => { for (const el of document.querySelectorAll('input[type=date]')) { el.type = 'text'; el.value = '연도. 월. 일.'; el.size = 9; } });
  return page;
};
const shoot = async (page, name) => { await page.evaluate(() => document.activeElement?.blur()); await page.mouse.move(5, 895); await page.waitForTimeout(500); shots.push([name, await page.screenshot({ type: 'jpeg', quality: 84 })]); };
const center = async (key, locator) => { const box = await locator.boundingBox(); taps[key] = [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)]; };

async function detail() {
  const page = await open('active'), dialog = page.getByRole('dialog');
  const button = page.getByRole('button', { name: '결제 상세' }).first();
  await center('bDetail', button); await shoot(page, 'billing-list');
  await button.click();
  const receipt = dialog.getByRole('link', { name: /영수증 보기/ });
  await receipt.waitFor(); await page.waitForTimeout(600);
  await center('bReceipt', receipt); await shoot(page, 'billing-detail');
}
async function cancel() {
  const page = await open('active'), dialog = page.getByRole('dialog');
  const button = page.getByRole('button', { name: '구독 관리' }).first();
  await center('bManage', button); await button.click();
  const schedule = dialog.getByRole('button', { name: '구독 해지 예약' });
  await schedule.waitFor(); await page.waitForTimeout(600);
  await center('bCancel', schedule); await shoot(page, 'billing-manage');
  await schedule.click();
  const confirm = dialog.getByRole('button', { name: '다음 결제일부터 해지하기' });
  await confirm.waitFor(); await page.waitForTimeout(600);
  await center('bConfirm', confirm); await shoot(page, 'billing-cancel');
}
const canceled = async () => shoot(await open('canceled'), 'billing-canceled');
const results = await Promise.allSettled([detail(), cancel(), canceled()]);
await browser.close();
// Written at the end: a file changing in public/ makes the dev server reload the open pages.
await Promise.all(shots.map(([name, data]) => writeFile(`${out}/${name}.jpg`, data)));
console.log(JSON.stringify(taps));
for (const result of results) if (result.status === 'rejected') { console.error(result.reason); process.exitCode = 1; }
