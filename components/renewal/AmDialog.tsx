"use client";

import "./renewal.css";
import "./account.css";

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
  /** "ops": a dialog opened inside store operations takes its rounded C values (ops.css), as the portal leaves the shell. */
  surface?: "ops";
  /** While a request runs the dialog cannot be dismissed. */
  busy?: boolean;
  children: ReactNode;
  footer?: ReactNode;
  /** Where focus goes when the dialog closes (defaults to Radix behaviour). */
  onCloseAutoFocus?: (event: Event) => void;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={next => { if (!busy || next) onOpenChange(next); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="am am-dialog-overlay" data-surface={surface} />
        <DialogPrimitive.Content className="am am-dialog" data-size={size} data-surface={surface} aria-describedby={undefined} onCloseAutoFocus={onCloseAutoFocus}
          // Focus the panel itself on open, not the X: a mouse or touch open no longer draws the keyboard ring on X (2026-12-14); Tab still reaches X first.
          onOpenAutoFocus={event => { event.preventDefault(); (event.currentTarget as HTMLElement).focus({ preventScroll: true }); }}>
          <div className="am-dialog-head">
            {onBack ? <button type="button" className="am-dialog-icon" data-edge="start" aria-label="뒤로" disabled={busy} onClick={onBack}><ChevronLeft aria-hidden="true" /></button> : null}
            <div className="am-dialog-heading">
              <DialogPrimitive.Title className="am-dialog-title">{title}</DialogPrimitive.Title>
              {subtitle ? <p className="am-dialog-subtitle">{subtitle}</p> : null}
            </div>
            <DialogPrimitive.Close className="am-dialog-icon" aria-label="닫기" disabled={busy}><X aria-hidden="true" /></DialogPrimitive.Close>
          </div>
          <div className="am-dialog-body">{children}</div>
          {footer ? <div className="am-dialog-foot">{footer}</div> : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
