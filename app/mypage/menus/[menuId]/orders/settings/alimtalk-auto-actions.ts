"use server";
import { revalidatePath } from "next/cache";
import type { OrderAlimtalkAutoSettings } from "@/lib/order-ready-alimtalk";
import { OrderAlimtalkAutoError, saveOrderAlimtalkAutoSettings } from "@/lib/server/order-alimtalk-auto-service";

export async function updateOrderAlimtalkAutoSettings(menuId: string, input: OrderAlimtalkAutoSettings) {
  try {
    const settings = await saveOrderAlimtalkAutoSettings(menuId, { auto: input?.auto, lowBalanceAlert: input?.lowBalanceAlert });
    revalidatePath(`/mypage/menus/${menuId}/orders/settings`);
    revalidatePath(`/mypage/menus/${menuId}/orders`);
    revalidatePath(`/mypage/menus/${menuId}/pickup`);
    revalidatePath("/mypage/operations");
    return { settings };
  } catch (error) {
    return { error: error instanceof OrderAlimtalkAutoError ? error.message : "설정을 저장하지 못했어요. 다시 시도해 주세요." };
  }
}
