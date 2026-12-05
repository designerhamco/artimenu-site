"use client";

import { useActionState } from "react";

import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import type { PickupQueueEntry } from "@/lib/server/pickup-queue-service";

import {
  createPickupQueueAction,
  transitionPickupQueueAction,
  type PickupQueueActionState,
} from "./actions";
import { Badge } from "@/app/components/ui/badge";
import { ContentPanel } from "@/app/components/ui/content-panel";
import { FieldActionRow } from "@/app/components/ui/field-action-row";
import { ArrowUpRight } from "@/app/components/ui/site-arrow";
import type { SiteChipTone } from "@/lib/site-chip";

import styles from "./PickupQueueDashboard.module.css";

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

/** Sheet ⑦: waiting numbers carry a black dot, numbers to collect the orange one. */
const STATUS_TONES: Record<PickupQueueEntry["status"], SiteChipTone> = {
  waiting: "trial",
  ready: "pending",
  completed: "paid",
  cancelled: "ended",
};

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
  const activeEntries = entries.filter((entry) => entry.status === "waiting" || entry.status === "ready");
  const completedEntries = entries.filter((entry) => entry.status === "completed" || entry.status === "cancelled");

  return (
    <div className="site-stack-group">
      <ActionFeedbackToast
        message={createState.message}
        tone={createState.status === "success" ? "success" : "error"}
        eventKey={createState}
      />
      <ContentPanel>
        <div className="site-content-heading-row">
          <div className="site-stack-title">
            <h3 className="type-content-title">수동 대기번호 등록</h3>
            <p className="type-body-sm site-copy-muted">
              POS 연동 없이 번호만 등록합니다. 결제·주문 데이터와는 연결되지 않습니다.
            </p>
          </div>
          <a
            href={`/pickup/${encodeURIComponent(slug)}`}
            target="_blank"
            rel="noreferrer"
            aria-label="고객 대기판 열기 (새 창)"
            className="site-button site-button-outline site-button-compact"
          >
            고객 대기판 열기
            <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
        <form action={createAction} className={styles.createForm}>
          <input type="hidden" name="menuSiteId" value={menuSiteId} />
          <FieldActionRow
            field={<>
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
                className="site-field w-full"
              />
            </>}
            action={
              <button
                type="submit"
                disabled={createPending}
                className="site-button site-button-primary"
              >
                {createPending ? "등록 중" : "등록"}
              </button>
            }
          />
        </form>
        {createState.status === "error" && createState.message ? (
          <p className="site-notice site-notice-error" role="alert">
            {createState.message}
          </p>
        ) : null}
      </ContentPanel>

      <section className="site-stack-block" aria-labelledby="pickup-active-title">
        <div className="site-stack-title">
          <h3 id="pickup-active-title" className="type-content-title">오늘 운영 현황</h3>
          <p className="type-caption site-copy-muted">{businessDate} · 활성 {activeEntries.length}건</p>
        </div>
        {activeEntries.length > 0 ? (
          <ul className={styles.board}>
            {activeEntries.map((entry) => <QueueEntryRow key={entry.id} menuSiteId={menuSiteId} entry={entry} />)}
          </ul>
        ) : (
          <p className="type-body-sm site-copy-muted" role="status">진행 중인 대기번호가 없습니다.</p>
        )}
      </section>

      <section className="site-stack-block" aria-labelledby="pickup-history-title">
        <h3 id="pickup-history-title" className="type-content-title">오늘 처리 이력</h3>
        {completedEntries.length > 0 ? (
          <ul className={styles.history}>
            {completedEntries.map((entry) => (
              <li key={entry.id} className={styles.historyRow}>
                <span className="type-label tabular-nums">{entry.queueNumber}</span>
                <Badge tone={STATUS_TONES[entry.status]}>{STATUS_LABELS[entry.status]}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="type-body-sm site-copy-muted" role="status">처리 이력이 없습니다.</p>
        )}
      </section>
    </div>
  );
}

function QueueEntryRow({ menuSiteId, entry }: { menuSiteId: string; entry: PickupQueueEntry }) {
  const [state, action, pending] = useActionState(transitionPickupQueueAction, initialPickupQueueActionState);
  const nextStatus = entry.status === "waiting" ? "ready" : "completed";
  const nextLabel = entry.status === "waiting" ? "픽업 요청" : "수령 완료";
  return (
    <li className={styles.tile} data-pickup-status={entry.status}>
      <ActionFeedbackToast
        message={state.message}
        tone={state.status === "success" ? "success" : "error"}
        eventKey={state}
      />
      <Badge tone={STATUS_TONES[entry.status]}>{STATUS_LABELS[entry.status]}</Badge>
      <span className={`${styles.number} type-metric tabular-nums`}>{entry.queueNumber}</span>
      <form action={action} className="site-action-row" data-wrap="nowrap">
        <input type="hidden" name="menuSiteId" value={menuSiteId} />
        <input type="hidden" name="entryId" value={entry.id} />
        <button
          type="submit"
          name="nextStatus"
          value="cancelled"
          disabled={pending}
          className="site-button site-button-outline"
        >
          취소
        </button>
        <button
          type="submit"
          name="nextStatus"
          value={nextStatus}
          disabled={pending}
          className={entry.status === "waiting" ? "site-button site-button-primary" : "site-button site-button-outline"}
        >
          {pending ? "처리 중" : nextLabel}
        </button>
      </form>
      {state.status === "error" && state.message ? (
        <p className="site-notice site-notice-error" role="alert">
          {state.message}
        </p>
      ) : null}
    </li>
  );
}
