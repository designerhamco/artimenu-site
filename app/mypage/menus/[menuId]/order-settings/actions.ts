"use server";
import { revalidatePath } from "next/cache";
import { saveMenuOrderSettings } from "@/lib/server/menu-order-settings-service";
import { DEFAULT_MENU_ORDER_SETTINGS, readMenuOrderSettings } from "@/lib/menu-order-settings";
import { readStoreType } from "@/lib/store-type";
export type OrderSettingsState = {
  status: "idle" | "success" | "error";
  message: string;
};
export async function updateOrderSettings(
  _previous: OrderSettingsState,
  form: FormData,
): Promise<OrderSettingsState> {
  try {
    const id = String(form.get("menuId") ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(id))
      throw new Error("올바른 메뉴판 정보가 필요해요.");
    const section = form.get("section");
    if (section !== "orders" && section !== "calls") throw new Error("변경할 설정을 확인해 주세요.");
    const preferences=readMenuOrderSettings({table_order:{customerCheckout:form.get("customerCheckout"),terminalOrderEnabled:form.get("terminalOrderEnabled")==="on",customerPhone:form.get("customerPhone"),terminalPhone:form.get("terminalPhone")}});
    await saveMenuOrderSettings(id, {
      // 주문 받기 · 호출 받기 save by their own switch (updateOperationFeature); the service keeps the stored value here.
      orderEnabled: DEFAULT_MENU_ORDER_SETTINGS.orderEnabled,
      callEnabled: DEFAULT_MENU_ORDER_SETTINGS.callEnabled,
      mobilePrepayVisible: preferences.customerCheckout === "both" || preferences.customerCheckout === "prepay",
      postpayEnabled: true,
      orderableCourseIds: [], // Legacy IDs are preserved by the server merge; no per-course opt-in.
      customerCheckout: preferences.customerCheckout,
      terminalOrderEnabled: preferences.terminalOrderEnabled,
      customerPhone: preferences.customerPhone,
      ...(form.get("terminalPhone") !== null ? { terminalPhone: preferences.terminalPhone } : {}),
      // 주문 접수 (renewal C step 2): only forms that show the card send it, so other saves keep the stored value.
      ...(form.get("acceptSettingsPresent") === "1" ? {
        autoAccept: form.get("autoAccept") === "on",
        acceptReminderMinutes: readMenuOrderSettings({ table_order: { acceptReminderMinutes: Number(form.get("acceptReminderMinutes")) } }).acceptReminderMinutes,
      } : {}),
      // 음식 전달 방식 (renewal C step 4-1): same presence rule.
      ...(form.get("fulfillmentPresent") === "1" ? { fulfillment: form.get("fulfillment") === "pickup" ? "pickup" as const : "serving" as const } : {}),
      // 매장 유형 (2026-12-18): only a chosen value is written; nothing picked keeps "not chosen yet".
      ...(form.get("storeTypePresent") === "1" && readStoreType(form.get("storeType")) ? { storeType: readStoreType(form.get("storeType")) } : {}),
    }, section, { keepFeature: true });
    revalidatePath("/menu", "layout");
    revalidatePath("/mypage/operations");
    revalidatePath("/mypage/menus/" + id + "/order-settings");
    revalidatePath(`/mypage/menus/${id}/orders/settings`);
    revalidatePath(`/mypage/menus/${id}/calls/settings`);
    if (section === "orders") {
      revalidatePath(`/mypage/menus/${id}/orders`);
      revalidatePath(`/mypage/menus/${id}/kitchen`);
      revalidatePath(`/mypage/menus/${id}/pickup`);
    }
    return {
      status: "success",
      message:
        section === "calls" ? "호출 설정을 저장했어요." : "주문 설정을 저장했어요.",
    };
  } catch (e) {
    return {
      status: "error",
      message: e instanceof Error ? e.message : "설정을 저장하지 못했어요.",
    };
  }
}
