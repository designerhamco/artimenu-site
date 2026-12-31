import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(path, "utf8");

test("휴대폰 첫 화면은 장면을 두 개까지만 들고, 지나가면 모두 내린다", () => {
  const hero = read("components/marketing/HomeHeroMotion.tsx");
  assert.match(hero, /held=\(index:number\)=>!light\|\|\(!far&&\(index===chapter\|\|index===\(settled===chapter\?chapter\+1:settled\)\)\)/);
  assert.match(hero, /\|\| !held\(index\)\) return null/);
  assert.match(hero, /shrink=flat\?2:1/);
  assert.doesNotMatch(hero, /new Image\(\)[^\n]*decode\(/);
  assert.doesNotMatch(read("components/marketing/HomeHeroMotion.module.css"), /\.composition \{[^}]*mask-image/);
});

test("메인 아래 섹션의 반복 움직임은 화면 근처에서만 돈다", () => {
  assert.match(read("components/renewal/home/HomeStory.tsx"), /<HomeNear \/>/);
  assert.match(read("components/renewal/home/home.module.css"), /\[data-near="false"\] \*[^}]*animation:none !important/);
});
