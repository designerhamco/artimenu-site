"use client";

import { useActionState, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import OperationalArrivalAlert from "@/components/mypage/OperationalArrivalAlert";

import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { amButtonClass, AmNotice } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { AmOpsSpacer, AmOpsTitlebarTools } from "@/components/renewal/AmOpsWork";
import { History } from "@/app/components/ui/site-icon";
import { Bell, Check, Clock, MessageSquare, Monitor, MoreHorizontal, Plus, X } from "@/app/components/ui/site-icon";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/app/components/ui/dropdown-menu";
import { PICKUP_AUTO_COMPLETE_MINUTES, PICKUP_LONG_WAIT_MINUTES, pickupWaitMinutes } from "@/lib/pickup-queue";
import type { PickupCookingOrder, PickupQueueEntry } from "@/lib/server/pickup-queue-service";

import {
  callPickupQueueAction,
  createPickupQueueAction,
  recallPickupQueueAction,
  renotifyPickupQueueAction,
  savePickupAutoCompleteAction,
  transitionPickupQueueAction,
  type PickupQueueActionState,
} from "./actions";
import { ArrowUpRight } from "@/app/components/ui/site-arrow";
import AmOpsNewWindowLink from "@/components/renewal/AmOpsNewWindowLink";

const initialPickupQueueActionState: PickupQueueActionState = {
  status: "idle",
  message: "",
};

const STATUS_LABELS = {
  waiting: "준비 중",
  ready: "픽업 요청",
  completed: "픽업 완료",
  cancelled: "취소",
} as const;

/** Dot colour of each state in the history (dot + words). */
const STATUS_DOTS = {
  waiting: "#999",
  ready: "#ff4600",
  completed: "#0a8a4a",
  cancelled: "#999",
} as const;

type PhoneColumn = "cooking" | "waiting" | "ready";

const COOKING_LABELS: Record<string, string> = { received: "접수 전", accepted: "조리 전", cooking: "조리 중" };

const timeFormat = new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Seoul" });
function formatTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : timeFormat.format(date);
}

/**
 * Store operations 대기번호, renewal C sections 14 · 14-2 (주문 번호 = 대기번호), drawn with the canvas's measured
 * values: three gray columns 만드는 중 (kitchen orders, read only) → 준비됐어요 · 손님 부르기 → 픽업 요청함 for
 * 픽업 stores (준비 중 → 픽업 요청함 otherwise), a white 오늘 처리 strip with the 자동 픽업 완료 setting, and the
 * day's history in a dialog. 번호 직접 등록 is a small popup from the work bar.
 */
