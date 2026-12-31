import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { catalogDesigns } from "./catalog-designs";
import { getTemplateDetailFeatures } from "./template-detail-features";
import { getPublicTemplateDetail, getTemplateDetailInfo } from "./template-details";

const DISPLAY = ["design", "screens", "video", "multi", "prices", "sale"];
const DINING = ["cover", "pages", "design", "images", "prices", "sale", "widget", "ad"];
const BASIC = ["design", "cover", "images", "prices", "sale", "widget", "ad"];

test("템플릿 상세는 그 디자인이 지원하는 기능을 자기 메뉴판 화면으로만 보여 준다", () => {
  let checked = 0;
  for (const design of catalogDesigns) {
    const detail = getPublicTemplateDetail(design.id);
    if (!detail) continue;
    checked += 1;
    const info = getTemplateDetailInfo(detail);
    const features = getTemplateDetailFeatures(detail);
    const options = design.id !== "display-screen-album" && design.id !== "dining_suachu_a"; // sample menus without option prices
    const expected = info.display ? DISPLAY.filter(id => (id !== "prices" || options) && (id !== "video" || design.id === "display_menu_a")) : info.multiPage ? DINING.filter(id => id !== "prices" || options) : BASIC.filter(id => id !== "prices" || design.itemLayout !== "album");
    assert.deepEqual(features.map(feature => feature.id), expected, design.id);
    for (const feature of features) {
      const name = `${design.id}:${feature.id}`;
      assert.ok(!/제공하지 않|습니다/.test(feature.title + feature.description), name);
      for (const frame of feature.frames) {
        // The video's first frame is a shared poster file.
        if (feature.kind !== "video") assert.ok(frame.image.startsWith(`/template-details/${design.id}/`), name);
        assert.ok(existsSync(join(process.cwd(), "public", frame.image)), frame.image);
      }
      if (feature.video) assert.ok(existsSync(join(process.cwd(), "public", feature.video)), feature.video);
      if (feature.kind === "tap") assert.equal(feature.frames.length, 2, name);
      if (feature.kind === "monitors") assert.equal(feature.frames.length, 3, name);
      if (feature.kind === "spot" || feature.kind === "tap") {
        const [x, y, width, height] = feature.spot!;
        assert.ok(x >= 0 && y >= 0 && width > 1 && height > 1 && x + width <= 101 && y + height <= 101, name);
      }
    }
  }
  assert.ok(checked >= 30);
});
