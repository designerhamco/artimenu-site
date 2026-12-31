import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import sharp from "sharp";

const source = readFileSync("components/renewal/home/HomeMenuFeatures.tsx", "utf8");

test("메인 기능 카드의 확대 그림은 미리 자른 그림이고 불러오기 전에도 크기를 안다", async () => {
  // A picture slid inside a clipped box is 0px tall until it loads, so Safari never loads it (white boxes on iPhone, 2026-12-31).
  assert.match(source, /className=\{styles\.crop\}[^>]*width=\{360\} height=\{height\}/);
  assert.doesNotMatch(readFileSync("components/renewal/home/home.module.css", "utf8"), /\.crop img/);
  const crops = [...source.matchAll(/<Crop file="phone-(\w+)" height=\{(\d+)\}/g), ...source.matchAll(/\["phone-(\w+)", "[^"]+", (\d+)\]/g)];
  assert.equal(crops.length, 7);
  for (const [, name, height] of crops) {
    const file = `public/assets/home-v1/crop-${name}.webp`;
    assert.ok(existsSync(file), file);
    const size = await sharp(file).metadata();
    assert.ok(Math.abs(size.width! / size.height! - 360 / Number(height)) < 0.02, `${file} ratio`);
  }
});
