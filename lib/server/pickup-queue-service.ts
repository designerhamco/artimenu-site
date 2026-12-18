import "server-only";
import { orderPlaceLabel, readOrderServiceMode } from "@/lib/order-service-mode";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getPublicMenuDataBySlug } from "@/lib/menu-page-data";
import {
  assertPickupQueueTransition,
  getPickupQueueNextStatus,
  normalizePickupQueueId,
  normalizePickupQueueNumber,
  PICKUP_AUTO_COMPLETE_MINUTES,
  PickupQueueInputError,
  readPickupAutoCompleteMinutes,
  type PickupAutoCompleteMinutes,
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
import type { OrderAlimtalkStatus } from "@/lib/order-ready-alimtalk";
import { loadOrderAlimtalkStatus } from "@/lib/server/order-alimtalk-auto-service";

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
  auto_completed: boolean;
  /** 직접 등록 메모 (migration 20261210150000); absent on rows read before the column exists. */
  memo?: string | null;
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
          memo?: string | null;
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
  /** Staff-only note typed when the number was registered by hand (e.g. 배달앱). Never on the customer board. */
  memo: string | null;
  /** 주문 번호 = 대기번호 (renewal C step 4-2): set when the entry came from a finished order. */
  orderId: string | null;
  /** The order left a phone number and this store can send 알림톡, so 손님 부르기 also sends one. */
  canAlimtalk: boolean;
  /** 자동 발송 is on but the 알림톡 wallet is empty: "못 보냄 · 잔액 부족" and 대기판에 띄우기 (renewal C step 4-4). */
  alimtalkBlocked: boolean;
  status: PickupQueueStatus;
  nextStatus: "ready" | "completed" | null;
  createdAt: string;
  readyAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  /** 자동 픽업 완료 (renewal C step 4-3): completed by the wait setting, not by a person. */
  autoCompleted: boolean;
  /** Where the order came from (table or kiosk label) and the last four digits of the phone it left, for the board card. */
  tableLabel: string | null;
  phoneTail: string | null;
  /** The order's 조리 완료 알림톡 went out (sent or still being confirmed): the called card says 알림톡 보냄, else 대기판에 띄움. */
  alimtalkSent: boolean;
};

/** An order of a 픽업 store still in the kitchen (만드는 중); it joins the queue at 조리 완료. */
export type PickupCookingOrder = { id: string; orderNumber: number; status: string; createdAt: string; tableLabel: string | null };

export type PickupQueueDashboardData = {
  menuSite: { id: string; name: string; slug: string };
  businessDate: string;
  entries: PickupQueueEntry[];
  /** 음식 전달 방식 = 픽업 (renewal C step 4-1/4-2): finished orders flow into the queue by themselves. */
  pickupOrders: boolean;
  /** 자동 접수: a received order is already 조리 전, nothing waits at the counter. */
  autoAccept: boolean;
  cooking: PickupCookingOrder[];
  /** 자동 픽업 완료 minutes (0 = 끔) and whether this person may change it (사장님). */
  autoCompleteMinutes: PickupAutoCompleteMinutes;
  canEditSettings: boolean;
  /** 알림톡 잔액 안내 (renewal C step 4-4). */
  alimtalk: OrderAlimtalkStatus;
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
    throw new PickupQueueServiceError("QUEUE_READ_FAILED", "영업일을 확인하지 못했어요.", 500);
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
  throw new PickupQueueServiceError("QUEUE_READ_FAILED", "대기번호 정보를 불러오지 못했어요.", 500);
}

