import assert from "node:assert/strict";
import test from "node:test";

import { ORDER_PHONE_RETENTION_DAYS, orderPhoneCutoff } from "./order-phone-retention";

test("phones are kept for 30 days from the order", () => {
  assert.equal(ORDER_PHONE_RETENTION_DAYS, 30);
  assert.equal(orderPhoneCutoff(new Date("2026-12-31T00:00:00.000Z")), "2026-12-01T00:00:00.000Z");
});
