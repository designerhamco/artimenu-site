import Link from "next/link";
import type { ReactNode } from "react";

import { Eye, Globe, QrCode } from "@/app/components/ui/site-icon";
import { amButtonClass, AmStatus } from "@/components/renewal";

type ShellAction = { href: string } | { disabledReason: string } | null;

export type AmEditorShellProps = {
  name: string;
  status: { label: string; tone: "live" | "draft" | "neutral" };
  meta: string;
  address: string;
  copyButton: ReactNode;
  preview: ShellAction;
  publicMenu: ShellAction;
  qr: ShellAction;
  importMenu: ShellAction;
  credit?: ReactNode;
  notices?: ReactNode;
  steps: Array<{ label: string; href: string; active: boolean; disabledReason?: string }>;
  next?: { label: string; href: string };
  children: ReactNode;
};

function ActionButton({ action, children, primary = false, label, download = false, newWindow = false }: {
  action: ShellAction; children: ReactNode; primary?: boolean; label?: string; download?: boolean; newWindow?: boolean;
}) {
  if (!action) return null;
  const className = `${amButtonClass({ variant: primary ? "primary" : "outline" })} am-side-action`;
  if ("disabledReason" in action) return <button type="button" disabled title={action.disabledReason} className={className} aria-label={label}>{children}</button>;
  if (download) return <a href={action.href} download className={className} aria-label={label}>{children}</a>;
  return <Link href={action.href} className={className} aria-label={label} {...(newWindow ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{children}</Link>;
}

/** 시안 B (2026-12-01): left step menu card + content column. No live preview; 미리보기 opens a new window. */
export default function AmEditorShell(props: AmEditorShellProps) {
  const activeIndex = Math.max(0, props.steps.findIndex((step) => step.active));
  const active = props.steps[activeIndex];
  return (
    <div className="am-shell">
      <aside className="am-side" aria-label="메뉴판 편집">
        <div className="am-side-identity">
          <p className="am-side-name">{props.name}</p>
          <div className="am-side-status">
            <AmStatus tone={props.status.tone}>{props.status.label}</AmStatus>
            <span className="am-side-meta">{props.meta}</span>
          </div>
          <p className="am-side-address"><span>{props.address}</span>{props.copyButton}</p>
        </div>
        <nav className="am-steps-nav" aria-label="편집 단계">
          <ol className="am-steps">
            {props.steps.map((step, index) => (
              <li key={step.href}>
                {step.disabledReason ? (
                  <span className="am-step" aria-disabled="true" title={step.disabledReason}><span className="am-step-dot">{index + 1}</span>{step.label}</span>
                ) : (
                  <Link href={step.href} className="am-step" aria-current={step.active ? "step" : undefined}><span className="am-step-dot">{index + 1}</span>{step.label}</Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <div className="am-side-actions">
          <ActionButton action={props.preview} primary newWindow label="미리보기 (새 창)"><Eye size={16} aria-hidden="true" />미리보기<span aria-hidden="true">↗</span></ActionButton>
          <div className="am-side-actions-row">
            <ActionButton action={props.publicMenu} newWindow label="공개 메뉴판 (새 창)"><Globe size={16} aria-hidden="true" />공개 메뉴판</ActionButton>
            <ActionButton action={props.qr} download label="QR 다운로드"><QrCode size={16} aria-hidden="true" />QR</ActionButton>
            <ActionButton action={props.importMenu}>가져오기</ActionButton>
          </div>
          {props.credit && <div className="am-side-credit">{props.credit}</div>}
        </div>
      </aside>
      <div className="am-content">
        {props.notices}
        <div className="am-content-head">
          <p className="am-content-step">{activeIndex + 1} / {props.steps.length} 단계</p>
          <h1 className="am-content-title">{active?.label}</h1>
        </div>
        {props.children}
        {props.next && <div className="am-next"><Link href={props.next.href} className={amButtonClass()}>다음: {props.next.label} →</Link></div>}
      </div>
    </div>
  );
}
