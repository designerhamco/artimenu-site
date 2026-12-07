"use client";

import { useActionState } from "react";

import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { amButtonClass, AmNotice } from "@/components/renewal";
import { AmOpsCard, AmOpsChip, AmOpsEmpty } from "@/components/renewal/AmOps";
import type { PickupQueueEntry } from "@/lib/server/pickup-queue-service";

import {
  createPickupQueueAction,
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
  completed: "수령 완료",
  cancelled: "취소",
} as const;

const STATUS_TONES = {
  waiting: "neutral",
  ready: "accent",
  completed: "success",
  cancelled: "neutral",
} as const;

const timeFormat = new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Seoul" });
function formatTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : timeFormat.format(date);
}

/**
 * Store operations 대기번호. Renewal C (OpsSubC2 section 05): a big number field and a full-width 등록 button,
 * numbers as large tiles (픽업 요청 = orange tint), same actions and data as renewal B.
 */
export default function PickupQueueDashboard({
  menuSiteId,
  slug,
  businessDate,
  entries,
}: {
  menuSiteId: string;
  slug: string;
  businessDate: string;
  entries: PickupQueueEntry[];
}) {
  const [createState, createAction, createPending] = useActionState(
    createPickupQueueAction,
    initialPickupQueueActionState,
  );
  const waiting = entries.filter((entry) => entry.status === "waiting");
  const ready = entries.filter((entry) => entry.status === "ready");
  const completed = entries.filter((entry) => entry.status === "completed");
  const cancelled = entries.filter((entry) => entry.status === "cancelled");
  const processed = entries.filter((entry) => entry.status === "completed" || entry.status === "cancelled");

  return (
    <div className="am-ops-page">
      <ActionFeedbackToast
        message={createState.message}
        tone={createState.status === "success" ? "success" : "error"}
        eventKey={createState}
      />
      <dl className="am-ops-pstat" aria-label={`${businessDate} 대기번호 현황`}>
        <div><dt>준비 중</dt><dd>{waiting.length}</dd></div>
        <div><dt>픽업 요청</dt><dd data-accent={ready.length > 0 ? "" : undefined}>{ready.length}</dd></div>
        <div><dt>수령 완료</dt><dd>{completed.length}</dd></div>
        <div><dt>취소</dt><dd>{cancelled.length}</dd></div>
      </dl>

      <div className="am-ops-pwork">
        <AmOpsCard
          title="수동 대기번호 등록"
          help={<span className="am-ops-help"><InfoTooltip label="수동 대기번호 등록 안내"><p>POS 연동 없이 번호만 등록합니다. 결제·주문 데이터와는 연결되지 않습니다.</p></InfoTooltip></span>}
        >
          <div className="am-ops-page">
            <form action={createAction} className="am-ops-preg">
              <input type="hidden" name="menuSiteId" value={menuSiteId} />
              <label className="sr-only" htmlFor="queueNumber">대기번호</label>
              <input
                id="queueNumber"
                name="queueNumber"
                type="number"
                inputMode="numeric"
                min={1}
                max={9999}
                required
                placeholder="대기번호 입력"
                className="am-input"
              />
              <button type="submit" disabled={createPending} className={amButtonClass({ variant: "primary", block: true })}>
                {createPending ? "등록 중" : "등록"}
              </button>
            </form>
            {createState.status === "error" && createState.message ? (
              <AmNotice tone="error" role="alert">{createState.message}</AmNotice>
            ) : null}
            <a
              href={`/pickup/${encodeURIComponent(slug)}`}
              target="_blank"
              rel="noreferrer"
              aria-label="고객 대기판 열기 (새 창)"
              className={amButtonClass({ variant: "outline", block: true })}
            >
              고객 대기판 열기
              <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
        </AmOpsCard>

        <div className="am-ops-pcols">
          <QueueColumn title="준비 중" entries={waiting} menuSiteId={menuSiteId} empty="준비 중인 번호가 없어요." />
          <QueueColumn title="픽업 요청" entries={ready} menuSiteId={menuSiteId} empty="픽업 요청한 번호가 없어요." />
        </div>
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
                </tr>
              </thead>
              <tbody>
                {processed.map((entry) => (
                  <tr key={entry.id} data-row="done">
                    <td data-nowrap><b className="tabular-nums">{entry.queueNumber}</b></td>
                    <td data-nowrap><AmOpsChip tone={STATUS_TONES[entry.status]}>{STATUS_LABELS[entry.status]}</AmOpsChip></td>
                    <td data-nowrap className="tabular-nums">{formatTime(entry.createdAt)}</td>
                    <td data-nowrap className="tabular-nums">{formatTime(entry.completedAt ?? entry.cancelledAt)}</td>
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

function QueueColumn({ title, entries, menuSiteId, empty }: { title: string; entries: PickupQueueEntry[]; menuSiteId: string; empty: string }) {
  return (
    <AmOpsCard title={title} meta={`${entries.length}건`}>
      {entries.length > 0 ? (
        <ul className="am-ops-plist">
          {entries.map((entry) => <QueueEntryRow key={entry.id} menuSiteId={menuSiteId} entry={entry} />)}
        </ul>
      ) : (
        <AmOpsEmpty>{empty}</AmOpsEmpty>
      )}
    </AmOpsCard>
  );
}

function QueueEntryRow({ menuSiteId, entry }: { menuSiteId: string; entry: PickupQueueEntry }) {
  const [state, action, pending] = useActionState(transitionPickupQueueAction, initialPickupQueueActionState);
  const nextStatus = entry.status === "waiting" ? "ready" : "completed";
  const nextLabel = entry.status === "waiting" ? "픽업 요청" : "수령 완료";
  const called = entry.status === "ready";
  return (
    <li className="am-ops-pnum" data-pickup-status={entry.status} data-called={called ? "" : undefined}>
      <ActionFeedbackToast
        message={state.message}
        tone={state.status === "success" ? "success" : "error"}
        eventKey={state}
      />
      <b>{entry.queueNumber}</b>
      <span>{called ? `픽업 요청 · ${formatTime(entry.readyAt)}` : `등록 · ${formatTime(entry.createdAt)}`}</span>
      <form action={action} className="am-ops-actions">
        <input type="hidden" name="menuSiteId" value={menuSiteId} />
        <input type="hidden" name="entryId" value={entry.id} />
        <button
          type="submit"
          name="nextStatus"
          value="cancelled"
          disabled={pending}
          className={amButtonClass({ variant: "outline", size: "sm" })}
        >
          취소
        </button>
        <button
          type="submit"
          name="nextStatus"
          value={nextStatus}
          disabled={pending}
          className={amButtonClass({ variant: "primary", size: "sm" })}
        >
          {pending ? "처리 중" : nextLabel}
        </button>
      </form>
      {state.status === "error" && state.message ? (
        <AmNotice tone="error" role="alert">
          {state.message}
        </AmNotice>
      ) : null}
    </li>
  );
}
