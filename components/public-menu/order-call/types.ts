import { isDisplayMenuTemplate } from "@/lib/display-template-keys";
import type { PrepayReturn } from "@/lib/order-prepay-checkout";
import type { MenuOrderCustomization } from "@/lib/menu-order-customization";
import { isKnownTemplateKey } from "@/lib/templates";
import { readMenuOrderSettings } from "@/lib/menu-order-settings";
import type { StaffCallItem } from "@/lib/call-items";
import { getDiningTemplateFeatures } from "@/lib/dining-product-tiers";

export type OrderCallEntryMode = "locked" | "preview" | "active";
export type OrderCheckoutMode = "postpay" | "prepay";

export type PostpayOrderCatalogOptionValue = {
  id: string;
  name: string;
  priceDelta: number;
  /** The stored Korean name when `name` is translated; saved orders keep it. */
  sourceName?: string;
  priceColumnId?: string;
};

export type PostpayOrderCatalogOptionGroup = {
  id: string;
  name: string;
  isRequired: boolean;
  minSelections: number;
  maxSelections: number;
  values: PostpayOrderCatalogOptionValue[];
};

export type PostpayOrderCatalogItem = {
  id: string;
  /** In the menu language. */
  name: string;
  /** The stored (Korean) name when it differs from `name`: saved orders carry this one. */
  sourceName?: string;
  price: number;
  imageUrl?: string;
  optionGroups: PostpayOrderCatalogOptionGroup[];
  customization?: MenuOrderCustomization;
};

export type OrderCallEntryConfig = {
  mode: OrderCallEntryMode;
  orderEnabled: boolean;
  callEnabled: boolean;
  hasValidTableSession: boolean;
  orderingOpen: boolean;
  languageSlotEnabled: boolean;
  storeName?: string;
  tableLabel?: string;
  cartCount?: number;
  menuSiteId?: string;
  cartScope?: string;
  orderCatalog?: PostpayOrderCatalogItem[];
  /** 이 목록의 가격이 다음에 바뀔 때까지 남은 시간(기간할인 시작 · 끝). */
  priceChangesInMs?: number | null;
  checkoutMode?: OrderCheckoutMode;
  checkoutModes?: OrderCheckoutMode[];
  /** 선결제를 실제로 받을 수 있다(스위치 · 확인된 키). 아니면 '지금 결제'를 열지 않는다. */
  prepayReady?: boolean;
  /** 토스 결제창에서 돌아온 결과 (?prepay=…). */
  prepayResult?: PrepayReturn | null;
  previewOnly?: boolean;
  callItems?: StaffCallItem[];
  /** The owner's own translations of option and call item names in the menu language, by Korean name. */
  optionCopy?: Record<string, string>;
  callCopy?: Record<string, string>;
  pointKind?: "table" | "kiosk";
  channel?: "customer" | "terminal";
  orderExpiresAt?: string | null;
  customerPhone?: "required" | "optional" | "hidden";
};

export type OrderCallEntryVisibility = {
  showHeader: boolean;
  showLanguage: boolean;
  showTableLabel: boolean;
  showCall: boolean;
  showCart: boolean;
};

export type PublicOrderCallCapabilityState = {
  supportsExperience: boolean;
  orderEnabled: boolean;
  callEnabled: boolean;
};

export const LOCKED_ORDER_CALL_ENTRY_CONFIG: OrderCallEntryConfig = {
  mode: "locked",
  orderEnabled: false,
  callEnabled: false,
  hasValidTableSession: false,
  orderingOpen: false,
  languageSlotEnabled: false,
};

export function getLockedOrderCallEntryConfig(
  config: Pick<OrderCallEntryConfig, "storeName"> = {}
): OrderCallEntryConfig {
  return {
    ...LOCKED_ORDER_CALL_ENTRY_CONFIG,
    ...config,
  };
}

export function getOrderCallEntryVisibility(config: OrderCallEntryConfig): OrderCallEntryVisibility {
  const showHeader = config.mode !== "locked";
  const hasValidTableSession = showHeader && config.hasValidTableSession;

  return {
    showHeader,
    showLanguage: showHeader && config.languageSlotEnabled,
    showTableLabel: hasValidTableSession && Boolean(config.tableLabel?.trim()),
    showCall: hasValidTableSession && config.callEnabled,
    showCart: hasValidTableSession && config.orderEnabled && config.orderingOpen,
  };
}

export function hasPrepayCheckout(config: Pick<OrderCallEntryConfig, "checkoutMode" | "checkoutModes">) {
  return config.checkoutMode === "prepay" || Boolean(config.checkoutModes?.includes("prepay"));
}

export function supportsOrderCallExperienceShell(templateKey: string | null | undefined) {
  return typeof templateKey === "string" && isKnownTemplateKey(templateKey) && !isDisplayMenuTemplate(templateKey);
}

export function getPublicOrderCallCapabilityState({
  templateKey,
  planType,
  hasValidTableSession,
  callRuntimeEnabled,
  postpayOrderRuntimeEnabled,
  settings,
}: {
  settings?: unknown;
  templateKey: string | null | undefined;
  planType: string | null | undefined;
  hasValidTableSession: boolean;
  postpayOrderRuntimeEnabled: boolean;
  callRuntimeEnabled: boolean;
}): PublicOrderCallCapabilityState {
  const preferences = readMenuOrderSettings(settings);
  const supportsExperience = supportsOrderCallExperienceShell(templateKey);
  const diningFeatures = getDiningTemplateFeatures(templateKey);
  const canUseBusinessTableFeatures = supportsExperience
    && hasValidTableSession
    && planType === "business_basic";

  return {
    supportsExperience,
    // Runtime allowlist + signed table session + explicit owner opt-in are all required.
    orderEnabled: canUseBusinessTableFeatures && postpayOrderRuntimeEnabled && preferences.orderEnabled && preferences.postpayEnabled,
    callEnabled: canUseBusinessTableFeatures && diningFeatures.smartCall && callRuntimeEnabled && preferences.callEnabled,
  };
}

export function buildPublicOrderCallEntryConfig({
  capabilityState,
  menuSiteId,
  storeName,
  tableSession,
  cartScope,
  orderCatalog,
  callItems,
}: {
  capabilityState: PublicOrderCallCapabilityState;
  menuSiteId: string;
  storeName: string;
  tableSession: { id: string; tableLabel: string; pointKind?: "table" | "kiosk"; orderAllowed?: boolean; callAllowed?: boolean; channel?: "customer" | "terminal"; orderExpiresAt?: string | null } | null;
  cartScope: string | undefined;
  orderCatalog: PostpayOrderCatalogItem[];
  callItems?: StaffCallItem[];
}): OrderCallEntryConfig | undefined {
  if (!capabilityState.supportsExperience || !tableSession) return undefined;

  return {
    mode: "active",
    orderEnabled: capabilityState.orderEnabled && tableSession.orderAllowed !== false,
    callEnabled: capabilityState.callEnabled && tableSession.callAllowed !== false,
    hasValidTableSession: true,
    orderingOpen: capabilityState.orderEnabled && tableSession.orderAllowed !== false,
    languageSlotEnabled: true,
    storeName,
    tableLabel: tableSession.tableLabel,
    menuSiteId,
    cartScope,
    orderCatalog,
    callItems,
    pointKind: tableSession.pointKind,
    channel: tableSession.channel ?? "customer",
    orderExpiresAt: tableSession.orderExpiresAt,
  };
}