export default function PickupQueueDashboard({
  menuSiteId,
  slug,
  businessDate,
  entries,
  pickupOrders,
  autoAccept = true,
  cooking,
  autoCompleteMinutes,
  canEditSettings,
  notices,
}: {
  /** Bands shown at the top of the gray work area (serving store, 알림톡 balance, manual entry). */
  notices?: ReactNode;
  menuSiteId: string;
  slug: string;
  businessDate: string;
  entries: PickupQueueEntry[];
  pickupOrders: boolean;
  autoAccept?: boolean;
  cooking: PickupCookingOrder[];
  autoCompleteMinutes: number;
  canEditSettings: boolean;
}) {
  const now = useNow();
  useAutoRefresh();
  const [historyOpen, setHistoryOpen] = useState(false);
  // Phones show one column at a time (2026-12-16, canvas PickupE 04): 준비됐어요 first.
  const [phoneColumn, setPhoneColumn] = useState<PhoneColumn>("waiting");
  const waiting = entries.filter((entry) => entry.status === "waiting");
  const ready = entries.filter((entry) => entry.status === "ready");
  const completed = entries.filter((entry) => entry.status === "completed");
  const cancelled = entries.filter((entry) => entry.status === "cancelled");
  const processed = entries.filter((entry) => entry.status === "completed" || entry.status === "cancelled");
  const waits = completed.flatMap((entry) => {
    if (!entry.readyAt || !entry.completedAt) return [];
    const minutes = (new Date(entry.completedAt).getTime() - new Date(entry.readyAt).getTime()) / 60_000;
    return Number.isFinite(minutes) && minutes >= 0 ? [minutes] : [];
  });
  const averageWait = waits.length ? Math.round(waits.reduce((sum, value) => sum + value, 0) / waits.length) : null;
  const rowProps = { menuSiteId, now, autoCompleteMinutes };

  const columns: { key: PhoneColumn; label: string; count: number }[] = [
    ...(pickupOrders ? [{ key: "cooking" as const, label: "만드는 중", count: cooking.length }] : []),
    { key: "waiting", label: pickupOrders ? "준비됐어요" : "준비 중", count: waiting.length },
    { key: "ready", label: "요청함", count: ready.length },
  ];
  const shown = (key: PhoneColumn) => (phoneColumn === key ? "" : undefined);
  return (
    <div className="am-pk">
      {/* 대기번호 소리 (2026-12-13): an order that reaches 준비됐어요 rings this device when 알림 · 소리 › 준비된 대기번호 is on. */}
      {pickupOrders ? <OperationalArrivalAlert menuSiteId={menuSiteId} kind="pickup" arrivalIds={waiting.filter(entry => entry.orderId).map(entry => entry.id)} /> : null}
      {/* 픽업 요청 editorial (2026-12-16, canvas PickupE; user: "응 그렇게 해줘"): page head = title, how it works and the two
          tools; a white 오늘 row under it; the gray work area holds the columns, as on the counter and the kitchen. */}
      <AmOpsTitlebarTools>
        <span className="am-pk-how">{pickupOrders ? "손님이 가지러 와요 · 번호 = 주문 번호" : "번호를 직접 등록해 불러요"}</span>
        <AmOpsSpacer />
        <ManualRegister menuSiteId={menuSiteId} pickupOrders={pickupOrders} />
        {/* PC·태블릿은 새 창, 휴대폰은 같은 탭 (요약과 같은 규칙). */}
        <AmOpsNewWindowLink href={`/pickup/${encodeURIComponent(slug)}`} className={amButtonClass({ variant: "outline" })}>
          고객 대기판 열기
          <ArrowUpRight aria-hidden="true" />
        </AmOpsNewWindowLink>
      </AmOpsTitlebarTools>
      <div className="am-pk-today" aria-label={`${businessDate} 오늘 처리`}>
        <b>오늘</b>
        <span>픽업 완료<strong>{completed.length}</strong></span>
        <span>취소<strong>{cancelled.length}</strong></span>
        <span>평균 기다린 시간<strong>{averageWait === null ? "—" : `${averageWait}분`}</strong></span>
        <span className="am-pk-vr" aria-hidden="true" />
        <AutoCompleteSetting menuSiteId={menuSiteId} minutes={autoCompleteMinutes} editable={canEditSettings} />
        <button type="button" className={`${amButtonClass({ variant: "outline", size: "sm" })} am-pk-hist`} onClick={() => setHistoryOpen(true)}>
          <History aria-hidden="true" />오늘 이력 · 다시 부르기
        </button>
      </div>
      <div className="am-pk-work">
        {notices}
        <div className="am-pk-seg" role="group" aria-label="볼 칸">
          {columns.map(column => (
            <button key={column.key} type="button" aria-pressed={phoneColumn === column.key} onClick={() => setPhoneColumn(column.key)}>
              {column.label} {column.count}
            </button>
          ))}
        </div>
        <div className="am-pk-cols" data-cols={pickupOrders ? 3 : 2}>
          {pickupOrders ? (
            <section className="am-pk-col" data-stage="cooking" data-show={shown("cooking")} aria-label={`만드는 중 ${cooking.length}건`}>
              <h3>만드는 중 <small>{cooking.length}</small></h3>
              <div className="am-pk-list">
                {cooking.map((order) => {
                  const stage = order.status === "received" && autoAccept ? "조리 전" : COOKING_LABELS[order.status] ?? "조리 중";
                  const minutes = now === null ? null : pickupWaitMinutes(order.createdAt, now);
                  return (
                    <div key={order.id} className="am-pk-mini">
                      <b className="tabular-nums">{order.orderNumber}</b>
                      <span>{[order.tableLabel, minutes === null ? null : `${minutes}분`].filter(Boolean).join(" · ") || `${formatTime(order.createdAt)} 주문`}</span>
                      <em className="am-pk-dl" data-stage={order.status === "cooking" ? "cooking" : "waiting"}>{stage}</em>
                    </div>
                  );
                })}
                {cooking.length === 0 ? <p className="am-pk-empty">만들고 있는 주문이 없어요</p> : null}
              </div>
              <p className="am-pk-note">주방에서 조리 완료를 누르면 옆 칸으로 넘어가요</p>
            </section>
          ) : null}
          <section className="am-pk-col" data-stage="waiting" data-show={shown("waiting")} aria-label={`${pickupOrders ? "준비됐어요 · 손님 부르기" : "준비 중"} ${waiting.length}건`}>
            <h3>{pickupOrders ? "준비됐어요 · 손님 부르기" : "준비 중"} <small>{waiting.length}</small></h3>
            <div className="am-pk-list">
              {waiting.map((entry) => <QueueEntryRow key={entry.id} entry={entry} {...rowProps} />)}
              {waiting.length === 0 ? <p className="am-pk-empty">{pickupOrders ? "조리 완료한 주문이 여기에 와요" : "준비 중인 번호가 없어요"}</p> : null}
            </div>
          </section>
          <section className="am-pk-col" data-stage="ready" data-show={shown("ready")} aria-label={`픽업 요청함 ${ready.length}건`}>
            <h3>픽업 요청함 <small>{ready.length}</small><span>대기판에 크게 떠 있어요</span></h3>
            <div className="am-pk-list">
              {ready.map((entry) => <QueueEntryRow key={entry.id} entry={entry} {...rowProps} />)}
              {ready.length === 0 ? <p className="am-pk-empty">부른 번호가 없어요</p> : null}
            </div>
          </section>
        </div>
      </div>
      <AmDialog open={historyOpen} onOpenChange={setHistoryOpen} title="오늘 처리 이력" subtitle={`${koreanDay(businessDate)} · ${processed.length}건`} size="lg" surface="ops">
        {processed.length > 0 ? (
          <div className="am-ops-tablewrap">
            <table className="am-ops-table" data-density="dense">
              <thead>
                <tr>
                  <th scope="col">번호</th>
                  <th scope="col">상태</th>
                  <th scope="col">등록</th>
                  <th scope="col">처리</th>
                  <th scope="col"><span className="sr-only">관리</span></th>
                </tr>
              </thead>
              <tbody>
                {processed.map((entry) => (
                  <tr key={entry.id} data-row="done">
                    <td data-nowrap><b className="tabular-nums">{entry.queueNumber}</b></td>
                    <td data-nowrap><span className="am-pk-dl" style={{ "--d": STATUS_DOTS[entry.status] } as CSSProperties}>{STATUS_LABELS[entry.status]}{entry.autoCompleted ? " · 자동" : ""}</span></td>
                    <td data-nowrap className="tabular-nums">{formatTime(entry.createdAt)}</td>
                    <td data-nowrap className="tabular-nums">{formatTime(entry.completedAt ?? entry.cancelledAt)}</td>
                    <td data-nowrap>{entry.status === "completed" ? <RecallButton menuSiteId={menuSiteId} entryId={entry.id} /> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="am-pk-empty">오늘 처리한 번호가 없어요</p>
        )}
      </AmDialog>
    </div>
  );
}

/** 번호 직접 등록 (canvas 14-2): a 340px popup under the work-bar button, for orders taken outside ArtiMenu. */
function ManualRegister({ menuSiteId, pickupOrders }: { menuSiteId: string; pickupOrders: boolean }) {
  const [state, action, pending] = useActionState(createPickupQueueAction, initialPickupQueueActionState);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [closedFor, setClosedFor] = useState<PickupQueueActionState | null>(null);
  if (state.status === "success" && open && closedFor !== state) { setClosedFor(state); setOpen(false); }
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onDown = (event: PointerEvent) => { if (!wrapRef.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  return (
    <div className="am-pk-regwrap" ref={wrapRef}>
      <ActionFeedbackToast message={state.message} tone={state.status === "success" ? "success" : "error"} eventKey={state} />
      <button type="button" className={amButtonClass({ variant: "outline" })} aria-expanded={open} aria-controls="pickupManualRegister" onClick={() => setOpen((value) => !value)}>
        <Plus aria-hidden="true" /> 번호 직접 등록
      </button>
      {open ? (
        <form id="pickupManualRegister" action={action} className="am-pk-reg" aria-label="번호 직접 등록">
          <div className="am-pk-reg-head">
            <h5>번호 직접 등록</h5>
            <button type="button" aria-label="닫기" onClick={() => setOpen(false)}><X aria-hidden="true" /></button>
          </div>
          <p>포스 · 배달앱 · 전화 주문 번호를 대기판에 띄워요 (1~9999)</p>
          <input type="hidden" name="menuSiteId" value={menuSiteId} />
          <label className="am-pk-reg-field">
            <span>번호</span>
            <input ref={inputRef} name="queueNumber" type="number" inputMode="numeric" min={1} max={9999} required className="am-input" />
          </label>
          <label className="am-pk-reg-field">
            <span>메모 <small>(선택)</small></span>
            <input name="memo" type="text" maxLength={20} placeholder="예: 배달앱" autoComplete="off" className="am-input" />
          </label>
          {state.status === "error" && state.message ? <AmNotice tone="error" role="alert">{state.message}</AmNotice> : null}
          <button type="submit" disabled={pending} className={`${amButtonClass({ variant: "primary" })} am-pk-w`}>
            {pending ? "등록 중" : pickupOrders ? "‘준비됐어요’에 올리기" : "‘준비 중’에 올리기"}
          </button>
        </form>
      ) : null}
    </div>
  );
}

function QueueEntryRow({ menuSiteId, entry, now, autoCompleteMinutes }: {
  menuSiteId: string; entry: PickupQueueEntry; now: number | null; autoCompleteMinutes: number;
}) {
  const [state, action, pending] = useActionState(transitionPickupQueueAction, initialPickupQueueActionState);
  const [callState, callAction, callPending] = useActionState(callPickupQueueAction, initialPickupQueueActionState);
  const [againState, againAction, againPending] = useActionState(renotifyPickupQueueAction, initialPickupQueueActionState);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const called = entry.status === "ready";
  const busy = pending || callPending || againPending;
  const feedback = againState.message ? againState : callState.message ? callState : state;
  // 4-3: minutes since the last call; from PICKUP_LONG_WAIT_MINUTES a red chip and a black 다시 알리기.
  const wait = called && now !== null ? pickupWaitMinutes(entry.readyAt, now) : 0;
  const longWait = wait >= PICKUP_LONG_WAIT_MINUTES;
  const since = now === null ? null : pickupWaitMinutes(called ? entry.readyAt : entry.createdAt, now);
  const ago = since === null ? formatTime(called ? entry.readyAt : entry.createdAt) : since < 1 ? "방금" : `${since}분 전`;
  const manual = !entry.orderId;
  const meta = called
    ? [`${manual ? "대기판에 띄움" : entry.alimtalkSent ? "알림톡 보냄" : "대기판에 띄움"} · ${ago}`, longWait && autoCompleteMinutes > 0 ? `${autoCompleteMinutes}분이 되면 저절로 픽업 완료` : null]
    : manual ? [`등록 · ${ago}`] : [`조리 완료 · ${ago}`, entry.phoneTail ? `010-••••-${entry.phoneTail}` : "번호 없음"];
  return (
    <form action={action} className="am-pk-card" data-called={called ? "" : undefined}>
      <ActionFeedbackToast message={state.message} tone={state.status === "success" ? "success" : "error"} eventKey={state} />
      <ActionFeedbackToast message={callState.message} tone={callState.status === "success" ? "success" : "error"} eventKey={callState} />
      <ActionFeedbackToast message={againState.message} tone={againState.status === "success" ? "success" : "error"} eventKey={againState} />
      <input type="hidden" name="menuSiteId" value={menuSiteId} />
      <input type="hidden" name="entryId" value={entry.id} />
      <div className="am-pk-top">
        <b className="am-pk-num tabular-nums">{entry.queueNumber}</b>
        <span className="am-pk-who">
          <b>{manual ? <><span className="am-pk-ext">직접 등록</span>{entry.memo ? <span>{entry.memo}</span> : null}</> : entry.tableLabel ?? `${entry.queueNumber}번 주문`}</b>
          <small>{meta.filter(Boolean).join(" · ")}</small>
        </span>
        {/* 취소 lives in ⋯ like the kitchen ticket (2026-12-10); the hidden button keeps the same form submit. */}
        <button ref={cancelRef} type="submit" name="nextStatus" value="cancelled" hidden tabIndex={-1} aria-hidden="true" />
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button type="button" className="am-pk-more" aria-label={`${entry.queueNumber}번 더 보기`} title="더 보기" disabled={busy}><MoreHorizontal aria-hidden="true" /></button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="am-ops-kmenu">
            <DropdownMenuItem variant="destructive" onSelect={() => cancelRef.current?.form?.requestSubmit(cancelRef.current)}><X aria-hidden="true" /> 번호 취소</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {longWait ? <span className="am-pk-late" role="status"><Clock aria-hidden="true" />{wait}분째 기다리는 중</span> : null}
      {!called && entry.alimtalkBlocked ? <span className="am-pk-late" role="status">못 보냄 · 잔액 부족</span> : null}
      <div className="am-pk-acts" data-one={called ? undefined : ""}>
        {called ? (<>
          <button type="submit" formAction={againAction} disabled={busy} data-again
            className={amButtonClass({ variant: longWait ? "primary" : "outline" })}>
            <Bell aria-hidden="true" />{againPending ? "알리는 중" : "다시 알리기"}
          </button>
          <button type="submit" name="nextStatus" value="completed" disabled={busy} className={amButtonClass({ variant: "outline" })}>
            <Check aria-hidden="true" />{pending ? "처리 중" : "픽업 완료"}
          </button>
        </>) : (
          <button type="submit" formAction={callAction} disabled={busy} className={amButtonClass({ variant: "primary" })}>
            {entry.canAlimtalk ? <MessageSquare aria-hidden="true" /> : <Monitor aria-hidden="true" />}
            {callPending ? "부르는 중" : entry.canAlimtalk ? "알림톡 보내기" : "대기판에 띄우기"}
          </button>
        )}
      </div>
      {feedback.status === "error" && feedback.message ? (
        <AmNotice tone="error" role="alert">
          {feedback.message}
        </AmNotice>
      ) : null}
    </form>
  );
}

/** The board refreshes itself every 15 seconds and when the window gets focus (was OperationsDashboardRefresh). */
function useAutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    const update = () => { if (document.visibilityState === "visible") router.refresh(); };
    const timer = window.setInterval(update, 15_000);
    window.addEventListener("focus", update);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", update); };
  }, [router]);
}

/** Client clock for the wait minutes; null until mounted so the server and client markup agree. */
function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

function AutoCompleteSetting({ menuSiteId, minutes, editable }: { menuSiteId: string; minutes: number; editable: boolean }) {
  const [state, action, pending] = useActionState(savePickupAutoCompleteAction, initialPickupQueueActionState);
  const label = (value: number) => (value === 0 ? "끔" : `${value}분`);
  if (!editable) return <span className="am-pk-auto">{minutes === 0 ? "자동 픽업 완료 꺼짐" : `부르고 ${minutes}분 지나면 자동 픽업 완료`}</span>;
  return (
    <form action={action} className="am-pk-auto">
      <ActionFeedbackToast message={state.message} tone={state.status === "success" ? "success" : "error"} eventKey={state} />
      <input type="hidden" name="menuSiteId" value={menuSiteId} />
      <label htmlFor="pickupAutoComplete">부르고</label>
      <select id="pickupAutoComplete" name="autoCompleteMinutes" defaultValue={String(minutes)} disabled={pending}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}>
        {PICKUP_AUTO_COMPLETE_MINUTES.map((value) => <option key={value} value={value}>{label(value)}</option>)}
      </select>
      <span>지나면 자동 픽업 완료</span>
      <span className="am-pk-help"><InfoTooltip label="자동 픽업 완료 안내">
        <p>손님을 부르고 정한 시간이 지나면 픽업 완료로 옮기고 대기판에서 내려요. 다시 알리기를 누르면 시간을 처음부터 세요.</p>
        <p>잘못 완료된 번호는 오늘 이력에서 다시 부를 수 있어요.</p>
      </InfoTooltip></span>
    </form>
  );
}

function RecallButton({ menuSiteId, entryId }: { menuSiteId: string; entryId: string }) {
  const [state, action, pending] = useActionState(recallPickupQueueAction, initialPickupQueueActionState);
  return (
    <form action={action}>
      <ActionFeedbackToast message={state.message} tone={state.status === "success" ? "success" : "error"} eventKey={state} />
      <input type="hidden" name="menuSiteId" value={menuSiteId} />
      <input type="hidden" name="entryId" value={entryId} />
      <button type="submit" disabled={pending} className={amButtonClass({ variant: "outline", size: "sm" })}>
        {pending ? "부르는 중" : "다시 부르기"}
      </button>
    </form>
  );
}

/** "2026-12-14" → "12월 14일 (월)", the same day words as 주문 이력. */
function koreanDay(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  const weekday = new Intl.DateTimeFormat("ko-KR", { weekday: "short", timeZone: "Asia/Seoul" }).format(new Date(`${value}T12:00:00+09:00`));
  return `${Number(match[2])}월 ${Number(match[3])}일 (${weekday})`;
}
