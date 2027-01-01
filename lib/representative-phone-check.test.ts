import assert from "node:assert/strict";
import test from "node:test";

import { parseApplyDraft, splitIdentityReturn } from "./apply-form-draft";
import { createIdentityVerificationId, isIssuedIdentityVerificationId, isSamePersonName, readVerifiedName } from "./representative-phone-check";

const scope = { userId: "user-a", businessProfileId: "profile-a" };
const now = Date.parse("2027-01-02T00:00:00Z");
const minutes = (count: number) => now + count * 60_000;

test("identity verification ids fit KCP and belong to one account and business", () => {
  const id = createIdentityVerificationId("secret", scope, now);
  assert.match(id, /^[0-9a-z]{40}$/);
  assert.notEqual(id, createIdentityVerificationId("secret", scope, now));
  assert.equal(isIssuedIdentityVerificationId("secret", scope, id, minutes(29)), true);
  assert.equal(isIssuedIdentityVerificationId("secret", scope, id, minutes(31)), false);
  assert.equal(isIssuedIdentityVerificationId("secret", { ...scope, userId: "user-b" }, id, now), false);
  assert.equal(isIssuedIdentityVerificationId("secret", { ...scope, businessProfileId: "profile-b" }, id, now), false);
  assert.equal(isIssuedIdentityVerificationId("other", scope, id, now), false);
  assert.equal(isIssuedIdentityVerificationId("secret", scope, `z${id.slice(1)}`, now), false);
  assert.equal(isIssuedIdentityVerificationId("secret", scope, "", now), false);
});

test("names match regardless of spacing, case and unicode form, never when empty", () => {
  assert.equal(isSamePersonName("홍길동", " 홍 길동"), true);
  assert.equal(isSamePersonName("홍길동".normalize("NFD"), "홍길동"), true);
  assert.equal(isSamePersonName("Smith John", "SMITH JOHN"), true);
  assert.equal(isSamePersonName("홍길동", "홍길순"), false);
  assert.equal(isSamePersonName("홍길동", "홍길동외1명"), false);
  assert.equal(isSamePersonName(" ", ""), false);
});

test("only a finished verification on our own channel gives a name", () => {
  const payload = { status: "VERIFIED", id: "abc", channel: { type: "LIVE", key: "ours" }, verifiedCustomer: { name: " 홍길동 " } };
  const expected = { id: "abc", channelKey: "ours", allowTestChannel: false };
  assert.equal(readVerifiedName(payload, expected), "홍길동");
  assert.equal(readVerifiedName({ ...payload, status: "READY" }, expected), null);
  assert.equal(readVerifiedName({ ...payload, status: "FAILED" }, expected), null);
  assert.equal(readVerifiedName({ ...payload, id: "other" }, expected), null);
  assert.equal(readVerifiedName({ ...payload, channel: { type: "LIVE", key: "theirs" } }, expected), null);
  assert.equal(readVerifiedName({ ...payload, channel: undefined }, expected), null);
  const onTestChannel = { ...payload, channel: { type: "TEST", key: "ours" } };
  assert.equal(readVerifiedName(onTestChannel, expected), null);
  assert.equal(readVerifiedName(onTestChannel, { ...expected, allowTestChannel: true }), "홍길동");
  assert.equal(readVerifiedName(null, expected), null);
});

test("returning from the phone page keeps the address and reads the result once", () => {
  const before = splitIdentityReturn("https://example.test/apply/basic?design=a%20b&template=x");
  assert.equal(before.returned, null);
  const after = splitIdentityReturn(`${before.url}&identityVerificationId=abc&identityVerificationTxId=t&transactionType=IDENTITY_VERIFICATION`);
  assert.deepEqual(after.returned, { identityVerificationId: "abc", failed: false });
  assert.equal(after.path, before.path);
  assert.equal(after.url, before.url);
  const cancelled = splitIdentityReturn(`${before.url}&identityVerificationId=abc&code=FAILURE_TYPE_PG&message=cancel`);
  assert.equal(cancelled.returned?.failed, true);
  assert.equal(cancelled.url, before.url);
});

test("a saved form comes back only to the same account, page and half hour", () => {
  const raw = JSON.stringify({ userId: "a", path: "/apply/basic?x=1", savedAt: now, value: { form: 1 } });
  assert.deepEqual(parseApplyDraft(raw, "a", "/apply/basic?x=1", minutes(1)), { form: 1 });
  assert.equal(parseApplyDraft(raw, "b", "/apply/basic?x=1", minutes(1)), null);
  assert.equal(parseApplyDraft(raw, "a", "/apply/basic?x=2", minutes(1)), null);
  assert.equal(parseApplyDraft(raw, "a", "/apply/basic?x=1", minutes(31)), null);
  assert.equal(parseApplyDraft("{", "a", "/", now), null);
  assert.equal(parseApplyDraft(null, "a", "/", now), null);
});
