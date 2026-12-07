"use server";

import { revalidatePath } from "next/cache";

import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import {
  callPickupQueueEntry,
  createManualPickupQueueEntry,
  PickupQueueServiceError,
  transitionPickupQueueEntry,
} from "@/lib/server/pickup-queue-service";

export type PickupQueueActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function actionError(error: unknown, fallback: string): PickupQueueActionState {
  if (error instanceof PickupQueueServiceError || error instanceof MenuSiteAccessError) {
    return { status: "error", message: error.message };
  }
  return { status: "error", message: fallback };
}

export async function createPickupQueueAction(
  _previousState: PickupQueueActionState,
  formData: FormData,
): Promise<PickupQueueActionState> {
  const menuSiteId = formString(formData, "menuSiteId");
  try {
    await createManualPickupQueueEntry({
      menuSiteId,
      queueNumber: formString(formData, "queueNumber"),
    });
    revalidatePath(`/mypage/menus/${menuSiteId}/pickup`);
    return { status: "success", message: "번호를 등록했어요." };
  } catch (error) {
    return actionError(error, "대기번호를 등록하지 못했습니다.");
  }
}

export async function transitionPickupQueueAction(
  _previousState: PickupQueueActionState,
  formData: FormData,
): Promise<PickupQueueActionState> {
  const menuSiteId = formString(formData, "menuSiteId");
  const nextStatus = formString(formData, "nextStatus");
  try {
    await transitionPickupQueueEntry({
      menuSiteId,
      entryId: formString(formData, "entryId"),
      nextStatus,
    });
    revalidatePath(`/mypage/menus/${menuSiteId}/pickup`);
    return {
      status: "success",
      message: nextStatus === "completed" ? "픽업 완료로 처리했어요." : "대기번호를 취소했어요.",
    };
  } catch (error) {
    return actionError(error, "대기번호 상태를 변경하지 못했습니다.");
  }
}

/** 손님 부르기 (renewal C step 4-2): onto the board, plus 알림톡 when the order left a phone number. */
export async function callPickupQueueAction(
  _previousState: PickupQueueActionState,
  formData: FormData,
): Promise<PickupQueueActionState> {
  const menuSiteId = formString(formData, "menuSiteId");
  try {
    const result = await callPickupQueueEntry({ menuSiteId, entryId: formString(formData, "entryId") });
    revalidatePath(`/mypage/menus/${menuSiteId}/pickup`);
    if (result.alimtalk === "failed") {
      return { status: "error", message: `대기판에 띄웠어요. 알림톡은 보내지 못했어요: ${result.message ?? "다시 확인해 주세요."}` };
    }
    return {
      status: "success",
      message: result.alimtalk === "sent" || result.alimtalk === "pending" ? "알림톡을 보내고 대기판에 띄웠어요." : "대기판에 띄웠어요.",
    };
  } catch (error) {
    return actionError(error, "손님을 부르지 못했어요.");
  }
}
