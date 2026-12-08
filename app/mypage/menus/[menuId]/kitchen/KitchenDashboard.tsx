"use client";

import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { Fragment, useEffect, useId, useState, useTransition, type ReactNode } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/app/components/ui/alert-dialog";
import { BarChart3, List, PrinterFill, LayoutGrid, X } from "@/app/components/ui/site-icon";
import { amButtonClass, AmNotice } from "@/components/renewal";
import { AmCheck, AmOpsBar, AmOpsCounts, AmOpsSpacer, AmRoomTabs, AmViewSwitch } from "@/components/renewal/AmOpsWork";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/app/components/ui/tooltip";
import OrderReceipt from "@/components/mypage/OrderReceipt";
import {
  canChangeKitchenStage, getKitchenMenuGroups, getKitchenStage, kitchenMenuKey, KITCHEN_ACTION_LABELS, KITCHEN_SELECTION_LIMIT,
  KITCHEN_STAGE_ACTIONS, KITCHEN_STAGE_LABELS, KITCHEN_STAGES,
  type KitchenMutation, type KitchenOrder, type KitchenStage, type KitchenStageAction,
} from "@/lib/kitchen-order";
import { cancelKitchenOrderAction, mutateKitchenOrderAction } from "./actions";
import KitchenCancelDialog from "./KitchenCancelDialog";
import OrderCookingFlag from "@/components/mypage/OrderCookingFlag";
import KitchenMenuFilter from "./KitchenMenuFilter";
import KitchenOrderCard, { kitchenActionVariants, type KitchenOrderControls } from "./KitchenOrderCard";
import KitchenOrderList from "./KitchenOrderList";
import KitchenToolbar, { KitchenStageFilter, type KitchenSearchField } from "./KitchenToolbar";
import styles from "./KitchenDashboard.module.css";

function KitchenProgress({ orders, menuFilter, close }: { orders: KitchenOrder[]; menuFilter: ReadonlySet<string> | null; close: () => void }) {
  const totals = new Map<string, { incomplete: number; complete: number }>();
  for (const order of orders) {
    for (const item of order.items) {
      if (menuFilter && !menuFilter.has(kitchenMenuKey(item))) continue;
      const name = item.priceNote ? `${item.name} (${item.priceNote})` : item.name;
      const total = totals.get(name) ?? { incomplete: 0, complete: 0 };
      total[item.done ? "complete" : "incomplete"] += item.quantity;
      totals.set(name, total);
    }
  }
  return (
    <aside className={styles.progress} aria-label="조리 진척도">
      <div className="site-stack-block">
        <div className="am-ops-actions">
          <h4 className="type-item-title">조리 진척도</h4>
          <AmOpsSpacer />
          <button type="button" className="am-ops-iconbtn" aria-label="조리 진척도 닫기" onClick={close}><X aria-hidden="true" /></button>
        </div>
        <div className={`${styles.progressTable} site-stack-copy`} role="table" aria-label="메뉴별 조리 진척도">
          <div className={`${styles.progressHeader} ${styles.progressRow} type-caption site-copy-muted`} role="row">
            <span role="columnheader">메뉴명</span><span role="columnheader">미완성</span><span role="columnheader">완성</span>
          </div>
          {[...totals].map(([name, count]) => (
            <div key={name} className={`${styles.progressRow} type-body-sm`} role="row">
              <span className="min-w-0 break-words" role="cell">{name} × {count.incomplete + count.complete}</span>
              <span className={styles.progressCount} role="cell"><OrderCookingFlag done={false} />{count.incomplete}</span>
              <span className={styles.progressCount} role="cell"><OrderCookingFlag done />{count.complete}</span>
            </div>
          ))}
        </div>
        {!totals.size && <p className="type-body-sm site-copy-muted">조리 중인 메뉴가 없습니다.</p>}
      </div>
    </aside>
  );
}

