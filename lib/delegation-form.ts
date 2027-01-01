import { APPLICANT_RELATION_LABELS, type ApplicantRelation } from "./purchase-application";

/** 위임장 양식에 미리 채울 값. 주소에 남지 않게 이 브라우저 탭에만 잠깐 둔다. */
export type DelegationFormValues = Partial<Record<"businessName" | "businessNumber" | "representative" | "applicant" | "applicantBirthDate" | "relation" | "applicantPhone", string>>;
const KEY = "artimenu:delegation-form";

export function getDelegationFormValues(
  order: Record<string, unknown>,
  applicant: { relation: ApplicantRelation; name: string; birthDate: string },
): DelegationFormValues {
  const text = (key: string) => (typeof order[key] === "string" ? (order[key] as string).trim() : "");
  return {
    businessName: text("businessName"),
    businessNumber: text("businessNumber").replace(/^(\d{3})-?(\d{2})-?(\d{5})$/, "$1-$2-$3"),
    representative: text("representativeName"),
    applicant: applicant.name.trim(),
    applicantBirthDate: applicant.birthDate,
    relation: applicant.relation === "self" ? "" : APPLICANT_RELATION_LABELS[applicant.relation],
    applicantPhone: text("buyerPhone"),
  };
}

export function saveDelegationFormValues(values: DelegationFormValues) {
  try { window.sessionStorage.setItem(KEY, JSON.stringify(values)); } catch { /* 빈 양식을 연다 */ }
}

export function readDelegationFormValues(): DelegationFormValues {
  try {
    const value: unknown = JSON.parse(window.sessionStorage.getItem(KEY) ?? "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value as DelegationFormValues : {};
  } catch { return {}; }
}
