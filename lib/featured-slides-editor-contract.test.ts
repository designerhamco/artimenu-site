import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const editorSource = readFileSync(
  new URL("../components/mypage/menu-editor/FeaturedSlidesEditor.tsx", import.meta.url),
  "utf8",
);

test("representative images and products use separate editor areas", () => {
  assert.match(editorSource, /data-featured-image-editor=""/);
  assert.match(editorSource, /data-featured-product-editor=""/);
  assert.match(editorSource, /<h3[^>]*>대표 이미지<\/h3>/);
  assert.match(editorSource, /<h3[^>]*>대표 상품<\/h3>/);
  assert.match(editorSource, /상품 정보 없이 이미지로만 표시/);
});

test("representative image editor keeps the five-slide limit", () => {
  assert.match(editorSource, /slides\.slice\(0, 5\)/);
  assert.match(editorSource, /Math\.min\(5, Math\.trunc\(maxSlides\)\)/);
  assert.match(editorSource, /대표 이미지는 최대 \{effectiveMaxSlides\}개까지 등록할 수 있습니다/);
});

test("Basic slide edits expose a conditional product selector without saving the UI-only mode", () => {
  assert.match(editorSource, /aria-pressed=\{editing.mode === "image"\}/);
  assert.match(editorSource, /\{editing.mode === "linked" && <div/);
  assert.match(editorSource, /editing.mode === "linked" && !linkedItemId/);
  assert.match(editorSource, /const linkedItemId = editing\?\.mode === "linked" \? editing.featuredItemId : null/);
  assert.match(editorSource, /featuredItemId: linkedItemId/);
});

test("representative image editor explains the recommended source and crop behavior", () => {
  // #1032: the 1:1 recommendation moved into the file guidance line under the picker.
  assert.match(editorSource, /fileGuidance="1:1 정사각형 권장/);
  assert.match(editorSource, /디자인과 기기에 따라/);
  assert.match(editorSource, /미리보기에서 표시 영역을 확인/);
  assert.match(editorSource, /중앙 기준으로 일부 잘릴 수 있습니다/);
});

test("Basic 대표 영역 renders 표시 설정 / 대표 이미지·상품 renewal cards and saves only from the bottom bar (2026-12-01)", () => {
  const toggleSource = readFileSync(new URL("../components/mypage/menu-editor/CoverDraftToggleSection.tsx", import.meta.url), "utf8");
  const pageSource = readFileSync(new URL("../app/mypage/menus/[menuId]/edit/page.tsx", import.meta.url), "utf8");
  assert.match(toggleSource, /title="표시 설정" audience="customer"/);
  assert.match(toggleSource, /<fieldset className="am-lock" disabled=\{!enabled\}/);
  assert.match(editorSource, /title="대표 이미지·상품"/);
  assert.match(editorSource, /count=\{`\$\{slides\.length\}\/\$\{effectiveMaxSlides\}`\}/);
  assert.match(editorSource, /disabled=\{Boolean\(editing\) \|\| slides\.length >= effectiveMaxSlides\}/);
  assert.match(editorSource, /disabled=\{takenItems\.has\(item\.id\)\}/);
  const basicCover = pageSource.slice(pageSource.indexOf("const basicCoverForm"), pageSource.indexOf("const editorNotices"));
  assert.match(basicCover, /<CoverSampleResetButton formId="menu-cover-form"/);
  // 템플릿 샘플로 되돌리기 sits in the save bar's left slot (2026-12-02).
  assert.match(basicCover, /<FinalActionRow countChanges cancelLabel="수정 취소" appearance="renewal"\s+leading=\{<CoverSampleResetButton/);
  assert.doesNotMatch(basicCover, /대표 영역 저장/);
});

test("Basic editor renewal parts stay isolated from the shared site-* system", () => {
  const css = readFileSync(new URL("../components/renewal/renewal.css", import.meta.url), "utf8");
  const parts = readFileSync(new URL("../components/renewal/index.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(parts, /className="(?:site-|type-)/);
  for (const rule of css.match(/^[^@\s/*}][^{]*\{/gm) ?? []) assert.match(rule, /^(?:\.am\b|\.am-savebar|body:has\(\.am\.am-editor\))/, `unscoped renewal rule: ${rule}`);
  assert.match(css, /\.am \.am-card \{[^}]*border-radius: var\(--ds-radius\);/); // 2026-12-06: the shared 4px part corner
  assert.match(css, /\.am \.am-input,[\s\S]*min-height: 48px/);
});
