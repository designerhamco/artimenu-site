import assert from "node:assert/strict";
import test from "node:test";

import { catalogDesigns } from "./catalog-designs";
import { existsSync } from "node:fs";
import { join } from "node:path";

import { DISPLAY_DETAIL_FEATURES, getDetailHighlights, getTemplateDetailFeatures } from "./template-detail-features";
import { getPublicTemplateDetail, getTemplateDetailInfo } from "./template-details";

test("템플릿 상세의 요약 타일은 최대 4개이고 직접 바꾸기와 언어로 시작한다", () => {
  for (const design of catalogDesigns) {
    const detail = getPublicTemplateDetail(design.id);
    if (!detail) continue;
    const highlights = getDetailHighlights(detail);
    assert.ok(highlights.length >= 2 && highlights.length <= 4, design.id);
    assert.deepEqual(highlights.slice(0, 2).map(item => item.id), ["design", "languages"], design.id);
    assert.equal(new Set(highlights.map(item => item.id)).size, highlights.length, design.id);
    if (getTemplateDetailInfo(detail).display) assert.ok(!highlights.some(item => item.id === "sale" || item.id === "service"), design.id);
  }
});

test("디스플레이 상세는 디스플레이 전용 기능 8개만 보여 준다", () => {
  const displayIds = DISPLAY_DETAIL_FEATURES.map(feature => feature.id);
  assert.equal(displayIds.length, 8);
  for (const design of catalogDesigns) {
    const detail = getPublicTemplateDetail(design.id);
    if (!detail) continue;
    const features = getTemplateDetailFeatures(detail);
    const info = getTemplateDetailInfo(detail);
    if (!info.display) continue;
    assert.deepEqual(features.map(feature => feature.id), displayIds, design.id);
    for (const absent of ["cover", "images", "widgets", "ads", "call", "order"]) assert.ok(!features.some(feature => feature.id === absent), `${design.id}:${absent}`);
    for (const feature of features) {
      assert.ok(feature.slides.length >= 2, `${design.id}:${feature.id}`);
      assert.equal(new Set(feature.slides.map(slide => slide.title)).size, feature.slides.length, `${design.id}:${feature.id}`);
      for (const slide of feature.slides) {
        assert.ok(!/베이직|다이닝/.test(`${slide.title}${slide.description}${feature.note ?? ""}`), `${design.id}:${feature.id}`);
        for (const file of [slide.image, slide.video]) if (file) assert.ok(existsSync(join(process.cwd(), "public", file)), file);
      }
    }
    assert.deepEqual(getDetailHighlights(detail).map(item => item.id), ["design", "languages", "screens", "multi"], design.id);
  }
});

test("다이닝 상세는 다이닝이 지원하는 기능만 칩으로 보여 주고 미지원 안내를 붙이지 않는다", () => {
  let checked = 0;
  for (const design of catalogDesigns) {
    const detail = getPublicTemplateDetail(design.id);
    if (!detail || !getTemplateDetailInfo(detail).multiPage) continue;
    checked += 1;
    const features = getTemplateDetailFeatures(detail);
    assert.deepEqual(features.map(feature => feature.id), ["cover", "pages", "images", "prices", "sale", "widgets", "ads", "call", "order"], design.id);
    assert.equal(features[0].label, "커버 페이지", design.id);
    for (const feature of features) {
      assert.ok(feature.slides.length >= (feature.id === "widgets" ? 1 : 2), `${design.id}:${feature.id}`);
      assert.equal(new Set(feature.slides.map(slide => slide.title)).size, feature.slides.length, `${design.id}:${feature.id}`);
      assert.ok(!/제공하지 않|베이직|대표 영역|습니다/.test(`${feature.note ?? ""}${feature.slides.map(slide => slide.title + slide.description).join("")}`), `${design.id}:${feature.id}`);
      for (const slide of feature.slides) assert.ok(existsSync(join(process.cwd(), "public", slide.image)), slide.image);
    }
  }
  assert.ok(checked >= 6);
});

test("베이직 상세는 그 디자인이 지원하는 기능만 칩으로 보여 주고 미지원 안내를 붙이지 않는다", () => {
  let checked = 0;
  for (const design of catalogDesigns) {
    const detail = getPublicTemplateDetail(design.id);
    if (!detail) continue;
    const info = getTemplateDetailInfo(detail);
    if (info.display || info.multiPage) continue;
    checked += 1;
    const features = getTemplateDetailFeatures(detail);
    const ids = features.map(feature => feature.id);
    assert.ok(ids.length <= 8 && ids.includes("design") && ids.includes("promo"), design.id);
    assert.equal(ids.includes("prices"), design.itemLayout !== "album", design.id);
    for (const feature of features) {
      assert.ok(feature.slides.length >= 2, `${design.id}:${feature.id}`);
      assert.equal(new Set(feature.slides.map(slide => slide.title)).size, feature.slides.length, `${design.id}:${feature.id}`);
      assert.ok(!/제공하지 않|공통 기능|습니다/.test(`${feature.note ?? ""}${feature.slides.map(slide => slide.title + slide.description).join("")}`), `${design.id}:${feature.id}`);
      for (const slide of feature.slides) assert.ok(existsSync(join(process.cwd(), "public", slide.image)), slide.image);
    }
  }
  assert.ok(checked >= 12);
});
