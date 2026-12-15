import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

import { DISPLAY_VIDEO_LARGE_VARIANTS, getDisplayVideoSource } from "./display-video-variants";

const saved = "/menu-templates/display_menu_a/summer-blue-dessert-promo.mp4";

test("FHD나 크기를 모르는 화면은 저장된 1080p 주소를, 4K 화면만 큰 파일을 튼다", () => {
  assert.equal(getDisplayVideoSource(saved, 1920), saved);
  assert.equal(getDisplayVideoSource(saved, null), saved);
  assert.equal(getDisplayVideoSource(saved, Number.NaN), saved);
  assert.equal(getDisplayVideoSource(saved, 2560), DISPLAY_VIDEO_LARGE_VARIANTS[saved]);
  assert.equal(getDisplayVideoSource(saved, 3840), DISPLAY_VIDEO_LARGE_VARIANTS[saved]);
  assert.equal(getDisplayVideoSource("https://example.com/owner.mp4", 3840), "https://example.com/owner.mp4");
});

test("두 벌 파일이 모두 있고, 저장된 주소의 파일은 1920×1080 H.264다", () => {
  for (const [small, large] of Object.entries(DISPLAY_VIDEO_LARGE_VARIANTS)) {
    assert.ok(existsSync(`public${small}`), small);
    assert.ok(existsSync(`public${large}`), large);
    const file = readFileSync(`public${small}`);
    const entry = file.indexOf("avc1", 100);
    assert.ok(entry > 0, "H.264");
    assert.deepEqual([file.readUInt16BE(entry + 28), file.readUInt16BE(entry + 30)], [1920, 1080]);
    assert.ok(file.indexOf("moov") < file.indexOf("mdat"), "바로 재생되게 머리 정보가 앞에 있다");
  }
});

test("디스플레이 영상은 화면 크기로 파일을 고르고, 큰 파일이 안 풀리면 1080p로 돌아간다", () => {
  const renderer = readFileSync("components/menu-templates/DisplayMenuA.tsx", "utf8");
  assert.match(renderer, /getDisplayVideoSource\(videoUrl, /);
  assert.match(renderer, /const source = preferred === failedSource \? videoUrl : preferred;/);
  assert.match(renderer, /onError=\{\(\) => \{ if \(source !== videoUrl\) setFailedSource\(source\); \}\}/);
});
