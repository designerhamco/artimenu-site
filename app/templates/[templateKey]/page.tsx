import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import Footer from "@/app/components/layout/Footer";
import { ArrowUpRight } from "@/app/components/ui/site-arrow";
import { Bell, Eye, Globe, LayoutPanelTop, Megaphone, Monitor, Palette, Timer } from "@/app/components/ui/site-icon";
import OfficialSiteNavbar from "@/components/layout/OfficialSiteNavbar";
import { AmButton, amButtonClass } from "@/components/renewal";
import AmTemplateFeatures from "@/components/renewal/AmTemplateFeatures";
import { AmDetailBar, AmDetailBarSpace, AmDetailBuy, AmDetailFacts, AmDetailPage, AmDetailSection } from "@/components/renewal/AmTemplateDetail";
import { templateCardChips } from "@/components/templates/template-card-copy";
import TemplateDetailGallery, { TemplateDetailActions, TemplateDetailScrollTop } from "@/components/templates/TemplateDetailGallery";
import TemplateDetailRelated from "@/components/templates/TemplateDetailRelated";
import { catalogDesigns, getCatalogDesign } from "@/lib/catalog-designs";
import { isDisplayCheckoutEnabled } from "@/lib/display-checkout-qa";
import { formatProductPrice } from "@/lib/public-product-details";
import { DETAIL_FEATURES, getDetailFeatureNote, getDetailFeaturePresentation, getDetailFeatureSlides, getDetailHighlights, type DetailHighlight } from "@/lib/template-detail-features";
import { getPublicTemplateDetail, getTemplateDetailInfo } from "@/lib/template-details";

type Props = { params: Promise<{ templateKey: string }> };

const HIGHLIGHT_ICONS: Record<DetailHighlight["id"], typeof Palette> = { design: Palette, languages: Globe, sale: Timer, promo: Megaphone, service: Bell, cover: LayoutPanelTop, screens: Monitor };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const template = getPublicTemplateDetail((await params).templateKey);
  if (!template) notFound();
  return { title: `${template.name} 디자인 템플릿 | ArtiMenu`, description: template.description };
}

/** Template detail (2026-12-04, TplDetail / TplDetailMobile canvas). Gating, prices and links are unchanged. */
export default async function TemplateDetailPage({ params }: Props) {
  const template = getPublicTemplateDetail((await params).templateKey);
  if (!template) notFound();
  const info = getTemplateDetailInfo(template);
  const checkoutEnabled = !info.display || isDisplayCheckoutEnabled();
  const design = getCatalogDesign(template.key);
  const { album } = getDetailFeaturePresentation(template);
  // Same industry name as the catalog and related cards ("카페베이커리"), falling back to the template record.
  const categoryLabel = design?.categoryLabel ?? template.categoryLabel;
  const price = formatProductPrice(info.pricing.earlyBirdMonthly);

  const features = DETAIL_FEATURES.map(feature => ({ id: feature.id, label: feature.label, slides: getDetailFeatureSlides(feature, { album, multiPage: info.multiPage }), note: getDetailFeatureNote(template, feature.id) }));
  const highlights = getDetailHighlights(template).map(item => {
    const Icon = HIGHLIGHT_ICONS[item.id];
    return { key: item.id, icon: <Icon aria-hidden="true" />, label: item.label, value: item.value };
  });
  // Up to four other templates of the same service, the same kind first.
  const others = design ? catalogDesigns.filter(item => item.service === design.service && item.id !== design.id) : [];
  const related = [...others.filter(item => item.kind === design?.kind), ...others.filter(item => item.kind !== design?.kind)].slice(0, 4).map(item => item.id);

  const start = (block: boolean) => info.selectable
    ? checkoutEnabled
      ? <Link href={info.startHref} className={amButtonClass({ variant: "primary", size: "lg", block })}>이 디자인으로 시작</Link>
      : <AmButton variant="primary" size="lg" block={block} disabled>디스플레이 신청 준비 중</AmButton>
    : null;
  const previewLabel = `${template.name} 미리보기 (새 창)`;

  return <>
    <OfficialSiteNavbar showSupportLauncher={false} />
    <main className="am-detail-page">
      <div className="site-container" data-site-column="gallery">
        <AmDetailPage
          crumbs={[{ label: "디자인 템플릿", href: "/templates" }, { label: info.serviceLabel, href: info.listHref }, { label: template.name }]}
          gallery={<TemplateDetailGallery images={info.images} name={template.name} />}
          buy={<AmDetailBuy
            meta={categoryLabel === info.serviceLabel ? info.serviceLabel : `${info.serviceLabel} · ${categoryLabel}`}
            tools={<TemplateDetailActions designId={template.key} name={template.name} />}
            name={template.name}
            description={template.description}
            chips={design ? templateCardChips(design) : undefined}
            plan={info.selectable ? info.formatLabel : undefined}
            planNote={info.display ? "디스플레이 1개 · TV 여러 대 · 월 구독" : "메뉴판 1개 · 월 구독"}
            price={price}
            regularPrice={formatProductPrice(info.pricing.regularMonthly)}
            notice={info.selectable ? (checkoutEnabled ? <><b>첫 구독은 30일 무료</b>계정당 한 번, 결제수단을 등록하고 시작해요. 체험이 끝나면 매월 자동 결제돼요.</> : "디스플레이는 현재 출시 준비 중입니다.") : undefined}
            noticeTone={checkoutEnabled ? "trial" : "info"}
            actions={<>
              {start(true)}
              <Link href={info.previewHref} target="_blank" rel="noopener noreferrer" aria-label={previewLabel} className={amButtonClass({ size: "lg", block: true })}>미리보기<ArrowUpRight size={18} aria-hidden="true" /></Link>
            </>}
            fine={info.selectable && checkoutEnabled ? "같은 서비스의 다른 템플릿으로 언제든 추가 요금 없이 바꿀 수 있어요." : undefined}
          />}
          wide={related.length ? <AmDetailSection title={`${info.serviceLabel}의 다른 템플릿`} titleId="template-detail-related"
            action={<Link href={info.listHref} className="am-detail-link">전체 보기</Link>}>
            <TemplateDetailRelated ids={related} />
          </AmDetailSection> : null}
        >
          <AmDetailSection title="이 템플릿으로 할 수 있는 것" titleId="template-detail-highlights"><AmDetailFacts items={highlights} /></AmDetailSection>
          <AmDetailSection title="쓸 수 있는 기능" titleId="template-detail-features"
            action={<Link href="/guides?plan=basic" target="_blank" rel="noopener noreferrer" aria-label="사용 방법 (새 창)" className="am-detail-link">사용 방법<ArrowUpRight size={16} aria-hidden="true" /></Link>}>
            <AmTemplateFeatures features={features} />
          </AmDetailSection>
        </AmDetailPage>
      </div>
    </main>
    <Footer column="home" />
    <AmDetailBarSpace />
    <AmDetailBar price={info.selectable ? price : undefined}>
      <Link href={info.previewHref} target="_blank" rel="noopener noreferrer" aria-label={previewLabel} className={amButtonClass({ size: "icon" })}><Eye aria-hidden="true" /></Link>
      {start(false)}
    </AmDetailBar>
    <TemplateDetailScrollTop />
  </>;
}
