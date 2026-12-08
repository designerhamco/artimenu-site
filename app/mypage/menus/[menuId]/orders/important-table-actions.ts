"use server";

import { revalidatePath } from "next/cache";

import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { setImportantTable } from "@/lib/server/important-table-service";
import { OrderManagementError } from "@/lib/server/order-management-service";

export type ImportantTableActionState = { status: "idle" | "success" | "error"; message: string };

/** 중요 테이블 on/off + memo from the order detail (store-operations renewal C). */
export async function setImportantTableAction(_previous: ImportantTableActionState, formData: FormData): Promise<ImportantTableActionState> {
  const menuSiteId = String(formData.get("menuSiteId") ?? "");
  const important = formData.get("important") === "on";
  try {
    await setImportantTable({ menuSiteId, tableId: formData.get("tableId"), important, memo: formData.get("memo") });
  } catch (error) {
    if (error instanceof OrderManagementError || error instanceof MenuSiteAccessError) return { status: "error", message: error.message };
    return { status: "error", message: "중요 표시를 저장하지 못했어요. 새로고침 후 다시 시도해 주세요." };
  }
  for (const path of [`/mypage/menus/${menuSiteId}/orders`, `/mypage/menus/${menuSiteId}/kitchen`, `/mypage/menus/${menuSiteId}/calls`, "/mypage/operations/orders", "/mypage/operations"]) revalidatePath(path);
  return { status: "success", message: important ? "중요 테이블로 표시했어요. 주문이 다 끝나면 저절로 꺼져요." : "중요 표시를 껐어요." };
}
