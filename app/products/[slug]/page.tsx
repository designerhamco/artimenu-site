import { ArrowLeft } from "@/app/components/ui/site-arrow";
import { getCatalogDesign } from "@/lib/catalog-designs";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import Footer from "@/app/components/layout/Footer";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import {
  formatProductPrice,
  getPublicBasicProduct,
  publicBasicProducts,
} from "@/lib/public-product-details";
import { getDiningProductTier, getDiningTierLabel } from "@/lib/dining-product-tiers";
import { Badge } from "@/app/components/ui/badge";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return publicBasicProducts.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getPublicBasicProduct(slug);

  if (!product) {
    return { title: "상품을 찾을 수 없습니다 | ArtiMenu" };
  }

  return {
    title: `${product.name} | ArtiMenu`,
    description: product.summary,
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = getPublicBasicProduct(slug);

  if (!product) notFound();

  const purchaseHref = getCatalogDesign(product.standardDesignId)!.startHref;
  const templateTier = getDiningProductTier(product.productKey) ?? "single";

  return (
    <>
      <OfficialSiteNavbar />
      <main className="site-gutter min-h-screen bg-white py-14 text-zinc-950 md:py-20">
        <article className="mx-auto max-w-5xl">
          <Link href="/pricing" className="text-copy font-medium text-zinc-500 transition hover:text-zinc-950">
            <ArrowLeft size={16} className="inline-block align-text-bottom" aria-hidden="true" /> 요금제 안내
          </Link>

          <header className="mt-7 grid gap-8 site-section p-7 md:grid-cols-[1fr_320px] md:p-10">
            <div>
              <Badge>
                베이직·다이닝
              </Badge>
              <h1 className="type-page-title mt-5">{product.shortName}</h1>
              <p className="type-page-description mt-5 max-w-2xl text-zinc-600">
                {product.summary}
              </p>
            </div>
            <div className="rounded-none bg-zinc-950 p-6 text-white">
              <p className="text-copy font-medium text-zinc-400">오픈 얼리버드 · 부가세 포함</p>
              <p className="mt-2 type-price-compact">{formatProductPrice(product.price)}</p>
              <p className="mt-2 text-copy font-semibold text-zinc-400">
                정상가 월 {formatProductPrice(product.regularPrice)} · {product.billingLabel}
              </p>
              <Link
                href={purchaseHref}
                data-purpose="primary-action"
                className="site-button site-button-outline mt-6"
              >
                이 상품 신청하기
              </Link>
            </div>
          </header>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <section className="site-section p-7">
              <h2 className="type-content-title">상품·제공 정보</h2>
              <dl className="mt-6 space-y-5 text-copy">
                {[
                  ["서비스 형태", "온라인 디지털 메뉴판 서비스(실물 배송 없음)"],
                  ["이용기간", product.servicePeriod],
                  ["구매 대상", product.buyerRequirement],
                  ["제공 시점", product.provision],
                  ["교환 안내", "실물 상품이 아니므로 배송·교환은 제공되지 않습니다. 상품 적용 오류는 고객지원 확인 후 바로잡습니다."],
                ].map(([label, value]) => (
                  <div key={label} className="border-b border-zinc-100 pb-5 last:border-0 last:pb-0">
                    <dt className="font-bold text-zinc-950">{label}</dt>
                    <dd className="mt-2 break-keep font-semibold leading-relaxed text-zinc-600">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="site-section p-7">
              <h2 className="type-content-title">포함 기능</h2>
              <ul className="mt-6 space-y-3 text-copy font-semibold leading-relaxed text-zinc-600">
                <li>• {product.productKey === "business_basic_single_monthly" ? "베이직" : "다이닝"} 메뉴판 1개 생성 및 관리</li>
                <li>• {getDiningTierLabel(templateTier)} 기본 디자인 선택 및 교체</li>
                <li>• 메뉴·가격·이미지·매장 정보 편집</li>
                <li>• 공개 URL과 QR 코드 제공</li>
                <li>• 모바일·태블릿·PC 반응형 메뉴판</li>
              </ul>
              <p className="mt-6 rounded-none bg-zinc-50 p-4 break-keep text-support font-medium leading-relaxed text-zinc-500">
                메뉴판 1개당 월 구독 1건이 적용됩니다. 같은 서비스의 모든 지원 템플릿을 추가 요금 없이 교체할 수 있습니다.
              </p>
            </section>
          </div>

          <section className="site-section mt-6 p-7 md:p-9">
            <h2 className="type-content-title">구독 해지·청약철회·환불 안내</h2>
            <ul className="mt-5 space-y-3 break-keep text-copy font-semibold leading-relaxed text-zinc-600">
              {product.cancellation.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
            <p className="mt-5 text-support font-medium leading-relaxed text-zinc-500">
              자세한 기준은 <Link href="/terms" className="underline underline-offset-2">이용약관</Link>을 확인해주세요. 환불 문의: admin@dndcommerce.co.kr / 010-3646-0642
            </p>
          </section>
        </article>
      </main>
      <Footer />
    </>
  );
}
