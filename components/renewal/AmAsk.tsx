"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { amButtonClass } from "./index";
import AmDialog from "./AmDialog";

export type AmAskOptions = {
  title: string;
  /** What will happen, in one or two short sentences. */
  message: ReactNode;
  confirmLabel: string;
  /** "취소" unless the action itself is a cancellation (then "돌아가기"). */
  cancelLabel?: string;
  tone?: "primary" | "danger";
};

/**
 * Asks once in our own popup and answers with a promise (2026-12-30), instead of the browser's confirm window.
 * Render `dialog` outside any form: React events of the popup bubble to where it is rendered.
 */
export function useAmAsk(surface?: "ops") {
  const [question, setQuestion] = useState<AmAskOptions | null>(null);
  const [open, setOpen] = useState(false);
  const answer = useRef<((accepted: boolean) => void) | null>(null);

  const finish = useCallback((accepted: boolean) => {
    const done = answer.current;
    answer.current = null;
    setOpen(false);
    done?.(accepted);
  }, []);
  // Leaving the page while the popup is open counts as "no".
  useEffect(() => () => { answer.current?.(false); answer.current = null; }, []);

  const ask = useCallback((options: AmAskOptions) => new Promise<boolean>(resolve => {
    answer.current?.(false);
    answer.current = resolve;
    setQuestion(options);
    setOpen(true);
  }), []);

  const dialog = question ? (
    <AmDialog
      open={open}
      onOpenChange={next => { if (!next) finish(false); }}
      title={question.title}
      size="sm"
      surface={surface}
      footer={<>
        <button type="button" className={amButtonClass()} onClick={() => finish(false)}>{question.cancelLabel ?? "취소"}</button>
        <button type="button" className={amButtonClass({ variant: question.tone === "danger" ? "danger-fill" : "primary" })} onClick={() => finish(true)}>{question.confirmLabel}</button>
      </>}
    >
      <p className={surface === "ops" ? "am-pp-copy" : "am-dialog-text"}>{question.message}</p>
    </AmDialog>
  ) : null;

  return { ask, dialog };
}
