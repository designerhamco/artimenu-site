import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as serviceTiers from "./service-tiers";
import ts from "typescript";
import { hasMenuSitePermission, MenuSiteAccessError, resolvePermissionsForAccessRole } from "./menu-site-permissions";
import { normalizeMenuTableId } from "./menu-table-validation";
import * as floorPlan from "./menu-floor-plan";

function readSource(relativePath: string) {
  return readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");
}
function serverModule<T>(path: string, dependencies: Record<string, unknown>): T {
  const output = ts.transpileModule(readSource(path), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const loaded = { exports: {} };
  new Function("require", "module", "exports", output)((name: string) => {
    if (!(name in dependencies)) throw new Error(`Unmocked dependency: ${name}`);
    return dependencies[name];
  }, loaded, loaded.exports);
  return loaded.exports as T;
}
const menuId = "11111111-1111-4111-8111-111111111111";
const table = { id: "33333333-3333-4333-8333-333333333333", label: "1번 테이블", status: "active", qrPath: "/table/public-id", tokenRotatedAt: "date", displayOrder: 1, createdAt: "date", updatedAt: "date" };
const floorDocument = { rooms: [{ id: "22222222-2222-4222-8222-222222222222", name: "1층 홀", aspectRatio: 1.6, gridSize: 5 }], placements: [], memberships: [{ pointId: "33333333-3333-4333-8333-333333333333", roomId: "22222222-2222-4222-8222-222222222222" }] };
function fixture({ qr = true, tables = true, runtime = true, active = true, published = true, supported = true, tableError = false, authError = false, empty = false, floorError = false } = {}) {
  const scopes: string[][] = [];
  const tableReads: string[] = [];
  const query = {
    select(columns: string) { assert.equal(columns, "id, name, slug, status, template_key"); return this; },
    eq(column: string, id: string) { scopes.push([column, id]); return this; },
    async maybeSingle() { return { data: { id: menuId, name: "QA", slug: "qa", status: published ? "published" : "draft", template_key: "cafe_design_a" }, error: null }; },
  };
  const service = serverModule<typeof import("./server/menu-qr-management-service")>("lib/server/menu-qr-management-service.ts", {
    "server-only": {},
    "@/lib/menu-url": { getConfiguredPublicMenuOrigin: () => null },
    "@/lib/dining-product-tiers": { getDiningTemplateFeatures: () => ({ smartCall: supported }) },
    "@/lib/menu-table-validation": { normalizeMenuTableId },
    "@/lib/menu-floor-plan": floorPlan,
    "@/lib/menu-site-permissions": { hasMenuSitePermission, MenuSiteAccessError },
    "@/lib/service-tiers": serviceTiers,
    "@/lib/server/menu-site-access-service": {
      requireMenuSitePermission: async (id: string, permission: string) => {
        assert.equal(id, menuId); assert.equal(permission, "menu.read");
        if (authError) throw new MenuSiteAccessError("AUTH_REQUIRED", "로그인이 필요합니다.", 401);
        return { menuSiteId: menuId, actorUserId: "staff", accessRole: "viewer", isOwner: false, staffAccessAllowed: true,
          permissions: resolvePermissionsForAccessRole("viewer", { allow: [...(qr ? ["qr.manage"] : []), ...(tables ? ["table.manage"] : [])], deny: [] }) };
      },
      getMenuSiteAccessStateForMenuSite: async () => ({ planType: "business_basic", canDownloadQr: active && published, canUseWriteActions: active, canEdit: active, message: "이용 기간이 종료되었습니다." }),
    },
    "@/lib/server/menu-table-management-service": { listMenuTables: async (id: string) => { tableReads.push(id); if (tableError) throw new Error("table read failed"); return { tables: empty ? [] : [table] }; } },
    "@/lib/supabase/admin": { createAdminClient: () => ({ from(name: string) {
      if (name === "menu_floor_plans") {
        tableReads.push("floor");
        const floor = { select() { return floor; }, eq() { return floor; }, async maybeSingle() { return floorError ? { data: null, error: { code: "XX000" } } : { data: { document: floorDocument }, error: null }; } };
        return floor;
      }
      assert.equal(name, "menu_sites"); return query;
    } }) },
    "@/lib/table-management-runtime": { isTableManagementRuntimeEnabledForSite: () => runtime },
  });
  return { service, scopes, tableReads };
}

test("QR 팝업은 메뉴판별 범위로 대표 QR과 기존 테이블 QR을 조회한다", async () => {
  const f = fixture();
  const data = await f.service.getMenuQrManagementPageData(menuId);
  assert.equal(data.canDownloadRepresentativeQr, true);
  assert.equal(data.canManageTables, true);
  assert.deepEqual(f.scopes, [["id", menuId]]);
  assert.deepEqual(f.tableReads.sort(), [menuId, "floor"].sort());
  assert.deepEqual(data.tables, [table]);
  // 2026-12-07: rooms in the floor-plan order and each table's room, for the room switch of the dialog.
  assert.deepEqual(data.rooms, [{ id: "22222222-2222-4222-8222-222222222222", name: "1층 홀" }]);
  assert.deepEqual(data.tableRoomIds, { [table.id]: "22222222-2222-4222-8222-222222222222" });
  const empty = fixture({ empty: true });
  assert.deepEqual((await empty.service.getMenuQrManagementPageData(menuId)).tables, []);
  // A floor plan that cannot be read never blocks QR downloads: no rooms, one plain list.
  const noFloor = await fixture({ floorError: true }).service.getMenuQrManagementPageData(menuId);
  assert.deepEqual(noFloor.rooms, []);
  assert.deepEqual(noFloor.tables, [table]);
});

test("QR 권한만으로 테이블 목록을 조회하거나 runtime을 확대하지 않는다", async () => {
  for (const options of [{ tables: false }, { runtime: false }, { active: false }, { supported: false }]) {
    const f = fixture(options);
    const data = await f.service.getMenuQrManagementPageData(menuId);
    assert.equal(data.canManageTables, false);
    assert.equal(data.tables.length, 0);
    assert.ok(data.tableQrUnavailableReason);
    assert.deepEqual(f.tableReads, []);
  }
});

test("테이블 전용 직원은 테이블 관리만 사용하며 QR API는 별도 권한을 요구한다", async () => {
  const f = fixture({ qr: false });
  await assert.rejects(f.service.getMenuQrManagementPageData(menuId), (error: unknown) => error instanceof MenuSiteAccessError && error.status === 403);
  assert.deepEqual(f.tableReads, []);
});

test("미로그인·관리 권한 없음·잘못된 ID는 조회 전에 거부한다", async () => {
  for (const [options, status] of [[{ authError: true }, 401], [{ qr: false, tables: false }, 403]] as const) {
    const f = fixture(options);
    await assert.rejects(f.service.getMenuQrManagementPageData(menuId), (error: unknown) => error instanceof MenuSiteAccessError && error.status === status);
    assert.deepEqual(f.scopes, []);
    assert.deepEqual(f.tableReads, []);
  }
  const invalid = fixture();
  await assert.rejects(invalid.service.getMenuQrManagementPageData("not-a-uuid"), (error: unknown) => error instanceof MenuSiteAccessError && error.status === 404);
  assert.deepEqual(invalid.scopes, []);
});

test("비공개·종료 메뉴판의 대표 QR은 비활성이고 테이블 조회 실패를 빈 목록으로 숨기지 않는다", async () => {
  for (const options of [{ published: false }, { active: false }]) {
    const data = await fixture(options).service.getMenuQrManagementPageData(menuId);
    assert.equal(data.canDownloadRepresentativeQr, false);
    assert.ok(data.representativeQrDisabledReason);
  }
  await assert.rejects(fixture({ tableError: true }).service.getMenuQrManagementPageData(menuId), /table read failed/);
});

test("다운로드 API는 관리 메타데이터 없이 비공개·무캐시 DTO만 반환한다", async () => {
  class TableError extends Error {}
  const route = serverModule<typeof import("../app/api/menu-sites/[menuId]/qr/route")>("app/api/menu-sites/[menuId]/qr/route.ts", {
    "@/lib/menu-site-permissions": { MenuSiteAccessError },
    "@/lib/server/menu-table-management-service": { MenuTableManagementError: TableError },
    "@/lib/server/menu-qr-management-service": { getMenuQrManagementPageData: async () => ({ menuSite: { id: menuId }, rooms: [], tables: [table], tableRoomIds: { [table.id]: "room-1" } }) },
  });
  const response = await route.GET(new Request("https://example.test"), { params: Promise.resolve({ menuId }) });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  const body = await response.json();
  assert.deepEqual(body.tables, [{ id: table.id, label: table.label, status: table.status, qrPath: table.qrPath, roomId: "room-1" }]);
  assert.equal("tableRoomIds" in body, false);
});

test("내 메뉴판 QR Dialog는 주소 복사와 다운로드를 제공하고, 기존 QR URL은 통합 관리로 이동한다", () => {
  const source = readSource("app/mypage/page.tsx");
  const modal = readSource("components/mypage/MenuQrDownloadModal.tsx");
  const legacy = readSource("app/mypage/menus/[menuId]/qr/page.tsx");
  assert.equal((source.match(/<MenuQrDownloadModal/g) ?? []).length, 2);
  assert.doesNotMatch(source, /<QrDownloadButton/);
  assert.match(modal, /<AmDialog\b/); // 2026-12-04: renewal dialog
  // 2026-12-07 QrDialog canvas: table QRs first (rooms, search, 모두 받기 ZIP), 대표 메뉴 QR as one quiet line.
  assert.match(modal, /groupMenuQrTables\(data\.rooms, data\.tables\)/);
  assert.match(modal, /createStoredZip\(files\)/);
  assert.match(modal, /모두 받기/);
  assert.match(modal, /테이블을 등록하면 테이블마다 QR이 생겨요/);
  assert.match(modal, /className="am-qrd-rep"/);
  assert.match(modal, /다시 시도/);
  assert.match(modal, /QR 관리에서 자세히 보기/);
  assert.doesNotMatch(modal, /createMenuTable|mutateMenuTable/);
  assert.match(legacy, /<RepresentativeQrCard/);
  assert.match(legacy, /<MenuTableQrManager/);
  const opsManager = readSource("app/mypage/menus/[menuId]/qr/MenuTableQrManager.tsx");
  assert.match(opsManager, /<MenuQrDownloadModal [^>]*surface="ops" manageLink=\{false\}/);
  // 2026-12-17 RestE2 03 (editorial): room-grouped rows, the same rotate action behind one confirm, icon copy/download.
  assert.match(opsManager, /groupMenuQrTables\(rooms, all\)/);
  assert.match(opsManager, /data\.set\("intent", "rotate-token"\)/);
  assert.match(opsManager, /canRotateTableQr\(published \? "published" : "draft", table\.status\)/);
  assert.match(opsManager, /appearance="row"/);
  assert.match(opsManager, /className="am-qp-rows"/);
  assert.match(legacy, /rooms=\{data\.rooms\} tableRoomIds=\{data\.tableRoomIds\}/);
  assert.match(legacy, /activeSection="qr"/);
  const tables = readSource("components/mypage/OrderPointManagementPage.tsx");
  assert.match(tables, /<MenuTableManager/);
  assert.doesNotMatch(tables, /<RepresentativeQrCard|<MenuTableQrManager/);

});

test("대표 QR만 허용된 메뉴판도 같은 관리 메뉴를 사용하지만 주문·호출·테이블 운영 권한은 확대하지 않는다", async () => {
  const operations = await import("./operations-dashboard");
  const service = serverModule<typeof import("./server/store-operations-context")>("lib/server/store-operations-context.ts", {
    "./order-point-receiving": { loadReceivingReadiness: async (ids: readonly string[]) => new Map(ids.map(id => [id, { orders: true, calls: true }])) },
    "server-only": {},
    "@/lib/supabase/admin": { createAdminClient: () => { throw new Error("No table read for QR-only access"); } },
    "@/lib/operations-dashboard": operations,
    "@/lib/service-tiers": serviceTiers,
    "@/lib/server/menu-site-access-service": {
      getAccessibleMenuSiteList: async () => [{ menuSiteId: menuId, templateKey: "display_menu_a", accessRole: "viewer", isOwner: false, status: "published", permissions: ["menu.read", "qr.manage"] }],
      getMenuSiteAccessStatesForMenuSites: async () => new Map([[menuId, { lifecycleState: "active", canPreview: true, planType: "business_display" }]]),
    },
    "@/lib/order-dashboard-runtime": { isOrderDashboardRuntimeEnabledForSite: () => false },
    "@/lib/call-runtime": { isCallRuntimeEnabledForSite: () => false },
    "@/lib/table-management-runtime": { isTableManagementRuntimeEnabledForSite: () => false },
    "@/lib/pickup-queue-runtime": { isPickupQueueRuntimeEnabledForSite: () => false, isPickupQueueTemplate: () => true },
  });
  const data = await service.getStoreOperationsContext(menuId);
  assert.equal(data.selectedSite?.canManageQr, true);
  assert.equal(data.selectedSite?.canConfigure, false);
  assert.deepEqual(data.selectedSite?.operationAccess, { orders: false, calls: false, tables: false, sales: false, pickup: false });
});
