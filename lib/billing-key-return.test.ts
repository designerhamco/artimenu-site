import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

import { saveApplyDraft, splitPortOneReturn, takeApplyDraft } from "./apply-form-draft";
import { getBillingKeyWindowFields } from "./billing-key-window";
import { getOrCreateBusinessPurchaseAttempt } from "./business-purchase-attempt";

const PAGE = "https://example.test/apply/basic?template=x&design=a%2Bb";

function openTab(href: string, stored = new Map<string, string>()) {
  const sessionStorage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => { stored.set(key, value); },
    removeItem: (key: string) => { stored.delete(key); },
  };
  Object.defineProperty(globalThis, "window", { configurable: true, value: { location: { href }, sessionStorage } });
  return stored;
}

beforeEach(() => { openTab(PAGE); });
afterEach(() => { Reflect.deleteProperty(globalThis, "window"); });

test("the card window always gets a return address and a name", () => {
  const fields = getBillingKeyWindowFields("베이직 월 구독");
  assert.equal(fields.issueName, "베이직 월 구독");
  assert.match(fields.issueId, /^[0-9a-f]{32}$/);
  assert.notEqual(fields.issueId, getBillingKeyWindowFields("베이직 월 구독").issueId);
  assert.equal(new URL(fields.redirectUrl).searchParams.get("design"), "a+b");
});

test("a retry after a failed return does not carry the old result into the address", () => {
  openTab(`${PAGE}&billingKey=billing-key-1&code=FAILURE_TYPE_PG&message=x&pgCode=1&pgMessage=x&transactionType=ISSUE_BILLING_KEY`);
  assert.equal(getBillingKeyWindowFields("x").redirectUrl, splitPortOneReturn(PAGE).url);
});

test("the draft is found even though PortOne reorders the address", () => {
  const stored = openTab(PAGE);
  saveApplyDraft("user", splitPortOneReturn(PAGE).path, { form: 1 });
  const href = "https://example.test/apply/basic?billingKey=billing-key-1&design=a%2Bb&template=x&transactionType=ISSUE_BILLING_KEY";
  openTab(href, stored);
  const { path, url, returned } = splitPortOneReturn(href);
  assert.deepEqual(returned, { kind: "billing", id: "billing-key-1", failed: false });
  assert.equal(url.includes("billingKey"), false);
  assert.deepEqual(takeApplyDraft("user", path), { form: 1 });
  assert.equal(takeApplyDraft("user", path), null, "새로 고쳐도 같은 결과로 다시 시작하지 않는다");
});

test("a failed card registration is a failure even with a billing key", () => {
  const { returned } = splitPortOneReturn(`${PAGE}&billingKey=billing-key-1&code=FAILURE_TYPE_PG`);
  assert.deepEqual(returned, { kind: "billing", id: "billing-key-1", failed: true });
});

test("a payment return is told apart from a card registration", () => {
  const { returned, url } = splitPortOneReturn(`${PAGE}&paymentId=p1&txId=t1&transactionType=PAYMENT`);
  assert.deepEqual(returned, { kind: "payment", id: "p1", failed: false });
  assert.equal(url, splitPortOneReturn(PAGE).url);
});

test("the purchase number survives the trip so a retry cannot pay twice", () => {
  const stored = openTab(PAGE);
  const before = getOrCreateBusinessPurchaseAttempt("user:product:4900", null);
  openTab(`${PAGE}&billingKey=billing-key-1`, stored);
  assert.equal(getOrCreateBusinessPurchaseAttempt("user:product:4900", null), before);
});
