import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";
import * as floor from "./menu-floor-plan";
import { normalizeMenuTableId } from "./menu-table-validation";
const site = "11111111-1111-4111-8111-111111111111", room = "22222222-2222-4222-8222-222222222222", point = "33333333-3333-4333-8333-333333333333";
const document = () => ({ rooms: [{ id: room, name: "홀", aspectRatio: 1.33 }], placements: [{ pointId: point, roomId: room, x: 10, y: 10, width: 20, height: 16 }] });
test("룸·위치는 상대 좌표로 정규화하고 임의 속성은 저장하지 않는다", () => {
  const input = document(); input.rooms[0].name = " 홀 ";
  assert.deepEqual(floor.normalizeFloorDocument({ ...input, customerToken: "not persisted" }), document());
  assert.deepEqual(floor.retainRegisteredFloorPoints(document(), []).placements, []);
  assert.equal(floor.retainRegisteredFloorPoints(document(), [{ id: point }]).placements.length, 1);
});
test("중복 룸·테이블, 다른 룸, 경계 초과, 비정상 수치와 과도한 입력을 거부한다", () => {
  for (const mutate of [
    (d: ReturnType<typeof document>) => { d.rooms.push({ ...d.rooms[0], id: point }); },
    (d: ReturnType<typeof document>) => { d.placements.push({ ...d.placements[0] }); },
    (d: ReturnType<typeof document>) => { d.placements[0].roomId = point; },
    (d: ReturnType<typeof document>) => { d.placements[0].x = 91; },
    (d: ReturnType<typeof document>) => { d.placements[0].width = NaN; },
    (d: ReturnType<typeof document>) => { d.placements[0].width = 0; },
    (d: ReturnType<typeof document>) => { d.rooms[0].name = "\u0000"; },
  ]) { const d = document(); mutate(d); assert.throws(() => floor.normalizeFloorDocument(d), floor.FloorPlanError); }
  assert.throws(() => floor.normalizeFloorDocument({ rooms: Array(31).fill(document().rooms[0]), placements: [] }));
  assert.throws(() => floor.normalizeFloorDocument({ rooms: [], placements: Array(201).fill(document().placements[0]) }));
});
test("사각형 이동은 룸 경계와 동일한 고정 크기를 보존한다", () => {
  for (let n = -200; n <= 200; n += 3) {
    const rect = floor.constrainFloorRect({ x: n, y: 100 - n, width: n / 2, height: 150 - n });
    assert.ok(rect.x >= 0 && rect.y >= 0 && rect.width === floor.FLOOR_RECT_SIZE.width && rect.height === floor.FLOOR_RECT_SIZE.height);
    assert.ok(rect.x + rect.width <= 100 && rect.y + rect.height <= 100);
    floor.normalizeFloorDocument({ ...document(), layoutVersion:3, placements: [{ pointId: point, roomId: room, ...rect }] });
  }
});
function fixture({ denied = false, missingSchema = false, stale = false, foreignPoint = false, legacy = false } = {}) {
  let stored: { revision: number; document: unknown } | null = legacy?{revision:1,document:document()}:null;
  let writes = 0, calls = 0;
  const gates: string[] = [];
  const db = { from(table: string) {
    calls++;
    const filters: Record<string, unknown> = {};
    let values: Record<string, unknown> | undefined, inserting = false;
    const q = {
      select() { return q; }, eq(k: string, v: unknown) { filters[k] = v; return q; }, in() { return q; }, neq() { return q; },
      insert(v: Record<string, unknown>) { values = v; inserting = true; return q; },
      update(v: Record<string, unknown>) { values = v; return q; },
      async maybeSingle() {
        assert.equal(table, "menu_floor_plans");
        if (missingSchema) return { data: null, error: { code: "PGRST205" } };
        if (!values) return { data: stored, error: null };
        assert.equal(values.menu_site_id ?? filters.menu_site_id, site);
        if (inserting && stored) return { data: null, error: { code: "23505" } };
        if (!inserting && (stale || stored?.revision !== filters.revision)) return { data: null, error: null };
        stored = { revision: values.revision as number, document: values.document }; writes++; return { data: stored, error: null };
      },
      then(resolve: (value: unknown) => void) { assert.equal(table, "menu_tables"); assert.equal(filters.menu_site_id, site); resolve({ data: foreignPoint ? [] : [{ id: point }], error: null }); },
    }; return q;
  } };
  const dependencies = {
    "server-only": {}, "@/lib/menu-floor-plan": floor,
    "@/lib/menu-table-validation": { normalizeMenuTableId },
    "@/lib/server/menu-table-management-service": {
      requireMenuTableReadAccess: async () => { gates.push("read"); if (denied) throw new Error("denied"); return { supabase: db }; },
      requireMenuTableWriteAccess: async () => { gates.push("write"); if (denied) throw new Error("denied"); return { supabase: db, context: { actorUserId: point } }; },
    },
  };
  const source = readFileSync(new URL("./server/menu-floor-plan-service.ts", import.meta.url), "utf8");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const loaded = { exports: {} };
  new Function("require", "module", "exports", output)((name: keyof typeof dependencies) => { assert.ok(name in dependencies, name); return dependencies[name]; }, loaded, loaded.exports);
  return { service: loaded.exports as typeof import("./server/menu-floor-plan-service"), gates, writes: () => writes, calls: () => calls };
}
test("배치도 생성·조회·수정은 기존 table.manage 접근 경계를 거치고 버전으로 덮어쓰기를 막는다", async () => {
  const f = fixture();
  assert.deepEqual(await f.service.loadMenuFloorPlan(site), { available: true, revision: 0, document: floor.emptyFloorDocument() });
  const first = await f.service.saveMenuFloorPlan(site, 0, document()); assert.equal(first.revision, 1);
  assert.equal((await f.service.loadMenuFloorPlan(site)).revision, 1);
  assert.equal((await f.service.saveMenuFloorPlan(site, 1, document())).revision, 2);
  await assert.rejects(f.service.saveMenuFloorPlan(site, 1, document()), /다른 화면/);
  await assert.rejects(f.service.saveMenuFloorPlan(site, 0, document()), /다른 화면/);
  assert.equal(f.writes(), 2); assert.deepEqual(f.gates, ["read", "write", "read", "write", "write", "write"]);
});
test("권한 거부·외부 테이블·비정상 버전은 저장하지 않고 스키마 미적용 시 기존 목록을 유지한다", async () => {
  const denied = fixture({ denied: true }); await assert.rejects(denied.service.loadMenuFloorPlan(site), /denied/); await assert.rejects(denied.service.saveMenuFloorPlan(site, 0, document()), /denied/); assert.equal(denied.calls(), 0);
  const foreign = fixture({ foreignPoint: true }); await assert.rejects(foreign.service.saveMenuFloorPlan(site, 0, document()), /다른 메뉴판/); assert.equal(foreign.writes(), 0);
  const f = fixture(); for (const revision of [-1, NaN, "1", 2147483647]) await assert.rejects(f.service.saveMenuFloorPlan(site, revision, document()), /버전/); assert.equal(f.calls(), 0);
  assert.equal((await fixture({ missingSchema: true }).service.loadMenuFloorPlan(site)).available, false);
});

