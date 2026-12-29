import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { catalogDesigns, getCatalogDesign } from "./catalog-designs";
import { getPublicTemplateDetail, getTemplateDetailInfo } from "./template-details";

const mellow = getCatalogDesign("cafe_mocha_forest_a")!;

test("catalog and detail share actual ordered images with a canonical first image", () => {
  assert.equal(mellow.images.length, 4);
  assert.deepEqual(mellow.images.map(image => image.label), ["PC 메뉴 모니터", "모바일 QR 메뉴", "태블릿 스탠드", "태블릿 키오스크"]);
  for (const design of catalogDesigns) {
    assert.ok(design.images.length);
    assert.equal(design.image, design.images[0].src);
    assert.equal(new Set(design.images.map(image => image.src)).size, design.images.length);
    for (const image of design.images) assert.ok(existsSync(`public${image.src}`), image.src);
    const detail = getPublicTemplateDetail(design.id);
    if (detail) assert.deepEqual(getTemplateDetailInfo(detail).images, design.images);
  }
});

test("media tools have guarded states, focus contrast and shared typography", () => {
  const css = readFileSync("styles/ui-system.css", "utf8");
  assert.match(css, /\.site-button-media:is\(:hover, \[data-ui-state="hover"\]\):not\(:disabled\):not\(\[aria-disabled="true"\]\)/);
  assert.match(css, /\.site-button-media:is\(:active, \[data-ui-state="pressed"\]\):not\(:disabled\):not\(\[aria-disabled="true"\]\)/);
  assert.match(css, /\.site-image-carousel-arrows \{[^}]*display: none/);
  assert.match(css, /@media \(min-width: 768px\) \{ \.site-image-carousel-arrows \{ display: flex/);
  const card = readFileSync("components/templates/CatalogDesignCard.tsx", "utf8");
  assert.match(card, /<ImageCarousel[^>]*arrowVisibility="on-interaction"/);
  assert.match(css, /@media \(hover: hover\) and \(pointer: fine\) \{[\s\S]*?\[data-arrow-visibility="on-interaction"\]:not\(:hover, :focus-visible, :has\(:focus-visible\)\)[\s\S]*?\.site-image-carousel-arrows \{ opacity: 0/);
  assert.match(css, /filter: drop-shadow\(var\(--ui-media-arrow-shadow\)\)/);
});

test("Dining and Display designs move over their own still photo, without autoplay for reduced motion", () => {
  for (const id of ["dining_aube_table_a", "dining_aube_table_b", "display_menu_a", "dining-full-page", "dining-sidebar", "dining-full-page-album", "dining-sidebar-album"]) {
    const design = getCatalogDesign(id)!;
    assert.equal(design.images.length, 1, id);
    assert.ok(design.images[0].motion && existsSync(`public${design.images[0].motion}`), id);
  }
  const source = readFileSync("app/components/ui/motion-picture.tsx", "utf8");
  assert.match(source, /prefers-reduced-motion: reduce/);
  assert.match(source, /IntersectionObserver/);
});
