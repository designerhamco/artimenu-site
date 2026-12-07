import Link from "next/link";
import type { ReactNode } from "react";

import { Eye, Globe, QrCode } from "@/app/components/ui/site-icon";
import { amButtonClass, AmStatus } from "@/components/renewal";

type HeaderAction = { href: string } | { disabledReason: string } | null;

/** Renewal editor header (2026-12-01 시안 A): breadcrumb, title + status, meta line, actions, sticky underline tabs. */
export default function AmEditorHeader({ title, status, meta, address, copyButton, preview, publicMenu, qr, qrDialog, importMenu, credit, notices, tabs }: {
  title: string;
  status: { label: string; tone: "live" | "draft" | "neutral" };
  meta: string;
  address: string;
  copyButton: ReactNode;
  preview: HeaderAction;
  publicMenu: HeaderAction;
  qr: HeaderAction;
  /** 2026-12-07: the QR dialog trigger (MenuQrDownloadModal); wins over `qr`. */
  qrDialog?: ReactNode;
  importMenu: HeaderAction;
  credit?: ReactNode;
  /** Owner/permission/read-only notices shown between the header and tabs. */
  notices?: ReactNode;
  tabs: Array<{ label: string; href: string; active: boolean; disabledReason?: string }>;
}) {
  return (
    <>
      <header className="am-header">
        <div className="am-header-row">
          <div className="am-header-identity">
            <nav aria-label="현재 위치">
              <ol className="am-crumbs">
                <li><Link href="/mypage">마이페이지</Link></li>
                <li><Link href="/mypage?tab=menus">내 메뉴판</Link></li>
                <li aria-current="page">메뉴판 편집</li>
              </ol>
            </nav>
            <div className="am-title-row">
              <h1 className="am-title">{title}</h1>
              <AmStatus tone={status.tone}>{status.label}</AmStatus>
            </div>
            <p className="am-meta">
              <span>{meta} · </span>
              <span className="am-meta-address">{address}</span>
              {copyButton}
            </p>
          </div>
          <div className="am-header-actions">
            {preview && "href" in preview ? (
              <Link href={preview.href} target="_blank" rel="noopener noreferrer" className={amButtonClass({ variant: "primary" })} data-am-action="preview" aria-label="미리보기 (새 창)">
                <Eye size={16} aria-hidden="true" />미리보기<span aria-hidden="true">↗</span>
              </Link>
            ) : preview ? (
              <button type="button" disabled title={preview.disabledReason} className={amButtonClass({ variant: "primary" })} data-am-action="preview">
                <Eye size={16} aria-hidden="true" />미리보기
              </button>
            ) : null}
            <div className="am-header-secondary">
              {publicMenu && "href" in publicMenu ? (
                <Link href={publicMenu.href} target="_blank" rel="noopener noreferrer" className={amButtonClass()} aria-label="공개 메뉴판 (새 창)">
                  <Globe size={16} aria-hidden="true" />공개 메뉴판
                </Link>
              ) : publicMenu ? (
                <button type="button" disabled title={publicMenu.disabledReason} className={amButtonClass()}><Globe size={16} aria-hidden="true" />공개 메뉴판</button>
              ) : null}
              {qrDialog ? qrDialog : qr && "href" in qr ? (
                <a href={qr.href} download className={amButtonClass()} aria-label="QR 다운로드"><QrCode size={16} aria-hidden="true" />QR</a>
              ) : qr ? (
                <button type="button" disabled title={qr.disabledReason} className={amButtonClass()} aria-label="QR 다운로드"><QrCode size={16} aria-hidden="true" />QR</button>
              ) : null}
              {importMenu && "href" in importMenu ? (
                <Link href={importMenu.href} className={amButtonClass()}>
                  <span data-label="full">메뉴 가져오기·연결</span><span data-label="short" aria-hidden="true">가져오기</span>
                </Link>
              ) : importMenu ? (
                <button type="button" disabled title={importMenu.disabledReason} className={amButtonClass()}>
                  <span data-label="full">메뉴 가져오기·연결</span><span data-label="short" aria-hidden="true">가져오기</span>
                </button>
              ) : null}
            </div>
            {credit && <div className="am-header-credit">{credit}</div>}
          </div>
        </div>
      </header>
      {notices}
      <div className="am-tabs-band">
        <nav aria-label="메뉴 편집 설정">
          <ul className="am-tabs">
            {tabs.map((tab) => (
              <li key={tab.href}>
                {tab.disabledReason ? (
                  <span className="am-tab" aria-disabled="true" title={tab.disabledReason}>{tab.label}</span>
                ) : (
                  <Link href={tab.href} className="am-tab" aria-current={tab.active ? "page" : undefined}>{tab.label}</Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}
