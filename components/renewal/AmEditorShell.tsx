import Link from "next/link";
import AmLinkPending from "./AmLinkPending";
import type { ReactNode } from "react";

import { Eye, Globe, MoreHorizontal, QrCode } from "@/app/components/ui/site-icon";
import { amButtonClass, AmStatus } from "@/components/renewal";
import AmRail from "@/components/renewal/AmRail";
import AmStepBar from "@/components/renewal/AmStepBar";
import AmStickyFit from "@/components/renewal/AmStickyFit";
import { MenuImportTrigger } from "@/components/mypage/MenuImportDialog";

/** `{ dialog: "menu-import" }` (2026-12-07): opens the page's single 메뉴 가져오기 dialog instead of navigating. */
type ShellAction = { href: string } | { disabledReason: string } | null;
type DialogAction = ShellAction | { dialog: "menu-import" };

export type AmEditorShellProps = {
  name: string;
  status: { label: string; tone: "live" | "draft" | "neutral" };
  meta: string;
  address: string;
  copyButton: ReactNode;
  preview: ShellAction;
  publicMenu: ShellAction;
  qr: ShellAction;
  importMenu: DialogAction;
  credit?: ReactNode;
  /** PC store bar: who can edit this menu (owner viewers only), shown as overlapped avatars before the actions. */
  people?: ReactNode;
  notices?: ReactNode;
  steps: Array<{ label: string; href: string; active: boolean; disabledReason?: string }>;
  next?: { label: string; href: string };
  /** Wide tabs (메뉴판 구성, 디자인): PC collapses the step card into a 64px rail and drops the content cap. */
  wide?: boolean;
  /** Wide tabs: start with the rail expanded (remembered in a cookie by AmRail). */
  railOpen?: boolean;
  /** Hide the "n / 7 단계" title when the tab renders its own heading (메뉴판 구성 puts it in the structure card). */
  hideHead?: boolean;
  children: ReactNode;
};

