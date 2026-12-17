import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement, Fragment, isValidElement, type ReactNode } from "react";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";

function load(path: string, dependencies: Record<string, unknown>) {
  const code = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const loaded = { exports: {} };
  new Function("require", "module", "exports", code)((name: string) => { assert.ok(name in dependencies, name); return dependencies[name]; }, loaded, loaded.exports);
  return loaded.exports as Record<string, unknown>;
}

const stub = () => null;
const wrap = ({ children }: { children?: ReactNode }) => createElement(Fragment, null, children);
function testSite(menuSiteId: string) {
  return { menuSiteId, name: "검수 매장", slug: "test-store", status: "published", templateKey: "cafe_design_a", canConfigure: true, isOwner: true,
    tableSetupAvailable: true, activeTablesReady: true, canManageQr: true, permissions: ["table.manage", "order.read", "call.manage", "menu.edit", "menu.publish"],
    operationAccess: { orders: true, calls: true, tables: true, sales: false, pickup: false } };
}

/** Renewal C: the 주문 받기 · 호출 받기 switches sit in the store operations bar (OperationReceptionStatus). */
async function renderReception(menuSiteId: string) {
  const OperationFeatureToggle = () => null;
  const module = load("../components/mypage/OperationReceptionStatus.tsx", {
    "react/jsx-runtime": jsxRuntime,
    "@/components/renewal/AmOps": { AmOpsState: wrap },
    "@/components/mypage/OperationFeatureToggle": { default: OperationFeatureToggle },
    "@/lib/server/menu-order-settings-service": {
      loadMenuOrderSettings: async () => ({ settings: { orderEnabled: false, callEnabled: false }, runtime: { orders: true, calls: true, tables: true } }),
      loadOperationReceptionSummary: async () => null,
    },
  });
  const Status = module.default as (props: { site: ReturnType<typeof testSite> }) => Promise<ReactNode>;
  return { tree: await Status({ site: testSite(menuSiteId) }), OperationFeatureToggle };
}

async function renderDashboard(menuSiteId: string) {
  class MenuSiteAccessError extends Error {
    constructor(public code: string) {
      super(code);
    }
  }
  const CurrentTabletConnectionPanel = () => null;
  const AllMenuOperationsDashboard = () => null;
  const site = testSite(menuSiteId);
  const icons = Object.fromEntries(["BarChart3", "BellRing", "ChefHat", "Monitor", "Package", "Pencil", "QrCode", "Ticket", "Users"].map(name => [name, stub]));
  const dependencies: Record<string, unknown> = {
    "react/jsx-runtime": jsxRuntime, "next/link": { default: stub }, "@/app/components/ui/site-icon": icons, "@/app/components/ui/site-arrow": { ArrowUpRight: stub },
    "@/components/renewal/AmSm": { ...Object.fromEntries(["SmBox", "SmEmpty", "SmLocked", "SmNum", "SmRows", "SmSetup", "SmSide", "SmStatus", "SmStrip", "SmTodo", "SmWork"].map(name => [name, wrap])), smElapsed: (minutes: number) => `${minutes}분` },
    "@/components/renewal/AmOpsFavorites": { default: stub },
    "@/components/mypage/StoreTypePicker": { default: stub },
    "@/lib/store-type": { storeTypeOption: () => ({ short: "테이블 매장", description: "식당 · 술집" }) },
    "@/components/renewal/AmLk": { LkPage: wrap },
    "@/components/renewal/AmOpsNewWindowLink": { default: stub },
    "@/components/mypage/OrderCardSummary": { LATE_ORDER_MINUTES: 15 },
    "next/navigation": { redirect() { assert.fail("Authenticated dashboard must render"); } },
    "@/app/components/ui/section-header": {SectionHeader:()=>null},
    "@/components/mypage/OperationsDashboardRefresh": { default: stub },
    "@/app/components/ui/data-display": { AnnouncementBar: stub },
    "@/components/mypage/StoreOperationsShell": { default: ({ children, titleTools }: { children: ReactNode; titleTools?: ReactNode }) => createElement("main", null, titleTools, children) },
    "@/components/mypage/OperationReceptionStatus": { isReceptionOn: () => false, loadReception: async () => ({ settingsData: null, summary: null }) },
    "@/components/mypage/AllMenuOperationsPage": { AllMenuOperationsDashboard },
    "@/lib/operations-dashboard": { isStoreOperationsTemplate: () => true },
    "@/lib/server/sales-summary-service": { getSalesSummaryDashboard: async () => assert.fail("No sales without 매출 보기") },
    "@/lib/menu-site-permissions": { MenuSiteAccessError },
    "@/lib/product-focus-policy": { isStoreOperationsAvailable: () => true },
    "@/lib/server/call-management-service": { listCallDashboard: async () => ({ calls: [] }) },
    "@/lib/server/order-management-service": { listOrderDashboard: async () => ({ orders: [] }) },
    "@/lib/server/menu-table-management-service": { listMenuTables: async () => ({ tables: [] }) },
    "@/lib/server/pickup-queue-service": {},
    "@/lib/server/order-alimtalk-auto-service": { loadOrderAlimtalkStatus: async () => null },
    "@/lib/server/table-terminal-service": { syncTerminalReception: async () => ({ lost: [] }) },
    "@/lib/server/print-station-service": { loadPrintStationStatus: async () => null },
    "@/components/mypage/AlimtalkBalanceNotice": { alimtalkBalanceMessage: () => null },
    "@/lib/server/store-operations-context": { getStoreOperationsContext: async () => ({ sites: [site], selectedSite: site }) },
  };
  const Page = load("../app/mypage/operations/page.tsx", dependencies).default as typeof import("../app/mypage/operations/page").default;
  return { tree: await Page({ searchParams: Promise.resolve({ site: menuSiteId }) }), CurrentTabletConnectionPanel, AllMenuOperationsDashboard };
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
    const { tree, CurrentTabletConnectionPanel } = await renderDashboard(menuId);
    const found = new Map<unknown, string | null>(); verifyKeys(tree, found);
    assert.equal(found.has(CurrentTabletConnectionPanel), false);
    const reception = await renderReception(menuId);
    const switches = new Map<unknown, string | null>(); verifyKeys(reception.tree, switches);
    const toggle = switches.get(reception.OperationFeatureToggle); assert.ok(toggle);
    snapshots.push(toggle);
  }
  assert.notEqual(snapshots[0], snapshots[1]);
});

test("전체 메뉴판 선택은 임의의 첫 메뉴판 대신 통합 운영 대시보드를 연다", async () => {
  const { tree, AllMenuOperationsDashboard } = await renderDashboard("all");
  assert.ok(isValidElement(tree));
  assert.equal(tree.type, AllMenuOperationsDashboard);
});
