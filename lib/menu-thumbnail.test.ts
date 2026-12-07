import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { getMenuThumbnailKind, getMenuThumbnailShots, isMenuThumbnailStale, readMenuThumbnail } from "./menu-thumbnail";

const id = "11111111-1111-4111-8111-111111111111";
const folder = `menu-thumbnails/${id}/abc`;
const basic = { version: 1, capturedAt: "2026-12-07T08:00:00.000Z", kind: "basic", files: { tablet: `${folder}/tablet.jpg`, phone: `${folder}/phone.jpg` } };

test("서비스마다 찍는 화면: 베이직 태블릿+휴대폰, 다이닝 태블릿, 디스플레이 TV 3장", () => {
  assert.equal(getMenuThumbnailKind("display_menu_a"), "display");
  assert.equal(getMenuThumbnailKind("dining_aube_table_a"), "dining");
  assert.equal(getMenuThumbnailKind("cafe_design_a"), "basic");
  assert.deepEqual(getMenuThumbnailShots("basic").map(shot => shot.name), ["tablet", "phone"]);
  assert.deepEqual(getMenuThumbnailShots("dining").map(shot => shot.name), ["tablet"]);
  assert.deepEqual(getMenuThumbnailShots("display").map(shot => [shot.name, shot.page]), [["screen1", 0], ["screen2", 1], ["screen3", 2]]);
});

test("저장된 썸네일은 이 메뉴판 폴더 안의 사진만 믿는다", () => {
  assert.deepEqual(readMenuThumbnail(basic, id)?.files, basic.files);
  assert.equal(readMenuThumbnail({ ...basic, files: { ...basic.files, phone: "menu-sites/other/phone.jpg" } }, id), null);
  assert.equal(readMenuThumbnail({ ...basic, files: { tablet: `menu-thumbnails/${id}/../x.jpg`, phone: basic.files.phone } }, id), null);
  assert.equal(readMenuThumbnail({ ...basic, version: 2 }, id), null);
  assert.equal(readMenuThumbnail({ ...basic, kind: "display", files: { screens: [basic.files.tablet] } }, id), null);
  assert.equal(readMenuThumbnail("nope", id), null);
});

test("저장한 뒤거나, 사진이 없거나, 서비스가 바뀌면 다시 찍는다", () => {
  const thumbnail = readMenuThumbnail(basic, id);
  assert.equal(isMenuThumbnailStale(null, "cafe_design_a", null), true);
  assert.equal(isMenuThumbnailStale(thumbnail, "cafe_design_a", null), false);
  assert.equal(isMenuThumbnailStale(thumbnail, "cafe_design_a", "2026-12-07T07:59:00.000Z"), false);
  assert.equal(isMenuThumbnailStale(thumbnail, "cafe_design_a", "2026-12-07T08:01:00.000Z"), true);
  assert.equal(isMenuThumbnailStale(thumbnail, "display_menu_a", null), true);
});

test("촬영 화면은 서명된 통행증 없이는 열리지 않고, 메뉴 저장은 썸네일을 오래된 것으로 표시한다", () => {
  const page = readFileSync(new URL("../app/menu-capture/[menuId]/page.tsx", import.meta.url), "utf8");
  assert.match(page, /if \(!verifyMenuThumbnailToken\(menuId, value\(query\.token\)\)\) notFound\(\);/);
  assert.match(page, /advertisementPopup: \{ enabled: false/);
  const route = readFileSync(new URL("../app/api/menu-thumbnails/[menuId]/route.ts", import.meta.url), "utf8");
  assert.match(route, /requireMenuSitePermission\(menuId, "menu\.read"\)/);
  for (const file of ["../app/mypage/menus/actions.ts", "../app/api/menu-images/route.ts"]) {
    assert.match(readFileSync(new URL(file, import.meta.url), "utf8"), /after\(\(\) => markMenuThumbnailStale\(menuId\)\);/);
  }
  const migration = readFileSync(new URL("../supabase/migrations/20261207081946_add_menu_site_thumbnails.sql", import.meta.url), "utf8");
  assert.match(migration, /add column if not exists thumbnail jsonb/);
  assert.match(migration, /add column if not exists content_changed_at timestamptz/);
});