function ActionButton({ action, children, primary = false, label, download = false, newWindow = false, className = "" }: {
  action: DialogAction; children: ReactNode; primary?: boolean; label?: string; download?: boolean; newWindow?: boolean; className?: string;
}) {
  if (!action) return null;
  const classes = `${amButtonClass({ variant: primary ? "primary" : "outline" })} am-side-action ${className}`.trim();
  if ("disabledReason" in action) return <button type="button" disabled title={action.disabledReason} className={classes} aria-label={label}>{children}</button>;
  if ("dialog" in action) return <MenuImportTrigger className={classes} label={label}>{children}</MenuImportTrigger>;
  if (download) return <a href={action.href} download className={classes} aria-label={label}>{children}</a>;
  return <Link href={action.href} className={classes} aria-label={label} {...(newWindow ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{children}</Link>;
}

/**
 * 시안 B (2026-12-01/02). PC: left step card (or a collapsed rail on wide tabs) + content column.
 * Tablet/phone: a separate sticky step bar under the GNB, then a compact store card and the content.
 * No live preview; 미리보기 opens the existing preview in a new window.
 */
export default function AmEditorShell(props: AmEditorShellProps) {
  const activeIndex = Math.max(0, props.steps.findIndex((step) => step.active));
  const active = props.steps[activeIndex];
  const identity = (
    <div className="am-side-identity">
      <p className="am-side-name">{props.name}</p>
      <div className="am-side-status">
        <AmStatus tone={props.status.tone}>{props.status.label}</AmStatus>
        <span className="am-side-meta">{props.meta}</span>
      </div>
      <p className="am-side-address"><span>{props.address}</span>{props.copyButton}</p>
    </div>
  );
  const stepList = (
    <nav className="am-steps-nav" aria-label="편집 단계">
      <ol className="am-steps">
        {props.steps.map((step, index) => (
          <li key={step.href}>
            {step.disabledReason ? (
              <span className="am-step" aria-disabled="true" title={step.disabledReason}><span className="am-step-dot">{index + 1}</span>{step.label}</span>
            ) : (
              <Link href={step.href} className="am-step" aria-current={step.active ? "step" : undefined}><span className="am-step-dot">{index + 1}</span>{step.label}<AmLinkPending /></Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
  const fullActions = (
    <div className="am-side-actions">
      <ActionButton action={props.preview} primary newWindow label="미리보기 (새 창)"><Eye size={16} aria-hidden="true" />미리보기<span aria-hidden="true">↗</span></ActionButton>
      <div className="am-side-actions-row">
        <ActionButton action={props.publicMenu} newWindow label="공개 메뉴판 (새 창)" className="am-hide-phone"><Globe size={16} aria-hidden="true" />공개 메뉴판</ActionButton>
        <ActionButton action={props.qr} download label="QR 다운로드" className="am-hide-phone"><QrCode size={16} aria-hidden="true" />QR</ActionButton>
        <ActionButton action={props.importMenu} className="am-pc-only">메뉴 가져오기</ActionButton>
        <details className="am-more am-compact-only">
          <summary className={amButtonClass({ size: "icon" })} aria-label="더보기"><MoreHorizontal size={20} aria-hidden="true" /></summary>
          <div className="am-more-panel">
            <ActionButton action={props.publicMenu} newWindow label="공개 메뉴판 (새 창)" className="am-phone-only"><Globe size={16} aria-hidden="true" />공개 메뉴판</ActionButton>
            <ActionButton action={props.qr} download label="QR 다운로드" className="am-phone-only"><QrCode size={16} aria-hidden="true" />QR</ActionButton>
            <ActionButton action={props.importMenu}>메뉴 가져오기</ActionButton>
            {props.credit && <div className="am-more-credit">{props.credit}</div>}
          </div>
        </details>
      </div>
      {props.credit && <div className="am-side-credit am-pc-only">{props.credit}</div>}
    </div>
  );
  const railCard = <>{identity}{stepList}{fullActions}</>;

  // PC (2026-12-02, 추천 A): store identity and shortcuts live in one bar under the GNB; the left card keeps only the steps.
  const barButton = (action: DialogAction, children: ReactNode, opts: { primary?: boolean; label?: string; download?: boolean; newWindow?: boolean } = {}) => {
    if (!action) return null;
    const className = amButtonClass({ variant: opts.primary ? "primary" : "outline", size: "sm" });
    if ("disabledReason" in action) return <button type="button" disabled title={action.disabledReason} className={className} aria-label={opts.label}>{children}</button>;
    if ("dialog" in action) return <MenuImportTrigger className={className} label={opts.label}>{children}</MenuImportTrigger>;
    if (opts.download) return <a href={action.href} download className={className} aria-label={opts.label}>{children}</a>;
    return <Link href={action.href} className={className} aria-label={opts.label} {...(opts.newWindow ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{children}</Link>;
  };
  const storeBar = (
    <div className="am-storebar" data-layout={props.wide ? "wide" : undefined}>
      <div className="am-storebar-in">
        <div className="am-storebar-id">
          <strong className="am-storebar-name">{props.name}</strong>
          <AmStatus tone={props.status.tone}>{props.status.label}</AmStatus>
          <span className="am-storebar-meta">{props.meta}</span>
          <span className="am-storebar-addr"><span>{props.address}</span>{props.copyButton}</span>
        </div>
        <div className="am-storebar-actions">
          {props.people}
          {props.credit && <span className="am-storebar-credit">{props.credit}</span>}
          {barButton(props.importMenu, "메뉴 가져오기")}
          {barButton(props.qr, <><QrCode size={16} aria-hidden="true" />QR</>, { download: true, label: "QR 다운로드" })}
          {barButton(props.publicMenu, <><Globe size={16} aria-hidden="true" />공개 메뉴판</>, { newWindow: true, label: "공개 메뉴판 (새 창)" })}
          {barButton(props.preview, <><Eye size={16} aria-hidden="true" />미리보기<span aria-hidden="true">↗</span></>, { primary: true, newWindow: true, label: "미리보기 (새 창)" })}
        </div>
      </div>
    </div>
  );

  return (
    <>
    {storeBar}
    <div className="am-shell" data-layout={props.wide ? "wide" : undefined}>
      <AmStepBar steps={props.steps} />
      <AmStickyFit key={props.wide ? "wide" : "narrow"} />
      {props.wide && (
        <AmRail steps={props.steps} preview={props.preview} publicMenu={props.publicMenu} qr={props.qr} initialOpen={props.railOpen}>{railCard}</AmRail>
      )}
      <aside className="am-side" aria-label="메뉴판 편집">
        {identity}
        {stepList}
        {fullActions}
      </aside>
      <div className="am-content">
        {props.notices}
        {!props.hideHead && (
          <div className="am-content-head">
            <p className="am-content-step">{activeIndex + 1} / {props.steps.length} 단계</p>
            <h1 className="am-content-title">{active?.label}</h1>
          </div>
        )}
        {props.children}
        {props.next && <div className="am-next"><Link href={props.next.href} className={amButtonClass()}>다음: {props.next.label} →<AmLinkPending /></Link></div>}
      </div>
    </div>
    </>
  );
}
