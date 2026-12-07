import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getPublicMenuDataBySlug } from "@/lib/menu-page-data";
import {
  assertPickupQueueTransition,
  getPickupQueueNextStatus,
  normalizePickupQueueId,
  normalizePickupQueueNumber,
  PickupQueueInputError,
  type PickupQueueStatus,
} from "@/lib/pickup-queue";
import {
  isPickupQueueRuntimeEnabledForSite,
} from "@/lib/pickup-queue-runtime";
import { isPickupQueueSite, isStoreOperationsTemplate } from "@/lib/operations-dashboard";
import { readMenuOrderSettings } from "@/lib/menu-order-settings";
import { getOrderAlimtalkPhone } from "@/lib/server/order-ready-alimtalk-provider";
import { resolveMerchantAlimtalkConfig } from "@/lib/server/order-alimtalk-config-service";
import { resolvePickupBoardTheme, type PickupBoardTheme } from "@/lib/pickup-board-theme";
import {
  requireMenuSitePermission,
  requireMenuSiteWriteAccess,
} from "@/lib/server/menu-site-access-service";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/types";

type PickupQueueRow = {
  id: string;
  menu_site_id: string;
  business_date: string;
  queue_number: number;
  status: string;
  source: string;
  external_order_ref: string | null;
  order_id: string | null;
  created_by: string;
  updated_by: string;
  ready_by: string | null;
  completed_by: string | null;
  cancelled_by: string | null;
  ready_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
};

type PickupQueueDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Database["public"]["Tables"] & {
      menu_pickup_queue_entries: {
        Row: PickupQueueRow;
        Insert: {
          id?: string;
          menu_site_id: string;
          business_date?: string;
          queue_number: number;
          status?: string;
          source?: string;
          external_order_ref?: string | null;
          order_id?: string | null;
          created_by: string;
          updated_by: string;
          ready_by?: string | null;
          completed_by?: string | null;
          cancelled_by?: string | null;
          ready_at?: string | null;
          completed_at?: string | null;
          cancelled_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<PickupQueueRow>;
        Relationships: [];
      };
    };
  };
};

export type PickupQueueEntry = {
  id: string;
  queueNumber: number;
  /** 주문 번호 = 대기번호 (renewal C step 4-2): set when the entry came from a finished order. */
  orderId: string | null;
  /** The order left a phone number and this store can send 알림톡, so 손님 부르기 also sends one. */
  canAlimtalk: boolean;
  status: PickupQueueStatus;
  nextStatus: "ready" | "completed" | null;
  createdAt: string;
  readyAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
};

/** An order of a 픽업 store still in the kitchen (만드는 중); it joins the queue at 조리 완료. */
export type PickupCookingOrder = { id: string; orderNumber: number; status: string; createdAt: string };

export type PickupQueueDashboardData = {
  menuSite: { id: string; name: string; slug: string };
  businessDate: string;
  entries: PickupQueueEntry[];
  /** 음식 전달 방식 = 픽업 (renewal C step 4-1/4-2): finished orders flow into the queue by themselves. */
  pickupOrders: boolean;
  cooking: PickupCookingOrder[];
};

export type PublicPickupQueueData = {
  menuSite: { id: string; name: string; slug: string; templateKey: string };
  theme: PickupBoardTheme;
  businessDate: string;
  refreshedAtLabel: string;
  waitingNumbers: number[];
  readyNumbers: number[];
};

type DatabaseError = { code?: string; message?: string };

export class PickupQueueServiceError extends Error {
  constructor(
    public readonly code:
      | "INVALID_INPUT"
      | "QUEUE_UNAVAILABLE"
      | "QUEUE_NOT_FOUND"
      | "QUEUE_CONFLICT"
      | "QUEUE_READ_FAILED"
      | "QUEUE_WRITE_FAILED",
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "PickupQueueServiceError";
  }
}

function pickupClient() {
  return createAdminClient() as unknown as SupabaseClient<PickupQueueDatabase>;
}

function getKstBusinessDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day) {
    throw new PickupQueueServiceError("QUEUE_READ_FAILED", "영업일을 확인하지 못했습니다.", 500);
  }
  return `${year}-${month}-${day}`;
}

function getKstTimeLabel(now = new Date()) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);
}

function normalizeId(value: unknown) {
  try {
    return normalizePickupQueueId(value);
  } catch (error) {
    if (error instanceof PickupQueueInputError) {
      throw new PickupQueueServiceError("INVALID_INPUT", error.message, 400);
    }
    throw error;
  }
}

function normalizeNumber(value: unknown) {
  try {
    return normalizePickupQueueNumber(value);
  } catch (error) {
    if (error instanceof PickupQueueInputError) {
      throw new PickupQueueServiceError("INVALID_INPUT", error.message, 400);
    }
    throw error;
  }
}

function failRead(error: DatabaseError | null): never {
  console.warn("[pickup-queue] read failed", { code: error?.code ?? "unknown", message: error?.message ?? "unknown" });
  throw new PickupQueueServiceError("QUEUE_READ_FAILED", "대기번호 정보를 불러오지 못했습니다.", 500);
}

function failWrite(error: DatabaseError | null): never {
  console.warn("[pickup-queue] write failed", { code: error?.code ?? "unknown", message: error?.message ?? "unknown" });
  if (error?.code === "23505") {
    throw new PickupQueueServiceError("QUEUE_CONFLICT", "오늘 이미 사용 중인 대기번호입니다.", 409);
  }
  throw new PickupQueueServiceError("QUEUE_WRITE_FAILED", "대기번호를 변경하지 못했습니다.", 500);
}

function assertRuntime(menuSiteId: string) {
  if (!isPickupQueueRuntimeEnabledForSite(menuSiteId)) {
    throw new PickupQueueServiceError(
      "QUEUE_UNAVAILABLE",
      "대기번호 기능을 지금 쓸 수 없어요.",
      403,
    );
  }
}

async function assertDisplayMenuSite(menuSiteId: string) {
  const result = await pickupClient()
    .from("menu_sites")
    .select("id, name, slug, template_key, settings")
    .eq("id", menuSiteId)
    .maybeSingle();
  if (result.error) failRead(result.error);
  if (!result.data) {
    throw new PickupQueueServiceError("QUEUE_NOT_FOUND", "메뉴판을 찾을 수 없습니다.", 404);
  }
  if (!isPickupQueueSite(result.data.template_key)) {
    throw new PickupQueueServiceError("QUEUE_UNAVAILABLE", "이 메뉴판에서는 대기번호를 쓸 수 없어요.", 403);
  }
  return {
    id: result.data.id, name: result.data.name, slug: result.data.slug,
    pickupOrders: isStoreOperationsTemplate(result.data.template_key) && readMenuOrderSettings(result.data.settings).fulfillment === "pickup",
  };
}

function toEntry(row: PickupQueueRow, canAlimtalk = false): PickupQueueEntry {
  const status = row.status as PickupQueueStatus;
  return {
    id: row.id,
    queueNumber: Number(row.queue_number),
    orderId: row.order_id,
    canAlimtalk,
    status,
    nextStatus: getPickupQueueNextStatus(status),
    createdAt: row.created_at,
    readyAt: row.ready_at,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
  };
}

export async function listPickupQueueDashboard(menuSiteIdValue: unknown): Promise<PickupQueueDashboardData> {
  const menuSiteId = normalizeId(menuSiteIdValue);
  assertRuntime(menuSiteId);
  await requireMenuSitePermission(menuSiteId, "pickup.manage");
  const { pickupOrders, ...menuSite } = await assertDisplayMenuSite(menuSiteId);
  const businessDate = getKstBusinessDate();
  const result = await pickupClient()
    .from("menu_pickup_queue_entries")
    .select("*")
    .eq("menu_site_id", menuSiteId)
    .eq("business_date", businessDate)
    .order("created_at", { ascending: false })
    .limit(200);
  if (result.error) failRead(result.error);
  const rows = result.data ?? [];
  const phones = await loadOrderPhones(menuSiteId, rows.flatMap((row) => row.status === "waiting" && row.order_id ? [row.order_id] : []));
  return {
    menuSite, businessDate, pickupOrders,
    entries: rows.map((row) => toEntry(row, Boolean(row.order_id && phones.has(row.order_id)))),
    cooking: pickupOrders ? await loadCookingOrders(menuSiteId, businessDate) : [],
  };
}

