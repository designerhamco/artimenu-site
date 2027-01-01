import assert from "node:assert/strict";
import test from "node:test";

import {
  BUSINESS_DOCUMENT_MAX_BYTES,
  createBusinessDocumentPath,
  detectBusinessDocumentType,
  getRequiredDocuments,
  isApplicantRelation,
  isOwnBusinessDocumentPath,
  isValidBirthDate,
  mergeBusinessDocuments,
  parseBusinessDocuments,
  validateBusinessDocumentFile,
  type BusinessDocumentKind,
} from "./purchase-application";
import { buildApplicationReceivedEmail, buildApplicationRejectedEmail } from "./purchase-application-emails";

const user = "d795dd7d-bd99-4e7e-a644-600e08643ddd";
const other = "1f0c6a52-6b0e-4d2d-9a3c-0b7e3c1d2e4f";
const document = (kind: BusinessDocumentKind, owner = user) => ({ kind, path: createBusinessDocumentPath(owner, "application/pdf"), name: `${kind}.pdf`, size: 10, type: "application/pdf" });

test("서류 경로는 본인 폴더 안의 정해진 형식만 받는다", () => {
  const path = createBusinessDocumentPath(user, "image/png");
  assert.match(path, /\.png$/);
  assert.equal(isOwnBusinessDocumentPath(user, path), true);
  for (const bad of [createBusinessDocumentPath(other, "image/png"), `${user}/../${path}`, `${path}?x=1`, path.replace(".png", ".svg"), 1, null]) {
    assert.equal(isOwnBusinessDocumentPath(user, bad), false, String(bad));
  }
});

test("대표자 본인은 위임장 없이 두 가지만 낸다", () => {
  assert.deepEqual(getRequiredDocuments("self"), ["registration", "representative_id"]);
  assert.deepEqual(getRequiredDocuments("employee"), ["registration", "delegation", "representative_id"]);
  assert.equal(isApplicantRelation("toString"), false);
});

test("다시 보낼 때는 바꾼 서류만 바뀌고 빠진 서류를 알려 준다", () => {
  const before = [document("registration"), document("delegation"), document("representative_id")];
  const changed = document("delegation");
  const merged = mergeBusinessDocuments("employee", before, [changed]);
  assert.deepEqual(merged.documents.map(item => item.path), [before[0].path, changed.path, before[2].path]);
  assert.deepEqual(merged.missing, []);
  assert.deepEqual(mergeBusinessDocuments("employee", [], [changed]).missing, ["registration", "representative_id"]);
  assert.equal(mergeBusinessDocuments("self", before, []).documents.length, 2);
});

test("모양이 틀린 서류는 읽지 않고 종류마다 하나만 남긴다", () => {
  const last = document("registration");
  const parsed = parseBusinessDocuments([null, { kind: "other", path: last.path }, { kind: "delegation", path: "a/b.pdf" }, document("registration"), last]);
  assert.deepEqual(parsed.map(item => item.path), [last.path]);
  assert.deepEqual(parseBusinessDocuments("[]"), []);
});

test("파일 형식은 내용으로 보고 크기는 10MB까지다", () => {
  assert.equal(detectBusinessDocumentType(new TextEncoder().encode("%PDF-1.7")), "application/pdf");
  assert.equal(detectBusinessDocumentType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(detectBusinessDocumentType(new TextEncoder().encode("<html>")), null);
  assert.equal(validateBusinessDocumentFile({ type: "image/png", size: BUSINESS_DOCUMENT_MAX_BYTES }), null);
  assert.match(validateBusinessDocumentFile({ type: "image/png", size: BUSINESS_DOCUMENT_MAX_BYTES + 1 }) ?? "", /10MB/);
  assert.ok(validateBusinessDocumentFile({ type: "text/html", size: 10 }));
});

test("생년월일은 실제 있는 지난 날짜만 받는다", () => {
  assert.equal(isValidBirthDate("1990-02-28"), true);
  for (const bad of ["1990-02-30", "19900228", "2999-01-01", "2090-01-01", ""]) assert.equal(isValidBirthDate(bad), false, bad);
});

test("메일은 입력값을 그대로 태그로 쓰지 않고, 운영자 메일에는 신청자 정보가 없다", () => {
  const rejected = buildApplicationRejectedEmail("https://example.com", "<b>카페</b>", "글자가 흐려요");
  assert.ok(rejected.html.includes("&lt;b&gt;카페"));
  assert.ok(rejected.text.includes("https://example.com/mypage?tab=menus"));
  assert.ok(buildApplicationReceivedEmail("https://example.com", "id-1").text.includes("/admin/purchase-applications?application=id-1"));
});
