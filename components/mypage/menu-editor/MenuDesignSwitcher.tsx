'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { ChevronDown } from '@/app/components/ui/site-arrow';
import { Eye, Heart, Search } from '@/app/components/ui/site-icon';
import { AmCard, AmNotice, amButtonClass } from '@/components/renewal';
import AmDialog from '@/components/renewal/AmDialog';
import { AmKv } from '@/components/renewal/account';
import { AmTemplateCard, AmTemplateGrid } from '@/components/renewal/AmTemplateCard';
import { templateCardChips, templateCardMeta } from '@/components/templates/template-card-copy';
import useTemplateFavorites from '@/components/templates/useTemplateFavorites';
import HelpTooltip from '@/components/ui/HelpTooltip';
import { CATALOG_INDUSTRIES, catalogDesigns, getCatalogDesign, getSelectableCatalogDesign, type CatalogDesign, type CatalogIndustry } from '@/lib/catalog-designs';
import type { MenuDesignAccess, MenuTemplateService } from '@/lib/menu-design-policy';
import { ContentPanel } from '@/app/components/ui/content-panel';
export default function MenuDesignSwitcher({ menuId, current, service, basic = false, disabled = false }: {
  menuId: string;
  current: string;
  service: MenuTemplateService;
  access: MenuDesignAccess;
  basic?: boolean;
  industryCategory?: string | null;
  industryLabel?: string;
  disabled?: boolean;
}) {
  const [selection,setSelection]=useState(current),[pending,setPending]=useState(false),[errorMessage,setErrorMessage]=useState('');
  const router=useRouter(),design=getCatalogDesign(selection);
  const currentDesign = getCatalogDesign(current);
  const showCurrentDesign = currentDesign && !getSelectableCatalogDesign(current);
  const choices = catalogDesigns.filter((candidate) => candidate.service === service);
  const help = "같은 서비스의 모든 지원 템플릿으로 추가 요금 없이 교체할 수 있습니다. 메뉴·사진·공개 주소는 유지됩니다.";

  async function applyDesign(target = selection) {
    if (pending || disabled || target === current || !choices.some((choice) => choice.id === target)) return;
    setPending(true);
    setErrorMessage("");
    try {
      const response = await fetch("/api/menu-design", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ menuId, designId: target }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      toast.success("디자인이 변경되었습니다.");
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "변경에 실패했습니다.");
    } finally {
      setPending(false);
    }
  }

  if (basic) return <BasicTemplatePicker current={current} choices={choices} currentDesign={currentDesign ?? undefined} service={service}
    pending={pending} disabled={disabled} errorMessage={errorMessage} onApply={(id) => { setSelection(id); return applyDesign(id); }} />;

  return <ContentPanel><div className="site-stack-copy"><div className="site-action-row"><h3 className="type-content-title">디자인 교체</h3><HelpTooltip label="디자인 교체 도움말">{help}</HelpTooltip></div>
    <form className="site-form-row" onSubmit={(event) => { event.preventDefault(); void applyDesign(); }}>
      <label className="site-field-stack type-label">디자인<select className="site-field site-input" value={selection} onChange={e=>setSelection(e.target.value)} disabled={pending || disabled}>{showCurrentDesign ? <option value={current}>{currentDesign.name} (현재 디자인)</option> : null}{choices.map(d=><option key={d.id} value={d.id}>{d.kind==='standard'?'기본 · ':''}{d.name}</option>)}</select></label>
      {design?<Link href={design.previewHref} target="_blank" className="site-button site-button-outline">미리보기</Link>:null}
      <button type="submit" className="site-button site-button-primary" disabled={pending||disabled||selection===current||!choices.some(choice=>choice.id===selection)}>{pending?'변경 중…':'선택한 디자인 적용'}</button>
    </form>{errorMessage && <p role="alert" className="type-body-sm text-destructive">{errorMessage}</p>}
  </div></ContentPanel>;
}

/*
 * Basic 디자인 tab template list (2026-12-02): every Basic template can be chosen regardless of industry or kind,
 * so the list is filtered by kind (기본 디자인 / 디자인 템플릿), industry, likes and name (2026-12-07), 8 per page on PC.
 * Cards use the compact grid (2026-12-07): four a row on a wide column, two on phones.
 * Cards are the common template card (`AmTemplateCard`, 2026-12-04) with 미리보기 + 교체; the name is not a link here,
 * so nobody leaves the editor by accident.
 */
