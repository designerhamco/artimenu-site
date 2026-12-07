import assert from "node:assert/strict";
import test from "node:test";

import {
  getStoreOperationAccess,
  canConfigureStoreOperationsSite,
  hasAvailableStoreOperation,
  isCurrentPickupQueueOperationsSite,
  isCurrentSmartCallOperationsSite,
  isPickupQueueSite,
  isStoreOperationsTemplate,
} from "./operations-dashboard";
import { readMenuOrderSettings, mergeMenuOrderSettingsSection } from "./menu-order-settings";
import { DESIGN_MENU_FOCUS_POLICY } from "./product-focus-policy";

test("설정 준비는 미공개 메뉴의 사장에게만 열리며 운영 접수 권한을 부여하지 않는다", () => {
  const draft = { isOwner: true, templateKey: "cafe_design_a", status: "draft" };
  assert.equal(canConfigureStoreOperationsSite(draft), true);
  assert.equal(canConfigureStoreOperationsSite({ ...draft, isOwner: false }), false);
  assert.equal(canConfigureStoreOperationsSite({ ...draft, status: "archived" }), false);
  assert.equal(canConfigureStoreOperationsSite({ ...draft, templateKey: "display_menu_a" }), false);
  assert.equal(canConfigureStoreOperationsSite({ ...draft, templateKey: "unknown" }), false);
  assert.deepEqual(getStoreOperationAccess({ accessRole: "owner", templateKey: draft.templateKey, orderDashboardEnabled: false, tableManagementEnabled: false, callManagementEnabled: false, pickupQueueEnabled: false }), { orders: false, calls: false, tables: false, sales: false, pickup: false });
});

test("베이직·다이닝은 운영 대상이며 디스플레이는 제외한다", () => {
  assert.equal(isStoreOperationsTemplate("cafe_design_a"), true);
  assert.equal(isStoreOperationsTemplate("dining_aube_table_a"), true);
  assert.equal(isStoreOperationsTemplate("dining_aube_table_b"), true);
  assert.equal(isStoreOperationsTemplate("display_menu_a"), false);
});

test("owner and manager access requires runtime availability", () => {
  const ownerAccess = getStoreOperationAccess({
    accessRole: "owner",
    templateKey: "dining_aube_table_a",
    orderDashboardEnabled: true,
    tableManagementEnabled: true,
    callManagementEnabled: true,
    pickupQueueEnabled: false,
  });
  const managerAccess = getStoreOperationAccess({
    accessRole: "manager",
    templateKey: "dining_aube_table_a",
    orderDashboardEnabled: true,
    tableManagementEnabled: true,
    callManagementEnabled: true,
    pickupQueueEnabled: false,
  });

  assert.deepEqual(ownerAccess, { orders: true, calls: true, tables: true, sales: true, pickup: false });
  assert.deepEqual(managerAccess, ownerAccess);
  assert.equal(hasAvailableStoreOperation(ownerAccess), true);
});

test("staff permissions and unavailable runtime gates fail closed", () => {
  assert.deepEqual(
    getStoreOperationAccess({
      accessRole: "order_staff",
      templateKey: "dining_aube_table_a",
      orderDashboardEnabled: true,
    tableManagementEnabled: true,
      callManagementEnabled: true,
      pickupQueueEnabled: false,
    }),
    { orders: true, calls: true, tables: false, sales: false, pickup: false },
  );

  const disabledAccess = getStoreOperationAccess({
    accessRole: "owner",
    templateKey: "dining_aube_table_a",
    tableManagementEnabled: false,
    callManagementEnabled: false,
    pickupQueueEnabled: false,
  });
  assert.equal(hasAvailableStoreOperation(disabledAccess), false);
});

test("per-member operation overrides control each visible management surface", () => {
  const access = getStoreOperationAccess({
    accessRole: "manager",
    permissions: ["menu.read", "table.manage"],
    templateKey: "dining_aube_table_a",
    orderDashboardEnabled: true,
    tableManagementEnabled: true,
    callManagementEnabled: true,
    pickupQueueEnabled: false,
  });

  assert.deepEqual(access, {
    orders: false,
    calls: false,
    tables: true,
    sales: false,
    pickup: false,
  });
  assert.equal(isCurrentSmartCallOperationsSite({
    accessRole: "manager",
    permissions: ["menu.read", "table.manage"],
    templateKey: "dining_aube_table_a",
    menuSiteStatus: "published",
    lifecycleState: "active",
    lifecycleReason: "active",
    canPreview: true,
    orderDashboardEnabled: true,
    tableManagementEnabled: true,
    callManagementEnabled: true,
    pickupQueueEnabled: false,
  }), true);
});

