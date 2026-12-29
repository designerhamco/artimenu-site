import type { Metadata } from "next";

import SitePage from "@/components/layout/SitePage";
import DiningPage from "@/components/renewal/dining/DiningPage";

export const metadata: Metadata = {
  title: "다이닝 메뉴판 | ArtiMenu",
  description: "커버부터 코스, 단품, 와인까지 한 장씩 넘겨 보는 디지털 메뉴판이에요. 레스토랑, 와인바, 코스 식당에 잘 맞아요.",
};

/** 다이닝 소개 (2026-12-29, canvas Dining · DiningM). `workspace`: the page draws its own title. See docs/dining-page.md. */
export default function DiningIntroductionPage() {
  return <SitePage workspace title="다이닝 메뉴판"><DiningPage /></SitePage>;
}
