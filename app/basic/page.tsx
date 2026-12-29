import type { Metadata } from "next";

import SitePage from "@/components/layout/SitePage";
import BasicPage from "@/components/renewal/basic/BasicPage";

export const metadata: Metadata = {
  title: "베이직 메뉴판 | ArtiMenu",
  description: "메뉴를 한 장에 다 보여주는 디지털 메뉴판이에요. QR, 태블릿, 카운터 모니터에서 함께 쓰고 디자인은 몇 번이든 바꿀 수 있어요.",
};

/** 베이직 소개 (2026-12-29, canvas Basic · BasicM). `workspace`: the page draws its own title. See docs/basic-page.md. */
export default function BasicIntroductionPage() {
  return <SitePage workspace title="베이직 메뉴판"><BasicPage /></SitePage>;
}
