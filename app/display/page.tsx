import type { Metadata } from "next";

import SitePage from "@/components/layout/SitePage";
import DisplayPage from "@/components/renewal/display/DisplayPage";

export const metadata: Metadata = {
  title: "디스플레이 메뉴판 | ArtiMenu",
  description: "매장 TV에 크게 띄우는 디지털 메뉴판이에요. 메뉴, 사진, 영상 중에서 골라 띄우고, 카페, 패스트푸드, 푸드코트에 잘 맞아요.",
};

/** 디스플레이 소개 (2026-12-29, canvas Display · DisplayM). `workspace`: the page draws its own title. See docs/display-page.md. */
export default function DisplayIntroductionPage() {
  return <SitePage workspace title="디스플레이 메뉴판"><DisplayPage /></SitePage>;
}
