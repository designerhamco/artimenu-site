import type { Metadata } from "next";
import Link from "next/link";

import { ArrowRight } from "@/app/components/ui/site-arrow";
import SitePage from "@/components/layout/SitePage";
import { amButtonClass } from "@/components/renewal";
import { AmCatalogBand } from "@/components/renewal/AmCatalog";
import TemplateGallery from "@/components/apply/TemplateGallery";
import { normalizeCatalogService } from "@/lib/catalog-designs";

export const metadata: Metadata = {
  title: "디자인 템플릿 | ArtiMenu",
  description: "아티메뉴 베이직, 다이닝, 디스플레이에 맞는 템플릿을 둘러보세요.",
};

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;

  return (
    <SitePage title="매장에 맞는 디자인 선택" description="같은 서비스 안에서는 언제든 추가 요금 없이 바꿀 수 있어요." descriptionPurpose="essential" column="gallery">

    <TemplateGallery
      initialService={normalizeCatalogService(query.plan)}
      initialKind={query.category === "standard" ? "standard" : "designer"}
      initialFilter={query.filter ?? "all"}
      initialLayoutFilter={query.layout ?? "all"}
      initialMoodFilter={query.mood ?? "all"}
      initialColorFilter={query.color ?? "all"}
      initialQuery={typeof query.q === "string" ? query.q : ""}
      initialThumbnailSize={typeof query.view === "string" ? query.view : undefined}
    />

    <AmCatalogBand title="원하는 디자인이 없나요?" description="브랜드에 맞춘 디자인과 기능이 필요하면 커스텀 제작을 상담해 주세요."
      action={<Link href="/apply/custom" className={amButtonClass()}>커스텀 상담<ArrowRight size={16} aria-hidden="true" /></Link>} />
    </SitePage>
  );
}
