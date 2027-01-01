import assert from "node:assert/strict";
import test from "node:test";

import { catalogDesigns } from "./catalog-designs";
import { getDelegationFormValues } from "./delegation-form";
import { formatApplicationDate, toPurchaseApplicationView } from "./purchase-application-view";

const design = catalogDesigns.find(item => item.service === "basic")!;
const row = (order: unknown) => ({
  id: "1", status: "approved", slug: "my-cafe", order_payload: order, applicant_relation: "family",
  submitted_at: "2026-12-31T15:20:00Z", reject_reason: null, approved_until: null,
});

test("신청 카드는 신청할 때 고른 템플릿과 금액을 보여 준다", () => {
  const view = toPurchaseApplicationView(row({ menuName: "내 카페", template_key: design.templateKey, menuDesignId: design.id, amount: 14800, promotion: { originalAmount: 20800, discountAmount: 6000 } }));
  assert.equal(view.menuName, "내 카페");
  assert.equal(view.templateName, design.name);
  assert.deepEqual([view.regularAmount, view.discountAmount, view.amount], [20800, 6000, 14800]);
  assert.equal(view.relation, "family");
  assert.match(view.changeHref, /^\/apply\/basic\?.*&change=1$/);
});

test("신청 내용이 비어 있어도 카드를 그릴 수 있다", () => {
  const view = toPurchaseApplicationView(row(null));
  assert.equal(view.menuName, "my-cafe");
  assert.equal(view.amount, 0);
  assert.equal(view.changeHref, "/templates");
});

test("날짜는 한국 시각으로 적는다", () => {
  assert.equal(formatApplicationDate("2026-12-31T15:20:00Z", true), "2027.01.01 00:20");
  assert.equal(formatApplicationDate(null), "-");
});

test("위임장에는 아는 값만 채우고 대표자 본인은 관계를 비운다", () => {
  const order = { businessName: " 내 카페 ", businessNumber: "1234567890", representativeName: "홍길동", buyerPhone: "010-1234-5678" };
  const values = getDelegationFormValues(order, { relation: "employee", name: " 김하나 ", birthDate: "1995-08-15" });
  assert.equal(values.businessName, "내 카페");
  assert.equal(values.businessNumber, "123-45-67890");
  assert.equal(values.applicant, "김하나");
  assert.equal(values.relation, "직원");
  assert.equal(getDelegationFormValues(order, { relation: "self", name: "홍길동", birthDate: "" }).relation, "");
});
