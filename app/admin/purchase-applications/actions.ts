"use server";

import { revalidatePath } from "next/cache";

import { PurchaseApplicationError, reviewPurchaseApplication } from "@/lib/server/purchase-application-service";

/** 관리자 확인은 reviewPurchaseApplication 안에서 다시 한다. */
export async function reviewApplication(id: string, decision: { approve: true } | { approve: false; reason: string }): Promise<{ error?: string; emailed?: boolean }> {
  try {
    const { emailed } = await reviewPurchaseApplication(String(id), decision.approve === true ? { approve: true } : { approve: false, reason: String(decision.reason ?? "") });
    revalidatePath("/admin/purchase-applications");
    return { emailed };
  } catch (error) {
    if (!(error instanceof PurchaseApplicationError)) console.error("[purchase-application] review failed", error instanceof Error ? error.message : "unknown");
    return { error: error instanceof PurchaseApplicationError ? error.message : "처리하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
}
