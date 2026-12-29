import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { BASIC_LOOKS, BASIC_PASTED, BASIC_PLACES, CALL_SCENE, lookPlace, ORDER_SCENE, orderTotal, pasteScene, PHOTO_SCENE, QR_SCENE } from "./basic-page";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("every picture the 베이직 page names exists", () => {
  const features = read("components/renewal/basic/BasicFeatures.tsx");
  const files = [
    ...BASIC_PLACES.map(place => `basic-v1/${place.file}`), ...BASIC_LOOKS.map(name => `basic-v1/look-${name}`),
    ...[1, 2, 3].flatMap(n => [`basic-v1/hero-${n}`, `home-v1/cover-${n}`]), "basic-v1/other-dining", "basic-v1/other-display",
    ...[...features.matchAll(/\b(basic|home)\("([a-z0-9-]+)"\)/g)].map(match => `${match[1]}-v1/${match[2]}`),
  ];
  for (const file of files) assert.ok(existsSync(new URL(`../public/assets/${file}.webp`, import.meta.url)), file);
});

test("the design phones keep one in front and one on each side", () => {
  for (let turns = 0; turns < 12; turns++) assert.deepEqual(BASIC_LOOKS.map((_, index) => lookPlace(index, turns)).sort(), [0, 1, 2, 3, 4, 5]);
  assert.equal(lookPlace(1, 1), 0);
  assert.equal(lookPlace(0, 1), 5);
});

test("scenes rest on their finished picture, which is all people without motion see", () => {
  for (const scene of [pasteScene(BASIC_PASTED), QR_SCENE, PHOTO_SCENE, CALL_SCENE]) assert.equal(scene.at(-1)!.k, "done");
  assert.equal(pasteScene(BASIC_PASTED).filter(step => step.k === "type").at(-1)!.typed, BASIC_PASTED.length);
  assert.deepEqual([0, 1, 2].map(orderTotal), [3500, 4000, 5000]);
  assert.equal(orderTotal(Number(ORDER_SCENE.at(-1)!.k)), 5000);
});

test("the page has no start button and takes its price from the pricebook", () => {
  const page = read("components/renewal/basic/BasicPage.tsx");
  assert.doesNotMatch(page, /시작|\/templates|4,900|5,900/);
  assert.match(page, /menuPlanPricebook\.basic/);
});
