/**
 * 이용가이드 'AI 크레딧 충전하기' · '비밀번호 바꾸기' · '2단계 인증 켜기' 장면(AmAccountScene)의 사진: 시험용 계정 화면(/__qa/account)과
 * 실제 비밀번호 재설정 화면에서 찍는다. 결제 · 메일 보내기 · 저장은 누르지 않고, 인증 앱 연결은 가짜 응답을 쓴다.
 * 화면이 바뀌면 다시 찍고, 출력된 좌표를 AmShopSetupScene의 TAPS에 적는다.
 * Usage: GUIDE_BASE_URL=http://127.0.0.1:3000 node scripts/capture-guide-account.mjs [outDir]
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import QRCode from 'qrcode';

const base = process.env.GUIDE_BASE_URL || 'http://127.0.0.1:3000';
const out = process.argv[2] || 'public/guides/shop';
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const shots = [], taps = {};
// The picture only looks like the real code: it opens the site, and the key is a published example.
const qrCode = await QRCode.toDataURL('https://artimenu.kr', { margin: 1, width: 400 });
const open = async (path, options) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, locale: 'ko-KR', reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  await page.route('**/api/account/**', route => route.fulfill({ json: route.request().url().includes('/enroll') ? { ok: true, factorId: 'guide', qrCode, secret: 'JBSWY3DPEHPK3PXP' } : { ok: true, verified: true } }));
  await page.route('**/challenges.cloudflare.com/**', route => route.abort());
  await page.goto(base + path, { waitUntil: 'load', timeout: 120000 });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: 'nextjs-portal, [data-sonner-toaster], [data-promo-band], .am-promo, .site-button-ai, footer { display: none !important; }' });
  await page.waitForTimeout(2500);
  // The fixture has no account, so the header shows the signed-in words of My Page.
  if (path.includes('__qa')) await page.evaluate(() => { for (const el of document.querySelectorAll('a')) if (el.textContent.trim() === '로그인·회원가입') el.textContent = '내 메뉴판'; });
  return page;
};
const qa = (view, options) => open(`/__qa/account?view=${view}`, options);
const PHONE = { viewport: { width: 310, height: 620 }, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true };
const shoot = async (page, name) => { await page.evaluate(() => document.activeElement?.blur()); await page.mouse.move(2, 2); await page.waitForTimeout(500); shots.push([name, await page.screenshot({ type: 'jpeg', quality: 84 })]); };
const center = async (key, locator) => { const box = await locator.boundingBox(); taps[key] = [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)]; };

async function credits() {
  const page = await qa('credits'), dialog = page.getByRole('dialog');
  const charge = page.getByRole('button', { name: 'AI 크레딧 충전하기' });
  await center('aCharge', charge); await shoot(page, 'credit-before');
  await charge.click();
  const agree = dialog.getByRole('checkbox');
  await agree.waitFor(); await page.waitForTimeout(600);
  await center('aPack', dialog.getByRole('button', { name: /AI 크레딧 30개/ })); await center('aAgree', agree);
  await shoot(page, 'credit-packs');
  await agree.check(); await center('aPay', dialog.getByRole('button', { name: '3,900원 결제하기' })); await shoot(page, 'credit-agreed');
}
async function account() {
  const page = await qa('info'), dialog = page.getByRole('dialog');
  await center('wReset', page.getByRole('link', { name: '비밀번호 재설정' }));
  const on = page.getByRole('button', { name: '켜기', exact: true });
  await center('mOn', on); await shoot(page, 'account-info');
  await on.click();
  const code = dialog.getByRole('textbox');
  await code.waitFor(); await page.waitForTimeout(600);
  await center('mCode', code); await shoot(page, 'account-mfa');
  await code.click(); await page.keyboard.type('48271'); await shoot(page, 'account-mfa-typed');
}
async function forgot() {
  const page = await open('/forgot-password');
  const email = page.getByLabel('이메일 주소');
  await center('wEmail', email); await shoot(page, 'password-email');
  await email.fill('owner@example.com'); await center('wSend', page.getByRole('button', { name: '재설정 메일 보내기' })); await shoot(page, 'password-typed');
}
const phone = async (path, name, prepare) => { const page = await open(path, PHONE); await prepare?.(page); await shoot(page, name); };
const results = await Promise.allSettled([
  credits(), account(), forgot(),
  (async () => shoot(await qa('charged'), 'credit-after'))(),
  (async () => shoot(await qa('two-factor'), 'account-mfa-on'))(),
  (async () => shoot(await open('/forgot-password?message=sent'), 'password-sent'))(),
  phone('/__qa/account?view=mail', 'password-mail'), phone('/__qa/account?view=authenticator', 'authenticator'),
  phone('/auth/recovery?token_hash=example&type=recovery', 'password-continue'),
  phone('/__qa/account?view=reset', 'password-new', async page => { for (const field of await page.locator('input[type=password]').all()) await field.fill('example1234'); }),
]);
await browser.close();
// Written at the end: a file changing in public/ makes the dev server reload the open pages.
await Promise.all(shots.map(([name, data]) => writeFile(`${out}/${name}.jpg`, data)));
console.log(JSON.stringify(taps));
for (const result of results) if (result.status === 'rejected') { console.error(result.reason); process.exitCode = 1; }
