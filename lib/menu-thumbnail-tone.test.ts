import assert from "node:assert/strict";
import test from "node:test";

import { getMenuThumbnailTone } from "./menu-thumbnail-tone";

const channels = (hex: string) => [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16));

test("템플릿 대표색 계열로 연하게 깔고, 색이 없는 기본 디자인은 밝은 기본색을 쓴다", () => {
  const [greenR, greenG, greenB] = channels(getMenuThumbnailTone({ templateKey: "cafe_design_a" }));
  assert.ok(greenG > greenR && greenG > greenB);
  const [blueR, , blueB] = channels(getMenuThumbnailTone({ templateKey: "fast_food_loop_bagel_a" }));
  assert.ok(blueB > blueR);
  assert.equal(getMenuThumbnailTone({ templateKey: "unknown" }), "#e9e6e1");
});

test("사장님이 저장한 배경색이 템플릿 색보다 먼저이고, 흰색처럼 색이 없는 값은 건너뛴다", () => {
  const saved = (backgroundColor: string) => getMenuThumbnailTone({ templateKey: "cafe_design_a", pageSettings: { design: { backgroundColor } } });
  const [r, , b] = channels(saved("#1F3FBF"));
  assert.ok(b > r);
  assert.equal(saved("#FFFFFF"), getMenuThumbnailTone({ templateKey: "cafe_design_a" }));
});
