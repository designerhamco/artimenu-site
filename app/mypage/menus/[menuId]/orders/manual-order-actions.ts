"use server";

import { revalidatePath } from "next/cache";
import { getDiningTemplateFeatures } from "@/lib/dining-product-tiers";
import { getPublicMenuDataBySlug } from "@/lib/menu-page-data";
import type { ManualOrderActions, ManualOrderCategory, ManualOrderSubmission } from "@/lib/manual-order";
import { normalizeOrderManagementId } from "@/lib/order-management";
import { isOrderDashboardRuntimeEnabledForSite } from "@/lib/order-dashboard-runtime";
import { normalizeOrderPhone } from "@/lib/order-session-policy";
import { isPostpayOrderRuntimeEnabledForSite } from "@/lib/postpay-order-runtime";
import { InvalidPostpayOrderPayloadError, parsePostpayOrderPayload } from "@/lib/postpay-order-payload";
import { MenuSiteAccessError } from "@/lib/menu-site-permissions";
import { requireMenuSitePermission, requireMenuSiteWriteAccess } from "@/lib/server/menu-site-access-service";
import { getPostpayOrderCatalog } from "@/lib/server/postpay-order-catalog-service";
import { hasPaidTableOperationsAccess } from "@/lib/server/table-operations-eligibility-service";
import { createAdminClient } from "@/lib/supabase/admin";
import { markOrderManualPayment, OrderManagementError } from "@/lib/server/order-management-service";

async function canCreateOrders(menuSiteId: string) {
  return isOrderDashboardRuntimeEnabledForSite(menuSiteId) && isPostpayOrderRuntimeEnabledForSite(menuSiteId)
    && await hasPaidTableOperationsAccess(menuSiteId, "orders");
}

export async function loadManualOrderCatalog(siteId: string): ReturnType<ManualOrderActions["load"]> {
  try {
    const menuSiteId = normalizeOrderManagementId(siteId);
    await requireMenuSitePermission(menuSiteId, "order.manage");
    if (!await canCreateOrders(menuSiteId)) return { error: "이 메뉴판에서는 수동 주문을 등록할 수 없어요." };
    const { data: site } = await createAdminClient().from("menu_sites").select("slug, template_key, status").eq("id", menuSiteId).single();
    if (!site || site.status !== "published" || !getDiningTemplateFeatures(site.template_key).order) {
      return { error: "주문 가능한 공개 메뉴판을 확인해 주세요." };
    }

    const data = await getPublicMenuDataBySlug(site.slug);
    if (!data || data.menuSite.id !== menuSiteId) return { error: "메뉴판을 불러오지 못했어요." };
    const categoryIds = new Map<string, string | null>();
    const items = await getPostpayOrderCatalog(menuSiteId, data, categoryIds);
    // 품절 menus, shown dimmed (same visible/price rules as the order catalog, only sold out).
    const { data: soldOutRows } = await createAdminClient().from("menu_items").select("id, name, price, category_id")
      .eq("menu_site_id", menuSiteId).eq("visible", true).eq("price_visible", true).eq("is_sold_out", true)
      .order("sort_order").limit(500);
    const categories: ManualOrderCategory[] = data.categories.map(category => ({
      id: category.id, name: category.name, items: items.filter(item => categoryIds.get(item.id) === category.id),
      soldOut: (soldOutRows ?? []).filter(row => row.category_id === category.id).map(row => ({ id: row.id, name: row.name, price: row.price ?? 0 })),
    })).filter(category => category.items.length > 0 || Boolean(category.soldOut?.length));
    const uncategorized = items.filter(item => categoryIds.get(item.id) == null);
    if (uncategorized.length) categories.push({ id: "uncategorized", name: "기타 메뉴", items: uncategorized });
    return { catalog: categories };
  } catch (error) {
    return { error: error instanceof MenuSiteAccessError ? error.message : "메뉴 목록을 불러오지 못했어요." };
  }
}

