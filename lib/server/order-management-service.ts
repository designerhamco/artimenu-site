import "server-only";
import { isAwaitingAccept, orderAcceptStage, type OrderAcceptStage } from "@/lib/order-accept";
import { readMenuOrderSettings } from "@/lib/menu-order-settings";
import { floorMemberships, normalizeFloorDocument } from "@/lib/menu-floor-plan";
import {defaultOrderHistoryFilters, normalizeOrderHistory, orderHistoryBounds, orderCursorPredicate, encodeOrderCursor, isCurrentOrder, ORDER_HISTORY_PAGE_SIZE, OrderHistoryInputError, ORDER_HISTORY_GROUPS, type OrderHistoryGroup, type OrderHistoryFilters, type OrderHistorySearch, type OrderCursor} from "@/lib/order-history-query";
import { hasPaidTableOperationsAccess } from "@/lib/server/table-operations-eligibility-service";

import {
  assertOrderStatusTransition,
  canCancelTableOrder,
  canCancelUnpaidOrder,
  canMarkManualPayment,
  canRecordTableOrderPayment,
  canRefundPaidOrder,
  getNextOrderStatus,
  normalizeCancellationReason,
  normalizeManualPaymentMethod,
  normalizeOrderManagementId,
  OrderManagementInputError,
  ORDER_PAID_PAYMENT_STATUSES,
  type ManualPaymentMethod,
  type OrderStatus,
} from "@/lib/order-management";
import type { OrderAlimtalkDetails } from "@/lib/order-ready-alimtalk";
import type { OrderSettlementGroup } from "@/lib/order-settlement";
import { isOrderDashboardRuntimeEnabledForSite } from "@/lib/order-dashboard-runtime";
import { KITCHEN_ACTIVE_STATUSES, KITCHEN_ORDER_STATUSES, KITCHEN_SELECTION_LIMIT, type KitchenMenuSource, type KitchenOrder, type KitchenOrderOption } from "@/lib/kitchen-order";
import { hasMenuSitePermission } from "@/lib/menu-site-permissions";
import {
  requireMenuSitePermission,
  requireMenuSiteWriteAccess,
} from "@/lib/server/menu-site-access-service";
import { clearFinishedImportantTables } from "@/lib/server/important-table-cleanup";
import { importantMark, type ImportantTableMark } from "@/lib/important-table";
import { loadMenuSiteStaff, type MenuSiteStaffPerson } from "@/lib/server/menu-site-people";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseOrderCardApproval, type OrderCardApproval } from "@/lib/order-card-approval";
import type { Database } from "@/lib/supabase/types";
import { orderPlaceLabel, readOrderServiceMode, type OrderServiceMode } from "@/lib/order-service-mode";

type OrderRow = Pick<
  Database["public"]["Tables"]["menu_customer_orders"]["Row"],
  | "id"
  | "order_number"
  | "menu_table_id"
  | "service_table_id"
  | "service_mode"
  | "settlement_group_id"
  | "status"
  | "payment_status"
  | "payment_method"
  | "request_text"
  | "total_amount"
  | "currency"
  | "status_updated_by"
  | "payment_completed_by"
  | "accepted_at"
  | "cooking_at"
  | "ready_at"
  | "served_at"
  | "cancelled_at"
  | "cancellation_reason"
  | "payment_completed_at"
  | "created_at"
  | "updated_at"
  | "staff_created_by"
>;

type ItemRow = Pick<
  Database["public"]["Tables"]["menu_customer_order_items"]["Row"],
  | "id"
  | "order_id"
  | "item_name_snapshot"
  | "base_price_snapshot"
  | "option_price_snapshot"
  | "unit_price_snapshot"
  | "quantity"
  | "line_total_snapshot"
  | "display_order"
> & {
  cooking_completed_at?: string | null;
  menu_item?: {
    id: string;
    menu_site_id: string;
    sort_order?: number;
    price_note: string | null;
    category?: { id: string; name: string; menu_site_id: string; sort_order: number } | null;
  } | null;
};

type OptionRow = Pick<
  Database["public"]["Tables"]["menu_customer_order_item_options"]["Row"],
  | "order_item_id"
  | "group_name_snapshot"
  | "value_name_snapshot"
  | "price_delta_snapshot"
  | "display_order"
>;

export type OrderDashboardItem = {
  id: string;
  name: string;
  basePrice: number;
  optionPrice: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  cookingDone?: boolean;
  menuSource?: KitchenMenuSource;
  priceNote?: string | null;
  options: Array<{
    groupName: string;
    valueName: string;
    priceDelta: number;
    kind?: KitchenOrderOption["kind"];
  }>;
};

export type OrderDashboardOrder = {
  id: string;
  tableId: string;
  settlementGroupId?: string;
  orderNumber: number;
  tableLabel: string;
  /** 테이블 없는 주문 (2026-12-18): here = 매장 · 자리 미정, takeout = 포장 (they sit on the hidden counter point). */
  serviceMode?: OrderServiceMode;
  /** 중요 테이블 (renewal C): ★ + memo of the point the order is shown on; current views only. */
  important?: ImportantTableMark | null;
  status: string;
  nextStatus: OrderStatus | null;
  paymentStatus: string;
  alimtalk?: OrderAlimtalkDetails;
  paymentMethod: string | null;
  requestText: string | null;
  totalAmount: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
  statusUpdatedBy: string | null;
  /** History only: who last moved the order (owner = 사장, staff nickname, else 직원). */
  handler?: { name: string; owner: boolean } | null;
  paymentCompletedBy: string | null;
  paymentCompletedAt: string | null;
  cancellationReason: string | null;
  canCancelUnpaid: boolean;
  canMarkManualPayment: boolean;
  /** Counter acceptance (renewal C step 2): "waiting" = 접수 전, "accepted" = 조리 전; missing with 자동 접수 on. */
  acceptStage?: OrderAcceptStage;
  /** Entered by staff (직접 주문 받기): never shown as a new arrival. */
  staffCreated?: boolean;
  items: OrderDashboardItem[];
};

/** Rooms of the saved floor plan and each table's room, for the history 룸 filter. Unreadable plan = no rooms, never an error. */
async function loadHistoryRooms(supabase: { from: (table: string) => any }, menuSiteId: string) { // eslint-disable-line @typescript-eslint/no-explicit-any
  try {
    const result = await supabase.from("menu_floor_plans").select("document").eq("menu_site_id", menuSiteId).maybeSingle();
    if (result.error || !result.data) return { rooms: [], tableRoomIds: {} };
    const document = normalizeFloorDocument(result.data.document);
    const rooms = document.rooms.map(room => ({ id: room.id, name: room.name }));
    const known = new Set(rooms.map(room => room.id));
    const tableRoomIds: Record<string, string> = {};
    for (const member of floorMemberships(document)) if (known.has(member.roomId)) tableRoomIds[member.pointId] = member.roomId;
    return { rooms, tableRoomIds };
  } catch { return { rooms: [], tableRoomIds: {} }; }
}