export async function createManualPickupQueueEntry({
  menuSiteId: menuSiteIdValue,
  queueNumber: queueNumberValue,
}: {
  menuSiteId: unknown;
  queueNumber: unknown;
}) {
  const menuSiteId = normalizeId(menuSiteIdValue);
  const queueNumber = normalizeNumber(queueNumberValue);
  assertRuntime(menuSiteId);
  const { context } = await requireMenuSiteWriteAccess(menuSiteId, "pickup.manage", "pickup_queue_create");
  await assertDisplayMenuSite(menuSiteId);
  const result = await pickupClient()
    .from("menu_pickup_queue_entries")
    .insert({
      menu_site_id: menuSiteId,
      business_date: getKstBusinessDate(),
      queue_number: queueNumber,
      source: "manual",
      created_by: context.actorUserId,
      updated_by: context.actorUserId,
    })
    .select("*")
    .single();
  if (result.error) failWrite(result.error);
  return toEntry(result.data);
}

export async function transitionPickupQueueEntry({
  menuSiteId: menuSiteIdValue,
  entryId: entryIdValue,
  nextStatus,
}: {
  menuSiteId: unknown;
  entryId: unknown;
  nextStatus: unknown;
}) {
  const menuSiteId = normalizeId(menuSiteIdValue);
  const entryId = normalizeId(entryIdValue);
  assertRuntime(menuSiteId);
  const { context } = await requireMenuSiteWriteAccess(menuSiteId, "pickup.manage", "pickup_queue_transition");
  await assertDisplayMenuSite(menuSiteId);
  const supabase = pickupClient();
  const currentResult = await supabase
    .from("menu_pickup_queue_entries")
    .select("*")
    .eq("menu_site_id", menuSiteId)
    .eq("id", entryId)
    .maybeSingle();
  if (currentResult.error) failRead(currentResult.error);
  if (!currentResult.data) {
    throw new PickupQueueServiceError("QUEUE_NOT_FOUND", "대기번호를 찾을 수 없습니다.", 404);
  }

  let normalizedNext: "ready" | "completed" | "cancelled";
  try {
    normalizedNext = assertPickupQueueTransition(currentResult.data.status, nextStatus);
  } catch (error) {
    if (error instanceof PickupQueueInputError) {
      throw new PickupQueueServiceError("QUEUE_CONFLICT", error.message, 409);
    }
    throw error;
  }

  const now = new Date().toISOString();
  const actorFields = normalizedNext === "ready"
    ? { ready_by: context.actorUserId, ready_at: now }
    : normalizedNext === "completed"
      ? { completed_by: context.actorUserId, completed_at: now }
      : { cancelled_by: context.actorUserId, cancelled_at: now };
  const updateResult = await supabase
    .from("menu_pickup_queue_entries")
    .update({ status: normalizedNext, updated_by: context.actorUserId, ...actorFields })
    .eq("menu_site_id", menuSiteId)
    .eq("id", entryId)
    .eq("status", currentResult.data.status)
    .select("*")
    .maybeSingle();
  if (updateResult.error) failWrite(updateResult.error);
  if (!updateResult.data) {
    throw new PickupQueueServiceError("QUEUE_CONFLICT", "다른 사용자가 먼저 상태를 변경했습니다.", 409);
  }
  // 픽업 완료 of an order (renewal C step 4-2) = the food was handed over, so a 조리 완료 order becomes 서빙 완료.
  if (normalizedNext === "completed" && updateResult.data.order_id) {
    const served = await createAdminClient().from("menu_customer_orders")
      .update({ status: "served", served_at: now, status_updated_by: context.actorUserId })
      .eq("menu_site_id", menuSiteId).eq("id", updateResult.data.order_id).eq("status", "ready");
    if (served.error) console.warn("[pickup-queue] order served update failed", { code: served.error.code });
  }
  return toEntry(updateResult.data);
}

