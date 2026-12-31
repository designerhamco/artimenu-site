import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { DEFAULT_DESIGN_REVIEWS } from "./menu-design-policy";
import { getStarterPreset } from "./menu-starter-presets";
import { getDesignStarterPhoto, STARTER_DESIGN_PHOTO_KEYS, STARTER_PHOTO_PLACEHOLDER } from "./starter-sample-photos";
import { applyTemplatePreviewOptions } from "./template-preview-data";
import { buildStarterPreviewData } from "./template-starter-preview";

const isPhoto = (url: string | null | undefined) => Boolean(url && url !== STARTER_PHOTO_PLACEHOLDER && existsSync(`public${url}`));

test("every sample product picture of the standard designs is a real file", () => {
  for (const design of DEFAULT_DESIGN_REVIEWS) {
    const items = getStarterPreset(design.renderer, null, null, design.id).pages.flatMap(page => page.categories.flatMap(category => category.items));
    for (const item of items) assert.ok(item.image_url == null || isPhoto(item.image_url), `${design.id}: ${item.name}`);
    if (design.itemLayout === "album") assert.ok(items.some(item => item.image_url), design.id);
  }
});

test("AUBE TABLE starts with its own photos and shows them again when product pictures are turned back on", () => {
  const preview = buildStarterPreviewData("dining_aube_table_a");
  assert.ok(preview.items.every(item => isPhoto(item.image_url)));
  const courses = new Set(preview.categories.filter(category => category.course_price != null).map(category => category.id));
  const items = applyTemplatePreviewOptions({ ...preview, items: preview.items.map(item => ({ ...item, image_url: null })) }, { imagesPreview: "on" }).items.filter(item => !courses.has(item.category_id ?? ""));
  assert.ok(items.length > 0 && items.every(item => isPhoto(item.image_url)));
  assert.equal(new Set(items.map(item => item.image_url)).size, items.length);
});

test("each design photo set covers its own starter items with existing files", () => {
  for (const key of STARTER_DESIGN_PHOTO_KEYS) {
    // A priced course never shows photos, and ONUE drinks start without pictures on purpose.
    const items = getStarterPreset(key as Parameters<typeof getStarterPreset>[0]).pages.flatMap(page => page.categories.filter(category => !category.course_price)
      .flatMap(category => category.items)).filter(item => key !== "restaurant_onue_a" || item.image_url !== null);
    assert.ok(items.length >= 12, key);
    const photos = items.map(item => getDesignStarterPhoto(key, item.name));
    photos.forEach((photo, index) => assert.ok(photo && existsSync(`public${photo}`), `${key}: ${items[index].name}`));
    assert.equal(new Set(photos).size, photos.length, key);
  }
});