export type OrderDashboardView = {
  kind: "current" | "history"; filters: OrderHistoryFilters; error?: string;
  totalCount: number | null; olderCursor: string | null; newerCursor: string | null;
  tables: Array<{id:string;label:string;archived:boolean}>;
  /** History only (OpsSubC 02-2): rooms and people to filter by, and how many orders each chip holds under the other filters. */
  rooms?: Array<{id:string;name:string}>; handlers?: Array<{id:string;name:string}>;
  groupCounts?: Record<"all"|OrderHistoryGroup, number>;
};
export type OrderDashboardPageData = {
  view?: OrderDashboardView;
  menuSite: { id: string; name: string };
  /** menu_sites.settings as read (the kitchen reads its own keys from it). */
  settings?: unknown;
  /** The signed-in person (내 것만 보기 on the kitchen). */
  viewerUserId?: string;
  /** 자동 접수; false = the counter accepts customer orders before the kitchen sees them. */
  autoAccept: boolean;
  /** 접수 안 된 주문 다시 알리기 in minutes (0 = 끔). */
  acceptReminderMinutes: number;
  permissions: {
    canManage: boolean;
    /** 조리 단계 변경 (kitchen.manage); missing means no. */
    canManageKitchen?: boolean;
    canCancelUnpaid: boolean;
    canMarkManualPayment: boolean;
  };
  orders: OrderDashboardOrder[];
};

type DatabaseError = { code?: string; message?: string; details?: string; hint?: string };

export class OrderManagementError extends Error {
  constructor(
    public readonly code:
      | "INVALID_INPUT"
      | "DASHBOARD_UNAVAILABLE"
      | "ORDER_NOT_FOUND"
      | "ORDER_CONFLICT"
      | "ORDER_READ_FAILED"
      | "ORDER_UPDATE_FAILED",
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "OrderManagementError";
  }
}

function normalizedId(value: unknown) {
  try {
    return normalizeOrderManagementId(value);
  } catch (error) {
    if (error instanceof OrderManagementInputError) {
      throw new OrderManagementError("INVALID_INPUT", error.message, 400);
    }
    throw error;
  }
}

function normalizedCancellationReason(value: unknown) {
  try {
    return normalizeCancellationReason(value);
  } catch (error) {
    if (error instanceof OrderManagementInputError) {
      throw new OrderManagementError("INVALID_INPUT", error.message, 400);
    }
    throw error;
  }
}

function normalizedPaymentMethod(value: unknown) {
  try {
    return normalizeManualPaymentMethod(value);
  } catch (error) {
    if (error instanceof OrderManagementInputError) {
      throw new OrderManagementError("INVALID_INPUT", error.message, 400);
    }
    throw error;
  }
}

export async function assertDashboardEnabled(menuSiteId: string) {
  if (!isOrderDashboardRuntimeEnabledForSite(menuSiteId) || !await hasPaidTableOperationsAccess(menuSiteId, "orders")) {
    throw new OrderManagementError(
      "DASHBOARD_UNAVAILABLE",
      "주문관리는 상품 및 운영 활성화 전까지 안전하게 잠겨 두었어요.",
      403,
    );
  }
}

function mapReadError(error: DatabaseError | null): never {
  console.warn("[order-dashboard] read failed", {
    code: error?.code ?? "unknown",
    message: error?.message ?? "unknown",
  });
  throw new OrderManagementError("ORDER_READ_FAILED", "주문 정보를 불러오지 못했어요.", 500);
}

function mapUpdateError(error: DatabaseError | null): never {
  console.warn("[order-dashboard] update failed", {
    code: error?.code ?? "unknown",
    message: error?.message ?? "unknown",
  });
  throw new OrderManagementError("ORDER_UPDATE_FAILED", "주문 상태를 변경하지 못했어요.", 500);
}

async function loadOrderForMutation(menuSiteId: string, orderId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("menu_customer_orders")
    .select("id, status, payment_status, settlement_group_id")
    .eq("menu_site_id", menuSiteId)
    .eq("id", orderId)
    .maybeSingle();
  if (error) mapUpdateError(error);
  if (!data) throw new OrderManagementError("ORDER_NOT_FOUND", "주문을 찾을 수 없어요.", 404);
  return data;
}

function assertUpdated<T>(data: T | null) {
  if (!data) {
    throw new OrderManagementError(
      "ORDER_CONFLICT",
      "다른 사용자가 주문을 먼저 변경했어요. 새로고침 후 다시 확인해 주세요.",
      409,
    );
  }
  return data;
}