test("operations list excludes inactive, unauthorized and unsupported menus", () => {
  const eligible = {
    accessRole: "owner" as const,
    templateKey: "dining_aube_table_a",
    menuSiteStatus: "published",
    lifecycleState: "active",
    lifecycleReason: "active",
    canPreview: true,
    orderDashboardEnabled: true,
    tableManagementEnabled: true,
    callManagementEnabled: true,
    pickupQueueEnabled: false,
  };

  assert.equal(isCurrentSmartCallOperationsSite(eligible), true);
  assert.equal(isCurrentSmartCallOperationsSite({ ...eligible, menuSiteStatus: "draft" }), false);
  assert.equal(isCurrentSmartCallOperationsSite({ ...eligible, lifecycleState: "expired_holding" }), false);
  assert.equal(isCurrentSmartCallOperationsSite({ ...eligible, templateKey: "cafe_design_a" }), true);
  assert.equal(isCurrentSmartCallOperationsSite({ ...eligible, templateKey: "display_menu_a" }), false);
  assert.equal(isCurrentSmartCallOperationsSite({ ...eligible, tableManagementEnabled: false }), true);
  assert.equal(isCurrentSmartCallOperationsSite({ ...eligible, callManagementEnabled: false }), true);
  assert.equal(isCurrentSmartCallOperationsSite({ ...eligible, accessRole: "viewer" }), false);
});

test("대기번호는 Display 메뉴판과 베이직·다이닝 매장 모두 쓴다 (2026-12-07)", () => {
  const eligible = {
    accessRole: "owner" as const,
    templateKey: "display_menu_a",
    menuSiteStatus: "published",
    lifecycleState: "active",
    lifecycleReason: "active",
    canPreview: true,
    tableManagementEnabled: false,
    callManagementEnabled: false,
    pickupQueueEnabled: true,
  };
  assert.equal(isCurrentPickupQueueOperationsSite(eligible), true);
  assert.equal(isCurrentPickupQueueOperationsSite({ ...eligible, templateKey: "dining_aube_table_a" }), isStoreOperationsTemplate("dining_aube_table_a"));
  assert.equal(isCurrentPickupQueueOperationsSite({ ...eligible, pickupQueueEnabled: false }), false);
  assert.equal(isCurrentPickupQueueOperationsSite({ ...eligible, accessRole: "viewer" }), false);
  assert.equal(isCurrentPickupQueueOperationsSite({ ...eligible, menuSiteStatus: "draft" }), false);
  assert.deepEqual(getStoreOperationAccess(eligible), {
    orders: false,
    calls: false,
    tables: false,
    sales: false,
    pickup: true,
  });
});

test("매출 조회는 sales.read와 주문 런타임이 필요하며 주문 조회 권한과 분리된다", () => {
  const input = { accessRole: "manager" as const, templateKey: "cafe_design_a", orderDashboardEnabled: true, tableManagementEnabled: true, callManagementEnabled: true, pickupQueueEnabled: false };
  const salesOnly = getStoreOperationAccess({ ...input, permissions: ["menu.read", "sales.read"] });
  assert.equal(salesOnly.sales, true); assert.equal(salesOnly.orders, false);
  assert.equal(getStoreOperationAccess({ ...input, permissions: ["menu.read", "order.read"] }).sales, false);
  assert.equal(getStoreOperationAccess({ ...input, orderDashboardEnabled: false }).sales, false);
});

test("음식 전달 방식: 저장값이 없으면 서빙, 대기번호는 모든 플랜", () => {
  assert.equal(readMenuOrderSettings({}).fulfillment, "serving");
  assert.equal(readMenuOrderSettings({ table_order: { fulfillment: "pickup" } }).fulfillment, "pickup");
  assert.equal(readMenuOrderSettings({ table_order: { fulfillment: "drone" } }).fulfillment, "serving");
  const saved = readMenuOrderSettings({ table_order: { fulfillment: "pickup", autoAccept: false } });
  const { fulfillment: _omit, ...withoutField } = readMenuOrderSettings({});
  void _omit;
  assert.equal(mergeMenuOrderSettingsSection(saved, withoutField, "orders").fulfillment, "pickup", "다른 폼 저장은 값을 지우지 않는다");
  assert.equal(mergeMenuOrderSettingsSection(saved, { ...withoutField, fulfillment: "serving" }, "orders").fulfillment, "serving");
  // 대기번호는 음식 전달 방식과 관계없이 모든 플랜 (2026-12-07)
  assert.equal(isPickupQueueSite("display_menu_a"), true);
  assert.equal(isPickupQueueSite("dining_aube_table_a"), DESIGN_MENU_FOCUS_POLICY.pickupQueue && isStoreOperationsTemplate("dining_aube_table_a"));
});
