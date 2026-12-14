import {isFloorRoomIcon} from "./floor-room-icons";
import type { OrderPointKind } from "./order-point-policy";

export class FloorPlanError extends Error {}
/** Logical pixels at 100%: one fixed rectangle for every kind and every amount of content. */
export const FLOOR_GEOMETRY = {width:6144,height:3456,objectWidth:280,objectHeight:256,gap:8} as const;
const percentUp=(pixels:number,total:number)=>Math.ceil(pixels/total*10000)/100;
export const FLOOR_RECT_SIZE={width:percentUp(FLOOR_GEOMETRY.objectWidth,FLOOR_GEOMETRY.width),height:percentUp(FLOOR_GEOMETRY.objectHeight,FLOOR_GEOMETRY.height)};
// Read compatibility only: version 2 previously allowed larger rectangles.
const legacyLimits={minWidth:4.56,minHeight:7.41,maxWidth:9.11,maxHeight:14.81};
export function floorRectsOverlap(a:Pick<FloorPlacement,"x"|"y"|"width"|"height">,b:Pick<FloorPlacement,"x"|"y"|"width"|"height">){return a.x < b.x+b.width-.005 && a.x+a.width > b.x+.005 && a.y < b.y+b.height-.005 && a.y+a.height > b.y+.005;}


// 2026-12-13: the switch is the top bar's 주문 받기 (was "주문 설정 › 주문 접수", which does not exist any more).
export const FLOOR_RECEPTION_LOCK = "주문을 받는 중이라 배치를 바꿀 수 없어요. 위쪽 막대의 '주문 받기'를 끄면 테이블 등록·배치·룸을 바꿀 수 있어요.";
export const FLOOR_GRID = { min: 1, initial: 5, max: 10 } as const;
const FLOOR_POINT_LIMIT = 200;
const LEGACY_GRID_LIMIT = Math.ceil(Math.sqrt(FLOOR_POINT_LIMIT));

/** `gridSize` = columns; `gridRows` = rows (renewal C step 3, 2026-12-07). A room saved before keeps gridSize × gridSize. */
export type FloorRoom = { id: string; name: string; emoji?: string; aspectRatio: number; gridSize?: number; gridRows?: number };
export type FloorGrid = { columns: number; rows: number };
/** The room's grid, or undefined for an old free layout. */
export function floorRoomGrid(room: Pick<FloorRoom, "gridSize" | "gridRows"> | undefined): FloorGrid | undefined {
  return room?.gridSize ? { columns: room.gridSize, rows: room.gridRows ?? room.gridSize } : undefined;
}
/** One cell is 160 × 140 (OpsSubC2 06), so a room's canvas keeps that shape for any column/row count. */
export const FLOOR_CELL_ASPECT = 160 / 140;
/** Order view cell sizes (renewal C step 3-3): 자세히 160×140, 간단히 120×88 px at the smallest; wider screens grow them. */
export const FLOOR_ORDER_DENSITY = {
  detail: { minWidthRem: 10, aspect: 160 / 140 },
  compact: { minWidthRem: 7.5, aspect: 120 / 88 },
} as const;
export type FloorOrderDensity = keyof typeof FLOOR_ORDER_DENSITY;

