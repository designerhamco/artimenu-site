"use client";
import { useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/app/components/ui/dropdown-menu";
import { RefreshCw } from "@/app/components/ui/site-arrow";
import { MoreHorizontal, Search, TriangleAlert } from "@/app/components/ui/site-icon";
import { mutateMenuTableAction } from "@/app/mypage/menus/[menuId]/tables/actions";
import { initialMenuTableActionState } from "@/app/mypage/menus/[menuId]/tables/action-state";
import MenuQrDownloadModal from "@/components/mypage/MenuQrDownloadModal";
import QrAddressActions from "@/components/mypage/QrAddressActions";
import { amButtonClass, AmNotice } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import AmQrPreview from "@/components/renewal/AmQrPreview";
import "@/components/renewal/ops-qrpage.css";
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
 * 테이블별 QR, editorial (2026-12-17, canvas RestE2 03; user: "추천대로 만들기"): one white box — rooms as one joined box
 * and a name search, then per room a head (name · n개 · n개 모두 받기) and rows under a black rule: small QR · name ·
 * 사용 중/꺼짐 · 주소 바꾼 날 · 주소 복사 · QR 받기 · ⋯ (주소 바꾸기). Only people who may hand out QRs but not edit
 * tables see this page. Same data and actions; styled only in ops-qrpage.css.
 */
export default function MenuTableQrManager({
  menuSiteId, menuSlug, publicBaseUrl, tables, rooms = [], tableRoomIds = {}, published, menuName,
}: {
  menuSiteId: string;
  menuSlug: string;
  publicBaseUrl: string | null;
  tables: MenuTableListItem[];
  rooms?: MenuQrRoom[];
  tableRoomIds?: Record<string, string>;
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
  const needle = query.trim().toLocaleLowerCase("ko");
  const shown = groups.filter(group => room === "all" || group.key === room)
    .map(group => ({ ...group, tables: (group.tables as QrTable[]).filter(table => !needle || table.label.toLocaleLowerCase("ko").includes(needle)) }))
    .filter(group => group.tables.length > 0);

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

  const row = (table: QrTable) => {
    const active = table.status === "active";
    const date = rotatedOn(table.tokenRotatedAt);
    const canRotate = canRotateTableQr(published ? "published" : "draft", table.status);
    return <li key={table.id} id={`table-${table.id}`} className="am-qp-row" data-off={active ? undefined : ""}>
      <AmQrPreview path={table.qrPath} publicBaseUrl={publicBaseUrl} disabled={!active} />
      <b className="am-qp-name">{table.label}</b>
      <span className="am-qp-dot" data-on={active ? "" : undefined}><i aria-hidden="true" />{active ? "사용 중" : "꺼짐"}</span>
      <small className="am-qp-date">{date ? `주소 바꾼 날 ${date}` : ""}</small>
      <span className="am-qp-acts">
        {active ? <QrAddressActions appearance="row" copyKey={table.id} feedbackLabel={table.label}
          fileName={`arti-menu-${menuSlug}-${table.label.replace(/[^0-9A-Za-z가-힣_-]+/g, "-")}-qr.png`}
          path={table.qrPath} publicBaseUrl={publicBaseUrl} /> : null}
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button type="button" className="am-qp-ib" aria-label={`${table.label} 더 보기`} title="더 보기"><MoreHorizontal aria-hidden="true" /></button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="am-qp-menu">
            <DropdownMenuItem disabled={!canRotate} onSelect={() => { setError(null); setRotating(table); }}><RefreshCw aria-hidden="true" /> 주소 바꾸기</DropdownMenuItem>
            <p className="am-qp-menu-hint">{canRotate ? "주소를 바꾸면 인쇄해 둔 QR은 더 못 써요." : QR_ROTATION_BLOCKED_MESSAGE}</p>
          </DropdownMenuContent>
        </DropdownMenu>
      </span>
    </li>;
  };

  const roomChoices = [{ key: "all", name: "전체", count: all.length }, ...groups.map(group => ({ key: group.key, name: group.name, count: group.tables.length }))];
  return <section className="am-qp-list" aria-label="테이블별 QR">
    {!all.length ? (
      <div className="am-qp-empty">
        <b>테이블을 등록하면 테이블마다 QR이 생겨요</b>
        <span>사장님이 테이블 배치에서 테이블을 등록하면 여기에 보여요.</span>
      </div>
    ) : <>
      {groups.length > 1 || all.length > 6 ? <div className="am-qp-tool">
        {groups.length > 1 ? <div className="am-qp-rooms" role="group" aria-label="룸">
          {roomChoices.map(choice => <button key={choice.key} type="button" aria-pressed={room === choice.key} onClick={() => setRoom(choice.key)}>
            {choice.name}<small>{choice.count}</small></button>)}
        </div> : null}
        {all.length > 6 ? <label className="am-qp-search"><Search aria-hidden="true" />
          <input type="search" placeholder="테이블 이름" aria-label="테이블 이름으로 찾기" value={query} onChange={event => setQuery(event.target.value)} /></label> : null}
      </div> : null}
      {shown.length ? shown.map(group => {
        const activeCount = group.tables.filter(table => table.status === "active").length;
        return <section key={group.key} className="am-qp-grp" aria-label={`${group.name} QR`}>
          {groups.length > 1 ? <div className="am-qp-gh"><b>{group.name}</b><small>{group.tables.length}개</small>
            {activeCount && !needle ? <MenuQrDownloadModal menuSiteId={menuSiteId} menuName={menuName} surface="ops" manageLink={false} initialRoomId={group.id}
              showIcon={false} triggerLabel={`${activeCount}개 모두 받기`} triggerClassName="am-qp-link" /> : null}</div> : null}
          <ul className="am-qp-rows">{group.tables.map(row)}</ul>
        </section>;
      }) : <p className="am-qp-empty" data-size="sm">‘{query.trim()}’ 이름의 테이블이 없어요.</p>}
    </>}

    <AmDialog open={Boolean(rotating)} onOpenChange={open => { if (!open && !pending) setRotating(null); }} busy={pending} size="sm" surface="ops"
      title={rotating ? `${rotating.label}의 QR 주소를 바꿀까요?` : "QR 주소를 바꿀까요?"}
      footer={<>
        <button type="button" className={amButtonClass()} disabled={pending} onClick={() => setRotating(null)}>돌아가기</button>
        <button type="button" className={amButtonClass({ variant: "primary" })} disabled={pending} aria-busy={pending} onClick={rotate}>{pending ? "바꾸는 중" : "주소 바꾸기"}</button>
      </>}>
      <p className="am-pp-lead">QR이 밖으로 새어 나갔거나 장난 주문이 들어올 때 써요. 새 주소로 QR이 다시 만들어지고, 이미 들어온 주문 · 호출은 그대로 남아요.</p>
      <p className="am-pp-warn"><TriangleAlert aria-hidden="true" /><span>지금 붙여 둔 QR은 바로 못 쓰게 돼요. 주문하던 손님도 더 주문 · 호출할 수 없어요. 바꾼 뒤 새 QR을 받아 다시 붙여 주세요.</span></p>
      {error ? <AmNotice tone="error" role="alert">{error}</AmNotice> : null}
    </AmDialog>
  </section>;
}
