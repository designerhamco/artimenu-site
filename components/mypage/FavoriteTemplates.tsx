'use client';
import { useState } from 'react';
import Link from 'next/link';

import { ArrowRight } from '@/app/components/ui/site-arrow';
import { ImageCarousel } from '@/app/components/ui/image-carousel';
import { Eye, Heart } from '@/app/components/ui/site-icon';
import { AmNotice, amButtonClass } from '@/components/renewal';
import { AmScope } from '@/components/renewal/account';
import { AmTemplateCard, AmTemplateGrid } from '@/components/renewal/AmTemplateCard';
import useTemplateFavorites from '@/components/templates/useTemplateFavorites';
import { getCatalogDesign, type CatalogDesign } from '@/lib/catalog-designs';
import { SERVICE_CATEGORY_LABELS } from '@/lib/service-categories';

type ServiceFilter = 'all' | CatalogDesign['service'];

const FILTERS: { value: ServiceFilter; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'basic', label: '베이직' },
  { value: 'dining', label: '다이닝' },
  { value: 'display', label: '디스플레이' },
];

const LAYOUT_LABELS: Record<CatalogDesign['itemLayout'], string> = { list: '리스트형', album: '앨범형' };

function chipsOf(design: CatalogDesign) {
  if (design.kind !== 'designer') return undefined;
  return design.service === 'display' ? [design.structureLabel] : [design.structureLabel, LAYOUT_LABELS[design.itemLayout]];
}

/**
 * 좋아요한 템플릿 (2026-12-04 renewal, Fav / FavMobile / FavStates canvas). Liked templates as common template cards
 * (`AmTemplateCard`: heart beside the name like the catalog), filterable by service, each with 미리보기 (new window)
 * and 이 템플릿으로 시작 (the template's own start link). Un-liking removes the card and offers 되돌리기 in the toast.
 */
export default function FavoriteTemplates({ initialFavorites }: { initialFavorites: readonly string[]; showHeading?: boolean }) {
  const { favorites, toggle, busy, message } = useTemplateFavorites(initialFavorites, { undoUnlike: true });
  const [filter, setFilter] = useState<ServiceFilter>('all');
  const designs = favorites.map(getCatalogDesign).filter((design): design is CatalogDesign => design !== null);
  const counts = Object.fromEntries(FILTERS.map(item => [item.value, item.value === 'all' ? designs.length : designs.filter(design => design.service === item.value).length]));
  const visible = filter === 'all' ? designs : designs.filter(design => design.service === filter);

  return (
    <AmScope>
      {message ? <AmNotice tone="error" role="alert">{message}</AmNotice> : null}

      {designs.length ? (
        <>
          <div className="am-row-between">
            <div className="am-segtabs am-fav-filter" role="group" aria-label="서비스로 골라 보기">
              {FILTERS.map(item => (
                <button key={item.value} type="button" className="am-segtab" aria-pressed={filter === item.value} onClick={() => setFilter(item.value)}>
                  {item.label}<span className="am-segtab-count">{counts[item.value]}</span>
                </button>
              ))}
            </div>
            <Link href="/templates" className="am-text-link">템플릿 더 둘러보기<ArrowRight size={16} aria-hidden="true" /></Link>
          </div>

          {visible.length ? (
            <AmTemplateGrid>
              {visible.map(design => {
                const service = SERVICE_CATEGORY_LABELS[design.service];
                return (
                  <AmTemplateCard
                    key={design.id}
                    data-catalog-design={design.id}
                    media={<ImageCarousel images={design.images} name={design.name} href={design.detailHref} arrowVisibility="on-interaction" />}
                    meta={design.kind === 'designer' ? `${service} · ${design.categoryLabel}` : `${service} · 기본 디자인`}
                    name={design.name}
                    href={design.detailHref}
                    liked
                    likeDisabled={busy}
                    onToggleLike={() => toggle(design.id)}
                    chips={chipsOf(design)}
                    description={design.description}
                    actions={<>
                      <Link href={design.previewHref} prefetch={false} target="_blank" rel="noopener noreferrer" className={amButtonClass()} aria-label={`${design.name} 템플릿 미리보기 (새 창)`}>
                        <Eye aria-hidden="true" />미리보기
                      </Link>
                      <Link href={design.startHref} className={amButtonClass({ variant: 'primary' })}>이 템플릿으로 시작</Link>
                    </>}
                  />
                );
              })}
            </AmTemplateGrid>
          ) : (
            <div className="am-card am-blank">
              <b>{FILTERS.find(item => item.value === filter)?.label} 템플릿 중 좋아요한 것이 없어요</b>
              <button type="button" className={amButtonClass()} onClick={() => setFilter('all')}>전체 보기</button>
            </div>
          )}
        </>
      ) : (
        <div className="am-card am-blank am-fav-blank">
          <span className="am-fav-blank-icon" aria-hidden="true"><Heart /></span>
          <b>좋아요한 템플릿이 아직 없어요</b>
          <span>템플릿 목록에서 하트를 누르면 이곳에 모아 볼 수 있어요.</span>
          <Link href="/templates" className={amButtonClass({ variant: 'primary', size: 'lg' })}>템플릿 둘러보기</Link>
        </div>
      )}
    </AmScope>
  );
}
