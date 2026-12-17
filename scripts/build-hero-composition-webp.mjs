/** Flatten each hero composition SVG (photo + edge blur + masks) into one WebP, as the browser draws it.
 * 2026-12-17: the page shows the WebP; the SVG stays as the editable source (build-hero-surroundings.mjs).
 * Usage: node scripts/build-hero-composition-webp.mjs */
import { chromium } from '@playwright/test';
import { readdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';
const dir = 'public/assets/hero-cafe-v8';
const width = 4608, height = 1536;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
for (const file of (await readdir(dir)).filter(name => name.endsWith('-composition.svg'))) {
  const svg = await readFile(`${dir}/${file}`, 'utf8');
  await page.setContent(`<style>html,body{margin:0;background:transparent}img{display:block;width:${width}px;height:${height}px}</style><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">`);
  await page.locator('img').evaluate(image => image.decode());
  const png = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width, height } });
  const target = `${dir}/${file.replace(/\.svg$/, '.webp')}`;
  const info = await sharp(png).webp({ quality: 90, alphaQuality: 90, effort: 6, smartSubsample: true }).toFile(target);
  console.log(target, Math.round(info.size / 1024) + 'KB');
}
await browser.close();
