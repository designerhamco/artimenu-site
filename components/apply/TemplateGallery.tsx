"use client";

import { Palette, Sparkles, Store } from "@/app/components/ui/site-icon";
import { useMemo, useRef, useState } from "react";
import {
  CATALOG_INDUSTRIES,
  CATALOG_LAYOUT_FILTERS,
  catalogDesigns,
  filterCatalogDesigns,
  getCatalogPricing,
  normalizeCatalogFilters,
  type CatalogFilters,
  type CatalogKind,
  type CatalogService,
} from "@/lib/catalog-designs";
import { CATALOG_COLORS, CATALOG_MOODS, normalizeCatalogThumbnailSize, type CatalogThumbnailSize } from "@/lib/catalog-facets";
import { formatProductPrice } from "@/lib/public-product-details";
import { SERVICE_CATEGORY_LABELS } from "@/lib/service-categories";
import { templateSubscriptionPricing } from "@/lib/template-subscription-pricing";
import { useIsMobile } from "@/app/components/ui/use-mobile";
import { AmButton } from "@/components/renewal";
import { AmCatalogBlank, AmCatalogFilter, AmCatalogKind, AmCatalogMobileFilters, AmCatalogResult, AmCatalogSearch, AmCatalogServices, AmCatalogView } from "@/components/renewal/AmCatalog";
import CatalogDesignCard from "@/components/templates/CatalogDesignCard";
import CatalogFilterSelect from "@/components/templates/CatalogFilterSelect";
import CatalogIndustryIcon from "@/components/templates/CatalogIndustryIcon";
import CatalogLayoutIcon from "@/components/templates/CatalogLayoutIcon";
import CatalogLayoutSelect from "@/components/templates/CatalogLayoutSelect";
import useTemplateFavorites from "@/components/templates/useTemplateFavorites";
import TemplatePagination from "./TemplatePagination";

const TEMPLATES_PER_PAGE = 24;
const KIND_TABS = [
  { key: "designer", label: "디자인 템플릿", description: "완성된 디자인으로 바로 시작해요" },
  { key: "standard", label: "기본 템플릿", description: "레이아웃을 고르고 직접 꾸며요" },
] as const;
// Service cards (2026-12-04): what each service is and its monthly price, the same values the detail page shows.
const SERVICE_COPY: Record<CatalogService, string> = {
  basic: "손님 휴대폰·태블릿으로 보는 한 화면 메뉴판",
  dining: "커버와 여러 페이지로 넘겨 보는 메뉴판",
  display: "매장 TV·모니터에 띄우는 메뉴보드",
};
const SERVICE_OPTIONS = (["basic", "dining", "display"] as const).map(value => {
  const pricing = value === "display" ? templateSubscriptionPricing.display : getCatalogPricing(value, "designer");
  return { value, label: SERVICE_CATEGORY_LABELS[value], description: SERVICE_COPY[value], price: formatProductPrice(pricing.earlyBirdMonthly),
    regularPrice: formatProductPrice(pricing.regularMonthly), count: catalogDesigns.filter(design => design.service === value).length };
});
const DEFAULT_FILTERS: CatalogFilters = { industry: [], mood: [], color: [], layout: [] };
const industryOptions = CATALOG_INDUSTRIES.map(item => ({ ...item, label: item.key === "all" ? "전체 업종" : item.label, icon: <CatalogIndustryIcon industry={item.key} /> }));
const layoutOptions = CATALOG_LAYOUT_FILTERS.map(option => ({ ...option, icon: <CatalogLayoutIcon layout={option.key} /> }));
const withoutAll = <T extends { key: string }>(options: readonly T[]) => options.filter(option => option.key !== "all");
const colorOptions = CATALOG_COLORS.map(item => ({ ...item, icon: item.swatch
  ? <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="7" fill={item.swatch} stroke="currentColor" strokeWidth="0.5" /></svg>
  : <Palette aria-hidden="true" /> }));

