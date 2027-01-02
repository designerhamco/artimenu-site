/**
 * 이용가이드 '디자인 바꾸기 · 대표 이미지 넣기 · 외국어 메뉴판' 장면의 사진: 메뉴판 종류마다 디자인 편집 창(/__qa/design-editor)과
 * 손님 화면을 찍는다. 디자인 편집 창 속 메뉴판은 템플릿 미리보기로 바꿔 끼운다. 마지막에 찍히는 좌표를 AmDesignScene · AmLanguageScene에 적는다.
 * Usage: GUIDE_BASE_URL=http://127.0.0.1:3000 node scripts/capture-guide-design.mjs [outDir]
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const base = process.env.GUIDE_BASE_URL || 'http://127.0.0.1:3000';
const out = process.argv[2] || 'public/guides/editor';
const QUIET = '&timeSalesPreview=off';
/** The colour the scene picks, by plan. */
const PLANS = {
  basic: { template: 'cafe_design_a', label: '페이지 배경색', color: '#FFE9D6', size: [390, 780], device: 'mobile', query: '', plain: '&coverPreview=off' },
  dining: { template: 'dining_maison_hazel_a', label: '본문 페이지 배경색', color: '#E3EADF', english: 'EN', size: [1024, 640], device: 'tablet', query: '&page=1' },
  display: { template: 'display_menu_a', label: '페이지 배경색', color: '#FFE3C9', size: [1280, 720], device: 'pc', query: '&page=2' },
};
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const shots = [], spots = {}, failed = [];
const open = async (path, viewport, options = {}) => {
  const context = await browser.newContext({ viewport: { width: viewport[0], height: viewport[1] }, deviceScaleFactor: viewport[0] < 500 ? 2 : 1.5, locale: 'ko-KR', reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  return { page, go: async () => {
    await page.goto(`${base}${path}`, { waitUntil: 'load', timeout: 120000 });
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
    await page.waitForTimeout(3500);
    await page.waitForFunction(() => document.body.innerText.trim().length > 40 || document.querySelector('iframe'));
  } };
};
const shoot = async (page, name) => shots.push([name, await page.screenshot({ type: 'jpeg', quality: 84 })]);
const spot = async (key, locator) => { const box = await locator.boundingBox(); spots[key] = [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)]; };
const phone = { isMobile: true, hasTouch: true };

const editor = (plan, { template, label, color, query }) => async () => {
  const { page, go } = await open(`/__qa/design-editor?template=${template}`, [1440, 900]);
  await page.route(url => url.pathname.includes('/mypage/menus/guide/preview'), route => {
    const asked = new URL(route.request().url()).searchParams;
    asked.delete('editDesign');
    const target = `/templates/${template}/preview?${asked}${asked.has('page') ? '' : query}${QUIET}`;
    return route.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(target)})</script>` });
  });
  await go();
  await page.waitForTimeout(2500);
  const panel = page.locator('[data-preview-options-panel]');
  if (await panel.getAttribute('data-options-open') !== 'true') await panel.locator('[data-preview-options-toggle]').click();
  await page.waitForTimeout(600);
  const swatch = page.getByRole('button', { name: `${label} 선택`, exact: true });
  await spot(`${plan}-swatch`, swatch); await shoot(page, `design-${plan}-1`);
  await swatch.click();
  const picker = page.locator('[data-preview-color-picker]');
  await picker.getByLabel(`${label} 색상값`).fill(color); await page.keyboard.press('Tab');
  await spot(`${plan}-spectrum`, picker.getByRole('slider').first());
  const apply = picker.getByRole('button', { name: '적용' });
  await spot(`${plan}-apply`, apply); await page.waitForTimeout(300); await shoot(page, `design-${plan}-2`);
  await apply.click(); await page.mouse.move(700, 890); await page.waitForTimeout(6000);
  const save = page.locator('[data-design-editor-save] button');
  await spot(`${plan}-save`, save); await shoot(page, `design-${plan}-3`);
};
const customer = (plan, { template, size, device, query }) => async (name, extra, work) => {
  const { page, go } = await open(`/templates/${template}/preview?device=${device}&view=actual&embedded=1${query}${QUIET}${extra}`, size, device === 'mobile' ? phone : {});
  await go(); await work?.(page); await shoot(page, name);
};
const jobs = Object.entries(PLANS).flatMap(([plan, options]) => {
  // 베이직 휴대폰은 대표 영역을 끄고 찍어야 메뉴 이름이 첫 화면에 보인다.
  const view = customer(plan, options), plain = options.plain ?? '';
  return [
    editor(plan, options),
    () => view(`design-${plan}-after`, `&designPreview=${encodeURIComponent(JSON.stringify({ pageBackground: options.color }))}`),
    () => view(`language-${plan}-list`, plain, async page => {
      await page.mouse.move(options.size[0] / 2, options.size[1] - 12); await page.waitForTimeout(400);
      const globe = page.getByRole('button', { name: /언어/ }).first();
      await spot(`${plan}-globe`, globe); await shoot(page, `language-${plan}-ko`);
      await globe.click(); await page.waitForTimeout(600);
      await spot(`${plan}-english`, page.getByText(options.english ?? 'English', { exact: true }).last());
    }),
    () => view(`language-${plan}-en`, `${plain}&lang=en`),
  ];
});
jobs.push(() => customer('basic', PLANS.basic)('design-basic-before', ''));
await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()().catch(error => failed.push(error)); }));
await browser.close();
// Written at the end: a file changing in public/ makes the dev server reload the open pages.
await Promise.all(shots.map(([name, data]) => writeFile(`${out}/${name}.jpg`, data)));
console.log(JSON.stringify(spots));
for (const error of failed) { console.error(error.message.slice(0, 500)); process.exitCode = 1; }