export function floorGridAspectRatio(grid: FloorGrid, cellAspect: number = FLOOR_CELL_ASPECT) { return grid.columns / grid.rows * cellAspect; }
export type FloorPlacement = { pointId: string; roomId: string; x: number; y: number; width: number; height: number };
/** `held` = the owner took it out of its cell on purpose (renewal C step 3-2): it waits in 아직 배치 안 한 것 instead of being auto-placed. */
export type FloorMembership = { pointId: string; roomId: string; held?: true };
export type FloorDocument = { layoutVersion?: 2 | 3; rooms: FloorRoom[]; placements: FloorPlacement[]; memberships?: FloorMembership[] };
export type FloorRoomRemoval = { roomId: string; mode: "move" | "archive"; targetRoomId?: string; pointIds: readonly string[] };
export type FloorRoomRemovalResult = FloorSaveResult & { message?: string };
export type FloorPlanSnapshot = { available: boolean; unavailableMessage?: string; revision: number; document: FloorDocument };
export type FloorPoint = { id: string; label: string; kind?: OrderPointKind; status: string };
export type FloorSaveResult = { status: "success"; revision: number; document: FloorDocument } | { status: "error"; message: string };
export const emptyFloorDocument = (): FloorDocument => ({ rooms: [], placements: [] });
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const record = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new FloorPlanError("배치도 형식을 확인해 주세요.");
  return value as Record<string, unknown>;
};
const id = (value: unknown) => {
  if (typeof value !== "string" || !uuid.test(value)) throw new FloorPlanError("룸과 테이블 정보를 확인해 주세요.");
  return value.toLowerCase();
};
const number = (value: unknown, min: number, max: number) => {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) throw new FloorPlanError("배치 위치와 크기가 허용 범위를 벗어났습니다.");
  return Math.round(value * 100) / 100;
};
function validGridSize(size: unknown): size is number {
  return typeof size === "number" && Number.isInteger(size) && size >= FLOOR_GRID.min && size <= LEGACY_GRID_LIMIT;
}

function gridAxis(coordinate: number, count: number) {
  return Math.max(0, Math.min(count - 1, Math.floor(coordinate * count / 100)));
}

function gridRect(grid: FloorGrid, column: number, row: number) {
  const stepX = 100 / grid.columns, stepY = 100 / grid.rows;
  const round = (value: number) => Math.round(value * 100) / 100;
  return { x: round((column + .04) * stepX), y: round((row + .04) * stepY), width: round(stepX * .92), height: round(stepY * .92) };
}

export function floorGridCell(grid: FloorGrid, rect: Pick<FloorPlacement, "x" | "y" | "width" | "height">) {
  return { column: gridAxis(rect.x + rect.width / 2, grid.columns), row: gridAxis(rect.y + rect.height / 2, grid.rows) };
}

export function snapFloorRect(rect: Pick<FloorPlacement, "x" | "y" | "width" | "height">, grid?: FloorGrid) {
  if (!grid) return constrainFloorRect(rect);
  const { column, row } = floorGridCell(grid, rect);
  return gridRect(grid, column, row);
}

/** The rect of one grid cell (column, row from 0), as every placement in a gridded room uses. */
export function floorCellRect(grid: FloorGrid, column: number, row: number) {
  return gridRect(grid, column, row);
}

/** Empty cells of a gridded room, in reading order (renewal C step 3-2: the 빈칸 buttons). */
export function openFloorCells(document: FloorDocument, roomId: string) {
  const grid = floorRoomGrid(document.rooms.find(room => room.id === roomId));
  if (!grid) return [];
  const used = new Set(document.placements.filter(placement => placement.roomId === roomId).map(placement => {
    const { column, row } = floorGridCell(grid, placement);
    return row * grid.columns + column;
  }));
  return Array.from({ length: grid.columns * grid.rows }, (_, index) => index).filter(index => !used.has(index))
    .map(index => ({ column: index % grid.columns, row: Math.floor(index / grid.columns) }));
}

/** Put one item into an empty cell of a gridded room (from the tray, or moved from another cell); the cell must be free. */
export function placeFloorPointInCell(document: FloorDocument, pointId: string, roomId: string, cell: { column: number; row: number }): FloorDocument {
  const grid = floorRoomGrid(document.rooms.find(room => room.id === roomId));
  if (!grid || cell.column < 0 || cell.row < 0 || cell.column >= grid.columns || cell.row >= grid.rows) throw new FloorPlanError("놓을 칸을 확인해 주세요.");
  const others = document.placements.filter(placement => placement.pointId !== pointId);
  if (others.some(placement => placement.roomId === roomId && (({ column, row }) => column === cell.column && row === cell.row)(floorGridCell(grid, placement)))) {
    throw new FloorPlanError("이미 다른 테이블·키오스크가 있는 칸이에요. 빈칸에 놓아 주세요.");
  }
  if (others.length >= FLOOR_POINT_LIMIT) throw new FloorPlanError("배치도에는 200개까지 배치할 수 있습니다.");
  const placements = [...others, { pointId, roomId, ...gridRect(grid, cell.column, cell.row) }];
  return { ...document, placements, memberships: floorMemberships({ ...document, placements }) };
}

