import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { getStarterPreset } from "./menu-starter-presets";
import { getStarterCoverPhotos, STARTER_COVER_KEYS } from "./starter-cover-photos";

test("대표 사진은 그 템플릿에 있는 메뉴를 보여 주고, 시작할 때는 대표 영역이 꺼진 그대로다", () => {
  for (const key of STARTER_COVER_KEYS) {
    const preset = getStarterPreset(key, null, null);
    assert.equal(preset.menu_cover_enabled, false, `${key} starts with the area off`);
    assert.ok(preset.menu_cover_visible_pc && preset.menu_cover_visible_tablet && preset.menu_cover_visible_mobile, key);
    const items = preset.pages.flatMap(page => page.categories.flatMap(category => category.items));
    const names = items.map(item => item.name);
    const photos = getStarterCoverPhotos(key);
    assert.equal(photos.length, 3, key);
    assert.deepEqual(preset.featured_slides?.map(slide => [slide.image_url, slide.featured_item_name]), photos.map(photo => [photo.imageUrl, photo.menu]));
    for (const slide of preset.featured_slides ?? []) assert.ok(items.find(item => item.key === slide.featured_item_key)?.badge_label, `${key}: ${slide.featured_item_key}`);
    for (const photo of photos) {
      assert.ok(names.includes(photo.menu), `${key}: ${photo.menu}`);
      assert.ok(photo.chip, photo.menu);
      assert.ok(existsSync(join(process.cwd(), "public", photo.imageUrl)), photo.imageUrl);
    }
  }
  assert.deepEqual(getStarterCoverPhotos("cafe_design_a"), []);
});
