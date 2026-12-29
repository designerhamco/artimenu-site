import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { ADDRESS_SCENE, DISPLAY_ADDRESS, DISPLAY_ASSETS, DISPLAY_COLORS, DISPLAY_LAYOUTS, DISPLAY_LOOKS, DISPLAY_TV_PAGES, nextSaleLeft, SALE_LEFT, saleClock, TV_SCENE, tvPage } from "./display-page";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("every picture the 디스플레이 page names exists", () => {
  const names = ["promo.mp4", "promo.webp", "board.webp", ...[...DISPLAY_LAYOUTS.map(layout => layout.picture).filter(name => name !== "video"), ...DISPLAY_TV_PAGES, ...DISPLAY_COLORS.map(([name]) => name)].map(name => `${name}.webp`)];
  for (const file of [...names.map(name => `${DISPLAY_ASSETS}${name}`), ...DISPLAY_LOOKS, "/assets/dining-v1/other-basic.webp", "/assets/basic-v1/other-dining.webp"]) assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), file);
  assert.equal(new Set(DISPLAY_LOOKS).size, 6);
});

test("each TV is moved on to its own page and all three stay on it", () => {
  const seen = TV_SCENE.map(step => { const [tv, page] = step.k.split("-").map(Number); return [0, 1, 2].map(index => tvPage(index, tv, page)).join(""); });
  assert.deepEqual([...new Set(seen)], ["000", "010", "011", "012"]);
  assert.equal(seen.at(-1), "012");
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
