"use client";
import Link from "next/link";
import MenuQrDownloadModal from "@/components/mypage/MenuQrDownloadModal";
import QrAddressActions from "@/components/mypage/QrAddressActions";
import RotateTableQrButton from "@/components/mypage/RotateTableQrButton";
import { AmOpsCard, AmOpsChip, AmOpsMore } from "@/components/renewal/AmOps";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { formatKoreanDateTime } from "@/lib/korean-date-time";
import type { MenuTableListItem } from "@/lib/menu-table-management";

/** 테이블별 QR (store-operations renewal B frame 04): one row per table with its QR actions; same data and actions. */
export default function MenuTableQrManager({
  menuSiteId,
  menuSlug,
  publicBaseUrl,
  tables,
  canConnectDevices = false,
  published,
  menuName,
}: {
  menuSiteId: string;
  menuSlug: string;
  publicBaseUrl: string | null;
  tables: MenuTableListItem[];
  canConnectDevices?: boolean;
  published: boolean;
  /** For the 모두 받기 dialog title. */
  menuName: string;
}) {
  return (
    <AmOpsCard title="테이블별 QR" meta={`${tables.length.toLocaleString("ko-KR")}개`} flush
      tools={tables.length ? <>
        {canConnectDevices ? <AmOpsMore href={`/mypage/menus/${menuSiteId}/tables`}>테이블·키오스크 관리</AmOpsMore> : null}
        {/* 2026-12-07: the shared QR dialog (rooms, search, ZIP of every table QR) in the store-operations look. */}
        <MenuQrDownloadModal menuSiteId={menuSiteId} menuName={menuName} surface="ops" manageLink={false} triggerLabel="QR 모두 받기" triggerClassName="am-btn am-btn-sm" />
      </> : null}
      help={<span className="am-ops-help"><InfoTooltip label="테이블별 QR 안내"><p>테이블·키오스크 관리와 같은 등록 정보를 써요. QR 주소 변경은 메뉴판이 비공개이거나 해당 항목이 일시정지일 때만 할 수 있어요.</p></InfoTooltip></span>}>
      {!tables.length ? (
        <div className="am-ops-empty am-ops-empty-action">
          <span>테이블을 등록하면 테이블마다 QR이 생겨요</span>
          {canConnectDevices ? <Link href={`/mypage/menus/${menuSiteId}/tables`} className="am-btn am-btn-sm">테이블 등록하기</Link> : null}
        </div>
      ) : (
        <table className="am-ops-table" aria-label="테이블별 QR 관리">
          <thead><tr><th scope="col">이름</th><th scope="col">상태</th><th scope="col">QR</th><th scope="col" data-optional="true">마지막 주소 변경</th><th scope="col" data-align="end">관리</th></tr></thead>
          <tbody>
            {tables.map(table => <tr key={table.id} id={`table-${table.id}`}>
              <td data-cell="text">{table.label}</td>
              <td><AmOpsChip tone={table.status === "active" ? "success" : "neutral"}>{table.status === "active" ? "사용 중" : "일시정지"}</AmOpsChip></td>
              <td>
                <QrAddressActions appearance="compact" copyKey={table.id} feedbackLabel={table.label}
                  fileName={`arti-menu-${menuSlug}-${table.label.replace(/[^0-9A-Za-z가-힣_-]+/g, "-")}-qr.png`}
                  path={table.qrPath} publicBaseUrl={publicBaseUrl} disabled={table.status !== "active"}
                  disabledReason="테이블 관리에서 활성화한 뒤 QR을 사용할 수 있습니다." />
              </td>
              <td data-cell="muted" data-optional="true">{formatKoreanDateTime(table.tokenRotatedAt)}</td>
              <td data-align="end">
                <div className="am-ops-row-actions">
                  <RotateTableQrButton menuSiteId={menuSiteId} point={table} published={published} />
                  {canConnectDevices && table.status === "active" ? <Link className="am-btn am-btn-sm" href={`/mypage/menus/${menuSiteId}/tables`}>연결 설정</Link> : null}
                </div>
              </td>
            </tr>)}
          </tbody>
        </table>
      )}
    </AmOpsCard>
  );
}