/**
 * Two placed items of the same gridded room trade cells (2026-12-14, user: "채워져 있는 테이블끼리는 서로 위치 체인지").
 * Each takes the other's cell; nothing else moves.
 */
export function swapFloorPoints(document: FloorDocument, firstId: string, secondId: string): FloorDocument {
  const first = document.placements.find(placement => placement.pointId === firstId);
  const second = document.placements.find(placement => placement.pointId === secondId);
  if (!first || !second || first.pointId === second.pointId || first.roomId !== second.roomId) throw new FloorPlanError("자리를 바꿀 테이블·키오스크를 확인해 주세요.");
  const grid = floorRoomGrid(document.rooms.find(room => room.id === first.roomId));
  if (!grid) throw new FloorPlanError("칸이 있는 룸에서만 자리를 바꿀 수 있어요.");
  const a = floorGridCell(grid, first), b = floorGridCell(grid, second);
  const placements = document.placements.map(placement => placement.pointId === first.pointId ? { ...placement, ...gridRect(grid, b.column, b.row) }
    : placement.pointId === second.pointId ? { ...placement, ...gridRect(grid, a.column, a.row) } : placement);
  return { ...document, placements };
}

/** The placed item in one cell of a gridded room, if any. */
export function floorPointInCell(document: FloorDocument, roomId: string, cell: { column: number; row: number }) {
  const grid = floorRoomGrid(document.rooms.find(room => room.id === roomId));
  if (!grid) return null;
  return document.placements.find(placement => placement.roomId === roomId && (({ column, row }) => column === cell.column && row === cell.row)(floorGridCell(grid, placement))) ?? null;
}

/** Items that belong to a room but have no cell yet (renewal C step 3-2: 아직 배치 안 한 것). */
export function unplacedFloorPointIds(document: FloorDocument, roomId: string) {
  const placed = new Set(document.placements.map(placement => placement.pointId));
  return floorMemberships(document).filter(member => member.held && member.roomId === roomId && !placed.has(member.pointId)).map(member => member.pointId);
}

function openGridRects(grid: FloorGrid, occupied: FloorPlacement[]) {
  const used = new Set(occupied.map(placement => {
    const { column, row } = floorGridCell(grid, placement);
    return row * grid.columns + column;
  }));
  return Array.from({ length: grid.columns * grid.rows }, (_, index) => index)
    .filter(index => !used.has(index))
    .map(index => gridRect(grid, index % grid.columns, Math.floor(index / grid.columns)));
}

/** Change one room's columns and rows; every placed item moves to its nearest free cell, or the change is refused. */
export function setFloorRoomGrid(document: FloorDocument, roomId: string, grid: FloorGrid): FloorDocument {
  const room = document.rooms.find(room => room.id === roomId);
  if (!room) throw new FloorPlanError("룸을 선택해 주세요.");
  const current = floorRoomGrid(room);
  const valid = (value: number, saved = 0) => validGridSize(value) && value <= Math.max(FLOOR_GRID.max, saved);
  if (!valid(grid.columns, current?.columns) || !valid(grid.rows, current?.rows)) throw new FloorPlanError("격자 크기를 확인해 주세요.");
  return layoutRoomGrid(document, room, grid);
}

