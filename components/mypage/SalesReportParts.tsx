"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { ChevronDown, ChevronLeft, ChevronRight } from "@/app/components/ui/site-arrow";
import { Download, PrinterFill } from "@/app/components/ui/site-icon";
import { SALES_CUSTOM_MAX_DAYS, SALES_PERIOD_KINDS, SALES_PERIOD_LABELS, type SalesPeriodKind } from "@/lib/sales-period";

const DAY_MS = 24 * 60 * 60 * 1000;
const dayCount = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS) + 1;

/**
 * 매출 기간 줄 (canvas SalesP 01): 일간 | 주간 | 월간 | 연간 | 기간 선택 as one joined box, then ‹ 기간 › — or, for a
 * custom range, a button with the range. 기간 선택 opens a small window with quick picks and two date fields.
 */
export function SalesPeriodBar({ basePath, kind, label, sub, previousQuery, nextQuery, from, to, limits, quick }: {
  basePath: string;
  kind: SalesPeriodKind;
  label: string;
  sub: string | null;
  previousQuery: string | null;
  nextQuery: string | null;
  from: string;
  to: string;
  limits: { min: string; max: string };
  quick: Array<{ label: string; query: string }>;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(from);
  const [end, setEnd] = useState(to);
  const wrap = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => { if (wrap.current && !wrap.current.contains(event.target as Node)) setOpen(false); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", key); };
  }, [open]);
  const days = start && end ? dayCount(start, end) : 0;
  const error = !start || !end ? "시작일과 끝나는 날을 골라 주세요." : days < 1 ? "끝나는 날이 시작일보다 빨라요." : days > SALES_CUSTOM_MAX_DAYS ? "한 번에 1년(366일)까지 볼 수 있어요." : null;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (error) return;
    setOpen(false);
    router.push(`${basePath}?period=custom&from=${start}&to=${end}`);
  };
  const names = { day: ["전날", "다음 날"], week: ["지난주", "다음 주"], month: ["지난달", "다음 달"], year: ["지난해", "다음 해"], custom: ["", ""] }[kind];
  return <div className="am-sl-period" ref={wrap}>
    <div className="am-sl-seg" role="group" aria-label="기간 단위">
      {SALES_PERIOD_KINDS.map(item => item === "custom"
        ? <button key={item} type="button" aria-pressed={kind === "custom"} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(value => !value)}>{SALES_PERIOD_LABELS[item]}</button>
        : <Link key={item} href={`${basePath}?period=${item}`} aria-current={kind === item ? "true" : undefined}>{SALES_PERIOD_LABELS[item]}</Link>)}
    </div>
    {kind === "custom"
      ? <button type="button" className="am-sl-range" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(value => !value)}>
        <b>{label}</b>{sub ? <small>{sub}</small> : null}<ChevronDown aria-hidden="true" />
      </button>
      : <nav className="am-sl-month" aria-label="조회 기간">
        {previousQuery ? <Link href={`${basePath}?${previousQuery}`} className="am-sl-mbtn" aria-label={names[0]}><ChevronLeft aria-hidden="true" /></Link>
          : <span className="am-sl-mbtn" aria-disabled="true"><ChevronLeft aria-hidden="true" /></span>}
        <b aria-current="date">{label}</b>
        {nextQuery ? <Link href={`${basePath}?${nextQuery}`} className="am-sl-mbtn" aria-label={names[1]}><ChevronRight aria-hidden="true" /></Link>
          : <span className="am-sl-mbtn" aria-disabled="true"><ChevronRight aria-hidden="true" /></span>}
        {sub ? <small>{sub}</small> : null}
      </nav>}
    {open ? <form className="am-sl-pop" role="dialog" aria-labelledby={titleId} onSubmit={submit}>
      <h2 id={titleId}>기간 선택</h2>
      <div className="am-sl-quick">
        {quick.map(item => <Link key={item.label} href={`${basePath}?${item.query}`} onClick={() => setOpen(false)}>{item.label}</Link>)}
      </div>
      <div className="am-sl-dates">
        <label>시작일<input type="date" value={start} min={limits.min} max={limits.max} onChange={event => setStart(event.target.value)} required /></label>
        <span aria-hidden="true">–</span>
        <label>끝나는 날<input type="date" value={end} min={limits.min} max={limits.max} onChange={event => setEnd(event.target.value)} required /></label>
      </div>
      <p role={error ? "alert" : undefined} data-error={error ? "" : undefined}>{error ?? `${days.toLocaleString("ko-KR")}일을 골랐어요. 한 번에 1년(366일)까지, 2년 전까지 볼 수 있어요.`}</p>
      <div className="am-sl-acts">
        <button type="button" onClick={() => setOpen(false)}>취소</button>
        <button type="submit" data-primary="" disabled={Boolean(error)}>이 기간 보기</button>
      </div>
    </form> : null}
  </div>;
}

