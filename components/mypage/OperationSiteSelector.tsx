"use client";

import { confirmUnsavedChanges } from "@/lib/unsaved-changes";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoadingState } from "@/app/components/ui/loading-state";
import { ChevronDown } from "@/app/components/ui/site-arrow";

export default function OperationSiteSelector({ selectedId, items }: {
  selectedId: string;
  items: Array<{ id: string; label: string; href: string; group?: string }>;
  /** Kept for callers; store operations always use the renewal look (components/renewal/ops.css). */
  appearance?: "renewal";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const change = (value: string) => {
    const item = items.find(item => item.id === value);
    if (item && item.id !== selectedId) void confirmUnsavedChanges().then(allowed => { if (allowed) startTransition(() => router.push(item.href)); });
  };
  // OpsSubC canvas: the menu name in 15px bold with a small chevron, no box. The native select lies invisibly over it,
  // so the press area and focus ring are only as wide as the name.
  return <div className="am-ops-site-select">
    <label htmlFor="operation-menu-site" className="sr-only">운영할 메뉴판</label>
    <span className="am-ops-site-name" aria-hidden="true">{items.find(item => item.id === selectedId)?.label ?? "메뉴판 선택"}<ChevronDown size={16} aria-hidden="true" /></span>
    <select id="operation-menu-site" className="am-ops-site-native" value={selectedId} disabled={pending} aria-busy={pending} onChange={event => change(event.target.value)}>
      {items.filter(item => !item.group).map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
      {[...new Set(items.flatMap(item => item.group ? [item.group] : []))].map(group => <optgroup key={group} label={group}>
        {items.filter(item => item.group === group).map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
      </optgroup>)}
    </select>
    {pending ? <LoadingState label="운영할 메뉴판을 불러오는 중이에요." inline /> : null}
  </div>;
}
