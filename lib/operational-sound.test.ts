import assert from "node:assert/strict";
import test from "node:test";
import { getDashboardBrowserNotificationPreferenceKey } from "./dashboard-arrival-alerts";
import { DEFAULT_OPERATIONAL_SOUND, OPERATIONAL_NOTIFY_ASK_SNOOZE_MS, detectOperationalBrowser, normalizeOperationalSound, notifyAskSnoozed, operationalSoundKey, readOperationalSound, saveOperationalSound, playOperationalSound, stopOperationalSound } from "./operational-sound";

test("알림음 설정은 종류별·매장별로 분리되고 손상된 저장값은 유한한 기본값으로 복구한다", () => {
  assert.notEqual(operationalSoundKey("one", "orders"), operationalSoundKey("one", "calls"));
  assert.notEqual(operationalSoundKey("one", "orders"), operationalSoundKey("two", "orders"));
  assert.deepEqual(normalizeOperationalSound({ tone: "bad", volume: NaN, repeat: Infinity }), { ...DEFAULT_OPERATIONAL_SOUND, receiveEnabled: false });
  assert.deepEqual(normalizeOperationalSound({ enabled: false, tone: "bell", volume: 900, repeat: 5 }), { receiveEnabled: false, enabled: false, tone: "bell", volume: 100, repeat: 5 });
  assert.equal(normalizeOperationalSound({ volume: -10 }).volume, 0);
  const storage = new Map<string, string>(), original = globalThis.window;
  Object.assign(globalThis, { window: { localStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) }, dispatchEvent: () => true } });
  try {
    saveOperationalSound("one", "orders", { ...DEFAULT_OPERATIONAL_SOUND, repeat: 3, volume: 25 });
    assert.equal(readOperationalSound("one", "orders").repeat, 3);
    assert.equal(readOperationalSound("one", "calls").repeat, 1);
    assert.equal(readOperationalSound("two", "orders").volume, 100); // No saved choice: 음량 100 (renewal C 알림 · 소리).
    storage.set(getDashboardBrowserNotificationPreferenceKey({ menuSiteId: "legacy", kind: "calls" }), "enabled");
    storage.set(operationalSoundKey("legacy", "calls"), JSON.stringify({ tone: "bell", volume: 25, repeat: 3 }));
    assert.equal(readOperationalSound("legacy", "calls").receiveEnabled, true);
    saveOperationalSound("legacy", "calls", { ...readOperationalSound("legacy", "calls"), receiveEnabled: false });
    assert.equal(readOperationalSound("legacy", "calls").receiveEnabled, false); // Explicit OFF wins over legacy opt-in.
    assert.equal(readOperationalSound("legacy", "orders").receiveEnabled, true); // Never chosen on this browser: on (2026-12-15).
    storage.set(operationalSoundKey("one", "orders"), "broken json");
    assert.deepEqual(readOperationalSound("one", "orders"), DEFAULT_OPERATIONAL_SOUND);
  } finally { Object.assign(globalThis, { window: original }); }
});

test("음량0·알림음OFF는 무음이며 미리듣기는 선택한 반복만 유한하게 예약한다", async () => {
  const original = globalThis.window, starts: number[] = [], levels: number[] = [];
  let created = 0;
  class AudioContextFixture {
    state = "running"; currentTime = 10; destination = {};
    constructor() { created++; }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime(value: number) { levels.push(value); } }, connect() {}, disconnect() {} }; }
    createOscillator() { return { type: "sine", frequency: { setValueAtTime() {} }, connect() {}, disconnect() {}, start(at: number) { starts.push(at); }, stop() {}, onended: null }; }
  }
  Object.assign(globalThis, { window: { AudioContext: AudioContextFixture } });
  try {
    assert.equal(await playOperationalSound({ ...DEFAULT_OPERATIONAL_SOUND, volume: 0 }), true);
    assert.equal(await playOperationalSound({ ...DEFAULT_OPERATIONAL_SOUND, enabled: false }), true);
    assert.equal(created, 0);
    assert.equal(await playOperationalSound({ ...DEFAULT_OPERATIONAL_SOUND, tone: "beep", volume: 25, repeat: 3 }), true);
    assert.equal(created, 1); assert.equal(starts.length, 3);
    assert.ok(starts.every(at => at >= 10 && at < 13));
    assert.ok(levels.every(value => value > 0 && value <= 0.045));
    stopOperationalSound();
  } finally { Object.assign(globalThis, { window: original }); }
});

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
