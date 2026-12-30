import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { heldPosition, HOME_ASSETS, HOME_SERVICES, LOOK_STEPS, lookValuesAt, pinnedPosition, TURN_DEVICES, TURN_FRAMES, TURN_PHONE_STEP, turnFrame, WALL_TEMPLATES } from "./home-story";

const asset = (name: string) => existsSync(new URL(`../public${HOME_ASSETS}${name}.webp`, import.meta.url));

test("pinned sections turn scroll into steps, both ways, whatever the zoom", () => {
  const at = (scrolled: number, zoom = 1) => pinnedPosition(-scrolled * zoom, 2820 * zoom, 900 * zoom, 4);
  assert.deepEqual([-100, 0, 640, 1280, 1920, 5000].map(y => at(y)), [0, 0, 1, 2, 3, 3]);
  assert.equal(at(640, .8), 1);
  assert.equal(pinnedPosition(-10, 900, 900, 4), 0);
  assert.deepEqual([0, .1, .5, .9, 1].map(p => heldPosition(p, .14)), [0, 0, .5, 1, 1]);
  assert.deepEqual([0, 1, 2, 3].map(turnFrame), [0, 24, 48, 72]);
});

test("every picture the home story names exists", () => {
  for (let i = 0; i < TURN_FRAMES; i++) assert.ok(asset(`turn/${String(i).padStart(2, "0")}`), `turn ${i}`);
  for (let i = 0; i < TURN_DEVICES; i++) assert.ok(asset(`turn/rest-${i}`));
  assert.equal((TURN_FRAMES - 1) % TURN_PHONE_STEP, 0);
  for (let i = 0; i <= (TURN_FRAMES - 1) / TURN_PHONE_STEP; i++) assert.ok(asset(`phone/turn/${String(i).padStart(2, "0")}`), `phone turn ${i}`);
  for (const file of [...Array.from({ length: TURN_DEVICES }, (_, i) => `turn/rest-${i}`), ...LOOK_STEPS.map((_, i) => `look-${String(i).padStart(2, "0")}`), ...WALL_TEMPLATES.map(([name]) => `wall-${name}`)]) assert.ok(asset(`phone/${file}`), `phone ${file}`);
  for (const { id } of HOME_SERVICES) for (const n of [1, 2, 3]) assert.ok(asset(`service-${id}-${n}`));
  for (const [file] of WALL_TEMPLATES) assert.ok(asset(`wall-${file}`));
  LOOK_STEPS.forEach((_, index) => assert.ok(asset(`look-${String(index).padStart(2, "0")}`)));
});

test("view options change one thing at a time and keep the earlier changes", () => {
  LOOK_STEPS.slice(1).forEach((step, index) => {
    const before = lookValuesAt(index), after = lookValuesAt(index + 1);
    const changed = (Object.keys(after) as (keyof typeof after)[]).filter(key => before[key] !== after[key]);
    assert.deepEqual(changed, [step.key]);
  });
});

test("the home page shows no prices and stays still for reduced motion", () => {
  const files = ["HomeStory", "HomeDeviceTurn", "HomeTemplateWall", "HomeLookOptions", "HomeMenuFeatures"].map(name => readFileSync(new URL(`../components/renewal/home/${name}.tsx`, import.meta.url), "utf8")).join("\n");
  assert.doesNotMatch(files, /[0-9],[0-9]{3}원|국내 유일/);
  const css = readFileSync(new URL("../components/renewal/home/home.module.css", import.meta.url), "utf8");
  assert.match(css, /@media \(prefers-reduced-motion:reduce\) \{\s*\.story \*[^}]*animation:none !important/);
});
