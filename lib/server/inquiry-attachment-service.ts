import "server-only";

import {
  INQUIRY_ATTACHMENT_BUCKET,
  INQUIRY_ATTACHMENT_SIGNED_URL_SECONDS,
  getInquiryAttachmentFileName,
  isOwnInquiryAttachmentPath,
  type InquiryAttachment,
  type InquiryAttachmentView,
} from "@/lib/inquiry-attachments";
import { createAdminClient } from "@/lib/supabase/admin";

export { prepareInquiryAttachmentImage } from "@/lib/inquiry-attachment-image";

function storage() {
  return createAdminClient().storage.from(INQUIRY_ATTACHMENT_BUCKET);
}

export async function uploadInquiryAttachment(path: string, bytes: Uint8Array) {
  const { error } = await storage().upload(path, bytes, { contentType: "image/webp", cacheControl: "3600", upsert: false });
  if (error) throw error;
}

/** 이 사람 폴더에 있는 파일 이름과 만든 시각. 하루 한도와 "정말 올린 파일인지" 확인에 쓴다. */
export async function listInquiryAttachmentFiles(userId: string) {
  const files = new Map<string, string | null>();
  const { data, error } = await storage().list(userId, { limit: 1000, sortBy: { column: "created_at", order: "desc" } });
  if (error) throw error;
  for (const file of data ?? []) files.set(file.name, file.created_at ?? null);
  return files;
}

/**
 * 폼으로 온 첨부가 모두 이 사람 폴더에 실제로 있는지 확인한다. 하나라도 아니면 오류 문장을 돌려준다.
 */
export async function verifyOwnedInquiryAttachments(userId: string, attachments: InquiryAttachment[]) {
  if (attachments.length === 0) return null;
  if (attachments.some(attachment => !isOwnInquiryAttachmentPath(userId, attachment.path))) {
    return "첨부 사진을 확인하지 못했어요. 사진을 다시 올려 주세요.";
  }
  try {
    const files = await listInquiryAttachmentFiles(userId);
    const missing = attachments.some(attachment => !files.has(getInquiryAttachmentFileName(attachment.path)));
    return missing ? "올리지 못한 사진이 있어요. 사진을 다시 올려 주세요." : null;
  } catch {
    return "첨부 사진을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.";
  }
}

/** 지우기는 실패해도 문의 저장을 막지 않는다 (남은 파일은 나중에 정리). */
export async function removeInquiryAttachmentFiles(paths: string[]) {
  if (paths.length === 0) return;
  try {
    const { error } = await storage().remove(paths);
    if (error) console.warn("[inquiry-attachments] cleanup pending", { count: paths.length });
  } catch {
    console.warn("[inquiry-attachments] cleanup pending", { count: paths.length });
  }
}

/** 화면용 1시간 서명 주소를 한 번에 만든다. 실패한 사진은 url 이 null. */
export async function signInquiryAttachments(attachments: InquiryAttachment[]): Promise<InquiryAttachmentView[]> {
  if (attachments.length === 0) return [];
  const urls = new Map<string, string>();
  try {
    const { data } = await storage().createSignedUrls(attachments.map(attachment => attachment.path), INQUIRY_ATTACHMENT_SIGNED_URL_SECONDS);
    for (const item of data ?? []) {
      if (item.path && item.signedUrl && !item.error) urls.set(item.path, item.signedUrl);
    }
  } catch {
    console.warn("[inquiry-attachments] signing failed", { count: attachments.length });
  }
  return attachments.map(attachment => ({ ...attachment, url: urls.get(attachment.path) ?? null }));
}

/** 여러 문의의 첨부를 한 번의 요청으로 서명한다. */
export async function signInquiryAttachmentGroups<T extends { attachments: InquiryAttachment[] }>(items: T[]) {
  const all = items.flatMap(item => item.attachments);
  const signed = await signInquiryAttachments(all);
  const byPath = new Map(signed.map(view => [view.path, view]));
  return items.map(item => ({
    ...item,
    attachments: item.attachments.map(attachment => byPath.get(attachment.path) ?? { ...attachment, url: null }),
  }));
}
