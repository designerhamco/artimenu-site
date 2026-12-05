"use client";

import "./renewal.css";
import "./catalog.css";

import { useEffect, useState, type ReactNode } from "react";

import { Accordion } from "@/app/components/ui/accordion";
import { MultiSelectChoices, type MultiSelectOption } from "@/app/components/ui/multi-select";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/app/components/ui/popover";
import { ChevronDown } from "@/app/components/ui/site-arrow";
import { Check, Grid2X2, Grid3X3, Search, SlidersHorizontal, X } from "@/app/components/ui/site-icon";

/*
 * Template catalog controls (2026-12-04, TplPage / TplPageMobile canvas). Reading order: service cards (what it is and
 * what it costs) → template kind (two large segments) with search and view size → filters with the result count →
 * active conditions. Only the look lives here; the catalog keeps its own state, URL and filtering.
 */

export type AmCatalogServiceOption<T extends string> = { value: T; label: string; description: string; price: string; regularPrice: string; count: number };

/** Whole-percent discount of the early-bird price against the regular price ("4,900원" vs "5,900원" → 17). */
function discountPercent(price: string, regular: string) {
  const now = Number(price.replace(/[^0-9]/g, "")), before = Number(regular.replace(/[^0-9]/g, ""));
  return now > 0 && before > now ? Math.round((1 - now / before) * 100) : 0;
}

