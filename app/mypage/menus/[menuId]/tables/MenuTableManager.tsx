"use client";

import Link from "next/link";
import { getOrderPointNameError } from "@/lib/order-point-name";
import { normalizeMenuTableLabel } from "@/lib/menu-table-validation";
import { DEFAULT_ORDER_POINT_POLICY } from "@/lib/order-point-policy";
import { saveOrderPointDrafts, type DraftOrderPoint } from "@/lib/order-point-drafts";
import type { InlineNameResult } from "@/app/components/ui/inline-name-editor";
import type { OrderPointConnectRequest } from "@/lib/order-point-connection";
import { confirmUnsavedChanges } from "@/lib/unsaved-changes";
import { useUnsavedChanges } from "@/components/ui/useUnsavedChanges";
import { useActionState, useCallback, useId, useRef, useState } from "react";
import { Armchair, Monitor } from "@/app/components/ui/site-icon";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import type { ArchivedMenuTableListItem } from "@/lib/menu-table-management";
import type { OrderPointConnectionState } from "@/lib/order-point-connection";
import { OrderPointChannelGroups, OrderPointArchiveControl, type ManagedOrderPoint } from "@/components/mypage/OrderPointControls";
import AmDialog from "@/components/renewal/AmDialog";
import { ChevronRight } from "@/app/components/ui/site-arrow";
import OrderPointConnectionDialog from "@/components/mypage/OrderPointConnectionDialog";
import type { OrderPointDeviceSettings } from "@/lib/terminal-device-info";
import DeleteOrderPoint from "@/components/mypage/DeleteOrderPoint";
import { LoadingState } from "@/app/components/ui/loading-state";
import OrderPointRegistrationForm from "@/components/mypage/OrderPointRegistrationForm";
import { formatKoreanShortDateTime } from "@/lib/korean-date-time";
import type { FloorRoom,FloorRoomRemoval,FloorRoomRemovalResult } from "@/lib/menu-floor-plan";
import { initialMenuTableActionState } from "./action-state";
import { createMenuTableAction, mutateMenuTableAction, updateOrderPointFeature } from "./actions";
import { AmOpsEmpty } from "@/components/renewal/AmOps";
import type { OrderPointKind } from "@/lib/order-point-policy";
import OrderPointRestoreForm from "@/components/mypage/OrderPointRestoreForm";
import FloorPlanEditor from "@/components/mypage/floor-plan/FloorPlanEditor";
import MenuQrDownloadModal from "@/components/mypage/MenuQrDownloadModal";
import { TableQrRow, type TableQrContext } from "./TableQrTools";
import SelectedPointNameForm from "@/components/mypage/floor-plan/SelectedPointNameForm";
import { emptyFloorDocument, FLOOR_RECEPTION_LOCK, type FloorPlanSnapshot, type FloorDocument, type FloorSaveResult } from "@/lib/menu-floor-plan";

type ManagedPoint = ManagedOrderPoint;

/** Which requests this table or kiosk takes (left of the card's bottom line). */
function receptionSummary(point?: ManagedPoint) {
  if (!point) return undefined;
  if (point.draft) return "저장 필요";
  const policy = point.policy;
  if (!policy || point.status !== "active") return "받지 않음";
  const order = policy.terminalOrderEnabled || (point.kind !== "kiosk" && policy.customerOrderEnabled);
  const call = policy.terminalCallEnabled || (point.kind !== "kiosk" && policy.customerCallEnabled);
  return order && call ? "주문 · 호출" : order ? "주문만" : call ? "호출만" : "받지 않음";
}

/**
 * Floor card (2026-12-17, canvas TablesE; user: "오른쪽 하단이 상태값으로 '연결됨'으로 통일하고 오른쪽 상단이 기기명"):
 * bottom left = what it takes; top right = the shop device (태블릿 · 키오스크); bottom right = its connection
 * (연결됨 · 연결 끊김 · 연결 안 됨). A table used only through customers' phones (QR) shows no device.
 */