export async function listOrderDashboard(
  menuSiteIdValue: unknown,
  search: OrderHistorySearch = {},
  scope: "hall" | "kitchen" = "hall",
  { includeTableDetail = false, includeCompletedToday = false }: {
    includeTableDetail?: boolean;
    includeCompletedToday?: boolean;
  } = {},
): Promise<OrderDashboardPageData> {
  const menuSiteId = normalizedId(menuSiteIdValue);
  const context = await requireMenuSitePermission(menuSiteId, "order.read");
  await assertDashboardEnabled(menuSiteId);
  const supabase = createAdminClient();
  const menuSiteResult = await supabase
    .from("menu_sites")
    .select("id, name, settings, user_id")
    .eq("id", menuSiteId)
    .maybeSingle();
  if (menuSiteResult.error) mapReadError(menuSiteResult.error);
  if (!menuSiteResult.data) throw new OrderManagementError("ORDER_NOT_FOUND", "메뉴판을 찾을 수 없어요.", 404);
  const orderSettings = readMenuOrderSettings(menuSiteResult.data.settings);
  const autoAccept = orderSettings.autoAccept !== false;

  const history = scope === "hall" && search.tab === "history";
  const readItemDetail = scope === "kitchen" || (includeTableDetail && !history);
  let request: ReturnType<typeof normalizeOrderHistory> | undefined, queryError: string | undefined;
  if (history) try {request = normalizeOrderHistory(search);} catch (error) {if (!(error instanceof OrderHistoryInputError)) throw error;queryError=error.message;}
  const view: OrderDashboardView = {kind:history?"history":"current", filters:request?.filters??defaultOrderHistoryFilters(), error:queryError, totalCount:0, olderCursor:null, newerCursor:null, tables:[]};
  const columns = "id, order_number, menu_table_id, service_table_id, service_mode, settlement_group_id, status, payment_status, payment_method, request_text, total_amount, currency, status_updated_by, payment_completed_by, accepted_at, cooking_at, ready_at, served_at, cancelled_at, cancellation_reason, payment_completed_at, created_at, updated_at, staff_created_by";
  let orders: OrderRow[] = [];
  let historyRooms:{rooms:Array<{id:string;name:string}>;tableRoomIds:Record<string,string>}={rooms:[],tableRoomIds:{}};
  if (history) {
    for(let offset=0;;offset+=500){
      const choices=await supabase.from("menu_tables").select("id,label,point_kind,status").eq("menu_site_id",menuSiteId).order("id",{ascending:true}).range(offset,offset+499);
      if(choices.error)mapReadError(choices.error);
      const batch=choices.data??[];view.tables.push(...batch.map(point=>({id:point.id,label:point.point_kind==="counter"?"포장 · 매장":point.point_kind==="kiosk"&&!point.label.startsWith("키오스크")?`키오스크 · ${point.label}`:point.label,archived:point.status==="archived"})));
      if(batch.length<500)break;
    }
    view.tables.sort((a,b)=>a.label.localeCompare(b.label,"ko-KR"));
    historyRooms=await loadHistoryRooms(supabase,menuSiteId);
    view.rooms=historyRooms.rooms;
    if(request&&!queryError){
      const {filters,cursor,direction}=request,bounds=orderHistoryBounds(filters);
      // 룸: the tables that belong to the room in the saved floor plan. A room nobody sits in matches nothing.
      const roomTableIds=filters.roomId?Object.entries(historyRooms.tableRoomIds).filter(([,roomId])=>roomId===filters.roomId).map(([tableId])=>tableId):null;
      const filtered = (group:string=filters.group,select:string=columns) => {
        let query=supabase.from("menu_customer_orders").select(select,{count:"exact"}).eq("menu_site_id",menuSiteId).gte("created_at",bounds.from).lt("created_at",bounds.until);
        if(group==="refunded")query=query.eq("payment_status","refunded");
        else if(group==="cancelled")query=query.eq("status","cancelled").neq("payment_status","refunded");
        else if(group==="done")query=query.eq("status","served").in("payment_status",["manual_paid","paid"]);
        else if(group==="open")query=query.neq("status","cancelled").neq("payment_status","refunded").or("status.neq.served,payment_status.eq.unpaid");
        if(roomTableIds)query=query.in("menu_table_id",roomTableIds.length?roomTableIds:["00000000-0000-4000-8000-000000000000"]);
        // 처리한 사람: the person the row shows (last status change, else who recorded the payment).
        if(filters.handlerId)query=query.or(`status_updated_by.eq.${filters.handlerId},and(status_updated_by.is.null,payment_completed_by.eq.${filters.handlerId})`);
        if(filters.status!=="all")query=query.eq("status",filters.status);
        if(filters.paymentStatus!=="all")query=query.eq("payment_status",filters.paymentStatus);
        if(filters.tableId)query=query.eq("menu_table_id",filters.tableId);
        if(filters.orderNumber)query=query.eq("order_number",Number(filters.orderNumber));
        return query;
      };
      let pageQuery=filtered();
      if(cursor)pageQuery=pageQuery.or(orderCursorPredicate(cursor,direction));
      const [page,count,...groupCounts] = await Promise.all([
        pageQuery.order("created_at",{ascending:direction==="newer"}).order("id",{ascending:direction==="newer"}).limit(ORDER_HISTORY_PAGE_SIZE+1),
        // Count the complete filtered range, not only the current cursor page.
        cursor?filtered().limit(0):Promise.resolve(null),
        // Chip counts: every group under the other filters. A failed count shows no number rather than an error.
        ...(["all",...ORDER_HISTORY_GROUPS] as const).map(group=>filtered(group,"id").limit(0)),
      ]);
      if(page.error)mapReadError(page.error);if(count?.error)mapReadError(count.error);
      if(groupCounts.every(result=>!result.error&&typeof result.count==="number")){
        const [all,done,open,cancelled,refunded]=groupCounts.map(result=>result.count as number);
        view.groupCounts={all,done,open,cancelled,refunded};
      }
      view.totalCount=count?.count??page.count;
      const rows=(page.data??[]) as unknown as OrderRow[], extra=rows.length>ORDER_HISTORY_PAGE_SIZE;
      orders=rows.slice(0,ORDER_HISTORY_PAGE_SIZE);if(direction==="newer")orders.reverse();
      if(orders.length){
        if(direction==="older"?extra:Boolean(cursor))view.olderCursor=encodeOrderCursor(orders[orders.length-1]);
        if(direction==="newer"?extra:Boolean(cursor))view.newerCursor=encodeOrderCursor(orders[0]);
      }
    }
  } else {
    // Outstanding orders have no age limit. The hall list can also include orders whose final step finished today.
    const asOf = new Date();
    const through = asOf.toISOString();
    const today = orderHistoryBounds(defaultOrderHistoryFilters(asOf)).from;
    const kitchenStatuses = `status.in.(${KITCHEN_ACTIVE_STATUSES.join(",")}),and(status.eq.served,served_at.gte.${today},served_at.lte.${through})`;
    const hallStatuses = ["status.neq.served", "payment_status.eq.unpaid"];
    if (includeCompletedToday && scope === "hall") {
      hallStatuses.push(`and(status.eq.served,payment_status.in.(${ORDER_PAID_PAYMENT_STATUSES.join(",")}),served_at.lte.${through},payment_completed_at.lte.${through},or(served_at.gte.${today},payment_completed_at.gte.${today}))`);
    }
    const statuses = scope === "kitchen" ? kitchenStatuses : hallStatuses.join(",");
    let cursor:OrderCursor|null=null;
    for(;;){
      let query=supabase.from("menu_customer_orders").select(columns).eq("menu_site_id",menuSiteId).neq("status","cancelled").lte("created_at",through);
      query = query.or(cursor ? `and(or(${statuses}),or(${orderCursorPredicate(cursor, "newer")}))` : statuses);
      const result=await query.order("created_at",{ascending:true}).order("id",{ascending:true}).limit(200);
      if(result.error)mapReadError(result.error);
      const batch=(result.data??[]) as unknown as OrderRow[];orders.push(...batch);
      if(batch.length<200)break;
      const last=batch[batch.length-1];cursor={createdAt:last.created_at,id:last.id};
    }
    view.totalCount = includeCompletedToday && scope === "hall"
      ? orders.filter(order => isCurrentOrder({ status: order.status, paymentStatus: order.payment_status })).length
      : orders.length;
  }
  const orderIds = orders.map((order) => order.id);
  const displayedTable = (order: OrderRow) => !history && order.service_table_id ? order.service_table_id : order.menu_table_id;
  const tableIds = [...new Set(orders.map(displayedTable))];
  if (!history) await clearFinishedImportantTables(menuSiteId);

  const chunks = (ids:string[]) => Array.from({length:Math.ceil(ids.length/100)},(_,index)=>ids.slice(index*100,index*100+100));
  const itemColumns = "id, order_id, item_name_snapshot, base_price_snapshot, option_price_snapshot, unit_price_snapshot, quantity, line_total_snapshot, display_order";
  const [tables,items] = await Promise.all([
    (async()=>{const rows:Array<{id:string;label:string;point_kind:string;important_at?:string|null;important_memo?:string|null}>=[];for(const ids of chunks(tableIds)){
      const result=await supabase.from("menu_tables").select("id,label,point_kind,important_at,important_memo").eq("menu_site_id",menuSiteId).in("id",ids);
      if(result.error)mapReadError(result.error);rows.push(...(result.data??[]));
    }return rows;})(),
    (async()=>{const rows:ItemRow[]=[];for(const ids of chunks(orderIds))for(let offset=0;;offset+=500){
      const itemQuery = supabase.from("menu_customer_order_items");
      const selection = scope === "kitchen"
        ? itemQuery.select(`${itemColumns}, cooking_completed_at, menu_item:menu_items!menu_customer_order_items_menu_item_id_fkey(id, menu_site_id, sort_order, price_note, category:menu_categories!menu_items_category_id_fkey(id, name, menu_site_id, sort_order))` as const)
        : readItemDetail
          ? itemQuery.select(`${itemColumns}, cooking_completed_at, menu_item:menu_items!menu_customer_order_items_menu_item_id_fkey(id, menu_site_id, price_note)` as const)
          : itemQuery.select(itemColumns);
      const result = await selection.eq("menu_site_id",menuSiteId).in("order_id",ids).order("display_order",{ascending:true}).order("id",{ascending:true}).range(offset,offset+499);
      if(result.error)mapReadError(result.error);const batch=result.data??[];rows.push(...batch);if(batch.length<500)break;
    }return rows;})(),
  ]);
  const options:OptionRow[]=[];
  for(const ids of chunks(items.map(item=>item.id)))for(let offset=0;;offset+=500){
    const result=await supabase.from("menu_customer_order_item_options").select("order_item_id, group_name_snapshot, value_name_snapshot, price_delta_snapshot, display_order").eq("menu_site_id",menuSiteId).in("order_item_id",ids).order("display_order",{ascending:true}).order("id",{ascending:true}).range(offset,offset+499);
    if(result.error)mapReadError(result.error);const batch=result.data??[];options.push(...batch);if(batch.length<500)break;
  }
  const importantById = new Map(tables.map(table=>[table.id,importantMark(table)]));
  // 처리한 사람 (OpsSubC 02-2): history rows show the person who last moved the order. Appearance only.
  const ownerUserId = menuSiteResult.data.user_id;
  const staffNames = new Map<string, string>();
  if (history) {
    const staff = await loadMenuSiteStaff(supabase, [menuSiteId]).catch(() => new Map<string, MenuSiteStaffPerson[]>());
    for (const person of staff.get(menuSiteId) ?? []) staffNames.set(person.userId, person.name ?? person.email ?? "직원");
    view.handlers = [{ id: ownerUserId, name: "사장" }, ...[...staffNames].filter(([id]) => id !== ownerUserId).map(([id, name]) => ({ id, name }))];
  }
  const handlerOf = (userId: string | null) => !userId ? null
    : userId === ownerUserId ? { name: "사장", owner: true } : { name: staffNames.get(userId) ?? "직원", owner: false };
  const tableById = new Map(tables.map(table=>[table.id,table]));
  const optionsByItemId = new Map<string, OptionRow[]>();
  for (const option of options) {
    const bucket = optionsByItemId.get(option.order_item_id) ?? [];
    bucket.push(option);
    optionsByItemId.set(option.order_item_id, bucket);
  }
  const itemsByOrderId = new Map<string, ItemRow[]>();
  for (const item of items) {
    const bucket = itemsByOrderId.get(item.order_id) ?? [];
    bucket.push(item);
    itemsByOrderId.set(item.order_id, bucket);
  }

  return {
    view,
    menuSite: { id: menuSiteResult.data.id, name: menuSiteResult.data.name },
    settings: menuSiteResult.data.settings,
    viewerUserId: context.actorUserId,
    autoAccept,
    acceptReminderMinutes: orderSettings.acceptReminderMinutes ?? 0,
    permissions: {
      canManage: hasMenuSitePermission(context, "order.manage"),
      canManageKitchen: hasMenuSitePermission(context, "kitchen.manage"),
      canCancelUnpaid: hasMenuSitePermission(context, "order.cancel_unpaid"),
      canMarkManualPayment: hasMenuSitePermission(context, "payment.manual"),
    },
    orders: orders.map((order) => ({
      id: order.id,
      orderNumber: order.order_number,
      tableId: displayedTable(order),
      ...(order.settlement_group_id ? { settlementGroupId: order.settlement_group_id } : {}),
      tableLabel: orderPlaceLabel(tableById.get(displayedTable(order)), readOrderServiceMode(order.service_mode)),
      ...(readOrderServiceMode(order.service_mode) !== "table" ? { serviceMode: readOrderServiceMode(order.service_mode) } : {}),
      ...(!history ? { important: importantById.get(displayedTable(order)) ?? null } : {}),
      status: order.status,
      nextStatus: order.status === "cooking" ? null : getNextOrderStatus(order.status),
      paymentStatus: order.payment_status,
      paymentMethod: order.payment_method,
      requestText: order.request_text,
      totalAmount: order.total_amount,
      currency: order.currency,
      createdAt: order.created_at,
      updatedAt: order.updated_at,
      statusUpdatedBy: order.status_updated_by,
      ...(history ? { handler: handlerOf(order.status_updated_by ?? order.payment_completed_by) } : {}),
      paymentCompletedBy: order.payment_completed_by,
      paymentCompletedAt: order.payment_completed_at,
      cancellationReason: order.cancellation_reason,
      canCancelUnpaid: canCancelUnpaidOrder(order.status, order.payment_status),
      canMarkManualPayment: !order.settlement_group_id && canMarkManualPayment(order.status, order.payment_status),
      ...(() => {
        const acceptStage = orderAcceptStage({ status: order.status, staffCreated: Boolean(order.staff_created_by) }, autoAccept);
        return { ...(acceptStage ? { acceptStage } : {}), ...(order.staff_created_by ? { staffCreated: true } : {}) };
      })(),
      items: (itemsByOrderId.get(order.id) ?? []).map(item => {
        const source = item.menu_item?.menu_site_id === menuSiteId ? item.menu_item : null;
        const category = source?.category?.menu_site_id === menuSiteId ? source.category : null;
        const menuSource = scope === "kitchen" && source ? {
          id: source.id,
          sortOrder: source.sort_order ?? 0,
          category: category ? { id: category.id, name: category.name, sortOrder: category.sort_order } : null,
        } : undefined;
        return {
          id: item.id,
          name: item.item_name_snapshot,
          basePrice: item.base_price_snapshot,
          optionPrice: item.option_price_snapshot,
          unitPrice: item.unit_price_snapshot,
          quantity: item.quantity,
          lineTotal: item.line_total_snapshot,
          ...(readItemDetail ? {
            cookingDone: order.status === "ready" || order.status === "served" || Boolean(item.cooking_completed_at),
            priceNote: source?.price_note,
          } : {}),
          ...(scope === "kitchen" ? { menuSource } : {}),
          options: (optionsByItemId.get(item.id) ?? []).map(option => ({
            groupName: option.group_name_snapshot,
            valueName: option.value_name_snapshot,
            priceDelta: option.price_delta_snapshot,
            // The order submission RPC reserves positions 20 and 21 for the item choice and its request.
            ...(readItemDetail ? { kind: option.display_order === 21 ? "request" as const : option.display_order === 20 ? "product" as const : "price" as const } : {}),
          })),
        };
      }),
    })),
  };
}

