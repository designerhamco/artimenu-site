"use client";

import { useState, useTransition, type ReactNode } from "react";

import { amButtonClass } from "./index";
import AmDialog from "./AmDialog";

/**
 * A small button that asks once before running a server action (2026-12-04, Staff canvas ④⑤).
 * The action receives the hidden `fields` as FormData, exactly as the bare form did before.
 */
export default function AmConfirmAction({ label, tone = "outline", disabled = false, title, subject, children, confirmLabel, cancelLabel = "취소", action, fields }: {
  /** Trigger text. */
  label: string;
  tone?: "outline" | "danger";
  disabled?: boolean;
  title: string;
  /** Who or what this is about. */
  subject?: ReactNode;
  /** What will happen, usually <AmPoints>. */
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  action: (formData: FormData) => Promise<void>;
  fields: Readonly<Record<string, string>>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function confirm() {
    if (pending) return;
    const formData = new FormData();
    for (const [name, value] of Object.entries(fields)) formData.set(name, value);
    // The action redirects back to the page; close either way so its result notice is visible.
    startTransition(async () => { try { await action(formData); } finally { setOpen(false); } });
  }

  return (
    <>
      <button type="button" className={amButtonClass({ size: "sm", variant: tone })} disabled={disabled} aria-haspopup="dialog" onClick={() => setOpen(true)}>{label}</button>
      <AmDialog
        open={open}
        onOpenChange={setOpen}
        title={title}
        subtitle={subject}
        size="sm"
        busy={pending}
        footer={<>
          <button type="button" className={amButtonClass()} disabled={pending} onClick={() => setOpen(false)}>{cancelLabel}</button>
          <button type="button" className={amButtonClass({ variant: "danger-fill" })} disabled={pending} onClick={confirm}>{pending ? "처리 중..." : confirmLabel}</button>
        </>}
      >
        {children}
      </AmDialog>
    </>
  );
}
