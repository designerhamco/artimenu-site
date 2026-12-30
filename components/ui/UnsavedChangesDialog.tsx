"use client";
import { useEffect, useRef, useState } from "react";
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter } from "@/app/components/ui/alert-dialog";
import { amButtonClass } from "@/components/renewal/button";
import { registerUnsavedChangesPrompt } from "@/lib/unsaved-changes";

export default function UnsavedChangesDialog() {
  const [mode, setMode] = useState<"dirty" | "pending" | null>(null);
  const resolve = useRef<((accepted: boolean) => void) | null>(null);
  const accepted = useRef(false), cancelFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const unregister = registerUnsavedChangesPrompt(pending => new Promise<boolean>(done => { const focused = document.activeElement;
      const selected = focused instanceof HTMLElement ? focused.closest('[role="tablist"]')?.querySelector('[role="tab"][aria-selected="true"]') : null;
      cancelFocus.current = selected instanceof HTMLElement ? selected : null;
      accepted.current = false; resolve.current = done; setMode(pending ? "pending" : "dirty"); }));
    return () => { unregister(); resolve.current?.(false); };
  }, []);
  function finish(next: boolean) { const done = resolve.current; if (!done) return; accepted.current = next; resolve.current = null; setMode(null); done(next); }
  return <AlertDialog open={mode !== null} onOpenChange={open => { if (!open) finish(false); }}>
    <AlertDialogContent onCloseAutoFocus={event => {
      // Automatic tabs select on focus: cancel must return to the current tab,
      // otherwise restoring the attempted tab can open the confirmation again.
      if (!accepted.current && cancelFocus.current?.isConnected) { event.preventDefault(); cancelFocus.current.focus(); }
    }}><AlertDialogHeader className="text-left">
      <AlertDialogTitle>{mode === "pending" ? "변경사항을 저장하고 있어요" : "저장하지 않고 이동할까요?"}</AlertDialogTitle>
      <AlertDialogDescription>{mode === "pending" ? "저장이 끝난 뒤 다시 이동해 주세요. 저장이 실패하면 입력한 내용은 그대로 유지돼요." : "저장하지 않은 배치와 입력 내용은 사라져요. 계속 편집하려면 ‘계속 편집’을 눌러 주세요."}</AlertDialogDescription>
    </AlertDialogHeader><AlertDialogFooter className="am-ask-foot">
      <AlertDialogPrimitive.Cancel className={amButtonClass()} onClick={() => finish(false)}>{mode === "pending" ? "확인" : "계속 편집"}</AlertDialogPrimitive.Cancel>
      {mode === "dirty" ? <AlertDialogPrimitive.Action className={amButtonClass({ variant: "primary" })} onClick={() => finish(true)}>저장하지 않고 이동</AlertDialogPrimitive.Action> : null}
    </AlertDialogFooter></AlertDialogContent>
  </AlertDialog>;
}