export async function getPublicPickupQueue(slug: string): Promise<PublicPickupQueueData | null> {
  const normalizedSlug = slug.trim();
  if (!normalizedSlug) return null;
  const menuData = await getPublicMenuDataBySlug(normalizedSlug);
  if (!menuData || !isPickupQueueSite(menuData.menuSite.template_key)) return null;
  const menuSiteId = menuData.menuSite.id;
  if (!isPickupQueueRuntimeEnabledForSite(menuSiteId)) return null;
  const businessDate = getKstBusinessDate();
  const result = await pickupClient()
    .from("menu_pickup_queue_entries")
    .select("queue_number, status, created_at")
    .eq("menu_site_id", menuSiteId)
    .eq("business_date", businessDate)
    .in("status", ["waiting", "ready"])
    .order("created_at", { ascending: true });
  if (result.error) failRead(result.error);
  const rows = result.data ?? [];
  return {
    menuSite: {
      id: menuSiteId,
      name: menuData.menuSite.name,
      slug: menuData.menuSite.slug,
      templateKey: menuData.menuSite.template_key,
    },
    theme: resolvePickupBoardTheme({
      templateKey: menuData.menuSite.template_key,
      settings: menuData.menuSite.settings,
      pageSettings: menuData.menuSite.page_settings,
    }),
    businessDate,
    refreshedAtLabel: getKstTimeLabel(),
    waitingNumbers: rows.filter((row) => row.status === "waiting").map((row) => row.queue_number),
    readyNumbers: rows.filter((row) => row.status === "ready").map((row) => row.queue_number),
  };
}

// ── 주문 번호 = 대기번호 (renewal C step 4-2) ─────────────────────────────────────────────────────────────

async function loadOrderPhones(menuSiteId: string, orderIds: string[]) {
  const withPhone = new Set<string>();
  if (orderIds.length === 0 || !(await resolveMerchantAlimtalkConfig(menuSiteId))) return withPhone;
  const { data, error } = await createAdminClient().from("menu_customer_orders")
    .select("id, notification_phone").eq("menu_site_id", menuSiteId).in("id", orderIds.slice(0, 200));
  if (error) {
    console.warn("[pickup-queue] order phones unavailable", { code: error.code });
    return withPhone;
  }
  for (const row of data ?? []) if (getOrderAlimtalkPhone(row.notification_phone)) withPhone.add(row.id);
  return withPhone;
}

async function loadCookingOrders(menuSiteId: string, businessDate: string): Promise<PickupCookingOrder[]> {
  // Orders placed since the start of today (KST) that the kitchen has not finished yet.
  const since = new Date(`${businessDate}T00:00:00+09:00`).toISOString();
  const { data, error } = await createAdminClient().from("menu_customer_orders")
    .select("id, order_number, status, created_at")
    .eq("menu_site_id", menuSiteId)
    .in("status", ["received", "accepted", "cooking"])
    .gte("created_at", since)
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) {
    console.warn("[pickup-queue] cooking orders unavailable", { code: error.code });
    return [];
  }
  return (data ?? []).map((row) => ({ id: row.id, orderNumber: Number(row.order_number), status: row.status, createdAt: row.created_at }));
}

/**
 * Kitchen 조리 완료 of a 픽업 store: each finished order joins today's queue under its own order number
 * ("준비됐어요 · 손님 부르기"). Best effort — the kitchen action already succeeded, so failures are only logged.
 */