test("룸 이름 자동 저장은 기존 저장 배치와 다른 룸을 보존하고 새 룸도 단독 저장한다", () => {
  const saved = document(), before = structuredClone(saved);
  const renamed = floor.renameSavedFloorRoom(saved, { ...saved.rooms[0], name: "편집 초안", aspectRatio: 1.78 }, " 새 이름 ");
  assert.equal(renamed.rooms[0].name, "새 이름");
  assert.equal(renamed.rooms[0].aspectRatio, saved.rooms[0].aspectRatio);
  assert.deepEqual(renamed.placements, saved.placements);
  assert.deepEqual(saved, before);
  const added = floor.renameSavedFloorRoom(saved, { id: site, name: "새 룸", aspectRatio: 1.33 }, "테라스");
  assert.equal(added.rooms.length, 2); assert.equal(added.rooms[1].name, "테라스");
  assert.deepEqual(added.placements, saved.placements);
  assert.throws(() => floor.renameSavedFloorRoom(added, added.rooms[1], "홀"), floor.FloorPlanError);
  assert.throws(() => floor.renameSavedFloorRoom(saved, saved.rooms[0], " "), floor.FloorPlanError);
});


test("새 등록은 선택 룸의 빈 곳에 초기 배치하고 기존 위치·중복·다른 룸은 유지한다", () => {
  const original = document();
  const second = "44444444-4444-4444-8444-444444444444", third = "55555555-5555-4555-8555-555555555555";
  const next = floor.placeNewFloorPoints(original, [point, second, third, second], room);
  assert.deepEqual(next.placements[0], floor.readableFloorDocument(original).placements[0]); assert.equal(next.placements.length, 3);
  assert.equal(original.placements.length, 1);
  for (const rect of next.placements) { assert.equal(rect.roomId, room); assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= 100 && rect.y + rect.height <= 100); }
  for (let i=0;i<next.placements.length;i++) for(let j=i+1;j<next.placements.length;j++) {
    const a=next.placements[i],b=next.placements[j]; assert.ok(a.x>=b.x+b.width || a.x+a.width<=b.x || a.y>=b.y+b.height || a.y+a.height<=b.y);
  }
  assert.equal(floor.placeNewFloorPoints(original, [second], "missing"), original);
  assert.equal(floor.placeNewFloorPoints(original, [point], room), original);
  const other = {...original,rooms:[...original.rooms,{id:third,name:"야외",aspectRatio:1.33}]};
  const moved = floor.placeNewFloorPoints(other,[point,second],third); assert.equal(moved.placements[0].roomId,room); assert.equal(moved.placements[1].roomId,third);
});


