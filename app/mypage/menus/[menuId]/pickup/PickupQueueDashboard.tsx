"use client";

import { useActionState, useEffect, useState } from "react";

import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { amButtonClass, AmNotice } from "@/components/renewal";
import { AmOpsCard, AmOpsChip, AmOpsEmpty } from "@/components/renewal/AmOps";
import OperationsDashboardRefresh from "@/components/mypage/OperationsDashboardRefresh";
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

const STATUS_TONES = {
  waiting: "neutral",
  ready: "accent",
  completed: "success",
  cancelled: "neutral",
} as const;

const COOKING_LABELS: Record<string, string> = { received: "접수 전", accepted: "조리 전", cooking: "조리 중" };

const timeFormat = new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Seoul" });
function formatTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : timeFormat.format(date);
}

/**
 * Store operations 대기번호, renewal C step 4-2 (주문 번호 = 대기번호): a pickup progress board. 픽업 stores show
 * 만드는 중 (kitchen orders, then manual numbers) → 준비됐어요 · 손님 부르기 (finished orders under their order
 * number) → 픽업 요청함; other stores keep 준비 중 → 픽업 요청함. No number pad: a small 번호 직접 등록 for
 * orders outside ArtiMenu.
 */
export default function PickupQueueDashboard({
  menuSiteId,
  slug,
  businessDate,
  entries,
  pickupOrders,
  cooking,
  autoCompleteMinutes,
  canEditSettings,
}: {
  menuSiteId: string;
  slug: string;
  businessDate: string;
  entries: PickupQueueEntry[];
  pickupOrders: boolean;
  cooking: PickupCookingOrder[];
  autoCompleteMinutes: number;
  canEditSettings: boolean;
}) {
  const now = useNow();
  const [createState, createAction, createPending] = useActionState(
    createPickupQueueAction,
    initialPickupQueueActionState,
  );
  const manualWaiting = entries.filter((entry) => entry.status === "waiting" && !entry.orderId);
  const toCall = entries.filter((entry) => entry.status === "waiting" && entry.orderId);
  const ready = entries.filter((entry) => entry.status === "ready");
  const completed = entries.filter((entry) => entry.status === "completed");
  const processed = entries.filter((entry) => entry.status === "completed" || entry.status === "cancelled");

  return (
    <div className="am-ops-page">
      <ActionFeedbackToast
        message={createState.message}
        tone={createState.status === "success" ? "success" : "error"}
        eventKey={createState}
      />
      <dl className="am-ops-pstat" aria-label={`${businessDate} 대기번호 현황`}>
        <div><dt>{pickupOrders ? "만드는 중" : "준비 중"}</dt><dd>{cooking.length + manualWaiting.length}</dd></div>
        <div><dt>손님 부르기</dt><dd data-accent={toCall.length > 0 ? "" : undefined}>{toCall.length}</dd></div>
        <div><dt>픽업 요청</dt><dd>{ready.length}</dd></div>
        <div><dt>픽업 완료</dt><dd>{completed.length}</dd></div>
      </dl>

      <div className="am-ops-ptools">
        <form action={createAction} className="am-ops-preg">
          <input type="hidden" name="menuSiteId" value={menuSiteId} />
          <label htmlFor="queueNumber">번호 직접 등록</label>
          <input id="queueNumber" name="queueNumber" type="number" inputMode="numeric" min={1} max={9999} required
            placeholder="번호" className="am-input" />
          <button type="submit" disabled={createPending} className={amButtonClass({ variant: "outline", size: "sm" })}>
            {createPending ? "등록 중" : "등록"}
          </button>
          <span className="am-ops-help"><InfoTooltip label="번호 직접 등록 안내">
            <p>전화·배달앱처럼 아티메뉴 밖에서 받은 주문의 번호를 적어 대기판에 올려요. 1부터 9999까지, 오늘 이미 쓴 번호는 다시 쓸 수 없어요.</p>
            {pickupOrders ? <p>아티메뉴로 받은 주문은 주방에서 조리 완료를 누르면 주문 번호 그대로 자동으로 들어와요.</p> : null}
          </InfoTooltip></span>
        </form>
        <div className="am-ops-ptools-end">
          <AutoCompleteSetting menuSiteId={menuSiteId} minutes={autoCompleteMinutes} editable={canEditSettings} />
          <a href={`/pickup/${encodeURIComponent(slug)}`} target="_blank" rel="noreferrer" aria-label="고객 대기판 열기 (새 창)"
            className={amButtonClass({ variant: "outline", size: "sm" })}>
            고객 대기판 열기
            <ArrowUpRight aria-hidden="true" />
          </a>
          <OperationsDashboardRefresh />
        </div>
      </div>
      {createState.status === "error" && createState.message ? (
        <AmNotice tone="error" role="alert">{createState.message}</AmNotice>
      ) : null}

      <div className="am-ops-pcols" data-cols={pickupOrders ? 3 : 2}>
        <AmOpsCard title={pickupOrders ? "만드는 중" : "준비 중"} meta={`${cooking.length + manualWaiting.length}건`}>
          {cooking.length + manualWaiting.length > 0 ? (
            <ul className="am-ops-plist">
              {cooking.map((order) => (
                <li key={order.id} className="am-ops-pnum" data-pickup-status="cooking">
                  <b>{order.orderNumber}</b>
                  <span>{COOKING_LABELS[order.status] ?? "조리 중"} · {formatTime(order.createdAt)} 주문</span>
                </li>
              ))}
              {manualWaiting.map((entry) => <QueueEntryRow key={entry.id} menuSiteId={menuSiteId} entry={entry} now={now} autoCompleteMinutes={autoCompleteMinutes} />)}
            </ul>
          ) : (
            <AmOpsEmpty>{pickupOrders ? "만들고 있는 주문이 없어요." : "준비 중인 번호가 없어요."}</AmOpsEmpty>
          )}
        </AmOpsCard>
        {pickupOrders ? (
          <QueueColumn title="준비됐어요 · 손님 부르기" entries={toCall} menuSiteId={menuSiteId} empty="조리 완료한 주문이 여기에 와요." now={now} autoCompleteMinutes={autoCompleteMinutes} />
        ) : null}
        <QueueColumn title="픽업 요청함" entries={ready} menuSiteId={menuSiteId} empty="부른 번호가 없어요." now={now} autoCompleteMinutes={autoCompleteMinutes} />
      </div>

      <AmOpsCard flush title="오늘 처리 이력" meta={`${businessDate} · ${processed.length}건`}>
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
                    <td data-nowrap><AmOpsChip tone={STATUS_TONES[entry.status]}>{STATUS_LABELS[entry.status]}{entry.autoCompleted ? " · 자동" : ""}</AmOpsChip></td>
                    <td data-nowrap className="tabular-nums">{formatTime(entry.createdAt)}</td>
                    <td data-nowrap className="tabular-nums">{formatTime(entry.completedAt ?? entry.cancelledAt)}</td>
                    <td data-nowrap>{entry.status === "completed" ? <RecallButton menuSiteId={menuSiteId} entryId={entry.id} /> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <AmOpsEmpty>처리 이력이 없습니다.</AmOpsEmpty>
        )}
      </AmOpsCard>
    </div>
  );
}

