"use client";

import { useEffect, useState, type RefObject } from "react";
import { DINING_PREVIEW_REQUEST, DINING_PREVIEW_SELECT, DINING_PREVIEW_STATE, type DiningPreviewState } from "@/lib/dining-preview";

/** Saved Dining design editor (2026-12-03): mirror the framed menu's current page and turn it from the toolbar. */
export function useDiningPreviewNavigation(iframeRef: RefObject<HTMLIFrameElement | null>, enabled: boolean, frameUrl: string) {
  const [state, setState] = useState<DiningPreviewState & { source: string }>();
  useEffect(() => {
    if (!enabled) return;
    const iframe = iframeRef.current;
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== iframe?.contentWindow || event.data?.type !== DINING_PREVIEW_STATE) return;
      const { index, labels, page } = event.data as DiningPreviewState;
      if (!Number.isInteger(index) || !Array.isArray(labels) || !labels.every((label) => typeof label === "string")) return;
      setState({ source: frameUrl, index, labels, ...(Number.isInteger(page) && page! >= 1 ? { page } : {}) });
    };
    const request = () => iframe?.contentWindow?.postMessage({ type: DINING_PREVIEW_REQUEST }, window.location.origin);
    window.addEventListener("message", receive);
    iframe?.addEventListener("load", request);
    request();
    return () => { window.removeEventListener("message", receive); iframe?.removeEventListener("load", request); };
  }, [iframeRef, enabled, frameUrl]);
  const select = (index: number) => iframeRef.current?.contentWindow?.postMessage({ type: DINING_PREVIEW_SELECT, index }, window.location.origin);
  return { state, ready: state?.source === frameUrl, select };
}
