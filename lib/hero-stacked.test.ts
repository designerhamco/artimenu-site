import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { HERO_DEVICE_CENTERS, HERO_SCENE_GROWTH, HERO_STACKED_PHOTOS, heroDeviceCamera, heroStackedPhoto } from "./hero-background-layout";
import { HERO_MOBILE_ASSETS, HERO_SCENE_STILLS } from "./hero-mobile-stills";

const scenes = Object.keys(HERO_STACKED_PHOTOS) as (keyof typeof HERO_STACKED_PHOTOS)[];

test("a stacked hero photo covers the top and both sides and reaches the copy on every portrait screen", () => {
  for (const [width, height] of [[320, 568], [344, 882], [360, 640], [390, 664], [390, 844], [428, 926], [768, 1024], [820, 1180], [900, 1000], [1024, 1366]]) {
    for (const scene of scenes) for (const zoom of [1, HERO_SCENE_GROWTH, 1.24]) {
      const camera = heroDeviceCamera({ width, height, contentLeft: 20, contentWidth: width - 40, stacked: true }, scene, HERO_DEVICE_CENTERS[scene], zoom);
      const photo = HERO_STACKED_PHOTOS[scene], name = `${scene} ${width}x${height} ${zoom}`;
      const left = camera.x + photo.x * camera.scale, top = camera.y + photo.y * camera.scale;
      assert.ok(left <= .01 && left + photo.width * camera.scale >= width - .01, `${name} sides`);
      assert.ok(top <= .01, `${name} top ${top}`);
      assert.ok(top + photo.height * camera.scale >= height * .6, `${name} bottom`);
    }
  }
});

test("every hero photo and screen picture exists", () => {
  for (const scene of scenes) assert.ok(existsSync(`public${heroStackedPhoto(scene)}`), scene);
  for (const name of HERO_SCENE_STILLS.flat()) assert.ok(existsSync(`public${HERO_MOBILE_ASSETS}${name}.webp`), name);
});
