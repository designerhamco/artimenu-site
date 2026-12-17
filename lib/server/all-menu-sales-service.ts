import "server-only";
import { combineSalesSummaries, type AllMenuSalesEntry } from "@/lib/all-menu-sales";
import { isStoreOperationsTemplate } from "@/lib/operations-dashboard";
import { getSalesSummaryDashboard } from "@/lib/server/sales-summary-service";
import type { StoreOperationsSite } from "@/lib/server/store-operations-context";

/** A menu left out of 전체 메뉴판 매출, with the reason shown as a gray row. */
export type AllMenuSalesSkipped = { id: string; name: string; reason: string };

/** Menus whose sales this person may read (same gate as each menu's own 매출 page). */
export function allMenuSalesSites(sites: readonly StoreOperationsSite[]) {
  return sites.filter(site => isStoreOperationsTemplate(site.templateKey) && site.operationAccess.sales && site.permissions.includes("sales.read"));
}

/**
 * 전체 메뉴판 매출 (2026-12-17, canvas RestE2 04): reads each menu's own month summary with its own permission check,
 * four at a time, and adds them up. A menu that cannot be read stays out of the total and is named.
 */
export async function loadAllMenuSales(sites: readonly StoreOperationsSite[], at: Date) {
  const eligible = allMenuSalesSites(sites);
  const entries: AllMenuSalesEntry[] = [];
  const skipped: AllMenuSalesSkipped[] = [];
  for (let offset = 0; offset < eligible.length; offset += 4) {
    const batch = eligible.slice(offset, offset + 4);
    const results = await Promise.allSettled(batch.map(site => getSalesSummaryDashboard(site.menuSiteId, at)));
    results.forEach((result, index) => {
      const site = batch[index];
      const name = site.name || "이름 없는 메뉴판";
      if (result.status === "fulfilled") entries.push({ site: { id: site.menuSiteId, name }, summary: result.value.summary });
      else {
        console.warn("[all-menu-sales] summary load failed", { menuSiteId: site.menuSiteId, message: result.reason instanceof Error ? result.reason.message : "unknown" });
        skipped.push({ id: site.menuSiteId, name, reason: "매출을 불러오지 못했어요" });
      }
    });
  }
  for (const site of sites) {
    if (eligible.includes(site)) continue;
    const name = site.name || "이름 없는 메뉴판";
    if (!isStoreOperationsTemplate(site.templateKey)) skipped.push({ id: site.menuSiteId, name, reason: "주문을 받지 않는 메뉴판이에요" });
    else if (!site.permissions.includes("sales.read")) skipped.push({ id: site.menuSiteId, name, reason: "매출을 볼 권한이 없어요" });
    else skipped.push({ id: site.menuSiteId, name, reason: "이 메뉴판은 아직 매출을 쓸 수 없어요" });
  }
  return { combined: combineSalesSummaries(entries), readCount: entries.length, eligibleCount: eligible.length, skipped };
}
