import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { catalogDesigns } from "./catalog-designs";
import { hasOptionPrices } from "./template-capture-data";
import { getTemplateDetailFeatures } from "./template-detail-features";
import { getPublicTemplateDetail, getTemplateDetailInfo } from "./template-details";
import { buildStarterPreviewData } from "./template-starter-preview";

const DISPLAY = ["design", "screens", "video", "multi", "prices", "sale"];
const DINING = ["cover", "pages", "design", "images", "prices", "sale", "widget", "ad"];
const BASIC = ["design", "cover", "images", "prices", "sale", "widget", "ad"];
/** How many screens a feature needs (one when not listed). */
const SCREENS: Record<string, number> = { design: 4, images: 2, ad: 3, multi: 3 };
/** The scene name the capture run uses, when it differs from the feature. */
const SCENE: Record<string, string> = { screens: "page", multi: "page", pages: "page" };
/** Made before the rule of three cover photos, each with a product and its chip. New templates never go here. */
const BEFORE_COVER_RULE = ["restaurant_onue_a", "fast_food_loop_bagel_a", "cafe_sunday_line_a", "cafe_design_a", "restaurant_aged_hanwoo_a"];
const starterOf = (design: (typeof catalogDesigns)[number]) => buildStarterPreviewData(design.templateKey as never, null, design.id === design.templateKey ? undefined : design.id);

test("새 템플릿은 상세페이지 '쓸 수 있는 기능' 화면과 대표 사진을 갖추고 나온다", () => {
  const missing: string[] = [];
  for (const design of catalogDesigns) {
    const detail = getPublicTemplateDetail(design.id);
    if (!detail) continue;
    const info = getTemplateDetailInfo(detail), starter = starterOf(design), features = getTemplateDetailFeatures(detail), options = hasOptionPrices(starter);
    const wanted = (info.display ? DISPLAY : info.multiPage ? DINING : BASIC).filter(id => id !== "video" && (id !== "prices" || options));
    const lacking = wanted.filter(id => (features.find(feature => feature.id === id)?.frames.length ?? 0) < (SCREENS[id] ?? 1));
    if (lacking.length) missing.push(`${detail.name}(${design.id}): ${lacking.join(", ")} 화면이 없어요 → npm run capture:template-details -- ${design.id} ${[...new Set(lacking.map(id => SCENE[id] ?? id))].join(",")}`);
    if (info.display || info.multiPage || design.kind !== "designer" || BEFORE_COVER_RULE.includes(design.id)) continue;
    const full = (starter.featuredSlides ?? []).filter(slide => {
      const item = starter.items.find(entry => entry.id === slide.featuredItemId);
      return item && !slide.imageUrl.includes("placeholder") && (item.badge_label || item.badge || item.recommended || item.is_best);
    });
    if (full.length < 3) missing.push(`${detail.name}(${design.id}): 대표 사진 3장에 대표 상품과 텍스트 칩이 있어야 해요 (지금 ${full.length}장) → lib/starter-cover-photos.ts`);
  }
  assert.equal(missing.length, 0, `\n${missing.join("\n")}\n안내: docs/designer-template-guide.md '상세페이지 기능 화면'`);
});

test("템플릿 상세는 그 디자인이 지원하는 기능을 자기 메뉴판 화면으로만 보여 준다", () => {
  let checked = 0;
  for (const design of catalogDesigns) {
    const detail = getPublicTemplateDetail(design.id);
    if (!detail) continue;
    checked += 1;
    const info = getTemplateDetailInfo(detail);
    const features = getTemplateDetailFeatures(detail);
    const options = hasOptionPrices(starterOf(design));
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
