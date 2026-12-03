import "server-only";

import { AI_FEATURE_CREDIT_COSTS, AI_FIRST_MENU_WELCOME_CREDITS, type AiCreditBalance, type AiFeatureKey } from "@/lib/ai-credits";
import { getMenuSiteAccessStateForMenuSite, MENU_SITE_INACTIVE_AI_MESSAGE } from "@/lib/server/menu-site-access-service";
import { createAdminClient } from "@/lib/supabase/admin";

type AdminClient = ReturnType<typeof createAdminClient>;

type AccountCreditBalanceRow = {
  id: string;
  user_id: string;
  granted_credits: number | null;
  purchased_credits: number | null;
  used_credits: number | null;
};

type MenuSiteOwnerRow = {
  id: string;
  user_id: string;
};

function isMissingAiCreditTable(error: { code?: string; message?: string } | null | undefined) {
  const message = error?.message ?? "";
  return error?.code === "42P01"
    || error?.code === "42703"
    || error?.code === "42883"
    || error?.code === "PGRST202"
    || message.includes("ai_account_credit_balances")
    || message.includes("ai_credit_transactions")
    || message.includes("does not exist");
}

function positiveInteger(value: number | null | undefined) {
  return Math.max(0, Math.floor(value ?? 0));
}

function emptyBalance(): AiCreditBalance {
  return toBalance(null);
}

function isAmbiguousColumnError(error: { code?: string; message?: string } | null | undefined) {
  return error?.code === "42702" || (error?.message ?? "").includes("column reference") && (error?.message ?? "").includes("is ambiguous");
}

function toBalance(row: Pick<AccountCreditBalanceRow, "granted_credits" | "purchased_credits" | "used_credits"> | null): AiCreditBalance {
  const accountGrantedCredits = positiveInteger(row?.granted_credits);
  const accountPurchasedCredits = positiveInteger(row?.purchased_credits);
  const accountUsedCredits = positiveInteger(row?.used_credits);
  const accountRemainingCredits = Math.max(0, accountGrantedCredits + accountPurchasedCredits - accountUsedCredits);

  return {
    accountGrantedCredits,
    accountPurchasedCredits,
    accountUsedCredits,
    accountRemainingCredits,
    totalRemainingCredits: accountRemainingCredits,
    includedCredits: accountGrantedCredits,
    purchasedCredits: accountPurchasedCredits,
    usedCredits: accountUsedCredits,
    remainingCredits: accountRemainingCredits,
  };
}

async function getMenuSiteOwner(adminSupabase: AdminClient, menuSiteId: string) {
  const { data, error } = await adminSupabase
    .from("menu_sites")
    .select("id, user_id")
    .eq("id", menuSiteId)
    .maybeSingle();

  if (error) throw new Error(`메뉴판 소유자 확인에 실패했습니다: ${error.message}`);
  return data as MenuSiteOwnerRow | null;
}

async function getAccountBalance(adminSupabase: AdminClient, userId: string) {
  const { data, error } = await adminSupabase
    .from("ai_account_credit_balances" as never)
    .select("id, user_id, granted_credits, purchased_credits, used_credits")
    .eq("user_id" as never, userId as never)
    .maybeSingle();

  if (error) {
    if (isMissingAiCreditTable(error)) return null;
    throw new Error(`계정 AI 크레딧 정보를 불러오지 못했습니다: ${error.message}`);
  }

  return data as unknown as AccountCreditBalanceRow | null;
}

export async function getAiCreditBalanceForMenuSite(menuSiteId: string): Promise<AiCreditBalance | null> {
  const adminSupabase = createAdminClient();
  const menuSite = await getMenuSiteOwner(adminSupabase, menuSiteId);
  if (!menuSite) return null;

  const accountBalance = await getAccountBalance(adminSupabase, menuSite.user_id);
  return accountBalance ? toBalance(accountBalance) : emptyBalance();
}

export async function getAiCreditBalanceForUser(userId: string): Promise<AiCreditBalance> {
  const adminSupabase = createAdminClient();
  const accountBalance = await getAccountBalance(adminSupabase, userId);
  return accountBalance ? toBalance(accountBalance) : emptyBalance();
}

export async function getAiCreditBalancesForMenuSites(menuSiteIds: string[]) {
  if (menuSiteIds.length === 0) return new Map<string, AiCreditBalance>();

  const adminSupabase = createAdminClient();
  const { data: menuSites, error: menuSitesError } = await adminSupabase
    .from("menu_sites")
    .select("id, user_id")
    .in("id", menuSiteIds);

  if (menuSitesError) throw new Error(`메뉴판 소유자 확인에 실패했습니다: ${menuSitesError.message}`);

  const ownerRows = (menuSites ?? []) as MenuSiteOwnerRow[];
  if (ownerRows.length === 0) return new Map<string, AiCreditBalance>();

  const userIds = Array.from(new Set(ownerRows.map((row) => row.user_id).filter(Boolean)));
  const { data, error } = await adminSupabase
    .from("ai_account_credit_balances" as never)
    .select("id, user_id, granted_credits, purchased_credits, used_credits")
    .in("user_id" as never, userIds as never);

  if (error) {
    if (isMissingAiCreditTable(error)) return new Map(ownerRows.map((row) => [row.id, emptyBalance()]));
    throw new Error(`계정 AI 크레딧 정보를 불러오지 못했습니다: ${error.message}`);
  }

  const accountBalanceByUserId = new Map<string, AccountCreditBalanceRow>();
  for (const row of (data ?? []) as unknown as AccountCreditBalanceRow[]) {
    if (row.user_id) accountBalanceByUserId.set(row.user_id, row);
  }

  const balances = new Map<string, AiCreditBalance>();
  for (const menuSite of ownerRows) {
    balances.set(menuSite.id, toBalance(accountBalanceByUserId.get(menuSite.user_id) ?? null));
  }

  return balances;
}