const PAGE_SIZE = 8;
const KIND_FILTERS = [{ key: 'all', label: '전체' }, { key: 'standard', label: '기본 디자인' }, { key: 'designer', label: '디자인 템플릿' }] as const;
function BasicTemplatePicker({ current, choices, currentDesign, pending, disabled, errorMessage, onApply, service }: {
  service: MenuTemplateService;
  current: string;
  choices: CatalogDesign[];
  currentDesign?: CatalogDesign;
  pending: boolean;
  disabled: boolean;
  errorMessage: string;
  onApply: (id: string) => Promise<void>;
}) {
  const [kind, setKind] = useState<(typeof KIND_FILTERS)[number]['key']>('all');
  const [industry, setIndustry] = useState<CatalogIndustry>('all');
  const [likedOnly, setLikedOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [confirmId, setConfirmId] = useState('');
  // 2026-12-14: whether this tab's save bar showed unsaved changes when 교체 was pressed.
  const [unsavedOnOpen, setUnsavedOnOpen] = useState(false);
  const { favorites, toggle, busy, message } = useTemplateFavorites();
  const all = currentDesign ? [currentDesign, ...choices.filter((choice) => choice.id !== current)] : choices;
  const needle = query.trim().toLowerCase();
  const industryCategories = CATALOG_INDUSTRIES.find((entry) => entry.key === industry)?.categories ?? [];
  const filtered = all.filter((candidate) => (kind === 'all' || candidate.kind === kind)
    && (industry === 'all' || candidate.kind === 'standard' || candidate.categories.some((category) => (industryCategories as readonly string[]).includes(category)))
    && (!likedOnly || favorites.includes(candidate.id))
    && (!needle || candidate.name.toLowerCase().includes(needle)));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const confirmTarget = all.find((candidate) => candidate.id === confirmId);
  const reset = (apply: () => void) => { apply(); setPage(1); };
  // Display (2026-12-03): same picker; while it has a single template the list explains there is nothing to switch to.
  const serviceLabel = service === 'display' ? '디스플레이' : service === 'dining' ? '다이닝' : '베이직';
  const onlyCurrent = all.length <= 1;
  return (
    <AmCard title="템플릿" collapsible count={all.length} help={`모든 ${serviceLabel} 템플릿으로 추가 요금 없이 바꿀 수 있어요. 메뉴·사진·공개 주소는 그대로예요.`} data-menu-design-switcher="">
      <div className="am-template-filters">
        <div className="am-segment" role="group" aria-label="템플릿 종류">
          {KIND_FILTERS.map((filter) => <button key={filter.key} type="button" aria-pressed={kind === filter.key} onClick={() => reset(() => setKind(filter.key))}>{filter.label}</button>)}
        </div>
        <label className="am-filter-select"><span className="am-visually-hidden">업종</span>
          <select className="am-select" value={industry} onChange={(event) => reset(() => setIndustry(event.target.value as CatalogIndustry))}>
            {CATALOG_INDUSTRIES.map((entry) => <option key={entry.key} value={entry.key}>업종 · {entry.label}</option>)}
          </select>
        </label>
        <label className="am-template-search">
          <Search aria-hidden="true" />
          <input type="search" value={query} placeholder="템플릿 이름" aria-label="템플릿 이름 검색" onChange={(event) => reset(() => setQuery(event.target.value))} />
        </label>
        <button type="button" className="am-filter-toggle" aria-pressed={likedOnly} onClick={() => reset(() => setLikedOnly((value) => !value))}>
          <Heart size={18} filled={likedOnly} aria-hidden="true" />좋아요만
        </button>
      </div>
      {disabled && !onlyCurrent && <p className="am-note">이 메뉴판에서는 템플릿을 바꿀 수 없어요.</p>}
      {visible.length === 0 ? <p className="am-empty">{needle ? `‘${query.trim()}’ 이름의 템플릿이 없어요.` : likedOnly ? '좋아요한 템플릿이 없어요. 하트를 눌러 모아 보세요.' : '조건에 맞는 템플릿이 없어요.'}</p> : (
        <AmTemplateGrid size="compact">
          {visible.map((candidate) => {
            const isCurrent = candidate.id === current;
            return (
              <AmTemplateCard
                key={candidate.id}
                data-current={isCurrent ? '' : undefined}
                media={<>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={candidate.image} alt="" loading="lazy" />
                  {isCurrent && <span className="am-template-current">현재 사용 중</span>}
                </>}
                meta={templateCardMeta(candidate)}
                name={candidate.name}
                liked={favorites.includes(candidate.id)}
                likeDisabled={busy}
                onToggleLike={() => void toggle(candidate.id)}
                chips={templateCardChips(candidate)}
                description={candidate.description}
                actions={<>
                  <Link href={candidate.previewHref} target="_blank" rel="noopener noreferrer" className={amButtonClass()} aria-label={`${candidate.name} 템플릿 미리보기 (새 창)`}><Eye aria-hidden="true" />미리보기</Link>
                  {!isCurrent && <button type="button" className={amButtonClass({ variant: 'primary' })} disabled={pending || disabled} onClick={(event) => { setUnsavedOnOpen(hasUnsavedEditorChanges(event.currentTarget)); setConfirmId(candidate.id); }}>교체</button>}
                </>}
              />
            );
          })}
          {onlyCurrent && (
            <div className="am-template-none">
              <strong>바꿀 수 있는 다른 템플릿이 아직 없어요</strong>
              <span>{serviceLabel} 템플릿이 새로 나오면 여기에 보여요.</span>
            </div>
          )}
        </AmTemplateGrid>
      )}
      {pageCount > 1 && (
        <nav className="am-pagination" aria-label="템플릿 목록 페이지">
          <button type="button" aria-label="이전 페이지" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}><ChevronDown size={18} aria-hidden="true" style={{ transform: 'rotate(90deg)' }} /></button>
          {Array.from({ length: pageCount }, (_, index) => <button key={index} type="button" aria-current={safePage === index + 1 ? 'page' : undefined} onClick={() => setPage(index + 1)}>{index + 1}</button>)}
          <button type="button" aria-label="다음 페이지" disabled={safePage >= pageCount} onClick={() => setPage(safePage + 1)}><ChevronDown size={18} aria-hidden="true" style={{ transform: 'rotate(-90deg)' }} /></button>
        </nav>
      )}
      {/* 2026-12-14: the swap asks in a layer popup and applies (saves) at once on 바꾸기; no bottom 저장 needed. */}
      <AmDialog open={Boolean(confirmTarget)} onOpenChange={(next) => { if (!next) setConfirmId(''); }} busy={pending} size="sm"
        title="템플릿을 바꿀까요?"
        footer={<>
          <button type="button" className={amButtonClass()} disabled={pending} onClick={() => setConfirmId('')}>취소</button>
          <button type="button" className={amButtonClass({ variant: 'primary' })} disabled={pending || !confirmTarget}
            onClick={async () => { if (!confirmTarget) return; await onApply(confirmTarget.id); setConfirmId(''); }}>{pending ? '바꾸는 중…' : '바꾸기'}</button>
        </>}>
        {confirmTarget && <AmKv rows={[
          { label: '지금 템플릿', value: currentDesign?.name ?? '-' },
          { label: '바꿀 템플릿', value: confirmTarget.name },
        ]} />}
        {unsavedOnOpen && <AmNotice tone="warning" role="alert">이 탭에 저장하지 않은 변경이 있어요. 템플릿을 바꾸면 그 변경은 사라질 수 있어요. 남기려면 취소하고 아래에서 먼저 저장해 주세요.</AmNotice>}
        <AmNotice tone="info">메뉴·사진·공개 주소는 그대로예요. 지금 쓰는 색·글꼴은 보관돼서, 이 템플릿으로 다시 돌아오면 그대로 써요. 바꾸기를 누르면 바로 저장돼요.</AmNotice>
      </AmDialog>
      {(errorMessage || message) && <p role="alert" className="am-error">{errorMessage || message}</p>}
    </AmCard>
  );
}

/** True while the editor save bar of the surrounding form (or page) shows unsaved changes. */
function hasUnsavedEditorChanges(from: HTMLElement) {
  const scope: ParentNode = from.closest('form') ?? document;
  return Boolean(scope.querySelector('.am-savebar[data-state="dirty"], .site-editor-action-bar[data-state="dirty"]'));
}
