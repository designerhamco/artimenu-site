import { isDisplayMenuTemplate } from "./display-template-keys";
import {
  hasMenuSitePermission,
  type MenuSiteAccessRole,
  type MenuSitePermission,
} from "@/lib/menu-site-permissions";
import { isKnownTemplateKey } from "@/lib/templates";
import { getDiningTemplateFeatures } from "@/lib/dining-product-tiers";
import { isPickupQueueTemplate } from "@/lib/pickup-queue-runtime";
import { DESIGN_MENU_FOCUS_POLICY } from "@/lib/product-focus-policy";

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
    && Boolean(templateKey && !isDisplayMenuTemplate(templateKey) && isKnownTemplateKey(templateKey) && getDiningTemplateFeatures(templateKey).smartCall);
}

/**
 * Menus that may use the pickup queue (2026-12-07, user: every plan): Display menus and every Basic/Dining store.
 * 음식 전달 방식 = 픽업 only decides, from step 4-2, whether finished orders flow into it by themselves.
 */
export function isPickupQueueSite(templateKey: string | null | undefined) {
  return isPickupQueueTemplate(templateKey)
    || (DESIGN_MENU_FOCUS_POLICY.pickupQueue && isStoreOperationsTemplate(templateKey));
}

export function getStoreOperationAccess({
  accessRole,
  templateKey,
  orderDashboardEnabled = false,
  tableManagementEnabled,
  callManagementEnabled,
  pickupQueueEnabled,
  permissions,
}: {
  accessRole: MenuSiteAccessRole;
  templateKey: string | null | undefined;
  orderDashboardEnabled?: boolean;
  tableManagementEnabled: boolean;
  callManagementEnabled: boolean;
  pickupQueueEnabled: boolean;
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
  const pickupQueueTemplate = isPickupQueueSite(templateKey);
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
  pickupQueueEnabled,
  permissions,
}: StoreOperationsSiteEligibility) {
  return isPickupQueueSite(templateKey)
    && pickupQueueEnabled
    && menuSiteStatus === "published"
    && lifecycleState === "active"
    && lifecycleReason === "active"
    && canPreview
    && hasOperationPermission(accessRole, permissions, "pickup.manage");
}
