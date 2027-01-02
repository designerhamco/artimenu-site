/**
 * 내 메뉴판 카드 썸네일 (2026-12-07, 시안 A): 사장님이 저장한 메뉴판을 서버가 찍어 둔 화면.
 * 베이직 = 태블릿 가로 + 휴대폰, 다이닝 = 태블릿(커버), 디스플레이 = 천장형 TV 3대(앞쪽 페이지 3장).
 * 카드는 이 사진을 CSS 기기 틀 안에 넣어 보여주고, 사진이 없거나 오래되면 템플릿 사진을 쓴다.
 */
import { isDisplayMenuTemplate } from "./display-template-keys";
import { isAubeTableTemplate } from "@/lib/aube-table";

export const MENU_THUMBNAIL_VERSION = 1;
export const MENU_THUMBNAIL_STORAGE_PREFIX = "menu-thumbnails";
/** 잠금이 이보다 오래되면 실패한 것으로 보고 다시 찍을 수 있다. */
export const MENU_THUMBNAIL_CAPTURE_LOCK_MS = 2 * 60 * 1000;

export type MenuThumbnailKind = "basic" | "dining" | "display";
export type MenuThumbnailDevice = "tablet" | "mobile" | "pc";
export type MenuThumbnailShotName = "tablet" | "phone" | "screen1" | "screen2" | "screen3";

export type MenuThumbnailShot = {
  name: MenuThumbnailShotName;
  device: MenuThumbnailDevice;
  /** CSS px the menu is laid out at. */
  width: number;
  height: number;
  /** Below 1 the browser renders the same layout into a smaller picture. */
  scale: number;
  mobile: boolean;
  /** Display page index (0-based); the capture page wraps it over the visible pages. */
  page?: number;
};

export type MenuThumbnailFiles = {
  tablet?: string;
  phone?: string;
  screens?: string[];
};

export type MenuThumbnail = {
  version: number;
  capturedAt: string;
  kind: MenuThumbnailKind;
  files: MenuThumbnailFiles;
};

export function getMenuThumbnailKind(templateKey: string | null | undefined): MenuThumbnailKind {
  if (isDisplayMenuTemplate(templateKey)) return "display";
  if (isAubeTableTemplate(templateKey)) return "dining";
  return "basic";
}

export function getMenuThumbnailShots(kind: MenuThumbnailKind): MenuThumbnailShot[] {
  if (kind === "display") {
    return ([0, 1, 2] as const).map(page => ({
      name: `screen${page + 1}` as MenuThumbnailShotName, device: "pc", width: 1920, height: 1080, scale: 0.3, mobile: false, page,
    }));
  }
  if (kind === "dining") return [{ name: "tablet", device: "tablet", width: 1280, height: 800, scale: 0.55, mobile: false }];
  return [
    { name: "tablet", device: "tablet", width: 1180, height: 820, scale: 0.6, mobile: false },
    { name: "phone", device: "mobile", width: 390, height: 780, scale: 0.8, mobile: true },
  ];
}

function readPath(value: unknown, menuSiteId: string) {
  return typeof value === "string" && value.startsWith(`${MENU_THUMBNAIL_STORAGE_PREFIX}/${menuSiteId}/`) && !value.includes("..") ? value : undefined;
}

/** Reads the saved column; anything malformed or pointing outside this menu's folder is ignored. */
export function readMenuThumbnail(value: unknown, menuSiteId: string): MenuThumbnail | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  if (raw.version !== MENU_THUMBNAIL_VERSION || typeof raw.capturedAt !== "string" || Number.isNaN(Date.parse(raw.capturedAt))) return null;
  const kind = raw.kind === "basic" || raw.kind === "dining" || raw.kind === "display" ? raw.kind : null;
  const files = raw.files && typeof raw.files === "object" ? raw.files as Record<string, unknown> : null;
  if (!kind || !files) return null;
  const tablet = readPath(files.tablet, menuSiteId);
  const phone = readPath(files.phone, menuSiteId);
  const screens = Array.isArray(files.screens) ? files.screens.map(path => readPath(path, menuSiteId)).filter((path): path is string => Boolean(path)) : [];
  if (kind === "basic" && !(tablet && phone)) return null;
  if (kind === "dining" && !tablet) return null;
  if (kind === "display" && screens.length !== 3) return null;
  return { version: MENU_THUMBNAIL_VERSION, capturedAt: raw.capturedAt, kind, files: kind === "display" ? { screens } : kind === "dining" ? { tablet } : { tablet, phone } };
}

/** True when there is no usable picture, the template service changed, or the menu was saved after the picture was taken. */
export function isMenuThumbnailStale(thumbnail: MenuThumbnail | null, templateKey: string | null | undefined, contentChangedAt: string | null | undefined) {
  if (!thumbnail || thumbnail.kind !== getMenuThumbnailKind(templateKey)) return true;
  if (!contentChangedAt) return false;
  const changed = Date.parse(contentChangedAt);
  return Number.isFinite(changed) && changed > Date.parse(thumbnail.capturedAt);
}

export function listMenuThumbnailPaths(thumbnail: MenuThumbnail | null) {
  if (!thumbnail) return [];
  return [thumbnail.files.tablet, thumbnail.files.phone, ...(thumbnail.files.screens ?? [])].filter((path): path is string => Boolean(path));
}
