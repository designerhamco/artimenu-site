import assert from "node:assert/strict";
import test from "node:test";
import { isPrintDeviceId, printStationsOffline } from "./print-station";

const now = Date.parse("2026-12-14T10:00:00Z");
const ago = (ms: number) => new Date(now - ms).toISOString();

test("자동 인쇄 기기가 2분 넘게 조용하면 꺼진 것으로 본다", () => {
  assert.deepEqual(printStationsOffline([], now), { offline: false, minutes: 0 });
  assert.deepEqual(printStationsOffline([ago(30_000)], now), { offline: false, minutes: 0 });
  assert.deepEqual(printStationsOffline([ago(5 * 60_000)], now), { offline: true, minutes: 5 });
  assert.deepEqual(printStationsOffline([ago(10 * 60_000), ago(20_000)], now), { offline: false, minutes: 0 });
});

test("하루 넘게 안 보인 기기는 잊어서 더는 알리지 않는다", () => {
  assert.deepEqual(printStationsOffline([ago(25 * 60 * 60_000)], now), { offline: false, minutes: 0 });
});

test("기기 번호는 영문·숫자 8~64자만 받는다", () => {
  assert.ok(isPrintDeviceId("a1b2c3d4e5"));
  for (const bad of ["short", "has space here", "x".repeat(65), 42, null]) assert.ok(!isPrintDeviceId(bad));
});
