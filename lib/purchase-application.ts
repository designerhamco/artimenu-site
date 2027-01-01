/**
 * 구매 신청과 대표자 확인 서류 (2027-01-01). 브라우저와 서버가 함께 쓰는 규칙.
 * 서류는 비공개 버킷의 `{user_id}/{uuid}.{확장자}` 에만 두고, 화면에는 짧은 서명 주소로만 보여 준다.
 */

export const BUSINESS_DOCUMENT_BUCKET = "business-documents";
export const BUSINESS_DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;
export const BUSINESS_DOCUMENT_ACCEPT = "image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf";
/** 하루에 한 사람이 올릴 수 있는 서류 수 */
export const BUSINESS_DOCUMENT_DAILY_LIMIT = 20;
export const BUSINESS_DOCUMENT_SIGNED_URL_SECONDS = 5 * 60;
/** 승인된 신청을 보관하는 날과, 결제를 한 번 알려 드리는 날 */
export const APPLICATION_KEEP_DAYS = 30;
export const APPLICATION_REMINDER_DAYS = 7;

export const BUSINESS_DOCUMENT_LABELS = {
  registration: "사업자등록증",
  delegation: "위임장",
  representative_id: "대표자 신분증",
} as const;
export type BusinessDocumentKind = keyof typeof BUSINESS_DOCUMENT_LABELS;

export const APPLICANT_RELATION_LABELS = {
  employee: "직원",
  family: "가족",
  co_representative: "공동대표",
  corporate_staff: "법인 담당자",
  self: "대표자 본인",
} as const;
export type ApplicantRelation = keyof typeof APPLICANT_RELATION_LABELS;

export const APPLICATION_STATUS_LABELS = {
  reviewing: "서류 확인 중",
  rejected: "서류를 다시 보내 주세요",
  approved: "확인 완료 · 결제만 남았어요",
  completed: "결제 완료",
  cancelled: "신청 취소",
  expired: "보관 기간 지남",
} as const;
export type PurchaseApplicationStatus = keyof typeof APPLICATION_STATUS_LABELS;
export const OPEN_APPLICATION_STATUSES = ["reviewing", "rejected", "approved"] as const satisfies readonly PurchaseApplicationStatus[];

export const APPLICATION_REJECT_REASONS = [
  "위임장에 대표자 서명이 없어요",
  "사업자등록증 내용이 신청 내용과 달라요",
  "글자가 흐려서 읽을 수 없어요",
  "필요한 서류가 빠졌어요",
] as const;
export const APPLICATION_REJECT_REASON_MAX = 200;

export type BusinessDocument = {
  kind: BusinessDocumentKind;
  path: string;
  name: string;
  size: number;
  type: string;
};

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "application/pdf": "pdf" };
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const PATH_PATTERN = new RegExp(`^(${UUID})/(${UUID})\\.(jpg|png|pdf)$`);

const has = <T extends object>(labels: T, value: unknown): value is keyof T => typeof value === "string" && Object.hasOwn(labels, value);
export const isApplicantRelation = (value: unknown): value is ApplicantRelation => has(APPLICANT_RELATION_LABELS, value);
export const isBusinessDocumentKind = (value: unknown): value is BusinessDocumentKind => has(BUSINESS_DOCUMENT_LABELS, value);

/** 대표자 본인은 위임장이 필요 없다. */
export function getRequiredDocuments(relation: ApplicantRelation): BusinessDocumentKind[] {
  return relation === "self" ? ["registration", "representative_id"] : ["registration", "delegation", "representative_id"];
}

export function validateBusinessDocumentFile(file: { type: string; size: number }) {
  if (!Object.hasOwn(EXTENSIONS, file.type)) return "JPG, PNG, PDF 파일만 올릴 수 있어요.";
  if (!Number.isFinite(file.size) || file.size <= 0) return "빈 파일은 올릴 수 없어요.";
  if (file.size > BUSINESS_DOCUMENT_MAX_BYTES) return "파일은 하나에 10MB까지 올릴 수 있어요.";
  return null;
}

export function createBusinessDocumentPath(userId: string, type: string) {
  return `${userId}/${crypto.randomUUID()}.${EXTENSIONS[type]}`;
}

export function isOwnBusinessDocumentPath(userId: string, path: unknown): path is string {
  return typeof path === "string" && PATH_PATTERN.exec(path)?.[1] === userId;
}

/** 파일 앞부분으로 실제 형식을 본다. 이름이나 브라우저가 알려 준 형식은 믿지 않는다. */
export function detectBusinessDocumentType(bytes: Uint8Array) {
  const starts = (...signature: number[]) => signature.every((byte, index) => bytes[index] === byte);
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return "application/pdf";
  return null;
}

/** 저장된 값이나 요청 값을 읽는다. 모양이 틀린 항목은 빼고, 서류 종류마다 하나만 남긴다. */
export function parseBusinessDocuments(value: unknown): BusinessDocument[] {
  if (!Array.isArray(value)) return [];
  const byKind = new Map<BusinessDocumentKind, BusinessDocument>();
  for (const item of value as Array<Partial<BusinessDocument> | null>) {
    if (!item || !isBusinessDocumentKind(item.kind) || typeof item.path !== "string" || !PATH_PATTERN.test(item.path)) continue;
    const name = typeof item.name === "string" ? item.name.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 120) : "";
    byKind.set(item.kind, {
      kind: item.kind,
      path: item.path,
      name: name || BUSINESS_DOCUMENT_LABELS[item.kind],
      size: typeof item.size === "number" && item.size > 0 ? item.size : 0,
      type: typeof item.type === "string" ? item.type : "",
    });
  }
  return [...byKind.values()];
}

/** 다시 보낼 때는 바꾼 서류만 새것으로, 나머지는 전에 보낸 것을 쓴다. 필요 없는 종류는 뺀다. */
export function mergeBusinessDocuments(relation: ApplicantRelation, previous: BusinessDocument[], next: BusinessDocument[]) {
  const all = new Map([...previous, ...next].map(document => [document.kind, document]));
  const required = getRequiredDocuments(relation);
  return {
    documents: required.flatMap(kind => all.get(kind) ?? []),
    missing: required.filter(kind => !all.has(kind)),
  };
}

/** YYYY-MM-DD 형식의 실제 날짜이고 오늘보다 앞선 날인지 */
export function isValidBirthDate(value: string, now = new Date()) {
  if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value && date < now;
}
