import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { FLOOR_ORDER_DENSITY, floorGridAspectRatio } from "./menu-floor-plan";

test("주문 화면 칸은 자세히 160×140 · 간단히 120×88보다 작아지지 않는다 (시안 C 3-3)", () => {
  assert.equal(FLOOR_ORDER_DENSITY.detail.minWidthRem * 16, 160);
  assert.equal(FLOOR_ORDER_DENSITY.compact.minWidthRem * 16, 120);
  assert.ok(Math.abs(160 / FLOOR_ORDER_DENSITY.detail.aspect - 140) < 1e-9);
  assert.ok(Math.abs(120 / FLOOR_ORDER_DENSITY.compact.aspect - 88) < 1e-9);
  assert.ok(Math.abs(floorGridAspectRatio({ columns: 10, rows: 6 }, FLOOR_ORDER_DENSITY.compact.aspect) - 1200 / 528) < 1e-9);
  const css = readFileSync("styles/ui-system.css", "utf8");
  assert.match(css, /\.site-floor-viewport\[data-fit\] > \.site-floor-canvas\[data-floor-grid\] \{ min-width: calc\(var\(--floor-grid-size\) \* var\(--floor-min-cell/);
});

test("격자 룸의 주문 배치도는 손 도구 없이 폭에 맞추고 자세히/간단히를 고른다", () => {
  const source = readFileSync("app/mypage/menus/[menuId]/orders/OrderTableWorkspace.tsx", "utf8");
  assert.match(source, /<FloorPlanViewport key=\{room\.id\} name=\{room\.name\} fit=\{Boolean\(floorRoomGrid\(room\)\)\}>/);
  assert.match(source, /cell=\{FLOOR_ORDER_DENSITY\[density\]\}/);
  assert.match(source, /label: "자세히"[\s\S]*label: "간단히"/);
  const viewport = readFileSync("app/components/ui/floor-plan-viewport.tsx", "utf8");
  assert.match(viewport, /\{fit\?null:<div className="site-floor-viewport-tools">/);
});
