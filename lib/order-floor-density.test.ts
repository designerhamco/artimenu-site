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
  const css = readFileSync("components/renewal/ops-floor.css", "utf8");
  assert.match(css, /\.am-floor-vp\[data-fit\] > \.am-floor-canvas\[data-floor-grid\] \{ min-width: calc\(var\(--floor-grid-size\) \* var\(--floor-min-cell/);
});

test("격자 룸의 주문 배치도는 손 도구 없이 폭에 맞추고 자세히/간단히를 고른다", () => {
  const source = readFileSync("app/mypage/menus/[menuId]/orders/OrderTableWorkspace.tsx", "utf8");
  assert.match(source, /<FloorPlanViewport key=\{room\.id\} name=\{room\.name\} fit=\{Boolean\(floorRoomGrid\(room\)\)\}>/);
  assert.match(source, /cell=\{FLOOR_ORDER_DENSITY\[density\]\}/);
  assert.match(source, /label: "자세히"[\s\S]*label: "간단히"/);
  const viewport = readFileSync("app/components/ui/floor-plan-viewport.tsx", "utf8");
  assert.match(viewport, /\{fit\?null:<div className="am-floor-vp-tools">/);
});

test("주문 배치도는 남은 화면 높이를 채우고, 테이블을 고를 때만 서랍이 열린다 (OpsSubC 01 · 01-2)", () => {
  const source = readFileSync("app/mypage/menus/[menuId]/orders/OrderTableWorkspace.tsx", "utf8");
  const css = readFileSync("components/renewal/ops-work.css", "utf8");
  assert.match(source, /className="am-ops-ogrid"/);
  assert.match(source, /const drawer = wide && detail\n/);
  assert.doesNotMatch(source, /am-ops-drawer-empty/);
  assert.doesNotMatch(source, /refreshControl/);
  assert.match(css, /\.am-ops-orderbody\[data-fill\] \{ height: max\(440px, calc\(100dvh \/ var\(--ops-z, 1\) - var\(--ops-topbar, 60px\) - 88px\)\)/);
  assert.match(css, /minmax\(var\(--og-w\), 1fr\)/);
  // A short window keeps every row on screen: 자세히 rows go down to 112px (name, state, one menu line, amount).
  assert.match(css, /\.am-ops-ogrid \{ --og-w: 160px; --og-h: 112px;/);
  assert.match(css, /\[data-order-density="compact"\] > \.am-ops-ogrid \{ --og-w: 120px; --og-h: 88px; \}/);
});

test("테이블·키오스크 배치도도 주문 배치도처럼 한 화면을 채우고 넘치면 안에서 스크롤한다", () => {
  const css = readFileSync("components/renewal/ops-work.css", "utf8");
  assert.match(css, /\[data-ops-tables\]:has\(\.am-floor-vp\[data-fit\]\) \.am-ops-rooms-wrap \{ display: flex; flex-direction: column; height: max\(480px, calc\(100dvh \/ var\(--ops-z, 1\) - var\(--ops-topbar, 60px\) - 88px\)\); \}/);
  assert.match(css, /\[data-ops-tables\] \.am-floor-vp\[data-fit\] \{ flex: 1; min-height: 0; max-height: none; overflow: auto; \}/);
  assert.match(css, /aspect-ratio: auto !important; width: 100%; height: 100%;/);
});
