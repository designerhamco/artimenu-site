import {
  hasMenuSitePermission,
  type MenuSiteAccessRole,
  type MenuSitePermission,
} from "@/lib/menu-site-permissions";
import { isKnownTemplateKey } from "@/lib/templates";
import { getDiningTemplateFeatures } from "@/lib/dining-product-tiers";
import { isPickupQueueTemplate } from "@/lib/pickup-queue-runtime";
import { DESIGN_MENU_FOCUS_POLICY } from "@/lib/product-focus-policy";
import type { MenuOrderFulfillment } from "@/lib/menu-order-settings";

export type StoreOperationKey = "orders" | "calls" | "tables" | "sales" | "pickup";

export type StoreOperationAccess = Record<StoreOperationKey, boolean>;

export type StoreOperationsSiteEligibility = {
  accessRole: MenuSiteAccessRole;
  templateKey: string | null | undefined;
  menuSiteStatus: string | null | undefined;
  lifecycleState: string | null | undefined;
  lifecycleReason: string | null | undefined;
  canPreview: boolean;
  orderDashboardEnabled?: boolean;
  tableManagementEnabled: boolean;
  callManagementEnabled: boolean;
  pickupQueueEnabled: boolean;
  /** 음식 전달 방식 of a Basic/Dining store (renewal C step 4-1); only 픽업 stores get the pickup queue. */
  fulfillment?: MenuOrderFulfillment;
  permissions?: readonly MenuSitePermission[];
};

function hasOperationPermission(
  accessRole: MenuSiteAccessRole,
  permissions: readonly MenuSitePermission[] | undefined,
  permission: MenuSitePermission,
) {
  return permissions
    ? permissions.includes(permission)
    : hasMenuSitePermission(accessRole, permission);
}

export function isStoreOperationsTemplate(templateKey: string | null | undefined) {
  return DESIGN_MENU_FOCUS_POLICY.storeOperations
    && Boolean(templateKey && templateKey !== "display_menu_a" && isKnownTemplateKey(templateKey) && getDiningTemplateFeatures(templateKey).smartCall);
}

/**
 * Menus that use the pickup queue: Display menus (manual numbers, as before) and, since renewal C step 4-1,
 * Basic/Dining stores whose 음식 전달 방식 is 픽업. The runtime env gate still applies on top.
 */
export function isPickupQueueSite(templateKey: string | null | undefined, fulfillment?: MenuOrderFulfillment) {
  return isPickupQueueTemplate(templateKey)
    || (DESIGN_MENU_FOCUS_POLICY.pickupQueue && fulfillment === "pickup" && isStoreOperationsTemplate(templateKey));
}

export function getStoreOperationAccess({
  accessRole,
  templateKey,
  orderDashboardEnabled = false,
  tableManagementEnabled,
  callManagementEnabled,
  pickupQueueEnabled,
  fulfillment,
  permissions,
}: {
  accessRole: MenuSiteAccessRole;
  templateKey: string | null | undefined;
  orderDashboardEnabled?: boolean;
  tableManagementEnabled: boolean;
  callManagementEnabled: boolean;
  pickupQueueEnabled: boolean;
  fulfillment?: MenuOrderFulfillment;
  permissions?: readonly MenuSitePermission[];
}): StoreOperationAccess {
  if (!DESIGN_MENU_FOCUS_POLICY.storeOperations) {
    return {
      orders: false,
      calls: false,
      tables: false,
      sales: false,
      pickup: false,
    };
  }

  const smartCallTemplate = isStoreOperationsTemplate(templateKey);
  const pickupQueueTemplate = isPickupQueueSite(templateKey, fulfillment);
  if (!smartCallTemplate && !pickupQueueTemplate) {
    return {
      orders: false,
      calls: false,
      tables: false,
      sales: false,
      pickup: false,
    };
  }

  return {
    orders: smartCallTemplate && orderDashboardEnabled && hasOperationPermission(accessRole, permissions, "order.read"),
    calls: smartCallTemplate && callManagementEnabled && hasOperationPermission(accessRole, permissions, "call.manage"),
    tables: smartCallTemplate && tableManagementEnabled && hasOperationPermission(accessRole, permissions, "table.manage"),
    sales: smartCallTemplate && orderDashboardEnabled && hasOperationPermission(accessRole, permissions, "sales.read"),
    pickup: pickupQueueTemplate && pickupQueueEnabled && hasOperationPermission(accessRole, permissions, "pickup.manage"),
  };
}

export function hasAvailableStoreOperation(access: StoreOperationAccess) {
  return Object.values(access).some(Boolean);
}

export function isCurrentStoreOperationsMenu(site: {
  status: string;
  lifecycleState: string | null | undefined;
  canPreview: boolean;
}) {
  return (site.status === "draft" || site.status === "published")
    && site.lifecycleState === "active"
    && site.canPreview;
}

/** Configuration can precede publication; it never grants live operation access. */
export function canConfigureStoreOperationsSite(site: { isOwner: boolean; templateKey: string; status: string }) {
  return site.isOwner && site.status !== "archived" && isStoreOperationsTemplate(site.templateKey);
}

export function isCurrentSmartCallOperationsSite({
  accessRole,
  templateKey,
  menuSiteStatus,
  lifecycleState,
  lifecycleReason,
  canPreview,
  orderDashboardEnabled = false,
  tableManagementEnabled,
  callManagementEnabled,
  permissions,
}: StoreOperationsSiteEligibility) {
  return isStoreOperationsTemplate(templateKey)
    && menuSiteStatus === "published"
    && lifecycleState === "active"
    && lifecycleReason === "active"
    && canPreview
    && (
      (orderDashboardEnabled && hasOperationPermission(accessRole, permissions, "order.read"))
      || (callManagementEnabled && hasOperationPermission(accessRole, permissions, "call.manage"))
      || (tableManagementEnabled && hasOperationPermission(accessRole, permissions, "table.manage"))
    );
}

export function isCurrentPickupQueueOperationsSite({
  accessRole,
  templateKey,
  menuSiteStatus,
  lifecycleState,
  lifecycleReason,
  canPreview,
  fulfillment,
  permissions,
}: StoreOperationsSiteEligibility) {
  return isPickupQueueSite(templateKey, fulfillment)
    && menuSiteStatus === "published"
    && lifecycleState === "active"
    && lifecycleReason === "active"
    && canPreview
    && hasOperationPermission(accessRole, permissions, "pickup.manage");
}
