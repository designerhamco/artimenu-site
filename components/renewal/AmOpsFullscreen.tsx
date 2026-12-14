"use client";

import { useSyncExternalStore } from "react";
import { Fullscreen, FullscreenExit } from "@/app/components/ui/site-icon";

/**
 * 전체 화면 (2026-12-14, user: "요약에 상단 오른쪽에 전체화면보기 버튼", other screens "아이콘 형식으로"): turns the whole
 * store-operations page into browser fullscreen and back. Shown only where the browser can do it (never phones);
 * Esc also leaves. `labelled` = icon + words (요약), otherwise an icon button with the name as its label.
 */
const subscribe = (change: () => void) => {
  document.addEventListener("fullscreenchange", change);
  return () => document.removeEventListener("fullscreenchange", change);
};
const readActive = () => Boolean(document.fullscreenElement);
const readSupported = () => Boolean(document.fullscreenEnabled) && !window.matchMedia("(max-width: 767px)").matches;
const never = () => () => undefined;
const no = () => false;

export default function AmOpsFullscreen({ labelled = false }: { labelled?: boolean }) {
  const supported = useSyncExternalStore(never, readSupported, no);
  const active = useSyncExternalStore(subscribe, readActive, no);
  if (!supported) return null;
  const label = active ? "전체 화면 끝내기" : "전체 화면";
  const toggle = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void document.documentElement.requestFullscreen().catch(() => undefined);
  };
  const Icon = active ? FullscreenExit : Fullscreen;
  return <button type="button" className="am-ops-fs" data-labelled={labelled ? "" : undefined} aria-pressed={active}
    aria-label={labelled ? undefined : label} title={label} onClick={toggle}>
    <Icon aria-hidden="true" />{labelled ? <span>{label}</span> : null}
  </button>;
}
