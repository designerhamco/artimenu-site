/**
 * 이용가이드 '위젯 넣기 · 광고 띄우기' 장면의 사진: 광고로 쓸 그림 두 장을 만들고, 그 그림을 올린 손님 화면(템플릿 미리보기의 광고 창)과
 * 위젯을 끼운 손님 화면(/__qa/guide-widget)을 찍는다. 마지막에 찍히는 닫기 버튼 좌표를 AmNoticeScene에 적는다.
 * Usage: GUIDE_BASE_URL=http://127.0.0.1:3000 node scripts/capture-guide-notice.mjs [outDir]
 */
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

const base = process.env.GUIDE_BASE_URL || 'http://127.0.0.1:3000';
const out = process.argv[2] || 'public/guides/editor';
const ADS = {
  basic: { template: 'cafe_design_a', photo: '/menu-templates/cafe_design_a/black-sesame-featured.jpg', top: '새로 나왔어요', title: '흑임자 크림 라떼', size: [390, 780], device: 'mobile' },
  dining: { template: 'dining_maison_hazel_a', photo: '/menu-templates/dining_maison_hazel_a/items/duck-breast.webp', ground: '#4a1c26', top: '이번 달 셰프 추천', title: '오리 가슴살 구이', size: [1024, 640], device: 'tablet' },
};
const browser = await chromium.launch();
const shots = [], spots = {};
const open = async (path, [width, height], prepare) => {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: width < 500 ? 2 : 1.5, locale: 'ko-KR', reducedMotion: 'reduce', ...(width < 500 ? { isMobile: true, hasTouch: true } : {}) });
  const page = await context.newPage();
  await prepare?.(page);
  await page.goto(`${base}${path}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  await page.waitForTimeout(5000);
  await page.evaluate(() => document.fonts.ready);
  return page;
};
const shoot = async (page, name) => shots.push([name, await page.screenshot({ type: 'jpeg', quality: 84 })]);

const ad = async (plan, { template, photo, ground, top, title, size, device }) => {
  const poster = await open('/guides', [480, 600]);
  await poster.evaluate(({ photo, ground, top, title }) => {
    document.body.innerHTML = `<div style="position:fixed;inset:0;z-index:99999;background:${ground ?? '#000'} url(${photo}) 50% 100%/${ground ? '100% auto' : 'cover'} no-repeat;color:#fff;text-align:center;font-family:var(--font-family-site-ui)"><div style="position:absolute;inset:0;background:linear-gradient(${ground ? `${ground} 30%,transparent 42%` : 'rgb(0 0 0/55%),transparent 45%'})"></div><div style="position:absolute;top:46px;left:0;right:0"><p style="margin:0;font-size:22px;line-height:1.4">${top}</p><p style="margin:6px 0 0;font-size:46px;font-weight:700;line-height:1.3;letter-spacing:-.02em">${title}</p></div></div>`;
  }, { photo, ground, top, title });
  await poster.waitForTimeout(1500);
  const image = await poster.screenshot({ type: 'jpeg', quality: 86 });
  shots.push([`ad-${plan}`, image]);
  const view = `/templates/${template}/preview?device=${device}&view=actual&embedded=1&timeSalesPreview=off&popupPreview=`;
  await shoot(await open(`${view}off`, size), `ad-${plan}-off`);
  // One registered picture: the sample's three become this one, without the arrows and dots that appear from two.
  const page = await open(`${view}on`, size, page => page.route('**/placeholders/starter/default-popup-*', route => route.fulfill({ contentType: 'image/jpeg', body: image })));
  await page.addStyleTag({ content: '[data-popup-prev], [data-popup-next], [data-popup-dots] { display: none !important; }' });
  const box = await page.getByRole('dialog').getByRole('button', { name: '닫기' }).boundingBox();
  spots[plan] = [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
  await shoot(page, `ad-${plan}-on`);
};
const widget = async shown => {
  const page = await open(`/__qa/guide-widget?widget=${shown ? 1 : 0}`, [390, 780]);
  await page.evaluate(() => { const heading = [...document.querySelectorAll('h2, h3')].find(el => el.textContent.includes('MATCHA SIGNATURE') && el.getBoundingClientRect().height); window.scrollTo(0, scrollY + heading.getBoundingClientRect().top + 120); });
  await page.waitForTimeout(700);
  await shoot(page, `widget-${shown ? 'on' : 'off'}`);
};
await Promise.all([...Object.entries(ADS).map(([plan, options]) => ad(plan, options)), widget(true), widget(false)]);
await browser.close();
// Written at the end: a file changing in public/ makes the dev server reload the open pages.
await Promise.all(shots.map(([name, data]) => writeFile(`${out}/${name}.jpg`, data)));
console.log(JSON.stringify(spots));
