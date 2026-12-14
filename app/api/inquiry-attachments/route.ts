import { NextResponse } from "next/server";

import { isDeletedAccountStatus } from "@/lib/account-status";
import {
  INQUIRY_ATTACHMENT_DAILY_LIMIT,
  INQUIRY_ATTACHMENT_UPLOAD_MAX_BYTES,
  cleanInquiryAttachmentName,
  createInquiryAttachmentPath,
  getInquiryAttachmentFileName,
  isOwnInquiryAttachmentPath,
  parseInquiryAttachments,
} from "@/lib/inquiry-attachments";
import { isSameOriginRequest } from "@/lib/same-origin-request";
import {
  listInquiryAttachmentFiles,
  prepareInquiryAttachmentImage,
  removeInquiryAttachmentFiles,
  signInquiryAttachments,
  uploadInquiryAttachment,
} from "@/lib/server/inquiry-attachment-service";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
const fail = (message: string, status: number) => NextResponse.json({ ok: false, message }, { status, headers });
const DAY_MS = 24 * 60 * 60 * 1000;

async function requireUser(request: Request) {
  if (!isSameOriginRequest(request)) return { error: fail("문의 화면에서 다시 시도해 주세요.", 403) } as const;
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { error: fail("로그인 후 다시 시도해 주세요.", 401) } as const;
  if (isDeletedAccountStatus(user.app_metadata)) return { error: fail("사진을 올릴 수 없는 계정이에요.", 403) } as const;
  return { supabase, user } as const;
}

/** 요청 본문을 한도까지만 읽는다 (브라우저가 이미 3MB 이하로 줄여 보낸다). */
async function readFile(request: Request) {
  const limit = INQUIRY_ATTACHMENT_UPLOAD_MAX_BYTES + 64 * 1024;
  const tooLarge = "사진이 너무 커요. 다시 골라 주세요.";
  if (Number(request.headers.get("content-length")) > limit) throw new Error(tooLarge);
  const reader = request.body?.getReader();
  if (!reader) throw new Error("사진을 골라 주세요.");
  const chunks: Uint8Array[] = [];
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > limit) {
      await reader.cancel();
      throw new Error(tooLarge);
    }
    chunks.push(value);
  }
  const form = await new Response(Buffer.concat(chunks), { headers: { "content-type": request.headers.get("content-type") ?? "" } }).formData();
  const files = form.getAll("file");
  if (files.length !== 1 || !(files[0] instanceof File)) throw new Error("사진 한 장을 골라 주세요.");
  const name = form.get("name");
  return { file: files[0], name: typeof name === "string" ? name : files[0].name };
}

/** 사진 한 장 올리기. 문의에 붙는 건 문의를 저장할 때다. */
export async function POST(request: Request) {
  const auth = await requireUser(request);
  if ("error" in auth) return auth.error;
  const { user } = auth;

  let upload: Awaited<ReturnType<typeof readFile>>;
  try {
    upload = await readFile(request);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "사진을 확인해 주세요.", 400);
  }

  try {
    const files = await listInquiryAttachmentFiles(user.id);
    const since = Date.now() - DAY_MS;
    const today = Array.from(files.values()).filter(createdAt => createdAt && new Date(createdAt).getTime() > since).length;
    if (today >= INQUIRY_ATTACHMENT_DAILY_LIMIT) {
      return fail("오늘은 사진을 더 올릴 수 없어요. 내일 다시 시도해 주세요.", 429);
    }
  } catch {
    return fail("사진을 올리지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  }

  let image: Awaited<ReturnType<typeof prepareInquiryAttachmentImage>>;
  try {
    image = await prepareInquiryAttachmentImage(new Uint8Array(await upload.file.arrayBuffer()));
  } catch (error) {
    return fail(error instanceof Error ? error.message : "사진을 읽을 수 없어요.", 400);
  }

  const path = createInquiryAttachmentPath(user.id);
  try {
    await uploadInquiryAttachment(path, image.bytes);
  } catch {
    return fail("사진을 올리지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  }

  const attachment = {
    path,
    name: cleanInquiryAttachmentName(upload.name),
    size: image.bytes.byteLength,
    width: image.width,
    height: image.height,
  };
  const [view] = await signInquiryAttachments([attachment]);
  return NextResponse.json({ ok: true, attachment: view }, { headers });
}

/**
 * 아직 문의에 붙지 않은 사진 지우기 (창에서 빼거나 취소할 때). 이미 문의에 붙은 사진은 문의를 저장할 때 지운다.
 */
export async function DELETE(request: Request) {
  const auth = await requireUser(request);
  if ("error" in auth) return auth.error;
  const { supabase, user } = auth;

  const body = (await request.json().catch(() => null)) as { paths?: unknown } | null;
  const paths = Array.isArray(body?.paths)
    ? Array.from(new Set(body.paths.filter((path): path is string => isOwnInquiryAttachmentPath(user.id, path)))).slice(0, 10)
    : [];
  if (paths.length === 0) return NextResponse.json({ ok: true }, { headers });

  const { data, error } = await supabase.from("inquiries").select("attachments").eq("user_id", user.id);
  if (error) return fail("사진을 지우지 못했어요.", 500);
  const attached = new Set(
    (data ?? []).flatMap(row => parseInquiryAttachments(row.attachments).map(attachment => getInquiryAttachmentFileName(attachment.path))),
  );
  await removeInquiryAttachmentFiles(paths.filter(path => !attached.has(getInquiryAttachmentFileName(path))));
  return NextResponse.json({ ok: true }, { headers });
}
