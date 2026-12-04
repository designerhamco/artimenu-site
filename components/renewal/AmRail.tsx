"use client";

import Link from "next/link";
import AmLinkPending from "./AmLinkPending";
import { useState, type ReactNode } from "react";

import { ChevronsLeft, ChevronsRight } from "@/app/components/ui/site-arrow";
import type { AmStep } from "@/components/renewal/AmStepBar";

type RailAction = { href: string } | { disabledReason: string } | null;

/** Cookie the editor page reads so an expanded rail stays expanded across tabs and reloads. */
const AM_RAIL_COOKIE = "am_rail_open";

/**
 * PC step rail for wide tabs (메뉴판 구성, 디자인), 2026-12-02: a 64px column with numbered steps that expands in place
 * into the full step card. The content column narrows instead of being covered, and the choice is remembered.
 */
/** preview/publicMenu/qr are kept for callers; the shortcuts now live in the top store bar. */
export default function AmRail({ steps, initialOpen = false, children }: {
  steps: AmStep[];
  preview: RailAction;
  publicMenu: RailAction;
  qr: RailAction;
  initialOpen?: boolean;
  /** The full step card shown while expanded. */
  children: ReactNode;
}) {
  const [open, setOpen] = useState(initialOpen);
  const toggle = (next: boolean) => {
    setOpen(next);
    document.cookie = `${AM_RAIL_COOKIE}=${next ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <div className="am-rail-wrap" data-open={open || undefined}>
      {open ? (
        <aside className="am-side" aria-label="메뉴판 편집">
          <button type="button" className="am-rail-collapse" aria-expanded="true" aria-label="단계 메뉴 접기" onClick={() => toggle(false)}>
            <ChevronsLeft size={20} aria-hidden="true" />접기
          </button>
          {children}
        </aside>
      ) : (
        <nav className="am-rail" aria-label="편집 단계 (접힘)">
          <button type="button" className="am-rail-toggle" aria-expanded="false" aria-label="단계 메뉴 펼치기" title="펼치기" onClick={() => toggle(true)}>
            <ChevronsRight size={20} aria-hidden="true" />
          </button>
          <span className="am-rail-divider" aria-hidden="true" />
          <ol className="am-rail-steps">
            {steps.map((step, index) => (
              <li key={step.href}>
                {step.disabledReason ? (
                  <span className="am-rail-step" aria-disabled="true" title={`${step.label} · ${step.disabledReason}`}>{index + 1}</span>
                ) : (
                  <Link href={step.href} className="am-rail-step" aria-current={step.active ? "step" : undefined} aria-label={`${index + 1}. ${step.label}`} data-label={step.label}>{index + 1}<AmLinkPending /></Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
    </div>
  );
}
