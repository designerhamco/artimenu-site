"use client";

import "./renewal.css";
import "./account.css";

import { useEffect, useId, useRef, type ReactNode } from "react";

import { X } from "@/app/components/ui/site-icon";

/** A titled block inside a dialog body, separated by a hairline. */
export function AmLayerSection({ title, plain = false, children }: { title: string; /** First block: no hairline above. */ plain?: boolean; children: ReactNode }) {
  return (
    <section className="am-cleanup-result" data-plain={plain || undefined} aria-label={title}>
      <h3 className="am-cleanup-heading">{title}</h3>
      {children}
    </section>
  );
}

/**
 * In-place renewal dialog (2026-12-04). Looks exactly like `AmDialog`, but renders where it is used
 * instead of in a portal, so buttons stay inside their form and inside the editor's own layers.
 * Use it for the editor's confirm and work popups; account pages use `AmDialog`.
 */
export default function AmLayer({ title, subtitle, onClose, size = "sm", busy = false, level = 1, children, footer }: {
  title: ReactNode;
  subtitle?: ReactNode;
  /** X, Escape and a click on the dimmed area. Ignored while `busy`. */
  onClose: () => void;
  size?: "sm" | "md" | "lg" | "wide";
  busy?: boolean;
  /** 2 puts the dialog above another open dialog. */
  level?: 1 | 2;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    return () => previous?.focus?.();
  }, []);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) { event.stopPropagation(); close.current(); }
    }
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [busy]);

  return (
    <div className="am-layer" data-level={level}>
      <div className="am am-dialog-overlay" onClick={() => { if (!busy) onClose(); }} />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="am am-dialog" data-size={size}>
        <div className="am-dialog-head">
          <div className="am-dialog-heading">
            <h2 id={titleId} className="am-dialog-title">{title}</h2>
            {subtitle ? <p className="am-dialog-subtitle">{subtitle}</p> : null}
          </div>
          <button type="button" className="am-dialog-icon" aria-label="닫기" disabled={busy} onClick={onClose}><X aria-hidden="true" /></button>
        </div>
        {children ? <div className="am-dialog-body">{children}</div> : <div className="am-dialog-gap" />}
        {footer ? <div className="am-dialog-foot">{footer}</div> : null}
      </div>
    </div>
  );
}
