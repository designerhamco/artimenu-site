"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { OrderCallEntryConfig } from "./types";

const MAX_TIMEOUT_MS = 2_147_483_647;

/** 기간할인이 시작하거나 끝나는 순간 주문 목록을 새로 받아 장바구니 금액을 메뉴판과 맞춘다. 화면이 꺼져 있었으면 다시 켤 때 맞춘다. */
export function useOrderPriceRefresh(config: OrderCallEntryConfig) {
  const router = useRouter();
  useEffect(() => {
    if (config.previewOnly || config.mode !== "active" || !config.orderEnabled || config.priceChangesInMs == null) return;
    const changesAt = Date.now() + config.priceChangesInMs + 250;
    let done = false;
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      if (done) return;
      clearTimeout(timer);
      const left = changesAt - Date.now();
      if (left > 0) { timer = setTimeout(check, Math.min(left, MAX_TIMEOUT_MS)); return; }
      done = true;
      router.refresh();
    };
    timer = setTimeout(check, Math.min(config.priceChangesInMs + 250, MAX_TIMEOUT_MS));
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => { done = true; clearTimeout(timer); window.removeEventListener("focus", check); document.removeEventListener("visibilitychange", check); };
  }, [config, router]);
}