function failWrite(error: DatabaseError | null): never {
  console.warn("[pickup-queue] write failed", { code: error?.code ?? "unknown", message: error?.message ?? "unknown" });
  if (error?.code === "23505") {
    throw new PickupQueueServiceError("QUEUE_CONFLICT", "오늘 이미 사용 중인 대기번호예요.", 409);
  }
  throw new PickupQueueServiceError("QUEUE_WRITE_FAILED", "대기번호를 변경하지 못했어요.", 500);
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
    throw new PickupQueueServiceError("QUEUE_NOT_FOUND", "메뉴판을 찾을 수 없어요.", 404);
  }
  if (!isPickupQueueSite(result.data.template_key)) {
    throw new PickupQueueServiceError("QUEUE_UNAVAILABLE", "이 메뉴판에서는 대기번호를 쓸 수 없어요.", 403);
  }
  return {
    id: result.data.id, name: result.data.name, slug: result.data.slug,
    pickupOrders: isStoreOperationsTemplate(result.data.template_key) && readMenuOrderSettings(result.data.settings).fulfillment === "pickup",
    autoCompleteMinutes: readPickupAutoCompleteMinutes(result.data.settings),
    autoAccept: readMenuOrderSettings(result.data.settings).autoAccept !== false,
  };
}

function toEntry(row: PickupQueueRow, canAlimtalk = false, alimtalkBlocked = false): PickupQueueEntry {
  const status = row.status as PickupQueueStatus;
  return {
    id: row.id,
    queueNumber: Number(row.queue_number),
    memo: typeof row.memo === "string" && row.memo ? row.memo : null,
    orderId: row.order_id,
    canAlimtalk,
    alimtalkBlocked,
    status,
    nextStatus: getPickupQueueNextStatus(status),
    createdAt: row.created_at,
    readyAt: row.ready_at,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
    autoCompleted: row.auto_completed === true,
    tableLabel: null,
    phoneTail: null,
    alimtalkSent: false,
  };
}

export async function listPickupQueueDashboard(menuSiteIdValue: unknown): Promise<PickupQueueDashboardData> {
  const menuSiteId = normalizeId(menuSiteIdValue);
  assertRuntime(menuSiteId);
  const access = await requireMenuSitePermission(menuSiteId, "pickup.manage");
  const { pickupOrders, autoCompleteMinutes, autoAccept, ...menuSite } = await assertDisplayMenuSite(menuSiteId);
  await cancelEntriesOfCancelledOrders(menuSiteId);
  await autoCompleteCalledEntries(menuSiteId, autoCompleteMinutes);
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
  const [phones, alimtalk, cookingRows] = await Promise.all([
    loadOrderPhones(menuSiteId, rows.flatMap((row) => row.status === "waiting" && row.order_id ? [row.order_id] : [])),
    loadOrderAlimtalkStatus(menuSiteId),
    pickupOrders ? loadCookingOrders(menuSiteId, businessDate) : Promise.resolve([]),
  ]);
  const labels = await loadOrderLabels(menuSiteId, [
    ...rows.flatMap((row) => row.order_id && (row.status === "waiting" || row.status === "ready") ? [row.order_id] : []),
    ...cookingRows.map((order) => order.id),
  ]);
  const blocked = alimtalk.connected && alimtalk.balance?.insufficient === true;
  return {
    menuSite, businessDate, pickupOrders, autoCompleteMinutes, autoAccept, canEditSettings: access.isOwner, alimtalk,
    entries: rows.map((row) => {
      const hasPhone = Boolean(row.order_id && phones.has(row.order_id));
      const label = row.order_id ? labels.get(row.order_id) : undefined;
      return { ...toEntry(row, hasPhone && alimtalk.connected && !blocked, hasPhone && blocked && alimtalk.auto), tableLabel: label?.tableLabel ?? null, phoneTail: label?.phoneTail ?? null, alimtalkSent: label?.alimtalkSent ?? false };
    }),
    cooking: cookingRows.map((order) => ({ ...order, tableLabel: labels.get(order.id)?.tableLabel ?? null })),
  };
}

export const PICKUP_MEMO_MAX_LENGTH = 20;
/** Optional memo of a hand-registered number: trimmed, one line, up to 20 characters. */
function normalizePickupMemo(value: unknown) {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") throw new PickupQueueServiceError("INVALID_INPUT", "메모를 다시 입력해 주세요.", 400);
  const memo = value.trim();
  if (!memo) return null;
  if ([...memo].length > PICKUP_MEMO_MAX_LENGTH || /[\u0000-\u001f\u007f]/.test(memo)) throw new PickupQueueServiceError("INVALID_INPUT", `메모는 ${PICKUP_MEMO_MAX_LENGTH}자까지 쓸 수 있어요.`, 400);
  return memo;
}

