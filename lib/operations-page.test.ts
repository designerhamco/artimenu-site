import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { CARD_PAYMENT_PROVIDERS } from "./card-terminal-setup";
import { CARD_READER_READY, DAY_STEPS, dayClock, FIXED_SCENE, HERO_SCENE, HERO_SCREENS, INCLUDED_SCENE, MINE_SCENE, OPERATIONS_ASSETS, OPERATIONS_INCLUDED, SPLIT_SCENE, STAFF_LINES, STAFF_SCENE, TABLE_SCENE } from "./operations-page";
import { serviceTierPricebook } from "./service-tiers";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("every screen of the first picture exists for both devices and is shown once a round", () => {
  for (const name of HERO_SCREENS) for (const device of ["tablet", "phone"]) assert.ok(existsSync(new URL(`../public${OPERATIONS_ASSETS}${device}-${name}.webp`, import.meta.url)), `${device}-${name}`);
  assert.deepEqual(HERO_SCENE.map(step => step.k).sort(), [...HERO_SCREENS].sort());
});

test("the clock shows the exact time at each stop and only moves forward", () => {
  assert.deepEqual(DAY_STEPS.map((_, index) => dayClock(index)), ["오전 9:00", "오전 9:30", "오후 12:10", "오후 12:24", "오후 12:31", "오후 1:05", "오후 10:00"]);
  assert.equal(dayClock(1.5), "오전 10:50");
  assert.equal(dayClock(-1), "오전 9:00");
  assert.equal(dayClock(9), "오후 10:00");
});

test("scenes rest on their finished picture", () => {
  assert.deepEqual([FIXED_SCENE, SPLIT_SCENE, MINE_SCENE, INCLUDED_SCENE].map(scene => scene.at(-1)!.typed), [7, 4, 3, OPERATIONS_INCLUDED.length]);
  assert.equal(TABLE_SCENE.at(-1)!.typed, 8);
  assert.equal(new Set(STAFF_SCENE.map(step => step.typed)).size, STAFF_LINES.length);
});

test("prices come from the pricebook and the added amount is the same for both menus", () => {
  const page = read("components/renewal/operations/OperationsPage.tsx");
  assert.doesNotMatch(page, /9,900|14,800|20,800|15원|시작하기|\/templates/);
  const added = (service: "basic" | "dining") => serviceTierPricebook[service].operations.openMember - serviceTierPricebook[service].menu.openMember;
  assert.equal(added("basic"), added("dining"));
});

test("the page says the card reader is being prepared until a payment company is connected", () => {
  assert.equal(CARD_READER_READY, CARD_PAYMENT_PROVIDERS.some(provider => provider.state === "ready"));
  assert.match(read("components/renewal/operations/OperationsPage.tsx"), /CARD_READER_READY \? null : [^}]*카드 리더기 바로 결제는 준비하고 있어요/);
});

test("the day shows one restaurant: the same order number and amount all the way", () => {
  const day = read("components/renewal/operations/DayFlow.tsx");
  assert.equal(day.match(/58,000원<\/b>/g)?.length, 2);
  assert.ok(day.match(/1063/g)!.length >= 3);
  assert.doesNotMatch(day, /라떼|아메리카노/);
});