export default function KitchenDashboard({
  menuSiteId, menuSiteName, orders, rooms = [], roomIdByTable = {}, canManage, canCancel = false, receptionControl,
  mutateAction = mutateKitchenOrderAction, cancelAction = cancelKitchenOrderAction,
}: {
  /** 주방에서 조리 전 취소 (결제·주문 취소 permission). */
  canCancel?: boolean;
  cancelAction?: typeof cancelKitchenOrderAction;
  menuSiteId: string;
  menuSiteName: string;
  orders: KitchenOrder[];
  rooms?: { id: string; name: string; emoji?: string }[];
  roomIdByTable?: Record<string, string>;
  canManage: boolean;
  receptionControl?: ReactNode;
  mutateAction?: typeof mutateKitchenOrderAction;
}) {
  const router = useRouter();
  const boardId = useId();
  const [roomFilter, setRoomFilter] = useState("all");
  const [view, setView] = useState("board");
  const [stage, setStage] = useState<KitchenStage>("before");
  const [stageFilter, setStageFilter] = useState<KitchenStage[] | null>(null);
  const [menuFilter, setMenuFilter] = useState<string[] | null>(null);
  const [sort, setSort] = useState("latest");
  const [query, setQuery] = useState("");
  const [searchField, setSearchField] = useState<KitchenSearchField>("order");
  const [selection, setSelection] = useState<string[]>([]);
  const [progressOpen, setProgressOpen] = useState(true);
  const [draggedId, setDraggedId] = useState<string>();
  const [dropTarget, setDropTarget] = useState<KitchenStage>();
  const [returnIds, setReturnIds] = useState<string[]>([]);
  const [cancelId, setCancelId] = useState<string>();
  const [cancelError, setCancelError] = useState<string>();
  const [printing, setPrinting] = useState<KitchenOrder[]>([]);
  const [now, setNow] = useState<number | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [refreshing, refresh] = useTransition();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setNow(Date.now()));
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    if (!printing.length) return;
    const clear = () => setPrinting([]);
    window.addEventListener("afterprint", clear, { once: true });
    const timer = window.setTimeout(() => window.print(), 0);
    return () => {
      window.removeEventListener("afterprint", clear);
      window.clearTimeout(timer);
    };
  }, [printing]);

  const activeRoom = rooms.some(room => room.id === roomFilter) ? roomFilter : "all";
  const roomNames = new Map(rooms.map(room => [room.id, room.name]));
  const roomName = (order: KitchenOrder) => roomNames.get(roomIdByTable[order.tableId]);
  const roomOrders = orders.filter(order => activeRoom === "all" || roomIdByTable[order.tableId] === activeRoom);
  const menuGroups = getKitchenMenuGroups(roomOrders);
  const selectedMenus = menuFilter ? new Set(menuFilter) : null;
  const visibleStages = stageFilter ?? KITCHEN_STAGES;
  const mobileStage = visibleStages.includes(stage) ? stage : visibleStages[0];
  const search = query.trim().replace(/^#/, "").toLocaleLowerCase("ko");
  const visibleOrders = roomOrders.filter(order =>
    visibleStages.includes(getKitchenStage(order.status))
    && (!selectedMenus || order.items.some(item => selectedMenus.has(kitchenMenuKey(item))))
    && (!search || (searchField === "order" ? String(order.orderNumber) : order.tableLabel.toLocaleLowerCase("ko")).includes(search))
  ).sort((a, b) => (Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.orderNumber - a.orderNumber) * (sort === "latest" ? 1 : -1));
  const selectedOrders = visibleOrders.filter(order => selection.includes(order.id));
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

  function submit(mutation: KitchenMutation) {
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
        if (mutation.action !== "check") {
          setSelection(current => current.filter(id => !mutation.orderIds.includes(id)));
          if (stageFilter === null) {
            setStage(mutation.action === "start" ? "cooking" : mutation.action === "finish" ? "ready" : "before");
          }
        }
      } catch {
        setError("조리 상태를 저장하지 못했습니다. 다시 시도해 주세요.");
        router.refresh();
      }
    });
  }

  function move(orderIds: string[], action: KitchenStageAction) {
    if (action === "return") setReturnIds(orderIds);
    else submit({ menuSiteId, orderIds, action });
  }

  function controls(order: KitchenOrder): KitchenOrderControls {
    return {
      order, canManage, busy: pending,
      selected: selection.includes(order.id), select: checked => selectOrders([order.id], checked),
      check: (itemId, checked) => submit({ menuSiteId, orderIds: [order.id], action: "check", itemId, checked }),
      move: action => move([order.id], action),
      cancel: canCancel && order.paymentStatus === "unpaid" && (order.status === "received" || order.status === "accepted")
        ? () => { setCancelError(undefined); setCancelId(order.id); } : undefined,
    };
  }

  function cancelOrder(reason: string) {
    const orderId = cancelId;
    if (!orderId || pending) return;
    setCancelError(undefined);
    startTransition(async () => {
      try {
        const result = await cancelAction({ menuSiteId, orderId, reason });
        if (result.error) { setCancelError(result.error); router.refresh(); return; }
        setSelection(current => current.filter(id => id !== orderId));
        setCancelId(undefined);
      } catch {
        setCancelError("주문을 취소하지 못했습니다. 다시 시도해 주세요.");
      }
    });
  }

  const dragged = visibleOrders.find(order => order.id === draggedId);
  const selectionFull = selectedOrders.length >= KITCHEN_SELECTION_LIMIT;
  const clearDrag = () => { setDraggedId(undefined); setDropTarget(undefined); };
  const showProgress = progressOpen && visibleStages.includes("cooking");
  const printOrder = (order: KitchenOrder) => setPrinting([order]);
  const menuFilterProps = { groups: menuGroups, selection: selectedMenus, onChange: setMenuFilter };
  const stageFilterProps = { selected: stageFilter, onChange: setStageFilter };

  return (
    <>
      {printing.length > 0 && createPortal(
        <div className={`${styles.printContainer} hidden print:block`}>
          {printing.map(order => (
            <div key={order.id} className={styles.printReceipt}><OrderReceipt order={order} menuSiteName={menuSiteName} /></div>
          ))}
        </div>,
        document.body,
      )}
      <div className="print:hidden">
        <AmRoomTabs label="룸 선택" rooms={rooms} includeAll value={activeRoom} onValueChange={value => {
          setRoomFilter(value);
          setMenuFilter(null);
          setSelection([]);
        }}>
        <div className={styles.workspace} data-room-tabs-surface>
          <div className={styles.viewBar}>
          <AmOpsBar label="주방 보기">
            <AmOpsCounts items={[
              { label: KITCHEN_STAGE_LABELS.before, value: ordersByStage.before.length.toLocaleString("ko-KR"), accent: ordersByStage.before.length > 0 },
              { label: KITCHEN_STAGE_LABELS.cooking, value: ordersByStage.cooking.length.toLocaleString("ko-KR") },
              { label: KITCHEN_STAGE_LABELS.ready, value: ordersByStage.ready.length.toLocaleString("ko-KR") },
            ]} />
            <AmOpsSpacer />
            <Fragment key="reception-control">{receptionControl}</Fragment>
            <AmViewSwitch label="주문 보기 방식" value={view} onChange={setView}
              items={[{ value: "board", label: "칸반", icon: <LayoutGrid aria-hidden="true" /> }, { value: "list", label: "리스트", icon: <List aria-hidden="true" /> }]} />
          </AmOpsBar>
          </div>
          <div className={styles.toolbar}>
            <KitchenToolbar query={query} setQuery={setQuery} searchField={searchField} setSearchField={setSearchField}
              sort={sort} setSort={setSort} refreshing={refreshing}
              tools={view === "board" ? (
                <><KitchenStageFilter {...stageFilterProps} /><KitchenMenuFilter {...menuFilterProps} /></>
              ) : !progressOpen && (
                <button type="button" className={amButtonClass({ size: "sm" })} aria-expanded={false} onClick={() => setProgressOpen(true)}>조리 진척도</button>
              )}
              onRefresh={() => { setError(undefined); refresh(() => router.refresh()); }} />
          </div>
          {error && <AmNotice tone="error" role="alert">{error}</AmNotice>}
          <div id={boardId} aria-label="주방 주문" aria-busy={pending}>
            {view === "board" ? (
              <>
                <div className={`${styles.mobileTools} lg:hidden`}>
                  {mobileStage && <div className="am-segment am-ops-view" role="group" aria-label="조리 상태 보기">
                    {visibleStages.map(value => (
                      <button key={value} type="button" aria-pressed={mobileStage === value} onClick={() => setStage(value)}>
                        {KITCHEN_STAGE_LABELS[value]} {ordersByStage[value].length}
                      </button>
                    ))}
                  </div>}
                  {!showProgress && visibleStages.includes("cooking") && (
                    <button type="button" className={amButtonClass({ size: "sm" })} onClick={() => setProgressOpen(true)}>조리 진척도</button>
                  )}
                </div>
                {!visibleStages.length && <p className={`${styles.empty} am-ops-muted`}>표시할 조리 상태를 선택해 주세요.</p>}
                <div className={styles.board} data-stage-count={visibleStages.length} data-progress-open={showProgress || undefined}>
                  {KITCHEN_STAGES.filter(value => visibleStages.includes(value)).map(value => {
                    const stageOrders = ordersByStage[value];
                    const stageIds = stageOrders.map(order => order.id);
                    const stageSelected = stageOrders.filter(order => selection.includes(order.id)).length;
                    const allSelected = stageIds.length > 0 && stageSelected === stageIds.length;
                    const canDrop = canManage && !pending && dragged && canChangeKitchenStage(dragged, KITCHEN_STAGE_ACTIONS[value]);
                    const headingId = `${boardId}-${value}`;
                    return (
                      <section key={value} className={styles.column} aria-labelledby={headingId}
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
                          move([dragged.id], KITCHEN_STAGE_ACTIONS[value]);
                        }}>
                        <header className={styles.columnHeader}>
                          <AmCheck label={`${KITCHEN_STAGE_LABELS[value]} 주문 선택`} disabled={!stageIds.length || pending}
                            checked={allSelected} indeterminate={stageSelected > 0}
                            onChange={() => selectOrders(stageIds, !allSelected && !(selectionFull && stageSelected > 0))} />
                          <h3 id={headingId} className={`${styles.stageName} type-item-title`}>
                            <span className={styles.stageDot} aria-hidden="true" />
                            {KITCHEN_STAGE_LABELS[value]}
                            <span className="type-caption site-copy-muted">{stageOrders.length}건</span>
                          </h3>
                          {value === "cooking" && !showProgress && (
                            <div className="hidden lg:block">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button type="button" className="am-ops-iconbtn" aria-label="조리 진척도" aria-expanded={false}
                                    onClick={() => setProgressOpen(true)}><BarChart3 aria-hidden="true" /></button>
                                </TooltipTrigger>
                                <TooltipContent>조리 진척도</TooltipContent>
                              </Tooltip>
                            </div>
                          )}
                        </header>
                        <div className={styles.columnBody} data-progress={value === "cooking" && showProgress || undefined}>
                          <div className={styles.orderArea}>
                            {stageOrders.length ? (
                              <div className={styles.orderGrid}>{stageOrders.map(order => (
                                <KitchenOrderCard key={order.id} controls={controls(order)} now={now} roomName={roomName(order)} menuFilter={selectedMenus}
                                  onDrag={setDraggedId} onDragEnd={clearDrag} selectionFull={selectionFull} print={printOrder} />
                              ))}</div>
                            ) : <p className="am-ops-muted">주문이 없습니다.</p>}
                          </div>
                          {value === "cooking" && showProgress && (
                            <div className="hidden lg:contents">
                              <KitchenProgress menuFilter={selectedMenus} orders={stageOrders} close={() => setProgressOpen(false)} />
                            </div>
                          )}
                        </div>
                      </section>
                    );
                  })}
                </div>
                {showProgress && <div className="lg:hidden">
                  <KitchenProgress menuFilter={selectedMenus} orders={ordersByStage.cooking} close={() => setProgressOpen(false)} />
                </div>}
              </>
            ) : (
              <div className={styles.listView} data-progress={progressOpen || undefined}>
                <KitchenOrderList orders={visibleOrders} controls={controls} now={now} roomName={roomName}
                  menuFilter={selectedMenus} menuFilterControl={<KitchenMenuFilter iconOnly {...menuFilterProps} />}
                  stageFilterControl={<KitchenStageFilter iconOnly {...stageFilterProps} />}
                  selectedCount={selectedOrders.length} selectionFull={selectionFull} busy={pending} print={printOrder}
                  selectAll={checked => selectOrders(visibleOrders.map(order => order.id), checked)} />
                {progressOpen && <KitchenProgress menuFilter={selectedMenus} orders={ordersByStage.cooking} close={() => setProgressOpen(false)} />}
              </div>
            )}
          </div>

          <footer className="am-ops-footbar" aria-label="선택한 주문 일괄 처리">
            <p role="status" className="am-ops-actions-label">일괄 처리 · {selectedOrders.length}건 선택</p>
            {canManage && (["return", "start", "finish"] as const).map(action => (
              <button key={action} type="button" className={amButtonClass({ variant: kitchenActionVariants[action] === "primary" ? "primary" : undefined, size: "sm" })} disabled={pending || !selectedOrders.length || !selectedOrders.every(order => canChangeKitchenStage(order, action))}
                onClick={() => move(selectedOrders.map(order => order.id), action)}>{KITCHEN_ACTION_LABELS[action]}</button>
            ))}
            <button type="button" className={amButtonClass({ size: "sm" })} disabled={!selectedOrders.length || pending} onClick={() => setPrinting(selectedOrders)}><PrinterFill aria-hidden="true" /> 청구서 인쇄</button>
          </footer>
        </div>
        </AmRoomTabs>
      </div>
      <KitchenCancelDialog key={cancelId ?? "none"} order={orders.find(order => order.id === cancelId)} busy={pending} error={cancelError}
        onClose={() => { if (!pending) setCancelId(undefined); }} onConfirm={cancelOrder} />
      <AlertDialog open={returnIds.length > 0} onOpenChange={open => { if (!open) setReturnIds([]); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>조리전으로 되돌릴까요?</AlertDialogTitle>
            <AlertDialogDescription>선택한 주문 {returnIds.length}건의 조리 시작을 되돌립니다.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={() => submit({ menuSiteId, orderIds: returnIds, action: "return" })}>조리전 처리</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