test("룸 추가 결과는 서버 반올림 값을 사용해 저장된 문서와 일치하며 다른 초안을 보존한다",async()=>{
  const {mergeSavedFloorRoom,normalizeFloorDocument}=await import("./menu-floor-plan");
  const room={id:"11111111-1111-4111-8111-111111111111",name:"룸 1",aspectRatio:4/3};
  const before={rooms:[],placements:[]};
  const saved=normalizeFloorDocument({...before,rooms:[room]});
  assert.equal(saved.rooms[0].aspectRatio,1.33);
  assert.deepEqual(mergeSavedFloorRoom(before,saved.rooms[0]),saved);
  const pointId="22222222-2222-4222-8222-222222222222";
  const draft={...saved,placements:[{pointId,roomId:room.id,x:12,y:24,width:20,height:16}],memberships:[{pointId,roomId:room.id}]};
  const added={id:"33333333-3333-4333-8333-333333333333",name:"룸 2",aspectRatio:4/3};
  const result=normalizeFloorDocument({...saved,rooms:[...saved.rooms,added]});
  const merged=mergeSavedFloorRoom(draft,result.rooms[1]);
  assert.deepEqual(merged.rooms,result.rooms);
  assert.deepEqual(merged.placements,draft.placements);
  assert.deepEqual(merged.memberships,draft.memberships);
  assert.notDeepEqual(merged,result);
});

test("기존 룸의 이름만 저장하거나 첫 빈 룸을 만들 때 geometry 변환·가짜 미저장을 만들지 않는다",async()=>{
 const f=fixture({legacy:true}),before=await f.service.loadMenuFloorPlan(site);
 const renamed=floor.renameSavedFloorRoom(before.document,before.document.rooms[0],"새 홀");
 const result=await f.service.saveMenuFloorPlan(site,1,renamed);
 assert.deepEqual(result.document.placements,before.document.placements);assert.equal(result.document.layoutVersion,undefined);
 const empty=await fixture().service.saveMenuFloorPlan(site,0,{rooms:document().rooms,placements:[]});assert.equal(empty.document.layoutVersion,undefined);assert.deepEqual(empty.document.placements,[]);
});

test("격자 전환과 크기 변경은 선택한 룸만 재배치하고 기존 항목과 룸 소속을 유지한다", () => {
  const otherRoom = "44444444-4444-4444-8444-444444444444";
  const otherPoint = "55555555-5555-4555-8555-555555555555";
  const original = floor.normalizeFloorDocument(floor.readableFloorDocument({
    rooms: [...document().rooms, { id: otherRoom, name: "테라스", aspectRatio: 16 / 9 }],
    placements: [...document().placements, { ...document().placements[0], pointId: otherPoint, roomId: otherRoom }],
  }));
  const configured = floor.setFloorRoomGrid(original, room, { columns: 5, rows: 5 });
  assert.deepEqual(floor.normalizeFloorDocument(configured), configured);
  assert.deepEqual(configured.placements[1], original.placements[1]);
  assert.deepEqual(floor.floorMemberships(configured), floor.floorMemberships(original));
  assert.equal(floor.setFloorRoomGrid(configured, room, { columns: 1, rows: 1 }).rooms[0].gridSize, 1);
  assert.equal(floor.mergeSavedFloorRoom(configured, { ...original.rooms[0], name: "홀 2" }).rooms[0].gridSize, 5);
});