function layoutRoomGrid(document: FloorDocument, room: FloorRoom, grid: FloorGrid): FloorDocument {
  const roomId = room.id;
  const current = floorRoomGrid(room);
  if (current?.columns === grid.columns && current.rows === grid.rows) return document;
  const occupied: FloorPlacement[] = [];
  const placements = readableFloorDocument(document).placements.map(placement => {
    if (placement.roomId !== roomId) return placement;
    const x = placement.x + placement.width / 2, y = placement.y + placement.height / 2;
    const nearest = openGridRects(grid, occupied).sort((left, right) =>
      Math.abs(left.x + left.width / 2 - x) + Math.abs(left.y + left.height / 2 - y)
      - Math.abs(right.x + right.width / 2 - x) - Math.abs(right.y + right.height / 2 - y))[0];
    if (!nearest) throw new FloorPlanError("현재 배치된 항목이 모두 들어가는 격자 크기를 선택해 주세요.");
    const moved = { ...placement, ...nearest };
    occupied.push(moved);
    return moved;
  });
  return { ...document, layoutVersion: 3, placements, rooms: document.rooms.map(item => item.id === roomId ? roomWithGrid(item, grid) : item) };
}

function roomWithGrid(room: FloorRoom, grid: FloorGrid): FloorRoom {
  const { gridRows: _rows, ...rest } = room;
  void _rows;
  return { ...rest, gridSize: grid.columns, ...(grid.rows !== grid.columns ? { gridRows: grid.rows } : {}) };
}

