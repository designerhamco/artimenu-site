import assert from "node:assert/strict";
import test from "node:test";

import {
  getSubscriptionRenewalQaAllowedIds,
  resolveSubscriptionRenewalPostExecution,
} from "./subscription-renewal-qa-execution";

const TARGET_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_ID = "22222222-2222-4222-8222-222222222222";

test("targeted dry-run remains read-only without an execution gate", () => {
  assert.deepEqual(resolveSubscriptionRenewalPostExecution({
    requestedExecute: false,
    requestedDryRun: true,
    rawTargetSubscriptionId: TARGET_ID,
    globalExecuteEnabled: false,
    qaExecuteEnabled: false,
    qaAllowedSubscriptionIds: [],
  }), {
    ok: true,
    execute: false,
    dryRun: true,
    targetSubscriptionId: TARGET_ID,
    requireTestBillingChannel: false,
    mode: "targeted_dry_run",
  });
});

test("targeted execution requires both its server gate and exact allowlist membership", () => {
  for (const input of [
    { qaExecuteEnabled: false, qaAllowedSubscriptionIds: [TARGET_ID] },
    { qaExecuteEnabled: true, qaAllowedSubscriptionIds: [OTHER_ID] },
    { qaExecuteEnabled: true, qaAllowedSubscriptionIds: [TARGET_ID, OTHER_ID] },
  ]) {
    const result = resolveSubscriptionRenewalPostExecution({
      requestedExecute: true,
      requestedDryRun: false,
      rawTargetSubscriptionId: TARGET_ID,
      globalExecuteEnabled: false,
      ...input,
    });
    assert.equal(result.ok, false);
  }
});

test("an allowlisted target can execute only through the TEST-channel path", () => {
  assert.deepEqual(resolveSubscriptionRenewalPostExecution({
    requestedExecute: true,
    requestedDryRun: false,
    rawTargetSubscriptionId: TARGET_ID,
    globalExecuteEnabled: false,
    qaExecuteEnabled: true,
    qaAllowedSubscriptionIds: [TARGET_ID],
  }), {
    ok: true,
    execute: true,
    dryRun: false,
    targetSubscriptionId: TARGET_ID,
    requireTestBillingChannel: true,
    mode: "targeted_test_execute",
  });
});

test("global POST execution cannot bypass the global execution gate", () => {
  const blocked = resolveSubscriptionRenewalPostExecution({
    requestedExecute: true,
    requestedDryRun: false,
    rawTargetSubscriptionId: undefined,
    globalExecuteEnabled: false,
    qaExecuteEnabled: true,
    qaAllowedSubscriptionIds: [TARGET_ID],
  });
  assert.equal(blocked.ok, false);

  const allowed = resolveSubscriptionRenewalPostExecution({
    requestedExecute: true,
    requestedDryRun: false,
    rawTargetSubscriptionId: undefined,
    globalExecuteEnabled: true,
    qaExecuteEnabled: false,
    qaAllowedSubscriptionIds: [],
  });
  assert.equal(allowed.ok, true);
  if (allowed.ok) assert.equal(allowed.mode, "global_execute");
});

test("QA allowlist accepts only canonical UUIDs and removes duplicates", () => {
  assert.deepEqual(
    getSubscriptionRenewalQaAllowedIds(` ${TARGET_ID},invalid,${TARGET_ID},${OTHER_ID} `),
    [TARGET_ID, OTHER_ID],
  );
});