test("가득 찬 격자의 배치·축소와 중복 칸·격자 밖 입력을 거부한다", () => {
  const compact = floor.setFloorRoomGrid({ ...document(), placements: [] }, room, { columns: 2, rows: 2 });
  const ids = Array.from({ length: 5 }, (_, index) => `00000000-0000-4000-8000-00000000000${index + 1}`);
  const full = floor.placeNewFloorPoints(compact, ids.slice(0, 4), room);
  assert.equal(floor.canPlaceFloorPoint(full, room), false);
  assert.throws(() => floor.placeNewFloorPoints(full, ids.slice(4), room), /빈 배치 공간/);
  assert.throws(() => floor.setFloorRoomGrid(full, room, { columns: 1, rows: 1 }), /모두 들어가는/);
  assert.throws(() => floor.setFloorRoomGrid(full, room, { columns: 11, rows: 11 }), /격자 크기/);
  assert.throws(() => floor.normalizeFloorDocument({ ...full, placements: [{ ...full.placements[0], x: 0 }] }), /격자 칸/);
  assert.throws(() => floor.normalizeFloorDocument({ ...full, placements: [full.placements[0], { ...full.placements[0], pointId: ids[1] }] }), /한 칸/);
  assert.throws(() => floor.resolveFloorRoomRemoval(full, { mode: "archive", roomId: room, pointIds: ids.slice(0, 4) }, ids.slice(0, 4)), /룸을 비운/);
});

test("기존 룸의 배치와 미지정 항목을 격자에 표시하고 원본은 그대로 유지한다", () => {
  const terrace = "00000000-0000-4000-8000-000000000300";
  const legacyPoints = Array.from({ length: 103 }, (_, index) => ({
    id: `00000000-0000-4000-8000-${String(index + 200).padStart(12, "0")}`,
  }));
  const original: floor.FloorDocument = {
    rooms: [{ id: room, name: "홀", aspectRatio: 16 / 9 }, { id: terrace, name: "테라스", aspectRatio: 16 / 9, gridSize: 2 }],
    placements: legacyPoints.slice(0, 101).map(({ id: pointId }) => ({ pointId, roomId: room, x: 5, y: 5, width: 20, height: 20 })),
    memberships: [{ pointId: legacyPoints[101].id, roomId: terrace }],
  };
  const snapshot = structuredClone(original);
  const updated = floor.gridFloorDocument(original, legacyPoints);
  assert.deepEqual(original, snapshot);
  assert.deepEqual(updated.rooms.map(item => item.gridSize), [11, 2]);
  assert.equal(updated.placements.length, legacyPoints.length);
  assert.equal(updated.placements.find(item => item.pointId === legacyPoints[101].id)?.roomId, terrace);
  assert.equal(updated.placements.find(item => item.pointId === legacyPoints[102].id)?.roomId, room);
  assert.ok(floor.sameFloorDocument(updated, floor.normalizeFloorDocument(updated)));
  assert.ok(floor.sameFloorDocument(updated, floor.gridFloorDocument(updated, legacyPoints)));
});

test("룸마다 가로·세로 칸 수를 따로 정하고 칸 하나의 모양은 같다 (시안 C 3단계)", () => {
  const square = floor.setFloorRoomGrid({ ...document(), placements: [] }, room, { columns: 5, rows: 5 });
  assert.deepEqual(floor.floorRoomGrid(square.rooms[0]), { columns: 5, rows: 5 });
  assert.equal(square.rooms[0].gridRows, undefined, "a square room keeps the old shape");
  const ids = Array.from({ length: 4 }, (_, index) => `00000000-0000-4000-8000-00000000000${index + 1}`);
  const wide = floor.setFloorRoomGrid(floor.placeNewFloorPoints(square, ids, room), room, { columns: 6, rows: 3 });
  assert.deepEqual(floor.floorRoomGrid(wide.rooms[0]), { columns: 6, rows: 3 });
  assert.deepEqual(floor.normalizeFloorDocument(wide), wide, "gridRows survives saving");
  assert.equal(floor.sameFloorDocument(wide, floor.setFloorRoomGrid(wide, room, { columns: 6, rows: 4 })), false);
  for (const placement of wide.placements) assert.deepEqual(floor.snapFloorRect(placement, { columns: 6, rows: 3 }), { x: placement.x, y: placement.y, width: placement.width, height: placement.height });
  assert.throws(() => floor.setFloorRoomGrid(wide, room, { columns: 1, rows: 3 }), /모두 들어가는/);
  assert.throws(() => floor.normalizeFloorDocument({ ...wide, rooms: [{ ...wide.rooms[0], gridSize: undefined }] }), /격자/);
  assert.ok(Math.abs(floor.floorGridAspectRatio({ columns: 6, rows: 3 }) - 2 * 160 / 140) < 1e-9);
});

