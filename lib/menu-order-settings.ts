import { ACCEPT_REMINDER_MINUTES, type AcceptReminderMinutes } from "./order-accept";
export type MenuOrderSettings = {
  orderEnabled: boolean;
  callEnabled: boolean;
  mobilePrepayVisible: boolean;
  postpayEnabled: boolean;
  orderableCourseIds: string[];
  customerCheckout?: "off" | "postpay" | "prepay" | "both";
  terminalOrderEnabled?: boolean;
  customerPhone?: "required" | "optional" | "hidden";
  /** 자동 접수 (renewal C step 2): missing = on, so stores keep today's flow. */
  autoAccept?: boolean;
  /** 접수 안 된 주문 다시 알리기: 0 = 끔, else minutes. */
  acceptReminderMinutes?: AcceptReminderMinutes;
  /** 음식 전달 방식 (renewal C step 4-1), one per store: 서빙 = staff bring it, 픽업 = customers collect it. Missing = 서빙. */
  fulfillment?: MenuOrderFulfillment;
};
export type MenuOrderFulfillment = "serving" | "pickup";
export const DEFAULT_MENU_ORDER_SETTINGS: MenuOrderSettings = {
  orderEnabled: false,
  callEnabled: false,
  mobilePrepayVisible: false,
  postpayEnabled: true,
  orderableCourseIds: [],
};
export const MENU_PREPAY_READY = false;
export type MenuOrderSettingsSection = "orders" | "calls";

export function mergeMenuOrderSettingsSection(
  current: MenuOrderSettings,
  next: MenuOrderSettings,
  section: MenuOrderSettingsSection,
): MenuOrderSettings {
  return section === "calls"
    ? { ...current, callEnabled: next.callEnabled }
    : { ...current, orderEnabled: next.orderEnabled, postpayEnabled: true,
        mobilePrepayVisible: next.mobilePrepayVisible,
        ...(next.customerCheckout !== undefined ? { customerCheckout: next.customerCheckout } : {}),
        ...(next.terminalOrderEnabled !== undefined ? { terminalOrderEnabled: next.terminalOrderEnabled } : {}),
        ...(next.customerPhone !== undefined ? { customerPhone: next.customerPhone } : {}),
        ...(next.autoAccept !== undefined ? { autoAccept: next.autoAccept } : {}),
        ...(next.acceptReminderMinutes !== undefined ? { acceptReminderMinutes: next.acceptReminderMinutes } : {}),
        ...(next.fulfillment !== undefined ? { fulfillment: next.fulfillment } : {}),
      };
}
export function readMenuOrderSettings(settings: unknown): MenuOrderSettings {
  const root =
    settings && typeof settings === "object" && !Array.isArray(settings)
      ? (settings as Record<string, unknown>)
      : {};
  const value =
    root.table_order &&
    typeof root.table_order === "object" &&
    !Array.isArray(root.table_order)
      ? (root.table_order as Record<string, unknown>)
      : {};
  const ids = Array.isArray(value.orderableCourseIds)
    ? value.orderableCourseIds.filter(
        (id): id is string =>
          typeof id === "string" &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
            id,
          ),
      )
    : [];
  return {
    orderEnabled: value.orderEnabled === true,
    callEnabled: value.callEnabled === true,
    mobilePrepayVisible: value.mobilePrepayVisible === true,
    postpayEnabled: value.postpayEnabled !== false,
    orderableCourseIds: [...new Set(ids)],
    customerCheckout: ["off", "postpay", "prepay", "both"].includes(String(value.customerCheckout))
      ? value.customerCheckout as MenuOrderSettings["customerCheckout"]
      : value.mobilePrepayVisible === true ? "both" : "postpay",
    terminalOrderEnabled: value.terminalOrderEnabled !== false,
    customerPhone: ["required", "optional", "hidden"].includes(String(value.customerPhone))
      ? value.customerPhone as MenuOrderSettings["customerPhone"] : "required",
    autoAccept: value.autoAccept !== false,
    acceptReminderMinutes: ACCEPT_REMINDER_MINUTES.find(minutes => minutes === value.acceptReminderMinutes) ?? 0,
    fulfillment: value.fulfillment === "pickup" ? "pickup" : "serving",
  };
}
export function getAllowedCheckoutModes(
  settings: MenuOrderSettings,
  channel: "customer" | "terminal",
) {
  return {
    postpay: settings.orderEnabled && settings.postpayEnabled && (channel === "terminal"
      ? settings.terminalOrderEnabled !== false
      : !["off", "prepay"].includes(settings.customerCheckout ?? "postpay")),
    prepayVisible:
      channel === "customer" &&
      settings.orderEnabled &&
      (settings.customerCheckout === "prepay" || settings.customerCheckout === "both"
        || (!settings.customerCheckout && settings.mobilePrepayVisible)),
    prepayAvailable: false as const,
  };
}