export async function listKitchenDashboard(menuSiteId: string) {
  const data = await listOrderDashboard(menuSiteId, {}, "kitchen");
  const orders: KitchenOrder[] = data.orders.flatMap(order => {
    const status = KITCHEN_ORDER_STATUSES.find(status => status === order.status);
    // 접수 전 customer orders stay at the counter until 접수하기 (renewal C step 2).
    if (!status || order.acceptStage === "waiting") return [];
    return [{
      id: order.id,
      orderNumber: order.orderNumber,
      tableId: order.tableId,
      tableLabel: order.tableLabel,
      important: order.important ?? null,
      totalAmount: order.totalAmount,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      paymentCompletedAt: order.paymentCompletedAt,
      status,
      createdAt: order.createdAt,
      requestText: order.requestText,
      items: order.items.map(item => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        done: item.cookingDone === true,
        lineTotal: item.lineTotal,
        menuSource: item.menuSource,
        priceNote: item.priceNote,
        options: item.options.map(({ groupName, valueName, kind }) => ({ groupName, valueName, kind })),
      })),
    }];
  });
  // 조리 담당 배정 (2026-12-16): read (and stamp on first sight) who makes each line; null = feature off or unavailable.
  const { readKitchenAssignments } = await import("@/lib/server/kitchen-assignee-service");
  const { readKitchenSettings } = await import("@/lib/kitchen-assignee");
  const kitchenSettings = readKitchenSettings(data.settings);
  const assignments = await readKitchenAssignments(data.menuSite.id, data.settings, orders.flatMap(order => order.items.map(item => ({
    id: item.id, orderId: order.id, quantity: item.quantity, menuItemId: item.menuSource?.id ?? null, categoryId: item.menuSource?.category?.id ?? null,
  }))));
  if (assignments) for (const order of orders) for (const item of order.items) {
    const found = assignments.byItem.get(item.id);
    item.assignee = found?.assignee ?? null;
    item.assigneeManual = found?.manual ?? false;
    if (found?.splits.length) item.splits = found.splits.map(split => ({ ...split, done: split.done || item.done }));
  }
  return { orders, menuSiteName: data.menuSite.name, canManage: data.permissions.canManageKitchen === true,
    kitchenPeople: assignments?.people ?? null, viewerUserId: data.viewerUserId, kitchenSettings,
    // 주방 작업 줄의 주문 받기 (2026-12-10): the order screen's staff order, same permissions.
    canTakeOrders: data.permissions.canManage === true, canPayNow: data.permissions.canMarkManualPayment === true,
    // 주방에서 조리 전 취소: the existing 결제·주문 취소 permission.
    canCancel: data.permissions.canCancelUnpaid === true,
    // 주방에서 결제한 주문 환불 후 취소 (2026-12-10): both halves of 결제·주문 취소, as on the order screen.
    canRefund: data.permissions.canCancelUnpaid === true && data.permissions.canMarkManualPayment === true };
}

