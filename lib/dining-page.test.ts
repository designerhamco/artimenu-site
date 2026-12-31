import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { pasteScene } from "./basic-page";
import { courseTotal, DINING_COURSE, DINING_COVERS, DINING_LOOKS, DINING_PAGES, DINING_PASTED, DINING_POURS, DINING_PRICE_SETS, nextDiningPage, POUR_SCENE } from "./dining-page";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("every picture the 다이닝 page names exists", () => {
  const features = read("components/renewal/dining/DiningFeatures.tsx");
  const files = [
    ...["hero", "other-basic"], ...DINING_PAGES.flatMap(page => [`tablet-${page}`, `phone-${page}`]), ...DINING_COVERS.flatMap((_, index) => [`cover-${index}`, `cover-phone-${index}`]),
    ...[...features.matchAll(/\bdining\("([a-z0-9-]+)"\)/g)].map(match => match[1]),
  ].map(name => `/assets/dining-v1/${name}.webp`);
  for (const file of [...files, ...DINING_LOOKS]) assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), file);
  assert.equal(new Set(DINING_LOOKS).size, 6);
});

test("the menu turns page by page, shows the cover again and starts over", () => {
  const seen = [0];
  for (let turn = 0; turn < 5; turn++) seen.push(nextDiningPage(seen.at(-1)!));
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 0]);
});

test("example prices add up and stay inside what a 다이닝 menu can hold", () => {
  assert.deepEqual([0, 1, 2].map(courseTotal), [185000, 305000, 305000]);
  assert.equal(DINING_COURSE.options.length, 2);
  for (const set of DINING_PRICE_SETS) {
    assert.ok(set.options.length <= 3, set.title);
    for (const [name, values] of set.rows) assert.equal(values.length, set.options.length, name);
  }
  assert.equal(DINING_POURS[Number(POUR_SCENE.at(-1)!.k)][1], 165000);
  assert.equal(pasteScene(DINING_PASTED).at(-1)!.k, "done");
});

test("the page has no start button and takes its price from the pricebook", () => {
  const page = read("components/renewal/dining/DiningPage.tsx");
  assert.doesNotMatch(page, /시작|\/templates|6,900|8,900/);
  assert.match(page, /menuPlanPricebook\.dining/);
});

test("service pages win over the shared page's rules in any stylesheet order", () => {
  // Coming from the home page, basic.module.css may load last; a rule of equal weight would then lose.
  const css = (path: string) => readFileSync(new URL(`../components/renewal/${path}.module.css`, import.meta.url), "utf8");
  assert.match(css("dining/dining"), /^\.stage\.stage > img \{/m);
  assert.match(css("dining/dining"), /^\.screens \.screen \.pages img \{/m);
  for (const name of ["browser", "item", "switch", "swatches", "number"]) assert.match(css("display/display"), new RegExp(`^\\.${name}\\.${name} \\{`, "m"));
  assert.match(css("display/display"), /\.browser\.browser,\.item\.item\) \{ left:-206px/);
  for (const rule of ["free.free", "page .sounds p", "page .lines p", "page .best p"]) assert.ok(css("operations/operations").includes(`.${rule} {`), rule);
});
