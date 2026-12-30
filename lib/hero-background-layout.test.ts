import assert from "node:assert/strict";
import test from "node:test";
import { heroLandscapeFrame, heroLandscapeScale, heroLandscapePosition, heroOpeningCamera } from "./hero-background-layout";
import { HERO_CAFE_CHAPTERS, HERO_CAFE_SCREENS } from "./hero-cafe-motion";

test("device height and center-relative placement match the notebook across wide screens", () => {
  const sizes=[[1440,900],[1920,1080],[2560,1440],[3440,1440],[5120,1440]];
  for (const chapter of HERO_CAFE_CHAPTERS) {
    const quad=chapter.image==="venue"?HERO_CAFE_SCREENS.televisions[1]:HERO_CAFE_SCREENS[chapter.image];
    // Both normal framing and the later emphasis must obey the same invariant.
    for (const zoom of chapter.image === "venue" ? [1, 1.035] : [1, 1.6]) {
      const positions=sizes.map(([width,height])=>{
        const frame=heroLandscapeFrame(width,height),scale=heroLandscapeScale(width,height)*chapter.zoom*zoom;
        const p=chapter.image==="venue"
          ? heroOpeningCamera(width,height,scale,chapter.focus)
          : {...heroLandscapePosition(frame.width,height,scale,chapter.focus),scale};
        return quad.flatMap(([x,y])=>[(frame.left+p.x+x*p.scale-width/2)/height,(p.y+y*p.scale)/height]);
      });
      for (const position of positions.slice(1)) position.forEach((value,i)=>assert.ok(Math.abs(value-positions[0][i])<1e-12));
    }
  }
});

test("the opening centers all three televisions and keeps their outer edges visible", () => {
  const focus = HERO_CAFE_CHAPTERS[0].focus;
  for (const [width, height] of [[1024, 1366], [1280, 800], [1512, 762], [1920, 1080], [3440, 1440]]) {
    const frame = heroLandscapeFrame(width, height);
    const desiredScale = heroLandscapeScale(width, height);
    const camera = heroOpeningCamera(width, height, desiredScale, focus);
    const projectedXs = HERO_CAFE_SCREENS.televisions.flatMap(quad =>
      quad.map(([x]) => frame.left + camera.x + x * camera.scale));
    const left = Math.min(...projectedXs);
    const right = Math.max(...projectedXs);
    assert.ok(Math.abs((left + right) / 2 - width / 2) < 0.001);
    assert.ok(left > 0 && right < width);
    if (width !== 1024) assert.equal(camera.scale, desiredScale);
  }
});

test("ultrawide width is left outside the clear frame; narrower windows remain bounded", () => {
  assert.deepEqual(heroLandscapeFrame(5120,1440),{left:1408,width:2304});
  assert.deepEqual(heroLandscapeFrame(1024,1366),{left:0,width:1024});
  assert.equal(heroLandscapeScale(1440,900),.9375);
  assert.equal(heroLandscapeScale(5120,1440),1.5);
});

test("hero photos are served as flattened WebP, lighter than their SVG sources", async () => {
  const { statSync } = await import("node:fs");
  const { HERO_COMPOSITIONS, HERO_RESPONSIVE_COMPOSITIONS } = await import("./hero-background-layout");
  const sources = [...Object.values(HERO_COMPOSITIONS), ...HERO_RESPONSIVE_COMPOSITIONS.flatMap(item => Object.values(item.sources))];
  assert.equal(sources.length, 12);
  for (const source of sources) {
    assert.match(source, /-composition\.webp$/);
    const file = new URL(`../public${source}`, import.meta.url);
    const svg = new URL(`../public${source.replace(/\.webp$/, ".svg")}`, import.meta.url);
    assert.ok(statSync(file).size > 100_000, `${source} holds the photograph`);
    assert.ok(statSync(file).size < statSync(svg).size, `${source} is lighter than its SVG source`);
  }
});

test("2026-12-30 hero camera puts each device on its own place beside the copy, or whole above it when stacked, without a bare photo edge", async () => {
  const { heroDeviceCamera, HERO_DEVICE_CENTERS, HERO_SIDE_FRAMES, HERO_STACKED_PHOTOS } = await import("./hero-background-layout");
  const views = [
    { width: 1440, height: 900, contentLeft: 220, contentWidth: 1000, stacked: false },
    { width: 2560, height: 1080, contentLeft: 680, contentWidth: 1200, stacked: false },
    { width: 390, height: 844, contentLeft: 20, contentWidth: 350, stacked: true },
  ];
  for (const view of views) for (const [scene, center] of Object.entries(HERO_DEVICE_CENTERS)) for (const zoom of [1, 1.07]) {
    const camera = heroDeviceCamera(view, scene as keyof typeof HERO_DEVICE_CENTERS, center, zoom);
    const x = camera.x + center[0] * camera.scale, y = camera.y + center[1] * camera.scale;
    const target = view.stacked ? [view.width / 2, view.height * .37] : [view.contentLeft + view.contentWidth * HERO_SIDE_FRAMES[scene as keyof typeof HERO_SIDE_FRAMES].x, view.height * .52];
    // The device stays on its mark unless the photo edge would show.
    if (!view.stacked && camera.y > view.height - 1280 * camera.scale + 1e-6 && camera.y < 256 * camera.scale - 1e-6) assert.ok(Math.abs(y - target[1]) < 1e-6, `${scene} y at ${view.width}`);
    assert.ok(Math.abs(x - target[0]) < 1e-6, `${scene} x at ${view.width}`);
    assert.ok(camera.x - 1536 * camera.scale <= 0 && camera.x + 3072 * camera.scale >= view.width);
    assert.ok(camera.y + (view.stacked ? HERO_STACKED_PHOTOS[scene as keyof typeof HERO_STACKED_PHOTOS].y : -256) * camera.scale <= 1e-6);
    // Stacked photos end above the copy and fade there; they still reach past the middle of the screen.
    assert.ok(camera.y + 1280 * camera.scale >= view.height * (view.stacked ? .5 : 1) - 1e-6);
  }
  // Wide monitors keep the device inside the 1600px content, not at the screen's 66%.
  const wide = heroDeviceCamera(views[1], "counter", HERO_DEVICE_CENTERS.counter);
  assert.ok(wide.x + HERO_DEVICE_CENTERS.counter[0] * wide.scale < 480 + 1600);
});