export async function submitManualOrderAction(siteId: string, input: ManualOrderSubmission): ReturnType<ManualOrderActions["submit"]> {
  try {
    const menuSiteId = normalizeOrderManagementId(siteId);
    const serviceMode = input.serviceMode === "here" || input.serviceMode === "takeout" ? input.serviceMode : "table";
    const payload = parsePostpayOrderPayload({
      menuSiteId, clientRequestId: input.clientRequestId, lines: input.lines, notificationPhone: input.notificationPhone,
      requestText: input.requestText,
    });
    if (!Number.isInteger(input.expectedTotal) || input.expectedTotal < 0 || input.expectedTotal > 100_000_000) {
      return { error: "주문 금액을 확인해 주세요." };
    }
    let phone: string | null;
    try {
      phone = normalizeOrderPhone(payload.notificationPhone?.trim());
    } catch {
      return { error: "휴대폰 번호를 확인해 주세요." };
    }
    const { supabase, context } = await requireMenuSiteWriteAccess(menuSiteId, "order.manage", "order_status_management");
    if (!await canCreateOrders(menuSiteId)) return { error: "이 메뉴판에서는 수동 주문을 등록할 수 없어요." };
    // 테이블 없는 주문 (2026-12-18): 매장 · 자리 미정 / 포장 go on the store's hidden counter point, made on first use.
    let tableId: string;
    if (serviceMode === "table") tableId = normalizeOrderManagementId(input.tableId);
    else {
      const counter = await createAdminClient().rpc("ensure_counter_point", { p_menu_site_id: menuSiteId });
      if (counter.error || typeof counter.data !== "string") return { error: "주문을 받을 준비를 하지 못했어요. 다시 시도해 주세요." };
      tableId = counter.data;
    }
    // 주문 전체 요청사항 (2026-12-07) and 어디서 먹나요 (2026-12-18): v3 passes both to the same order writer as customer orders.
    const args = {
      p_menu_site_id: menuSiteId, p_table_id: tableId, p_actor_user_id: context.actorUserId,
      p_client_request_id: payload.clientRequestId, p_lines: payload.lines, p_notification_phone: phone,
      p_expected_total: input.expectedTotal, p_request_text: (payload.requestText || null) as string,
    };
    let { data, error } = await supabase.rpc("submit_manual_staff_order_v3", { ...args, p_service_mode: serviceMode });
    // Before the 테이블 없는 주문 migration is applied, a table order still goes through v2.
    if (error?.code === "PGRST202" && serviceMode === "table") ({ data, error } = await supabase.rpc("submit_manual_staff_order_v2", args));
    if (error?.message === "POINT_RECEPTION_UNAVAILABLE" && serviceMode !== "table") return { error: "메뉴판을 공개해야 주문을 받을 수 있어요." };
    if (error?.message === "POINT_RECEPTION_UNAVAILABLE") return { error: await receptionBlockedMessage(supabase, menuSiteId, tableId) };
    if (error?.message === "ORDER_POINT_INACTIVE") return { error: "등록할 테이블·키오스크가 비활성 상태예요." };
    if (error?.code === "22023") return { error: "메뉴의 판매 상태, 가격 또는 옵션이 변경됐어요. 메뉴를 다시 선택해 주세요.", refreshCatalog: true };
    if (error || !data?.[0]) return { error: "주문을 등록하지 못했어요. 다시 시도해 주세요." };

    const orderId = data[0].order_id;
    // 지금 받음: record the outside payment right away (needs 결제·주문 취소). The order stays even if this fails.
    let paid = false, paymentError: string | undefined;
    if (input.payNow === "manual_cash" || input.payNow === "manual_card") {
      try {
        await markOrderManualPayment({ menuSiteId, orderId, method: input.payNow });
        paid = true;
      } catch (error) {
        paymentError = error instanceof OrderManagementError || error instanceof MenuSiteAccessError
          ? error.message : "결제 완료를 기록하지 못했어요.";
      }
    }

    revalidatePath(`/mypage/menus/${menuSiteId}/orders`);
    revalidatePath(`/mypage/menus/${menuSiteId}/kitchen`);
    revalidatePath("/mypage/operations/orders");
    return { orderId, paid, paymentError };
  } catch (error) {
    return { error: error instanceof MenuSiteAccessError || error instanceof InvalidPostpayOrderPayloadError
      ? error.message : "주문을 등록하지 못했어요. 입력한 내용을 확인해 주세요." };
  }
}

/** Why the reception guard refused a staff order (2026-12-13, user: "안내하는 문구가 좀 모호하네"): the guard raises one
 *  code for three causes, so read them back and name the one that applies — 주문 받기 off, menu not public, table off. */
async function receptionBlockedMessage(supabase: Awaited<ReturnType<typeof requireMenuSiteWriteAccess>>["supabase"], menuSiteId: string, tableId: string) {
  const [{ data: site }, { data: point }] = await Promise.all([
    supabase.from("menu_sites").select("status, settings").eq("id", menuSiteId).maybeSingle(),
    supabase.from("menu_tables").select("status").eq("id", tableId).eq("menu_site_id", menuSiteId).maybeSingle(),
  ]);
  const settings = site?.settings as { table_order?: { orderEnabled?: unknown } } | null | undefined;
  if (site && settings?.table_order?.orderEnabled !== true) return "주문 받기가 꺼져 있어요. 위쪽 막대의 '주문 받기'를 켜면 주문을 넣을 수 있어요.";
  if (site && site.status !== "published") return "메뉴판이 공개 중이 아니에요. 메뉴판을 공개하면 주문을 넣을 수 있어요.";
  if (point && point.status !== "active") return "이 테이블이 꺼져 있어요. 테이블 배치에서 켜면 주문을 넣을 수 있어요.";
  return "지금은 이 테이블에 주문을 넣을 수 없어요. 주문 받기와 메뉴판 공개 상태를 확인해 주세요.";
}