export default function TemplateGallery({
  initialService = "basic", initialKind = "designer", initialFilter = "all", initialLayoutFilter = "all",
  initialMoodFilter = "all", initialColorFilter = "all", initialQuery = "", initialThumbnailSize,
}: {
  initialService?: CatalogService;
  initialKind?: CatalogKind;
  initialFilter?: string | string[];
  initialLayoutFilter?: string | string[];
  initialMoodFilter?: string | string[];
  initialColorFilter?: string | string[];
  initialQuery?: string;
  initialThumbnailSize?: string;
}) {
  const [service, setService] = useState(initialService);
  const [kind, setKind] = useState<CatalogKind>(initialKind);
  const effectiveKind = service === "display" ? "designer" : kind;
  const [filters, setFilters] = useState(() => normalizeCatalogFilters({
    industry: initialFilter, layout: initialLayoutFilter === "all" ? undefined : initialLayoutFilter,
    mood: initialMoodFilter, color: initialColorFilter,
  }, effectiveKind));
  const [query, setQuery] = useState(initialQuery.slice(0, 100));
  const [thumbnailSize, setThumbnailSize] = useState<CatalogThumbnailSize | undefined>(initialThumbnailSize === "small" || initialThumbnailSize === "large" ? initialThumbnailSize : undefined);
  const isMobile = useIsMobile();
  const resolvedThumbnailSize = normalizeCatalogThumbnailSize(thumbnailSize, isMobile);
  const [page, setPage] = useState(1);
  const galleryStartRef = useRef<HTMLDivElement>(null);
  const { favorites, toggle, busy, message } = useTemplateFavorites();
  const visibleTemplates = useMemo(() => filterCatalogDesigns(service, effectiveKind, filters.industry, filters.layout, { mood: filters.mood, color: filters.color, query }), [service, effectiveKind, filters, query]);
  const totalPages = Math.ceil(visibleTemplates.length / TEMPLATES_PER_PAGE);
  const currentPage = Math.min(page, Math.max(totalPages, 1));
  const paginatedTemplates = visibleTemplates.slice((currentPage - 1) * TEMPLATES_PER_PAGE, currentPage * TEMPLATES_PER_PAGE);
  const hasFilters = Object.values(filters).some(value => value.length > 0) || Boolean(query.trim());

  function keepUrl(serviceFilter: CatalogService, nextKind: CatalogKind, next: CatalogFilters, search = query, size = thumbnailSize) {
    const url = new URL(location.href);
    url.searchParams.set("category", nextKind);
    for (const [key, value] of Object.entries({ plan: serviceFilter, filter: next.industry.join(","), layout: next.layout.join(","), mood: next.mood.join(","), color: next.color.join(","), q: search.trim(), view: size })) {
      if (value && value !== "all") url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, "", url);
  }
  function selectService(nextService: CatalogService) {
    const nextFilters = normalizeCatalogFilters(filters, nextService === "display" ? "designer" : kind);
    setService(nextService); setFilters(nextFilters); setPage(1); keepUrl(nextService, kind, nextFilters);
  }
  function selectKind(next: CatalogKind) {
    setKind(next); setFilters(DEFAULT_FILTERS); setPage(1); keepUrl(service, next, DEFAULT_FILTERS);
  }
  function selectFilter<K extends keyof CatalogFilters>(key: K, value: CatalogFilters[K]) {
    const next = { ...filters, [key]: value };
    setFilters(next); setPage(1); keepUrl(service, kind, next);
  }
  function searchByName(next: string) {
    setQuery(next); setPage(1); keepUrl(service, kind, filters, next);
  }
  function selectThumbnailSize(next: CatalogThumbnailSize) {
    setThumbnailSize(next); keepUrl(service, kind, filters, query, next);
  }
  function clearFilters() {
    setFilters(DEFAULT_FILTERS); setQuery(""); setPage(1); keepUrl(service, kind, DEFAULT_FILTERS, "");
  }

  const filterDefs = [
    ...(effectiveKind !== "standard" ? [
      { key: "industry" as const, label: "업종", icon: <Store aria-hidden="true" />, options: withoutAll(industryOptions), appearance: undefined },
      { key: "mood" as const, label: "분위기", icon: <Sparkles aria-hidden="true" />, options: withoutAll(CATALOG_MOODS), appearance: undefined },
      { key: "color" as const, label: "색상", icon: <Palette aria-hidden="true" />, options: withoutAll(colorOptions), appearance: "swatches" as const },
    ] : []),
    { key: "layout" as const, label: "레이아웃", icon: <CatalogLayoutIcon layout="all" />, options: withoutAll(layoutOptions), appearance: undefined },
  ];
  const selectedCount = filterDefs.reduce((total, filter) => total + filters[filter.key].length, 0);
  const chips = [
    ...filterDefs.flatMap(filter => (filters[filter.key] as readonly string[]).map(value => ({
      key: `${filter.key}:${value}`,
      label: filter.options.find(option => option.key === value)?.label ?? value,
      onRemove: () => selectFilter(filter.key, (filters[filter.key] as readonly string[]).filter(item => item !== value) as never),
    }))),
    ...(query.trim() ? [{ key: "query", label: `검색: ${query.trim()}`, onRemove: () => searchByName("") }] : []),
  ];
  const kindCounts = (value: CatalogKind) => catalogDesigns.filter(design => design.service === service && design.kind === value).length;
  const search = <AmCatalogSearch value={query} onChange={searchByName} />;

  return <div ref={galleryStartRef} className="scroll-mt-24">
    <div className="am am-catalog">
      <p className="am-catalog-lead">서비스를 고르고, 마음에 드는 템플릿을 찾아보세요. 같은 서비스 안에서는 언제든 추가 요금 없이 바꿀 수 있어요.</p>
      <AmCatalogServices value={service} onChange={selectService} options={SERVICE_OPTIONS} />
      <div className="am-ctools">
        <div className="am-crow">
          {service !== "display"
            ? <AmCatalogKind value={effectiveKind} onChange={selectKind} options={KIND_TABS.map(tab => ({ value: tab.key, label: tab.label, caption: tab.description, count: kindCounts(tab.key) }))} />
            : <span />}
          <div className="am-crow-end">
            {search}
            <AmCatalogView value={resolvedThumbnailSize} onChange={selectThumbnailSize} />
          </div>
        </div>
        <AmCatalogMobileFilters search={search} count={selectedCount}>
          {effectiveKind !== "standard" ? <>
            <CatalogFilterSelect label="업종" presentation="accordion" icon={<Store aria-hidden="true" />} options={industryOptions} value={filters.industry} onValueChange={value => selectFilter("industry", value)} />
            <CatalogFilterSelect label="분위기" presentation="accordion" icon={<Sparkles aria-hidden="true" />} options={CATALOG_MOODS} value={filters.mood} onValueChange={value => selectFilter("mood", value)} />
            <CatalogFilterSelect label="색상" presentation="accordion" appearance="swatches" icon={<Palette aria-hidden="true" />} options={colorOptions} value={filters.color} onValueChange={value => selectFilter("color", value)} />
          </> : null}
          <CatalogLayoutSelect presentation="accordion" value={filters.layout} onValueChange={value => selectFilter("layout", value)} />
        </AmCatalogMobileFilters>
        <div className="am-crow">
          <div className="am-cfilters" role="group" aria-label="템플릿 필터">
            {filterDefs.map(filter => <AmCatalogFilter key={filter.key} label={filter.label} icon={filter.icon} appearance={filter.appearance}
              options={filter.options as never} value={filters[filter.key] as never} onValueChange={value => selectFilter(filter.key, value as never)} />)}
          </div>
          <AmCatalogResult count={visibleTemplates.length} chips={chips} onClear={clearFilters} />
        </div>
      </div>
      {message && <p role="status" className="am-error">{message}</p>}
      {paginatedTemplates.length === 0 && (
        <AmCatalogBlank title={hasFilters ? "조건에 맞는 템플릿이 없어요" : "템플릿 준비 중이에요"}
          description={hasFilters ? "이름이나 필터 조건을 바꿔 다시 찾아보세요." : "매장에 잘 어울리는 새 디자인을 차례로 추가하고 있어요."}
          action={hasFilters ? <AmButton onClick={clearFilters}>조건 지우기</AmButton> : undefined} />
      )}
    </div>
    <div className="site-catalog-results">
      {paginatedTemplates.length > 0 && (
        <div className="site-template-grid" data-thumbnail-size={resolvedThumbnailSize} data-thumbnail-default={thumbnailSize === undefined || undefined}>{paginatedTemplates.map(design => <CatalogDesignCard key={design.id} design={design} liked={favorites.includes(design.id)} busy={busy} onToggle={toggle} />)}</div>
      )}
      <TemplatePagination currentPage={currentPage} totalPages={totalPages} onSelect={next => {
        setPage(next);
        requestAnimationFrame(() => galleryStartRef.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }));
      }} />
    </div>
  </div>;
}