export function normalizeFloorDocument(input: unknown): FloorDocument {
  const value = record(input);
  if(value.layoutVersion!==undefined&&value.layoutVersion!==2&&value.layoutVersion!==3)throw new FloorPlanError("배치도 크기 규칙을 확인해 주세요.");
  const version:Pick<FloorDocument,"layoutVersion">=value.layoutVersion===2||value.layoutVersion===3?{layoutVersion:value.layoutVersion}:{};
  if (!Array.isArray(value.rooms) || !Array.isArray(value.placements) || value.rooms.length > 30 || value.placements.length > 200) throw new FloorPlanError("배치도는 룸 30개, 테이블·키오스크 합계 200개까지 저장할 수 있습니다.");
  const roomIds = new Set<string>(), names = new Set<string>(), pointIds = new Set<string>();
  const rooms = value.rooms.map(raw => {
    const room = record(raw), roomId = id(room.id);
    const name = typeof room.name === "string" ? room.name.trim() : "";
    if (!name || name.length > 40 || /[\u0000-\u001f\u007f]/.test(name) || roomIds.has(roomId) || names.has(name.toLocaleLowerCase("ko-KR"))) throw new FloorPlanError("룸 이름은 중복 없이 1~40자로 입력해 주세요.");
    if(room.emoji!==undefined&&!isFloorRoomIcon(room.emoji))throw new FloorPlanError("룸 이모지를 선택 목록에서 골라 주세요.");
    const gridSize = room.gridSize, gridRows = room.gridRows;
    if (gridSize !== undefined && !validGridSize(gridSize)) throw new FloorPlanError("격자 크기를 확인해 주세요.");
    if (gridRows !== undefined && (!gridSize || !validGridSize(gridRows))) throw new FloorPlanError("격자 크기를 확인해 주세요.");
    roomIds.add(roomId); names.add(name.toLocaleLowerCase("ko-KR"));
    return { id: roomId, name, ...(gridSize ? { gridSize } : {}), ...(gridSize && gridRows && gridRows !== gridSize ? { gridRows } : {}), ...(room.emoji?{emoji:room.emoji as string}:{}), aspectRatio: number(room.aspectRatio, 0.5, 2) };
  });
  const gridByRoom = new Map(rooms.map(room => [room.id, floorRoomGrid(room)]));
  const occupiedCells = new Map<string, Set<string>>();
  const placements = value.placements.map(raw => {
    const p = record(raw), pointId = id(p.pointId), roomId = id(p.roomId);
    const grid = gridByRoom.get(roomId);
    if (grid) {
      const rect = { x: number(p.x, 0, 100), y: number(p.y, 0, 100), width: number(p.width, 0, 100), height: number(p.height, 0, 100) };
      const expected = snapFloorRect(rect, grid);
      if (pointIds.has(pointId) || rect.x !== expected.x || rect.y !== expected.y || rect.width !== expected.width || rect.height !== expected.height) {
        throw new FloorPlanError("테이블·키오스크를 룸의 격자 칸 안에 배치해 주세요.");
      }
      const key = `${rect.x},${rect.y}`;
      const used = occupiedCells.get(roomId) ?? new Set<string>();
      if (used.has(key)) throw new FloorPlanError("한 칸에는 테이블·키오스크 한 개만 배치할 수 있습니다.");
      used.add(key);
      occupiedCells.set(roomId, used);
      pointIds.add(pointId);
      return { pointId, roomId, ...expected };
    }
    const bounded=value.layoutVersion!==undefined, fixed=value.layoutVersion===3;
    const x = number(p.x, 0, bounded?100:92), y = number(p.y, 0, bounded?100:92), width = number(p.width, fixed?FLOOR_RECT_SIZE.width:bounded?legacyLimits.minWidth:8, fixed?FLOOR_RECT_SIZE.width:bounded?legacyLimits.maxWidth:100), height = number(p.height, fixed?FLOOR_RECT_SIZE.height:bounded?legacyLimits.minHeight:8, fixed?FLOOR_RECT_SIZE.height:bounded?legacyLimits.maxHeight:100);
    if (!roomIds.has(roomId) || pointIds.has(pointId) || x + width > 100.01 || y + height > 100.01) throw new FloorPlanError("테이블은 한 곳에만 배치하고 룸 안에 들어오도록 조절해 주세요.");
    pointIds.add(pointId);
    return { pointId, roomId, x, y, width, height };
  });
  if(value.layoutVersion!==undefined)for(let i=0;i<placements.length;i++)for(let j=i+1;j<placements.length;j++)if(placements[i].roomId===placements[j].roomId&&floorRectsOverlap(placements[i],placements[j]))throw new FloorPlanError("테이블·키오스크 영역은 서로 겹칠 수 없습니다.");
  if (value.memberships === undefined) return { ...version, rooms, placements };
  if (!Array.isArray(value.memberships) || value.memberships.length > 200) throw new FloorPlanError("룸 소속 정보를 확인해 주세요.");
  const assigned = new Set<string>();
  const memberships = value.memberships.map(raw => {
    const member = record(raw), pointId = id(member.pointId), roomId = id(member.roomId);
    if (!roomIds.has(roomId) || assigned.has(pointId)) throw new FloorPlanError("항목은 존재하는 룸 한 곳에만 소속될 수 있습니다.");
    assigned.add(pointId); return member.held === true ? {pointId, roomId, held: true as const} : {pointId, roomId};
  });
  return { ...version, rooms, placements, memberships: floorMemberships({rooms, placements, memberships}) };
}
export function retainRegisteredFloorPoints(document: FloorDocument, points: Pick<FloorPoint, "id">[]): FloorDocument {
  const ids = new Set(points.map(p => p.id));
  return { ...document, placements: document.placements.filter(p => ids.has(p.pointId)), ...(document.memberships ? {memberships: document.memberships.filter(p => ids.has(p.pointId))} : {}) };
}
export function constrainFloorRect(rect: Pick<FloorPlacement, "x" | "y" | "width" | "height">) {
  const {width,height}=FLOOR_RECT_SIZE;
  return { x: Math.min(100 - width, Math.max(0, rect.x)), y: Math.min(100 - height, Math.max(0, rect.y)), width, height };
}

export const FLOOR_PLAN_DISPLAY_ASPECT_RATIO = 16 / 9;