export async function createManualPickupQueueEntry({
  menuSiteId: menuSiteIdValue,
  queueNumber: queueNumberValue,
  memo: memoValue,
}: {
  menuSiteId: unknown;
  queueNumber: unknown;
  memo?: unknown;
}) {
  const memo = normalizePickupMemo(memoValue);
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
      ...(memo ? { memo } : {}),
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
    throw new PickupQueueServiceError("QUEUE_NOT_FOUND", "대기번호를 찾을 수 없어요.", 404);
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
    throw new PickupQueueServiceError("QUEUE_CONFLICT", "다른 사용자가 먼저 상태를 변경했어요.", 409);
  }
  // 픽업 완료 of an order (renewal C step 4-2) = the food was handed over, so a 조리 완료 order becomes 서빙 완료.
  if (normalizedNext === "completed" && updateResult.data.order_id) {
    await markOrdersServed(menuSiteId, [updateResult.data.order_id], context.actorUserId);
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
  await cancelEntriesOfCancelledOrders(menuSiteId);
  await autoCompleteCalledEntries(menuSiteId, readPickupAutoCompleteMinutes(menuData.menuSite.settings));
  const businessDate = getKstBusinessDate();
  const result = await pickupClient()
    .from("menu_pickup_queue_entries")
    .select("queue_number, status, created_at, ready_at")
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
    // Newest call first: the board shows it large as 방금 나왔어요.
    readyNumbers: rows.filter((row) => row.status === "ready")
      .sort((a, b) => (b.ready_at ?? b.created_at).localeCompare(a.ready_at ?? a.created_at))
      .map((row) => row.queue_number),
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

/** Table/kiosk label and phone tail of the board's orders (best effort: a failed read only drops the extra line). */
async function loadOrderLabels(menuSiteId: string, orderIds: string[]) {
  const labels = new Map<string, { tableLabel: string | null; phoneTail: string | null; alimtalkSent: boolean }>();
  const ids = [...new Set(orderIds)].slice(0, 300);
  if (ids.length === 0) return labels;
  const admin = createAdminClient();
  const orders = await admin.from("menu_customer_orders").select("id, menu_table_id, service_table_id, service_mode, notification_phone")
    .eq("menu_site_id", menuSiteId).in("id", ids);
  if (orders.error) {
    console.warn("[pickup-queue] order labels unavailable", { code: orders.error.code });
    return labels;
  }
  const tableIds = [...new Set((orders.data ?? []).flatMap((row) => { const id = row.service_table_id ?? row.menu_table_id; return id ? [id] : []; }))];
  const tables = new Map<string, { label: string; point_kind: string }>();
  if (tableIds.length) {
    const result = await admin.from("menu_tables").select("id, label, point_kind").eq("menu_site_id", menuSiteId).in("id", tableIds);
    if (result.error) console.warn("[pickup-queue] table labels unavailable", { code: result.error.code });
    for (const point of result.data ?? []) tables.set(point.id, point);
  }
  // Which of these orders had a message go out (read only; a failed read just shows 대기판에 띄움).
  const sentOrders = new Set<string>();
  const attempts = await admin.from("menu_order_alimtalk_attempts").select("order_id, status")
    .eq("menu_site_id", menuSiteId).in("order_id", ids).in("status", ["sent", "pending"]);
  if (attempts.error) console.warn("[pickup-queue] alimtalk attempts unavailable", { code: attempts.error.code });
  for (const attempt of attempts.data ?? []) sentOrders.add(attempt.order_id);
  for (const row of orders.data ?? []) {
    const tableId = row.service_table_id ?? row.menu_table_id;
    const digits = typeof row.notification_phone === "string" ? row.notification_phone.replace(/\D/g, "") : "";
    labels.set(row.id, { tableLabel: readOrderServiceMode(row.service_mode) !== "table" || (tableId && tables.has(tableId)) ? orderPlaceLabel(tableId ? tables.get(tableId) : undefined, readOrderServiceMode(row.service_mode)) : null, phoneTail: digits.length >= 8 ? digits.slice(-4) : null, alimtalkSent: sentOrders.has(row.id) });
  }
  return labels;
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
  return (data ?? []).map((row) => ({ id: row.id, orderNumber: Number(row.order_number), status: row.status, createdAt: row.created_at, tableLabel: null }));
}

/**
 * Kitchen 조리 완료 of a 픽업 store: each finished order joins today's queue under its own order number
 * ("준비됐어요 · 손님 부르기"). Best effort — the kitchen action already succeeded, so failures are only logged.
 */
export async function enqueueFinishedPickupOrders({ menuSiteId, orderIds, actorUserId }: { menuSiteId: string; orderIds: string[]; actorUserId: string }) {
  if (orderIds.length === 0 || !isPickupQueueRuntimeEnabledForSite(menuSiteId)) return;
  const admin = createAdminClient();
  const site = await admin.from("menu_sites").select("template_key, settings").eq("id", menuSiteId).maybeSingle();
  if (site.error || !site.data || !isStoreOperationsTemplate(site.data.template_key)) return;
  // 테이블 없는 주문 (2026-12-18): 매장 · 자리 미정 / 포장 orders are always called by number, whatever 음식 전달 방식 says.
  const pickupStore = readMenuOrderSettings(site.data.settings).fulfillment === "pickup";
  let query = admin.from("menu_customer_orders").select("id, order_number")
    .eq("menu_site_id", menuSiteId).in("id", orderIds).eq("status", "ready");
  if (!pickupStore) query = query.neq("service_mode", "table");
  const orders = await query;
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
  return sendPickupAlimtalk(menuSiteId, entry.orderId, { resend: false });
}

async function sendPickupAlimtalk(menuSiteId: string, orderId: string | null, { resend }: { resend: boolean }): Promise<PickupCallResult> {
  if (!orderId) return { alimtalk: "none" };
  const phones = await loadOrderPhones(menuSiteId, [orderId]);
  if (!phones.has(orderId)) return { alimtalk: "none" };
  const latest = await createAdminClient().from("menu_order_alimtalk_attempts").select("id, status")
    .eq("menu_site_id", menuSiteId).eq("order_id", orderId)
    .order("attempt_no", { ascending: false }).limit(1).maybeSingle();
  // 손님 부르기 after 자동 발송 (renewal C step 4-4): the message already went out, so only the board changes.
  if (!resend && (latest.data?.status === "sent" || latest.data?.status === "pending")) {
    return { alimtalk: latest.data.status };
  }
  try {
    const { handleOrderAlimtalk } = await import("@/lib/server/order-ready-alimtalk-service");
    const attempt = await handleOrderAlimtalk(menuSiteId, { intent: "send", orderId, expectedAttemptId: latest.data?.id ?? null });
    return { alimtalk: attempt.status };
  } catch (error) {
    return { alimtalk: "failed", message: error instanceof Error ? error.message : "알림톡을 보내지 못했어요." };
  }
}

/**
 * 자동 발송 (renewal C step 4-4): an order whose 조리 완료 알림톡 went out by itself has been called, so its number
 * moves from 준비됐어요 to 픽업 요청함 (customer board) and the 자동 픽업 완료 wait starts.
 */
export async function markPickupOrdersCalled({ menuSiteId, orderIds, actorUserId }: { menuSiteId: string; orderIds: string[]; actorUserId: string }) {
  if (orderIds.length === 0) return;
  const now = new Date().toISOString();
  const result = await pickupClient().from("menu_pickup_queue_entries")
    .update({ status: "ready", ready_at: now, ready_by: actorUserId, updated_by: actorUserId })
    .eq("menu_site_id", menuSiteId).eq("business_date", getKstBusinessDate()).eq("status", "waiting").in("order_id", orderIds);
  if (result.error) console.warn("[pickup-queue] auto call failed", { code: result.error.code });
}

// ── 주문 취소 → 대기번호 취소 (renewal C, after step 4-4) ─────────────────────────────────────────────

/** A cancelled order's number leaves the board: its waiting or called entry becomes 취소 by the same person. */
export async function cancelPickupEntriesForOrders({ menuSiteId, orderIds, actorUserId }: { menuSiteId: string; orderIds: string[]; actorUserId: string }) {
  if (orderIds.length === 0) return;
  const result = await pickupClient().from("menu_pickup_queue_entries")
    .update({ status: "cancelled", cancelled_at: new Date().toISOString(), cancelled_by: actorUserId, updated_by: actorUserId })
    .eq("menu_site_id", menuSiteId).in("order_id", orderIds).in("status", ["waiting", "ready"]);
  if (result.error) console.warn("[pickup-queue] order cancel sync failed", { code: result.error.code });
}

/**
 * Safety net on every queue read: an active number whose order is already cancelled (a failed sync, or a cancel made
 * elsewhere) is cancelled too, recorded under the person who cancelled the order. Best effort.
 */
async function cancelEntriesOfCancelledOrders(menuSiteId: string) {
  const active = await pickupClient().from("menu_pickup_queue_entries").select("order_id")
    .eq("menu_site_id", menuSiteId).eq("business_date", getKstBusinessDate()).in("status", ["waiting", "ready"]).not("order_id", "is", null);
  const orderIds = (active.data ?? []).flatMap((row) => row.order_id ? [row.order_id] : []);
  if (active.error || orderIds.length === 0) return;
  const cancelled = await createAdminClient().from("menu_customer_orders").select("id, status_updated_by")
    .eq("menu_site_id", menuSiteId).eq("status", "cancelled").in("id", orderIds);
  if (cancelled.error) return;
  const byActor = new Map<string, string[]>();
  for (const order of cancelled.data ?? []) {
    if (!order.status_updated_by) continue;
    byActor.set(order.status_updated_by, [...byActor.get(order.status_updated_by) ?? [], order.id]);
  }
  for (const [actorUserId, ids] of byActor) await cancelPickupEntriesForOrders({ menuSiteId, orderIds: ids, actorUserId });
}

// ── 자동 픽업 완료 · 다시 알리기 · 다시 부르기 (renewal C step 4-3) ─────────────────────────────────────

/** Mark order-linked numbers' 조리 완료 orders 서빙 완료 (the food was handed over). */
async function markOrdersServed(menuSiteId: string, orderIds: string[], actorUserId: string | null) {
  if (orderIds.length === 0) return;
  const served = await createAdminClient().from("menu_customer_orders")
    .update({ status: "served", served_at: new Date().toISOString(), ...(actorUserId ? { status_updated_by: actorUserId } : {}) })
    .eq("menu_site_id", menuSiteId).in("id", orderIds).eq("status", "ready");
  if (served.error) console.warn("[pickup-queue] order served update failed", { code: served.error.code });
}

/**
 * Lazy 자동 픽업 완료: whenever the staff page or the customer board is read, called numbers whose last call is
 * older than the setting become 픽업 완료 by themselves (no cron). Best effort; a failure only logs.
 */
async function autoCompleteCalledEntries(menuSiteId: string, minutes: number) {
  if (minutes <= 0) return;
  const now = new Date();
  const cutoff = new Date(now.getTime() - minutes * 60_000).toISOString();
  const result = await pickupClient().from("menu_pickup_queue_entries")
    .update({ status: "completed", completed_at: now.toISOString(), completed_by: null, auto_completed: true })
    .eq("menu_site_id", menuSiteId).eq("status", "ready").lte("ready_at", cutoff)
    .select("order_id");
  if (result.error) {
    console.warn("[pickup-queue] auto complete failed", { code: result.error.code });
    return;
  }
  await markOrdersServed(menuSiteId, (result.data ?? []).flatMap((row) => row.order_id ? [row.order_id] : []), null);
}

/** 다시 알리기: the wait starts again from now; an order with a phone number gets the 알림톡 again. */
export async function renotifyPickupQueueEntry({ menuSiteId: menuSiteIdValue, entryId: entryIdValue }: { menuSiteId: unknown; entryId: unknown }): Promise<PickupCallResult> {
  const menuSiteId = normalizeId(menuSiteIdValue);
  const entryId = normalizeId(entryIdValue);
  assertRuntime(menuSiteId);
  const { context } = await requireMenuSiteWriteAccess(menuSiteId, "pickup.manage", "pickup_queue_transition");
  await assertDisplayMenuSite(menuSiteId);
  const result = await pickupClient().from("menu_pickup_queue_entries")
    .update({ ready_at: new Date().toISOString(), ready_by: context.actorUserId, updated_by: context.actorUserId })
    .eq("menu_site_id", menuSiteId).eq("id", entryId).eq("status", "ready")
    .select("*").maybeSingle();
  if (result.error) failWrite(result.error);
  if (!result.data) throw new PickupQueueServiceError("QUEUE_CONFLICT", "이미 픽업 완료됐거나 취소된 번호예요.", 409);
  return sendPickupAlimtalk(menuSiteId, result.data.order_id, { resend: true });
}

/** 다시 부르기 (today's history): a finished number goes back to 픽업 요청함 with a new wait. */
export async function recallPickupQueueEntry({ menuSiteId: menuSiteIdValue, entryId: entryIdValue }: { menuSiteId: unknown; entryId: unknown }) {
  const menuSiteId = normalizeId(menuSiteIdValue);
  const entryId = normalizeId(entryIdValue);
  assertRuntime(menuSiteId);
  const { context } = await requireMenuSiteWriteAccess(menuSiteId, "pickup.manage", "pickup_queue_transition");
  await assertDisplayMenuSite(menuSiteId);
  const result = await pickupClient().from("menu_pickup_queue_entries")
    .update({
      status: "ready", ready_at: new Date().toISOString(), ready_by: context.actorUserId, updated_by: context.actorUserId,
      completed_at: null, completed_by: null, auto_completed: false,
    })
    .eq("menu_site_id", menuSiteId).eq("id", entryId).eq("status", "completed").eq("business_date", getKstBusinessDate())
    .select("*").maybeSingle();
  if (result.error) failWrite(result.error);
  if (!result.data) throw new PickupQueueServiceError("QUEUE_CONFLICT", "오늘 픽업 완료된 번호만 다시 부를 수 있어요.", 409);
  return toEntry(result.data);
}

/** 자동 픽업 완료 setting, 사장님 only; stored in `menu_sites.settings.pickup_queue`. */
export async function savePickupAutoCompleteMinutes({ menuSiteId: menuSiteIdValue, minutes }: { menuSiteId: unknown; minutes: unknown }) {
  const menuSiteId = normalizeId(menuSiteIdValue);
  const value = PICKUP_AUTO_COMPLETE_MINUTES.find((option) => option === Number(minutes));
  if (value === undefined) throw new PickupQueueServiceError("INVALID_INPUT", "자동 픽업 완료 시간을 골라 주세요.", 400);
  assertRuntime(menuSiteId);
  const { context } = await requireMenuSiteWriteAccess(menuSiteId, "pickup.manage", "pickup_queue_transition");
  if (!context.isOwner) throw new PickupQueueServiceError("QUEUE_UNAVAILABLE", "자동 픽업 완료 시간은 사장님만 바꿀 수 있어요.", 403);
  await assertDisplayMenuSite(menuSiteId);
  const admin = createAdminClient();
  const site = await admin.from("menu_sites").select("settings, updated_at").eq("id", menuSiteId).single();
  if (site.error) failRead(site.error);
  const root = site.data.settings && typeof site.data.settings === "object" && !Array.isArray(site.data.settings)
    ? site.data.settings as Record<string, unknown> : {};
  const queue = root.pickup_queue && typeof root.pickup_queue === "object" && !Array.isArray(root.pickup_queue)
    ? root.pickup_queue as Record<string, unknown> : {};
  let update = admin.from("menu_sites")
    .update({ settings: { ...root, pickup_queue: { ...queue, autoCompleteMinutes: value } } as Database["public"]["Tables"]["menu_sites"]["Update"]["settings"] })
    .eq("id", menuSiteId);
  update = site.data.updated_at ? update.eq("updated_at", site.data.updated_at) : update.is("updated_at", null);
  const saved = await update.select("id").maybeSingle();
  if (saved.error) failWrite(saved.error);
  if (!saved.data) throw new PickupQueueServiceError("QUEUE_CONFLICT", "설정이 바뀌었어요. 새로고침 후 다시 시도해 주세요.", 409);
  return value;
}