async function spendAiCreditsWithAccountBalanceFallback({
  adminSupabase,
  userId,
  menuSiteId,
  featureKey,
  cost,
}: {
  adminSupabase: AdminClient;
  userId: string;
  menuSiteId: string;
  featureKey: AiFeatureKey;
  cost: number;
}) {
  const accountBalance = await getAccountBalance(adminSupabase, userId);
  if (!accountBalance) {
    throw new Error("AI 크레딧이 부족합니다. 크레딧을 충전하면 계속 사용할 수 있습니다.");
  }

  const grantedCredits = positiveInteger(accountBalance.granted_credits);
  const purchasedCredits = positiveInteger(accountBalance.purchased_credits);
  const usedCreditsBefore = positiveInteger(accountBalance.used_credits);
  const totalCredits = grantedCredits + purchasedCredits;
  const remainingBefore = Math.max(0, totalCredits - usedCreditsBefore);

  if (remainingBefore < cost) {
    throw new Error("AI 크레딧이 부족합니다. 크레딧을 충전하면 계속 사용할 수 있습니다.");
  }

  const grantedRemainingBefore = Math.max(0, grantedCredits - usedCreditsBefore);
  const grantedCreditsUsed = Math.min(cost, grantedRemainingBefore);
  const purchasedCreditsUsed = cost - grantedCreditsUsed;
  const creditSource = grantedCreditsUsed === cost ? "granted" : grantedCreditsUsed === 0 ? "purchased" : "mixed";
  const usedCreditsAfter = usedCreditsBefore + cost;
  const remainingCredits = Math.max(0, totalCredits - usedCreditsAfter);

  const { data: updatedBalance, error: updateError } = await adminSupabase
    .from("ai_account_credit_balances" as never)
    .update({ used_credits: usedCreditsAfter, updated_at: new Date().toISOString() } as never)
    .eq("id" as never, accountBalance.id as never)
    .eq("used_credits" as never, usedCreditsBefore as never)
    .select("id" as never)
    .maybeSingle();

  if (updateError) {
    if (isMissingAiCreditTable(updateError)) {
      throw new Error("AI 크레딧 테이블 migration 적용이 필요합니다.");
    }
    throw new Error(updateError.message || "AI 크레딧 차감에 실패했습니다.");
  }

  if (!updatedBalance) {
    throw new Error("AI 크레딧 차감 중 잔액이 변경되었습니다. 다시 시도해주세요.");
  }

  const { error: insertError } = await adminSupabase.from("ai_credit_transactions" as never).insert({
    user_id: userId,
    menu_site_id: menuSiteId,
    transaction_type: "usage",
    credit_source: creditSource,
    feature_key: featureKey,
    credit_amount: -cost,
    balance_after: remainingCredits,
    account_balance_after: remainingCredits,
    included_credits_used: grantedCreditsUsed,
    purchased_credits_used: purchasedCreditsUsed,
    metadata: { fallback: "consume_ai_account_credits_ambiguous_column" },
  } as never);

  if (insertError) {
    await adminSupabase
      .from("ai_account_credit_balances" as never)
      .update({ used_credits: usedCreditsBefore, updated_at: new Date().toISOString() } as never)
      .eq("id" as never, accountBalance.id as never)
      .eq("used_credits" as never, usedCreditsAfter as never);

    throw new Error(insertError.message || "AI 크레딧 사용 내역 저장에 실패했습니다.");
  }

  const latestAccountBalance = await getAccountBalance(adminSupabase, userId);
  const latestBalance = latestAccountBalance ? toBalance(latestAccountBalance) : null;

  return {
    cost,
    usedCredits: latestBalance?.usedCredits ?? usedCreditsAfter,
    totalCredits: latestBalance ? latestBalance.usedCredits + latestBalance.remainingCredits : totalCredits,
    remainingCredits: latestBalance?.remainingCredits ?? remainingCredits,
  };
}

