"use client";

import "@/components/renewal/template-detail.css";

import { useEffect } from "react";
import { toast } from "sonner";

import ScrollToTopButton from "@/app/components/ui/ScrollToTop";
import { ImageCarousel } from "@/app/components/ui/image-carousel";
import { ShareDialog } from "@/app/components/ui/share-dialog";
import { Heart, Share2 } from "@/app/components/ui/site-icon";
import type { CatalogImage } from "@/lib/catalog-designs";

import useTemplateFavorites from "./useTemplateFavorites";

/** Heart and share in the buy card's first row (2026-12-04, TplDetail canvas); same favourite and share logic as before. */
export function TemplateDetailActions({ designId, name }: { designId: string; name: string }) {
  const { favorites, toggle, busy, message } = useTemplateFavorites();
  const liked = favorites.includes(designId);
  useEffect(() => { if (message) toast.error(message); }, [message]);
  return <div className="am-detail-tools" role="group" aria-label="템플릿 좋아요와 공유" data-template-detail-tools>
    <button type="button" className="am-detail-ib" aria-label={`${name} 좋아요${liked ? " 취소" : ""}`} aria-pressed={liked} disabled={busy} onClick={() => toggle(designId)}><Heart size={20} fill={liked ? "currentColor" : "none"} aria-hidden="true" /></button>
    <ShareDialog title="마음에 드는 아티메뉴 디자인을 공유해 보세요." trigger={<button type="button" className="am-detail-ib" aria-label="템플릿 공유하기"><Share2 size={20} aria-hidden="true" /></button>} />
  </div>;
}

/** Large image with small thumbnails; arrows appear on hover or focus on PC, phones swipe. */
export default function TemplateDetailGallery({ images, name }: { images: readonly CatalogImage[]; name: string }) {
  return <section aria-label={`${name} 디자인 갤러리`}>
    <ImageCarousel images={images} name={name} presentation="gallery" showThumbnails arrowVisibility="on-interaction" sizes="(min-width: 1200px) 1100px, (min-width: 768px) 62vw, 100vw" />
  </section>;
}

/** The shared back-to-top button; it needs a client boundary. */
export function TemplateDetailScrollTop() {
  return <ScrollToTopButton />;
}