/** With 자동 접수 off the kitchen may start only orders the counter accepted (or staff entered). */
async function assertKitchenOrdersAccepted(menuSiteId: string, orderIds: string[]) {
  const supabase = createAdminClient();
  const site = await supabase.from("menu_sites").select("settings").eq("id", menuSiteId).maybeSingle();
  if (site.error) mapReadError(site.error);
  if (readMenuOrderSettings(site.data?.settings).autoAccept !== false) return;
  const { data, error } = await supabase.from("menu_customer_orders").select("id, status, staff_created_by")
    .eq("menu_site_id", menuSiteId).in("id", orderIds);
  if (error) mapReadError(error);
  if ((data ?? []).some(order => isAwaitingAccept({ status: order.status, staffCreated: Boolean(order.staff_created_by) }, false))) {
    throw new OrderManagementError("ORDER_CONFLICT", "카운터에서 접수한 주문만 조리를 시작할 수 있어요.", 409);
  }
}

export async function updateKitchenOrder(input: {
  menuSiteId: unknown;
  orderIds: unknown;
  action: unknown;
  itemId?: unknown;
  checked?: unknown;
}) {
  const menuSiteId = normalizedId(input.menuSiteId);
  const { action } = input;
  if (!Array.isArray(input.orderIds) || input.orderIds.length < 1 || input.orderIds.length > KITCHEN_SELECTION_LIMIT
    || (action !== "start" && action !== "check" && action !== "finish" && action !== "return")
    || (action === "check" && (input.orderIds.length !== 1 || typeof input.checked !== "boolean"))) {
    throw new OrderManagementError("INVALID_INPUT", "올바른 조리 작업을 선택해 주세요.", 400);
  }
  const orderIds = [...new Set(input.orderIds.map(normalizedId))];
  // 조리 단계 변경 (2026-12-07): kitchen work has its own permission so a 주방 직원 can cook without payments.
  const { context, supabase } = await requireMenuSiteWriteAccess(menuSiteId, "kitchen.manage", "kitchen_status_management");
  await assertDashboardEnabled(menuSiteId);
  if (action === "start") await assertKitchenOrdersAccepted(menuSiteId, orderIds);
  const args = { p_menu_site_id: menuSiteId, p_actor_user_id: context.actorUserId, p_action: action };
  const { error } = orderIds.length === 1
    ? await supabase.rpc("manage_kitchen_order", {
      ...args,
      p_order_id: orderIds[0],
      ...(action === "check" ? { p_order_item_id: normalizedId(input.itemId), p_checked: input.checked as boolean } : {}),
    })
    : await supabase.rpc("manage_kitchen_orders", { ...args, p_order_ids: orderIds });
  if (!error) {
    // 주문 번호 = 대기번호 (renewal C step 4-2): a 픽업 store's finished orders join the pickup queue.
    if (action === "finish") {
      const { enqueueFinishedPickupOrders } = await import("@/lib/server/pickup-queue-service");
      await enqueueFinishedPickupOrders({ menuSiteId, orderIds, actorUserId: context.actorUserId })
        .catch(() => console.warn("[pickup-queue] enqueue failed"));
      // 조리 완료 알림톡 자동 발송 (renewal C step 4-4): only when the owner turned it on.
      const { autoSendReadyAlimtalk } = await import("@/lib/server/order-alimtalk-auto-service");
      await autoSendReadyAlimtalk({ menuSiteId, orderIds, actorUserId: context.actorUserId })
        .catch(() => console.warn("[order-alimtalk] auto send failed"));
    }
    return;
  }
  if (error.message === "KITCHEN_ITEMS_INCOMPLETE") {
    throw new OrderManagementError("ORDER_CONFLICT", "모든 메뉴를 체크한 뒤 조리완료 처리할 수 있어요.", 409);
  }
  if (error.message === "KITCHEN_ITEMS_ALREADY_CHECKED") {
    throw new OrderManagementError("ORDER_CONFLICT", "메뉴에 조리 완료 표시가 있으면 조리전으로 되돌릴 수 없어요.", 409);
  }
  if (error.message === "KITCHEN_STATUS_CHANGED") {
    throw new OrderManagementError("ORDER_CONFLICT", "주문 상태가 변경됐어요. 현재 상태를 확인해 주세요.", 409);
  }
  if (error.code === "P0002") {
    throw new OrderManagementError("ORDER_NOT_FOUND", "주문 또는 메뉴를 찾을 수 없어요.", 404);
  }
  mapUpdateError(error);
}

export async function transitionOrderStatus({
  menuSiteId: menuSiteIdValue,
  orderId: orderIdValue,
  nextStatus,
}: {
  menuSiteId: unknown;
  orderId: unknown;
  nextStatus: unknown;
}) {
  const menuSiteId = normalizedId(menuSiteIdValue);
  const orderId = normalizedId(orderIdValue);
  const { context, supabase } = await requireMenuSiteWriteAccess(
    menuSiteId,
    "order.manage",
    "order_status_management",
  );
  await assertDashboardEnabled(menuSiteId);
  const current = await loadOrderForMutation(menuSiteId, orderId);
  let normalizedNext: OrderStatus;
  try {
    normalizedNext = assertOrderStatusTransition(current.status, nextStatus);
  } catch (error) {
    if (error instanceof OrderManagementInputError) {
      throw new OrderManagementError("INVALID_INPUT", error.message, 400);
    }
    throw error;
  }
  const now = new Date().toISOString();
  if (normalizedNext === "ready") {
    throw new OrderManagementError("INVALID_INPUT", "주방 대시보드에서 모든 메뉴를 체크한 뒤 조리완료 처리해 주세요.", 400);
  }
  const update: Database["public"]["Tables"]["menu_customer_orders"]["Update"] = {
    status: normalizedNext,
    status_updated_by: context.actorUserId,
  };
  if (normalizedNext === "accepted") update.accepted_at = now;
  else if (normalizedNext === "cooking") update.cooking_at = now;
  else if (normalizedNext === "served") update.served_at = now;
  else throw new OrderManagementError("INVALID_INPUT", "올바른 다음 주문 상태가 필요해요.", 400);
  const { data, error } = await supabase
    .from("menu_customer_orders")
    .update(update)
    .eq("menu_site_id", menuSiteId)
    .eq("id", orderId)
    .eq("status", current.status)
    .select("id, status")
    .maybeSingle();
  if (error) mapUpdateError(error);
  return assertUpdated(data);
}

