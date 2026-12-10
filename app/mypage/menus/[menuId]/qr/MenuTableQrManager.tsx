"use client";
import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/app/components/ui/dropdown-menu";
import { RefreshCw } from "@/app/components/ui/site-arrow";
import { MoreHorizontal, Search, Settings, TriangleAlert } from "@/app/components/ui/site-icon";
import { mutateMenuTableAction } from "@/app/mypage/menus/[menuId]/tables/actions";
import { initialMenuTableActionState } from "@/app/mypage/menus/[menuId]/tables/action-state";
import MenuQrDownloadModal from "@/components/mypage/MenuQrDownloadModal";
import QrAddressActions from "@/components/mypage/QrAddressActions";
import { amButtonClass, AmNotice } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { AmRoomTabs, AmOpsTitlebarTools } from "@/components/renewal/AmOpsWork";
import AmQrPreview from "@/components/renewal/AmQrPreview";
import "@/components/renewal/ops-live.css";
import "@/components/renewal/ops-qr.css";
import { groupMenuQrTables, type MenuQrRoom } from "@/lib/menu-qr-downloads";
import type { MenuTableListItem } from "@/lib/menu-table-management";
import { canRotateTableQr, QR_ROTATION_BLOCKED_MESSAGE } from "@/lib/qr-rotation-policy";

const shortDate = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "2-digit", day: "2-digit" });
function rotatedOn(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return shortDate.format(date).replace(/\s/g, "").replace(/\.$/, "");
}

type QrTable = MenuTableListItem & { roomId: string | null };

/**
 * 테이블별 QR (store operations C, OpsSubC6 16 · 16-2 · 16-3): room switch and name search, table cards grouped by room
 * (small QR · name · 사용 중/꺼짐 · 주소 바꾼 날 · 주소 복사 · QR 받기 · ⋯), and the work-bar tools. Same data and actions.
 */
