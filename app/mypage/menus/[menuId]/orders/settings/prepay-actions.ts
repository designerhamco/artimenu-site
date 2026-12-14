"use server";

import { cookies } from "next/headers";
import { disconnectOrderPrepay, saveOrderPrepayKeys, startOrderPrepayTest } from "@/lib/server/order-prepay-provider-service";
import { PREPAY_TEST_COOKIE } from "@/lib/order-prepay-test-ticket";
import type { PrepayActionResult, PrepayKeysInput, PrepayTestStart } from "@/lib/order-prepay-provider";

export async function savePrepayKeysAction(menuId: string, input: PrepayKeysInput): Promise<PrepayActionResult> {
  try { return await saveOrderPrepayKeys(menuId, input); } catch { return { error: "키를 저장하지 못했어요. 다시 시도해 주세요." }; }
}

export async function disconnectPrepayAction(menuId: string): Promise<PrepayActionResult> {
  try { return await disconnectOrderPrepay(menuId); } catch { return { error: "연결을 끊지 못했어요. 다시 시도해 주세요." }; }
}

export async function startPrepayTestAction(menuId: string): Promise<PrepayTestStart> {
  try {
    const { ticket, ...start } = await startOrderPrepayTest(menuId);
    if (ticket) {
      (await cookies()).set(PREPAY_TEST_COOKIE, ticket, { httpOnly: true, secure: true, sameSite: "lax", path: `/mypage/menus/${menuId}/orders/settings`, maxAge: 30 * 60 });
    }
    return start;
  } catch {
    return { error: "테스트 결제를 시작하지 못했어요. 다시 시도해 주세요." };
  }
}