/** 결제 완료액 그래프의 보기 전환 (일별 | 시간대별 | 달력): the panels are drawn on the server, this only picks one. */
export function SalesViewSwitch({ views }: { views: Array<{ key: string; label: string; title: string; legend: ReactNode; panel: ReactNode }> }) {
  const [active, setActive] = useState(views[0]?.key ?? "");
  const view = views.find(item => item.key === active) ?? views[0];
  if (!view) return null;
  return <>
    <div className="am-sl-ch">
      <h2>{view.title}</h2>
      {views.length > 1 ? <div className="am-sl-seg" data-size="sm" role="group" aria-label="그래프 보기">
        {views.map(item => <button key={item.key} type="button" aria-pressed={item.key === view.key} onClick={() => setActive(item.key)}>{item.label}</button>)}
      </div> : null}
      <div className="am-sl-chleg">{view.legend}</div>
    </div>
    {view.panel}
  </>;
}

/** 메뉴 순위 상자: 많이 팔린 메뉴 | 적게 팔린 메뉴 as two text tabs. */
export function SalesRankTabs({ best, worst, note }: { best: ReactNode; worst: ReactNode; note: string }) {
  const [tab, setTab] = useState<"best" | "worst">("best");
  return <>
    <div className="am-sl-tabs" role="group" aria-label="메뉴 순위">
      <button type="button" aria-pressed={tab === "best"} onClick={() => setTab("best")}>많이 팔린 메뉴</button>
      <i aria-hidden="true" />
      <button type="button" aria-pressed={tab === "worst"} onClick={() => setTab("worst")}>적게 팔린 메뉴</button>
      <small>{note}</small>
    </div>
    <div data-rank={tab}>{tab === "best" ? best : worst}</div>
  </>;
}

/**
 * 출력 · 엑셀 (2026-12-30) in the page head, before 주문 내역 보기. 출력 mounts the page's print sheet into body, opens
 * the browser's print window and takes the sheet away afterwards, so nothing else on the page (and no receipt print)
 * is affected. 엑셀 asks the server for the .xlsx of the same period; the server checks the permission again.
 */
export function SalesExportTools({ exportHref, ordersHref, children }: {
  /** /api/sales/export with the site and the period's query. */
  exportHref: string;
  ordersHref?: string;
  /** The print sheet (SalesPrintSheet). */
  children: ReactNode;
}) {
  const [printing, setPrinting] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done);
    // Two frames: the sheet must be laid out before the print window reads the page.
    let second = 0;
    const first = requestAnimationFrame(() => { second = requestAnimationFrame(() => window.print()); });
    return () => { window.removeEventListener("afterprint", done); cancelAnimationFrame(first); cancelAnimationFrame(second); };
  }, [printing]);

  const download = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const response = await fetch(exportHref, { cache: "no-store", credentials: "same-origin" });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(body?.error || "엑셀 파일을 받지 못했어요. 잠시 뒤 다시 해 주세요.");
      }
      const named = /filename\*=UTF-8''([^;]+)/i.exec(response.headers.get("Content-Disposition") ?? "");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = named ? decodeURIComponent(named[1]) : "매출.xlsx";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      toast.success("엑셀 파일을 내려받았어요.");
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : "엑셀 파일을 받지 못했어요. 잠시 뒤 다시 해 주세요.");
    } finally { setSaving(false); }
  };

  return <div className="am-sl-tools">
    <button type="button" className="am-sl-tool" data-print="" onClick={() => setPrinting(true)} disabled={printing}><PrinterFill aria-hidden="true" />출력</button>
    <button type="button" className="am-sl-tool" onClick={download} disabled={saving} aria-busy={saving || undefined} aria-label="엑셀 내려받기" title="엑셀 내려받기">
      <Download aria-hidden="true" /><span>{saving ? "만드는 중" : "엑셀"}</span>
    </button>
    {ordersHref ? <Link href={ordersHref} className="am-sl-orders">주문 내역 보기</Link> : null}
    {printing ? createPortal(<div className="am-sl-print" data-sales-print=""><style>{"@page { size: A4 portrait; margin: 12mm; }"}</style>{children}</div>, document.body) : null}
  </div>;
}
