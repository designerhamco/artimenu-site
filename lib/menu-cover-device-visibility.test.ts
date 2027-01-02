import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  getMenuCoverResponsiveVisibilityClassName,
  isMenuCoverVisibleOnDevice,
  readMenuCoverDeviceVisibility,
} from "./menu-cover-device-visibility";
import { mergePageSettings } from "../types/menu";

const editorSource = readFileSync(
  new URL("../components/mypage/menu-editor/CoverDeviceVisibilityFields.tsx", import.meta.url),
  "utf8",
);
const actionSource = readFileSync(new URL("../app/mypage/menus/actions.ts", import.meta.url), "utf8");

test("legacy representative-area settings remain visible on every device", () => {
  assert.equal(isMenuCoverVisibleOnDevice({}, "pc"), true);
  assert.equal(isMenuCoverVisibleOnDevice({}, "tablet"), true);
  assert.equal(isMenuCoverVisibleOnDevice({}, "mobile"), true);
  assert.equal(getMenuCoverResponsiveVisibilityClassName({}), "block");
});

test("representative area can be hidden only on mobile", () => {
  const settings = {
    menu_cover_visible_pc: true,
    menu_cover_visible_tablet: true,
    menu_cover_visible_mobile: false,
  };

  assert.equal(isMenuCoverVisibleOnDevice(settings, "pc"), true);
  assert.equal(isMenuCoverVisibleOnDevice(settings, "tablet"), true);
  assert.equal(isMenuCoverVisibleOnDevice(settings, "mobile"), false);
  assert.equal(getMenuCoverResponsiveVisibilityClassName(settings), "hidden md:block");
});

test("page-setting normalization preserves explicit device choices and defaults missing legacy values to visible", () => {
  const settings = mergePageSettings({ menu_cover_visible_mobile: false });

  assert.equal(settings.menu_cover_visible_pc, true);
  assert.equal(settings.menu_cover_visible_tablet, true);
  assert.equal(settings.menu_cover_visible_mobile, false);
});

test("responsive visibility class covers non-contiguous device choices", () => {
  assert.equal(
    getMenuCoverResponsiveVisibilityClassName({
      menu_cover_visible_pc: true,
      menu_cover_visible_tablet: false,
      menu_cover_visible_mobile: true,
    }),
    "block md:hidden xl:block",
  );
});

test("representative-area editor saves three device switches without clearing hidden child fields", () => {
  assert.match(editorSource, /name="menu_cover_device_visibility_present"/);
  assert.match(editorSource, /name="menu_cover_visible_pc"/);
  assert.match(editorSource, /name="menu_cover_visible_tablet"/);
  assert.match(editorSource, /name="menu_cover_visible_mobile"/);
  assert.match(actionSource, /coverMode === "section";[\s\S]*readMenuCoverDeviceVisibility\([\s\S]*?currentSettings,\s*\)/);
});

test("the submitted device switches are saved, with the marker value the editor really sends", () => {
  const allOff = { menu_cover_visible_pc: false, menu_cover_visible_tablet: false, menu_cover_visible_mobile: false };
  const allOn = { menu_cover_visible_pc: true, menu_cover_visible_tablet: true, menu_cover_visible_mobile: true };
  const markers = [...editorSource.matchAll(/name="menu_cover_device_visibility_present" value="([^"]+)"/g)].map((match) => match[1]);
  assert.ok(markers.length > 0);

  for (const marker of markers) {
    const turnedOn = new FormData();
    turnedOn.set("menu_cover_device_visibility_present", marker);
    for (const key of Object.keys(allOn)) turnedOn.set(key, "on");
    assert.deepEqual(readMenuCoverDeviceVisibility(turnedOn, allOff), allOn);

    const phoneOff = new FormData();
    phoneOff.set("menu_cover_device_visibility_present", marker);
    phoneOff.set("menu_cover_visible_pc", "on");
    phoneOff.set("menu_cover_visible_tablet", "on");
    assert.deepEqual(readMenuCoverDeviceVisibility(phoneOff, allOn), { ...allOn, menu_cover_visible_mobile: false });
  }
});

test("a form without the switches keeps the saved device choices", () => {
  const saved = { menu_cover_visible_pc: true, menu_cover_visible_tablet: false, menu_cover_visible_mobile: true };
  assert.deepEqual(readMenuCoverDeviceVisibility(new FormData(), saved), saved);
  assert.deepEqual(readMenuCoverDeviceVisibility(null, saved), saved);
});
