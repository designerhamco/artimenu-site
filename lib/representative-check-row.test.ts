import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import RepresentativeCheckRow from "../components/purchase-application/RepresentativeCheckRow";
import type { PhoneCheckState } from "../components/purchase-application/useRepresentativePhoneCheck";

const row = (phoneState: PhoneCheckState) => renderToStaticMarkup(createElement(RepresentativeCheckRow, {
  phoneAvailable: true, phoneState, businessVerified: true, checked: false, representativeName: "홍길동",
  canSendDocuments: false, busy: false, onPhone: () => {}, onDocuments: () => {},
}));

test("a check that stays open for a while can be opened again", () => {
  assert.doesNotMatch(row({ type: "checking" }), /다시 열기/);
  const slow = row({ type: "checking", slow: true });
  assert.match(slow, /<button[^>]*disabled[^>]*>확인 중\.\.\./);
  assert.match(slow, /<button(?![^>]*disabled=)[^>]*>인증 창 다시 열기/);
});
