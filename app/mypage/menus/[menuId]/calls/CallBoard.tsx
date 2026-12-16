"use client";

/**
 * 호출 처리 · editorial look (canvas CallsE, 2026-12-17, user: "호출 시안은 오케이야 추천안으로").
 * Own class names (am-cl-*), styled only in components/renewal/ops-calls.css. Same calls, actions, permissions and polling
 * as CallDashboard, which the all-menu screen keeps using.
 * Page head = 지금 호출 · 호출 내역 · 호출 설정 tabs + 크게 보기; a white row (rooms | counts, or the history filters);
 * the gray work area with the call cards and 오늘 처리한 호출, or the history table.
 */
import { useActionState, useEffect, useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import ProfileAvatar from "@/components/account/ProfileAvatar";
import OperationalArrivalAlert from "@/components/mypage/OperationalArrivalAlert";
import OperationsHistoryViews from "@/components/mypage/OperationsHistoryViews";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import { AmImportantStar } from "@/components/renewal/AmImportantMark";
import { AmOpsTitlebarTools, AmViewSwitch } from "@/components/renewal/AmOpsWork";
import { AmOpsWideToggle } from "@/components/renewal/AmOpsWideToggle";
import { amButtonClass } from "@/components/renewal";
import { AmOpsChip } from "@/components/renewal/AmOps";
import { CalendarIcon, Check, Search } from "@/app/components/ui/site-icon";
import { ChevronDown } from "@/app/components/ui/site-arrow";
import { shouldRefreshArrivalDashboard } from "@/lib/dashboard-arrival-alerts";
import { formatElapsedMinutes, formatKoreanClockTime, formatKoreanDateTime } from "@/lib/korean-date-time";
import { readableFloorDocument } from "@/lib/menu-floor-plan";
import { getHistoryPlacements, type OperationsFloorPlan } from "@/lib/operations-history";
import type { CallDashboardPageData } from "@/lib/server/call-management-service";

import { initialCallManagementActionState } from "./action-state";
import { mutateCallAction } from "./actions";

type Call = CallDashboardPageData["calls"][number];

const STATUS_LABELS: Record<string, string> = { pending: "기다리는 중", acknowledged: "확인 중", completed: "처리 완료", cancelled: "손님 취소" };
const STATUS_TONES: Record<string, "accent" | "info" | "success" | "neutral"> = { pending: "accent", acknowledged: "info", completed: "success", cancelled: "neutral" };
const STATUS_CHIPS = ["all", "pending", "acknowledged", "completed", "cancelled"] as const;
/** A request longer than this reads as a customer's own note: smaller type. */
const LONG_CALL_REQUEST = 24;
/** Past this length the card clamps the request to four lines and offers 더 보기. */
const CLAMP_CALL_REQUEST = 72;
const TODAY_DONE_ROWS = 5;
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function dayKey(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}
function dayLabel(key: string, short = false) {
  const [year, month, day] = key.split("-").map(Number);
  if (!year) return key;
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return short ? `${month}.${day} (${weekday})` : `${month}월 ${day}일 (${weekday})`;
}
const finishedAt = (call: Call) => call.completedAt ?? call.cancelledAt ?? "";
/** 걸린 시간: from the call to 처리 완료, at least 1분. */
function tookMinutes(call: Call) {
  if (call.status !== "completed" || !call.completedAt) return null;
  return Math.max(1, Math.round((Date.parse(call.completedAt) - Date.parse(call.createdAt)) / 60_000));
}

export default function CallBoard({ menuSiteId, calls, floorPlan, view, askNotifications = false }: {
  menuSiteId: string;
  calls: Call[];
  floorPlan: OperationsFloorPlan;
  view: "now" | "history";
  askNotifications?: boolean;
}) {
  const router = useRouter();
  const queryId = useId();
  const [state, action, pending] = useActionState(mutateCallAction, initialCallManagementActionState);
  const [backgroundPolling, setBackgroundPolling] = useState(false);
  const [roomId, setRoomId] = useState("all");
  const [status, setStatus] = useState<(typeof STATUS_CHIPS)[number]>("all");
  const [date, setDate] = useState("");
  const [handler, setHandler] = useState("");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 30_000);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, []);
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (shouldRefreshArrivalDashboard({ pageVisible: document.visibilityState === "visible", browserNotificationsEnabled: backgroundPolling, mutationPending: pending })) router.refresh();
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [backgroundPolling, pending, router]);

  const rooms = useMemo(() => floorPlan?.available ? floorPlan.document.rooms : [], [floorPlan]);
  const pointRooms = useMemo(() => {
    const map = new Map<string, string>();
    if (!floorPlan?.available) return map;
    for (const membership of floorPlan.document.memberships ?? []) map.set(membership.pointId, membership.roomId);
    for (const placement of getHistoryPlacements({ ...floorPlan, document: readableFloorDocument(floorPlan.document) })) map.set(placement.pointId, placement.roomId);
    return map;
  }, [floorPlan]);
  const roomNames = useMemo(() => new Map(rooms.map(room => [room.id, room.name])), [rooms]);
  const roomOf = (call: Call) => roomNames.get(pointRooms.get(call.tableId) ?? "") ?? "";
  const roomCalls = calls.filter(call => roomId === "all" || pointRooms.get(call.tableId) === roomId);
  const waiting = roomCalls.filter(call => call.status === "pending" || call.status === "acknowledged");
  const todayKey = now === null ? "" : dayKey(new Date(now).toISOString());
  const todayDone = todayKey ? roomCalls
    .filter(call => (call.status === "completed" || call.status === "cancelled") && dayKey(finishedAt(call)) === todayKey)
    .sort((left, right) => finishedAt(right).localeCompare(finishedAt(left))) : [];

  // 호출 내역 filters: status chips count what the other filters leave.
  const handlers = useMemo(() => [...new Set(calls.flatMap(call => [call.completedByLabel, call.acknowledgedByLabel]).filter((value): value is string => Boolean(value)))]
    .sort((left, right) => left.localeCompare(right, "ko-KR")), [calls]);
  const days = useMemo(() => [...new Set(calls.map(call => dayKey(call.createdAt)).filter(Boolean))].sort().reverse(), [calls]);
  const baseHistory = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("ko-KR");
    return roomCalls.filter(call => {
      if (date && dayKey(call.createdAt) !== date) return false;
      const by = [call.acknowledgedByLabel, call.completedByLabel].filter((value): value is string => Boolean(value));
      if (handler && !by.includes(handler)) return false;
      if (!needle) return true;
      return [call.tableLabel, call.requestLabel, String(call.callNumber), roomOf(call), ...by].some(value => value.toLocaleLowerCase("ko-KR").includes(needle));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- roomOf reads roomNames and pointRooms, both behind roomCalls.
  }, [roomCalls, date, handler, query]);
  const history = status === "all" ? baseHistory : baseHistory.filter(call => call.status === status);
  const historyDays = useMemo(() => {
    const groups = new Map<string, Call[]>();
    for (const call of [...history].sort((left, right) => right.createdAt.localeCompare(left.createdAt))) {
      const key = dayKey(call.createdAt);
      groups.set(key, [...(groups.get(key) ?? []), call]);
    }
    return [...groups.entries()];
  }, [history]);

  function person(userId: string | null, label: string | null, owner?: boolean) {
    if (!label) return null;
    return <span className="am-cl-who">{userId ? <ProfileAvatar userId={userId} name={label} owner={owner} /> : null}{label}</span>;
  }
  function handlerOf(call: Call) {
    return call.completedByLabel ? person(call.completedBy, call.completedByLabel, call.completedByOwner) : person(call.acknowledgedBy, call.acknowledgedByLabel, call.acknowledgedByOwner);
  }
  function nextForm(call: Call, card = false) {
    if (!call.nextStatus) return null;
    const finish = call.nextStatus === "completed";
    return (
      <form action={action} className="am-cl-act" data-pair={card && !finish || undefined}>
        <input type="hidden" name="menuSiteId" value={menuSiteId} />
        <input type="hidden" name="callId" value={call.id} />
        <button name="nextStatus" value={call.nextStatus} disabled={pending} data-call-next={call.nextStatus}
          className={amButtonClass({ variant: "primary" })}>{finish ? <><Check aria-hidden="true" />처리 완료</> : "확인하러"}</button>
        {/* Phones (OpsSubC2 09): a waiting call can be finished at once, beside 확인하러. Hidden from 640px. */}
        {card && !finish ? <button name="nextStatus" value="completed" disabled={pending} data-call-finish
          className={amButtonClass({ variant: "primary" })}><Check aria-hidden="true" />처리 완료</button> : null}
      </form>
    );
  }
  const toggle = (id: string) => setExpanded(current => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const count = (value: number) => value.toLocaleString("ko-KR");

  return (
    <div className="am-cl" data-view={view}>
      <OperationalArrivalAlert menuSiteId={menuSiteId} kind="calls" arrivalIds={calls.filter(call => call.status === "pending").map(call => call.id)}
        onBackgroundPollingChange={setBackgroundPolling} askNotifications={askNotifications} />
      <ActionFeedbackToast message={state.message} tone={state.status === "success" ? "success" : "error"} eventKey={state} />
      <AmOpsTitlebarTools><AmOpsWideToggle /></AmOpsTitlebarTools>

      {view === "now" ? (
        <div className="am-cl-fr" role="group" aria-label="호출 보기 조건">
          {rooms.length > 1 ? <>
            <span className="am-cl-rooms"><AmViewSwitch label="룸 선택" value={roomId} onChange={setRoomId}
              items={[{ value: "all", label: "모든 룸" }, ...rooms.map(room => ({ value: room.id, label: room.name }))]} /></span>
            <span className="am-cl-vr" aria-hidden="true" />
          </> : null}
          <span className="am-cl-n" data-accent={waiting.some(call => call.status === "pending") || undefined}>기다리는 중<strong>{count(waiting.filter(call => call.status === "pending").length)}</strong></span>
          <span className="am-cl-n">확인 중<strong>{count(waiting.filter(call => call.status === "acknowledged").length)}</strong></span>
        </div>
      ) : (
        <div className="am-cl-fr" role="group" aria-label="호출 내역 조건">
          <span className="am-cl-chips" role="group" aria-label="상태">
            {STATUS_CHIPS.map(key => (
              <button key={key} type="button" className="am-cl-chip" aria-pressed={status === key} onClick={() => setStatus(key)}>
                {key === "all" ? "전체" : STATUS_LABELS[key]} <i>{count(key === "all" ? baseHistory.length : baseHistory.filter(call => call.status === key).length)}</i>
              </button>
            ))}
          </span>
          <span className="am-cl-vr" aria-hidden="true" />
          <label className="am-cl-pill" data-on={date ? "" : undefined}>
            <CalendarIcon aria-hidden="true" />
            <select aria-label="날짜" value={date} onChange={event => setDate(event.target.value)}>
              <option value="">모든 날짜</option>
              {days.map(key => <option key={key} value={key}>{key === todayKey ? "오늘" : dayLabel(key, true)}</option>)}
            </select>
            <ChevronDown aria-hidden="true" />
          </label>
          {rooms.length > 1 ? <label className="am-cl-pill" data-on={roomId !== "all" ? "" : undefined}>
            <select aria-label="룸" value={roomId} onChange={event => setRoomId(event.target.value)}>
              <option value="all">룸 전체</option>
              {rooms.map(room => <option key={room.id} value={room.id}>{room.name}</option>)}
            </select>
            <ChevronDown aria-hidden="true" />
          </label> : null}
          <label className="am-cl-pill" data-on={handler ? "" : undefined}>
            <select aria-label="처리한 사람" value={handler} onChange={event => setHandler(event.target.value)}>
              <option value="">처리한 사람</option>
              {handlers.map(name => <option key={name} value={name}>{name}</option>)}
            </select>
            <ChevronDown aria-hidden="true" />
          </label>
          <label className="am-cl-search" htmlFor={queryId}>
            <Search aria-hidden="true" />
            <span className="sr-only">호출 내역 검색</span>
            <input id={queryId} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="테이블 · 요청 검색" />
          </label>
        </div>
      )}

      <div className="am-cl-work">
        {view === "now" ? <>
          {waiting.length ? (
            <div className="am-cl-grid" aria-label="처리할 호출">
              {waiting.map(call => {
                const elapsed = formatElapsedMinutes(call.createdAt, now);
                const room = roomOf(call);
                const long = call.requestLabel.length > LONG_CALL_REQUEST;
                const clamp = call.requestLabel.length > CLAMP_CALL_REQUEST;
                return (
                  <article key={call.id} className="am-cl-card" data-waiting={call.status === "pending" || undefined} aria-label={`${call.tableLabel} 호출 #${call.callNumber}`}>
                    <div className="am-cl-top">
                      <b><AmImportantStar mark={call.important} />{call.tableLabel}</b>
                      {room ? <small>{room}</small> : null}
                      {elapsed ? <span className="am-cl-ago">{elapsed} 전</span> : null}
                    </div>
                    <p className="am-cl-req" data-long={long || undefined} data-clamped={clamp && !expanded.has(call.id) || undefined}>{call.requestLabel}</p>
                    {clamp ? <button type="button" className="am-cl-more" aria-expanded={expanded.has(call.id)} onClick={() => toggle(call.id)}>{expanded.has(call.id) ? "접기" : "더 보기"}</button> : null}
                    <div className="am-cl-meta">
                      <i className="am-cl-dl" data-status={call.status}>{STATUS_LABELS[call.status] ?? call.status}</i>
                      {call.status === "acknowledged" ? person(call.acknowledgedBy, call.acknowledgedByLabel ? `${call.acknowledgedByLabel}님` : null, call.acknowledgedByOwner) : null}
                    </div>
                    {nextForm(call, true)}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="am-cl-empty"><p>지금 기다리는 호출이 없어요<small>새 호출이 오면 여기 맨 앞에 떠요</small></p></div>
          )}
          <aside className="am-cl-today" aria-labelledby={`${queryId}-today`}>
            <h2 id={`${queryId}-today`}>오늘 처리한 호출<small>{count(todayDone.length)}</small></h2>
            {todayDone.length ? (
              <ol>
                {todayDone.slice(0, TODAY_DONE_ROWS).map(call => {
                  const took = tookMinutes(call);
                  return (
                    <li key={call.id}>
                      <span className="am-cl-time">{formatKoreanClockTime(finishedAt(call))?.slice(0, 5)}</span>
                      <span>
                        <b>{call.tableLabel} · {call.requestLabel}</b>
                        <span className="am-cl-by">{call.status === "completed"
                          ? <>{person(call.completedBy, call.completedByLabel ?? "직원", call.completedByOwner)}{took ? <span>· {took}분 걸림</span> : null}</>
                          : "손님이 취소"}</span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            ) : <p className="am-cl-today-empty">오늘 처리한 호출이 아직 없어요</p>}
            <a className="am-cl-all" href="?tab=history">호출 내역 전체 보기</a>
          </aside>
        </> : (
          <OperationsHistoryViews listOnly noun="호출" floorPlan={floorPlan}
            records={history.map(call => ({ id: call.id, pointId: call.tableId, pointLabel: call.tableLabel, summary: call.requestLabel,
              time: formatKoreanDateTime(call.createdAt), status: STATUS_LABELS[call.status] ?? call.status, attention: call.status === "pending" || call.status === "acknowledged" }))}
            renderList={open => historyDays.length ? historyDays.map(([key, list]) => (
              <section key={key} className="am-cl-day" aria-label={dayLabel(key)}>
                <h2>{dayLabel(key)}<small>호출 {count(list.length)}건</small></h2>
                <div className="am-cl-tablewrap">
                  <table className="am-cl-table">
                    <colgroup><col data-w="time" /><col data-w="table" /><col data-w="room" data-opt /><col /><col data-w="status" /><col data-w="who" data-opt /><col data-w="took" data-opt /><col data-w="end" /></colgroup>
                    <thead><tr><th scope="col">호출 시각</th><th scope="col">테이블</th><th scope="col" data-opt>룸</th><th scope="col">호출 내용</th><th scope="col">상태</th><th scope="col" data-opt>처리한 사람</th><th scope="col" data-opt>걸린 시간</th><th scope="col"><span className="sr-only">상세</span></th></tr></thead>
                    <tbody>
                      {list.map(call => {
                        const took = tookMinutes(call);
                        return (
                          <tr key={call.id} data-status={call.status}>
                            <td className="am-cl-num">{formatKoreanClockTime(call.createdAt)?.slice(0, 5)}</td>
                            <td><b><AmImportantStar mark={call.important} />{call.tableLabel}</b></td>
                            <td data-opt className="am-cl-mut">{roomOf(call) || "–"}</td>
                            <td className="am-cl-rq">{call.requestLabel}</td>
                            <td><i className="am-cl-dl" data-status={call.status}>{STATUS_LABELS[call.status] ?? call.status}</i></td>
                            <td data-opt>{handlerOf(call) ?? <span className="am-cl-mut">–</span>}</td>
                            <td data-opt className="am-cl-num">{took ? `${took}분` : <span className="am-cl-mut">–</span>}</td>
                            <td className="am-cl-end"><button type="button" className={amButtonClass({ size: "sm" })} onClick={() => open(call.id)} aria-label={`호출 #${call.callNumber} 상세`}>상세</button></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )) : <div className="am-cl-empty"><p>조건에 맞는 호출이 없어요</p></div>}
            renderDetail={ids => (
              <div className="am-ops-odetails">
                {history.filter(call => ids.includes(call.id)).map(call => (
                  <article key={call.id} className="am-ops-odetail" aria-label={`호출 #${call.callNumber}`}>
                    <header className="am-ops-odetail-head">
                      <div>
                        <h3>{call.requestLabel}</h3>
                        <p className="am-ops-odetail-time">{[call.tableLabel, roomOf(call)].filter(Boolean).join(" · ")} · 호출 #{call.callNumber}</p>
                      </div>
                      <AmOpsChip tone={STATUS_TONES[call.status]}>{STATUS_LABELS[call.status] ?? call.status}</AmOpsChip>
                    </header>
                    <dl className="am-ops-cdetail-log">
                      <div><dt>접수</dt><dd>{formatKoreanDateTime(call.createdAt)}</dd></div>
                      {call.acknowledgedAt ? <div><dt>확인</dt><dd>{call.acknowledgedByLabel ?? "직원"} · {formatKoreanDateTime(call.acknowledgedAt)}</dd></div> : null}
                      {call.completedAt ? <div><dt>완료</dt><dd>{call.completedByLabel ?? "직원"} · {formatKoreanDateTime(call.completedAt)}{tookMinutes(call) ? ` · ${tookMinutes(call)}분 걸림` : ""}</dd></div> : null}
                      {call.cancelledAt ? <div><dt>손님 취소</dt><dd>{formatKoreanDateTime(call.cancelledAt)}</dd></div> : null}
                    </dl>
                    {call.nextStatus ? <div className="am-ops-odetail-actions">{nextForm(call)}</div> : null}
                  </article>
                ))}
              </div>
            )} />
        )}
      </div>
    </div>
  );
}