/** Service cards on PC (joined square cells, sheet ⑪); on phones a three-part segment plus the selected service's card. */
export function AmCatalogServices<T extends string>({ value, onChange, options }: { value: T; onChange: (value: T) => void; options: readonly AmCatalogServiceOption<T>[] }) {
  return (
    <div className="am-svc-wrap">
      <div className="am-kseg am-svc-seg" role="group" aria-label="메뉴판 유형">
        {options.map(option => <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{option.label}</button>)}
      </div>
      <div className="am-svc" role="group" aria-label="메뉴판 유형 안내">
        {options.map(option => (
          <button key={option.value} type="button" className="am-sv" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
            {value === option.value ? <span className="am-sv-mark" aria-hidden="true"><Check /></span> : null}
            <span className="am-sv-top"><strong>{option.label}</strong><span>{option.count}개</span></span>
            <span className="am-sv-desc">{option.description}</span>
            <span className="am-sv-price">얼리버드 <b>월 {option.price}</b><del>{option.regularPrice}</del>{discountPercent(option.price, option.regularPrice) ? <i>{discountPercent(option.price, option.regularPrice)}%</i> : null}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Template kind as underline tabs (sheet ⑪); the selected one is black with a 2px underline. */
export function AmCatalogKind<T extends string>({ value, onChange, options }: { value: T; onChange: (value: T) => void; options: readonly { value: T; label: string; count: number; caption: string }[] }) {
  const selected = options.find(option => option.value === value);
  return (
    <div className="am-kind">
      <div className="am-kseg" role="group" aria-label="템플릿 종류 선택">
        {options.map(option => (
          <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
            {option.label}<b>{option.count}</b>
          </button>
        ))}
      </div>
      {selected ? <span className="am-kind-caption">{selected.caption}</span> : null}
    </div>
  );
}

export function AmCatalogSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <form role="search" aria-label="템플릿 이름 검색" className="am-csearch" onSubmit={event => event.preventDefault()}>
      <Search aria-hidden="true" />
      <input type="search" aria-label="템플릿 이름 검색" placeholder="템플릿 이름" enterKeyHint="search" maxLength={100} value={value} onChange={event => onChange(event.currentTarget.value)} />
      {value ? <button type="button" aria-label="검색어 지우기" onClick={() => onChange("")}><X aria-hidden="true" /></button> : null}
    </form>
  );
}

export function AmCatalogView({ value, onChange }: { value: "large" | "small"; onChange: (value: "large" | "small") => void }) {
  return (
    <div className="am-cview" role="group" aria-label="썸네일 크기">
      <button type="button" aria-pressed={value === "large"} aria-label="썸네일 크게 보기" title="썸네일 크게 보기" onClick={() => onChange("large")}><Grid2X2 aria-hidden="true" /></button>
      <button type="button" aria-pressed={value === "small"} aria-label="썸네일 작게 보기" title="썸네일 작게 보기" onClick={() => onChange("small")}><Grid3X3 aria-hidden="true" /></button>
    </div>
  );
}

/**
 * One filter as a white dropdown button. In use (sheet ⑪) it turns black and names the choice, "업종 · 카페" or
 * "업종 · 카페 외 1", with a joined ✕ that clears just this filter.
 */
export function AmCatalogFilter<T extends string>({ label, options, value, onValueChange, onClear, appearance }: {
  label: string;
  /** Kept for callers; the catalog popup lists plain checkboxes (sheet ⑪), so only options with their own icon show one. */
  icon?: ReactNode;
  options: readonly MultiSelectOption<T>[];
  value: readonly T[];
  onValueChange: (value: T[]) => void;
  onClear?: () => void;
  appearance?: "list" | "swatches";
}) {
  const chosen = options.filter(option => value.includes(option.key));
  const count = chosen.length;
  const summary = count ? `${label} · ${chosen[0].label}${count > 1 ? ` 외 ${count - 1}` : ""}` : label;
  return (
    <Popover>
      <span className="am-dd-wrap" data-active={count > 0 || undefined}>
        <PopoverTrigger asChild>
          <button type="button" className="am-dd" data-active={count > 0 || undefined} aria-label={count ? `${label}, ${count}개 선택: ${chosen.map(option => option.label).join(", ")}` : label}>
            {summary}{count ? null : <ChevronDown size={16} aria-hidden="true" />}
          </button>
        </PopoverTrigger>
        {count && onClear ? <button type="button" className="am-dd-clear" aria-label={`${label} 조건 지우기`} onClick={onClear}><X aria-hidden="true" /></button> : null}
      </span>
      <PopoverContent side="bottom" avoidCollisions={false} align="start" collisionPadding={16} className="site-multiselect-content" aria-label={`${label} 필터`}>
        <MultiSelectChoices label={label} icon={null} options={options} value={value} onValueChange={onValueChange} appearance={appearance} />
      </PopoverContent>
    </Popover>
  );
}

/** Phones: search and one 필터 button on a row; the filters open below as an accordion. */
export function AmCatalogMobileFilters({ search, count, children }: { search: ReactNode; count: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const desktop = matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div className="am-cmobile">
          {search}
          <PopoverTrigger asChild>
            <button type="button" className="am-dd" data-active={count > 0 || undefined} aria-label={count ? `템플릿 필터, ${count}개 선택` : "템플릿 필터"}>
              <SlidersHorizontal aria-hidden="true" />필터{count ? <i aria-hidden="true">{count}</i> : null}
            </button>
          </PopoverTrigger>
        </div>
      </PopoverAnchor>
      <PopoverContent side="bottom" avoidCollisions={false} align="end" collisionPadding={16} className="site-catalog-mobile-filter-content" aria-label="템플릿 필터">
        <Accordion type="single" collapsible>{children}</Accordion>
      </PopoverContent>
    </Popover>
  );
}

/** Result count with the conditions in use; each chip removes one, 조건 지우기 removes all. */
export function AmCatalogResult({ count, chips, onClear }: { count: number; chips: readonly { key: string; label: string; onRemove: () => void }[]; onClear: () => void }) {
  return (
    <div className="am-cres">
      <p className="am-cres-count" aria-live="polite" aria-atomic="true"><b>{count}개</b><span className="sr-only"> 템플릿</span></p>
      {chips.map(chip => (
        <span key={chip.key} className="am-cres-chip">{chip.label}
          <button type="button" aria-label={`${chip.label} 조건 지우기`} onClick={chip.onRemove}><X aria-hidden="true" /></button>
        </span>
      ))}
      {chips.length ? <button type="button" className="am-cres-clear" onClick={onClear}>조건 지우기</button> : null}
    </div>
  );
}

export function AmCatalogBlank({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="am-cblank"><b>{title}</b><span>{description}</span>{action}</div>;
}

/** Slim dark band under the list for custom work. */
export function AmCatalogBand({ title, description, action }: { title: string; description: string; action: ReactNode }) {
  return (
    <section className="am am-cband" aria-label={title}>
      <div><h2>{title}</h2><p>{description}</p></div>
      {action}
    </section>
  );
}