export default function MenuTableQrManager({
  menuSiteId, menuSlug, publicBaseUrl, tables, rooms = [], tableRoomIds = {}, canConnectDevices = false, published, menuName,
}: {
  menuSiteId: string;
  menuSlug: string;
  publicBaseUrl: string | null;
  tables: MenuTableListItem[];
  rooms?: MenuQrRoom[];
  tableRoomIds?: Record<string, string>;
  canConnectDevices?: boolean;
  published: boolean;
  /** For the 모두 받기 dialog title. */
  menuName: string;
}) {
  const [room, setRoom] = useState("all");
  const [query, setQuery] = useState("");
  const [rotating, setRotating] = useState<QrTable | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const busy = useRef(false);

  const all = useMemo<QrTable[]>(() => tables.map(table => ({ ...table, roomId: tableRoomIds[table.id] ?? null })), [tables, tableRoomIds]);
  const groups = useMemo(() => groupMenuQrTables(rooms, all).filter(group => group.tables.length > 0).map(group => ({ ...group, key: group.id ?? "none" })), [rooms, all]);
  const off = all.filter(table => table.status !== "active").length;
  const needle = query.trim().toLocaleLowerCase("ko");
  const shown = groups.filter(group => room === "all" || group.key === room)
    .map(group => ({ ...group, tables: (group.tables as QrTable[]).filter(table => !needle || table.label.toLocaleLowerCase("ko").includes(needle)) }))
    .filter(group => group.tables.length > 0);
  const tablesHref = `/mypage/menus/${menuSiteId}/tables`;

  function rotate() {
    if (!rotating || busy.current) return;
    busy.current = true;
    const point = rotating;
    start(async () => {
      try {
        const data = new FormData();
        data.set("menuSiteId", menuSiteId);
        data.set("tableId", point.id);
        data.set("intent", "rotate-token");
        const result = await mutateMenuTableAction(initialMenuTableActionState, data);
        if (result.status === "success") { toast.success(result.message); setRotating(null); setError(null); }
        else setError(result.message);
      } catch {
        setError("QR 주소를 바꾸지 못했어요. 다시 확인해 주세요.");
      } finally {
        busy.current = false;
      }
    });
  }

  const card = (table: QrTable) => {
    const active = table.status === "active";
    const date = rotatedOn(table.tokenRotatedAt);
    const canRotate = canRotateTableQr(published ? "published" : "draft", table.status);
    return <li key={table.id} id={`table-${table.id}`} className="am-ops-qrc" data-off={active ? undefined : ""}>
      <AmQrPreview path={table.qrPath} publicBaseUrl={publicBaseUrl} disabled={!active} />
      <div className="am-ops-qrc-copy">
        <b>{table.label}</b>
        <span className="am-ops-qrc-st"><i aria-hidden="true" />{active ? "사용 중" : "꺼짐"}</span>
        {date ? <small>주소 바꾼 날 {date}</small> : null}
      </div>
      <div className="am-ops-qrc-acts">
        {active ? <QrAddressActions appearance="icons" copyKey={table.id} feedbackLabel={table.label}
          fileName={`arti-menu-${menuSlug}-${table.label.replace(/[^0-9A-Za-z가-힣_-]+/g, "-")}-qr.png`}
          path={table.qrPath} publicBaseUrl={publicBaseUrl} /> : null}
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button type="button" className="am-ops-ibtn" data-size="sm" aria-label={`${table.label} 더 보기`} title="더 보기"><MoreHorizontal aria-hidden="true" /></button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="am-ops-kmenu">
            <DropdownMenuItem disabled={!canRotate} onSelect={() => { setError(null); setRotating(table); }}><RefreshCw aria-hidden="true" /> 주소 바꾸기</DropdownMenuItem>
            {canConnectDevices ? <DropdownMenuItem asChild><Link href={tablesHref}><Settings aria-hidden="true" /> 주문 · 호출 받기 설정</Link></DropdownMenuItem> : null}
            <p className="am-ops-kmenu-hint">{canRotate ? "주소를 바꾸면 인쇄해 둔 QR은 더 못 써요." : QR_ROTATION_BLOCKED_MESSAGE}</p>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>;
  };

  return <div className="am-ops-qrt">
    <AmOpsTitlebarTools>
      <span className="am-ops-titlebar-meta">테이블 {all.length.toLocaleString("ko-KR")}개{off ? ` · 꺼짐 ${off}` : ""}</span>
      <span className="am-ops-spacer" aria-hidden="true" />
      {canConnectDevices ? <Link href={tablesHref} className="am-ops-qr-link">테이블·키오스크 관리</Link> : null}
      {/* The shared QR dialog (rooms, search, ZIP of every table QR) in the store-operations look. */}
      {all.length ? <MenuQrDownloadModal menuSiteId={menuSiteId} menuName={menuName} surface="ops" manageLink={false} triggerLabel="QR 모두 받기" triggerClassName="am-btn am-btn-primary" /> : null}
    </AmOpsTitlebarTools>

    {!all.length ? (
      <div className="am-ops-qremp">
        <b>테이블을 등록하면 테이블마다 QR이 생겨요</b>
        <span>QR을 찍으면 그 테이블 이름으로 주문 · 호출이 들어와요.</span>
        {canConnectDevices ? <Link href={tablesHref} className="am-btn am-btn-primary">테이블 등록하기</Link> : null}
      </div>
    ) : (
      <AmRoomTabs label="룸" rooms={groups.length > 1 ? groups.map(group => ({ id: group.key, name: group.name, count: group.tables.length })) : []}
        value={room} onValueChange={setRoom} includeAll allLabel="전체"
        trailing={all.length > 6 ? <label className="am-ops-search"><Search aria-hidden="true" />
          <input type="search" className="am-input" placeholder="테이블 이름" aria-label="테이블 이름으로 찾기" value={query} onChange={event => setQuery(event.target.value)} /></label> : undefined}>
        {shown.length ? shown.map(group => {
          const activeCount = group.tables.filter(table => table.status === "active").length;
          return <section key={group.key} className="am-ops-qrgrp" aria-label={`${group.name} QR`}>
            {groups.length > 1 ? <div className="am-ops-qrh"><span>{group.name} · {group.tables.length}</span>
              {activeCount && !needle ? <MenuQrDownloadModal menuSiteId={menuSiteId} menuName={menuName} surface="ops" manageLink={false} initialRoomId={group.id}
                showIcon={false} triggerLabel={`${activeCount}개 모두 받기`} triggerClassName="am-ops-qr-link" /> : null}</div> : null}
            <ul className="am-ops-qrg">{group.tables.map(card)}</ul>
          </section>;
        }) : <p className="am-ops-qremp" data-size="sm">‘{query.trim()}’ 이름의 테이블이 없어요.</p>}
      </AmRoomTabs>
    )}

    <AmDialog open={Boolean(rotating)} onOpenChange={open => { if (!open && !pending) setRotating(null); }} busy={pending} size="sm" surface="ops"
      title={rotating ? `${rotating.label}의 QR 주소를 바꿀까요?` : "QR 주소를 바꿀까요?"}
      footer={<>
        <button type="button" className={amButtonClass()} disabled={pending} onClick={() => setRotating(null)}>돌아가기</button>
        <button type="button" className={amButtonClass({ variant: "primary" })} disabled={pending} aria-busy={pending} onClick={rotate}>{pending ? "바꾸는 중" : "주소 바꾸기"}</button>
      </>}>
      <p className="am-ops-qrpop-lead">QR이 밖으로 새어 나갔거나 장난 주문이 들어올 때 써요. 새 주소로 QR이 다시 만들어지고, 이미 들어온 주문 · 호출은 그대로 남아요.</p>
      <p className="am-ops-qrpop-warn"><TriangleAlert aria-hidden="true" /><span>지금 붙여 둔 QR은 바로 못 쓰게 돼요. 주문하던 손님도 더 주문 · 호출할 수 없어요. 바꾼 뒤 새 QR을 받아 다시 붙여 주세요.</span></p>
      {error ? <AmNotice tone="error" role="alert">{error}</AmNotice> : null}
    </AmDialog>
  </div>;
}