test("가득 찬 직사각형 룸은 가로는 그대로 두고 세로 칸을 늘려 새 항목을 보여 준다", () => {
  const ids = Array.from({ length: 7 }, (_, index) => `00000000-0000-4000-8000-00000000000${index + 1}`);
  const grid = floor.setFloorRoomGrid({ ...document(), placements: [] }, room, { columns: 3, rows: 2 });
  const shown = floor.gridFloorDocument(grid, ids.map(id => ({ id })));
  assert.deepEqual(floor.floorRoomGrid(shown.rooms[0]), { columns: 3, rows: 3 });
  assert.equal(shown.placements.length, 7);
});

test("배치에서 뺀 것은 아직 배치 안 한 것으로 남고 빈칸에 놓으면 다시 배치된다 (시안 C 3-2)", () => {
  const ids = Array.from({ length: 3 }, (_, index) => `00000000-0000-4000-8000-00000000000${index + 1}`);
  const grid = floor.placeNewFloorPoints(floor.setFloorRoomGrid({ ...document(), placements: [] }, room, { columns: 3, rows: 2 }), ids, room);
  const held = floor.holdFloorPoint(grid, ids[1]);
  assert.deepEqual(floor.unplacedFloorPointIds(held, room), [ids[1]]);
  assert.deepEqual(floor.normalizeFloorDocument(held), held, "held survives saving");
  assert.equal(floor.gridFloorDocument(held, ids.map(id => ({ id }))).placements.length, 2, "never auto-placed again");
  assert.equal(floor.openFloorCells(held, room).length, 4);
  assert.throws(() => floor.placeFloorPointInCell(held, ids[1], room, { column: 0, row: 0 }), /이미 다른/);
  const placed = floor.placeFloorPointInCell(held, ids[1], room, { column: 2, row: 1 });
  assert.deepEqual(floor.unplacedFloorPointIds(placed, room), []);
  assert.equal(floor.floorMemberships(placed).find(member => member.pointId === ids[1])?.held, undefined);
  assert.deepEqual(floor.floorGridCell({ columns: 3, rows: 2 }, placed.placements.find(item => item.pointId === ids[1])!), { column: 2, row: 1 });
  const moved = floor.placeFloorPointInCell(placed, ids[0], room, { column: 0, row: 1 });
  assert.equal(moved.placements.length, 3, "moving to another empty cell keeps one placement");
});

test("채워진 칸끼리는 두 테이블이 자리를 바꾼다 (2026-12-14)", () => {
  const ids = Array.from({ length: 3 }, (_, index) => `00000000-0000-4000-8000-00000000000${index + 1}`);
  const grid = floor.placeNewFloorPoints(floor.setFloorRoomGrid({ ...document(), placements: [] }, room, { columns: 3, rows: 2 }), ids, room);
  const size = { columns: 3, rows: 2 };
  const cellOf = (doc: typeof grid, id: string) => floor.floorGridCell(size, doc.placements.find(item => item.pointId === id)!);
  const before = [cellOf(grid, ids[0]), cellOf(grid, ids[1]), cellOf(grid, ids[2])];
  const swapped = floor.swapFloorPoints(grid, ids[0], ids[1]);
  assert.deepEqual(cellOf(swapped, ids[0]), before[1]);
  assert.deepEqual(cellOf(swapped, ids[1]), before[0]);
  assert.deepEqual(cellOf(swapped, ids[2]), before[2], "others stay");
  assert.equal(floor.floorPointInCell(swapped, room, before[0])?.pointId, ids[1]);
  assert.equal(floor.floorPointInCell(swapped, room, { column: 2, row: 1 }), null);
  assert.throws(() => floor.swapFloorPoints(grid, ids[0], ids[0]), /자리를 바꿀/);
});
