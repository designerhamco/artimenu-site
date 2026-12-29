import assert from "node:assert/strict";
import test from "node:test";

import { getDisplayMenuPageQuality, getDisplayMenuQualityCopy } from "./display-menu-quality";

function page(layoutType: "full_menu" | "split_image_menu", counts: number[]) {
  return getDisplayMenuPageQuality({
    layoutType,
    categories: counts.map((_, index) => ({ id: `c${index}`, visible: true })),
    items: counts.flatMap((count, index) => Array.from({ length: count }, () => ({ category_id: `c${index}`, visible: true }))),
  });
}

test("Display notice follows the fullest column, not the page total", () => {
  assert.equal(page("full_menu", [10, 10]).level, "ok");
  assert.equal(page("full_menu", [11, 10]).level, "many");
  assert.equal(page("full_menu", [16, 4]).level, "many");
  assert.equal(page("full_menu", [17, 4]).level, "tooMany");
  assert.equal(page("split_image_menu", [5, 5]).level, "ok");
  assert.equal(page("split_image_menu", [6, 5]).level, "many");
  assert.equal(page("split_image_menu", [9, 8]).level, "tooMany");
});

test("three categories in one column are the first stage, hidden rows do not count", () => {
  assert.deepEqual(page("split_image_menu", [2, 2, 2]), { level: "many", itemCount: 6, categoryCount: 3 });
  assert.equal(page("full_menu", [3, 3, 3, 3]).level, "ok");
  assert.equal(getDisplayMenuPageQuality({ layoutType: "split_image_menu", categories: [{ id: "a", visible: false }], items: Array.from({ length: 20 }, () => ({ category_id: "a" })) }).level, "ok");
});

test("each stage has its own copy", () => {
  assert.equal(getDisplayMenuQualityCopy(page("full_menu", [2])), null);
  assert.match(getDisplayMenuQualityCopy(page("split_image_menu", [14]))!.title, /조금 많아요/);
  assert.match(getDisplayMenuQualityCopy(page("split_image_menu", [2, 2, 2]))!.title, /카테고리가/);
  assert.match(getDisplayMenuQualityCopy(page("split_image_menu", [18]))!.body, /다른 페이지로 옮겨/);
});