function cardSummary(point: ManagedPoint | undefined, state?: OrderPointConnectionState) {
  if (!point) return undefined;
  const takes = receptionSummary(point);
  const kiosk = point.kind === "kiosk";
  const known = Boolean(state?.available) && !point.draft;
  const connected = known && state!.connections.some(item => item.tableId === point.id);
  const lost = known && !connected && Boolean(state!.lost?.includes(point.id));
  const device = kiosk ? "키오스크" : connected || lost ? "태블릿" : null;
  const conn = !device || !known ? null : connected ? "on" : lost ? "lost" : "off";
  return <>
    {device ? <span className="am-tb-dev">{device}</span> : null}
    <span className="am-tb-foot">
      <span className="am-tb-takes" data-off={takes === "받지 않음" || takes === "저장 필요" || undefined}>{takes}</span>
      {conn ? <span className="am-tb-conn" data-state={conn}>{conn === "on" ? "연결됨" : conn === "lost" ? "연결 끊김" : "연결 안 됨"}</span> : null}
    </span>
  </>;
}

export default function MenuTableManager({ menuSiteId, tables, archivedTables = [], pointSettingsAvailable = false, canDelete = false, canConfigure = false, published = false, deviceSetup = null, connectionState, saveFloorPlanAction, removeFloorRoomAction, orderEnabled = false, archivePointsAction, createPointAction = createMenuTableAction, mutatePointAction = mutateMenuTableAction, updateFeatureAction = updateOrderPointFeature, qr, floorPlan = { available: false, revision: 0, document: emptyFloorDocument() } }: {
  orderEnabled?: boolean;
  archivePointsAction?: (pointIds: readonly string[]) => Promise<{ status: "success" | "error"; message: string }>;
  removeFloorRoomAction?:(revision:number,request:FloorRoomRemoval)=>Promise<FloorRoomRemovalResult>;
  createPointAction?: typeof createMenuTableAction; mutatePointAction?: typeof mutateMenuTableAction; updateFeatureAction?: typeof updateOrderPointFeature;
  saveFloorPlanAction?: (revision: number, document: FloorDocument) => Promise<FloorSaveResult>;
  floorPlan?: FloorPlanSnapshot; menuSiteId: string; tables: ManagedPoint[]; archivedTables?: ArchivedMenuTableListItem[];
  canConfigure?: boolean; published?: boolean; deviceSetup?: OrderPointDeviceSettings | null;
  pointSettingsAvailable?: boolean; canDelete?: boolean; connectionState?: OrderPointConnectionState;
  /** Table QRs (the QR page moved into 테이블 배치, 2026-12-14); absent without QR permission. */
  qr?: TableQrContext;
}) {
  const [selectedRoomId,setSelectedRoomId]=useState(floorPlan.document.rooms[0]?.id??"");
  const [restoreRooms,setRestoreRooms]=useState<FloorRoom[]>(floorPlan.available?floorPlan.document.rooms:[]);
  const roomChanged=useCallback((id:string,rooms:FloorRoom[])=>{setSelectedRoomId(id);setRestoreRooms(rooms);},[]);
  const [recentRestore,setRecentRestore]=useState<{pointId:string;roomId:string;operationId:string}>();
  const [registrationKind, setRegistrationKind] = useState<OrderPointKind>("table");
  const [nameDrafts, setNameDrafts] = useState({ table: "", kiosk: "" });
  const [createState, setCreateState] = useState(initialMenuTableActionState);
  const [added, setAdded] = useState<DraftOrderPoint[]>([]);
  const [renamed, setRenamed] = useState<Record<string, string>>({});
  const [committedIds, setCommittedIds] = useState<Record<string, string>>({});
  const committedIdsRef = useRef<Record<string, string>>({});
  const remoteIds = new Set(Object.values(committedIds));
  const draftTables: ManagedPoint[] = [...tables.filter(point => !remoteIds.has(point.id)).map(point => ({...point, label: renamed[point.id] ?? point.label})), ...added.map(point => ({...point, label: renamed[point.id] ?? point.label, status: "active" as const, policy: DEFAULT_ORDER_POINT_POLICY, policyAvailable: true, draft: true}))];
  function nextPointName(kind: OrderPointKind) {
    const names = new Set(draftTables.filter(point => (point.kind ?? "table") === kind).map(point => point.label.toLowerCase()));
    const prefix = kind === "kiosk" ? "키오스크" : "테이블";
    let next = 1;
    while (names.has(`${prefix.toLowerCase()} ${next}`)) next++;
    return `${prefix} ${next}`;
  }

  const editsDirty = added.length > 0 || Object.keys(renamed).length > 0;
  function discardEdits() { setAdded([]); setRenamed({}); setCommittedIds({}); committedIdsRef.current = {}; setCreateState(initialMenuTableActionState); }
  async function createAction(formData: FormData) {
    try {
      const kind = formData.get("kind") === "kiosk" ? "kiosk" : "table";
      if (orderEnabled) throw new Error(FLOOR_RECEPTION_LOCK);
      const label = normalizeMenuTableLabel(String(formData.get("label") ?? "").trim() || nextPointName(kind));
      const id = crypto.randomUUID(), roomId = String(formData.get("roomId"));
      const error = getOrderPointNameError({id,label,kind},draftTables);
      if (error) throw new Error(error);
      setAdded(current => [...current,{id,label,kind,roomId}]);
      setNameDrafts(current => ({...current,[kind]:""}));
      setCreateState({...initialMenuTableActionState,status:"success",tableId:id,registrationRoomId:roomId,message:"추가했어요. 하단 저장 버튼을 눌러 등록을 완료해 주세요."});
    } catch (error) { setCreateState({...initialMenuTableActionState,status:"error",message:error instanceof Error ? error.message : "이름을 확인해 주세요."}); }
  }
  async function renameDraft(id: string, name: string): Promise<InlineNameResult> {
    try {
      if (orderEnabled) throw new Error(FLOOR_RECEPTION_LOCK);
      const label = normalizeMenuTableLabel(name), point = draftTables.find(item => item.id === id);
      if (!point) throw new Error("항목을 확인해 주세요.");
      const error = getOrderPointNameError({...point,label},draftTables);
      if (error) throw new Error(error);
      setRenamed(current => { const next={...current,[id]:label}; if(tables.find(item=>item.id===id)?.label===label) delete next[id]; return next; });
      return {status:"success",value:label};
    } catch(error) { return {status:"error",message:error instanceof Error ? error.message : "이름을 확인해 주세요."}; }
  }
  async function saveEdits(revision: number, document: FloorDocument): Promise<FloorSaveResult> {
    if (orderEnabled) return { status: "error", message: FLOOR_RECEPTION_LOCK };
    const result = await saveOrderPointDrafts({revision,document,added:added.map(point=>({...point,label:renamed[point.id]??point.label})),names:renamed,committedIds:committedIdsRef.current,
      create: point => { const data=new FormData();data.set("menuSiteId",menuSiteId);data.set("kind",point.kind);data.set("label",point.label);data.set("roomId",point.roomId);return createPointAction(initialMenuTableActionState,data); },
      rename: (id,label) => { const data=new FormData();data.set("menuSiteId",menuSiteId);data.set("tableId",id);data.set("label",label);data.set("intent","rename");return mutatePointAction(initialMenuTableActionState,data); },
      saveLayout:saveFloorPlanAction??(async()=>({status:"error",message:"배치도를 저장할 수 없어요."})),
      onCreated:(id,remoteId)=>{committedIdsRef.current={...committedIdsRef.current,[id]:remoteId};setCommittedIds(committedIdsRef.current);}});
    if(result.status==="success") discardEdits();
    return result;
  }
  function archiveAction(data: FormData) { const id=String(data.get("tableId")); if(added.some(point=>point.id===id)&&!committedIdsRef.current[id]) {setAdded(current=>current.filter(point=>point.id!==id));setRenamed(current=>{const next={...current};delete next[id];return next;});return;} if(added.some(point=>point.id===id)) {setCreateState({...initialMenuTableActionState,status:"error",message:"먼저 하단 저장 버튼으로 저장을 완료해 주세요."});return;} mutationAction(data); }
  const [mutationState, mutationAction, mutationPending] = useActionState(async(previous:typeof initialMenuTableActionState,data:FormData)=>{const result=await mutatePointAction(previous,data);if(result.status==="success"&&result.tableId&&result.registrationRoomId)setRecentRestore({pointId:result.tableId,roomId:result.registrationRoomId,operationId:crypto.randomUUID()});return result;},initialMenuTableActionState);
  const [enableRequest, setEnableRequest] = useState<OrderPointConnectRequest | undefined>();
  const [connectionPointId, setConnectionPointId] = useState<string | null>(null);
  const [expandedPointId, setExpandedPointId] = useState<string | null>(null);
  const [archivedOpen, setArchivedOpen] = useState(false);
  const usageId = useId();
  const connectionTriggerRef = useRef<HTMLButtonElement | null>(null);
  const openConnection = (id: string, request?: OrderPointConnectRequest) => { setEnableRequest(request); connectionTriggerRef.current = document.activeElement instanceof HTMLButtonElement ? document.activeElement : null; setConnectionPointId(id); };
  const setExpanded = (pointId: string, open: boolean) => setExpandedPointId(open ? pointId : null);

  // Only real drafts (added or renamed tables/kiosks) ask before leaving. A name typed in 새로 등록 but never added is
  // not counted: the status line said "모두 저장했어요" while leaving still asked (2026-12-14, user report).
  useUnsavedChanges({ dirty: editsDirty, pending: false, discard: () => { discardEdits(); setNameDrafts({ table: "", kiosk: "" }); setRegistrationKind("table"); } });

  const registration = ({ canRegister, roomId, pending, blockedReason }: { canRegister: boolean; roomId: string; pending: boolean; blockedReason?: string }) => <OrderPointRegistrationForm embedded floorToolbar={floorPlan.available} menuSiteId={menuSiteId} kind={registrationKind} suggestedName={nextPointName(registrationKind)} onKindChange={setRegistrationKind} name={nameDrafts[registrationKind]} onNameChange={name => setNameDrafts(current => ({ ...current, [registrationKind]: name }))} roomReady={canRegister} roomId={roomId} blockedReason={blockedReason} pending={false} disabled={pending} kioskAvailable={pointSettingsAvailable} action={createAction} />;

  return <div className="am-ops-tables am-tb" data-ops-tables>
    <OrderPointConnectionDialog menuSiteId={menuSiteId} mutateAction={mutatePointAction} point={tables.find(point => point.id === connectionPointId) ?? null} published={published} setup={deviceSetup} returnFocusRef={connectionTriggerRef} enableRequest={enableRequest} onClose={() => { setConnectionPointId(null); setEnableRequest(undefined); }} />
    <ActionFeedbackToast message={createState.message} tone={createState.status === "success" ? "success" : "error"} eventKey={createState} />
    <ActionFeedbackToast message={mutationState.message} tone={mutationState.status === "success" ? "success" : "error"} eventKey={mutationState} />

    <section className="am-ops-tables" aria-label="테이블·키오스크 관리" id={`${usageId}-title`}>
          <FloorPlanEditor requireEdit layoutLock={orderEnabled ? FLOOR_RECEPTION_LOCK : undefined}
            onArchivePoints={archivePointsAction} canArchivePoints={ids => ids.every(id => tables.some(point => point.id === id))}
            onRoomChange={roomChanged} onRemoveRoom={removeFloorRoomAction} restoredPoint={recentRestore} externalDirty={editsDirty} onSaveEdits={saveEdits} onDiscardEdits={discardEdits} createdPoint={createState.status === "success" && createState.tableId && createState.registrationRoomId ? { pointId: createState.tableId, roomId: createState.registrationRoomId } : undefined} registration={registration} initial={floorPlan} points={draftTables}
            titleTools={<>{orderEnabled ? <Link className="am-ops-plink" href={`/mypage/menus/${menuSiteId}/order-settings`}>주문 설정</Link> : null}
              {qr && Object.keys(qr.tables).length ? <MenuQrDownloadModal menuSiteId={menuSiteId} menuName={qr.menuName} surface="ops" manageLink={false} triggerLabel="QR 모두 받기" triggerClassName="am-btn" /> : null}</>}
            pointMeta={point => cardSummary(draftTables.find(item => item.id === point.id), connectionState)}
            sideFooter={<button type="button" className="am-tb-archived" onClick={() => setArchivedOpen(true)}>보관한 테이블 {archivedTables.length.toLocaleString("ko-KR")}개<ChevronRight aria-hidden="true" /></button>}
            renderSelectedPoint={(point, pending) => {
              const managed = draftTables.find(item => item.id === point.id)!;
              const shared = { menuSiteId, point: managed, connectionState, onConnect: openConnection, onUpdate: updateFeatureAction, readOnly: !canConfigure || Boolean(managed.draft), disabled: pending || mutationPending };
              return <div key={`${point.id}-settings`} role="group" aria-label={`${point.label} 운영 정보`}>
                <OrderPointChannelGroups {...shared} storeOrderOff={canConfigure && !orderEnabled}
                  mobileExtra={managed.kind !== "kiosk" && !managed.draft && qr ? <TableQrRow menuSiteId={menuSiteId} tableId={managed.id} label={managed.label} qr={qr} /> : null} />
              </div>;
            }}
            renderSelectedEditor={(point, disabled, actions) => <SelectedPointNameForm key={point.id}
              label={point.label} kind={point.kind ?? "table"} disabled={disabled || mutationPending} actions={actions}
              onSave={name => renameDraft(point.id, name)} />}
            renderSelectedActions={(point, pending) => <>
              <OrderPointArchiveControl menuSiteId={menuSiteId} point={draftTables.find(item => item.id === point.id)!} action={archiveAction} label="보관하기" disabled={pending || mutationPending || orderEnabled} />
              {canDelete && tables.some(item => item.id === point.id) && <DeleteOrderPoint menuSiteId={menuSiteId} point={point} disabled={pending || mutationPending} compact />}
            </>}
            onSave={saveFloorPlanAction ?? (async () => ({ status: "error", message: "배치도 저장 기능을 사용할 수 없어요." }))} />
      {mutationPending ? <LoadingState inline label="테이블·키오스크 작업을 처리하고 있어요." /> : null}
    </section>

    <AmDialog open={archivedOpen} onOpenChange={setArchivedOpen} surface="ops" size="lg" title="보관한 테이블·키오스크" subtitle={`${archivedTables.length.toLocaleString("ko-KR")}개 · 복원하면 주문·호출이 꺼진 채로 돌아와요`} busy={mutationPending}>
      {!archivedTables.length ? <AmOpsEmpty>보관한 테이블·키오스크가 없어요</AmOpsEmpty> : <ul className="am-ops-archived" aria-label="보관된 테이블·키오스크 목록">
        {archivedTables.map(point => {
          const open = expandedPointId === point.id;
          return <li key={point.id} data-open={open ? "" : undefined}>
            <button type="button" className="am-ops-archived-head" aria-expanded={open} disabled={mutationPending}
              onClick={() => { if (!open) setExpanded(point.id, true); else void confirmUnsavedChanges().then(allowed => { if (allowed) setExpanded(point.id, false); }); }}>
              <span className="am-ops-archived-icon" aria-hidden="true">{point.kind === "kiosk" ? <Monitor /> : <Armchair />}</span>
              <span className="am-ops-archived-name"><span className="sr-only">{point.kind === "kiosk" ? "키오스크 · " : "테이블 · "}</span><b>{point.label}</b><small>보관일 {formatKoreanShortDateTime(point.archivedAt)}</small></span>
              <span className="am-ops-archived-more">{open ? "접기" : "복원 · 삭제"}</span>
            </button>
            {open ? <div className="am-ops-archived-body">
              <p>복원하면 운영 목록으로 돌아오며 주문·호출은 모두 꺼진 상태로 시작해요. 필요한 기기의 주문·호출 스위치만 켜 주세요.</p>
              <OrderPointRestoreForm roomId={selectedRoomId} rooms={restoreRooms} point={point} menuSiteId={menuSiteId} operatingPoints={tables} action={mutationAction} pending={mutationPending} disabled={orderEnabled} serverError={mutationState.tableId === point.id ? mutationState.labelError : undefined} />
              {canDelete ? <div className="am-ops-archived-del"><DeleteOrderPoint menuSiteId={menuSiteId} point={point} disabled={mutationPending} /><DeleteOrderPoint menuSiteId={menuSiteId} point={point} withHistory disabled={mutationPending} /></div> : null}
            </div> : null}
          </li>;
        })}
      </ul>}
    </AmDialog>
  </div>;
}
