"use client";

import type { ComponentProps } from "react";

import RepresentativeCheckRow from "@/components/purchase-application/RepresentativeCheckRow";
import { CheckBox } from "@/components/renewal/AmPurchaseApplication";

type Row = ComponentProps<typeof RepresentativeCheckRow>;

const base: Row = { phoneAvailable: true, phoneState: { type: "idle" }, businessVerified: true, checked: false, representativeName: "홍길동", canSendDocuments: true, busy: false, onPhone: () => {}, onDocuments: () => {} };
const states: Partial<Row>[] = [
  { businessVerified: false },
  {},
  { phoneState: { type: "checking" } },
  { phoneState: { type: "differs" } },
  { phoneState: { type: "failed", message: "인증 창이 닫혔거나 인증이 끝나지 않았어요." }, canSendDocuments: false },
  { checked: true, checkedAt: "2026-12-31T05:20:00Z" },
  { checked: true },
  { phoneAvailable: false },
];

/** 로컬 예시: 대표자 확인 한 줄의 모든 상태 */
export default function PhoneCheckStates() {
  return <div className="am am-pa-stack">{states.map((state, index) => <CheckBox key={index}><RepresentativeCheckRow {...base} {...state} /></CheckBox>)}</div>;
}
