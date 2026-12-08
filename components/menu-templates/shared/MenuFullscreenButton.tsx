"use client";

import { Maximize, Minimize } from "lucide-react";
import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";

import { getMenuPreviewAccessDevice, subscribeMenuPreviewAccess } from "@/lib/menu-preview-access-device";
import { useMenuText } from "./MenuLocaleScope";
import styles from "./MenuFullscreenButton.module.css";

/**
 * The 전체 화면 button of public menus (2026-12-08). Basic · Dining show one large black button floating at the top
 * centre over the menu ("floating"; it leaves once the page is fullscreen, since store screens are shown fullscreen);
 * Display keeps an icon + words button in its bottom controls ("viewer", 전체 화면 / 전체 화면 끝내기). Only the real public menu turns it on
 * (`MenuFullscreenScope`); previews, the editor, thumbnails and QR customer views keep it off.
 * It shows only on tablets, PCs and TVs whose browser lets a page go fullscreen, never on phones.
 */
const ScopeContext = createContext(false);

export function MenuFullscreenScope({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  return <ScopeContext.Provider value={enabled}>{children}</ScopeContext.Provider>;
}

type FullscreenDocument = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};
type FullscreenElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };

function fullscreenSupported() {
  const doc = document as FullscreenDocument;
  const root = document.documentElement as FullscreenElement;
  return Boolean((doc.fullscreenEnabled && root.requestFullscreen) || (doc.webkitFullscreenEnabled && root.webkitRequestFullscreen));
}
function currentFullscreenElement() {
  const doc = document as FullscreenDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function subscribe(onChange: () => void) {
  const unsubscribe = subscribeMenuPreviewAccess(onChange);
  document.addEventListener("fullscreenchange", onChange);
  document.addEventListener("webkitfullscreenchange", onChange);
  return () => {
    unsubscribe();
    document.removeEventListener("fullscreenchange", onChange);
    document.removeEventListener("webkitfullscreenchange", onChange);
  };
}
/** "off" = no button, else whether the page is fullscreen right now. */
function getSnapshot(): "off" | "window" | "full" {
  if (getMenuPreviewAccessDevice() === "phone" || !fullscreenSupported()) return "off";
  return currentFullscreenElement() ? "full" : "window";
}
const getServerSnapshot = () => "off" as const;

export function useMenuFullscreenState() {
  const enabled = useContext(ScopeContext);
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return enabled ? state : "off";
}
export function useMenuFullscreenAvailable() {
  return useMenuFullscreenState() !== "off";
}

async function toggleFullscreen() {
  const doc = document as FullscreenDocument;
  try {
    if (currentFullscreenElement()) {
      if (doc.exitFullscreen) await doc.exitFullscreen();
      else await doc.webkitExitFullscreen?.();
      return;
    }
    const root = document.documentElement as FullscreenElement;
    if (root.requestFullscreen) await root.requestFullscreen();
    else await root.webkitRequestFullscreen?.();
  } catch {
    // Some TV browsers refuse; the 이용가이드 then points to the browser's own 전체 화면 menu.
  }
}

export default function MenuFullscreenButton({ variant }: { variant: "floating" | "viewer" }) {
  const t = useMenuText();
  const state = useMenuFullscreenState();
  if (state === "off" || (variant === "floating" && state === "full")) return null;
  const label = state === "full" ? t("전체 화면 끝내기") : variant === "floating" ? t("전체 화면으로 보기") : t("전체 화면");
  const Icon = state === "full" ? Minimize : Maximize;
  return (
    <button
      type="button"
      className={styles.button}
      data-variant={variant}
      data-menu-fullscreen-button=""
      aria-label={label}
      aria-pressed={state === "full"}
      title={label}
      onClick={() => void toggleFullscreen()}
    >
      <Icon aria-hidden="true" strokeWidth={1.8} />
      <span>{variant === "floating" ? t("전체 화면으로 보기") : label}</span>
    </button>
  );
}