function freeFloorRect(occupied:FloorPlacement[],rect:Pick<FloorPlacement,"x"|"y"|"width"|"height">){
  const candidate=constrainFloorRect(rect);
  if(!occupied.some(item=>floorRectsOverlap(candidate,item)))return candidate;
  const gapX=FLOOR_GEOMETRY.gap/FLOOR_GEOMETRY.width*100,gapY=FLOOR_GEOMETRY.gap/FLOOR_GEOMETRY.height*100;
  const xs=[...new Set([0,...occupied.map(item=>Math.round((item.x+item.width+gapX)*100)/100)])],ys=[...new Set([0,...occupied.map(item=>Math.round((item.y+item.height+gapY)*100)/100)])];
  const candidates=ys.flatMap(y=>xs.map(x=>({...candidate,x:Math.round(x*100)/100,y:Math.round(y*100)/100}))).filter(p=>p.x+p.width<=100&&p.y+p.height<=100);
  candidates.sort((a,b)=>Math.abs(a.x-candidate.x)+Math.abs(a.y-candidate.y)-Math.abs(b.x-candidate.x)-Math.abs(b.y-candidate.y)||a.y-b.y||a.x-b.x);
  return candidates.find(p=>!occupied.some(item=>floorRectsOverlap(p,item)));
}
/** Read projection only: never writes a legacy layout or creates an unsaved change on opening. */
export function readableFloorDocument(document:FloorDocument):FloorDocument{
  if(document.layoutVersion===3)return document;
  const placements:FloorPlacement[]=[];
  for(const room of document.rooms){
    const original=document.placements.filter(p=>p.roomId===room.id),roomPlacements:FloorPlacement[]=[];
    if (room.gridSize) { placements.push(...original); continue; }
    let fits=true;
    for(const p of original){
      const position=document.layoutVersion===2?p:{...p,x:p.x*1280/FLOOR_GEOMETRY.width,y:p.y*(1280/room.aspectRatio)/FLOOR_GEOMETRY.height};
      const rect=freeFloorRect(roomPlacements,position);
      if(!rect){fits=false;break;}
      roomPlacements.push({...p,...rect});
    }
    // Dense legacy rooms retain every ID, using the same fixed size in rows.
    if(!fits){roomPlacements.length=0;for(const p of original){const rect=freeFloorRect(roomPlacements,{x:0,y:0,...FLOOR_RECT_SIZE});if(!rect)throw new FloorPlanError("배치 공간을 확인해 주세요.");roomPlacements.push({...p,...rect});}}
    placements.push(...roomPlacements);
  }
  return {...document,layoutVersion:3,placements};
}
/** Show existing registrations on the grid without writing position or room changes on read. */
export function gridFloorDocument(document: FloorDocument, points: Pick<FloorPoint, "id">[]): FloorDocument {
  const firstRoom = document.rooms[0];
  if (!firstRoom) return document;

  const registrations = retainRegisteredFloorPoints(document, points);
  const roomByPoint = new Map(floorMemberships(registrations).map(member => [member.pointId, member.roomId]));
  const heldIds = new Set(floorMemberships(registrations).filter(member => member.held).map(member => member.pointId));
  const placed = new Set(registrations.placements.map(placement => placement.pointId));
  const missingByRoom = new Map<string, string[]>();
  for (const { id } of points) {
    if (placed.has(id)) continue;
    // Taken out of its cell on purpose (아직 배치 안 한 것): leave it for the owner to place.
    if (heldIds.has(id)) continue;
    if (placed.size >= FLOOR_POINT_LIMIT) break;
    const roomId = roomByPoint.get(id) ?? firstRoom.id;
    const missing = missingByRoom.get(roomId) ?? [];
    missing.push(id);
    missingByRoom.set(roomId, missing);
    placed.add(id);
  }

  // Use the saved centers for legacy layouts, and keep already-gridded placements unchanged.
  let grid: FloorDocument = { ...registrations, layoutVersion: 3 };
  for (const room of registrations.rooms) {
    const missing = missingByRoom.get(room.id) ?? [];
    const existing = grid.placements.filter(placement => placement.roomId === room.id).length;
    const saved = floorRoomGrid(room);
    // A room that was never gridded starts square; a gridded one keeps its columns and grows rows when full.
    const columns = saved?.columns ?? Math.max(FLOOR_GRID.initial, Math.ceil(Math.sqrt(existing + missing.length)));
    const rows = Math.max(saved?.rows ?? columns, Math.ceil((existing + missing.length) / columns));
    if (saved?.columns !== columns || saved.rows !== rows) grid = layoutRoomGrid(grid, room, { columns, rows });
    if (missing.length) grid = placeNewFloorPoints(grid, missing, room.id);
  }
  return grid;
}

