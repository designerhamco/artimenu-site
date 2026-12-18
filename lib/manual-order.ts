import type { PostpayOrderCatalogItem } from "@/components/public-menu/order-call/types";
import type { PostpayOrderLineInput } from "@/lib/postpay-order-payload";
import { getApplicableOrderCustomization, getApplicableOrderOptionGroups } from "@/lib/menu-order-customization";

/** 품절 메뉴 are listed dimmed in 주문 받기 and cannot be added (the order catalog itself leaves them out). */
export type ManualOrderSoldOutItem = { id: string; name: string; price: number };
export type ManualOrderCategory = { id: string; name: string; items: PostpayOrderCatalogItem[]; soldOut?: ManualOrderSoldOutItem[] };
/** 결제 방식 in 주문 받기: 나중에 결제 (null) or 지금 받음, recorded as an outside payment right after the order. */
export type ManualOrderPayNow = "manual_cash" | "manual_card";

import type { OrderServiceMode } from "./order-service-mode";

export type ManualOrderSubmission = {
  /** The table's id; ignored for 매장 · 자리 미정 / 포장 (the server puts those on the store's counter point). */
  tableId: string;
  serviceMode?: OrderServiceMode;
  clientRequestId: string;
  lines: PostpayOrderLineInput[];
  notificationPhone: string;
  /** 주문 전체 요청사항 (optional, up to 300 characters). */
  requestText?: string;
  expectedTotal: number;
  payNow?: ManualOrderPayNow | null;
};

export type ManualOrderActions = {
  load: () => Promise<{ catalog: ManualOrderCategory[] } | { error: string }>;
  submit: (input: ManualOrderSubmission) => Promise<{ orderId: string; paid?: boolean; paymentError?: string } | { error: string; refreshCatalog?: boolean }>;
};

/** 주문 받기: a menu opens the option card when it has a group, product option or request field; otherwise one press adds it. */
export function manualItemNeedsOptions(item: PostpayOrderCatalogItem) {
  if (item.optionGroups.length) return true;
  const config = getApplicableOrderCustomization(item.customization, undefined);
  return config.choices.length > 0 || config.allowRequest || getApplicableOrderOptionGroups(item.customization, undefined).length > 0;
}