export async function grantAiWelcomeCreditsForFirstMenuCreation({
  adminSupabase = createAdminClient(),
  userId,
  menuSiteId,
}: {
  adminSupabase?: AdminClient;
  userId: string;
  menuSiteId: string;
}) {
  const { data, error } = await adminSupabase.rpc("grant_ai_first_menu_welcome_credits", {
    p_user_id: userId,
    p_menu_site_id: menuSiteId,
  });

  if (error) {
    if (isMissingAiCreditTable(error)) {
      return {
        ok: false,
        missingTable: true,
        welcomeCredits: AI_FIRST_MENU_WELCOME_CREDITS,
        creditedAmount: 0,
        alreadyProcessed: false,
        skippedReason: null,
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
        },
      };
    }
    throw Object.assign(new Error(error.message || "AI 크레딧 기본 지급에 실패했습니다."), {
      code: error.code,
      details: error.details,
      hint: error.hint,
    });
  }

  const result = Array.isArray(data) ? data[0] : data;
  const alreadyProcessed = Boolean((result as { already_processed?: unknown } | null)?.already_processed);
  const creditedAmount = typeof (result as { credited_amount?: unknown } | null)?.credited_amount === "number"
    ? (result as { credited_amount: number }).credited_amount
    : 0;
  const skippedReason = typeof (result as { skipped_reason?: unknown } | null)?.skipped_reason === "string"
    ? (result as { skipped_reason: string }).skipped_reason
    : null;

  return {
    ok: true,
    missingTable: false,
    welcomeCredits: AI_FIRST_MENU_WELCOME_CREDITS,
    creditedAmount,
    alreadyProcessed,
    skippedReason,
  };
}

export async function purchaseAiCredits({
  adminSupabase,
  userId,
  menuSiteId,
  credits,
  productKey,
  paymentId,
  orderId,
}: {
  adminSupabase: AdminClient;
  userId: string;
  menuSiteId?: string | null;
  credits: number;
  productKey: string;
  paymentId: string;
  orderId?: string | null;
}) {
  const { error } = await adminSupabase.rpc("grant_ai_account_credits" as never, {
    p_user_id: userId,
    p_context_menu_site_id: menuSiteId || null,
    p_product_key: productKey,
    p_payment_id: paymentId,
    p_order_id: orderId || null,
    p_credits: credits,
  } as never);

  if (error) {
    if (isMissingAiCreditTable(error)) {
      throw Object.assign(new Error("AI 크레딧 테이블 migration 적용이 필요합니다."), {
        code: error.code,
        details: error.details,
        hint: error.hint,
      });
    }
    throw Object.assign(new Error(error.message || "AI 크레딧 충전에 실패했습니다."), {
      code: error.code,
      details: error.details,
      hint: error.hint,
    });
  }

  const accountBalance = await getAccountBalance(adminSupabase, userId);
  return accountBalance ? toBalance(accountBalance) : emptyBalance();
}

export async function spendAiCredits({
  userId,
  menuSiteId,
  featureKey,
  cost: costOverride,
}: {
  userId: string;
  menuSiteId: string;
  featureKey: AiFeatureKey;
  /** Only for features priced by quantity (full translation = one credit per language); never above the listed price. */
  cost?: number;
}) {
  const listedCost = AI_FEATURE_CREDIT_COSTS[featureKey];
  const cost = typeof costOverride === "number" && Number.isInteger(costOverride) && costOverride >= 1 ? Math.min(listedCost, costOverride) : listedCost;
  const adminSupabase = createAdminClient();
  const accessState = await getMenuSiteAccessStateForMenuSite({ menuSiteId, userId });
  if (!accessState?.canUseAi) {
    throw new Error(MENU_SITE_INACTIVE_AI_MESSAGE);
  }

  const { data, error } = await adminSupabase.rpc("consume_ai_account_credits" as never, {
    p_user_id: userId,
    p_menu_site_id: menuSiteId,
    p_feature_key: featureKey,
    p_credit_cost: cost,
    p_metadata: {},
  } as never);

  if (error) {
    if (isMissingAiCreditTable(error)) {
      throw new Error("AI 크레딧 테이블 migration 적용이 필요합니다.");
    }
    if (isAmbiguousColumnError(error)) {
      return spendAiCreditsWithAccountBalanceFallback({
        adminSupabase,
        userId,
        menuSiteId,
        featureKey,
        cost,
      });
    }
    throw new Error(error.message || "AI 크레딧 차감에 실패했습니다.");
  }

  const result = Array.isArray(data) ? data[0] : data;
  const remainingCredits = typeof (result as { remaining_credits?: unknown } | null)?.remaining_credits === "number"
    ? (result as { remaining_credits: number }).remaining_credits
    : null;

  if (remainingCredits === null) {
    throw new Error("AI 크레딧이 부족합니다. 크레딧을 충전하면 계속 사용할 수 있습니다.");
  }

  const usedCredits = typeof (result as { used_credits?: unknown } | null)?.used_credits === "number"
    ? (result as { used_credits: number }).used_credits
    : cost;
  const latestAccountBalance = await getAccountBalance(adminSupabase, userId);
  const latestBalance = latestAccountBalance ? toBalance(latestAccountBalance) : null;

  return {
    cost,
    usedCredits: latestBalance?.usedCredits ?? usedCredits,
    totalCredits: latestBalance ? latestBalance.usedCredits + latestBalance.remainingCredits : remainingCredits + usedCredits,
    remainingCredits: latestBalance?.remainingCredits ?? remainingCredits,
  };
}
