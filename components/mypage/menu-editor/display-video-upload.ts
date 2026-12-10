import {
  DISPLAY_VIDEO_UPLOAD_ACCEPTED_MIME_TYPES,
  DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB,
} from "@/lib/display-video-upload-policy";
import { createClient } from "@/lib/supabase/client";

/** Shared by the old page form and the renewal Display page pane: MP4 check + upload to /api/menu-videos. */
export function getDisplayVideoValidationMessage(file: File) {
  const acceptedMimeTypes = DISPLAY_VIDEO_UPLOAD_ACCEPTED_MIME_TYPES as readonly string[];
  const isMp4 = acceptedMimeTypes.includes(file.type) && file.name.trim().toLowerCase().endsWith(".mp4");
  if (!isMp4) return "MP4 파일만 업로드할 수 있습니다.";
  if (file.size > DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB * 1024 * 1024) {
    return `동영상 파일은 최대 ${DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB}MB까지 업로드할 수 있습니다.`;
  }
  return "";
}

/**
 * 1) 서버에 업로드 허가(권한·개수·크기 검사 + 일회용 주소)를 받고
 * 2) 파일은 브라우저에서 Supabase 저장소로 바로 올린다. Vercel 함수 요청 한도(4.5MB)를 거치지 않는다.
 */
export async function uploadDisplayVideo({ file, menuId, pageId }: { file: File; menuId: string; pageId: string }) {
  const response = await fetch("/api/menu-videos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ menuId, pageId, fileName: file.name, contentType: file.type, size: file.size }),
  });
  const result = (await response.json().catch(() => null)) as {
    ok?: boolean;
    message?: string;
    error?: string;
    bucket?: string | null;
    path?: string | null;
    token?: string | null;
    publicUrl?: string | null;
    cacheControl?: string | null;
  } | null;
  const serverErrorMessage = result?.message ?? result?.error;

  if (!response.ok || !result?.ok) {
    if (response.status === 401 || response.status === 403) throw new Error("동영상 파일 직접 업로드 권한이 없습니다.");
    if (response.status === 413) throw new Error(`동영상 파일은 최대 ${DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB}MB까지 업로드할 수 있습니다.`);
    if (serverErrorMessage) throw new Error(serverErrorMessage);
    throw new Error("동영상 업로드 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
  }
  if (!result.bucket || !result.path || !result.token || !result.publicUrl) {
    throw new Error("동영상 업로드 응답이 올바르지 않습니다.");
  }

  const { error } = await createClient()
    .storage.from(result.bucket)
    .uploadToSignedUrl(result.path, result.token, file, {
      contentType: file.type,
      cacheControl: result.cacheControl ?? undefined,
    });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("size") || message.includes("too large") || message.includes("exceeded")) {
      throw new Error(`동영상 파일은 최대 ${DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB}MB까지 업로드할 수 있습니다.`);
    }
    throw new Error("동영상 업로드 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
  }

  return { path: result.path, publicUrl: result.publicUrl };
}
