"use client";

import { AmImportantStar } from "@/components/renewal/AmImportantMark";
import { ContentPanel } from "@/app/components/ui/content-panel";
import { amButtonClass, AmNotice } from "@/components/renewal";
import { AmOpsCard, AmOpsChip, AmOpsEmpty } from "@/components/renewal/AmOps";
import { AmOpsBar, AmOpsCounts, AmOpsSpacer, AmOpsTitlebarTools, AmRoomTabs, AmViewSwitch, AmOpsRefresh } from "@/components/renewal/AmOpsWork";
import { Check, Search } from "@/app/components/ui/site-icon";
import { readableFloorDocument } from "@/lib/menu-floor-plan";
import { getHistoryPlacements } from "@/lib/operations-history";
import OperationsHistoryTable from "@/components/mypage/OperationsHistoryTable";
import OperationsHistoryViews from "@/components/mypage/OperationsHistoryViews";
import type { OperationsFloorPlan } from "@/lib/operations-history";
import { useRouter } from "next/navigation";
import {
  useActionState,
  useEffect,
  useId,
  useMemo,
  useState,
  useTransition,
} from "react";

import ProfileAvatar from "@/components/account/ProfileAvatar";
import OperationalArrivalAlert from "@/components/mypage/OperationalArrivalAlert";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import { shouldRefreshArrivalDashboard } from "@/lib/dashboard-arrival-alerts";
import { formatElapsedMinutes, formatKoreanClockTime, formatKoreanDateTime } from "@/lib/korean-date-time";
import type { CallDashboardPageData } from "@/lib/server/call-management-service";
import type { OperationRecordSources, OperationArrivalGroup } from "@/lib/all-menu-operations";

import { initialCallManagementActionState } from "./action-state";
import { mutateCallAction } from "./actions";

const STATUS_LABELS: Record<string, string> = {
  pending: "미처리",
  acknowledged: "확인됨",
  completed: "처리 완료",
  cancelled: "손님 취소",
};

/** Renewal B (OpsSubB frame 08): waiting = accent, confirmed = info, done = success, cancelled = neutral. */
const STATUS_TONES: Record<string, "accent" | "info" | "success" | "neutral"> = {
  pending: "accent",
  acknowledged: "info",
  completed: "success",
  cancelled: "neutral",
};

/** Renewal C (OpsSubC frame 03): what the waiting cards say about their state. */
const CARD_STATUS_LABELS: Record<string, string> = { pending: "기다리는 중", acknowledged: "확인 중" };
/** A request longer than this reads as a customer's own note: smaller type so it stays readable. */
const LONG_CALL_REQUEST = 24;
/** Past this length a long request may run over four lines: the card clamps it and offers 더 보기. */
const CLAMP_CALL_REQUEST = 72;
/** 오늘 처리한 호출 (OpsSubC frame 03): the newest finished calls beside the cards. */
const TODAY_DONE_ROWS = 5;

