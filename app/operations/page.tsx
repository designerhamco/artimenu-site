import type { Metadata } from "next";

import SitePage from "@/components/layout/SitePage";
import OperationsPage from "@/components/renewal/operations/OperationsPage";

export const metadata: Metadata = {
  title: "주문·주방 관리 | ArtiMenu",
  description: "쓰던 태블릿으로 주문, 주방, 호출, 알림, 매출까지 한곳에서 봐요. 손님이 주문하면 카운터와 주방에 바로 떠요.",
};

/** 주문·주방 관리 소개 (2026-12-29, canvas OpsNew · OpsNewM). `workspace`: the page draws its own title. See docs/operations-page.md. */
export default function OperationsIntroductionPage() {
  return <SitePage workspace title="주문·주방 관리"><OperationsPage /></SitePage>;
}
