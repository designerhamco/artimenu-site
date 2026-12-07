import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_OPERATIONAL_SOUND, OPERATIONAL_NOTIFY_ASK_SNOOZE_MS, detectOperationalBrowser, normalizeOperationalSound, notifyAskSnoozed } from "./operational-sound";

test("알림 · 소리: 저장값이 없으면 음량 100, 저장한 음량은 그대로", () => {
  assert.equal(DEFAULT_OPERATIONAL_SOUND.volume, 100);
  assert.equal(normalizeOperationalSound({}).volume, 100);
  assert.equal(normalizeOperationalSound({ volume: 50 }).volume, 50);
  assert.equal(normalizeOperationalSound({ volume: 0 }).volume, 0);
});

test("다른 창 알림 묻기: 나중에는 7일 동안 다시 묻지 않는다", () => {
  const now = 1_000_000;
  assert.equal(OPERATIONAL_NOTIFY_ASK_SNOOZE_MS, 7 * 24 * 60 * 60 * 1000);
  assert.equal(notifyAskSnoozed(null, now), false);
  assert.equal(notifyAskSnoozed("abc", now), false);
  assert.equal(notifyAskSnoozed(String(now + 1), now), true);
  assert.equal(notifyAskSnoozed(String(now - 1), now), false);
});

test("켜는 방법은 지금 브라우저의 순서부터 연다", () => {
  assert.equal(detectOperationalBrowser("Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/120 Safari/537.36 Edg/120"), "edge");
  assert.equal(detectOperationalBrowser("Mozilla/5.0 (Linux; Android 14) SamsungBrowser/24.0 Chrome/117 Mobile Safari/537.36"), "samsung");
  assert.equal(detectOperationalBrowser("Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/120 Safari/537.36"), "chrome");
  assert.equal(detectOperationalBrowser("Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Version/17 Safari/605.1.15"), "safari");
});
