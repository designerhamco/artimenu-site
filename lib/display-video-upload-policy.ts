import { normalizeMenuPageDisplaySettings } from "@/lib/display-page-settings";
import { displayPaymentProducts } from "@/lib/payments";
import { isTemplateSupportedForService } from "@/lib/template-types";

export const DISPLAY_VIDEO_UPLOAD_NAME = "동영상 파일 업로드";
export const DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES = 2;
export const DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB = 30;
export const DISPLAY_VIDEO_UPLOAD_RECOMMENDED_FILE_SIZE_MB = 20;
export const DISPLAY_VIDEO_UPLOAD_ACCEPTED_MIME_TYPES = ["video/mp4"] as const;
export const DISPLAY_VIDEO_UPLOAD_RECOMMENDED_DURATION = "5~15초";

const displayProductKeys = new Set(displayPaymentProducts.map((product) => product.product_key));

export function isDisplayVideoUploadIncluded({
  templateKey,
  productKey,
  accessReason,
  canEdit,
}: {
  templateKey: string | null | undefined;
  productKey: string | null | undefined;
  accessReason: string | null | undefined;
  canEdit: boolean | null | undefined;
}) {
  return Boolean(
    isTemplateSupportedForService(templateKey, "display") &&
      productKey &&
      displayProductKeys.has(productKey as (typeof displayPaymentProducts)[number]["product_key"]) &&
      accessReason === "active" &&
      canEdit,
  );
}

/** 저장 전 올렸다가 쓰이지 않은 파일은 이 시간이 지난 뒤에만 지운다(다른 창에서 아직 저장 전인 파일 보호). */
export const DISPLAY_VIDEO_ORPHAN_GRACE_MS = 24 * 60 * 60 * 1000;

export function getDisplayVideoFolder(menuId: string) {
  return `menu-sites/${menuId}/draft/display-videos`;
}

/** 페이지 설정들에서 직접 올린 영상 파일 경로를 중복 없이 모은다. */
export function getUploadedDisplayVideoPaths(settingsList: Iterable<unknown>) {
  const paths = new Set<string>();
  for (const settings of settingsList) {
    const videoPath = normalizeMenuPageDisplaySettings(settings).promotion.videoPath;
    if (videoPath) paths.add(videoPath);
  }
  return paths;
}

/** 한도 안이거나, 이미 한도를 넘긴 예전 메뉴판에서 개수가 늘지 않으면 허용한다. */
export function isDisplayVideoCountAllowed(nextCount: number, previousCount: number) {
  return nextCount <= DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES || nextCount <= previousCount;
}

/** 폴더 안 파일 중 어디에도 쓰이지 않고 유예 시간이 지난 파일 경로. 만든 시각을 모르면 지우지 않는다. */
export function getOrphanDisplayVideoPaths({
  folder,
  files,
  referencedPaths,
  nowMs,
}: {
  folder: string;
  files: Array<{ name: string; created_at?: string | null }>;
  referencedPaths: ReadonlySet<string>;
  nowMs: number;
}) {
  return files
    .filter((file) => file.name.toLowerCase().endsWith(".mp4"))
    .filter((file) => {
      const createdMs = file.created_at ? Date.parse(file.created_at) : Number.NaN;
      return Number.isFinite(createdMs) && nowMs - createdMs >= DISPLAY_VIDEO_ORPHAN_GRACE_MS;
    })
    .map((file) => `${folder}/${file.name}`)
    .filter((path) => !referencedPaths.has(path));
}

type StoredVideoFile = { name: string; metadata?: { size?: unknown; mimetype?: unknown } | null };

/**
 * 이번 저장에서 새로 쓰는 영상 파일이 이 메뉴판 폴더에 실제로 있고 MP4·최대 크기 안인지 확인한다.
 * 브라우저가 저장소로 바로 올리므로 크기·형식은 여기서 최종 확인한다. 문제가 없으면 null.
 */
export function getNewDisplayVideoFileProblem({
  folder,
  newPaths,
  files,
}: {
  folder: string;
  newPaths: Iterable<string>;
  files: StoredVideoFile[];
}): { path: string; reason: "foreign" | "missing" | "too_large" | "not_mp4" } | null {
  const byName = new Map(files.map((file) => [file.name, file]));
  for (const path of newPaths) {
    if (!path.startsWith(`${folder}/`)) return { path, reason: "foreign" };
    const file = byName.get(path.slice(folder.length + 1));
    if (!file) return { path, reason: "missing" };
    const size = typeof file.metadata?.size === "number" ? file.metadata.size : Number.NaN;
    if (!Number.isFinite(size) || size > DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB * 1024 * 1024) {
      return { path, reason: "too_large" };
    }
    if (!(DISPLAY_VIDEO_UPLOAD_ACCEPTED_MIME_TYPES as readonly unknown[]).includes(file.metadata?.mimetype)) {
      return { path, reason: "not_mp4" };
    }
  }
  return null;
}
