"use client";

import "@/components/renewal/qr-dialog.css";
import { Button } from "@/app/components/ui/button";
import Link from "next/link";
import { toDataURL } from "qrcode";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Copy, Download, QrCode, Search, X } from "@/app/components/ui/site-icon";
import { AmNotice, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import {
  buildTableQrFileName, buildTableQrZipEntries, buildTableQrZipName, groupMenuQrTables, matchesMenuQrSearch,
  MENU_QR_SEARCH_MIN_TABLES, shouldShowMenuQrRooms, type MenuQrDownloadData, type MenuQrGroup, type MenuQrTable,
} from "@/lib/menu-qr-downloads";
import { renderQrPngBytes, renderQrPngDataUrl, resolveQrCopyUrl, resolveQrUrl, saveDownload } from "@/lib/qr-image";
import { createStoredZip } from "@/lib/qr-zip";

const ALL = "all";
const NO_ROOM = "none";
const OFF_REASON = "꺼진 테이블은 테이블 배치에서 켠 뒤 받을 수 있어요.";

/*
 * QR 관리 dialog (2026-12-07, QrDialog canvas; supersedes the 대표 QR + 테이블 list of earlier the same day). Table QRs
 * are the point of the dialog: a room switch (전체 + floor-plan rooms, shown only with two groups or more), a name search
 * (more than 12 tables), one row per table (small QR · name · 주소 복사 · 다운로드) and 모두 받기, which saves the chosen
 * room's (or every) table QR as one ZIP. The 대표 메뉴 QR is one quiet line at the bottom. One shared dialog: My Menu,
 * the editor and store operations open it; `surface="ops"` takes the store-operations C values, `initialRoomId` opens a
 * room, `manageLink={false}` hides the link to the QR page when the dialog is opened from that page.
 */
export default function MenuQrDownloadModal({
  menuSiteId, menuName, disabled = false, disabledReason, className, showIcon = true, triggerLabel = "QR 관리", triggerClassName, triggerAriaLabel,
  surface, initialRoomId, manageLink = true,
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
  /** "ops": store-operations look (rounded C values). */
  surface?: "ops";
  /** Room to show first (a floor-plan room id). */
  initialRoomId?: string | null;
  /** Link to the QR 관리 page in the footer. */
  manageLink?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<MenuQrDownloadData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [room, setRoom] = useState<string>(ALL);
  const [query, setQuery] = useState("");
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
      if (!controller.signal.aborted) {
        const next = result as MenuQrDownloadData;
        setData({ ...next, rooms: next.rooms ?? [], tables: (next.tables ?? []).map(table => ({ ...table, roomId: table.roomId ?? null })) });
        const groups = groupMenuQrTables(next.rooms ?? [], next.tables ?? []);
        setRoom(initialRoomId && groups.some(group => group.id === initialRoomId) ? initialRoomId : ALL);
      }
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "QR 목록을 불러오지 못했습니다.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  function change(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setQuery("");
      void loadQrList();
    } else requestRef.current?.abort();
  }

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
      <AmDialog open={open} onOpenChange={change} title="QR 관리" subtitle={menuName} size="wide" surface={surface} footer={<>
        {manageLink ? <Link href={`/mypage/menus/${menuSiteId}/qr`} className="am-qrd-link am-push-start" onClick={() => setOpen(false)}>QR 관리에서 자세히 보기</Link> : null}
        <button type="button" className={amButtonClass()} onClick={() => change(false)}>닫기</button>
      </>}>
        <div className="am-qrd" aria-live="polite" aria-busy={loading}>
          {loading ? <QrDialogSkeleton /> : error ? (
            <>
              <AmNotice tone="error" role="alert">{error}</AmNotice>
              <button type="button" onClick={() => void loadQrList()} className={amButtonClass()} style={{ justifySelf: "end" }}>다시 시도</button>
            </>
          ) : data ? (
            <QrDialogContent data={data} room={room} onRoom={next => { setRoom(next); }} query={query} onQuery={setQuery} onNavigate={() => setOpen(false)} />
          ) : null}
        </div>
      </AmDialog>
    </>
  );
}

