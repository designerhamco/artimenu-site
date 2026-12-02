"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { ChevronsLeft, ChevronsRight } from "@/app/components/ui/site-arrow";
import { Eye, Globe, QrCode } from "@/app/components/ui/site-icon";
import type { AmStep } from "@/components/renewal/AmStepBar";

type RailAction = { href: string } | { disabledReason: string } | null;

function RailIcon({ action, label, children, primary = false, download = false }: { action: RailAction; label: string; children: ReactNode; primary?: boolean; download?: boolean }) {
  if (!action) return null;
  const className = primary ? "am-rail-icon am-rail-icon-primary" : "am-rail-icon";
  if ("disabledReason" in action) return <button type="button" disabled className={className} aria-label={label} title={action.disabledReason}>{children}</button>;
  if (download) return <a href={action.href} download className={className} aria-label={label} title={label}>{children}</a>;
  return <Link href={action.href} target="_blank" rel="noopener noreferrer" className={className} aria-label={label} title={label}>{children}</Link>;
}

/**
 * PC collapsed step rail (2026-12-02) for wide tabs such as 메뉴판 구성: 64px column with expand, numbered steps
 * and preview / public menu / QR icons. Expanding floats the full step card over the content without pushing it.
 */
export default function AmRail({ steps, preview, publicMenu, qr, children }: {
  steps: AmStep[];
  preview: RailAction;
  publicMenu: RailAction;
  qr: RailAction;
  /** The full step card shown while expanded. */
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); toggleRef.current?.focus(); } };
    const onPointer = (event: PointerEvent) => { if (panelRef.current && !panelRef.current.contains(event.target as Node) && !toggleRef.current?.contains(event.target as Node)) setOpen(false); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("pointerdown", onPointer); };
  }, [open]);

  return (
    <div className="am-rail-wrap">
      <nav className="am-rail" aria-label="편집 단계 (접힘)">
        <button ref={toggleRef} type="button" className="am-rail-toggle" aria-expanded={open} aria-label={open ? "단계 메뉴 접기" : "단계 메뉴 펼치기"} title={open ? "접기" : "펼치기"} onClick={() => setOpen((value) => !value)}>
          {open ? <ChevronsLeft size={20} aria-hidden="true" /> : <ChevronsRight size={20} aria-hidden="true" />}
        </button>
        <span className="am-rail-divider" aria-hidden="true" />
        <ol className="am-rail-steps">
          {steps.map((step, index) => (
            <li key={step.href}>
              {step.disabledReason ? (
                <span className="am-rail-step" aria-disabled="true" title={`${step.label} · ${step.disabledReason}`}>{index + 1}</span>
              ) : (
                <Link href={step.href} className="am-rail-step" aria-current={step.active ? "step" : undefined} aria-label={`${index + 1}. ${step.label}`} data-label={step.label}>{index + 1}</Link>
              )}
            </li>
          ))}
        </ol>
        <span className="am-rail-divider" aria-hidden="true" />
        <RailIcon action={preview} label="미리보기 (새 창)" primary><Eye size={20} aria-hidden="true" /></RailIcon>
        <RailIcon action={publicMenu} label="공개 메뉴판 (새 창)"><Globe size={20} aria-hidden="true" /></RailIcon>
        <RailIcon action={qr} label="QR 다운로드" download><QrCode size={20} aria-hidden="true" /></RailIcon>
      </nav>
      {open && <div ref={panelRef} className="am-rail-panel" role="dialog" aria-label="편집 단계">
        <button type="button" className="am-rail-collapse" aria-label="단계 메뉴 접기" onClick={() => { setOpen(false); toggleRef.current?.focus(); }}>
          <ChevronsLeft size={20} aria-hidden="true" />접기
        </button>
        {children}
      </div>}
    </div>
  );
}