export async function enqueueFinishedPickupOrders({ menuSiteId, orderIds, actorUserId }: { menuSiteId: string; orderIds: string[]; actorUserId: string }) {
  if (orderIds.length === 0 || !isPickupQueueRuntimeEnabledForSite(menuSiteId)) return;
  const admin = createAdminClient();
  const site = await admin.from("menu_sites").select("template_key, settings").eq("id", menuSiteId).maybeSingle();
  if (site.error || !site.data || !isStoreOperationsTemplate(site.data.template_key)
    || readMenuOrderSettings(site.data.settings).fulfillment !== "pickup") return;
  const orders = await admin.from("menu_customer_orders").select("id, order_number")
    .eq("menu_site_id", menuSiteId).in("id", orderIds).eq("status", "ready");
  if (orders.error) {
    console.warn("[pickup-queue] finished orders unavailable", { code: orders.error.code });
    return;
  }
  const supabase = pickupClient();
  const businessDate = getKstBusinessDate();
  for (const order of orders.data ?? []) {
    const existing = await supabase.from("menu_pickup_queue_entries").select("id, status")
      .eq("menu_site_id", menuSiteId).eq("order_id", order.id).maybeSingle();
    if (existing.error) {
      console.warn("[pickup-queue] order entry read failed", { code: existing.error.code });
      continue;
    }
    if (existing.data) {
      if (existing.data.status !== "cancelled") continue;
      // A cancelled number comes back when the order is finished again.
      const revived = await supabase.from("menu_pickup_queue_entries")
        .update({ status: "waiting", cancelled_at: null, cancelled_by: null, ready_at: null, ready_by: null, updated_by: actorUserId })
        .eq("menu_site_id", menuSiteId).eq("id", existing.data.id).eq("status", "cancelled");
      if (revived.error) console.warn("[pickup-queue] order entry revive failed", { code: revived.error.code });
      continue;
    }
    const inserted = await supabase.from("menu_pickup_queue_entries").insert({
      menu_site_id: menuSiteId,
      business_date: businessDate,
      queue_number: Number(order.order_number),
      source: "order",
      order_id: order.id,
      created_by: actorUserId,
      updated_by: actorUserId,
    });
    // 23505: the number is already taken today (a manual number) or the order raced in twice.
    if (inserted.error) console.warn("[pickup-queue] order entry insert failed", { code: inserted.error.code });
  }
}

export type PickupCallResult = { alimtalk: "sent" | "pending" | "failed" | "none"; message?: string };

/**
 * 손님 부르기 (renewal C step 4-2): the number moves to 픽업 요청함 and shows on the customer board; an order
 * that left a phone number also gets the 조리 완료 알림톡 through the existing send path.
 */
export async function callPickupQueueEntry({ menuSiteId: menuSiteIdValue, entryId }: { menuSiteId: unknown; entryId: unknown }): Promise<PickupCallResult> {
  const menuSiteId = normalizeId(menuSiteIdValue);
  const entry = await transitionPickupQueueEntry({ menuSiteId, entryId, nextStatus: "ready" });
  if (!entry.orderId) return { alimtalk: "none" };
  const phones = await loadOrderPhones(menuSiteId, [entry.orderId]);
  if (!phones.has(entry.orderId)) return { alimtalk: "none" };
  const latest = await createAdminClient().from("menu_order_alimtalk_attempts").select("id")
    .eq("menu_site_id", menuSiteId).eq("order_id", entry.orderId)
    .order("attempt_no", { ascending: false }).limit(1).maybeSingle();
  try {
    const { handleOrderAlimtalk } = await import("@/lib/server/order-ready-alimtalk-service");
    const attempt = await handleOrderAlimtalk(menuSiteId, { intent: "send", orderId: entry.orderId, expectedAttemptId: latest.data?.id ?? null });
    return { alimtalk: attempt.status };
  } catch (error) {
    return { alimtalk: "failed", message: error instanceof Error ? error.message : "알림톡을 보내지 못했어요." };
  }
}
