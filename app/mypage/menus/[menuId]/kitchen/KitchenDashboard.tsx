"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Fragment, useEffect, useId, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { Check, Clock, List, Moon, PrinterFill, LayoutGrid, User } from "@/app/components/ui/site-icon";
import { amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { AmCheck, AmOpsTitlebarTools, AmViewSwitch } from "@/components/renewal/AmOpsWork";
import { AmOpsWideToggle } from "@/components/renewal/AmOpsWideToggle";
import { X } from "@/app/components/ui/site-icon";
import ReceiptPrintSheet from "@/components/mypage/ReceiptPrintSheet";
import { useReceiptPrint } from "@/components/mypage/useReceiptPrint";
import { readKitchenShortcutParams } from "@/lib/kitchen-shortcut";
import { readAutoPrintSince, saveAutoPrint, saveReceiptPaper } from "@/lib/receipt-paper";
import {
  canChangeKitchenStage, getKitchenMenuGroups, getKitchenStage, kitchenMenuKey, KITCHEN_SELECTION_LIMIT,
  KITCHEN_STAGE_ACTIONS, KITCHEN_STAGE_LABELS, KITCHEN_STAGES,
  type KitchenMutation, type KitchenOrder, type KitchenStage, type KitchenStageAction,
} from "@/lib/kitchen-order";
import { cancelKitchenOrderAction, checkKitchenSplitAction, type loadKitchenAssignmentSetupAction, mutateKitchenOrderAction, setKitchenLineAssigneeAction, splitKitchenLineAction } from "./actions";
import { KitchenAvatar, KitchenSplitDialog } from "./KitchenAssignee";
import { KitchenAssignmentDialog, preloadKitchenAssignment } from "./KitchenAssignmentRules";
import type { KitchenAssignee } from "@/lib/kitchen-assignee";
import { ChevronDown, Undo2 } from "@/app/components/ui/site-arrow";
import KitchenNowPanel from "./KitchenNowPanel";
import KitchenCancelDialog from "./KitchenCancelDialog";
import KitchenMenuFilter from "./KitchenMenuFilter";
import KitchenOrderCard, { KITCHEN_LATE_MINUTES, kitchenElapsedMinutes, type KitchenAssignControls, type KitchenOrderControls } from "./KitchenOrderCard";
import KitchenOrderList from "./KitchenOrderList";
import KitchenToolbar, { KitchenStageFilter, type KitchenSearchField } from "./KitchenToolbar";

/** 어둡게 보기 (renewal C): kept on this device only. */
const KITCHEN_THEME_KEY = "artimenu:kitchen-dark";
/** Board column heads (OpsSubC 04). */
const STAGE_NAMES: Record<KitchenStage, string> = { before: "조리 전", cooking: "조리 중", ready: "조리 완료" };

const BULK_LABELS = { return: "조리 전으로 되돌리기", start: "한꺼번에 조리 시작", finish: "한꺼번에 조리 완료" } as const;

export default function KitchenDashboard({
  menuSiteId, menuSiteName, orders, rooms = [], roomIdByTable = {}, canManage, canCancel = false, canRefund = false, receptionControl,
  mutateAction = mutateKitchenOrderAction, cancelAction = cancelKitchenOrderAction, people = null, viewerUserId, askFinish = true, assignmentLoad,
}: {
  /** 주문 받기 from the kitchen (OpsSubC 04): only for people who may take orders on the order screen. */
  /** 주방에서 조리 전 취소 (결제·주문 취소 permission). */
  canCancel?: boolean;
  /** 결제·주문 취소 both halves: a paid 조리 전 order can be refunded and cancelled from the kitchen. */
  canRefund?: boolean;
  cancelAction?: typeof cancelKitchenOrderAction;
  menuSiteId: string;
  menuSiteName: string;
  orders: KitchenOrder[];
  rooms?: { id: string; name: string; emoji?: string }[];
  roomIdByTable?: Record<string, string>;
  canManage: boolean;
  receptionControl?: ReactNode;
  mutateAction?: typeof mutateKitchenOrderAction;
  /** 조리 담당 (2026-12-16): people who may make lines; null/undefined = feature off. */
  people?: KitchenAssignee[] | null;
  viewerUserId?: string;
  /** 깃발 다 누르면 조리 완료 묻기 (설정 › 주방). */
  askFinish?: boolean;
  /** Dev fixture only: sample data for the 조리 담당 정하기 window. */
  assignmentLoad?: typeof loadKitchenAssignmentSetupAction;
}) {
  const router = useRouter();
  const boardId = useId();
  const [roomFilter, setRoomFilter] = useState("all");
  const [mineOnly, setMineOnly] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  // 조리 담당 목록은 화면이 조용해지면 미리 읽어 둬요 (2026-12-16): the window then opens without waiting.
  const preloadAssignment = () => { void preloadKitchenAssignment(menuSiteId, assignmentLoad).catch(() => undefined); };
  const [splitTarget, setSplitTarget] = useState<{ orderId: string; itemId: string }>();
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());
  const seenAssignees = useRef<Map<string, string | null> | null>(null);
  const assignOn = Boolean(people && people.length > 1);
  useEffect(() => {
    if (!assignOn) return;
    const timer = window.setTimeout(() => { void preloadKitchenAssignment(menuSiteId, assignmentLoad).catch(() => undefined); }, 1500);
    return () => window.clearTimeout(timer);
  }, [assignOn, menuSiteId, assignmentLoad]);
  const mineKey = `artimenu:kitchen-mine:${menuSiteId}`;
  const [finishId, setFinishId] = useState<string>();
  const [bulkFinishIds, setBulkFinishIds] = useState<string[]>([]);
  const [view, setView] = useState("board");
  const [stage, setStage] = useState<KitchenStage>("before");
  const [stageFilter, setStageFilter] = useState<KitchenStage[] | null>(null);
  const [menuFilter, setMenuFilter] = useState<string[] | null>(null);
  const [sort, setSort] = useState("latest");
  const [query, setQuery] = useState("");
  const [searchField, setSearchField] = useState<KitchenSearchField>("order");
  const [selection, setSelection] = useState<string[]>([]);
  const [progressOpen, setProgressOpen] = useState(true);
  const [dark, setDark] = useState(false);
  const [draggedId, setDraggedId] = useState<string>();
  const [dropTarget, setDropTarget] = useState<KitchenStage>();
  const [returnIds, setReturnIds] = useState<string[]>([]);
  // Bottom notes (2026-12-15): "filter" = a stage move was refused while a menu filter is on; an order id = its last
  // flag was just pressed, so offer 조리 완료 there. One at a time, gone after a few seconds.
  const [note, setNote] = useState<{ kind: "filter" } | { kind: "done"; orderId: string } | null>(null);
  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(null), note.kind === "done" ? 10_000 : 6_000);
    return () => window.clearTimeout(timer);
  }, [note]);
  const [cancelId, setCancelId] = useState<string>();
  const [cancelError, setCancelError] = useState<string>();
  const [printing, setPrinting] = useState<Array<{ order: KitchenOrder; variant: "bill" | "kitchen" }>>([]);
  // Opened from the 주방용 바로가기: its own browser profile starts empty, so the address carries the print settings.
  useEffect(() => {
    const { autoPrint: auto, paper } = readKitchenShortcutParams(window.location.search);
    if (paper) saveReceiptPaper(paper);
    if (auto && readAutoPrintSince() === null) saveAutoPrint(true);
  }, []);
  const [now, setNow] = useState<number | null>(null);
  // 주방 오류도 다른 매장 운영 화면처럼 아래 토스트로 (2026-12-17, user: "둘 다 그렇게 해줘"); it used to be a red line above the board.
  const setError = (message?: string) => { if (message) toast.error(message); };
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setNow(Date.now()));
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try { setMineOnly(window.localStorage.getItem(mineKey) === "1"); } catch { /* storage unavailable */ }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [mineKey]);
  // 새 담당 강조: a line (or part) that becomes this person's after the first read glows for 10 seconds.
  useEffect(() => {
    if (!assignOn || !viewerUserId) return;
    const next = new Map<string, string | null>();
    for (const order of orders) for (const item of order.items) {
      if (item.splits?.length) for (const split of item.splits) next.set(split.id, split.assignee);
      else next.set(item.id, item.assignee ?? null);
    }
    const before = seenAssignees.current;
    seenAssignees.current = next;
    if (!before) return;
    const added = [...next].filter(([key, who]) => who === viewerUserId && before.has(key) && before.get(key) !== viewerUserId).map(([key]) => key);
    if (!added.length) return;
    const frame = window.requestAnimationFrame(() => setFresh(current => new Set([...current, ...added])));
    const timer = window.setTimeout(() => setFresh(current => new Set([...current].filter(key => !added.includes(key)))), 10_000);
    return () => { window.cancelAnimationFrame(frame); window.clearTimeout(timer); };
  }, [orders, assignOn, viewerUserId]);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try { setDark(window.localStorage.getItem(KITCHEN_THEME_KEY) === "1"); } catch { /* storage unavailable */ }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);
  // 어둡게 보기 (2026-12-14 주방 검토): everything under the top bar turns dark, the work bar included, so the
  // whole store-operations main area carries the theme while the kitchen is open; the top bar stays white.
  useEffect(() => {
    const main = document.getElementById(boardId)?.closest<HTMLElement>(".am-ops-main");
    if (!main) return;
    if (dark) main.setAttribute("data-kitchen-theme", "dark");
    else main.removeAttribute("data-kitchen-theme");
    return () => main.removeAttribute("data-kitchen-theme");
  }, [dark, boardId]);
  function changeTheme(next: boolean) {
    setDark(next);
    try { window.localStorage.setItem(KITCHEN_THEME_KEY, next ? "1" : "0"); } catch { /* storage unavailable */ }
  }
  const printEntries = useMemo(() => printing.map(({ order, variant }) => ({ key: order.id, order, menuSiteName, variant })), [printing, menuSiteName]);
  useReceiptPrint(printEntries, () => setPrinting([]));

  const activeRoom = rooms.some(room => room.id === roomFilter) ? roomFilter : "all";
  const roomNames = new Map(rooms.map(room => [room.id, room.name]));
  const roomName = (order: KitchenOrder) => roomNames.get(roomIdByTable[order.tableId]);
  const roomAll = orders.filter(order => activeRoom === "all" || roomIdByTable[order.tableId] === activeRoom);
  // Served orders leave the board (renewal C); 오늘 서빙 완료 in 지금 만들 것 lists them.
  const roomOrders = roomAll.filter(order => order.status !== "served");
  const servedOrders = roomAll.filter(order => order.status === "served");
  const menuGroups = getKitchenMenuGroups(roomOrders);
  const selectedMenus = menuFilter ? new Set(menuFilter) : null;
  const visibleStages = view === "list" ? stageFilter ?? KITCHEN_STAGES : KITCHEN_STAGES;
  const mobileStage = visibleStages.includes(stage) ? stage : visibleStages[0];
  const mine = assignOn && mineOnly && viewerUserId ? viewerUserId : null;
  const search = query.trim().replace(/^#/, "").toLocaleLowerCase("ko");
  const visibleOrders = roomOrders.filter(order =>
    visibleStages.includes(getKitchenStage(order.status))
    && (!selectedMenus || order.items.some(item => selectedMenus.has(kitchenMenuKey(item))))
    // 내 것만 보기: an order stays while it has a line of mine or a line nobody makes.
    && (!mine || order.items.some(item => (item.splits?.length ? item.splits.map(split => split.assignee) : [item.assignee ?? null]).some(who => who === null || who === mine)))
    && (view !== "list" || !search || (searchField === "order" ? String(order.orderNumber) : order.tableLabel.toLocaleLowerCase("ko")).includes(search))
  ).sort((a, b) => (Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.orderNumber - a.orderNumber) * (sort === "latest" ? 1 : -1));
  const selectedOrders = visibleOrders.filter(order => selection.includes(order.id));
  const lateCount = visibleOrders.filter(order => (kitchenElapsedMinutes(order, now) ?? 0) >= KITCHEN_LATE_MINUTES).length;
  const ordersByStage = { before: [], cooking: [], ready: [] } as Record<KitchenStage, KitchenOrder[]>;
  for (const order of visibleOrders) ordersByStage[getKitchenStage(order.status)].push(order);

  function selectOrders(ids: string[], checked: boolean) {
    setSelection(current => {
      const activeIds = new Set(visibleOrders.map(order => order.id));
      const active = current.filter(id => activeIds.has(id));
      const next = checked ? [...new Set([...active, ...ids])] : current.filter(id => !ids.includes(id));
      return next.slice(0, KITCHEN_SELECTION_LIMIT);
    });
  }

  function submit(mutation: KitchenMutation, after?: () => void) {
    if (pending || !canManage) return;
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await mutateAction(mutation);
        if (result.error) {
          setError(result.error);
          router.refresh();
          return;
        }
        after?.();
        if (mutation.action !== "check") {
          setSelection(current => current.filter(id => !mutation.orderIds.includes(id)));
          if (stageFilter === null) {
            setStage(mutation.action === "start" ? "cooking" : mutation.action === "finish" ? "ready" : "before");
          }
        }
      } catch {
        setError("조리 상태를 저장하지 못했어요. 다시 시도해 주세요.");
        router.refresh();
      }
    });
  }

  /*
   * While a menu filter is on, a ticket shows only some of its menus, but a stage move takes the whole order. So the
   * filter allows flags only (2026-12-15, user: "필터 걸려있을 때는 드래그를 못하게"): moves are refused with a note
   * that clears the filter. An order whose every flag is pressed may still be finished: nothing is hidden from it.
   */
  function filterBlocks(orderIds: string[], action: KitchenStageAction) {
    if (!selectedMenus) return false;
    if (action === "finish" && orderIds.every(id => { const order = orders.find(item => item.id === id); return order ? canChangeKitchenStage(order, "finish") : false; })) return false;
    setNote({ kind: "filter" });
    return true;
  }
  function move(orderIds: string[], action: KitchenStageAction) {
    if (filterBlocks(orderIds, action)) return;
    if (action === "return") setReturnIds(orderIds);
    else submit({ menuSiteId, orderIds, action });
  }
  /** Pressing the last open flag of a cooking order offers 조리 완료 in a bottom note instead of finishing by itself. */
  function check(order: KitchenOrder, itemId: string, checked: boolean) {
    const completes = checked && order.status === "cooking" && order.items.length > 0 && order.items.every(item => item.done || item.id === itemId);
    submit({ menuSiteId, orderIds: [order.id], action: "check", itemId, checked }, completes && askFinish ? () => setNote({ kind: "done", orderId: order.id }) : undefined);
  }

  function controls(order: KitchenOrder): KitchenOrderControls {
    return {
      order, canManage, busy: pending,
      selected: selection.includes(order.id), select: checked => selectOrders([order.id], checked),
      check: (itemId, checked) => check(order, itemId, checked),
      move: action => move([order.id], action),
      // 2026-12-13 (user: "한번 더블체크"): items still unflagged → ask first; the dialog finishes them all.
      finishAll: () => { if (!filterBlocks([order.id], "finish")) setFinishId(order.id); },
      cancel: (order.status === "received" || order.status === "accepted")
        && ((canCancel && order.paymentStatus === "unpaid") || (canRefund && (order.paymentStatus === "manual_paid" || order.paymentStatus === "paid")))
        ? () => { setCancelError(undefined); setCancelId(order.id); } : undefined,
    };
  }

  function assignStep(step: () => Promise<{ error?: string }>) {
    if (pending) return;
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await step();
        if (result.error) setError(result.error);
        router.refresh();
      } catch {
        setError("담당을 저장하지 못했어요. 다시 시도해 주세요.");
      }
    });
  }
  const assign: KitchenAssignControls | undefined = assignOn && people ? {
    people, mineOnly: mine, fresh,
    pick: (itemId, userId, splitId) => assignStep(() => setKitchenLineAssigneeAction({ menuSiteId, itemId, userId, ...(splitId ? { splitId } : {}) })),
    reset: itemId => assignStep(() => setKitchenLineAssigneeAction({ menuSiteId, itemId, reset: true })),
    split: (orderId, itemId) => setSplitTarget({ orderId, itemId }),
    checkSplit: (itemId, splitId, checked) => {
      const order = orders.find(entry => entry.items.some(item => item.id === itemId));
      const item = order?.items.find(entry => entry.id === itemId);
      const last = checked && order?.status === "cooking" && order.items.every(entry => entry.id === itemId
        ? (entry.splits ?? []).every(split => split.done || split.id === splitId) : entry.done);
      assignStep(async () => {
        const result = await checkKitchenSplitAction({ menuSiteId, itemId, splitId, checked });
        if (!result.error && last && askFinish && order && item) setNote({ kind: "done", orderId: order.id });
        return result;
      });
    },
  } : undefined;
  const assignedPeople = assignOn && people ? people.filter(person => orders.some(order => order.items.some(item =>
    (item.splits?.length ? item.splits.map(split => split.assignee) : [item.assignee]).includes(person.userId)))) : [];
  function cancelOrder(reason: string) {
    const orderId = cancelId;
    if (!orderId || pending) return;
    setCancelError(undefined);
    startTransition(async () => {
      try {
        const result = await cancelAction({ menuSiteId, orderId, reason, refund: ["manual_paid", "paid"].includes(orders.find(order => order.id === orderId)?.paymentStatus ?? "") });
        if (result.error) { setCancelError(result.error); router.refresh(); return; }
        setSelection(current => current.filter(id => id !== orderId));
        setCancelId(undefined);
      } catch {
        setCancelError("주문을 취소하지 못했어요. 다시 시도해 주세요.");
      }
    });
  }

  const dragged = visibleOrders.find(order => order.id === draggedId);
  const selectionFull = selectedOrders.length >= KITCHEN_SELECTION_LIMIT;
  const clearDrag = () => { setDraggedId(undefined); setDropTarget(undefined); };
  const showProgress = progressOpen;
  const nowPanel = <KitchenNowPanel people={assignOn ? people : null} orders={visibleOrders} served={servedOrders} menuFilter={selectedMenus} canManage={canManage} busy={pending}
    check={(orderId, itemId, checked) => { const order = orders.find(item => item.id === orderId); if (order) check(order, itemId, checked); }} close={() => setProgressOpen(false)} />;
  const nowButton = !progressOpen && (
    <button type="button" className={amButtonClass({ size: "sm" })} aria-expanded={false} onClick={() => setProgressOpen(true)}>지금 만들 것</button>
  );
  const printOrder = (order: KitchenOrder, variant: "bill" | "kitchen" = "bill") => setPrinting([{ order, variant }]);
  const menuFilterProps = { groups: menuGroups, selection: selectedMenus, onChange: setMenuFilter };
  const stageFilterProps = { selected: stageFilter, onChange: setStageFilter };

  return (
    <>
      <ReceiptPrintSheet receipts={printEntries} />
      <div className="print:hidden">
        {/* 주방 상단 A안 (2026-12-16, canvas KitchenHead; user: "추천안으로 할게"): the page head keeps how to look
            (칸반 · 리스트, 지금 만들 것, 크게 보기); a white row under it holds what to look at, as on the counter. */}
        <AmOpsTitlebarTools>
          <Fragment key="reception-control">{receptionControl}</Fragment>
          <AmViewSwitch label="주문 보기 방식" value={view} onChange={setView}
            items={[{ value: "board", label: "칸반", icon: <LayoutGrid aria-hidden="true" /> }, { value: "list", label: "리스트", icon: <List aria-hidden="true" /> }]} />
          {nowButton}
          <AmOpsWideToggle />
        </AmOpsTitlebarTools>
        <div className="am-kf" role="group" aria-label="주방 보기 조건">
          {/* 룸 고르기는 룸이 둘 이상일 때만 (2026-12-14): one room needs no switch. */}
          {rooms.length > 1 ? <>
            <span className="am-kf-rooms"><AmViewSwitch label="룸 선택" value={activeRoom} onChange={value => {
              setRoomFilter(value);
              setMenuFilter(null);
              setSelection([]);
            }} items={[{ value: "all", label: "모든 룸" }, ...rooms.map(room => ({ value: room.id, label: room.name }))]} /></span>
            <span className="am-kf-vr" aria-hidden="true" />
          </> : null}
          <span className="am-kt-late" data-late={lateCount > 0 || undefined} role="status"><Clock aria-hidden="true" />15분 넘은 주문 <b>{lateCount}</b></span>
          <span className="am-kf-tools">
            {assignOn ? <>
              <button type="button" className="am-kt-asg" data-empty={assignedPeople.length === 0 || undefined} onClick={() => setRulesOpen(true)}
                onPointerEnter={preloadAssignment} onFocus={preloadAssignment}>
                {assignedPeople.length ? <span className="am-kt-stack">{assignedPeople.slice(0, 3).map(person => <KitchenAvatar key={person.userId} person={person} size={24} />)}</span>
                  : <KitchenAvatar person={null} size={24} />}
                {assignedPeople.length ? <>조리 담당<ChevronDown aria-hidden="true" /></> : "조리 담당 정하기"}
              </button>
              {viewerUserId ? <button type="button" className="am-kf-chip" aria-pressed={mineOnly} title="내 것만 보기"
                onClick={() => { const next = !mineOnly; setMineOnly(next); try { window.localStorage.setItem(mineKey, next ? "1" : "0"); } catch { /* storage unavailable */ } }}>
                {mineOnly ? <Check aria-hidden="true" /> : <User aria-hidden="true" />}내 것만
              </button> : null}
              <span className="am-kf-vr" aria-hidden="true" />
            </> : null}
            {view === "board" ? <KitchenMenuFilter iconOnly {...menuFilterProps} /> : null}
            <button type="button" className="am-ops-ibtn am-kf-dark" aria-pressed={dark} aria-label="어둡게 보기" title="어둡게 보기"
              data-on={dark || undefined} onClick={() => changeTheme(!dark)}>
              <Moon aria-hidden="true" />
            </button>
          </span>
        </div>
        <div className="am-kw" data-room-tabs-surface>
          {view === "list" ? <div className="am-kw-tools">
            <KitchenToolbar query={query} setQuery={setQuery} searchField={searchField} setSearchField={setSearchField}
              sort={sort} setSort={setSort} />
          </div> : null}
          <div id={boardId} aria-label="주방 주문" aria-busy={pending}>
            {view === "board" ? (
              <>
                <div className="am-kw-mobile lg:hidden">
                  {mobileStage && <div className="am-segment am-ops-view am-kt-stages" role="group" aria-label="조리 상태 보기">
                    {visibleStages.map(value => (
                      <button key={value} type="button" aria-pressed={mobileStage === value} onClick={() => setStage(value)}>
                        {STAGE_NAMES[value]} {ordersByStage[value].length}
                      </button>
                    ))}
                  </div>}
                </div>
                {!visibleStages.length && <p className="am-kw-empty am-ops-muted">표시할 조리 상태를 선택해 주세요.</p>}
                <div className="am-kw-wrap" data-now-open={showProgress || undefined}>
                <div className="am-kb" data-stage-count={visibleStages.length}>
                  {KITCHEN_STAGES.filter(value => visibleStages.includes(value)).map(value => {
                    const stageOrders = ordersByStage[value];
                    const stageIds = stageOrders.map(order => order.id);
                    const stageSelected = stageOrders.filter(order => selection.includes(order.id)).length;
                    const allSelected = stageIds.length > 0 && stageSelected === stageIds.length;
                    // 조리 완료 column also takes a cooking order with open flags: it asks first, like the ticket's button.
                    const asksFirst = value === "ready" && dragged?.status === "cooking" && dragged.items.length > 0 && !canChangeKitchenStage(dragged, "finish");
                    const canDrop = canManage && !pending && dragged && (asksFirst || canChangeKitchenStage(dragged, KITCHEN_STAGE_ACTIONS[value]));
                    const headingId = `${boardId}-${value}`;
                    return (
                      <section key={value} className="am-kc" aria-labelledby={headingId}
                        data-stage={value} data-mobile-active={mobileStage === value}
                        data-drop-target={dropTarget === value || undefined}
                        onDragOver={event => {
                          if (!canDrop) return;
                          event.preventDefault();
                          event.dataTransfer.dropEffect = "move";
                          setDropTarget(value);
                        }}
                        onDragLeave={event => {
                          if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDropTarget(undefined);
                        }}
                        onDrop={event => {
                          if (!canDrop) return;
                          event.preventDefault();
                          clearDrag();
                          if (asksFirst) setFinishId(dragged.id);
                          else move([dragged.id], KITCHEN_STAGE_ACTIONS[value]);
                        }}>
                        <header className="am-kc-h">
                          <h3 id={headingId} className="am-kc-title am-kc-name">
                            {STAGE_NAMES[value]}
                            <span className="am-kc-n am-kc-count">{stageOrders.length}</span>
                          </h3>
                          {value !== "ready" && stageIds.length > 0 ? <AmCheck label={`${KITCHEN_STAGE_LABELS[value]} 주문 모두 선택`} disabled={pending}
                            checked={allSelected} indeterminate={stageSelected > 0}
                            onChange={() => selectOrders(stageIds, !allSelected && !(selectionFull && stageSelected > 0))} /> : null}
                        </header>
                        <div className="am-kc-b">
                          <div className="am-kc-area">
                            {stageOrders.length ? (
                              <div className="am-kc-grid">{stageOrders.map(order => (
                                <KitchenOrderCard key={order.id} assign={assign} controls={controls(order)} now={now} roomName={activeRoom === "all" && rooms.length > 1 ? roomName(order) : undefined} menuFilter={selectedMenus}
                                  onDrag={id => { if (selectedMenus) setNote({ kind: "filter" }); else setDraggedId(id); }} onDragEnd={clearDrag} selectionFull={selectionFull} print={printOrder} />
                              ))}</div>
                            ) : <p className="am-kc-emptybox am-kc-empty">{STAGE_NAMES[value]} 주문이 없어요</p>}
                          </div>
                        </div>
                      </section>
                    );
                  })}
                </div>
                {showProgress && nowPanel}
                </div>
              </>
            ) : (
              <div className="am-kw-wrap" data-now-open={showProgress || undefined}>
                <div className="am-kw-list">
                <KitchenOrderList orders={visibleOrders} controls={controls} now={now} roomName={roomName}
                  menuFilter={selectedMenus} menuFilterControl={<KitchenMenuFilter iconOnly {...menuFilterProps} />}
                  stageFilterControl={<KitchenStageFilter iconOnly {...stageFilterProps} />}
                  selectedCount={selectedOrders.length} selectionFull={selectionFull} busy={pending} print={printOrder}
                  selectAll={checked => selectOrders(visibleOrders.map(order => order.id), checked)} assign={assign} />
                </div>
                {showProgress && nowPanel}
              </div>
            )}
          </div>

          {/* OpsSubC2 04: a white card floating at the bottom centre while tickets are picked — n건 선택, only the
              steps every picked ticket can take (조리 시작 / 조리 완료 black, 되돌리기 white), 청구서 인쇄, ✕. */}
          {selectedOrders.length > 0 ? <footer className="am-kt-bulk" aria-label="선택한 주문 일괄 처리">
            <span role="status">{selectedOrders.length}건 선택</span>
            {/* 한꺼번에 조리 완료 stays visible (grey) while every picked order is cooking but some menu flags are still
                open, so the action is known; it turns black once every picked order is fully flagged. */}
            {canManage && (["return", "start", "finish"] as const).map(action => {
              const ready = selectedOrders.every(order => canChangeKitchenStage(order, action));
              // 한꺼번에 조리 완료 with open flags asks first, like one ticket's button (2026-12-15, user: "오케이 누르면 다 넘어가게").
              const asksFirst = action === "finish" && !ready && selectedOrders.every(order => order.status === "cooking" && order.items.length > 0);
              if (!ready && !asksFirst) return null;
              return <button key={action} type="button" className={amButtonClass({ variant: action === "return" ? undefined : "primary" })} disabled={pending}
                title={asksFirst ? "남은 메뉴도 함께 완료로 처리해요" : undefined}
                onClick={() => { const ids = selectedOrders.map(order => order.id); if (!asksFirst) move(ids, action); else if (!filterBlocks(ids, "finish")) setBulkFinishIds(ids); }}>{action === "return" ? <Undo2 aria-hidden="true" /> : null}{BULK_LABELS[action]}</button>;
            })}
            <button type="button" className={amButtonClass()} disabled={pending} onClick={() => setPrinting(selectedOrders.map(order => ({ order, variant: "kitchen" as const })))}><PrinterFill aria-hidden="true" /> 주방 영수증 인쇄</button>
            <button type="button" className="am-ops-iconbtn" aria-label="선택 해제" onClick={() => setSelection([])}><X aria-hidden="true" /></button>
          </footer> : null}
          {(() => {
            const done = note?.kind === "done" ? orders.find(order => order.id === note.orderId) : undefined;
            if (note?.kind === "filter" && selectedMenus) return <div className="am-kt-note" role="status" data-above-bulk={selectedOrders.length > 0 || undefined}>
              <span>메뉴 필터를 풀어야 주문을 옮길 수 있어요</span>
              <button type="button" className={amButtonClass({ variant: "primary" })} onClick={() => { setMenuFilter(null); setNote(null); }}>필터 풀기</button>
              <button type="button" className="am-ops-iconbtn" aria-label="닫기" onClick={() => setNote(null)}><X aria-hidden="true" /></button>
            </div>;
            if (done && canManage && canChangeKitchenStage(done, "finish")) return <div className="am-kt-note" role="status" data-above-bulk={selectedOrders.length > 0 || undefined}>
              <span><b>#{done.orderNumber}</b> 모든 메뉴가 완료됐어요</span>
              <button type="button" className={amButtonClass({ variant: "primary" })} disabled={pending} onClick={() => { setNote(null); submit({ menuSiteId, orderIds: [done.id], action: "finish" }); }}>조리 완료</button>
              <button type="button" className="am-ops-iconbtn" aria-label="닫기" onClick={() => setNote(null)}><X aria-hidden="true" /></button>
            </div>;
            return null;
          })()}
        </div>
      </div>
      {assignOn ? <KitchenAssignmentDialog menuSiteId={menuSiteId} load={assignmentLoad} open={rulesOpen} onClose={() => { setRulesOpen(false); router.refresh(); }}
        settingsHref={`/mypage/menus/${menuSiteId}/orders/settings#kitchen-assign`} /> : null}
      {(() => {
        const order = orders.find(entry => entry.id === splitTarget?.orderId);
        const item = order?.items.find(entry => entry.id === splitTarget?.itemId);
        if (!assignOn || !people || !item) return null;
        return <KitchenSplitDialog key={item.id} open name={item.name} quantity={item.quantity} people={people} splits={item.splits} busy={pending}
          onClose={() => setSplitTarget(undefined)}
          onSave={parts => { setSplitTarget(undefined); assignStep(() => splitKitchenLineAction({ menuSiteId, itemId: item.id, parts })); }} />;
      })()}
      <KitchenCancelDialog key={cancelId ?? "none"} menuSiteId={menuSiteId} order={orders.find(order => order.id === cancelId)} busy={pending} error={cancelError}
        onClose={() => { if (!pending) setCancelId(undefined); }} onConfirm={cancelOrder} />
      {(() => {
        const order = orders.find(item => item.id === finishId);
        const open = order ? order.items.filter(item => !item.done) : [];
        return <AmDialog open={Boolean(order)} onOpenChange={next => { if (!next) setFinishId(undefined); }} size="sm" surface="ops"
          title={order ? `#${order.orderNumber} 조리 완료할까요?` : "조리 완료할까요?"}
          subtitle={`아직 완료 안 된 메뉴가 ${open.length}개 있어요.`}
          footer={<>
            <button type="button" className={amButtonClass()} onClick={() => setFinishId(undefined)}>돌아가기</button>
            <button type="button" className={amButtonClass({ variant: "primary" })} disabled={pending || !order} onClick={() => {
              if (!order) return;
              setFinishId(undefined);
              submit({ menuSiteId, orderIds: [order.id], action: "finish", completeItemIds: open.map(item => item.id) });
            }}>모두 완료하고 조리 완료</button>
          </>}>
          {order ? <div className="am-ops-dlg"><p className="am-ops-dlg-copy">{open.map(item => `${item.name} ${item.quantity}`).join(" · ")}</p>
            <p className="am-ops-dlg-copy">조리 완료하면 이 메뉴들도 완료로 표시되고 서빙 대기로 넘어가요.</p></div> : null}
        </AmDialog>;
      })()}
      {(() => {
        const picked = orders.filter(order => bulkFinishIds.includes(order.id) && order.status === "cooking");
        const open = picked.flatMap(order => order.items.filter(item => !item.done).map(item => ({ orderId: order.id, itemId: item.id })));
        const waiting = picked.filter(order => order.items.some(item => !item.done));
        return <AmDialog open={bulkFinishIds.length > 0} onOpenChange={next => { if (!next) setBulkFinishIds([]); }} size="sm" surface="ops"
          title={`주문 ${picked.length}건을 조리 완료할까요?`}
          subtitle={`아직 완료 안 된 메뉴가 ${open.length}개 있어요.`}
          footer={<>
            <button type="button" className={amButtonClass()} onClick={() => setBulkFinishIds([])}>돌아가기</button>
            <button type="button" className={amButtonClass({ variant: "primary" })} disabled={pending || !picked.length} onClick={() => {
              setBulkFinishIds([]);
              submit({ menuSiteId, orderIds: picked.map(order => order.id), action: "finish", completeItems: open });
            }}>모두 완료하고 조리 완료</button>
          </>}>
          <div className="am-ops-dlg"><p className="am-ops-dlg-copy">{waiting.slice(0, 6).map(order => `#${order.orderNumber} ${order.items.filter(item => !item.done).map(item => `${item.name} ${item.quantity}`).join(", ")}`).join(" · ")}{waiting.length > 6 ? ` 외 ${waiting.length - 6}건` : ""}</p>
            <p className="am-ops-dlg-copy">조리 완료하면 이 메뉴들도 완료로 표시되고 서빙 대기로 넘어가요.</p></div>
        </AmDialog>;
      })()}
      <AmDialog open={returnIds.length > 0} onOpenChange={open => { if (!open) setReturnIds([]); }} size="sm" surface="ops"
        title="조리전으로 되돌릴까요?" subtitle={`선택한 주문 ${returnIds.length}건의 조리 시작을 되돌려요.`}
        footer={<>
          <button type="button" className={amButtonClass()} onClick={() => setReturnIds([])}>취소</button>
          <button type="button" className={amButtonClass({ variant: "primary" })} onClick={() => { const ids = returnIds; setReturnIds([]); submit({ menuSiteId, orderIds: ids, action: "return" }); }}>조리전 처리</button>
        </>}>{null}</AmDialog>
    </>
  );
}
