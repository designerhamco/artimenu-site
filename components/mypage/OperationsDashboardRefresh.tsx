"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import { RefreshButton } from "@/app/components/ui/refresh-button";
import { useRouter } from "next/navigation";

function updatedLabel(minutes: number) {
  return minutes < 1 ? "방금 업데이트" : `${minutes}분 전 업데이트`;
}

export default function OperationsDashboardRefresh({ title, action, live = false }: { title?: string; action?: ReactNode; live?: boolean } = {}) {
  const router = useRouter(), [pending, startRefresh] = useTransition();
  const [updatedAt, setUpdatedAt] = useState(() => Date.now()), [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const update = () => {
      if (document.visibilityState !== "visible" || pending) return;
      startRefresh(() => { router.refresh(); const stamp = Date.now(); setUpdatedAt(stamp); setNow(stamp); });
    };
    const timer = window.setInterval(update, 15_000);
    window.addEventListener("focus", update);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", update); };
  }, [pending, router]);
  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [live]);
  const refresh = () => startRefresh(() => { router.refresh(); const stamp = Date.now(); setUpdatedAt(stamp); setNow(stamp); });
  /* Store operations renewal B: "● 실시간 · n분 전 업데이트" on the title row; pressing it refreshes now. */
  if (live) return <button type="button" className="am-ops-live" aria-busy={pending} disabled={pending}
    onClick={refresh} title="지금 새로고침">
    실시간 · {pending ? "새로고침 중" : updatedLabel(Math.floor((now - updatedAt) / 60_000))}
  </button>;
  const control = <RefreshButton loading={pending} onClick={refresh} />;
  if (!title) return <div className="site-action-row" data-distribution="end">{control}</div>;
  return <div className="site-content-heading-row"><div className="site-action-row"><h3 className="type-subsection-title">{title}</h3>{control}</div>{action}</div>;
}
