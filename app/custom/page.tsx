import type { Metadata } from "next";

import Footer from "@/app/components/layout/Footer";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";

export const metadata: Metadata = {
  title: "커스텀 | ArtiMenu",
  description: "주문 제작형 메뉴판과 브랜드 맞춤형 메뉴 경험을 제공하는 아티메뉴 프리미엄 서비스입니다.",
};

export default function CustomPage() {
  return (
    <>
      <OfficialSiteNavbar />
      <main className="min-h-screen bg-white text-zinc-950">
        <section className="site-gutter border-b border-zinc-200 py-20 md:py-28">
          <div className="site-page-heading max-w-[var(--site-content-width)]">
            <span className="type-caption inline-flex rounded-full site-brand-note px-3 py-1">
              PREMIUM CUSTOM
            </span>
            <h1 className="type-page-title mt-8 text-zinc-950">
              커스텀
            </h1>
            <p className="type-page-description mt-6 max-w-2xl text-zinc-700">
              주문 제작형 메뉴판과 브랜드 맞춤형 메뉴 경험을 제공하는 프리미엄 서비스입니다.
            </p>
            <p className="type-body-sm mt-4 max-w-2xl text-zinc-500">
              상세 페이지 준비 중입니다. 곧 자세한 내용을 안내드릴 예정입니다.
            </p>
            <div className="mt-10">
              <a
                href="mailto:admin@dndcommerce.co.kr"
                className="am-btn am-btn-primary"
              >
                문의하기
              </a>
            </div>
          </div>
        </section>

        <section className="site-gutter py-16 md:py-20">
          <div className="mx-auto grid max-w-[var(--site-content-width)] gap-8 md:grid-cols-3">
            <div>
              <p className="text-copy font-medium tracking-[0.18em] text-zinc-600">01</p>
              <h2 className="type-subsection-title mt-3">브랜드 맞춤 구성</h2>
              <p className="site-body-support mt-4 text-zinc-600">
                매장의 톤, 메뉴 구조, 운영 방식에 맞춰 메뉴 경험의 형태를 함께 설계합니다.
              </p>
            </div>
            <div>
              <p className="text-copy font-medium tracking-[0.18em] text-zinc-600">02</p>
              <h2 className="type-subsection-title mt-3">주문 제작 화면</h2>
              <p className="site-body-support mt-4 text-zinc-600">
                정형 템플릿으로 담기 어려운 브랜드 전용 레이아웃과 인터랙션을 준비합니다.
              </p>
            </div>
            <div>
              <p className="text-copy font-medium tracking-[0.18em] text-zinc-600">03</p>
              <h2 className="type-subsection-title mt-3">문의 기반 진행</h2>
              <p className="site-body-support mt-4 text-zinc-600">
                구체적인 범위와 제작 일정은 상담을 통해 차분하게 안내드릴 예정입니다.
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
