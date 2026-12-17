"use client";
import { AmRoomTabs, AmOpsSpacer, AmOpsTitlebarTools } from "@/components/renewal/AmOpsWork";
import { AmOpsWideToggle } from "@/components/renewal/AmOpsWideToggle";
import AmDialog from "@/components/renewal/AmDialog";
import {FloorPlanViewport} from "@/app/components/ui/floor-plan-viewport";
import {useIsMobile} from "@/app/components/ui/use-mobile";
import { useUnsavedChanges } from "@/components/ui/useUnsavedChanges";

import { useCallback, useEffect, useMemo, useId, useRef, useState, useTransition, type PointerEvent, type ReactNode } from "react";
import { GripVerticalIcon, LayoutGrid, Lock, Minus, Pencil, Plus, Trash2, X } from "@/app/components/ui/site-icon";
import { RotateCcw, ArrowTurnRightDown } from "@/app/components/ui/site-arrow";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import RoomRemovalDialog from "./RoomRemovalDialog";
import RoomNameForm from "./RoomNameForm";
import FloorPlanDesktopNotice from "./FloorPlanDesktopNotice";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { AmButton, AmField, AmNotice, AmSelect } from "@/components/renewal";
import { Checkbox } from "@/app/components/ui/checkbox";
import { type InlineNameResult } from "@/app/components/ui/inline-name-editor";
import { LoadingState } from "@/app/components/ui/loading-state";
import { swapFloorPoints, floorPointInCell, floorGridCell, sameFloorDocument, FLOOR_GEOMETRY, gridFloorDocument, readableFloorDocument, canPlaceFloorPoint, floorRectsOverlap, mergeSavedFloorRoom, floorMemberships, moveFloorPoint, resolveFloorRoomRemoval, snapFloorRect, setFloorRoomGrid, FLOOR_GRID, floorRoomGrid, type FloorGrid, holdFloorPoint, placeFloorPointInCell, openFloorCells, unplacedFloorPointIds, floorCellRect, normalizeFloorDocument, renameSavedFloorRoom, FLOOR_PLAN_DISPLAY_ASPECT_RATIO, retainRegisteredFloorPoints, type FloorDocument, type FloorPlacement, type FloorPlanSnapshot, type FloorPoint, type FloorSaveResult, type FloorRoomRemoval, type FloorRoomRemovalResult, type FloorRoom } from "@/lib/menu-floor-plan";
import { placeRegisteredFloorPoint, saveRegisteredFloorPoint, mergeRegisteredFloorPoint, type RegisteredFloorPoint } from "@/lib/menu-floor-registration";
import { FloorPlanCanvas, FloorPlanObject, FloorPlanWorkspace } from "@/app/components/ui/floor-plan-canvas";