/**
 * 여러 건 한꺼번에 접수하기 (renewal C, after step 2): every chosen order still 접수 전 (`received`) becomes 조리 전
 * (`accepted`) in one update; orders that moved on meanwhile are skipped. Same permission as one 접수하기.
 */
export async function acceptWaitingOrders({ menuSiteId: menuSiteIdValue, orderIds: orderIdValues }: { menuSiteId: unknown; orderIds: unknown[] }) {
  const menuSiteId = normalizedId(menuSiteIdValue);
  const orderIds = [...new Set(orderIdValues.map(normalizedId))];
  if (orderIds.length === 0 || orderIds.length > 100) {
    throw new OrderManagementError("INVALID_INPUT", "접수할 주문을 1~100건 골라 주세요.", 400);
  }
  const { context, supabase } = await requireMenuSiteWriteAccess(menuSiteId, "order.manage", "order_status_management");
  await assertDashboardEnabled(menuSiteId);
  const { data, error } = await supabase
    .from("menu_customer_orders")
    .update({ status: "accepted", status_updated_by: context.actorUserId, accepted_at: new Date().toISOString() })
    .eq("menu_site_id", menuSiteId)
    .in("id", orderIds)
    .eq("status", "received")
    .select("id");
  if (error) mapUpdateError(error);
  const accepted = data?.length ?? 0;
  if (accepted === 0) throw new OrderManagementError("ORDER_CONFLICT", "접수할 주문이 없어요. 이미 접수됐는지 확인해 주세요.", 409);
  return { accepted, skipped: orderIds.length - accepted };
}

export async function cancelUnpaidOrder({
  menuSiteId: menuSiteIdValue,
  orderId: orderIdValue,
  reason,
  fromTableDetail = false,
}: {
  menuSiteId: unknown;
  orderId: unknown;
  reason: unknown;
  fromTableDetail?: boolean;
}) {
  const menuSiteId = normalizedId(menuSiteIdValue);
  const orderId = normalizedId(orderIdValue);
  const cancellationReason = normalizedCancellationReason(reason);
  const { context, supabase } = await requireMenuSiteWriteAccess(
    menuSiteId,
    "order.cancel_unpaid",
    "order_unpaid_cancellation",
  );
  await assertDashboardEnabled(menuSiteId);
  const current = await loadOrderForMutation(menuSiteId, orderId);
  if (fromTableDetail && !canCancelTableOrder(current.status, current.payment_status)) {
    throw new OrderManagementError("ORDER_CONFLICT", "조리전 상태의 미결제 주문만 취소할 수 있어요.", 409);
  }
  if (!canCancelUnpaidOrder(current.status, current.payment_status)) {
    throw new OrderManagementError("ORDER_CONFLICT", "미결제·미제공 주문만 취소할 수 있어요.", 409);
  }
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("menu_customer_orders")
    .update({
      status: "cancelled",
      status_updated_by: context.actorUserId,
      cancelled_at: now,
      cancellation_reason: cancellationReason,
    })
    .eq("menu_site_id", menuSiteId)
    .eq("id", orderId)
    .eq("status", current.status)
    .eq("payment_status", "unpaid")
    .select("id, status")
    .maybeSingle();
  if (error) mapUpdateError(error);
  const updated = assertUpdated(data);
  // 주문 취소 → 대기번호 취소: a finished pickup order's number leaves the board with it.
  await import("@/lib/server/pickup-queue-service")
    .then(({ cancelPickupEntriesForOrders }) => cancelPickupEntriesForOrders({ menuSiteId, orderIds: [orderId], actorUserId: context.actorUserId }))
    .catch(() => console.warn("[pickup-queue] order cancel sync failed"));
  return updated;
}

/**
 * 결제한 주문 환불 후 취소 (record only): the order becomes cancelled and its payment refunded.
 * No money moves in the app — counter payments are returned by the store itself.
 * Needs both halves of 결제·주문 취소 (payment.manual + order.cancel_unpaid).
 */
export async function refundPaidOrder({
  menuSiteId: menuSiteIdValue,
  orderId: orderIdValue,
  reason,
  beforeCookingOnly = false,
}: {
  menuSiteId: unknown;
  orderId: unknown;
  reason: unknown;
  /** The kitchen screen refunds only orders still 조리 전 (received/accepted); later stages stay on the order screen. */
  beforeCookingOnly?: boolean;
}) {
  const menuSiteId = normalizedId(menuSiteIdValue);
  const orderId = normalizedId(orderIdValue);
  const cancellationReason = normalizedCancellationReason(reason);
  const { context, supabase } = await requireMenuSiteWriteAccess(
    menuSiteId,
    "payment.manual",
    "order_manual_payment",
  );
  if (!hasMenuSitePermission(context, "order.cancel_unpaid")) {
    throw new OrderManagementError("ORDER_CONFLICT", "결제·주문 취소 권한이 있어야 환불할 수 있어요.", 403);
  }
  await assertDashboardEnabled(menuSiteId);
  const current = await loadOrderForMutation(menuSiteId, orderId);
  if (current.payment_status === "paid") {
    // 온라인 결제(선결제): 조리 전에만 토스로 바로 전액 취소한다.
    if (current.status !== "received" && current.status !== "accepted") {
      throw new OrderManagementError("ORDER_CONFLICT", "온라인 결제 주문은 조리 전에만 환불할 수 있어요.", 409);
    }
    const { refundPrepayOrder } = await import("@/lib/server/order-prepay-checkout-service");
    const result = await refundPrepayOrder({ menuSiteId, orderId, reason: cancellationReason, actorUserId: context.actorUserId });
    if (!result.ok) throw new OrderManagementError("ORDER_CONFLICT", result.message, result.code === "PENDING" ? 503 : 409);
    await import("@/lib/server/pickup-queue-service")
      .then(({ cancelPickupEntriesForOrders }) => cancelPickupEntriesForOrders({ menuSiteId, orderIds: [orderId], actorUserId: context.actorUserId }))
      .catch(() => console.warn("[pickup-queue] order refund sync failed"));
    return { id: orderId, status: "cancelled" as const, onlineRefund: result.amount };
  }
  if (!canRefundPaidOrder(current.status, current.payment_status)) {
    throw new OrderManagementError("ORDER_CONFLICT", "결제 완료로 기록한 주문만 환불할 수 있어요.", 409);
  }
  if (beforeCookingOnly && current.status !== "received" && current.status !== "accepted") {
    throw new OrderManagementError("ORDER_CONFLICT", "조리를 시작한 주문은 주문 화면에서 환불해 주세요.", 409);
  }
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("menu_customer_orders")
    .update({
      status: "cancelled",
      payment_status: "refunded",
      status_updated_by: context.actorUserId,
      cancelled_at: now,
      cancellation_reason: cancellationReason,
    })
    .eq("menu_site_id", menuSiteId)
    .eq("id", orderId)
    .eq("status", current.status)
    .eq("payment_status", "manual_paid")
    .select("id, status")
    .maybeSingle();
  if (error) mapUpdateError(error);
  const updated = assertUpdated(data);
  await import("@/lib/server/pickup-queue-service")
    .then(({ cancelPickupEntriesForOrders }) => cancelPickupEntriesForOrders({ menuSiteId, orderIds: [orderId], actorUserId: context.actorUserId }))
    .catch(() => console.warn("[pickup-queue] order refund sync failed"));
  return updated;
}

