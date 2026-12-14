"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import AmDialog from "@/components/renewal/AmDialog";
import { amButtonClass } from "@/components/renewal";
import { AmOpsBrandMark } from "@/components/renewal/AmOpsShell";
import { ChevronRight } from "@/app/components/ui/site-arrow";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { confirmUnsavedChanges } from "@/lib/unsaved-changes";
import type { OperationMenuTargetItem } from "@/lib/operation-menu-targets";

/**
 * Store operations: a nav row or work-bar button that asks which menu to open (전체 메뉴판 · 설정). The menus are
 * listed as rows with their colour mark; one press opens that menu (2026-12-14 전체 메뉴판 검토, was select + 이동).
 */
export default function OperationMenuTarget({ label, items, navigation = false, active = false, children }: {
  label: string;
  items: OperationMenuTargetItem[];
  navigation?: boolean;
  active?: boolean;
  /** Kept for callers: store operations always use the renewal look. */
  renewal?: boolean;
  children?: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false), [going, setGoing] = useState("");
  const [pending, start] = useTransition();
  function go(target: OperationMenuTargetItem) {
    if (pending) return;
    setGoing(target.id);
    start(async () => {
      if (!(await confirmUnsavedChanges())) { setGoing(""); return; }
      setOpen(false);
      router.push(target.href);
    });
  }
  const close = (next: boolean) => { setOpen(next); if (!next) setGoing(""); };
  return <>
    {navigation ? (
      <button type="button" className="am-ops-nav-item" data-active={active ? "true" : undefined} aria-current={active ? "page" : undefined} aria-label={label} disabled={!items.length} onClick={() => setOpen(true)}>{children}</button>
    ) : <button type="button" className="am-btn am-btn-sm" disabled={!items.length} onClick={() => setOpen(true)}>{children ?? label}</button>}
    <AmDialog open={open} onOpenChange={close} size="sm" surface="ops" title={label} subtitle="메뉴판을 골라 주세요" busy={pending}
      footer={<button type="button" className={amButtonClass()} disabled={pending} onClick={() => close(false)}>취소</button>}>
      <ul className="am-ops-picklist" aria-busy={pending}>
        {items.map(item => <li key={item.id}>
          <button type="button" className="am-ops-pick" disabled={pending} onClick={() => go(item)}>
            <AmOpsBrandMark name={item.label} colorKey={item.id}/>
            <b>{item.label}</b>
            {pending && going === item.id ? <LoadingSpinner/> : <ChevronRight aria-hidden="true"/>}
          </button>
        </li>)}
      </ul>
    </AmDialog>
  </>;
}