function QueueColumn({ title, entries, menuSiteId, empty, now, autoCompleteMinutes }: {
  title: string; entries: PickupQueueEntry[]; menuSiteId: string; empty: string; now: number | null; autoCompleteMinutes: number;
}) {
  return (
    <AmOpsCard title={title} meta={`${entries.length}건`}>
      {entries.length > 0 ? (
        <ul className="am-ops-plist">
          {entries.map((entry) => <QueueEntryRow key={entry.id} menuSiteId={menuSiteId} entry={entry} now={now} autoCompleteMinutes={autoCompleteMinutes} />)}
        </ul>
      ) : (
        <AmOpsEmpty>{empty}</AmOpsEmpty>
      )}
    </AmOpsCard>
  );
}

function QueueEntryRow({ menuSiteId, entry, now, autoCompleteMinutes }: {
  menuSiteId: string; entry: PickupQueueEntry; now: number | null; autoCompleteMinutes: number;
}) {
  const [state, action, pending] = useActionState(transitionPickupQueueAction, initialPickupQueueActionState);
  const [callState, callAction, callPending] = useActionState(callPickupQueueAction, initialPickupQueueActionState);
  const [againState, againAction, againPending] = useActionState(renotifyPickupQueueAction, initialPickupQueueActionState);
  const called = entry.status === "ready";
  const busy = pending || callPending || againPending;
  const feedback = againState.message ? againState : callState.message ? callState : state;
  // 4-3: minutes since the last call; from PICKUP_LONG_WAIT_MINUTES a red chip and a black 다시 알리기.
  const wait = called && now !== null ? pickupWaitMinutes(entry.readyAt, now) : 0;
  const longWait = wait >= PICKUP_LONG_WAIT_MINUTES;
  const autoLeft = called && now !== null && autoCompleteMinutes > 0 ? Math.max(0, autoCompleteMinutes - wait) : null;
  return (
    <li className="am-ops-pnum" data-pickup-status={entry.status} data-called={called ? "" : undefined}>
      <ActionFeedbackToast message={state.message} tone={state.status === "success" ? "success" : "error"} eventKey={state} />
      <ActionFeedbackToast message={callState.message} tone={callState.status === "success" ? "success" : "error"} eventKey={callState} />
      <ActionFeedbackToast message={againState.message} tone={againState.status === "success" ? "success" : "error"} eventKey={againState} />
      <b>{entry.queueNumber}</b>
      <span>{called ? `불렀어요 · ${formatTime(entry.readyAt)}${autoLeft !== null ? ` · ${autoLeft}분 뒤 자동 완료` : ""}` : entry.orderId ? `조리 완료 · ${formatTime(entry.createdAt)}` : `직접 등록 · ${formatTime(entry.createdAt)}`}</span>
      {longWait ? <span className="am-ops-pwait" role="status">{wait}분째 기다리는 중</span> : null}
      {!called && entry.alimtalkBlocked ? <span className="am-ops-pwait" role="status">못 보냄 · 잔액 부족</span> : null}
      <form action={action} className="am-ops-actions" data-called={called ? "" : undefined}>
        <input type="hidden" name="menuSiteId" value={menuSiteId} />
        <input type="hidden" name="entryId" value={entry.id} />
        <button type="submit" name="nextStatus" value="cancelled" disabled={busy} className={amButtonClass({ variant: "outline", size: "sm" })}>
          취소
        </button>
        {called ? (<>
          <button type="submit" name="nextStatus" value="completed" disabled={busy} className={amButtonClass({ variant: "outline", size: "sm" })}>
            {pending ? "처리 중" : "픽업 완료"}
          </button>
          <button type="submit" formAction={againAction} disabled={busy} data-again
            className={amButtonClass({ variant: longWait ? "primary" : "outline", size: "sm" })}>
            {againPending ? "알리는 중" : "다시 알리기"}
          </button>
        </>) : (
          <button type="submit" formAction={callAction} disabled={busy} className={amButtonClass({ variant: "primary", size: "sm" })}>
            {callPending ? "부르는 중" : entry.canAlimtalk ? "알림톡 보내기" : "대기판에 띄우기"}
          </button>
        )}
      </form>
      {feedback.status === "error" && feedback.message ? (
        <AmNotice tone="error" role="alert">
          {feedback.message}
        </AmNotice>
      ) : null}
    </li>
  );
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
  const label = (value: number) => (value === 0 ? "끔" : `${value}분 뒤`);
  if (!editable) return <span className="am-ops-pauto">자동 픽업 완료 · {label(minutes)}</span>;
  return (
    <form action={action} className="am-ops-pauto">
      <ActionFeedbackToast message={state.message} tone={state.status === "success" ? "success" : "error"} eventKey={state} />
      <input type="hidden" name="menuSiteId" value={menuSiteId} />
      <label htmlFor="pickupAutoComplete">부르고 자동 픽업 완료</label>
      <select id="pickupAutoComplete" name="autoCompleteMinutes" defaultValue={String(minutes)} disabled={pending} className="am-select"
        onChange={(event) => event.currentTarget.form?.requestSubmit()}>
        {PICKUP_AUTO_COMPLETE_MINUTES.map((value) => <option key={value} value={value}>{label(value)}</option>)}
      </select>
      <span className="am-ops-help"><InfoTooltip label="자동 픽업 완료 안내">
        <p>손님을 부르고 정한 시간이 지나면 픽업 완료로 옮기고 대기판에서 내려요. 다시 알리기를 누르면 시간을 처음부터 세요.</p>
        <p>잘못 완료된 번호는 오늘 처리 이력에서 다시 부를 수 있어요.</p>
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