/** 주문에서 메뉴 하나 빼기: removes one line and recomputes the total (remove_staff_order_item). */
export async function removeOrderItem({
  menuSiteId: menuSiteIdValue,
  orderId: orderIdValue,
  itemId: itemIdValue,
}: {
  menuSiteId: unknown;
  orderId: unknown;
  itemId: unknown;
}) {
  const menuSiteId = normalizedId(menuSiteIdValue);
  const orderId = normalizedId(orderIdValue);
  const itemId = normalizedId(itemIdValue);
  const { context, supabase } = await requireMenuSiteWriteAccess(
    menuSiteId,
    "order.cancel_unpaid",
    "order_unpaid_cancellation",
  );
  await assertDashboardEnabled(menuSiteId);
  const { data, error } = await supabase.rpc("remove_staff_order_item", {
    p_menu_site_id: menuSiteId,
    p_order_id: orderId,
    p_order_item_id: itemId,
    p_actor_user_id: context.actorUserId,
  });
  if (error?.message === "ORDER_ITEM_REMOVE_LAST") {
    throw new OrderManagementError("ORDER_CONFLICT", "마지막 메뉴는 부분 취소할 수 없어요. 주문 취소를 써 주세요.", 409);
  }
  if (error?.message === "ORDER_ITEM_REMOVE_LOCKED") {
    throw new OrderManagementError("ORDER_CONFLICT", "조리 시작 전 미결제 주문만 부분 취소할 수 있어요.", 409);
  }
  if (error?.message === "ORDER_NOT_FOUND" || error?.message === "ORDER_ITEM_NOT_FOUND") {
    throw new OrderManagementError("ORDER_NOT_FOUND", "주문이나 메뉴를 찾을 수 없어요. 새로고침해 주세요.", 404);
  }
  if (error || !data?.[0]) mapUpdateError(error);
  return data[0];
}

export async function markOrderManualPayment({
  menuSiteId: menuSiteIdValue,
  orderId: orderIdValue,
  method,
  fromTableDetail = false,
  cardApproval = null,
}: {
  menuSiteId: unknown;
  orderId: unknown;
  method: ManualPaymentMethod | unknown;
  fromTableDetail?: boolean;
  /** The approval the ArtiMenu app got from the payment app (카드 only); saved best effort. */
  cardApproval?: OrderCardApproval | null;
}) {
  const menuSiteId = normalizedId(menuSiteIdValue);
  const orderId = normalizedId(orderIdValue);
  const paymentMethod = normalizedPaymentMethod(method);
  const { context, supabase } = await requireMenuSiteWriteAccess(
    menuSiteId,
    "payment.manual",
    "order_manual_payment",
  );
  await assertDashboardEnabled(menuSiteId);
  const current = await loadOrderForMutation(menuSiteId, orderId);
  if (current.settlement_group_id) {
    throw new OrderManagementError("ORDER_CONFLICT", "결합 주문 내역에서 결제를 완료해 주세요.", 409);
  }
  if (fromTableDetail && !canRecordTableOrderPayment(current.status, current.payment_status)) {
    throw new OrderManagementError("ORDER_CONFLICT", "픽업·서빙이 끝난 미결제 주문만 결제 완료로 기록할 수 있어요.", 409);
  }
  if (!canMarkManualPayment(current.status, current.payment_status)) {
    throw new OrderManagementError("ORDER_CONFLICT", "취소되지 않은 미결제 주문만 수동 결제 완료로 표시할 수 있어요.", 409);
  }
  const now = new Date().toISOString();
  const paymentUpdate = supabase
    .from("menu_customer_orders")
    .update({
      payment_status: "manual_paid",
      payment_method: paymentMethod,
      payment_completed_at: now,
      payment_completed_by: context.actorUserId,
    })
    .eq("menu_site_id", menuSiteId)
    .eq("id", orderId)
    .eq("payment_status", "unpaid")
    .is("settlement_group_id", null);
  const eligible = fromTableDetail ? paymentUpdate.eq("status", "served") : paymentUpdate.neq("status", "cancelled");
  const { data, error } = await eligible.select("id, payment_status, payment_method")
    .maybeSingle();
  if (error) mapUpdateError(error);
  const updated = assertUpdated(data);
  if (paymentMethod === "manual_card" && cardApproval) await saveOrderCardApproval(supabase, menuSiteId, [orderId], cardApproval);
  return updated;
}

/**
 * 카드 승인번호 저장 (2026-12-17, migration 20261217084309_add_order_card_approvals.sql). Best effort after the payment
 * is recorded: before the migration (or on any error) the payment stands and only the approval is not kept, so
 * 환불 후 취소 falls back to this device's copy or the card slip.
 */
async function saveOrderCardApproval(supabase: ReturnType<typeof createAdminClient>, menuSiteId: string, orderIds: string[], approval: OrderCardApproval) {
  try {
    const { error } = await supabase.from("menu_customer_orders")
      .update({ card_approval_no: approval.approvalNo, card_approval_date: approval.approvalDate, card_approval_amount: approval.amount } as never)
      .eq("menu_site_id", menuSiteId)
      .in("id", orderIds)
      .eq("payment_status", "manual_paid")
      .eq("payment_method", "manual_card");
    if (error) console.warn("[order-card-approval] save failed", error.code ?? error.message);
  } catch (error) {
    console.warn("[order-card-approval] save failed", error instanceof Error ? error.message : error);
  }
}

/** The saved card approval of one card-paid order, for 환불 후 취소; null when none is saved or it cannot be read. */
export async function readOrderCardApproval({ menuSiteId: menuSiteIdValue, orderId: orderIdValue }: { menuSiteId: unknown; orderId: unknown }): Promise<OrderCardApproval | null> {
  const menuSiteId = normalizedId(menuSiteIdValue);
  const orderId = normalizedId(orderIdValue);
  const { supabase } = await requireMenuSiteWriteAccess(menuSiteId, "payment.manual", "order_manual_payment");
  try {
    const { data, error } = await supabase.from("menu_customer_orders")
      .select("card_approval_no, card_approval_date, card_approval_amount" as never)
      .eq("menu_site_id", menuSiteId)
      .eq("id", orderId)
      .eq("payment_method", "manual_card")
      .maybeSingle();
    if (error || !data) return null;
    const row = data as unknown as { card_approval_no: string | null; card_approval_date: string | null; card_approval_amount: number | null };
    const approval = parseOrderCardApproval({ approvalNo: row.card_approval_no, approvalDate: row.card_approval_date, amount: row.card_approval_amount });
    return approval;
  } catch {
    return null;
  }
}

/** 여러 건 한 번에 결제 (2026-12-13, user: "한 번에 결제 ok"): the table detail records an outside payment for several
 *  served, unpaid, ungrouped orders of one menu at once. All of them must qualify or nothing is written; the update
 *  repeats every condition so an order that changed in between is not touched, and a shortfall is reported. */
