"use client";
import Link from "next/link";

import { ImageCarousel } from "@/app/components/ui/image-carousel";
import { Eye } from "@/app/components/ui/site-icon";
import { amButtonClass } from "@/components/renewal";
import { AmTemplateCard } from "@/components/renewal/AmTemplateCard";
import type { CatalogDesign } from "@/lib/catalog-designs";
import { isTemplateNew } from "@/lib/template-release";

import { templateCardChips, templateCardMeta } from "./template-card-copy";

/**
 * Catalog card (2026-12-04, TplCard canvas): the common template card (`AmTemplateCard`) with two actions, 미리보기 in a
 * new window and 자세히 보기 to the detail page, where "이 디자인으로 시작" lives. Same data, heart and carousel as before.
 */
export default function CatalogDesignCard({design,liked,busy,onToggle}:{design:CatalogDesign;liked:boolean;busy:boolean;onToggle:(id:string)=>void}) {
  return <div className="am am-tcard-cell site-template-selection-card" data-catalog-design={design.id} data-catalog-service={design.service}>
    <AmTemplateCard
      heading="h2"
      media={<ImageCarousel images={design.images} name={design.name} href={design.detailHref} arrowVisibility="on-interaction" />}
      meta={templateCardMeta(design)}
      name={design.name}
      href={design.detailHref}
      liked={liked}
      likeDisabled={busy}
      onToggleLike={() => onToggle(design.id)}
      chips={templateCardChips(design)}
      description={design.description}
      actionsPlacement="media"
      badge={isTemplateNew(design.id) ? "NEW" : undefined}
      actions={<>
        <Link href={design.previewHref} prefetch={false} target="_blank" rel="noopener noreferrer" className={amButtonClass()} aria-label={`${design.name} 템플릿 미리보기 (새 창)`}><Eye aria-hidden="true" />미리보기</Link>
        <Link href={design.detailHref} className={amButtonClass({ variant: "primary" })} aria-label={`${design.name} 템플릿 자세히 보기`}>자세히 보기</Link>
      </>}
    />
  </div>;
}
