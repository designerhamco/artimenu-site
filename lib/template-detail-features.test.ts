import assert from "node:assert/strict";
import test from "node:test";

import { catalogDesigns } from "./catalog-designs";
import { DETAIL_FEATURES, getDetailFeatureNote, getDetailFeatureSlides, getDetailHighlights } from "./template-detail-features";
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

test("기능 슬라이드는 제목·설명·이미지를 갖고, 디스플레이는 모든 기능에 안내 문구가 붙는다", () => {
  for (const design of catalogDesigns) {
    const detail = getPublicTemplateDetail(design.id);
    if (!detail) continue;
    const info = getTemplateDetailInfo(detail);
    for (const feature of DETAIL_FEATURES) {
      const slides = getDetailFeatureSlides(feature, { album: design.itemLayout === "album", multiPage: info.multiPage });
      assert.ok(slides.length >= 1, `${design.id}:${feature.id}`);
      for (const slide of slides) assert.ok(slide.title && slide.description && slide.image, `${design.id}:${feature.id}`);
      assert.equal(new Set(slides.map(slide => slide.title)).size, slides.length, `${design.id}:${feature.id}`);
      if (info.display) assert.ok(getDetailFeatureNote(detail, feature.id), `${design.id}:${feature.id}`);
    }
  }
});
