"use client";

import { Button } from "@/app/components/ui/button";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { QrCode } from "@/app/components/ui/site-icon";
import { ArrowUpRight } from "@/app/components/ui/site-arrow";
import { AmNotice, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { AmLayerSection } from "@/components/renewal/AmLayer";
import type { MenuQrDownloadData } from "@/lib/menu-qr-downloads";
import QrAddressActions from "./QrAddressActions";
import QrDownloadButton from "./QrDownloadButton";

/*
 * 2026-12-07: every "QR 다운로드" entry (My Menu card, editor 공개 설정, editor header) opens this dialog — 대표 메뉴 QR
 * plus 테이블별 QR — instead of downloading one picture at once. Only the buttons inside the dialog and the QR 관리
 * page download directly. `triggerLabel` / `triggerClassName` let a screen keep its own button look.
 */
export default function MenuQrDownloadModal({
  menuSiteId, menuName, disabled = false, disabledReason, className, showIcon = true, triggerLabel = "QR 관리", triggerClassName, triggerAriaLabel,
}: {
  menuSiteId: string;
  menuName: string;
  disabled?: boolean;
  disabledReason?: string | null;
  className?: string;
  showIcon?: boolean;
  triggerLabel?: string;
  /** Plain `<button>` with these classes (e.g. "am-btn am-btn-sm") instead of the shared Button. */
  triggerClassName?: string;
  triggerAriaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<MenuQrDownloadData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  useEffect(() => () => requestRef.current?.abort(), []);

  async function loadQrList() {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const response = await fetch(`/api/menu-sites/${encodeURIComponent(menuSiteId)}/qr`, {
        cache: "no-store", signal: controller.signal,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "QR 목록을 불러오지 못했습니다.");
      if (!controller.signal.aborted) setData(result);
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "QR 목록을 불러오지 못했습니다.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  const goManage = data?.canManageTables && data.tables.length === 0;
  function change(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) void loadQrList();
    else requestRef.current?.abort();
  }

  // 2026-12-04 renewal dialog: same data, links and download actions as before.
  return (
    <>
      {triggerClassName ? (
        <button type="button" disabled={disabled} title={disabled ? disabledReason ?? undefined : undefined} className={triggerClassName} aria-label={triggerAriaLabel} aria-haspopup="dialog" onClick={() => change(true)}>
          {showIcon ? <QrCode size={16} aria-hidden="true" /> : null}{triggerLabel}
        </button>
      ) : (
        <Button type="button" variant="outline" buttonWidth="full" disabled={disabled} title={disabled ? disabledReason ?? undefined : undefined} className={className} aria-label={triggerAriaLabel} aria-haspopup="dialog" onClick={() => change(true)}>
          {showIcon ? <QrCode aria-hidden="true" /> : null}<span>{triggerLabel}</span>
        </Button>
      )}
      <AmDialog open={open} onOpenChange={change} title="QR 관리" subtitle={menuName} size="lg" footer={
        <Link href={`/mypage/menus/${menuSiteId}/${goManage ? "tables" : "qr"}`} className={amButtonClass()} onClick={() => setOpen(false)}>
          {goManage ? "테이블 등록·관리로 이동" : "QR 관리로 이동"}<ArrowUpRight aria-hidden="true" />
        </Link>
      }>
        <div aria-live="polite" aria-busy={loading} style={{ display: "contents" }}>
          {loading ? (
            <p className="am-dialog-text" role="status">QR 목록을 불러오는 중이에요.</p>
          ) : error ? (
            <>
              <AmNotice tone="error" role="alert">{error}</AmNotice>
              <button type="button" onClick={() => void loadQrList()} className={amButtonClass()} style={{ justifySelf: "start" }}>다시 시도</button>
            </>
          ) : data ? (
            <>
              <AmLayerSection title="대표 메뉴 QR" plain>
                <p className="am-fine">매장 입구·포스터·SNS에서 메뉴판을 공유할 때 써요.</p>
                <QrAddressActions appearance="renewal" copyKey={`menu-modal-${menuSiteId}`} feedbackLabel="대표 메뉴" fileName={`arti-menu-${data.menuSite.slug}-qr.png`} path={`/menu/${encodeURIComponent(data.menuSite.slug)}`} publicBaseUrl={data.publicBaseUrl} disabled={!data.canDownloadRepresentativeQr} disabledReason={data.representativeQrDisabledReason} />
              </AmLayerSection>
              <AmLayerSection title="테이블별 QR">
                {data.tables.length > 0 ? (
                  <ul className="am-qr-tables">
                    {data.tables.map((table) => (
                      <li key={table.id}>
                        <span className="am-qr-table">
                          <b>{table.label}</b>
                          {table.status === "disabled" ? <span className="am-fine">비활성 테이블</span> : null}
                        </span>
                        <QrDownloadButton feedbackLabel={table.label} fileName={`arti-menu-${data.menuSite.slug}-${table.label}-qr.png`} path={table.qrPath} publicBaseUrl={data.publicBaseUrl} disabled={table.status !== "active"} disabledReason="비활성 테이블은 테이블 관리에서 활성화한 뒤 다운로드할 수 있습니다." className="am-btn am-btn-sm" />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="am-empty-line">{data.tableQrUnavailableReason ?? "등록된 테이블이 없습니다."}</p>
                )}
              </AmLayerSection>
            </>
          ) : null}
        </div>
      </AmDialog>
    </>
  );
}
