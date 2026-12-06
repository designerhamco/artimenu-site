import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement, Fragment, isValidElement, type ReactNode } from "react";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";

async function renderDashboard(menuSiteId: string) {
  class MenuSiteAccessError extends Error {
    constructor(public code: string) {
      super(code);
    }
  }
  const CurrentTabletConnectionPanel = () => null;
  const OperationFeatureToggle = () => null;
  const AllMenuOperationsDashboard = () => null;
  const stub = () => null;
  const site = { menuSiteId, name: "검수 매장", slug: "test-store", status: "published", templateKey: "cafe_design_a", canConfigure: true,
    tableSetupAvailable: true, activeTablesReady: true, permissions: ["table.manage", "order.read", "call.manage", "menu.edit", "menu.publish"],
    operationAccess: { orders: true, calls: true, tables: true, sales: false, pickup: false } };
  const dependencies: Record<string, unknown> = {
    "react/jsx-runtime": jsxRuntime, "next/link": { default: stub }, "@/app/components/ui/site-icon": { BarChart3: stub, Bell: stub, ChefHat: stub, LayoutGrid: stub, ShoppingBag: stub, Ticket: stub },
    "@/components/renewal/AmOps": Object.fromEntries(["AmOpsBoard", "AmOpsCard", "AmOpsChip", "AmOpsEmpty", "AmOpsGrid", "AmOpsKpi", "AmOpsLocked", "AmOpsMore", "AmOpsQueueRow", "AmOpsSetup", "AmOpsState"]
      .map(name => [name, ({ children }: { children?: ReactNode }) => createElement(Fragment, null, children)])),
    "next/navigation": { redirect() { assert.fail("Authenticated dashboard must render"); } },
    "@/components/ui/InfoTooltip": { default: stub },
    "@/app/components/ui/section-header": {SectionHeader:()=>null},
    "@/lib/customer-order-history": { CUSTOMER_ORDER_STATUS_LABELS: {} },
    "@/components/mypage/OperationsDashboardRefresh": { default: stub },
    "@/app/components/ui/data-display": { AnnouncementBar: stub },
    "@/components/mypage/StoreOperationsShell": { default: ({ children, titleTools }: { children: ReactNode; titleTools?: ReactNode }) => createElement("main", null, titleTools, children) },
    "@/components/mypage/OperationFeatureToggle": { default: OperationFeatureToggle },
    "@/components/mypage/AllMenuOperationsPage": { AllMenuOperationsDashboard },
    "@/lib/operations-dashboard": { isStoreOperationsTemplate: () => true },
    "@/lib/menu-site-permissions": { MenuSiteAccessError },
    "@/lib/server/menu-order-settings-service": { loadMenuOrderSettings: async () => ({ settings: { orderEnabled: false, callEnabled: false }, runtime: { orders: true, calls: true, tables: true } }) },
    "@/lib/product-focus-policy": { isStoreOperationsAvailable: () => true },
    "@/lib/server/call-management-service": { listCallDashboard: async () => ({ calls: [] }) },
    "@/lib/server/order-management-service": { listOrderDashboard: async () => ({ orders: [] }) },
    "@/lib/server/menu-table-management-service": { listMenuTables: async () => ({ tables: [] }) },
    "@/lib/server/pickup-queue-service": {},
    "@/lib/server/store-operations-context": { getStoreOperationsContext: async () => ({ sites: [site], selectedSite: site }) },
  };
  const code = ts.transpileModule(readFileSync(new URL("../app/mypage/operations/page.tsx", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const loaded = { exports: {} };
  new Function("require", "module", "exports", code)((name: string) => { assert.ok(name in dependencies, name); return dependencies[name]; }, loaded, loaded.exports);
  const Page = (loaded.exports as typeof import("../app/mypage/operations/page")).default;
  return { tree: await Page({ searchParams: Promise.resolve({ site: menuSiteId }) }), CurrentTabletConnectionPanel, OperationFeatureToggle, AllMenuOperationsDashboard };
}

function verifyKeys(node: ReactNode, found: Map<unknown, string | null>) {
  if (Array.isArray(node)) {
    const keys = node.filter(isValidElement).map(element => element.key).filter(key => key !== null);
    assert.equal(new Set(keys).size, keys.length, `Sibling keys must be unique: ${keys.join(", ")}`);
    node.forEach(child => verifyKeys(child, found));
  } else if (isValidElement<{ children?: ReactNode; titleTools?: ReactNode }>(node)) {
    found.set(node.type, node.key);
    verifyKeys(node.props.titleTools, found);
    verifyKeys(node.props.children, found);
  }
}

test("로그인된 운영 대시보드는 단말 패널을 제거하고 메뉴판 전환 시 주문·호출 스위치를 초기화한다", async () => {
  const snapshots: string[] = [];
  for (const menuId of ["cd9afa8f-b862-48b3-848a-dec617279c6c", "11111111-1111-4111-8111-111111111111"]) {
    const { tree, CurrentTabletConnectionPanel, OperationFeatureToggle } = await renderDashboard(menuId);
    const found = new Map<unknown, string | null>(); verifyKeys(tree, found);
    assert.equal(found.has(CurrentTabletConnectionPanel), false);
    const toggle = found.get(OperationFeatureToggle); assert.ok(toggle);
    snapshots.push(toggle);
  }
  assert.notEqual(snapshots[0], snapshots[1]);
});

test("전체 메뉴판 선택은 임의의 첫 메뉴판 대신 통합 운영 대시보드를 연다", async () => {
  const { tree, AllMenuOperationsDashboard } = await renderDashboard("all");
  assert.ok(isValidElement(tree));
  assert.equal(tree.type, AllMenuOperationsDashboard);
});
