"use client";

import Link from "next/link";
import AmLinkPending from "./AmLinkPending";
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

import { ChevronDown, ChevronLeft, ChevronRight } from "@/app/components/ui/site-arrow";
import { X } from "@/app/components/ui/site-icon";

export type AmStep = { label: string; href: string; active: boolean; disabledReason?: string };

/**
 * Tablet/phone step navigation (2026-12-02): a separate sticky bar under the GNB, so steps read as navigation
 * instead of part of the store card. Tablet: numbered underline tabs. Phone: ‹ current ⌄ › with a progress strip
 * and a bottom sheet listing every step.
 */
export default function AmStepBar({ steps }: { steps: AmStep[] }) {
  const [open, setOpen] = useState(false);
  const sheetId = useId();
  const activeIndex = Math.max(0, steps.findIndex((step) => step.active));
  const active = steps[activeIndex];
  const findEnabled = (from: number, direction: 1 | -1) => {
    for (let index = from + direction; index >= 0 && index < steps.length; index += direction) if (!steps[index].disabledReason) return steps[index];
    return undefined;
  };
  const previous = findEnabled(activeIndex, -1);
  const next = findEnabled(activeIndex, 1);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  return (
    <div className="am-stepbar">
      <nav className="am-stepbar-tabs" aria-label="편집 단계">
        <ol>
          {steps.map((step, index) => (
            <li key={step.href}>
              {step.disabledReason ? (
                <span className="am-stepbar-tab" aria-disabled="true" title={step.disabledReason}><span className="am-stepbar-num">{index + 1}</span>{step.label}</span>
              ) : (
                <Link href={step.href} className="am-stepbar-tab" aria-current={step.active ? "step" : undefined}><span className="am-stepbar-num">{index + 1}</span>{step.label}<AmLinkPending /></Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <div className="am-stepbar-compact">
        <div className="am-stepbar-row">
          {previous ? <Link href={previous.href} className="am-stepbar-arrow" aria-label={`이전 단계: ${previous.label}`}><ChevronLeft size={24} aria-hidden="true" /></Link> : <span className="am-stepbar-arrow" aria-hidden="true" />}
          <button type="button" className="am-stepbar-current" aria-haspopup="dialog" aria-expanded={open} aria-controls={sheetId} onClick={() => setOpen(true)}>
            <span className="am-stepbar-num" data-active="true">{activeIndex + 1}</span>
            <span className="am-stepbar-current-label">{active?.label}</span>
            <span className="am-stepbar-total">/ {steps.length}</span>
            <ChevronDown size={18} aria-hidden="true" />
          </button>
          {next ? <Link href={next.href} className="am-stepbar-arrow" aria-label={`다음 단계: ${next.label}`}><ChevronRight size={24} aria-hidden="true" /></Link> : <span className="am-stepbar-arrow" aria-hidden="true" />}
        </div>
        <div className="am-stepbar-progress" aria-hidden="true">
          {steps.map((step, index) => <i key={step.href} data-filled={index <= activeIndex || undefined} />)}
        </div>
      </div>
      {open && typeof document !== "undefined" && createPortal(
        // Portal to the editor root (still inside `.am`) so the sheet sits above the sticky bar and save bar.
        <div className="am-sheet-layer" onClick={() => setOpen(false)}>
          <section id={sheetId} role="dialog" aria-modal="true" aria-label="편집 단계 선택" className="am-sheet" onClick={(event) => event.stopPropagation()}>
            <span className="am-sheet-handle" aria-hidden="true" />
            <div className="am-sheet-head">
              <strong>편집 단계</strong>
              <button type="button" className="am-sheet-close" aria-label="닫기" onClick={() => setOpen(false)}><X size={20} aria-hidden="true" /></button>
            </div>
            <ol className="am-sheet-steps">
              {steps.map((step, index) => (
                <li key={step.href}>
                  {step.disabledReason ? (
                    <span className="am-sheet-step" aria-disabled="true"><span className="am-stepbar-num">{index + 1}</span>{step.label}<span className="am-sheet-meta">{step.disabledReason}</span></span>
                  ) : (
                    <Link href={step.href} className="am-sheet-step" aria-current={step.active ? "step" : undefined} onClick={() => setOpen(false)}>
                      <span className="am-stepbar-num">{index + 1}</span>{step.label}{step.active && <span className="am-sheet-meta">지금 편집 중</span>}<AmLinkPending />
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </div>,
        document.querySelector(".am.am-editor") ?? document.body,
      )}
    </div>
  );
}