export async function markOrdersManualPayment({ menuSiteId: menuSiteIdValue, orderIds: orderIdValues, method, cardApproval = null }: {
  menuSiteId: unknown;
  orderIds: unknown[];
  method: ManualPaymentMethod | unknown;
  cardApproval?: OrderCardApproval | null;
}) {
  const menuSiteId = normalizedId(menuSiteIdValue);
  const orderIds = [...new Set(orderIdValues.map(normalizedId))];
  if (orderIds.length === 0 || orderIds.length > 100) {
    throw new OrderManagementError("INVALID_INPUT", "결제할 주문을 1~100건 골라 주세요.", 400);
  }
  const paymentMethod = normalizedPaymentMethod(method);
  const { context, supabase } = await requireMenuSiteWriteAccess(menuSiteId, "payment.manual", "order_manual_payment");
  await assertDashboardEnabled(menuSiteId);
  for (const orderId of orderIds) {
    const current = await loadOrderForMutation(menuSiteId, orderId);
    if (current.settlement_group_id) {
      throw new OrderManagementError("ORDER_CONFLICT", "결합 주문은 결합 결제로 완료해 주세요.", 409);
    }
    if (!canRecordTableOrderPayment(current.status, current.payment_status)) {
      throw new OrderManagementError("ORDER_CONFLICT", "픽업·서빙이 끝난 미결제 주문만 결제 완료로 기록할 수 있어요.", 409);
    }
  }
  const { data, error } = await supabase
    .from("menu_customer_orders")
    .update({
      payment_status: "manual_paid",
      payment_method: paymentMethod,
      payment_completed_at: new Date().toISOString(),
      payment_completed_by: context.actorUserId,
    })
    .eq("menu_site_id", menuSiteId)
    .in("id", orderIds)
    .eq("payment_status", "unpaid")
    .eq("status", "served")
    .is("settlement_group_id", null)
    .select("id");
  if (error) mapUpdateError(error);
  const paid = data?.length ?? 0;
  if (paid === 0) throw new OrderManagementError("ORDER_CONFLICT", "결제할 주문이 없어요. 주문 상태를 확인해 주세요.", 409);
  if (paymentMethod === "manual_card" && cardApproval) await saveOrderCardApproval(supabase, menuSiteId, data!.map(row => row.id), cardApproval);
  return { paid, skipped: orderIds.length - paid };
}

export async function moveTableOrders(input: {
  menuSiteId: unknown;
  sourceTableId: unknown;
  destinationTableId: unknown;
  orderIds: unknown[];
  requestId: unknown;
}) {
  const menuSiteId = normalizedId(input.menuSiteId);
  const source = normalizedId(input.sourceTableId);
  const destination = normalizedId(input.destinationTableId);
  const orderIds = [...new Set(input.orderIds.map(normalizedId))];
  const requestId = normalizedId(input.requestId);
  if (source === destination || !orderIds.length) {
    throw new OrderManagementError("INVALID_INPUT", "이동할 주문과 다른 테이블을 선택해 주세요.", 400);
  }
  const { context, supabase } = await requireMenuSiteWriteAccess(menuSiteId, "order.manage", "order_status_management");
  await assertDashboardEnabled(menuSiteId);
  const { data, error } = await supabase.rpc("move_table_orders", {
    p_menu_site_id: menuSiteId,
    p_source_table_id: source,
    p_destination_table_id: destination,
    p_order_ids: orderIds,
    p_request_id: requestId,
    p_actor_user_id: context.actorUserId,
  });
  if (error?.message === "ORDER_MOVE_GROUPED") {
    throw new OrderManagementError("ORDER_CONFLICT", "결합된 테이블은 해제한 뒤 이동할 수 있어요.", 409);
  }
  if (error?.message === "ORDER_MOVE_DESTINATION_OCCUPIED") {
    throw new OrderManagementError("ORDER_CONFLICT", "목적지에 진행 중인 주문이나 이용 중인 손님이 있어요. 다른 테이블을 선택해 주세요.", 409);
  }
  if (error?.message === "ORDER_MOVE_SOURCE_CHANGED") {
    throw new OrderManagementError("ORDER_CONFLICT", "선택한 테이블의 주문이 바뀌었어요. 창을 닫고 주문을 다시 확인해 주세요.", 409);
  }
  if (error?.message === "ORDER_MOVE_TABLE_UNAVAILABLE") {
    throw new OrderManagementError("ORDER_CONFLICT", "이동할 수 없는 테이블이에요. 테이블 상태를 다시 확인해 주세요.", 409);
  }
  if (error || !data) mapUpdateError(error);
  return data;
}

export async function listOpenOrderSettlements(menuSiteId: string): Promise<OrderSettlementGroup[]> {
  await requireMenuSitePermission(menuSiteId, "order.read");
  const supabase = createAdminClient();
  const groups: OrderSettlementGroup[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase.from("menu_order_settlement_groups")
      .select("id, table_ids").eq("menu_site_id", menuSiteId).is("closed_at", null)
      .order("created_at").order("id").range(offset, offset + 499);
    if (error || !data) mapReadError(error);
    groups.push(...data.map(row => ({ id: row.id, tableIds: row.table_ids })));
    if (data.length < 500) return groups;
  }
}

export async function manageOrderSettlement(input: {
  menuSiteId: unknown;
  action: "combine" | "release" | "pay";
  requestId: unknown;
  groupId: unknown;
  tableIds: unknown[];
  orderIds: unknown[];
  expectedTotal: unknown;
  method: unknown;
  /** 결합 결제 through the ArtiMenu app's payment app (2026-12-17): saved on every paid order of the group. */
  cardApproval?: OrderCardApproval | null;
}) {
  const menuSiteId = normalizedId(input.menuSiteId);
  const creating = input.action === "combine";
  const paying = input.action === "pay";
  const requestId = normalizedId(input.requestId);
  const groupId = creating ? null : normalizedId(input.groupId);
  const tableIds = creating ? [...new Set(input.tableIds.map(normalizedId))] : [];
  const orderIds = input.action === "release" ? [] : [...new Set(input.orderIds.map(normalizedId))];
  const expectedTotal = paying ? Number(input.expectedTotal) : null;
  if (paying && (typeof input.expectedTotal !== "string" || !/^\d+$/.test(input.expectedTotal)
    || !Number.isSafeInteger(expectedTotal) || !orderIds.length)) {
    throw new OrderManagementError("INVALID_INPUT", "결합 결제 금액을 다시 확인해 주세요.", 400);
  }
  const method = paying ? normalizedPaymentMethod(input.method) : null;
  const { context, supabase } = await requireMenuSiteWriteAccess(menuSiteId,
    paying ? "payment.manual" : "order.manage", paying ? "order_manual_payment" : "order_status_management");
  await assertDashboardEnabled(menuSiteId);
  const { data, error } = await supabase.rpc("manage_order_settlement_group", {
    p_menu_site_id: menuSiteId, p_actor_user_id: context.actorUserId, p_action: input.action,
    p_request_id: requestId, p_group_id: groupId, p_table_ids: tableIds, p_order_ids: orderIds,
    p_expected_total: expectedTotal, p_payment_method: method,
  });
  if (error?.message === "ORDER_GROUP_PAY_CHANGED") {
    throw new OrderManagementError("ORDER_CONFLICT", "결합 주문의 상태나 금액이 바뀌었어요. 모든 주문이 픽업·서빙 완료인지 다시 확인해 주세요.", 409);
  }
  if (error?.message.startsWith("ORDER_GROUP_")) {
    throw new OrderManagementError("ORDER_CONFLICT", "테이블이나 주문 상태가 바뀌었어요. 주문 관리에서 다시 확인해 주세요.", 409);
  }
  if (error || !data) mapUpdateError(error);
  if (paying && method === "manual_card" && input.cardApproval) await saveOrderCardApproval(supabase, menuSiteId, orderIds, input.cardApproval);
  return { count: data, groupId: groupId ?? requestId };
}
