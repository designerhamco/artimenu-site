"use client";

import Link from "next/link";
import type { RefObject } from "react";
import { AmButton, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import type { OperationFeatureUpdateResult } from "@/app/mypage/operations/actions";

/** Results live outside the card flow so long failures never stretch the status grid. */
export default function OperationActionFeedback({ result, title, onClose, triggerRef, recovery }: {
  result: OperationFeatureUpdateResult | null;
  title: string;
  onClose: () => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
  recovery?: { href: string; label: string };
}) {
  return <>
    <ActionFeedbackToast message={result?.status === "success" ? result.message : null} eventKey={result} />
    <AmDialog open={result?.status === "error"} onOpenChange={open => { if (!open) onClose(); }} size="sm" surface="ops" title={title}
      onCloseAutoFocus={event => {
        event.preventDefault();
        const trigger = triggerRef.current;
        if (trigger && !trigger.disabled) trigger.focus();
        else trigger?.closest("article")?.querySelector<HTMLElement>("a[href], button:not(:disabled)")?.focus();
      }}
      footer={<>
        <AmButton variant={recovery ? "outline" : "primary"} onClick={onClose}>확인</AmButton>
        {recovery ? <Link href={recovery.href} onClick={onClose} className={amButtonClass({ variant: "primary" })}>{recovery.label}</Link> : null}
      </>}>
      <p className="am-pp-copy" role="alert">{result?.status === "error" ? result.message : ""}</p>
    </AmDialog>
  </>;
}
