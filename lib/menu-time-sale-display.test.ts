import assert from "node:assert/strict";
import test from "node:test";

import { formatTimeSaleDigitalCountdownLabel } from "./menu-time-sale-display";

test("digital time-sale countdown always uses hours, minutes, and seconds", () => {
  const nowMs = Date.parse("2026-09-21T00:00:00.000Z");
  assert.equal(formatTimeSaleDigitalCountdownLabel(nowMs + 59 * 60_000 + 59_000, nowMs), "00:59:59");
  assert.equal(formatTimeSaleDigitalCountdownLabel(nowMs + 9_000, nowMs), "00:00:09");
});

test("digital time-sale countdown includes hours without losing fixed-width digits", () => {
  const nowMs = Date.parse("2026-09-21T00:00:00.000Z");
  assert.equal(formatTimeSaleDigitalCountdownLabel(nowMs + 60 * 60_000, nowMs), "01:00:00");
  assert.equal(formatTimeSaleDigitalCountdownLabel(nowMs + (2 * 3600 + 3 * 60 + 4) * 1000, nowMs), "02:03:04");
  assert.equal(formatTimeSaleDigitalCountdownLabel(nowMs - 1_000, nowMs), "00:00:00");
});

test("saved optional time-sale badge ink is validated without changing automatic legacy colors", async () => {
  const { getTimeSaleBadgeTextColorFromSettings, getTemplateTimeSaleBadgeTextColor } = await import("./menu-time-sales");
  assert.equal(getTimeSaleBadgeTextColorFromSettings({ badge_text_color: "#aabbcc" }), "#AABBCC");
  assert.equal(getTimeSaleBadgeTextColorFromSettings({ badge_text_color: "red" }), undefined);
  assert.equal(getTimeSaleBadgeTextColorFromSettings(null), undefined);
  assert.equal(getTimeSaleBadgeTextColorFromSettings({}), undefined);
  assert.equal(getTemplateTimeSaleBadgeTextColor("cafe_design_a", "#ffffff"), "#191C1B");
});

test("both countdown modes show the digital clock, with words kept for screen readers", async () => {
  const { getMenuTimeSaleAuxiliaryLabels } = await import("./menu-time-sale-display");
  const nowMs = Date.parse("2026-09-21T00:00:00.000Z");
  const sale = { scheduleType: "once" as const, startsAt: new Date(nowMs - 60_000).toISOString(), endsAt: new Date(nowMs + (42 * 60 + 18) * 1000).toISOString(), dailyStartTime: null, dailyEndTime: null, timezone: "Asia/Seoul", displayText: "오늘만 특가" };
  assert.deepEqual(getMenuTimeSaleAuxiliaryLabels({ ...sale, timeDisplayMode: "countdown" }, nowMs, "ko"), ["00:42:18"]);
  assert.deepEqual(getMenuTimeSaleAuxiliaryLabels({ ...sale, timeDisplayMode: "message_and_countdown" }, nowMs, "ko"), ["오늘만 특가", "00:42:18"]);
  assert.deepEqual(getMenuTimeSaleAuxiliaryLabels({ ...sale, timeDisplayMode: "countdown" }, nowMs, "ko", "words"), ["43분 남음"]);
});
