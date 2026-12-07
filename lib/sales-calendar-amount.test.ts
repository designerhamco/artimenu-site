import assert from "node:assert/strict";
import test from "node:test";

import { formatCalendarAmount } from "@/components/mypage/StoreSalesSummary";

test("매출 달력 칸은 금액을 짧게 쓴다", () => {
  assert.equal(formatCalendarAmount(0), "");
  assert.equal(formatCalendarAmount(8_000), "8,000원");
  assert.equal(formatCalendarAmount(354_000), "35만");
  assert.equal(formatCalendarAmount(1_400_000), "1.4백만");
  assert.equal(formatCalendarAmount(2_950_000), "3백만");
  assert.equal(formatCalendarAmount(12_340_000), "12.3백만");
});
