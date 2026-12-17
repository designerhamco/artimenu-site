"use client";

import "./renewal.css";
import "./account.css";
import "./ops-popup.css";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import type { ReactNode } from "react";

import { ChevronLeft } from "@/app/components/ui/site-arrow";
import { X } from "@/app/components/ui/site-icon";

/**
 * Renewal dialog (2026-12-04, 구독/결제 팝업 canvas). One layout for every account popup:
 * title (+ one subject line) at the top left, a single X at the top right, the content, then the
 * actions at the bottom right. Below 640px it becomes a bottom sheet with full-width actions.
 * The portal leaves the page's `.am` scope, so the overlay and the panel carry `.am` themselves.
 */
export default function AmDialog({ open, onOpenChange, title, subtitle, onBack, size = "md", surface, busy = false, children, footer, onCloseAutoFocus }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** What the dialog is about: a menu or product name. */
  subtitle?: ReactNode;
  /** Shows a back arrow before the title (second step inside the same dialog). */
  onBack?: () => void;
  /** "pos": the store-operations 주문 받기 popup, two columns up to 1120px wide and nearly full height. */
  size?: "sm" | "md" | "lg" | "wide" | "pos";
  /** "ops": a store-operations popup (2026-12-17, canvas PopupE): its own `am-pp-*` frame styled only in ops-popup.css. */
  surface?: "ops";
  /** While a request runs the dialog cannot be dismissed. */
  busy?: boolean;
  children: ReactNode;
  footer?: ReactNode;
  /** Where focus goes when the dialog closes (defaults to Radix behaviour). */
  onCloseAutoFocus?: (event: Event) => void;
}) {
  // Store-operations popups draw their own frame classes so no account or older ops rule reaches them.
  const k = surface === "ops"
    ? { overlay: "am am-pp-overlay", content: "am am-pp", head: "am-pp-head", heading: "am-pp-heading", title: "am-pp-title", subtitle: "am-pp-sub", icon: "am-pp-icon", body: "am-pp-body", foot: "am-pp-foot" }
    : { overlay: "am am-dialog-overlay", content: "am am-dialog", head: "am-dialog-head", heading: "am-dialog-heading", title: "am-dialog-title", subtitle: "am-dialog-subtitle", icon: "am-dialog-icon", body: "am-dialog-body", foot: "am-dialog-foot" };
  return (
    <DialogPrimitive.Root open={open} onOpenChange={next => { if (!busy || next) onOpenChange(next); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={k.overlay} data-surface={surface} />
        <DialogPrimitive.Content className={k.content} data-size={size} data-surface={surface} aria-describedby={undefined} onCloseAutoFocus={onCloseAutoFocus}
          // Focus the panel itself on open, not the X: a mouse or touch open no longer draws the keyboard ring on X (2026-12-14); Tab still reaches X first.
          onOpenAutoFocus={event => { event.preventDefault(); (event.currentTarget as HTMLElement).focus({ preventScroll: true }); }}>
          <div className={k.head}>
            {onBack ? <button type="button" className={k.icon} data-edge="start" aria-label="뒤로" disabled={busy} onClick={onBack}><ChevronLeft aria-hidden="true" /></button> : null}
            <div className={k.heading}>
              <DialogPrimitive.Title className={k.title}>{title}</DialogPrimitive.Title>
              {subtitle ? <p className={k.subtitle}>{subtitle}</p> : null}
            </div>
            <DialogPrimitive.Close className={k.icon} aria-label="닫기" disabled={busy}><X aria-hidden="true" /></DialogPrimitive.Close>
          </div>
          <div className={k.body}>{children}</div>
          {footer ? <div className={k.foot}>{footer}</div> : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
