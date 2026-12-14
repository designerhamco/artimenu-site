/**
 * 1:1 문의 사진 첨부 규칙 (2026-12-14). 브라우저와 서버가 함께 쓴다.
 * - 문의 하나에 최대 3장, 고르는 원본은 한 장 10MB까지.
 * - 브라우저가 긴 쪽 2000px JPEG로 줄여 3MB 이하로 올리고, 서버가 다시 WebP로 만들며 위치 정보 같은 메타데이터를 지운다.
 * - 비공개 버킷 `inquiry-attachments` 의 `{user_id}/{uuid}.webp` 에만 저장한다.
 */

export const INQUIRY_ATTACHMENT_BUCKET = "inquiry-attachments";
export const INQUIRY_ATTACHMENT_MAX_COUNT = 3;
export const INQUIRY_ATTACHMENT_ORIGINAL_MAX_BYTES = 10 * 1024 * 1024;
export const INQUIRY_ATTACHMENT_UPLOAD_MAX_BYTES = 3 * 1024 * 1024;
export const INQUIRY_ATTACHMENT_MAX_EDGE = 2000;
/** 하루에 한 사람이 올릴 수 있는 사진 수 (장난성 대량 업로드 방지). */
export const INQUIRY_ATTACHMENT_DAILY_LIMIT = 30;
/** 화면에 보여 줄 서명 주소의 유효 시간(초). */
export const INQUIRY_ATTACHMENT_SIGNED_URL_SECONDS = 60 * 60;

export const INQUIRY_ATTACHMENT_ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif";
const ORIGINAL_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const NAME_MAX = 120;

export type InquiryAttachment = {
  path: string;
  name: string;
  size: number;
  width: number;
  height: number;
};

/** 화면에 보여 줄 때 서명 주소가 붙은 첨부. 주소를 만들지 못하면 url 은 null. */
export type InquiryAttachmentView = InquiryAttachment & { url: string | null };

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const PATH_PATTERN = new RegExp(`^(${UUID})/(${UUID})\\.webp$`, "i");

export function createInquiryAttachmentPath(userId: string) {
  return `${userId}/${crypto.randomUUID()}.webp`;
}

/** 이 사람의 폴더에 있는 정상 파일 경로인지. 다른 사람의 경로, 상위 폴더, 다른 확장자는 거절한다. */
export function isOwnInquiryAttachmentPath(userId: string, path: unknown): path is string {
  if (typeof path !== "string") return false;
  const match = PATH_PATTERN.exec(path);
  return Boolean(match && match[1].toLowerCase() === userId.toLowerCase());
}

export function getInquiryAttachmentFileName(path: string) {
  return path.slice(path.lastIndexOf("/") + 1);
}

function positiveInteger(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : null;
}

export function cleanInquiryAttachmentName(value: unknown) {
  const name = typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, "").trim() : "";
  return (name || "첨부 사진").slice(0, NAME_MAX);
}

function parseOne(value: unknown): InquiryAttachment | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (typeof record.path !== "string" || !PATH_PATTERN.test(record.path)) return null;
  const size = positiveInteger(record.size);
  const width = positiveInteger(record.width);
  const height = positiveInteger(record.height);
  if (!size || !width || !height) return null;
  return { path: record.path, name: cleanInquiryAttachmentName(record.name), size, width, height };
}

/** 저장된 값(jsonb)이나 폼 값을 읽는다. 모양이 틀린 항목은 빼고, 같은 경로는 한 번만, 최대 3개. */
export function parseInquiryAttachments(value: unknown): InquiryAttachment[] {
  let raw = value;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: InquiryAttachment[] = [];
  for (const item of raw) {
    const parsed = parseOne(item);
    if (!parsed || seen.has(parsed.path)) continue;
    seen.add(parsed.path);
    result.push(parsed);
    if (result.length >= INQUIRY_ATTACHMENT_MAX_COUNT) break;
  }
  return result;
}

/** 고른 원본 파일 확인. HEIC 처럼 형식이 비어 오는 경우는 확장자로 본다. */
export function validateInquiryAttachmentOriginal(file: { name: string; type: string; size: number }) {
  const type = file.type.toLowerCase();
  const heicByName = !type && /\.(heic|heif)$/i.test(file.name);
  if (!ORIGINAL_TYPES.includes(type) && !heicByName) {
    return "JPG, PNG, WebP, HEIC 사진만 올릴 수 있어요.";
  }
  if (file.size > INQUIRY_ATTACHMENT_ORIGINAL_MAX_BYTES) {
    return "사진은 한 장에 10MB까지 올릴 수 있어요.";
  }
  if (file.size <= 0) {
    return "빈 파일은 올릴 수 없어요.";
  }
  return null;
}

export function formatInquiryAttachmentSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  return `${Math.max(1, Math.round(bytes / 1024))}KB`;
}
