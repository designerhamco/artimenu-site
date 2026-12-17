// Recapture the hero menu states at 2x pixel density from the public catalog previews.
// Usage: BASE=https://<public site> OUT=/path/to/captures [ONLY=counter,dining,phone] node scripts/capture-hero-stills.mjs
// Then: node scripts/build-hero-mobile-stills.mjs /path/to/captures
// The previews are previewOnly (heroDemo=1): no real order or call is sent.
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const base = process.env.BASE;
const out = process.env.OUT.replace(/\/$/, '') + '/';
const only = process.env.ONLY?.split(',');
await mkdir(out, { recursive: true });
const preview = (template, device, extra = '') => `${base}/templates/${template}/preview?view=actual&embedded=1&heroDemo=1&device=${device}${extra}`;
const browser = await chromium.launch();
const wait = ms => new Promise(r => setTimeout(r, ms));
async function open(url, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
  page.on('pageerror', e => console.error('pageerror', e.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: '*{caret-color:transparent!important} :focus-visible{outline:none!important;box-shadow:none!important}' });
  await wait(1500);
  return page;
}
const press = (page, selector) => page.evaluate(selector => { const b = document.querySelector(selector); b?.click(); return !!b; }, selector).then(ok => { if (!ok) throw new Error('missing ' + selector); });
const rect = (page, find) => page.evaluate(find => { const e = new Function('return ' + find)(); const q = e?.getBoundingClientRect(); return q && [q.x, q.y, q.width, q.height].map(v => Math.round(v * 10) / 10); }, find);
const shot = (page, name, opts = {}) => page.screenshot({ path: out + name + '.png', animations: 'disabled', ...opts }).then(() => console.log('saved', name));
const slide = (page, n) => page.evaluate(n => { const b = document.querySelector(`[aria-label="${n}번째 대표 슬라이드 보기"]`); b?.click(); b?.dispatchEvent(new FocusEvent('focusin', { bubbles: true })); return !!b; }, n);
const lastItem = 'document.querySelectorAll(\'button[aria-label$=" 담기"]\') && [...document.querySelectorAll(\'button[aria-label$=" 담기"]\')].filter(i => i.getBoundingClientRect().width > 0).at(-1)';
const button = text => `[...document.querySelectorAll('button')].find(i => i.textContent${text.startsWith('=') ? ` === '${text.slice(1)}'` : `?.includes('${text}')`})`;

if (!only || only.includes('counter')) {
  const page = await open(preview('cafe_real_matcha_a', 'tablet'), 1280, 800);
  for (const n of [1, 2, 3]) { await slide(page, n); await wait(1500); await shot(page, 'counter-' + n); }
  await slide(page, 1); await wait(1500);
  console.log('counter menu', await page.evaluate(() => { const s = document.querySelector('[data-native-menu], [data-scroll-menu]'); const q = s.getBoundingClientRect(); s.scrollTo({ top: s.scrollHeight, behavior: 'instant' }); return { left: q.left, top: q.top, width: q.width, height: s.clientHeight, contentHeight: s.scrollHeight, scrollTop: s.scrollTop }; }));
  await wait(800); await shot(page, 'counter-bottom');
  await page.evaluate(() => document.querySelector('[data-native-menu], [data-scroll-menu]').scrollTo({ top: 0, behavior: 'instant' }));
  await wait(500);
  console.log('sale', await page.evaluate(() => [...document.querySelectorAll('[data-cafe-a-time-sale-digital-timer]')].map(e => e.getBoundingClientRect()).filter(q => q.width > 0 && q.top < 800).map(q => [q.x, q.y, q.width, q.height])));
  await page.close();
}
if (!only || only.includes('dining')) {
  const page = await open(preview('dining_aube_table_a', 'tablet', '&callPreview=on'), 820, 512);
  await wait(1500); await shot(page, 'dining-cover');
  await press(page, '[aria-label="다음 메뉴 페이지"]'); await wait(1500); await shot(page, 'dining-page-1');
  await press(page, '[aria-label="다음 메뉴 페이지"]'); await wait(1500); await shot(page, 'dining-page-2');
  await press(page, '[aria-label="직원 호출하기"]'); await wait(1200); await shot(page, 'dining-call');
  console.log('dining dialog', await rect(page, 'document.querySelector(\'[data-smart-call-dialog]\')'));
  await page.evaluate(() => [...document.querySelectorAll('[aria-label="직원 호출 항목"] button')].find(b => b.textContent?.includes('와인 문의'))?.click()); await wait(800); await shot(page, 'dining-wine');
  await press(page, '[data-smart-call-submit]'); await wait(1500); await shot(page, 'dining-sent');
  console.log('dining sent dialog', await rect(page, 'document.querySelector(\'[data-smart-call-dialog]\')'));
  await page.close();
}
if (!only || only.includes('phone')) {
  const page = await open(preview('cafe_real_matcha_a', 'mobile', '&callPreview=off&orderPreview=on&popupPreview=off&widgetsPreview=off&prepayPreview=off'), 390, 900);
  await slide(page, 1); await wait(1200);
  await shot(page, 'phone-top');
  console.log('phone contentHeight', await page.evaluate(() => document.scrollingElement.scrollHeight));
  console.log('phone order button', await rect(page, 'document.querySelector(\'[aria-label^="주문하기, 장바구니"]\')'));
  await shot(page, 'phone-full', { fullPage: true });
  await page.evaluate(() => scrollTo({ top: 675, behavior: 'instant' })); await wait(800); await shot(page, 'phone-patch');
  await page.evaluate(() => scrollTo({ top: 1e6, behavior: 'instant' })); await wait(800);
  console.log('phone last item at bottom', await rect(page, lastItem));
  await page.evaluate(new Function(`${lastItem}.click()`)); await wait(1500); await shot(page, 'phone-item');
  console.log('phone item sheet', await rect(page, 'document.querySelector(\'[role="dialog"][aria-label$=" 담기"]\')'));
  console.log('phone add button', await rect(page, button('· 장바구니 담기')));
  await page.evaluate(new Function(`${button('· 장바구니 담기')}.click()`)); await wait(700); await shot(page, 'phone-toast');
  console.log('phone toast', await page.evaluate(() => [...document.querySelectorAll('[role="status"], [aria-live], [data-sonner-toast]')].map(e => [e.textContent.slice(0, 20), ...['x', 'y', 'width', 'height'].map(k => Math.round(e.getBoundingClientRect()[k]))]).filter(a => a[3] > 0)));
  await wait(3000);
  await press(page, '[aria-label^="주문하기, 장바구니"]'); await wait(1500); await shot(page, 'phone-cart');
  console.log('phone send button', await rect(page, button('=후불로 주문하기')));
  await page.fill('input[type="tel"]', '01000000000');
  await page.evaluate(new Function(`${button('=후불로 주문하기')}.click()`)); await wait(2500); await shot(page, 'phone-history');
  await page.close();
}
await browser.close();