function QrDialogSkeleton() {
  return (
    <div className="am-qrd-skel" role="status" aria-label="QR 목록을 불러오는 중이에요">
      <span className="am-qrd-skel-bar" data-wide />
      <div className="am-qrd-cols">
        {Array.from({ length: 6 }, (_, index) => <span key={index} className="am-qrd-skel-row"><span /><span /><span /></span>)}
      </div>
    </div>
  );
}

function QrDialogContent({ data, room, onRoom, query, onQuery, onNavigate }: {
  data: MenuQrDownloadData;
  room: string;
  onRoom: (room: string) => void;
  query: string;
  onQuery: (query: string) => void;
  onNavigate: () => void;
}) {
  const groups = useMemo(() => groupMenuQrTables(data.rooms, data.tables), [data.rooms, data.tables]);
  const roomNames = useMemo(() => new Map(groups.map(group => [group.id ?? NO_ROOM, group.name])), [groups]);
  const showRooms = shouldShowMenuQrRooms(groups);
  const showSearch = data.tables.length > MENU_QR_SEARCH_MIN_TABLES;
  const [bulk, setBulk] = useState<{ key: string; done: number; total: number } | null>(null);
  const slug = data.menuSite.slug;
  const tablesHref = `/mypage/menus/${data.menuSite.id}/tables`;

  const selected = room === ALL || !showRooms ? null : groups.find(group => (group.id ?? NO_ROOM) === room) ?? null;
  const scopeGroups = selected ? [selected] : groups;
  const scopeTables = scopeGroups.flatMap(group => group.tables);
  const searching = showSearch && query.trim().length > 0;
  const found = searching ? scopeTables.filter(table => matchesMenuQrSearch(table.label, query)) : scopeTables;
  const offCount = scopeTables.filter(table => table.status !== "active").length;
  const activeCount = scopeTables.length - offCount;

  function roomNameOf(table: MenuQrTable) {
    return showRooms ? roomNames.get(table.roomId && roomNames.has(table.roomId) ? table.roomId : NO_ROOM) ?? null : null;
  }

  async function downloadZip(key: string, scopeName: string, zipGroups: readonly MenuQrGroup[], folders: boolean) {
    if (bulk) return;
    const entries = buildTableQrZipEntries(zipGroups, { folders });
    if (!entries.length) return;
    setBulk({ key, done: 0, total: entries.length });
    try {
      const files = [];
      for (const [index, entry] of entries.entries()) {
        files.push({ path: entry.path, data: await renderQrPngBytes(resolveQrUrl(entry.table.qrPath, data.publicBaseUrl)) });
        setBulk({ key, done: index + 1, total: entries.length });
      }
      const blob = new Blob([createStoredZip(files) as BlobPart], { type: "application/zip" });
      const href = URL.createObjectURL(blob);
      saveDownload(href, buildTableQrZipName(slug, scopeName, entries.length));
      window.setTimeout(() => URL.revokeObjectURL(href), 10_000);
      toast.success(`${scopeName} QR ${entries.length}개를 압축 파일로 받았어요.`);
    } catch {
      toast.error("QR 압축 파일을 만들지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setBulk(null);
    }
  }

  const bulkLabel = (key: string, label: string) => bulk?.key === key ? `QR 만드는 중 ${bulk.done}/${bulk.total}` : label;

  if (!data.canManageTables) {
    return <>
      <p className="am-qrd-none" data-plain>{data.tableQrUnavailableReason ?? "테이블별 QR을 쓸 수 없어요."}</p>
      <RepresentativeLine data={data} onNavigate={onNavigate} />
    </>;
  }

  if (!data.tables.length) {
    return <>
      <div className="am-qrd-empty">
        <QrCode aria-hidden="true" />
        <b>테이블을 등록하면 테이블마다 QR이 생겨요</b>
        <p>손님이 자리에서 메뉴를 보고 바로 주문·호출해요.</p>
        <Link href={tablesHref} className={amButtonClass({ variant: "primary" })} onClick={onNavigate}>테이블 등록하기</Link>
      </div>
      <RepresentativeLine data={data} onNavigate={onNavigate} />
    </>;
  }

  const scopeName = selected ? selected.name : "전체";
  const zipGroups = selected ? [selected] : groups;
  const flat = searching || !!selected || !showRooms;

  return <>
    <div className="am-qrd-tools">
      {showRooms ? (
        <div className="am-qrd-rooms" role="group" aria-label="룸">
          {[{ key: ALL, name: "전체", count: data.tables.length }, ...groups.map(group => ({ key: group.id ?? NO_ROOM, name: group.name, count: group.tables.length }))].map(item => (
            <button key={item.key} type="button" aria-pressed={room === item.key} onClick={() => onRoom(item.key)}>
              {item.name} <small>{item.count.toLocaleString("ko-KR")}</small>
            </button>
          ))}
        </div>
      ) : null}
      <div className="am-qrd-row">
        {showSearch ? (
          <label className="am-search am-qrd-search">
            <Search aria-hidden="true" />
            <input type="search" value={query} onChange={event => onQuery(event.target.value)} placeholder="테이블 이름 찾기" aria-label="테이블 이름 찾기" />
            {query ? <button type="button" className="am-qrd-clear" aria-label="찾는 글자 지우기" onClick={() => onQuery("")}><X aria-hidden="true" /></button> : null}
          </label>
        ) : null}
        <span className="am-qrd-count">
          {searching ? <>찾은 테이블 <b>{found.length.toLocaleString("ko-KR")}</b>개</> : <>{showSearch || showRooms ? null : "테이블 "}<b>{scopeTables.length.toLocaleString("ko-KR")}</b>개{offCount ? ` · 꺼짐 ${offCount}` : ""}</>}
        </span>
        {activeCount > 0 ? (
          <button type="button" className={`${amButtonClass({ variant: "primary" })} am-qrd-bulk`} disabled={!!bulk} onClick={() => void downloadZip("scope", scopeName, zipGroups, !selected)}>
            <Download aria-hidden="true" />{bulkLabel("scope", `${selected ? `${selected.name} ` : ""}QR ${activeCount.toLocaleString("ko-KR")}개 모두 받기`)}
          </button>
        ) : null}
      </div>
    </div>

    {scopeTables.length === 0 ? (
      <div className="am-qrd-none">
        <b>{scopeName}에는 아직 테이블이 없어요</b>
        <Link href={tablesHref} className="am-qrd-link" onClick={onNavigate}>테이블 배치에서 등록하기</Link>
      </div>
    ) : found.length === 0 ? (
      <div className="am-qrd-none">
        <b>‘{query.trim()}’와 맞는 테이블이 없어요</b>
        {selected ? <button type="button" className={amButtonClass({ size: "sm" })} onClick={() => onRoom(ALL)}>전체에서 찾기</button> : null}
      </div>
    ) : (
      <div className="am-qrd-list" tabIndex={0} role="region" aria-label="테이블별 QR 목록">
        {flat ? (
          <ul className="am-qrd-cols">
            {found.map(table => <QrTableRow key={table.id} table={table} data={data} roomName={roomNameOf(table)} showRoom={searching && !selected} highlight={searching ? query : ""} />)}
          </ul>
        ) : groups.filter(group => group.tables.length > 0).map(group => (
          <section key={group.id ?? NO_ROOM} className="am-qrd-group" aria-label={group.name}>
            <div className="am-qrd-group-head">
              <b>{group.name}</b><span>{group.tables.length.toLocaleString("ko-KR")}개</span>
              {group.tables.some(table => table.status === "active") ? (
                <button type="button" className="am-qrd-group-bulk" disabled={!!bulk} onClick={() => void downloadZip(group.id ?? NO_ROOM, group.name, [group], false)}>
                  {bulkLabel(group.id ?? NO_ROOM, `${group.tables.filter(table => table.status === "active").length.toLocaleString("ko-KR")}개 모두 받기`)}
                </button>
              ) : null}
            </div>
            {group.tables.length ? (
              <ul className="am-qrd-cols">
                {group.tables.map(table => <QrTableRow key={table.id} table={table} data={data} roomName={group.id ? group.name : null} showRoom={false} highlight="" />)}
              </ul>
            ) : <p className="am-qrd-group-empty">아직 테이블이 없어요</p>}
          </section>
        ))}
      </div>
    )}
    <RepresentativeLine data={data} onNavigate={onNavigate} />
  </>;
}

function Highlight({ text, query }: { text: string; query: string }) {
  const needle = query.trim();
  if (!needle) return <>{text}</>;
  const index = text.toLowerCase().indexOf(needle.toLowerCase());
  if (index < 0) return <>{text}</>;
  return <>{text.slice(0, index)}<mark>{text.slice(index, index + needle.length)}</mark>{text.slice(index + needle.length)}</>;
}

function QrThumb({ url, dim }: { url: string; dim: boolean }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    toDataURL(url, { type: "image/png", width: 96, margin: 1, errorCorrectionLevel: "M", color: { dark: "#000000", light: "#ffffff" } })
      .then(next => { if (alive) setSrc(next); }).catch(() => {});
    return () => { alive = false; };
  }, [url]);
  return <span className="am-qrd-thumb" data-dim={dim || undefined} aria-hidden="true">
    {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL, not a remote image */}
    {src ? <img src={src} alt="" width={36} height={36} /> : null}
  </span>;
}

