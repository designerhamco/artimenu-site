import "server-only";

import { normalizeOrderManagementId } from "@/lib/order-management";
import {
  ALIMTALK_LOW_BALANCE_OPTIONS,
  getAlimtalkBalanceState,
  readOrderAlimtalkAutoSettings,
  type OrderAlimtalkAutoSettings,
  type OrderAlimtalkStatus,
} from "@/lib/order-ready-alimtalk";
import type { Database } from "@/lib/supabase/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireMenuSiteWriteAccess } from "@/lib/server/menu-site-access-service";
import { resolveMerchantAlimtalkConfig } from "./order-alimtalk-config-service";
import { getOrderAlimtalkPhone } from "./order-ready-alimtalk-provider";

/**
 * 조리 완료 알림톡 자동 발송 (renewal C step 4-4). Settings live in `menu_sites.settings.order_alimtalk`; the wallet is
 * the channel owner's. Callers check the screen's own permission first: this reads with the server client.
 */
export class OrderAlimtalkAutoError extends Error {}

export async function loadOrderAlimtalkStatus(menuSiteIdInput: string): Promise<OrderAlimtalkStatus> {
  const menuSiteId = normalizeOrderManagementId(menuSiteIdInput);
  const db = createAdminClient();
  const site = await db.from("menu_sites").select("settings").eq("id", menuSiteId).maybeSingle();
  const settings = readOrderAlimtalkAutoSettings(site.data?.settings);
  const config = site.error ? null : await resolveMerchantAlimtalkConfig(menuSiteId, db).catch(() => null);
  if (!config) return { ...settings, connected: false, balance: null };
  const [wallet, policy] = await Promise.all([
    db.from("alimtalk_wallets").select("balance,reserved,frozen").eq("owner_id", config.channelOwnerId).maybeSingle(),
    db.from("alimtalk_billing_policy").select("unit_price").eq("id", true).maybeSingle(),
  ]);
  if (wallet.error || policy.error || !policy.data?.unit_price) return { ...settings, connected: true, balance: null };
  return {
    ...settings,
    connected: true,
    balance: getAlimtalkBalanceState(
      { balance: wallet.data?.balance ?? 0, reserved: wallet.data?.reserved ?? 0, frozen: wallet.data?.frozen ?? false },
      policy.data.unit_price,
      settings.lowBalanceAlert,
    ),
  };
}

export async function saveOrderAlimtalkAutoSettings(menuSiteIdInput: string, input: { auto: unknown; lowBalanceAlert: unknown }): Promise<OrderAlimtalkAutoSettings> {
  const menuSiteId = normalizeOrderManagementId(menuSiteIdInput);
  const lowBalanceAlert = ALIMTALK_LOW_BALANCE_OPTIONS.find(option => option === Number(input.lowBalanceAlert));
  if (lowBalanceAlert === undefined || typeof input.auto !== "boolean") throw new OrderAlimtalkAutoError("알림톡 설정을 확인해 주세요.");
  const { context, supabase } = await requireMenuSiteWriteAccess(menuSiteId, "menu.edit", "menu_order_settings");
  if (!context.isOwner) throw new OrderAlimtalkAutoError("알림톡 자동 발송은 사장님만 바꿀 수 있어요.");
  const site = await supabase.from("menu_sites").select("settings, updated_at").eq("id", menuSiteId).single();
  if (site.error) throw new OrderAlimtalkAutoError("설정을 불러오지 못했어요. 다시 시도해 주세요.");
  const root = site.data.settings && typeof site.data.settings === "object" && !Array.isArray(site.data.settings)
    ? site.data.settings as Record<string, unknown> : {};
  const current = root.order_alimtalk && typeof root.order_alimtalk === "object" && !Array.isArray(root.order_alimtalk)
    ? root.order_alimtalk as Record<string, unknown> : {};
  const next = { auto: input.auto, lowBalanceAlert };
  let update = supabase.from("menu_sites")
    .update({ settings: { ...root, order_alimtalk: { ...current, ...next } } as Database["public"]["Tables"]["menu_sites"]["Update"]["settings"] })
    .eq("id", menuSiteId);
  update = site.data.updated_at ? update.eq("updated_at", site.data.updated_at) : update.is("updated_at", null);
  const saved = await update.select("id").maybeSingle();
  if (saved.error) throw new OrderAlimtalkAutoError("설정을 저장하지 못했어요. 다시 시도해 주세요.");
  if (!saved.data) throw new OrderAlimtalkAutoError("설정이 바뀌었어요. 새로고침 후 다시 시도해 주세요.");
  return next;
}

/**
 * After the kitchen's 조리 완료: when 자동 발송 is on, every finished order that left a phone number and never had a
 * message gets the 조리 완료 알림톡. Best effort: a failure (no balance, channel off…) only logs; the screens show it.
 */
export async function autoSendReadyAlimtalk({ menuSiteId, orderIds, actorUserId }: { menuSiteId: string; orderIds: string[]; actorUserId: string }) {
  if (orderIds.length === 0) return;
  const db = createAdminClient();
  const site = await db.from("menu_sites").select("settings").eq("id", menuSiteId).maybeSingle();
  if (site.error || !readOrderAlimtalkAutoSettings(site.data?.settings).auto) return;
  const orders = await db.from("menu_customer_orders").select("id, status, notification_phone")
    .eq("menu_site_id", menuSiteId).in("id", orderIds);
  if (orders.error) {
    console.warn("[order-alimtalk] auto read failed", { code: orders.error.code });
    return;
  }
  const { sendReadyAlimtalkAutomatically } = await import("./order-ready-alimtalk-service");
  const called: string[] = [];
  for (const order of orders.data ?? []) {
    if (order.status !== "ready" || !getOrderAlimtalkPhone(order.notification_phone)) continue;
    const attempt = await sendReadyAlimtalkAutomatically(menuSiteId, order.id, actorUserId)
      .catch(() => { console.warn("[order-alimtalk] auto send failed"); return null; });
    if (attempt && attempt.status !== "failed") called.push(order.id);
  }
  if (called.length > 0) {
    const { markPickupOrdersCalled } = await import("./pickup-queue-service");
    await markPickupOrdersCalled({ menuSiteId, orderIds: called, actorUserId });
  }
}
