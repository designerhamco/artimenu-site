import {
  DISPLAY_VIDEO_UPLOAD_ACCEPTED_MIME_TYPES,
  DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB,
} from "@/lib/display-video-upload-policy";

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

export async function uploadDisplayVideo({ file, menuId, pageId }: { file: File; menuId: string; pageId: string }) {
  const formData = new FormData();
  formData.set("file", file);
  formData.set("menuId", menuId);
  formData.set("pageId", pageId);

  const response = await fetch("/api/menu-videos", { method: "POST", body: formData });
  const result = (await response.json().catch(() => null)) as {
    ok?: boolean;
    message?: string;
    error?: string;
    path?: string | null;
    publicUrl?: string | null;
  } | null;
  const serverErrorMessage = result?.message ?? result?.error;

  if (!response.ok || !result?.ok) {
    if (response.status === 401 || response.status === 403) throw new Error("동영상 파일 직접 업로드 권한이 없습니다.");
    if (response.status === 413) throw new Error(`동영상 파일은 최대 ${DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB}MB까지 업로드할 수 있습니다.`);
    if (serverErrorMessage) throw new Error(serverErrorMessage);
    throw new Error("동영상 업로드 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
  }
  if (!result.path || !result.publicUrl) throw new Error("동영상 업로드 응답이 올바르지 않습니다.");
  return { path: result.path, publicUrl: result.publicUrl };
}
