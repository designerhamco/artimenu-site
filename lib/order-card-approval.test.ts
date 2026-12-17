import assert from "node:assert/strict";
import test from "node:test";
import { normalizeCardApprovalDate, normalizeCardApprovalNo, parseOrderCardApproval } from "./order-card-approval";

test("approval numbers are short ASCII letters and digits", () => {
  assert.equal(normalizeCardApprovalNo(" 48213377 "), "48213377");
  assert.equal(normalizeCardApprovalNo("AB12"), "AB12");
  assert.equal(normalizeCardApprovalNo("4821-3377"), null);
  assert.equal(normalizeCardApprovalNo("1".repeat(21)), null);
  assert.equal(normalizeCardApprovalNo(""), null);
});

test("approval days accept the payment app and date field forms", () => {
  assert.equal(normalizeCardApprovalDate("20261217"), "2026-12-17");
  assert.equal(normalizeCardApprovalDate("261217"), "2026-12-17");
  assert.equal(normalizeCardApprovalDate("2026-12-17"), "2026-12-17");
  assert.equal(normalizeCardApprovalDate("20261332"), null);
  assert.equal(normalizeCardApprovalDate("2026121"), null);
});

test("a payment form approval needs a number; a bad day or amount is dropped", () => {
  assert.deepEqual(parseOrderCardApproval({ approvalNo: "48213377", approvalDate: "20261217", amount: "14800" }),
    { approvalNo: "48213377", approvalDate: "2026-12-17", amount: 14800 });
  assert.deepEqual(parseOrderCardApproval({ approvalNo: "48213377", approvalDate: "x", amount: "-1" }),
    { approvalNo: "48213377", approvalDate: null, amount: null });
  assert.equal(parseOrderCardApproval({ approvalNo: "", approvalDate: "20261217", amount: "1" }), null);
});