function nextAvailableFloorRect(document: FloorDocument, roomId: string, placements: FloorPlacement[]) {
  const roomGrid = floorRoomGrid(document.rooms.find(room => room.id === roomId));
  const occupied = placements.filter(placement => placement.roomId === roomId);
  return roomGrid ? openGridRects(roomGrid, occupied)[0] : freeFloorRect(occupied, { x: 0, y: 0, ...FLOOR_RECT_SIZE });
}

export function canPlaceFloorPoint(document: FloorDocument, roomId: string) {
  const view = readableFloorDocument(document);
  return Boolean(nextAvailableFloorRect(view, roomId, view.placements));
}

/** A name commit must not accidentally persist other unsaved rooms/placements. */
export function renameSavedFloorRoom(saved: FloorDocument, room: FloorRoom, name: string, emoji?: string): FloorDocument {
  const existing = saved.rooms.find(item => item.id === room.id);
  return normalizeFloorDocument({
    ...saved,
    rooms: existing ? saved.rooms.map(item => item.id === room.id ? { ...item, name, ...(emoji!==undefined?{emoji}:{}) } : item) : [...saved.rooms, { ...room, name, ...(emoji!==undefined?{emoji}:{}) }],
    placements: saved.placements,
  });
}

/** Only merge the server-confirmed room; canonical precision must not create a false draft. */
export function mergeSavedFloorRoom(draft: FloorDocument, savedRoom: FloorRoom): FloorDocument {
  return {...draft, rooms: draft.rooms.some(room=>room.id===savedRoom.id)
    ? draft.rooms.map(room=>room.id===savedRoom.id
      ? {...savedRoom,...(room.gridSize ? {gridSize: room.gridSize} : {}),...(room.gridRows ? {gridRows: room.gridRows} : {})}
      : room)
    : [...draft.rooms,savedRoom]};
}

/** Initial placement for new registrations; existing positions stay intact after fixed-size projection. */
export function placeNewFloorPoints(document: FloorDocument, pointIds: readonly string[], roomId: string): FloorDocument {
  if (!document.rooms.some(room => room.id === roomId)) return document;
  const ids=pointIds.filter(id=>!document.placements.some(p=>p.pointId===id));
  if(!ids.length)return document;
  const next=readableFloorDocument(document),placements=[...next.placements];
  for(const pointId of new Set(ids)){
    if (placements.length >= 200) throw new FloorPlanError("배치도에는 200개까지 배치할 수 있습니다.");
    const rect = nextAvailableFloorRect(next, roomId, placements);
    if(!rect)throw new FloorPlanError("룸의 빈 배치 공간이 부족합니다. 다른 룸을 선택해 주세요.");
    placements.push({pointId,roomId,...rect});
  }
  return {...next,placements,memberships:floorMemberships({...next,placements})};
}

