"use client";
import { floorRoomGrid } from "@/lib/menu-floor-plan";
import {FloorPlanViewport} from "@/app/components/ui/floor-plan-viewport";
import {readableFloorDocument} from "@/lib/menu-floor-plan";
import InfoTooltip from "@/components/ui/InfoTooltip";
import {SectionHeader} from "@/app/components/ui/section-header";
import {ViewStyleSelect} from "@/app/components/ui/view-style-select";
import {RoomTabs} from "@/app/components/ui/room-tabs";
import {useOperationsView} from "./OperationsViewLayout";
import { useRef, useState, type ReactNode } from "react";
import { Armchair, Monitor } from "@/app/components/ui/site-icon";
import { ContentPanel } from "@/app/components/ui/content-panel";
import {
  FloorPlanCanvas,
  FloorPlanObject,
} from "@/app/components/ui/floor-plan-canvas";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/app/components/ui/dialog";
import {
  groupOperationHistory,
  getHistoryPlacements,
  type OperationHistoryRecord,
  type OperationsFloorPlan,
} from "@/lib/operations-history";

export default function OperationsHistoryViews({
  noun,
  records,
  floorPlan,
  renderList,
  renderDetail, listOnly = false,
}: {
  noun: "주문" | "호출";
  listOnly?: boolean;
  records: OperationHistoryRecord[];
  floorPlan: OperationsFloorPlan;
  renderList: (open: (recordId: string) => void) => ReactNode;
  renderDetail: (recordIds: string[]) => ReactNode;
}) {
  const sharedView=useOperationsView();
  const [localView, setLocalView] = useState("map"),
    [roomId, setRoomId] = useState("");
  const view=sharedView?.view??localView,setView=sharedView?.setView??setLocalView;
  const [selection, setSelection] = useState<
    { pointId: string; label: string } | { recordId: string; label: string } | null
  >(null);
  const groups = groupOperationHistory(records),
    placements = getHistoryPlacements({...floorPlan,document:readableFloorDocument(floorPlan.document)});
  const room =
    floorPlan.document.rooms.find((item) => item.id === roomId) ??
    floorPlan.document.rooms[0];
  const placedIds = new Set(placements.map((item) => item.pointId));
  const unplaced = [...groups].filter(([id]) => !placedIds.has(id));
  const selected = selection
    ? "pointId" in selection
      ? (groups.get(selection.pointId) ?? [])
      : records.filter((item) => item.id === selection.recordId)
    : [];
  const pointTrigger = useRef<HTMLElement | null>(null);
  const openPoint = (pointId: string, trigger: HTMLElement) => {
    pointTrigger.current = trigger;
    setSelection({
      pointId,
      label: floorPlan.points.find(point => point.id === pointId)?.label ?? groups.get(pointId)?.[0]?.pointLabel ?? "테이블·키오스크",
    });
  };
  const openRecord = (recordId: string) => {
    setSelection({ recordId, label: records.find(record => record.id === recordId)?.pointLabel ?? "테이블·키오스크" });
  };
  const recordIds = selected.map(item => item.id);
  const detailDialog = (
    <Dialog open={selection !== null} onOpenChange={open => { if (!open) setSelection(null); }}>
      <DialogContent scrollable className="print:hidden"
        aria-describedby={undefined} onCloseAutoFocus={event => {
          const trigger = pointTrigger.current;
          pointTrigger.current = null;
          if (trigger?.isConnected) {
            event.preventDefault();
            trigger.focus();
          }
        }}>
        <DialogHeader reserveCloseButton>
          <div className="site-action-row">
            <DialogTitle>{selected[0]?.pointLabel ?? selection?.label ?? "테이블·키오스크"} {noun} 내역</DialogTitle>
            <InfoTooltip label="내역 갱신 안내"><p>{listOnly ? "현재 조회 조건의 내역을 표시합니다. 새 내역은 다시 조회하면 반영됩니다." : "현재 조회 조건의 내역을 표시하며 15초마다 갱신합니다."}</p></InfoTooltip>
          </div>
        </DialogHeader>
        {selected.length ? renderDetail(recordIds) : (
          <p className="type-body-sm site-copy-muted">현재 조건에 맞는 내역이 없습니다.</p>
        )}
      </DialogContent>
    </Dialog>
  );
  if(listOnly)return <div className="site-stack-group">{renderList(openRecord)}{detailDialog}</div>;
  return (
    <div className="site-stack-group">
      {!sharedView?<SectionHeader title={`${noun} 관리`} actions={<ViewStyleSelect label={`${noun} 내역 보기 유형`} value={view} onValueChange={setView}/>}/>:null}
      {view==="list"?renderList(openRecord):<div className="site-stack-group">
            {!floorPlan.available ? (
              <ContentPanel surface="notice" density="compact">
                <p role="status" className="type-body-sm">
                  {floorPlan.unavailableMessage}
                </p>
              </ContentPanel>
            ) : !room ? (
              <ContentPanel surface="muted">
                <div className="site-stack-title">
                  <h3 className="type-content-title">
                    저장된 룸 배치도가 없습니다.
                  </h3>
                  <p className="type-body-sm site-copy-muted">
                    테이블·키오스크 관리에서 룸과 배치를 저장하면 같은 배치도가
                    표시됩니다. 현재 내역은 아래에서 바로 확인할 수 있습니다.
                  </p>
                </div>
              </ContentPanel>
            ) : (
              <RoomTabs label={`${noun} 내역 룸`} rooms={floorPlan.document.rooms} value={room.id} onValueChange={setRoomId}>
                  <ContentPanel as="section" layout="canvas" data-room-tabs-surface aria-label={`${room.name} ${noun} 배치도`}>
                    <div className="site-floor-workspace-canvas">
                    <FloorPlanViewport name={room.name}><FloorPlanCanvas
                      data-mobile-cards="true" grid={floorRoomGrid(room)}
                      name={room.name}
                    >
                      {placements
                        .filter((item) => item.roomId === room.id)
                        .map((placement) => {
                          const point = floorPlan.points.find(
                            (item) => item.id === placement.pointId,
                          )!;
                          const history = groups.get(point.id) ?? [],
                            latest = history.find((item) => item.attention) ?? history[0];
                          const count = history.filter(
                            (item) => item.attention,
                          ).length;
                          const summary = latest ? (
                            <>
                              <span>
                                {count
                                  ? `처리할 ${noun} ${count}건`
                                  : `${noun} ${history.length}건`}
                              </span>
                              <span>{latest.status}</span>
                              <span>{latest.summary}</span>
                              {latest.options ? (
                                <span>{latest.options}</span>
                              ) : null}
                              <span>{latest.time}</span>
                              {history.length > 1 ? (
                                <span>
                                  외 {history.length - 1}건 · 눌러서 전체 보기
                                </span>
                              ) : null}
                            </>
                          ) : <span>표시 내역 없음</span>;
                          return (
                            <FloorPlanObject
                              key={point.id}
                              rect={placement}
                              pointKind={point.kind ?? "table"}
                              label={point.label}
                              typeLabel={
                                point.kind === "kiosk" ? "키오스크" : "테이블"
                              }
                              icon={
                                point.kind === "kiosk" ? (
                                  <Monitor />
                                ) : (
                                  <Armchair />
                                )
                              }
                              disabled={point.status !== "active"}
                              selected={Boolean(
                                selection &&
                                  "pointId" in selection &&
                                  selection.pointId === point.id,
                              )}
                              summary={summary}
                              onClick={event => openPoint(point.id, event.currentTarget)}
                              onKeyDown={(event) => {
                                if (
                                  event.key === "Enter" ||
                                  event.key === " "
                                ) {
                                  event.preventDefault();
                                  openPoint(point.id, event.currentTarget);
                                }
                              }}
                            />
                          );
                        })}
                    </FloorPlanCanvas></FloorPlanViewport>
                    </div>
                  </ContentPanel>
              </RoomTabs>
            )}
            {unplaced.length ? (
              <ContentPanel aria-label={`배치되지 않은 ${noun} 내역`}>
                <div className="site-stack-title">
                  <h3 className="type-content-title">
                    {floorPlan.available
                      ? "배치도에 없는 테이블·키오스크 내역"
                      : "테이블·키오스크별 내역"}
                  </h3>
                  <p className="type-body-sm site-copy-muted">
                    룸에 배치하지 않았거나 보관된 항목의 내역도 확인할 수
                    있습니다.
                  </p>
                </div>
                <div className="site-action-row">
                  {unplaced.map(([pointId, history]) => (
                    <button
                      type="button"
                      key={pointId}
                      className="site-button site-button-outline"
                      onClick={event => openPoint(pointId, event.currentTarget)}
                    >
                      {history[0].pointLabel} · {history.length}건
                    </button>
                  ))}
                </div>
              </ContentPanel>
            ) : null}
            {!records.length ? (
              <p className="type-body-sm site-copy-muted" role="status">
                표시할 {noun} 내역이 없습니다.
              </p>
            ) : null}
      </div>}
      {detailDialog}
    </div>
  );
}
