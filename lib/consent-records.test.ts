import assert from "node:assert/strict";
import test from "node:test";

import {
  CONSENT_POLICY_VERSION,
  hasAnyPreviousConsent,
  hasCurrentConsent,
  isConsentGatedPage,
  signUpAgreedToCurrentVersion,
} from "./consent-records";

test("current consent is read from app_metadata.consents", () => {
  assert.equal(hasCurrentConsent({ consents: { ...CONSENT_POLICY_VERSION } }), true);
  assert.equal(hasCurrentConsent({ consents: { terms: "2026-10-01", privacy: CONSENT_POLICY_VERSION.privacy } }), false);
  assert.equal(hasCurrentConsent({}), false);
  assert.equal(hasCurrentConsent(null), false);
});

test("sign-up metadata counts only for the current versions", () => {
  const base = { terms_accepted: true, privacy_accepted: true, terms_version: CONSENT_POLICY_VERSION.terms, privacy_version: CONSENT_POLICY_VERSION.privacy };
  assert.equal(signUpAgreedToCurrentVersion(base), true);
  assert.equal(signUpAgreedToCurrentVersion({ ...base, privacy_accepted: false }), false);
  assert.equal(signUpAgreedToCurrentVersion({ terms_accepted: true, privacy_accepted: true }), false);
});

test("previous consent decides the changed-terms wording", () => {
  assert.equal(hasAnyPreviousConsent({ consents: { terms: "old" } }, {}), true);
  assert.equal(hasAnyPreviousConsent({}, { terms_accepted: true }), true);
  assert.equal(hasAnyPreviousConsent({ provider: "kakao" }, { name: "x" }), false);
});

test("only account pages wait for consent", () => {
  assert.equal(isConsentGatedPage("/mypage"), true);
  assert.equal(isConsentGatedPage("/mypage/menus/1/edit"), true);
  assert.equal(isConsentGatedPage("/apply/basic"), true);
  assert.equal(isConsentGatedPage("/staff/invitations/x"), true);
  assert.equal(isConsentGatedPage("/menu/abc"), false);
  assert.equal(isConsentGatedPage("/mypages"), false);
  assert.equal(isConsentGatedPage("/terms"), false);
});