/** Legacy documents derive room membership from their rectangles without data migration. */
export function floorMemberships(document: FloorDocument): FloorMembership[] {
  const members = new Map((document.memberships ?? []).map(member => [member.pointId, member]));
  for (const {pointId, roomId} of document.placements) members.set(pointId, {pointId, roomId});
  return [...members.values()];
}
/** Take an item out of its cell but keep it in the room, waiting in 아직 배치 안 한 것 (renewal C step 3-2). */
export function holdFloorPoint(document: FloorDocument, pointId: string): FloorDocument {
  const next = removeFloorPlacement(document, pointId);
  return { ...next, memberships: next.memberships!.map(member => member.pointId === pointId ? { ...member, held: true as const } : member) };
}
export function removeFloorPlacement(document: FloorDocument, pointId: string): FloorDocument {
  return {...document, memberships:floorMemberships(document), placements:document.placements.filter(item=>item.pointId!==pointId)};
}
export function moveFloorPoint(document: FloorDocument, pointId: string, roomId: string): FloorDocument {
  const placed=document.placements.some(p=>p.pointId===pointId);
  const next={...document,memberships:floorMemberships(document).map(item=>item.pointId===pointId?{...item,roomId}:item),placements:document.placements.filter(p=>p.pointId!==pointId)};
  return placed?placeNewFloorPoints(next,[pointId],roomId):next;
}
export function resolveFloorRoomRemoval(document: FloorDocument, request: FloorRoomRemoval, activeIds: readonly string[]): FloorDocument {
  if (!document.rooms.some(room=>room.id===request.roomId)) throw new FloorPlanError("삭제할 룸을 확인해 주세요.");
  if (!["move","archive"].includes(request.mode)) throw new FloorPlanError("룸의 항목을 이동하거나 보관해 주세요.");
  const active = new Set(activeIds), memberships = floorMemberships(document).filter(item=>active.has(item.pointId));
  const members = memberships.filter(item=>item.roomId===request.roomId);
  if (members.length && document.rooms.find(room => room.id === request.roomId)?.gridSize) {
    throw new FloorPlanError("테이블·키오스크를 이동하거나 보관해 룸을 비운 뒤 삭제해 주세요.");
  }
  const expected = [...new Set(request.pointIds)].sort(), actual = members.map(item=>item.pointId).sort();
  if (expected.length!==request.pointIds.length || JSON.stringify(expected)!==JSON.stringify(actual)) throw new FloorPlanError("룸의 항목이 변경되었습니다. 목록을 새로고침한 뒤 다시 확인해 주세요.");
  if (document.rooms.length===1 && activeIds.some(pointId=>!memberships.some(item=>item.pointId===pointId))) throw new FloorPlanError("소속 룸이 없는 항목이 있습니다. 먼저 룸에 배치한 뒤 정리해 주세요.");
  const affected = new Set(actual);
  const next: FloorDocument = {...(document.layoutVersion?{layoutVersion:document.layoutVersion}:{}),rooms:document.rooms.filter(room=>room.id!==request.roomId), placements:document.placements.filter(item=>!affected.has(item.pointId)), memberships:memberships.filter(item=>!affected.has(item.pointId))};
  if (request.mode==="move") {
    const target = request.targetRoomId;
    if (!target || target===request.roomId || !next.rooms.some(room=>room.id===target)) throw new FloorPlanError("이동할 다른 룸을 선택해 주세요.");
    next.memberships!.push(...members.map(item=>({...item,roomId:target})));
    return normalizeFloorDocument(placeNewFloorPoints(next,document.placements.filter(item=>affected.has(item.pointId)).map(item=>item.pointId),target));
  }
  return normalizeFloorDocument(next);
}
/** Geometry removal must never silently remove an operating point's room ownership. */
export function assertFloorMembershipsPreserved(previous: FloorDocument, next: FloorDocument, activeIds: readonly string[]) {
  const current = new Map(floorMemberships(next).map(item=>[item.pointId,item.roomId]));
  for (const member of floorMemberships(previous)) if (activeIds.includes(member.pointId) && !current.has(member.pointId)) throw new FloorPlanError("룸의 테이블·키오스크를 다른 룸으로 이동하거나 보관한 뒤 룸을 삭제해 주세요.");
  if (previous.rooms.length && !next.rooms.length && activeIds.length) throw new FloorPlanError("테이블·키오스크를 모두 보관한 뒤 마지막 룸을 삭제해 주세요.");
}

/** Compare persisted meaning, not object key insertion order or sub-persistence precision. */
export function sameFloorDocument(a:FloorDocument,b:FloorDocument){
  const signature=(d:FloorDocument)=>JSON.stringify({version:d.layoutVersion??1,rooms:d.rooms.map(r=>({id:r.id,name:r.name,emoji:r.emoji??"",gridSize:r.gridSize??null,gridRows:floorRoomGrid(r)?.rows??null,aspectRatio:Math.round(r.aspectRatio*100)/100})),placements:d.placements.map(p=>({pointId:p.pointId,roomId:p.roomId,...Object.fromEntries((["x","y","width","height"] as const).map(k=>[k,Math.round(p[k]*100)/100]))})),memberships:floorMemberships(d).sort((x,y)=>x.pointId.localeCompare(y.pointId))});
  return signature(a)===signature(b);
}