type Gesture = { pointerId: number; pointId: string; roomId: string; startX: number; startY: number; origin: FloorPlacement; before: FloorDocument; moved: boolean };
export default function FloorPlanEditor({ initial, points, onSave, registration, onDocumentChange, renderSelectedPoint, renderSelectedActions, renderSelectedEditor, createdPoint, onRemoveRoom, onRoomChange, restoredPoint, registrationPending = false, externalDirty=false, onSaveEdits, onDiscardEdits, requireEdit = false, layoutLock, onArchivePoints, canArchivePoints, titleTools, sideFooter, pointMeta }: {
  /** Store operations C (OpsSubC2 06): tools at the right end of the work bar, a block under the side boxes, the small line on a card. */
  titleTools?: ReactNode; sideFooter?: ReactNode; pointMeta?: (point: FloorPoint) => ReactNode;
  requireEdit?: boolean;
  renderSelectedEditor?: (point: FloorPoint, disabled: boolean, actions: ReactNode) => ReactNode;
  onArchivePoints?: (ids: readonly string[]) => Promise<{ status: "success" | "error"; message: string }>;
  canArchivePoints?: (ids: readonly string[]) => boolean;
  layoutLock?: string;
  externalDirty?:boolean;onSaveEdits?:(revision:number,document:FloorDocument)=>Promise<FloorSaveResult>;onDiscardEdits?:()=>void;restoredPoint?:RegisteredFloorPoint;
  onRoomChange?: (roomId:string, savedRooms:FloorRoom[])=>void; onRemoveRoom?: (revision:number,request:FloorRoomRemoval)=>Promise<FloorRoomRemovalResult>;
  createdPoint?: RegisteredFloorPoint; registrationPending?: boolean;
  initial: FloorPlanSnapshot; points: FloorPoint[]; renderSelectedActions?: (point: FloorPoint, pending: boolean) => ReactNode; renderSelectedPoint?: (point: FloorPoint, pending: boolean) => ReactNode; registration?: (context: { canRegister: boolean; roomId: string; pending: boolean; blockedReason?: string }) => ReactNode; onDocumentChange?: (document: FloorDocument) => void;
  onSave: (revision: number, document: FloorDocument) => Promise<FloorSaveResult>;
}) {
  const [draft, setDraft] = useState(initial.document);
  const [saved, setSaved] = useState(initial);
  const [roomId, setRoomId] = useState(initial.document.rooms[0]?.id ?? "");
  const [selectedId, setSelectedId] = useState("");
  const [checkedIds, setCheckedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [trayId, setTrayId] = useState("");
  const [dropCell, setDropCell] = useState("");
  // While a table is held and dragged, empty cells say "여기로 옮기기" and the one under the pointer is marked (2026-12-14).
  const [draggingId, setDraggingId] = useState("");
  // + 추가 (2026-12-13): an empty cell pressed with nothing to place opens 새로 등록 for that cell.
  const [addCell, setAddCell] = useState<{ roomId: string; column: number; row: number } | null>(null);
  const [archiveSelection, setArchiveSelection] = useState<string[]>();
  const [archiveError, setArchiveError] = useState("");
  const registrationToolbarRef = useRef<HTMLDivElement>(null);
  const mobile=useIsMobile();
  // Renewal C step 3-2: the grid is always editable on PC (no 배치도 수정 switch); phones keep the card list.
  const editing = !mobile && !layoutLock;
  const geometryBlocked=useRef(false);
  const [removeRoom, setRemoveRoom] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [removeError,setRemoveError]=useState<string|null>(null);
  const [targetRoomId, setTargetRoomId] = useState("");
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const [moveError, setMoveError] = useState("");
  const [feedback, setFeedback] = useState<{ error: boolean; message: string } | null>(null);
  const [layoutPending, startTransition] = useTransition();
  const [renamePending, setRenamePending] = useState(false);
  const [roomAddPending, setRoomAddPending] = useState(false);
  const [focusRoomNameId,setFocusRoomNameId]=useState("");
  const pending = layoutPending || renamePending || registrationPending;
  const gesture = useRef<Gesture | null>(null), boardRef = useRef<HTMLDivElement>(null);
  const roomAddRef = useRef<HTMLButtonElement>(null);
  const helpId = useId(), transferId = useId();
  const pendingCreateId = createdPoint?.pointId;
  const pendingRestoreId = restoredPoint?.pointId;
  const project = useCallback((layout: FloorDocument) => {
    if (!requireEdit) return retainRegisteredFloorPoints(layout, points);
    const placed = new Set(layout.placements.map(point => point.pointId));
    const registered = points.filter(point => placed.has(point.id) || (point.id !== pendingCreateId && point.id !== pendingRestoreId));
    return gridFloorDocument(layout, registered);
  }, [points, requireEdit, pendingCreateId, pendingRestoreId]);
  const document = useMemo(() => project(draft), [project, draft]);
  const geometryDocument = useMemo(() => readableFloorDocument(document), [document]);
  const savedLayout = useMemo(() => project(saved.document), [project, saved.document]);
  const layoutDirty = !sameFloorDocument(document, savedLayout);
  const dirty=layoutDirty||externalDirty;
  const room = document.rooms.find(r => r.id === roomId) ?? document.rooms[0];
  const visiblePoints = points;
  const memberships=floorMemberships(document);
  const roomPoints=points.filter(point=>memberships.some(member=>member.pointId===point.id&&member.roomId===room?.id));
  const roomPlacements = geometryDocument.placements.filter(p => p.roomId === room?.id && visiblePoints.some(point => point.id === p.pointId));
  const checked = roomPlacements.filter(p => checkedIds.has(p.pointId));
  const selected = checked.length ? undefined : roomPlacements.find(p => p.pointId === selectedId)
    ?? (requireEdit ? undefined : roomPlacements[0]);
  const selectedForMove = checked.length ? checked.map(p => p.pointId) : selected ? [selected.pointId] : [];
  const canChangeLayout = !layoutLock;
  const selectedPoint = points.find(p => p.id === selected?.pointId);
  // 아직 배치 안 한 것 (renewal C step 3-2): room members taken out of their cell, placed again by click or drag.
  const tray = room ? unplacedFloorPointIds(document, room.id).flatMap(id => points.filter(point => point.id === id)) : [];
  const chosenTray = tray.find(point => point.id === trayId);
  const openCells = room ? openFloorCells(geometryDocument, room.id) : [];
  // Only a tray item the person picked is placed by pressing a cell. A selected table is never moved by a cell press:
  // it moves only by dragging (or arrow keys), so after 추가 the next + stays "add here" (2026-12-14, user:
  // "테이블을 추가하면 그 위치에 픽스", "위치 이동은 드래그해서", "마우스를 뗐을 때 이동 완료").
  const cellTarget = chosenTray;
  const addHere = addCell && !cellTarget && addCell.roomId === room?.id ? addCell : null;
  const otherRooms = document.rooms.filter(r => r.id !== room?.id);
  const targetRoom = otherRooms.find(r => r.id === targetRoomId) ?? otherRooms[0];
  const handledRegistration=useRef("");
  useEffect(()=>{
    if(!createdPoint || handledRegistration.current===createdPoint.pointId)return;
    handledRegistration.current=createdPoint.pointId;
    startTransition(async()=>{try{const placed=placeRegisteredFloorPoint(document,createdPoint),cell=addCell;let next=placed;if(cell&&cell.roomId===createdPoint.roomId){try{next=placeFloorPointInCell(readableFloorDocument(project(placed)),createdPoint.pointId,cell.roomId,cell);}catch{next=placed;}}setAddCell(null);setDraft(next);setRoomId(createdPoint.roomId);setSelectedId(createdPoint.pointId);setCheckedIds(new Set());}catch(error){setFeedback({error:true,message:(error as Error).message});}});
  },[createdPoint,document,project,addCell]);
  const handledRestore=useRef("");
  useEffect(()=>{
    if(!restoredPoint || handledRestore.current===`${restoredPoint.pointId}:${restoredPoint.operationId??""}`)return;
    handledRestore.current=`${restoredPoint.pointId}:${restoredPoint.operationId??""}`;
    startTransition(async()=>{
      try{
        try{setDraft(placeRegisteredFloorPoint(document,restoredPoint));}catch(error){setFeedback({error:true,message:(error as Error).message});}setRoomId(restoredPoint.roomId);setSelectedId(restoredPoint.pointId);
        const result=await saveRegisteredFloorPoint({...saved, document: savedLayout},restoredPoint,onSave);
        if(result.status==="error"){setFeedback({error:true,message:`항목은 복원됐지만 배치를 저장하지 못했어요. ${result.message}`});return;}
        setSaved({available:true,revision:result.revision,document:result.document});setDraft(previous=>mergeRegisteredFloorPoint(project(previous),result.document,restoredPoint.pointId));
      }catch{setFeedback({error:true,message:"복원한 항목의 배치를 저장하지 못했어요. 아래 저장 버튼으로 다시 저장해 주세요."});}
    });
  },[restoredPoint,onSave,saved,savedLayout,document,project]);

  useEffect(() => {
    if (!addCell) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setAddCell(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [addCell]);
  useEffect(()=>{onRoomChange?.(room?.id??"",initial.available?saved.document.rooms:[]);},[room?.id,saved.document.rooms,initial.available,onRoomChange]);

  useEffect(() => { onDocumentChange?.(retainRegisteredFloorPoints(draft, points)); }, [draft, points, onDocumentChange]);

  useUnsavedChanges({ dirty, pending, discard: () => { setDraft(saved.document); setSelectedId(""); setRemoveRoom(false); } });

  function clearSelection() {
    setSelectedId("");
    setCheckedIds(new Set());
  }

  function selectPoint(pointId: string) {
    setAddCell(null);
    setCheckedIds(new Set());
    setSelectedId(current => requireEdit && current === pointId ? "" : pointId);
  }

  function resizeGrid(next: FloorGrid) {
    if (!room || !editing || pending) return;
    try {
      setDraft(setFloorRoomGrid(document, room.id, next));
      setFeedback(null);
    } catch (error) {
      setFeedback({ error: true, message: (error as Error).message });
    }
  }

  function changePlacement(pointId: string, rect: Pick<FloorPlacement, "x" | "y" | "width" | "height">) {
    const current=geometryDocument.placements.find(p=>p.pointId===pointId);
    const next=snapFloorRect(rect, floorRoomGrid(room));
    if(!current||geometryDocument.placements.some(p=>p.roomId===current.roomId&&p.pointId!==pointId&&floorRectsOverlap(p,next))){geometryBlocked.current=true;return false;}
    geometryBlocked.current=false;
    if((["x","y","width","height"] as const).every(key=>Math.abs(current[key]-next[key])<.005))return true;
    setDraft({ ...geometryDocument, placements: geometryDocument.placements.map(p => p.pointId === pointId ? { ...p, ...next } : p) });
    return true;
  }
  function position(event: PointerEvent) {
    const bounds = boardRef.current!.getBoundingClientRect();
    return { x: Math.max(0, Math.min(100, (event.clientX - bounds.left) / bounds.width * 100)), y: Math.max(0, Math.min(100, (event.clientY - bounds.top) / bounds.height * 100)) };
  }
  function begin(event: PointerEvent<HTMLDivElement>, placement: FloorPlacement) {
    if (gesture.current || !editing || pending || event.button !== 0 || !room) return;
    event.preventDefault(); event.stopPropagation();
    const start = position(event);
    geometryBlocked.current=false;
    const origin = placement;
    gesture.current = { pointerId: event.pointerId, pointId: origin.pointId, roomId: room.id, startX: start.x, startY: start.y, origin, before: draft, moved: false };
    boardRef.current!.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId) return;
    const pos = position(event), dx = pos.x - g.startX, dy = pos.y - g.startY;
    if (!g.moved) {
      const bounds = boardRef.current!.getBoundingClientRect();
      if (Math.hypot(dx * bounds.width / 100, dy * bounds.height / 100) < 3) return;
      g.moved = true;
      setDraggingId(g.pointId);
      setSelectedId(g.pointId);
      setCheckedIds(new Set());
    }
    const rect = { ...g.origin, x: g.origin.x + dx, y: g.origin.y + dy };
    changePlacement(g.pointId, rect);
    const grid = floorRoomGrid(room);
    if (grid) setDropCell(`${Math.min(grid.columns - 1, Math.floor(pos.x / 100 * grid.columns))}:${Math.min(grid.rows - 1, Math.floor(pos.y / 100 * grid.rows))}`);
  }
  function end(event: PointerEvent<HTMLDivElement>, cancel = false) {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId) return;
    if (cancel) setDraft(g.before);
    else if (!g.moved) selectPoint(g.pointId);
    else if(geometryBlocked.current){
      // Dropped on a filled cell: the two trade places (2026-12-14); anywhere else keeps the old message.
      const grid = floorRoomGrid(room), pos = position(event);
      const cell = grid ? { column: Math.min(grid.columns - 1, Math.floor(pos.x / 100 * grid.columns)), row: Math.min(grid.rows - 1, Math.floor(pos.y / 100 * grid.rows)) } : null;
      if (!cell || !swapWith(g.pointId, cell, readableFloorDocument(project(g.before)))) setFeedback({error:true,message:"다른 테이블·키오스크 영역과 겹칠 수 없어요. 빈 위치로 이동해 주세요."});
    }
    gesture.current = null;
    setDraggingId(""); setDropCell("");
    if (boardRef.current?.hasPointerCapture(event.pointerId)) boardRef.current.releasePointerCapture(event.pointerId);
  }
  /** Swap pointId with whatever sits in `cell` of this room; false when the cell is empty or swapping is not possible. */
  function swapWith(pointId: string, cell: { column: number; row: number }, base = geometryDocument) {
    if (!room || !canChangeLayout) return false;
    const other = floorPointInCell(base, room.id, cell);
    if (!other || other.pointId === pointId) return false;
    try {
      setDraft(swapFloorPoints(base, pointId, other.pointId));
      setSelectedId(pointId);
      const label = (id: string) => visiblePoints.find(point => point.id === id)?.label ?? "";
      setFeedback({ error: false, message: `${label(pointId)}와(과) ${label(other.pointId)}의 자리를 바꿨어요.` });
      return true;
    } catch { return false; }
  }
  function moveSelection(targetId: string) {
    if (!canChangeLayout || pending || !selectedForMove.length) return;
    try {
      const next = selectedForMove.reduce((current, id) => moveFloorPoint(current, id, targetId), document);
      setDraft(next);
      setRoomId(targetId);
      setTargetRoomId("");
      setFeedback(null);
      setMoveDialogOpen(false);
      clearSelection();
    } catch (error) {
      if (moveDialogOpen) setMoveError((error as Error).message);
      else setFeedback({ error: true, message: (error as Error).message });
    }
  }

  function startAdd(cell: { roomId: string; column: number; row: number }) {
    setSelectedId("");
    setCheckedIds(new Set());
    setTrayId("");
    setAddCell(cell);
    // Open 새로 등록 for this cell: the name field takes the cursor.
    requestAnimationFrame(() => {
      const box = registrationToolbarRef.current;
      box?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      box?.querySelector<HTMLInputElement>('input:not([type="hidden"]):not(:disabled)')?.focus({ preventScroll: true });
    });
  }

  function placeInCell(pointId: string, cell: { column: number; row: number }) {
    if (!room || !canChangeLayout || pending) return;
    try {
      setDraft(placeFloorPointInCell(geometryDocument, pointId, room.id, cell));
      setCheckedIds(new Set());
      setSelectedId(pointId);
      setTrayId("");
      setFeedback(null);
    } catch (error) {
      setFeedback({ error: true, message: (error as Error).message });
    }
  }
  function holdPoint(pointId: string) {
    if (!canChangeLayout || pending) return;
    setDraft(holdFloorPoint(document, pointId));
    clearSelection();
    setTrayId(pointId);
  }

  function addRoom() {
    if (layoutLock || pending) return;
    let number = document.rooms.length + 1;
    while ([...document.rooms,...saved.document.rooms].some(r => r.name === `룸 ${number}`)) number++;
    const next = { id: crypto.randomUUID(), name: `룸 ${number}`, aspectRatio: FLOOR_PLAN_DISPLAY_ASPECT_RATIO, ...(requireEdit ? { gridSize: FLOOR_GRID.initial } : {}) };
    setRoomAddPending(true);
    // Rooms are saved independently; never commit the current layout/registration draft.
    startTransition(async () => {
      try {
        const result = await onSave(saved.revision, { ...saved.document, rooms: [...saved.document.rooms, next] });
        if (result.status === "error") { setFeedback({ error: true, message: result.message }); return; }
        setSaved({ available: true, revision: result.revision, document: result.document });
        const savedRoom = result.document.rooms.find(room => room.id === next.id);
        if (!savedRoom) { setFeedback({error:true,message:"룸 저장 결과를 확인하지 못했어요. 새로고침 후 확인해 주세요."}); return; }
        setDraft(previous => mergeSavedFloorRoom(previous, savedRoom));
        setRoomId(next.id); setFocusRoomNameId(next.id); setSelectedId(""); setRemoveRoom(false);
        setFeedback({ error: false, message: "룸을 추가했어요." });
      } catch { setFeedback({ error: true, message: "룸을 추가하지 못했어요. 연결 상태를 확인한 뒤 다시 시도해 주세요." }); } finally { setRoomAddPending(false); }
    });
  }
  function save() {
    if (layoutLock) return;
    let normalized: FloorDocument;
    try { normalized = normalizeFloorDocument(readableFloorDocument(document)); } catch (error) { setFeedback({ error: true, message: (error as Error).message }); return; }
    startTransition(async () => {
      try {
        const result = await (onSaveEdits??onSave)(saved.revision, normalized);
        if (result.status === "error") { if(removeRoom)setRemoveError(result.message); setFeedback({ error: true, message: result.message }); return; }
        setDraft(result.document); setSaved({ available: true, revision: result.revision, document: result.document }); setFeedback({ error: false, message: "배치도를 저장했어요." });
      } catch { if(removeRoom)setRemoveError("배치 변경을 저장하지 못했어요. 다시 시도해 주세요."); setFeedback({ error: true, message: "배치도를 저장하지 못했어요. 연결 상태를 확인한 뒤 다시 시도해 주세요." }); }
    });
  }
  async function renameRoom(id: string, name: string, emoji?: string): Promise<InlineNameResult> {
    const target = document.rooms.find(item => item.id === id);
    if (layoutLock) return { status: "error", message: layoutLock };
    if (!target || pending) return { status: "error", message: "룸 정보를 확인한 뒤 다시 시도해 주세요." };
    let candidate: FloorDocument;
    try {
      normalizeFloorDocument({ ...document, rooms: document.rooms.map(item => item.id === id ? { ...item, name, ...(emoji!==undefined?{emoji}:{}) } : item) });
      candidate = renameSavedFloorRoom(retainRegisteredFloorPoints(saved.document, points), target, name, emoji);
    } catch (error) { return { status: "error", message: (error as Error).message }; }
    setRenamePending(true);
    try {
      const result = await onSave(saved.revision, candidate);
      if (result.status === "error") return result;
      const updated = result.document.rooms.find(item => item.id === id)!;
      setSaved({ available: true, revision: result.revision, document: result.document });
      setDraft(previous => ({ ...previous, rooms: previous.rooms.map(item => item.id === id ? { ...item, name: updated.name, emoji: updated.emoji, aspectRatio: updated.aspectRatio } : item) }));
      setFeedback({ error: false, message: "룸 이름을 저장했어요." });
      return { status: "success", value: updated.name };
    } finally { setRenamePending(false); }
  }
  function removeRoomWithPoints(mode:FloorRoomRemoval["mode"],targetRoomId?:string) {
    if(!room||pending)return;
    const request={roomId:room.id,mode,targetRoomId,pointIds:roomPoints.map(point=>point.id)};
    if(!saved.document.rooms.some(item=>item.id===room.id)) {
      setDraft(previous=>resolveFloorRoomRemoval(previous,request,points.map(point=>point.id)));setRemoveRoom(false);setSelectedId("");return;
    }
    if(dirty)return;
    setRemoveError(null);
    startTransition(async()=>{
      try {
        if(!onRemoveRoom) {setRemoveError("룸 정리 기능을 사용할 수 없어요. 새로고침해 주세요.");return;}
        const result=await onRemoveRoom(saved.revision,request);
        if(result.status==="error"){setRemoveError(result.message);return;}
        setSaved({available:true,revision:result.revision,document:result.document});setDraft(result.document);setRoomId(result.document.rooms[0]?.id??"");setSelectedId("");setRemoveRoom(false);setFeedback({error:false,message:result.message??"룸을 정리했어요."});
      } catch {setRemoveError("룸을 정리하지 못했어요. 새로고침 후 상태를 확인해 주세요.");}
    });
  }
  const roomAction=<RoomRemovalDialog open={removeRoom} onOpenChange={open=>{setRemoveError(null);setRemoveRoom(open);}} room={room} rooms={document.rooms} points={roomPoints} pending={pending} disabled={pending||Boolean(layoutLock)||!room||!initial.available||Boolean(room.gridSize && roomPoints.length)} dirty={dirty&&saved.document.rooms.some(item=>item.id===room?.id)} saved={saved.document.rooms.some(item=>item.id===room?.id)} error={removeError} onSave={save} onRemove={removeRoomWithPoints} returnFocusRef={roomAddRef} trigger={requireEdit ? <button type="button" className="am-tb-btn" data-tone="danger"><Trash2 aria-hidden="true" />룸 삭제</button> : undefined}/>;
  const hasSpace=Boolean(room&&document.placements.length<200&&canPlaceFloorPoint(document,room.id));
  const canRegister = !layoutLock && initial.available && hasSpace && Boolean(room && saved.document.rooms.some(savedRoom => savedRoom.id === room.id));
  const registrationContent = registration?.({ canRegister, roomId: room?.id ?? "", pending, blockedReason: layoutLock ?? (!hasSpace&&room ? "룸에 빈 배치 공간이 부족해요. 다른 룸을 선택해 주세요." : !initial.available ? "룸 정보를 확인할 수 없어 등록할 수 없어요. 새로고침 후 다시 확인해 주세요." : document.rooms.length ? "룸을 먼저 저장하면 테이블·키오스크를 만들 수 있어요." : "룸을 먼저 추가하면 테이블·키오스크를 만들 수 있어요.") });
  const checkedPoints = checked.map(point => point.pointId);
  function archiveCheckedPoints() {
    if (!archiveSelection || !onArchivePoints || layoutLock) return;
    setArchiveError("");
    startTransition(async () => {
      try {
        const result = await onArchivePoints(archiveSelection);
        if (result.status === "error") { setArchiveError(result.message); return; }
        setArchiveSelection(undefined);
        setDraft(previous => retainRegisteredFloorPoints(previous, points.filter(point => !archiveSelection.includes(point.id))));
        clearSelection();
        setFeedback({ error: false, message: result.message });
      } catch {
        setArchiveError("보관 결과를 확인하지 못했어요. 새로고침 후 다시 확인해 주세요.");
      }
    });
  }

  function resetLayout() {
    setDraft(saved.document);
    onDiscardEdits?.();
    clearSelection();
    setRemoveRoom(false);
  }

  const roomForm = room ? <RoomNameForm room={room} rooms={document.rooms} pending={pending || Boolean(layoutLock)} saving={renamePending} focusRoomId={focusRoomNameId} onSave={renameRoom} deleteAction={roomAction}/> : null;
  // Renewal B (OpsSubB frame 11): 선택한 룸 and 등록 rows in one gray panel above the floor-plan card.
  const renameDialog = room ? <AmDialog open={renameOpen} onOpenChange={setRenameOpen} surface="ops" size="sm" title="룸 이름 바꾸기" subtitle={room.name || "이름 없는 룸"} busy={renamePending}>
    <RoomNameForm alwaysEditing onDone={() => setRenameOpen(false)} room={room} rooms={document.rooms} pending={pending || Boolean(layoutLock)} saving={renamePending} onSave={renameRoom} deleteAction={null}/>
  </AmDialog> : null;

  // Renewal C step 3 (OpsSubC2 06): 가로 and 세로 cell counts per room, set separately.
  const grid = floorRoomGrid(room);
  const axisControl = (axis: keyof FloorGrid, label: string) => {
    if (!grid) return null;
    const value = grid[axis], smaller = { ...grid, [axis]: value - 1 }, larger = { ...grid, [axis]: value + 1 };
    return <span className="am-tb-axis" role="group" aria-label={`${label} 칸 수`}>
      <span aria-hidden="true">{label}</span>
      <span className="am-tb-step">
      <button type="button" aria-label={`${label} 칸 줄이기`}
        disabled={!editing || pending || value <= FLOOR_GRID.min || roomPlacements.length > smaller.columns * smaller.rows}
        onClick={() => resizeGrid(smaller)}><Minus aria-hidden="true" /></button>
      <output aria-live="polite">{value}칸</output>
      <button type="button" aria-label={`${label} 칸 늘리기`}
        disabled={!editing || pending || value >= FLOOR_GRID.max}
        onClick={() => resizeGrid(larger)}><Plus aria-hidden="true" /></button>
      </span>
    </span>;
  };
  const gridControls = !mobile && grid ? <>{axisControl("columns", "가로")}{axisControl("rows", "세로")}</> : null;

  const selectionButtons = <>
    <button type="button" className="am-ops-sbtn" disabled={pending || Boolean(layoutLock) || !roomPlacements.length || checked.length === roomPlacements.length}
      onClick={() => { setSelectedId(""); setCheckedIds(new Set(roomPlacements.map(point => point.pointId))); }}>전체 선택</button>
    <button type="button" className="am-ops-sbtn" disabled={pending || !selectedForMove.length}
      onClick={clearSelection}>선택 해제</button>
    {onArchivePoints && <button type="button" className="am-ops-sbtn" disabled={!canChangeLayout || pending || !checked.length || canArchivePoints?.(checkedPoints) === false}
      onClick={() => { setArchiveError(""); setArchiveSelection(checkedPoints); }}>보관</button>}
  </>;

  // 다른 룸으로 옮기기 acts on what is picked, so it lives in the 고른 것 box (2026-12-14, user: 저장은 오른쪽 칸에 자연스럽게).
  const moveButton = otherRooms.length ? <button type="button" className="am-ops-sbtn" disabled={pending || !canChangeLayout || !selectedForMove.length}
    onClick={() => { setMoveError(""); setTargetRoomId(""); setMoveDialogOpen(true); }}>다른 룸으로 옮기기</button> : null;
  const pointActions = selectedPoint ? <>
    {renderSelectedActions?.(selectedPoint, pending || !canChangeLayout)}
  </> : null;

  const pointEditor = selectedPoint
    ? renderSelectedEditor?.(selectedPoint, pending || !canChangeLayout, null)
    : null;
  const pointSettings = selectedPoint && renderSelectedPoint ? renderSelectedPoint(selectedPoint, pending) : null;
  const savedState = pending ? "저장 중이에요" : dirty ? "저장하지 않은 변경이 있어요" : "모두 저장했어요";
  // 배치도 저장 is a white box at the bottom of the right column, always there (2026-12-14, user: "오른쪽에 일반적으로 늘
  // 보여지게", "검은띠 형태로 보여줄 필요도 없을 거같고"). Below 1280px it floats at the bottom of the window; phones show
  // it only while something is unsaved, because positions cannot be dragged there.
  const saveBox = <section className="am-ops-floor-savebox am-tb-save" aria-label="배치도 저장" data-dirty={dirty || pending || undefined}>
    <p role="status">{dirty && !pending ? <i aria-hidden="true" /> : null}{savedState}</p>
    <div className="am-ops-floor-savebox-tools">
      <button type="button" className="am-btn" disabled={pending || !dirty} onClick={resetLayout}>수정 취소</button>
      <button type="button" className="am-btn am-btn-primary" onClick={save} disabled={pending || !dirty || Boolean(layoutLock)}>{pending ? "저장 중" : "배치도 저장"}</button>
    </div>
  </section>;
  // 테이블 배치 editorial (2026-12-17, canvas TablesE; user: "만들기"): one white column. A picked table shows only its own
  // settings (name → 손님 휴대폰 (QR) → 공용 태블릿 → 옮기기 · 보관 · 삭제) with ✕ to go back; nothing picked shows 새로 등록,
  // 아직 배치 안 한 것, 여러 개 한꺼번에 and 보관한 테이블. 배치도 저장 stays at the bottom. Same actions as before.
  const sidePanel = <aside className="am-ops-floor-side am-tb-side" aria-label="테이블·키오스크 설정">
    <div className="am-tb-side-in">
    {selectedPoint ? <section className="am-tb-sel" aria-label={`${selectedPoint.label} 설정`}>
      <header className="am-tb-sel-head">
        <h3>{selectedPoint.label}</h3>
        {selectedPoint.kind === "kiosk" ? <small>키오스크</small> : null}
        <span className="am-tb-state" data-on={selectedPoint.status === "active" || undefined}>{selectedPoint.status === "active" ? "사용 중" : "꺼짐"}</span>
        <button type="button" className="am-tb-close" aria-label="고른 것 닫기" title="닫기 (Esc)" onClick={clearSelection}><X aria-hidden="true" /></button>
      </header>
      {pointEditor ? <div className="am-tb-sec">{pointEditor}</div> : null}
      {pointSettings ? <div className="am-tb-groups">{pointSettings}</div> : null}
      {moveButton || pointActions ? <div className="am-tb-sec am-tb-links">{moveButton}{pointActions}<small>주문 이력은 남아요</small></div> : null}
    </section> : <>
      <section className="am-tb-sec" aria-label="새로 등록" data-add-target={addHere ? "" : undefined}>
        <h3 className="am-tb-title">새로 등록</h3>
        {addHere ? <p className="am-tb-addhere" role="status">
          <span>{addHere.row + 1}행 {addHere.column + 1}열에 놓여요</span>
          <button type="button" onClick={() => setAddCell(null)}>취소</button>
        </p> : null}
        <div ref={registrationToolbarRef} tabIndex={-1} className="am-floor-regpanel" role="group" aria-label="테이블·키오스크 등록 도구">
          <div className="am-floor-regstack">{registrationContent}</div>
        </div>
      </section>
      {room ? <section className="am-tb-sec" role="group" aria-label="아직 배치 안 한 것">
        <h4 className="am-tb-sub">아직 배치 안 한 것{tray.length ? <small>{mobile ? "누르면 빈칸에 놓여요" : "빈칸으로 끌어 놓기"}</small> : null}</h4>
        {tray.length ? <ul className="am-tb-tray">
          {tray.map(point => <li key={point.id}>
            <button type="button" className="am-tb-chip" draggable={editing} aria-pressed={mobile ? undefined : chosenTray?.id === point.id}
              disabled={pending || !canChangeLayout || (mobile && !openCells.length)}
              onDragStart={event => { event.dataTransfer.setData("text/plain", point.id); event.dataTransfer.effectAllowed = "move"; setTrayId(point.id); }}
              onDragEnd={() => setDropCell("")}
              onClick={() => {
                if (!mobile) { setAddCell(null); setTrayId(current => current === point.id ? "" : point.id); return; }
                const cell = openCells[0];
                if (cell) placeInCell(point.id, cell);
              }}>
              <GripVerticalIcon aria-hidden="true" />{point.kind === "kiosk" ? <span className="sr-only">키오스크 · </span> : null}{point.label}
            </button>
          </li>)}
        </ul> : <p className="am-tb-note">모두 배치했어요. 배치도의 ✕를 누르면 여기로 빠져요.</p>}
      </section> : null}
      <section className="am-tb-sec" aria-label="여러 개 한꺼번에">
        <h4 className="am-tb-sub">{checked.length ? `${checked.length}개 선택` : "여러 개 한꺼번에"}</h4>
        <div className="am-tb-links">{selectionButtons}{checked.length ? moveButton : null}</div>
      </section>
      {sideFooter}
    </>}
    </div>
    {saveBox}
  </aside>;
  if (!initial.available) return <div className="am am-ops-dlg">{roomForm}{registrationContent}<AmNotice tone="warning" role="status">{initial.unavailableMessage ?? "배치도를 불러오지 못했어요. 새로고침 후 다시 확인해 주세요."}</AmNotice></div>;
  return <>
    <ActionFeedbackToast message={feedback?.error === false ? feedback.message : undefined} eventKey={feedback} />
    <AmRoomTabs label="매장 공간" rooms={document.rooms.map(item => ({ ...item, count: document.placements.filter(place => place.roomId === item.id).length }))} value={room?.id ?? ""} disabled={pending} busyRoomId={renamePending ? room?.id : undefined}
      onValueChange={value => { setRoomId(value); setTargetRoomId(""); setTrayId(""); clearSelection(); setRemoveRoom(false); }}
      after={<>
        <button ref={roomAddRef} type="button" className="am-tb-ibtn" onClick={addRoom} disabled={pending || Boolean(layoutLock) || document.rooms.length >= 30} aria-busy={roomAddPending} aria-label={roomAddPending ? "룸 추가 중" : "룸 추가"} title="룸 추가">{roomAddPending ? <LoadingSpinner /> : <Plus aria-hidden="true" />}</button>
        {room ? <span className="am-tb-vr" aria-hidden="true" /> : null}
        {room ? <button type="button" className="am-tb-btn" disabled={pending || Boolean(layoutLock)} onClick={() => setRenameOpen(true)}><Pencil aria-hidden="true" />이름 바꾸기</button> : null}
        {room ? roomAction : null}
      </>}
      trailing={room && !mobile ? <span className="am-tb-trail" title="한 룸에 30개 안쪽을 추천해요">
        {gridControls}
        <button type="button" className="am-tb-ibtn" disabled={pending || !dirty} onClick={resetLayout} aria-label="되돌리기" title="마지막으로 저장한 배치로 되돌리기"><RotateCcw aria-hidden="true" /></button>
      </span> : undefined}>
    <div className="am-ops-floor-wrap">
    {/* Always say why the board is locked (2026-12-13, user: "비활성화할거면 안내라도"); it used to hide behind registration. */}
    {layoutLock && <p className="am-ops-lockband" role="status"><Lock aria-hidden="true" />{layoutLock}</p>}
    {renameDialog}<AmOpsTitlebarTools>
      {room ? <span className="am-tb-meta">{room.name || "이름 없는 룸"} · {mobile || !grid ? `${roomPlacements.length}개 배치` : `${grid.columns * grid.rows}칸 중 ${roomPlacements.length}개 배치`}</span> : null}
      <AmOpsSpacer />
      {titleTools}
      {!mobile ? <AmOpsWideToggle /> : null}
    </AmOpsTitlebarTools>
    <div className="am-ops-floor-body">
    <FloorPlanWorkspace roomManagement tools={<FloorPlanDesktopNotice returnFocusRef={registrationToolbarRef} />} footer={<><p id={helpId} className="sr-only" role="status">{selectedPoint ? `${selectedPoint.label} 선택됨 · ${mobile ? "모바일에서는 위치를 편집할 수 없어요." : "끌거나 방향키로 다른 빈칸에 옮길 수 있어요. ✕를 누르면 아직 배치 안 한 것으로 빠져요."}` : "테이블·키오스크를 고르거나 빈칸을 눌러 배치해 주세요."}</p></>}>
      {!room ? <div className="am-floor-empty"><LayoutGrid aria-hidden="true" /><h3>배치할 공간을 만들어 주세요</h3><p>‘룸 추가’로 공간을 만들면 등록된 테이블·키오스크의 영역을 배치할 수 있어요.</p></div> : <FloorPlanViewport name={room.name} fit={Boolean(grid)}><FloorPlanCanvas ref={boardRef} data-mobile-cards="true" name={room.name} grid={floorRoomGrid(room)} editing={editing} onPointerDown={event => { if (event.target === event.currentTarget) clearSelection(); }} aria-describedby={helpId} onPointerMove={move} onPointerUp={e => end(e)} onPointerCancel={e => end(e, true)} onLostPointerCapture={e => end(e, true)} onKeyDown={event => { if (event.key !== "Escape") return; const g = gesture.current; if (!g) return; setDraft(g.before); gesture.current = null; if (boardRef.current?.hasPointerCapture(g.pointerId)) boardRef.current.releasePointerCapture(g.pointerId); }}>
        {/* Locked boards still show the empty places of the grid as faint dashed slots (2026-12-15). */}
        {!editing && grid ? openCells.map(cell => {
          const rect = floorCellRect(grid, cell.column, cell.row);
          return <div key={`${cell.column}:${cell.row}`} className="am-ops-floor-cell" data-static="" aria-hidden="true"
            style={{ left: `${rect.x}%`, top: `${rect.y}%`, width: `${rect.width}%`, height: `${rect.height}%` }} />;
        }) : null}
        {editing && grid ? openCells.map(cell => {
          const key = `${cell.column}:${cell.row}`, rect = floorCellRect(grid, cell.column, cell.row);
          const where = `${cell.row + 1}행 ${cell.column + 1}열`;
          const adding = addHere?.column === cell.column && addHere.row === cell.row;
          const word = draggingId ? "여기로 옮기기" : cellTarget ? "여기에 놓기" : "추가";
          return <button key={key} type="button" className="am-ops-floor-cell" data-drop={dropCell === key || undefined} data-add={adding || undefined} data-mode={draggingId || cellTarget ? "place" : "add"}
            style={{ left: `${rect.x}%`, top: `${rect.y}%`, width: `${rect.width}%`, height: `${rect.height}%` }}
            disabled={pending || (!cellTarget && !canRegister)} aria-pressed={cellTarget ? undefined : adding}
            aria-label={cellTarget ? `${cellTarget.label}을(를) ${where}에 놓기` : `${where}에 새 테이블·키오스크 추가`}
            title={cellTarget ? `${cellTarget.label} ${word}` : canRegister ? "새로 등록해서 이 칸에 놓기" : "지금은 새로 등록할 수 없어요"}
            onPointerDown={event => event.stopPropagation()}
            onClick={() => { if (cellTarget) placeInCell(cellTarget.id, cell); else if (room) startAdd({ roomId: room.id, ...cell }); }}
            onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; setDropCell(key); }}
            onDragLeave={() => setDropCell(current => current === key ? "" : current)}
            onDrop={event => { event.preventDefault(); setDropCell(""); const id = event.dataTransfer.getData("text/plain"); if (tray.some(point => point.id === id)) placeInCell(id, cell); }}>
            {/* + only for 추가; placing or moving into the cell uses an arrow (2026-12-14, user: "플러스는 추가 같아서"). */}
            {draggingId || cellTarget ? <ArrowTurnRightDown aria-hidden="true" /> : <Plus aria-hidden="true" />}<span>{word}</span>
          </button>;
        }) : null}
        {roomPlacements.map(p => {
          const point = visiblePoints.find(point => point.id === p.pointId)!;
          return <FloorPlanObject key={p.pointId} rect={p} label={point.label} typeLabel={point.kind === "kiosk" ? "키오스크" : "테이블"} labelRole="item-title" summary={pointMeta?.(point)} pointKind={point.kind ?? "table"}
            checked={checkedIds.has(p.pointId)}
            selectionControl={<Checkbox shape="circle" showUncheckedMark aria-label={`${point.label} 선택`} checked={checkedIds.has(p.pointId)}
              disabled={pending} onCheckedChange={checked => {
                setSelectedId("");
                setCheckedIds(previous => {
                  const next = new Set(previous);
                  if (checked) next.add(p.pointId);
                  else next.delete(p.pointId);
                  return next;
                });
              }} />}
            selected={selected?.pointId === p.pointId} actions={editing && selected?.pointId === p.pointId ? <button type="button" className="am-ops-floor-x" disabled={pending} aria-label={`${point.label} 배치에서 빼기`} title="배치에서 빼기 · 아직 배치 안 한 것으로 가요" onClick={() => holdPoint(p.pointId)}><X aria-hidden="true" /></button> : undefined} aria-describedby={helpId} onClick={() => { if (!editing) selectPoint(p.pointId); }} onPointerDown={e => begin(e, p)} onKeyDown={e => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectPoint(p.pointId); }
            if (!editing || pending || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
            e.preventDefault(); setSelectedId(p.pointId); const step = e.shiftKey ? 32 : 8, keyGrid = floorRoomGrid(room), stepX=keyGrid ? 100/keyGrid.columns : step/FLOOR_GEOMETRY.width*100, stepY=keyGrid ? 100/keyGrid.rows : step/FLOOR_GEOMETRY.height*100;
            if(!changePlacement(p.pointId, { ...p, x: p.x + (e.key === "ArrowRight" ? stepX : e.key === "ArrowLeft" ? -stepX : 0), y: p.y + (e.key === "ArrowDown" ? stepY : e.key === "ArrowUp" ? -stepY : 0) })) {
              const at = keyGrid ? floorGridCell(keyGrid, p) : null;
              const next = at ? { column: at.column + (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0), row: at.row + (e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0) } : null;
              if (!next || !swapWith(p.pointId, next)) setFeedback({error:true,message:"다른 영역과 겹칠 수 없어요."});
            }
          }} />;
        })}
      </FloorPlanCanvas></FloorPlanViewport>}
    </FloorPlanWorkspace>
    {sidePanel}
    </div>
    <AmDialog open={moveDialogOpen} onOpenChange={setMoveDialogOpen} size="sm" surface="ops" title="선택한 항목을 이동할까요?"
      subtitle={<>{selectedForMove.map(id => points.find(point => point.id === id)?.label).filter(Boolean).join(", ")}</>}
      footer={<>
        <AmButton onClick={() => setMoveDialogOpen(false)}>취소</AmButton>
        <AmButton variant="primary" disabled={pending || !canChangeLayout || !targetRoom || !targetRoomId}
          onClick={() => { if (targetRoom) moveSelection(targetRoom.id); }}>이동</AmButton>
      </>}>
      <div className="am-ops-dlg">
        <AmField htmlFor={`${transferId}-dialog`} label="옮길 룸">
          <AmSelect id={`${transferId}-dialog`} value={targetRoomId} onChange={event => { setTargetRoomId(event.target.value); setMoveError(""); }}>
            <option value="">룸을 고르세요</option>
            {otherRooms.map(r => <option key={r.id} value={r.id}>{r.name || "이름 없는 룸"}</option>)}
          </AmSelect>
        </AmField>
        {moveError && <AmNotice tone="error" role="alert">{moveError}</AmNotice>}
      </div>
    </AmDialog>
    <AmDialog open={Boolean(archiveSelection)} onOpenChange={open => { if (!open) setArchiveSelection(undefined); }} busy={pending} size="sm" surface="ops"
      title={`선택한 ${archiveSelection?.length ?? 0}개 항목을 보관할까요?`} subtitle="운영 목록에서는 빠지며, 기존 주문·호출 기록은 유지돼요."
      footer={<>
        <AmButton disabled={pending} onClick={() => setArchiveSelection(undefined)}>취소</AmButton>
        <AmButton variant="primary" disabled={pending || Boolean(layoutLock)} onClick={archiveCheckedPoints}>보관하기</AmButton>
      </>}>
      {archiveError ? <AmNotice tone="error" role="alert">{archiveError}</AmNotice> : null}
    </AmDialog>
    <div className="am-ops-dlg">
      {feedback?.error ? <AmNotice tone="error" role="alert">{feedback.message}</AmNotice> : null}
      {pending ? <LoadingState inline label={roomAddPending ? "룸을 추가하고 있어요." : renamePending ? "룸 이름을 저장하고 있어요." : "배치도를 저장하고 있어요."} /> : null}
    </div>
    </div>
    </AmRoomTabs>
  </>;
}
