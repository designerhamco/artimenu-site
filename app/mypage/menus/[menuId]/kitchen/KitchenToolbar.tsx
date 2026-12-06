"use client";

import { useId, type ReactNode } from "react";

import { amButtonClass } from "@/components/renewal";
import { AmOpsBar, AmOpsSpacer } from "@/components/renewal/AmOpsWork";
import { Checkbox } from "@/app/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/app/components/ui/popover";
import { FilterFill, Search } from "@/app/components/ui/site-icon";
import { KITCHEN_STAGES, KITCHEN_STAGE_LABELS, type KitchenStage } from "@/lib/kitchen-order";

import filterStyles from "./KitchenMenuFilter.module.css";

export type KitchenSearchField = "order" | "table";

export function KitchenStageFilter({ selected, onChange, iconOnly }: {
  selected: readonly KitchenStage[] | null;
  onChange: (values: KitchenStage[] | null) => void;
  iconOnly?: boolean;
}) {
  const headingId = useId();
  const active = selected ?? KITCHEN_STAGES;
  const allChecked = active.length === KITCHEN_STAGES.length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        {iconOnly ? (
          <button type="button" className="am-ops-iconbtn" aria-label="상태 필터"><FilterFill aria-hidden="true" /></button>
        ) : (
          <button type="button" className={amButtonClass({ size: "sm" })}>상태 필터 <FilterFill aria-hidden="true" /></button>
        )}
      </PopoverTrigger>
      <PopoverContent className={filterStyles.popup} side="bottom" align="end"
        collisionPadding={12} aria-labelledby={headingId}>
        <div id={headingId} className={`${filterStyles.title} type-label`}><FilterFill size={16} /> 상태 필터</div>
        <label className={`${filterStyles.option} type-label`}>
          <Checkbox shape="circle" checked={allChecked || (active.length > 0 ? "indeterminate" : false)}
            onCheckedChange={() => onChange(allChecked ? [] : null)} />
          <span>전체</span>
        </label>
        <div className={filterStyles.categoryItems}>
          {KITCHEN_STAGES.map(stage => (
            <label key={stage} className={`${filterStyles.option} type-body-sm`}>
              <Checkbox shape="circle" checked={active.includes(stage)} onCheckedChange={checked => {
                const next = checked ? [...active, stage] : active.filter(value => value !== stage);
                onChange(next.length === KITCHEN_STAGES.length ? null : next);
              }} />
              <span>{KITCHEN_STAGE_LABELS[stage]}</span>
            </label>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default function KitchenToolbar({ query, setQuery, searchField, setSearchField, sort, setSort, tools, refreshing, onRefresh }: {
  query: string;
  setQuery: (query: string) => void;
  searchField: KitchenSearchField;
  setSearchField: (field: KitchenSearchField) => void;
  sort: string;
  setSort: (sort: string) => void;
  tools?: ReactNode;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  return (
    <AmOpsBar label="주방 주문 검색·정렬">
      <select className="am-select" aria-label="검색 기준" value={searchField} onChange={event => setSearchField(event.target.value === "table" ? "table" : "order")}>
        <option value="order">주문번호</option><option value="table">테이블</option>
      </select>
      <label className="am-ops-search">
        <Search aria-hidden="true" />
        <span className="sr-only">{searchField === "order" ? "주문번호 검색" : "테이블 검색"}</span>
        <input type="search" className="am-input" placeholder={searchField === "order" ? "주문번호 검색" : "테이블 검색"} value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <AmOpsSpacer />
      {tools}
      <select className="am-select" aria-label="주문 정렬" value={sort} onChange={event => setSort(event.target.value)}>
        <option value="latest">최근 주문순</option><option value="oldest">오래된 주문순</option>
      </select>
      <button type="button" className={amButtonClass({ size: "sm" })} disabled={refreshing} aria-busy={refreshing} onClick={onRefresh}>{refreshing ? "새로고침 중" : "새로고침"}</button>
    </AmOpsBar>
  );
}
