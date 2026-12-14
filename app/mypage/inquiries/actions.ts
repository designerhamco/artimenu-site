"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
import { normalizeInquiryCategory } from "@/lib/inquiries";
import { parseInquiryAttachments, type InquiryAttachment } from "@/lib/inquiry-attachments";
import { removeInquiryAttachmentFiles, verifyOwnedInquiryAttachments } from "@/lib/server/inquiry-attachment-service";
import { createInAppNotificationOnce } from "@/lib/server/in-app-notification-service";

type InquiryInsert = Database["public"]["Tables"]["inquiries"]["Insert"];
type InquiryUpdate = Database["public"]["Tables"]["inquiries"]["Update"];
type InquiryInsertWithCategory = InquiryInsert & { category?: string };
type InquiryUpdateWithCategory = InquiryUpdate & { category?: string };

/** 문의 창이 보낸 첨부 목록. 창이 첨부 칸을 보내지 않았으면 null (그때는 첨부를 건드리지 않는다). */
function getAttachments(formData: FormData): InquiryAttachment[] | null {
  if (!formData.has("attachments")) return null;
  return parseInquiryAttachments(getString(formData, "attachments"));
}

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function getSafeReturnPath(formData: FormData) {
  const returnTo = getString(formData, "returnTo");

  if (
    returnTo === "/mypage/inquiries" ||
    returnTo.startsWith("/mypage/inquiries?") ||
    returnTo === "/mypage?tab=inquiries" ||
    returnTo.startsWith("/mypage?tab=inquiries&")
  ) {
    return returnTo;
  }

  return "/mypage/inquiries";
}

function withQuery(path: string, key: "error" | "message", value: string) {
  const [pathname, queryString] = path.split("?");
  const searchParams = new URLSearchParams(queryString ?? "");
  searchParams.set(key, value);

  return `${pathname}?${searchParams.toString()}`;
}

function revalidateInquiryViews() {
  revalidatePath("/mypage");
  revalidatePath("/mypage/inquiries");
}

function redirectWithError(formData: FormData, message: string): never {
  redirect(withQuery(getSafeReturnPath(formData), "error", message));
}

function redirectWithMessage(formData: FormData, message: string): never {
  redirect(withQuery(getSafeReturnPath(formData), "message", message));
}

async function createInquirySubmittedNotification(userId: string, inquiryId: string) {
  const result = await createInAppNotificationOnce({
    userId,
    inquiryId,
    eventType: "inquiry_submitted",
    title: "문의가 접수되었습니다.",
    message: "문의가 정상적으로 접수되었습니다. 답변이 등록되면 알림으로 알려드릴게요.",
    href: "/mypage?tab=inquiries",
    periodKey: `inquiry_submitted:${inquiryId}`,
  });

  if (!result.ok) {
    console.error("[inquiries] failed to create inquiry submitted notification", {
      userId,
      inquiryId,
      error: result.error,
    });
  }
}

