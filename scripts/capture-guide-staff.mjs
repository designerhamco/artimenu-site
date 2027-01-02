/**
 * 이용가이드 '직원 초대하기'(AmStaffScene) · '직원 권한 정하기'(AmStaffPermissionScene)의 사진: 시험용 직원 관리(/__qa/staff)에서 창을 실제로 열고 채워 가며 찍는다.
 * 본인 확인은 가짜 응답을 쓰고, 초대는 보내지 않는다. 화면이 바뀌면 다시 찍고, 출력된 좌표를 AmShopSetupScene의 TAPS에 적는다.
 * Usage: GUIDE_BASE_URL=http://127.0.0.1:3000 [GUIDE_ONLY=permission] node scripts/capture-guide-staff.mjs [outDir]
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const base = process.env.GUIDE_BASE_URL || 'http://127.0.0.1:3000';
const out = process.argv[2] || 'public/guides/shop';
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const shots = [], taps = {};
const HIDE = 'nextjs-portal, [data-sonner-toaster], [data-promo-band], .am-promo { display: none !important; }';
const open = async (view, options) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, locale: 'ko-KR', reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  let verified = false;
  await page.route('**/api/account/step-up**', route => {
    const url = route.request().url(), now = Date.now();
    if (url.includes('/send')) return route.fulfill({ json: { ok: true, expiresAt: now + 600000, resendAt: now + 60000 } });
    if (url.includes('/verify')) { verified = true; return route.fulfill({ json: { ok: true } }); }
    return route.fulfill({ json: { ok: true, verified, email: 'owner@example.com', totpEnabled: false } });
  });
  await page.goto(`${base}/__qa/staff?view=${view}`, { waitUntil: 'load', timeout: 120000 });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: HIDE });
  await page.getByText(view === 'mail' ? '초대 확인하기' : view === 'review' ? '직원 초대 확인' : '대기 중인 초대').first().waitFor();
  await page.waitForTimeout(2000);
  // The fixture has no account, so the header shows the signed-in words of My Page.
  await page.evaluate(() => { for (const el of document.querySelectorAll('a')) if (el.textContent.trim() === '로그인·회원가입') el.textContent = '내 메뉴판'; });
  return page;
};
const shoot = async (page, name) => { await page.mouse.move(5, 895); await page.waitForTimeout(400); shots.push([name, await page.screenshot({ type: 'jpeg', quality: 84 })]); };
const center = async (key, locator) => { const box = await locator.boundingBox(); taps[key] = [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)]; };

async function invite() {
  const page = await open('empty'), dialog = page.getByRole('dialog');
  const button = page.getByRole('button', { name: '직원 초대', exact: true });
  await center('sInvite', button); await shoot(page, 'staff-empty');
  await button.click();
  const code = dialog.getByRole('textbox').first();
  await code.waitFor(); await page.waitForTimeout(600);
  await center('sCode', code); await shoot(page, 'staff-code');
  await code.click(); await page.keyboard.type('48271'); await shoot(page, 'staff-code-typed');
  await page.keyboard.type('6');
  const email = dialog.getByLabel('직원 이메일');
  await email.waitFor(); await page.waitForTimeout(600);
  await center('sEmail', email); await shoot(page, 'staff-form');
  await email.fill('minji@example.com'); await dialog.getByLabel('별명').fill('홀 민지');
  await page.evaluate(() => document.activeElement?.blur()); await shoot(page, 'staff-typed');
  const role = dialog.getByRole('button', { name: /^홀 직원/ });
  await center('sRole', role); await role.click(); await page.evaluate(() => document.activeElement?.blur()); await shoot(page, 'staff-role');
  await center('sSend', dialog.getByRole('button', { name: '초대 이메일 보내기' }));
}
async function permission() {
  const page = await open('joined'), dialog = page.getByRole('dialog');
  const button = page.getByRole('button', { name: '권한 설정' });
  await center('pOpen', button);
  await button.click();
  await dialog.getByRole('textbox').first().click(); await page.keyboard.type('482716');
  const fold = dialog.locator('summary');
  await fold.waitFor(); await page.waitForTimeout(600);
  await center('pFold', fold); await shoot(page, 'staff-perm');
  await fold.click(); await page.evaluate(() => document.activeElement?.blur()); await shoot(page, 'staff-perm-fold');
  const sales = dialog.getByRole('checkbox', { name: /^매출 보기/ });
  await center('pSales', sales); await sales.check(); await page.evaluate(() => document.activeElement?.blur()); await shoot(page, 'staff-perm-sales');
  await center('pSave', dialog.getByRole('button', { name: '권한 저장' }));
}
const list = async view => shoot(await open(view), `staff-${view}`);
async function phone(view) {
  const page = await open(view, { viewport: { width: 310, height: 620 }, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true });
  const target = view === 'mail' ? page.getByRole('link', { name: '초대 확인하기' }) : page.getByRole('button', { name: '직원 초대 수락하기' });
  await center(view === 'mail' ? 'phone mail' : 'phone review', target);
  await shoot(page, `staff-${view}`);
}
const results = await Promise.allSettled(process.env.GUIDE_ONLY === 'permission' ? [permission(), list('adjusted')] : [invite(), permission(), list('sent'), list('joined'), list('adjusted'), phone('mail'), phone('review')]);
await browser.close();
// Written at the end: a file changing in public/ makes the dev server reload the open pages.
await Promise.all(shots.map(([name, data]) => writeFile(`${out}/${name}.jpg`, data)));
console.log(JSON.stringify(taps));
for (const result of results) if (result.status === 'rejected') { console.error(result.reason); process.exitCode = 1; }
