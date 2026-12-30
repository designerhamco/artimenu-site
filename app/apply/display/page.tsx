import type { Metadata } from "next";
import Link from "next/link";
import { SERVICE_HOME_HREFS } from "@/lib/service-home-navigation";

import Footer from "@/app/components/layout/Footer";
import PaidApplyPage from "@/app/apply/_components/PaidApplyPage";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import { isDisplayCheckoutEnabled } from "@/lib/display-checkout-qa";

export const metadata: Metadata = {
  title: "디스플레이 메뉴판 만들기 | ArtiMenu",
  description: "TV·모니터에 띄우는 아티메뉴 디스플레이 메뉴판을 신청하세요. 첫 30일은 무료예요.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function createPathWithQuery(pathname: string, searchParams: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(searchParams)) {
    if (Array.isArray(value)) {
      value.forEach((item) => params.append(key, item));
      continue;
    }

    if (typeof value === "string") {
      params.set(key, value);
    }
  }

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

function getSingleSearchParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function ApplyDisplayPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const resolvedSearchParams = await searchParams;

  if (isDisplayCheckoutEnabled()) {
    return (
      <PaidApplyPage
        serviceType="screen"
        nextPath={createPathWithQuery("/apply/display", resolvedSearchParams)}
        initialRecoverPaymentId={getSingleSearchParam(resolvedSearchParams.recoverPaymentId)}
        initialRecoverSubscriptionId={getSingleSearchParam(resolvedSearchParams.recoverSubscriptionId)}
        initialTemplateKey={getSingleSearchParam(resolvedSearchParams.template)}
        initialMenuDesignId={getSingleSearchParam(resolvedSearchParams.design)}
      />
    );
  }

  return (
    <>
      <OfficialSiteNavbar />
      <main className="site-gutter min-h-screen bg-white py-16 text-zinc-950">
        <div className="mx-auto w-full max-w-4xl">
          <section className="site-section p-8 md:p-12">
            <h1 className="type-page-title">
              아티메뉴 디스플레이는 준비 중입니다.
            </h1>
            <p className="type-page-description mt-5 max-w-2xl text-zinc-500">
              아티메뉴 디스플레이 전용 템플릿 준비 후 신청할 수 있습니다. 현재는 결제, 템플릿 선택, 공개 주소 입력을 진행하지 않습니다.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/templates"
                data-purpose="primary-action"
                className="site-button site-button-primary inline-flex items-center justify-center"
              >
                상품 선택으로 돌아가기
              </Link>
              <Link
                href={SERVICE_HOME_HREFS.display}
                className="site-button site-button-outline inline-flex items-center justify-center"
              >
                아티메뉴 디스플레이 소개 보기
              </Link>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