export async function createInquiryAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/sign-in?next=${encodeURIComponent(getSafeReturnPath(formData))}`);
  }

  const title = getString(formData, "title");
  const message = getString(formData, "message");
  const category = normalizeInquiryCategory(getString(formData, "category"));

  if (!title) {
    redirectWithError(formData, "문의 제목을 입력해주세요.");
  }

  if (title.length > 120) {
    redirectWithError(formData, "문의 제목은 120자 이하로 입력해주세요.");
  }

  if (!message) {
    redirectWithError(formData, "문의 내용을 입력해주세요.");
  }

  const attachments = getAttachments(formData) ?? [];
  const attachmentError = await verifyOwnedInquiryAttachments(user.id, attachments);

  if (attachmentError) {
    redirectWithError(formData, attachmentError);
  }

  const inquiryId = crypto.randomUUID();
  const payload: InquiryInsertWithCategory = {
    id: inquiryId,
    user_id: user.id,
    title,
    message,
    category,
    status: "open",
    // 사진이 없으면 칸을 보내지 않는다 (첨부 칸이 생기기 전 DB에서도 그대로 저장되게).
    ...(attachments.length > 0 ? { attachments } : {}),
  };

  const { error } = await supabase.from("inquiries").insert(payload);

  if (error) {
    await removeInquiryAttachmentFiles(attachments.map(attachment => attachment.path));
    redirectWithError(formData, `문의 등록에 실패했습니다: ${error.message}`);
  }

  await createInquirySubmittedNotification(user.id, inquiryId);

  revalidateInquiryViews();
  redirectWithMessage(formData, "inquiry-created");
}

export async function updateInquiryAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/sign-in?next=${encodeURIComponent(getSafeReturnPath(formData))}`);
  }

  const inquiryId = getString(formData, "inquiryId");
  const title = getString(formData, "title");
  const message = getString(formData, "message");
  const category = normalizeInquiryCategory(getString(formData, "category"));

  if (!inquiryId) {
    redirectWithError(formData, "수정할 문의를 찾을 수 없습니다.");
  }

  if (!title) {
    redirectWithError(formData, "문의 제목을 입력해주세요.");
  }

  if (title.length > 120) {
    redirectWithError(formData, "문의 제목은 120자 이하로 입력해주세요.");
  }

  if (!message) {
    redirectWithError(formData, "문의 내용을 입력해주세요.");
  }

  const attachments = getAttachments(formData);
  let removedPaths: string[] = [];

  if (attachments) {
    const { data: current, error: currentError } = await supabase
      .from("inquiries")
      .select("attachments")
      .eq("id", inquiryId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (currentError || !current) {
      redirectWithError(formData, "수정할 문의를 찾을 수 없습니다.");
    }

    const attachmentError = await verifyOwnedInquiryAttachments(user.id, attachments);

    if (attachmentError) {
      redirectWithError(formData, attachmentError);
    }

    const kept = new Set(attachments.map(attachment => attachment.path));
    removedPaths = parseInquiryAttachments(current.attachments)
      .map(attachment => attachment.path)
      .filter(path => !kept.has(path));
  }

  const payload: InquiryUpdateWithCategory = {
    title,
    message,
    category,
    ...(attachments ? { attachments } : {}),
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from("inquiries")
    .update(payload)
    .eq("id", inquiryId)
    .eq("user_id", user.id);

  if (error) {
    redirectWithError(formData, `문의 수정에 실패했습니다: ${error.message}`);
  }

  // 저장된 뒤에만 뺀 사진을 지운다 (저장이 실패하면 사진은 그대로).
  await removeInquiryAttachmentFiles(removedPaths);

  revalidateInquiryViews();
  revalidatePath("/admin");
  redirectWithMessage(formData, "inquiry-updated");
}

export async function deleteInquiryAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/sign-in?next=${encodeURIComponent(getSafeReturnPath(formData))}`);
  }

  const inquiryId = getString(formData, "inquiryId");

  if (!inquiryId) {
    redirectWithError(formData, "삭제할 문의를 찾을 수 없습니다.");
  }

  // 첨부 칸이 아직 없는 DB에서는 읽기가 실패해도 문의 삭제는 그대로 한다.
  const { data: current } = await supabase
    .from("inquiries")
    .select("attachments")
    .eq("id", inquiryId)
    .eq("user_id", user.id)
    .maybeSingle();

  const { error } = await supabase
    .from("inquiries")
    .delete()
    .eq("id", inquiryId)
    .eq("user_id", user.id);

  if (error) {
    redirectWithError(formData, `문의 삭제에 실패했습니다: ${error.message}`);
  }

  await removeInquiryAttachmentFiles(parseInquiryAttachments(current?.attachments).map(attachment => attachment.path));

  revalidateInquiryViews();
  revalidatePath("/admin");
  redirectWithMessage(formData, "inquiry-deleted");
}
