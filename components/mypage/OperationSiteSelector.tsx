"use client";

import { confirmUnsavedChanges } from "@/lib/unsaved-changes";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoadingState } from "@/app/components/ui/loading-state";
import { ChevronDown } from "@/app/components/ui/site-arrow";

export default function OperationSiteSelector({ selectedId, items, appearance = "default" }: {
  selectedId: string;
  items: Array<{ id: string; label: string; href: string }>;
  /** "renewal": store operations side menu (components/renewal/ops.css); the label is read out only. */
  appearance?: "default" | "renewal";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const change = (value: string) => {
    const item = items.find(item => item.id === value);
    if (item && item.id !== selectedId) void confirmUnsavedChanges().then(allowed => { if (allowed) startTransition(() => router.push(item.href)); });
  };
  // OpsSubC canvas: the menu name in 15px bold with a small chevron, no box. The native select lies invisibly over it,
  // so the press area and focus ring are only as wide as the name.
  if (appearance === "renewal") return <div className="am-ops-site-select">
    <label htmlFor="operation-menu-site" className="sr-only">운영할 메뉴판</label>
    <span className="am-ops-site-name" aria-hidden="true">{items.find(item => item.id === selectedId)?.label ?? "메뉴판 선택"}<ChevronDown size={16} aria-hidden="true" /></span>
    <select id="operation-menu-site" className="am-ops-site-native" value={selectedId} disabled={pending} aria-busy={pending} onChange={event => change(event.target.value)}>
      {items.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
    </select>
    {pending ? <LoadingState label="운영할 메뉴판을 불러오는 중입니다." inline /> : null}
  </div>;
  return (
    <div className="site-account-summary site-operations-site-selector">
      <div className="site-stack-copy site-operations-site-selector-field">
        <label htmlFor="operation-menu-site" className="type-label block">운영할 메뉴판</label>
        <div className="site-operations-site-selector-control">
          <select id="operation-menu-site" data-field-density="compact" className="site-field w-full min-w-0" value={selectedId} disabled={pending} aria-busy={pending}
            onChange={event => {
              const item = items.find(item => item.id === event.target.value);
              if (item && item.id !== selectedId) void confirmUnsavedChanges().then(allowed => { if (allowed) startTransition(() => router.push(item.href)); });
            }}>
            {items.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
          {pending ? <LoadingState label="운영할 메뉴판을 불러오는 중입니다." inline /> : null}
        </div>
      </div>
    </div>
  );
}