function getKoreanDateKey(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export default function CallDashboard({
  menuSiteId,
  calls,
  floorPlan,
  recordSources, arrivalGroups, askNotifications = false, view,
}: {
  /** OpsSubC 03: "now" = waiting cards + 오늘 처리한 호출, "history" = 호출 내역 only. Unset shows both (all-menu view). */
  view?: "now" | "history";
  askNotifications?: boolean;
  recordSources?: OperationRecordSources;
  arrivalGroups?: OperationArrivalGroup[];
  menuSiteId: string;
  calls: CallDashboardPageData["calls"];
  floorPlan: OperationsFloorPlan;
}) {
  const router = useRouter();
  const queryId = useId();
  const [refreshing, refresh] = useTransition();
  const [state, action, pending] = useActionState(
    mutateCallAction,
    initialCallManagementActionState,
  );
  const [backgroundPollingEnabled, setBackgroundPollingEnabled] =
    useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [handlerFilter, setHandlerFilter] = useState("");
  const [roomId, setRoomId] = useState("all");
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 30_000);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, []);
  const rooms = floorPlan?.available && !recordSources ? floorPlan.document.rooms : [];
  const pointRooms = useMemo(() => {
    const map = new Map<string, string>();
    if (!floorPlan?.available) return map;
    for (const membership of floorPlan.document.memberships ?? []) map.set(membership.pointId, membership.roomId);
    for (const placement of getHistoryPlacements({ ...floorPlan, document: readableFloorDocument(floorPlan.document) })) map.set(placement.pointId, placement.roomId);
    return map;
  }, [floorPlan]);
  const roomNames = useMemo(() => new Map((floorPlan?.available ? floorPlan.document.rooms : []).map(room => [room.id, room.name])), [floorPlan]);
  const inRoom = (call: { tableId: string }) => roomId === "all" || pointRooms.get(call.tableId) === roomId;
  const roomCalls = calls.filter(inRoom);
  const waiting = roomCalls.filter(call => call.status === "pending" || call.status === "acknowledged");
  // 오늘 처리한 호출: today's (KST) completed or customer-cancelled calls in this room, newest first.
  const todayKey = now === null ? "" : getKoreanDateKey(new Date(now).toISOString());
  const finishedAt = (call: { completedAt: string | null; cancelledAt: string | null }) => call.completedAt ?? call.cancelledAt ?? "";
  const todayDone = todayKey
    ? roomCalls
        .filter(call => (call.status === "completed" || call.status === "cancelled") && getKoreanDateKey(finishedAt(call)) === todayKey)
        .sort((left, right) => finishedAt(right).localeCompare(finishedAt(left)))
    : [];
  const unresolvedCount = calls.filter(
    (call) => call.status === "pending" || call.status === "acknowledged",
  ).length;

  const handlerOptions = useMemo(
    () =>
      [
        ...new Set(
          calls
            .flatMap((call) => [
              call.completedByLabel,
              call.acknowledgedByLabel,
            ])
            .filter((value): value is string => Boolean(value)),
        ),
      ].sort((left, right) => left.localeCompare(right, "ko-KR")),
    [calls],
  );

  const filteredCalls = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("ko-KR");
    return calls.filter((call) => {
      if (!inRoom(call)) return false;
      if (
        statusFilter === "unresolved" &&
        call.status !== "pending" &&
        call.status !== "acknowledged"
      )
        return false;
      if (
        statusFilter !== "all" &&
        statusFilter !== "unresolved" &&
        call.status !== statusFilter
      )
        return false;
      if (dateFilter && getKoreanDateKey(call.createdAt) !== dateFilter)
        return false;
      const handlers = [call.acknowledgedByLabel, call.completedByLabel].filter(
        (value): value is string => Boolean(value),
      );
      if (handlerFilter && !handlers.includes(handlerFilter)) return false;
      if (!normalizedQuery) return true;
      return [
        recordSources?.[call.id]?.menuSiteName ?? "",
        call.tableLabel,
        call.requestLabel,
        String(call.callNumber),
        ...handlers,
      ].some((value) =>
        value.toLocaleLowerCase("ko-KR").includes(normalizedQuery),
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- inRoom reads roomId and pointRooms, listed here.
  }, [calls, dateFilter, handlerFilter, query, statusFilter, recordSources, roomId, pointRooms]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (
        shouldRefreshArrivalDashboard({
          pageVisible: document.visibilityState === "visible",
          browserNotificationsEnabled: backgroundPollingEnabled,
          mutationPending: pending,
        })
      )
        router.refresh();
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [backgroundPollingEnabled, pending, router]);

  /** 처리자: the person who finished the call, else the one checking it — avatar circle + nickname. */
  function handlerCell(call: CallDashboardPageData["calls"][number]) {
    const done = Boolean(call.completedByLabel);
    const label = done ? call.completedByLabel : call.acknowledgedByLabel;
    const userId = done ? call.completedBy : call.acknowledgedBy;
    if (!label) return null;
    return (
      <span className="am-ops-handler">
        {userId ? <ProfileAvatar userId={userId} name={label} owner={done ? call.completedByOwner : call.acknowledgedByOwner} /> : null}
        {label}
      </span>
    );
  }

  function callAction(call: CallDashboardPageData["calls"][number], card = false) {
    const source = recordSources?.[call.id];
    return call.nextStatus && (!recordSources || source) ? (
      <form action={action}>
        <input type="hidden" name="menuSiteId" value={source?.menuSiteId ?? menuSiteId} />
        <input type="hidden" name="callId" value={call.id} />
        <button
          name="nextStatus"
          value={call.nextStatus}
          disabled={pending}
          data-call-next={call.nextStatus}
          className={amButtonClass({ variant: call.nextStatus === "completed" ? "primary" : undefined, size: "sm" })}
        >
          {call.nextStatus === "completed" ? <><Check aria-hidden="true" />처리 완료</> : "확인하러"}
        </button>
        {/* Phones (OpsSubC2 09): a waiting call can be finished at once, beside 확인하러. Hidden from 640px by CSS. */}
        {card && call.nextStatus === "acknowledged" ? <button name="nextStatus" value="completed" disabled={pending} data-call-finish
          className={amButtonClass({ variant: "primary", size: "sm" })}><Check aria-hidden="true" />처리 완료</button> : null}
      </form>
    ) : (
      <span className="am-ops-muted">처리 종료</span>
    );
  }
  return (
    <div className="am-ops-page">
      <OperationalArrivalAlert
        menuSiteId={menuSiteId}
        arrivalGroups={arrivalGroups}
        kind="calls"
        arrivalIds={calls
          .filter((call) => call.status === "pending")
          .map((call) => call.id)}
        onBackgroundPollingChange={setBackgroundPollingEnabled}
          askNotifications={askNotifications}
      />
      <ActionFeedbackToast
        message={state.message}
        tone={state.status === "success" ? "success" : "error"}
        eventKey={state}
      />
      {state.status === "error" && state.message ? (
        <AmNotice tone="error" role="alert">{state.message}</AmNotice>
      ) : null}
      {view ? (
        <AmOpsTitlebarTools>
          {rooms.length > 1 ? <AmViewSwitch label="호출 룸" value={roomId} onChange={setRoomId}
            items={[{ value: "all", label: "모든 룸" }, ...rooms.map(room => ({ value: room.id, label: room.name }))]} /> : null}
          <AmOpsRefresh busy={refreshing} onClick={() => refresh(() => router.refresh())} />
        </AmOpsTitlebarTools>
      ) : null}
      <AmRoomTabs label="호출 룸" rooms={view ? [] : rooms} includeAll value={roomId} onValueChange={setRoomId}>
      <div className="am-ops-page">
      {view ? null : <AmOpsBar label="현재 호출 요약">
        <AmOpsCounts items={[
          { label: "미처리", value: roomCalls.filter(call => call.status === "pending").length.toLocaleString("ko-KR"), accent: roomCalls.some(call => call.status === "pending") },
          { label: "확인됨", value: roomCalls.filter(call => call.status === "acknowledged").length.toLocaleString("ko-KR") },
          { label: "처리할 호출 전체", value: unresolvedCount.toLocaleString("ko-KR") },
        ]} />
        <AmOpsSpacer />
        <AmOpsRefresh busy={refreshing} onClick={() => refresh(() => router.refresh())} />
      </AmOpsBar>}
      {view !== "history" ? <div className="am-ops-callwrap">
      {waiting.length ? (
        <div className="am-ops-callgrid" aria-label="처리할 호출">
          {waiting.map(call => {
            const elapsed = formatElapsedMinutes(call.createdAt, now);
            const place = recordSources ? recordSources[call.id]?.menuSiteName ?? "확인 불가" : roomNames.get(pointRooms.get(call.tableId) ?? "");
            return (
              <article key={call.id} className="am-ops-call" data-new={call.status === "pending" || undefined} aria-label={`${call.tableLabel} 호출 #${call.callNumber}`}>
                <div className="am-ops-call-head">
                  <b><AmImportantStar mark={call.important} />{call.tableLabel}</b>
                  {place ? <span className="am-ops-call-place">{place}</span> : null}
                  <AmOpsChip tone={STATUS_TONES[call.status]}>{CARD_STATUS_LABELS[call.status] ?? STATUS_LABELS[call.status] ?? call.status}</AmOpsChip>
                  <AmOpsSpacer />
                  {elapsed ? <span className="am-ops-elapsed" data-tone={STATUS_TONES[call.status]}>{elapsed} 전</span> : null}
                </div>
                <p className="am-ops-call-req" data-long={call.requestLabel.length > LONG_CALL_REQUEST || undefined}
                  data-clamped={call.requestLabel.length > CLAMP_CALL_REQUEST && !expanded.has(call.id) || undefined}>{call.requestLabel}</p>
                {call.requestLabel.length > CLAMP_CALL_REQUEST ? (
                  <button type="button" className="am-ops-call-more" aria-expanded={expanded.has(call.id)}
                    onClick={() => setExpanded(current => { const next = new Set(current); if (next.has(call.id)) next.delete(call.id); else next.add(call.id); return next; })}>
                    {expanded.has(call.id) ? "접기" : "더 보기"}
                  </button>
                ) : null}
                {call.status === "acknowledged" && call.acknowledgedByLabel ? (
                  <div className="am-ops-call-ft">
                    <p className="am-ops-call-by">{call.acknowledgedBy ? <ProfileAvatar userId={call.acknowledgedBy} name={call.acknowledgedByLabel} owner={call.acknowledgedByOwner} /> : null}{call.acknowledgedByLabel}님이 확인 중</p>
                    {callAction(call)}
                  </div>
                ) : callAction(call, true)}
              </article>
            );
          })}
          <p className="am-ops-call-slot" aria-hidden="true">새 호출이 오면 여기 맨 앞에 떠요</p>
        </div>
      ) : <section className="am-ops-call-empty"><AmOpsEmpty>{view ? "새 호출이 오면 여기 맨 앞에 떠요" : "처리할 호출이 없어요."}</AmOpsEmpty></section>}
        <aside className="am-ops-calltoday" aria-labelledby={`${queryId}-today`}>
          <p id={`${queryId}-today`} className="am-ops-calltoday-title">오늘 처리한 호출 · {todayDone.length.toLocaleString("ko-KR")}</p>
          {todayDone.length ? (
            <ol>
              {todayDone.slice(0, TODAY_DONE_ROWS).map(call => {
                const done = call.status === "completed";
                const took = done && call.completedAt ? Math.max(1, Math.round((Date.parse(call.completedAt) - Date.parse(call.createdAt)) / 60_000)) : null;
                return (
                  <li key={call.id}>
                    <span className="am-ops-calltoday-time">{formatKoreanClockTime(finishedAt(call))?.slice(0, 5)}</span>
                    <span className="am-ops-calltoday-text">
                      {call.requestLabel} <small>· {call.tableLabel}</small>
                      <span className="am-ops-calltoday-who">
                        {done ? <>
                          {call.completedBy && call.completedByLabel ? <ProfileAvatar userId={call.completedBy} name={call.completedByLabel} owner={call.completedByOwner} /> : null}
                          {call.completedByLabel ?? "직원"}{took ? ` · ${took}분 걸림` : ""}
                        </> : "손님이 취소"}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          ) : <p className="am-ops-muted">오늘 처리한 호출이 아직 없어요.</p>}
          <a className="am-ops-calltoday-all" href={view ? "?tab=history" : `#${queryId}-history`}>호출 내역 전체 보기</a>
        </aside>
      </div> : null}
      {view !== "now" ? <AmOpsCard flush title="호출 내역" titleId={`${queryId}-history`} meta={`최근 ${calls.length.toLocaleString("ko-KR")}건`} tools={
        <div className="am-ops-actions">
          <label className="am-ops-search" htmlFor={queryId}>
            <Search aria-hidden="true" />
            <span className="sr-only">호출 내역 검색</span>
            <input id={queryId} type="search" className="am-input" value={query} onChange={event => setQuery(event.target.value)} placeholder="테이블·요청·처리자 검색" />
          </label>
          <select aria-label="상태" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="am-select">
            <option value="unresolved">미처리만</option>
            <option value="all">전체 상태</option>
            <option value="pending">접수 대기</option>
            <option value="acknowledged">확인됨</option>
            <option value="completed">처리 완료</option>
            <option value="cancelled">손님 취소</option>
          </select>
          <input aria-label="호출 날짜" type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} className="am-input am-ops-date-input" />
          <select aria-label="처리자" value={handlerFilter} onChange={(event) => setHandlerFilter(event.target.value)} className="am-select">
            <option value="">모든 처리자</option>
            {handlerOptions.map((handler) => (
              <option key={handler} value={handler}>{handler}</option>
            ))}
          </select>
        </div>
      }>
      <OperationsHistoryViews
        listOnly
        noun="호출"
        floorPlan={floorPlan}
        records={filteredCalls.map((call) => ({
          id: call.id,
          pointId: call.tableId,
          pointLabel: call.tableLabel,
          summary: call.requestLabel,
          time: formatKoreanDateTime(call.createdAt),
          status: STATUS_LABELS[call.status] ?? call.status,
          attention:
            call.status === "pending" || call.status === "acknowledged",
        }))}
        renderList={(open) => <OperationsHistoryTable noun="호출" floorPlan={floorPlan} records={filteredCalls} recordSources={recordSources} includeEmptyPoints={!recordSources} rowState={call => call.status === "pending" ? "attention" : call.status === "completed" || call.status === "cancelled" ? "done" : undefined} renderRecord={call => <>
                      <td data-nowrap><b>#{call.callNumber}</b></td>
                      <td>{call.requestLabel}</td>
                      <td data-nowrap>
                        <span data-operation-time="">{formatKoreanDateTime(call.createdAt)}</span>
                      </td>
                      <td>
                        <div className="am-ops-cellstack">
                          <AmOpsChip tone={STATUS_TONES[call.status]}>
                            {STATUS_LABELS[call.status] ?? call.status}
                          </AmOpsChip>
                          {handlerCell(call)}
                        </div>
                      </td>
                      <td>
                        <div className="am-ops-actions">
                          {callAction(call)}
                          <button
                            type="button"
                            className={amButtonClass({ size: "sm" })}
                            onClick={() => open(call.id)}
                            aria-label={`호출 #${call.callNumber} 상세`}
                          >
                            상세
                          </button>
                        </div>
                      </td>
        </>} />}
        renderDetail={(ids) => (
          <div className="site-stack-group">
            {filteredCalls
              .filter((call) => ids.includes(call.id))
              .map((call) => (
                <ContentPanel
                  as="article"
                  key={call.id}
                  aria-label={`호출 #${call.callNumber}`}
                >
                  <div className="site-content-heading-row">
                    <h3 className="type-content-title">{call.requestLabel}</h3>
                    <span className="am"><AmOpsChip tone={STATUS_TONES[call.status]}>{STATUS_LABELS[call.status] ?? call.status}</AmOpsChip></span>
                  </div>
                  {recordSources ? <p className="type-label break-words">{recordSources[call.id]?.menuSiteName ?? "확인 불가"}</p> : null}
                  <p className="type-body-sm">
                    {call.tableLabel} · 호출 #{call.callNumber}
                  </p>
                  <p className="type-caption site-copy-muted">
                    접수 {formatKoreanDateTime(call.createdAt)}
                  </p>
                  {call.acknowledgedAt ? (
                    <p className="type-caption site-copy-muted">
                      확인 {call.acknowledgedByLabel ?? "직원"} ·{" "}
                      {formatKoreanDateTime(call.acknowledgedAt)}
                    </p>
                  ) : null}
                  {call.completedAt ? (
                    <p className="type-caption site-copy-muted">
                      완료 {call.completedByLabel ?? "직원"} ·{" "}
                      {formatKoreanDateTime(call.completedAt)}
                    </p>
                  ) : null}
                  {call.cancelledAt ? (
                    <p className="type-caption site-copy-muted">
                      손님 취소 {formatKoreanDateTime(call.cancelledAt)}
                    </p>
                  ) : null}
                  <div className="site-action-row">{callAction(call)}</div>
                </ContentPanel>
              ))}
          </div>
        )}
      />
      </AmOpsCard> : null}
      </div>
      </AmRoomTabs>
    </div>
  );
}
