"use client";

import { useId, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import AmDialog from "@/components/renewal/AmDialog";
import { AmField, AmSelect, amButtonClass } from "@/components/renewal";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { confirmUnsavedChanges } from "@/lib/unsaved-changes";
import type { OperationMenuTargetItem } from "@/lib/operation-menu-targets";

/** Store operations: a nav row or work-bar button that asks which menu to open (전체 메뉴판 · 설정). */
export default function OperationMenuTarget({ label, items, navigation = false, active = false, children }: {
  label: string;
  items: OperationMenuTargetItem[];
  navigation?: boolean;
  active?: boolean;
  /** Kept for callers: store operations always use the renewal look. */
  renewal?: boolean;
  children?: ReactNode;
}) {
  const id = useId(), formId = `${id}-form`, router = useRouter();
  const [open, setOpen] = useState(false), [selected, setSelected] = useState("");
  const [pending, start] = useTransition();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = items.find(item => item.id === selected);
    if (!target || pending) return;
    start(async () => {
      if (!(await confirmUnsavedChanges())) return;
      setOpen(false);
      router.push(target.href);
    });
  }
  const close = (next: boolean) => { setOpen(next); if (!next) setSelected(""); };
  return <>
    {navigation ? (
      <button type="button" className="am-ops-nav-item" data-active={active ? "true" : undefined} aria-current={active ? "page" : undefined} aria-label={label} disabled={!items.length} onClick={() => setOpen(true)}>{children}</button>
    ) : <button type="button" className="am-btn am-btn-sm" disabled={!items.length} onClick={() => setOpen(true)}>{children ?? label}</button>}
    <AmDialog open={open} onOpenChange={close} size="sm" surface="ops" title={label} busy={pending}
      footer={<>
        <button type="button" className={amButtonClass()} disabled={pending} onClick={() => close(false)}>취소</button>
        <button type="submit" form={formId} className={amButtonClass({ variant: "primary" })} disabled={!selected || pending}>{pending ? <LoadingSpinner /> : null}{pending ? "이동 중" : "이동"}</button>
      </>}>
      <form id={formId} onSubmit={submit} aria-busy={pending}>
        <AmField htmlFor={id} label="관리할 메뉴판">
          <AmSelect id={id} value={selected} disabled={pending} onChange={event => setSelected(event.target.value)}>
            <option value="" disabled>메뉴판 선택</option>
            {items.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </AmSelect>
        </AmField>
      </form>
    </AmDialog>
  </>;
}
