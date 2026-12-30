import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { ADDRESS_SCENE, DISPLAY_ADDRESS, DISPLAY_ASSETS, DISPLAY_COLORS, DISPLAY_KINDS, DISPLAY_LOOKS, DISPLAY_PAGES, nextSaleLeft, PAGES_SCENE, SALE_LEFT, saleClock, VIDEO_SCENE } from "./display-page";
import { MENU_LIMITS } from "./menu-limits";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("every picture the 디스플레이 page names exists", () => {
  const names = ["promo.mp4", "promo.webp", "board.webp", ...[...DISPLAY_KINDS.map(([, picture]) => picture).filter(name => name !== "video"), ...DISPLAY_PAGES, ...DISPLAY_COLORS.map(([name]) => name)].map(name => `${name}.webp`)];
  for (const file of [...names.map(name => `${DISPLAY_ASSETS}${name}`), ...DISPLAY_LOOKS, "/assets/dining-v1/other-basic.webp", "/assets/basic-v1/other-dining.webp"]) assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), file);
  assert.equal(new Set(DISPLAY_LOOKS).size, 6);
});

test("the pages on the wall are as many as one menu can hold, each different", () => {
  assert.equal(DISPLAY_PAGES.length, MENU_LIMITS.maxPagesPerSite);
  assert.equal(new Set(DISPLAY_PAGES).size, DISPLAY_PAGES.length);
  assert.equal(PAGES_SCENE.at(-1)!.k, String(DISPLAY_PAGES.length));
  assert.match(read("components/renewal/display/DisplayStrengths.tsx"), new RegExp(`TV ${MENU_LIMITS.maxPagesPerSite}대까지[\\s\\S]*${MENU_LIMITS.maxPagesPerSite}페이지까지`));
  assert.equal(VIDEO_SCENE.at(-1)!.k, "video");
});

test("the address is typed out and the sale clock starts over", () => {
  assert.equal(ADDRESS_SCENE.at(-1)!.k, "done");
  assert.equal(ADDRESS_SCENE.at(-2)!.typed, DISPLAY_ADDRESS.length);
  assert.equal(saleClock(SALE_LEFT), "00:59:53");
  assert.equal(nextSaleLeft(SALE_LEFT), SALE_LEFT - 1);
  assert.equal(nextSaleLeft(3500), SALE_LEFT);
});

test("the page has no start button and takes its price from the pricebook", () => {
  const page = read("components/renewal/display/DisplayPage.tsx");
  assert.doesNotMatch(page, /시작|\/templates|10,900|12,900|TV를 여러 대/);
  assert.match(page, /displayPricing\.earlyBirdMonthly/);
});
