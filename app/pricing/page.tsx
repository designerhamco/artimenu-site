import SitePageHeader from "@/components/layout/SitePageHeader";
import type { Metadata } from "next";
import Link from "next/link";

import Footer from "@/app/components/layout/Footer";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import { publicBasicProducts } from "@/lib/public-product-details";
import ProductOfferCard from "@/components/marketing/ProductOfferCard";
import { Badge } from "@/app/components/ui/badge";

export const metadata: Metadata = {
  title: "요금제 및 상품 | ArtiMenu",
  description: "아티메뉴의 메뉴판별 월 구독, 30일 무료체험, 오픈 얼리버드 가격을 확인하세요.",
};

const upcomingServices = [
  {
    name: "아티메뉴 디스플레이",
    description: "디스플레이 메뉴판 1개를 월 구독하며 같은 서비스의 모든 지원 템플릿을 이용합니다. 계정당 최초 1회 30일 무료체험을 제공합니다.",
    price: "정상가 월 12,900원 · 얼리버드 월 10,900원",
    cta: "준비 중",
  },
  {
    name: "아티메뉴 커스텀",
    description: "브랜딩과 인터랙션을 담은 맞춤 제작 상담형 상품입니다.",
    price: "별도 견적",
    href: "/apply/custom",
    cta: "상담 신청하기",
  },
] as const;

export default function PricingPage() {
  return (
    <>
      <OfficialSiteNavbar />
      <main className="site-gutter site-page-spacing-compact min-h-screen bg-white text-zinc-950">
        <div className="mx-auto w-full max-w-[var(--site-content-width)]">
          <SitePageHeader title="요금제 안내" />
          <div className="site-notice mb-8 p-5">
            <p className="type-body-sm">모든 금액은 부가세 포함입니다. 오픈 얼리버드는 2026년 10월 1일부터 12월 31일까지 가입할 수 있으며, 구독 유지 중 할인 가격이 유지됩니다.</p>
            <p className="type-body-sm mt-2">베이직·다이닝·디스플레이는 각각의 서비스 요금이 적용됩니다. 같은 서비스의 모든 지원 템플릿은 추가 요금 없이 교체할 수 있습니다.</p>
            <div className="mt-4 flex flex-wrap gap-3"><Link href="/templates" data-purpose="primary-action" className="site-button site-button-primary">상품 선택하기</Link><Link href="/mypage" className="site-button site-button-link">마이페이지</Link></div>
          </div>

          <section aria-labelledby="basic-products-heading">
            <div className="site-section-heading mb-5 flex flex-col items-center gap-2">
              <div>
                <p className="text-copy font-medium text-zinc-600">현재 신청 가능</p>
                <h2 id="basic-products-heading" className="type-subsection-title mt-1">베이직·다이닝 플랜</h2>
              </div>
              <p className="break-keep text-copy font-medium text-zinc-600">상품별 이용기간·제공 시점·환불 기준을 상세 페이지에서 확인할 수 있습니다.</p>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              {publicBasicProducts.map((product) => (
                <ProductOfferCard key={product.slug} product={product} />
              ))}
            </div>
          </section>

          <section className="mt-12 border-t border-zinc-200 pt-10" aria-labelledby="upcoming-services-heading">
            <h2 id="upcoming-services-heading" className="type-subsection-title text-center">다른 서비스</h2>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {upcomingServices.map((plan) => (
                <article key={plan.name} className="site-section flex min-h-[250px] flex-col p-7">
                  <h3 className="type-subsection-title">{plan.name}</h3>
                  <p className="mt-4 flex-1 break-keep text-copy font-semibold leading-relaxed text-zinc-600">{plan.description}</p>
                  <p className="type-item-title mt-6 text-zinc-950">{plan.price}</p>
                  {"href" in plan ? (
                    <Link
                      href={plan.href}
                      data-purpose="primary-action"
                      className="site-button site-button-primary mt-6"
                    >
                      {plan.cta}
                    </Link>
                  ) : (
                    <Badge>
                      {plan.cta}
                    </Badge>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