function QrTableRow({ table, data, roomName, showRoom, highlight }: {
  table: MenuQrTable; data: MenuQrDownloadData; roomName: string | null; showRoom: boolean; highlight: string;
}) {
  const [working, setWorking] = useState(false);
  const off = table.status !== "active";
  const url = resolveQrUrl(table.qrPath, data.publicBaseUrl);

  async function download() {
    if (off || working) return;
    setWorking(true);
    try {
      saveDownload(await renderQrPngDataUrl(url), buildTableQrFileName(data.menuSite.slug, table.label, roomName));
      toast.success(`${table.label} QR 이미지를 받았어요.`);
    } catch {
      toast.error("QR 이미지를 만들지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setWorking(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(resolveQrCopyUrl(table.qrPath, data.publicBaseUrl));
      toast.success(`${table.label} 주소를 복사했어요.`);
    } catch {
      toast.error("주소를 복사하지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  }

  return (
    <li className="am-qrd-item" data-off={off || undefined}>
      <QrThumb url={url} dim={off} />
      <b><Highlight text={table.label} query={highlight} />{showRoom && roomName ? <small>{roomName}</small> : null}</b>
      {off ? <span className="am-qrd-off">꺼짐</span> : (
        <button type="button" className="am-qrd-icon" aria-label={`${table.label} 주소 복사`} title="주소 복사" onClick={() => void copy()}><Copy aria-hidden="true" /></button>
      )}
      <button type="button" className="am-qrd-icon" data-boxed aria-label={off ? `${table.label} QR 다운로드: ${OFF_REASON}` : `${table.label} QR 다운로드`} title={off ? OFF_REASON : working ? "QR 만드는 중" : "QR 다운로드"} disabled={off || working} onClick={() => void download()}>
        <Download aria-hidden="true" />
      </button>
    </li>
  );
}

function RepresentativeLine({ data, onNavigate }: { data: MenuQrDownloadData; onNavigate: () => void }) {
  const path = `/menu/${encodeURIComponent(data.menuSite.slug)}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(resolveQrCopyUrl(path, data.publicBaseUrl));
      toast.success("대표 메뉴 주소를 복사했어요.");
    } catch {
      toast.error("주소를 복사하지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  }
  async function download() {
    try {
      saveDownload(await renderQrPngDataUrl(resolveQrUrl(path, data.publicBaseUrl)), `arti-menu-${data.menuSite.slug}-qr.png`);
      toast.success("대표 메뉴 QR 이미지를 받았어요.");
    } catch {
      toast.error("QR 이미지를 만들지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  }
  if (!data.canDownloadRepresentativeQr) {
    const unpublished = data.menuSite.status !== "published";
    return (
      <div className="am-qrd-rep">
        <b>대표 메뉴 QR</b>
        <span>{unpublished ? "메뉴판을 공개하면 받을 수 있어요" : data.representativeQrDisabledReason ?? "지금은 받을 수 없어요"}</span>
        {unpublished && data.menuSite.status === "draft" ? <Link href={`/mypage/menus/${data.menuSite.id}/edit?tab=publish`} onClick={onNavigate}>공개 설정</Link> : null}
      </div>
    );
  }
  return (
    <div className="am-qrd-rep">
      <b>대표 메뉴 QR</b>
      <span>테이블 없이 메뉴판만 열려요 · 입구·SNS용</span>
      <button type="button" onClick={() => void copy()}>주소 복사</button>
      <button type="button" onClick={() => void download()}>QR 받기</button>
    </div>
  );
}
