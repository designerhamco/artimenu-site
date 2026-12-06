import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getSiteChipTone } from "./site-chip";

test("site chips distinguish draft/private/paid while sharing green for public and active", () => {
  assert.notEqual(getSiteChipTone("작성 중"), getSiteChipTone("비공개"));
  assert.equal(getSiteChipTone("공개 중"), getSiteChipTone("이용 중"));
  assert.notEqual(getSiteChipTone("결제 완료"), getSiteChipTone("이용 중"));
  assert.equal(getSiteChipTone("사장"), "role");
  assert.equal(getSiteChipTone("직원"), "role");
  assert.equal(getSiteChipTone("무료체험 중"), "trial");
  assert.equal(getSiteChipTone("published"), getSiteChipTone("공개 중"));
  assert.equal(getSiteChipTone("draft"), getSiteChipTone("작성 중"));
  assert.equal(getSiteChipTone("복구불가"), "error");
  assert.equal(getSiteChipTone("처리확인 필요"), "error");
  assert.equal(getSiteChipTone("결제 완료"), "settled");
  assert.equal(getSiteChipTone("paid"), "settled");
  assert.notEqual(getSiteChipTone("답변 완료"), "settled");
});

test("inactive and unpaid states are not misclassified as active or a failed payment", () => {
  assert.notEqual(getSiteChipTone("비활성"), "active");
  assert.equal(getSiteChipTone("미결제"), "pending");
  assert.equal(getSiteChipTone("결제 실패"), "error");
  assert.notEqual(getSiteChipTone("관리자 보관"), "role");
  assert.equal(getSiteChipTone("복구 가능 기간 종료"), "error");
  assert.equal(getSiteChipTone("constructor"), "neutral");
});

test("filled site chip tokens preserve at least AA contrast against their displayed text", () => {
  const css = readFileSync(new URL("../styles/ui-system.css", import.meta.url), "utf8");
  const luminance = (hex: string) => {
    const rgb = hex.match(/../g)!.map(value => parseInt(value, 16) / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
    return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
  };
  // Soft chips (2026-12-01): every tinted fill pairs with its own ink token.
  const fills = [...css.matchAll(/--ui-chip-([a-z]+):\s*#([0-9a-f]{6})/g)];
  const siteText = css.match(/--ui-text:\s*#([0-9a-f]{6})/)?.[1];
  assert.ok(siteText);
  assert.match(css, /\.site-chip-create\s*\{[^}]*--ui-chip-ink:\s*var\(--ui-text\)/);
  assert.ok(fills.length >= 10);
  for (const [, tone, fill] of fills) {
    const ink = tone === "create" ? siteText : css.match(new RegExp(`--ui-chip-${tone}-ink:\\s*#([0-9a-f]{6})`))?.[1] ?? css.match(/--ui-chip-neutral-ink:\s*#([0-9a-f]{6})/)?.[1];
    assert.ok(ink, tone);
    const textLightness = luminance(ink);
    const fillLightness = luminance(fill);
    const contrast = (Math.max(textLightness, fillLightness) + .05) / (Math.min(textLightness, fillLightness) + .05);
    assert.ok(contrast >= 4.5, tone);
  }
});

test("chips are borderless soft rounded rectangles and only visibility states add a dot", () => {
  const css = readFileSync(new URL("../styles/ui-system.css", import.meta.url), "utf8");
  assert.match(css, /\.site-chip \{[\s\S]*?border: 0;[\s\S]*?border-radius: var\(--ui-radius-chip\);[\s\S]*?color: var\(--ui-chip-ink, var\(--ui-chip-neutral-ink\)\);/);
  assert.match(css, /--ui-radius-chip: 4px;/); // 2026-12-06: the shared 4px part corner
  assert.match(css, /\.site-chip-new,[\s\S]*?\.site-chip-role \{ --ui-chip-fill: var\(--ui-chip-neutral\); --ui-chip-ink: var\(--ui-chip-neutral-ink\); \}/);
  assert.match(css, /\.site-chip:where\(\.site-chip-active, \.site-chip-private, \.site-chip-draft\)::before/);
  assert.doesNotMatch(css, /\.site-chip-role \{[^}]*border:/);
  // Sheet ① (2026-12-05): states are a dot + text without a face; tags are thin gray-edged boxes.
  assert.match(css, /\.site-chip:where\(\.site-chip-draft,[^)]*\.site-chip-error\) \{[^}]*background: transparent;/);
  assert.match(css, /\.site-chip:where\(\.site-chip-neutral,[^)]*\.site-chip-role\) \{ border: 1px solid var\(--ui-border\); background: transparent;/);
});
