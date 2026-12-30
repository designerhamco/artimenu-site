import "server-only";

import { getPublicMenuDataBySlug } from "@/lib/menu-page-data";
import { quoteOrderLines } from "@/lib/order-cart-line";
import type { PostpayOrderInput } from "@/lib/postpay-order-payload";
import { getPostpayOrderCatalog } from "@/lib/server/postpay-order-catalog-service";
import type { createAdminClient } from "@/lib/supabase/admin";

/**
 * 손님 화면의 합계가 지금 금액과 같은지 확인한다 (2026-12-30). 기간할인이 끝난 뒤에도 할인 금액이 보이던 화면의 주문을 막는다.
 * 손님 화면과 같은 목록으로 계산하고, 읽지 못하거나 팔 수 없게 된 메뉴가 있으면 받지 않는다. 합계를 보내지 않는 예전 화면은 그대로 둔다.
 */
export async function checkOrderPrice(
  supabase: ReturnType<typeof createAdminClient>,
  input: PostpayOrderInput,
  tableVisitSessionId: string,
): Promise<"ok" | "changed" | "unavailable"> {
  if (input.expectedTotal == null) return "ok";
  const { data: site } = await supabase.from("menu_sites").select("slug").eq("id", input.menuSiteId).maybeSingle();
  const data = site ? await getPublicMenuDataBySlug(site.slug) : null;
  const total = data && data.menuSite.id === input.menuSiteId
    ? quoteOrderLines(input.lines, await getPostpayOrderCatalog(input.menuSiteId, data)) : null;
  if (total === input.expectedTotal) return "ok";
  // 이미 접수된 주문을 다시 보낸 것(응답을 못 받은 경우)은 그 주문을 돌려준다.
  const { data: accepted } = await supabase.from("menu_customer_orders").select("id").eq("menu_site_id", input.menuSiteId)
    .eq("table_visit_session_id", tableVisitSessionId).eq("client_request_id", input.clientRequestId).maybeSingle();
  if (accepted) return "ok";
  return total === null ? "unavailable" : "changed";
}
