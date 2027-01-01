import type { Metadata } from "next";

import { redirect } from "next/navigation";

import PaidApplyPage from "../_components/PaidApplyPage";
import { catalogDesigns, getSelectableCatalogDesign } from "@/lib/catalog-designs";
import { getBasicPaymentProduct } from "@/lib/payments";

export const metadata: Metadata = {
  title: "베이직·다이닝 신청/결제 | ArtiMenu",
  description: "베이직 또는 다이닝 메뉴판 1개를 월 구독하며 같은 서비스의 모든 지원 템플릿을 이용합니다. 첫 구독은 계정당 최초 1회 30일 무료체험을 제공합니다.",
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

export default async function ApplyBasicPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const resolvedSearchParams = await searchParams;
  const designParam = typeof resolvedSearchParams.design === "string" ? resolvedSearchParams.design : undefined;
  const templateParam = Array.isArray(resolvedSearchParams.template) ? resolvedSearchParams.template[0] : resolvedSearchParams.template;
  const design = getSelectableCatalogDesign(designParam)
    ?? catalogDesigns.find((item) => item.service !== "display" && item.templateKey === templateParam);
  // The purchase page has no picker (2026-12-04): without a chosen Basic/Dining template the visitor picks one first.
  if (!design || design.service === "display") redirect("/templates");
  // The chosen template decides the service, so a stale `product` cannot switch the design behind the buyer.
  const initialBasicProductKey = getBasicPaymentProduct(design.service === "dining" ? "business_basic_multi_monthly" : "business_basic_single_monthly")?.product_key;

  return (
    <PaidApplyPage
      serviceType="menu"
      nextPath={createPathWithQuery("/apply/basic", resolvedSearchParams)}
      initialBasicProductKey={initialBasicProductKey}
      initialMenuDesignId={design.id}
      initialChanging={resolvedSearchParams.change === "1"}
      initialTemplateKey={design.templateKey}
    />
  );
}
