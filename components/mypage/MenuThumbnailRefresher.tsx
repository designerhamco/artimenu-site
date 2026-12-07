"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * 내 메뉴판 썸네일 (2026-12-07): 카드의 사진이 없거나 오래되면 서버에 다시 찍어 달라고 한 번 부탁한다.
 * 한 번에 하나씩 차례로 보내고, 새 사진이 생기면 화면을 새로 읽는다. 실패하면 템플릿 사진이 그대로 남는다.
 */
const queue: Array<() => Promise<void>> = [];
const requested = new Set<string>();
let running = false;
let refreshTimer: ReturnType<typeof setTimeout> | undefined;

async function drain() {
  if (running) return;
  running = true;
  while (queue.length) await queue.shift()!().catch(() => undefined);
  running = false;
}

export default function MenuThumbnailRefresher({ menuId }: { menuId: string }) {
  const router = useRouter();
  useEffect(() => {
    if (requested.has(menuId)) return;
    requested.add(menuId);
    queue.push(async () => {
      const response = await fetch(`/api/menu-thumbnails/${encodeURIComponent(menuId)}`, { method: "POST", cache: "no-store" });
      if (!response.ok) return;
      const result = await response.json().catch(() => null) as { status?: string } | null;
      if (result?.status !== "captured") return;
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => router.refresh(), 400);
    });
    void drain();
  }, [menuId, router]);
  return null;
}
