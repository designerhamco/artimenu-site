import type { Metadata } from "next";

import SitePage from "@/components/layout/SitePage";
import { ApplicationDetail, ApplicationQueue, isApplicationTab } from "@/components/purchase-application/ApplicationAdmin";
import { AmNotice } from "@/components/renewal";
import "@/components/renewal/purchase-application.css";
import { PurchaseApplicationError, loadPurchaseApplicationDetail, loadPurchaseApplicationQueue } from "@/lib/server/purchase-application-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "서류 확인 | 아티메뉴", robots: { index: false, follow: false } };

export default async function PurchaseApplicationsAdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { application, status, page, done, email } = await searchParams;
  const tab = isApplicationTab(status) ? status : "reviewing";
  const pageNumber = typeof page === "string" && /^[1-9]\d{0,3}$/.test(page) ? Number(page) : 1;
  let detail: Awaited<ReturnType<typeof loadPurchaseApplicationDetail>> | undefined;
  let queue: Awaited<ReturnType<typeof loadPurchaseApplicationQueue>> | undefined;
  let problem = "";
  try {
    if (typeof application === "string") detail = await loadPurchaseApplicationDetail(application);
    else queue = await loadPurchaseApplicationQueue(tab, pageNumber);
  } catch (error) {
    if (!(error instanceof PurchaseApplicationError)) console.error("[purchase-application] admin page failed", error instanceof Error ? error.message : "unknown");
    problem = error instanceof PurchaseApplicationError ? error.message : "신청을 불러오지 못했어요.";
  }
  return (
    <SitePage title="서류 확인" typography="management" align="start">
      <div className="am am-pa-admin">
        {done === "approved" || done === "rejected" ? (
          <AmNotice tone={email === "failed" ? "warning" : "success"} role="status">
            {done === "approved" ? "승인했어요." : "반려했어요."} {email === "failed" ? "그런데 안내 메일은 보내지 못했어요." : "구매자에게 메일로 알려 줬어요."}
          </AmNotice>
        ) : null}
        {detail ? <ApplicationDetail {...detail} /> : null}
        {queue ? <ApplicationQueue tab={tab} page={pageNumber} {...queue} /> : null}
        {problem ? <AmNotice tone="error" role="alert">{problem}</AmNotice> : null}
      </div>
    </SitePage>
  );
}
