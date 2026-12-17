import { ACCEPT_REMINDER_MINUTES, type AcceptReminderMinutes } from "./order-accept";
import { readStoreType, type MenuStoreType } from "./store-type";
export type MenuOrderSettings = {
  orderEnabled: boolean;
  callEnabled: boolean;
  mobilePrepayVisible: boolean;
  postpayEnabled: boolean;
  orderableCourseIds: string[];
  customerCheckout?: "off" | "postpay" | "prepay" | "both";
  terminalOrderEnabled?: boolean;
  customerPhone?: "required" | "optional" | "hidden";
  /** 매장 태블릿·키오스크에서 손님 번호 받기 (2026-12-14). Missing = hidden, so shared devices keep asking nothing. */
  terminalPhone?: "required" | "optional" | "hidden";
  /** 자동 접수 (renewal C step 2): missing = on, so stores keep today's flow. */
  autoAccept?: boolean;
  /** 접수 안 된 주문 다시 알리기: 0 = 끔, else minutes. */
  acceptReminderMinutes?: AcceptReminderMinutes;
  /** 음식 전달 방식 (renewal C step 4-1), one per store: 서빙 = staff bring it, 픽업 = customers collect it. Missing = 서빙. */
  fulfillment?: MenuOrderFulfillment;
  /** 매장 유형 (2026-12-18): what the counter opens with. Missing = not chosen yet. */
  storeType?: MenuStoreType;
  /** When 주문/호출 받기 was switched off because no table took them (ISO time; 2026-12-14). Cleared when turned on again. */
  receptionAutoOff?: { orders?: string; calls?: string };
};
export type MenuOrderFulfillment = "serving" | "pickup";
export const DEFAULT_MENU_ORDER_SETTINGS: MenuOrderSettings = {
  orderEnabled: false,
  callEnabled: false,
  mobilePrepayVisible: false,
  postpayEnabled: true,
  orderableCourseIds: [],
};
/**
 * What a newly created menu starts with (2026-12-15, user: "새 메뉴판에만 적용"): orders wait at the counter (자동 접수 off) and
 * an unaccepted order rings again after 3 minutes. Written once into `settings.table_order` when the menu is created;
 * menus made before keep "missing = 자동 접수 on".
 */
export const NEW_MENU_TABLE_ORDER_SETTINGS = Object.freeze({ autoAccept: false, acceptReminderMinutes: 3 }) satisfies Pick<MenuOrderSettings, "autoAccept" | "acceptReminderMinutes">;
export const MENU_PREPAY_READY = false;
export type MenuOrderSettingsSection = "orders" | "calls";

export function mergeMenuOrderSettingsSection(
  current: MenuOrderSettings,
  next: MenuOrderSettings,
  section: MenuOrderSettingsSection,
): MenuOrderSettings {
  // Turning a feature on clears its "switched off by itself" note (2026-12-14).
  if (current.receptionAutoOff && (section === "calls" ? next.callEnabled : next.orderEnabled)) {
    const autoOff = { ...current.receptionAutoOff };
    delete autoOff[section];
    current = { ...current, receptionAutoOff: autoOff };
  }
  return section === "calls"
    ? { ...current, callEnabled: next.callEnabled }
    : { ...current, orderEnabled: next.orderEnabled, postpayEnabled: true,
        mobilePrepayVisible: next.mobilePrepayVisible,
        ...(next.customerCheckout !== undefined ? { customerCheckout: next.customerCheckout } : {}),
        ...(next.terminalOrderEnabled !== undefined ? { terminalOrderEnabled: next.terminalOrderEnabled } : {}),
        ...(next.customerPhone !== undefined ? { customerPhone: next.customerPhone } : {}),
        ...(next.terminalPhone !== undefined ? { terminalPhone: next.terminalPhone } : {}),
        ...(next.autoAccept !== undefined ? { autoAccept: next.autoAccept } : {}),
        ...(next.acceptReminderMinutes !== undefined ? { acceptReminderMinutes: next.acceptReminderMinutes } : {}),
        ...(next.fulfillment !== undefined ? { fulfillment: next.fulfillment } : {}),
        ...(next.storeType !== undefined ? { storeType: next.storeType } : {}),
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
    terminalPhone: ["required", "optional", "hidden"].includes(String(value.terminalPhone))
      ? value.terminalPhone as MenuOrderSettings["terminalPhone"] : "hidden",
    autoAccept: value.autoAccept !== false,
    acceptReminderMinutes: ACCEPT_REMINDER_MINUTES.find(minutes => minutes === value.acceptReminderMinutes) ?? 0,
    fulfillment: value.fulfillment === "pickup" ? "pickup" : "serving",
    ...(readStoreType(value.storeType) ? { storeType: readStoreType(value.storeType) } : {}),
    ...(value.receptionAutoOff && typeof value.receptionAutoOff === "object" && !Array.isArray(value.receptionAutoOff) ? { receptionAutoOff: Object.fromEntries(
      (["orders", "calls"] as const).flatMap(key => { const at = (value.receptionAutoOff as Record<string, unknown>)[key]; return typeof at === "string" && !Number.isNaN(Date.parse(at)) ? [[key, at]] : []; })) } : {}),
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
