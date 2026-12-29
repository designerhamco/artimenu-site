import type { Metadata } from "next";

import Footer from "@/app/components/layout/Footer";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import AmPricing from "@/components/renewal/AmPricing";

export const metadata: Metadata = {
  title: "요금 안내 | ArtiMenu",
  description: "아티메뉴 베이직·다이닝 이용 범위(메뉴판 · 호출 · 매장 운영)와 디스플레이 요금, 30일 무료 체험, 오픈 멤버 가격을 확인하세요.",
};

/** 요금 안내 (2026-12-10, Pricing / PricingMobile 시안). */
export default function PricingPage() {
  return (
    <>
      {/* 휴대폰에선 아래 고정 버튼과 겹치므로 템플릿 상세처럼 도움말 버튼을 띄우지 않는다. */}
      <OfficialSiteNavbar showSupportLauncher={false} />
      <main className="am am-price-page">
        <AmPricing />
      </main>
      <Footer column="home" />
    </>
  );
}
