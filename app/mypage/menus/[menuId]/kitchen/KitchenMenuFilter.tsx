"use client";

import { useId } from "react";

import { amButtonClass } from "@/components/renewal";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/app/components/ui/collapsible";
import { Popover, PopoverContent, PopoverTrigger } from "@/app/components/ui/popover";
import { CaretDown } from "@/app/components/ui/site-arrow";
import { FilterFill } from "@/app/components/ui/site-icon";
import type { KitchenMenuGroup } from "@/lib/kitchen-order";
import styles from "./KitchenMenuFilter.module.css";

export default function KitchenMenuFilter({ groups, selection, onChange, iconOnly }: {
  iconOnly?: boolean;
  groups: KitchenMenuGroup[];
  selection: ReadonlySet<string> | null;
  onChange: (keys: string[] | null) => void;
}) {
  const headingId = useId();
  const keys = groups.flatMap(group => group.items.map(item => item.key));
  const selectedCount = selection ? keys.filter(key => selection.has(key)).length : keys.length;
  const allChecked = selectedCount === keys.length;
  const allState = allChecked ? true : selectedCount > 0 ? "indeterminate" : false;

  function toggleItem(key: string, checked: boolean) {
    const next = new Set(keys.filter(value => !selection || selection.has(value)));
    if (checked) next.add(key);
    else next.delete(key);
    onChange(next.size === keys.length ? null : [...next]);
  }

  // 카테고리 한 번에 (2026-12-13, user: "카테고리별로 체크하는 것도"): ticks or clears every menu of that category.
  function toggleGroup(groupKeys: string[], checked: boolean) {
    const next = new Set(keys.filter(value => !selection || selection.has(value)));
    for (const key of groupKeys) {
      if (checked) next.add(key);
      else next.delete(key);
    }
    onChange(next.size === keys.length ? null : [...next]);
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        {iconOnly ? (
          <button type="button" className="am-ops-iconbtn" aria-label="메뉴 필터" disabled={!keys.length}><FilterFill aria-hidden="true" /></button>
        ) : (
          <button type="button" className={amButtonClass({ size: "sm" })} disabled={!keys.length}>메뉴 필터 <FilterFill aria-hidden="true" /></button>
        )}
      </PopoverTrigger>
      <PopoverContent className={styles.popup} side="bottom" align="end" collisionPadding={12} aria-labelledby={headingId}>
        <div id={headingId} className={styles.title}>
          <FilterFill size={16} /> 메뉴 필터
        </div>
        <label className={styles.option} data-strong="">
          <FilterCheck checked={allState === true} indeterminate={allState === "indeterminate"} onChange={() => onChange(allChecked ? [] : null)} />
          <span>전체</span>
        </label>
        {groups.map((group, index) => (
          <Collapsible key={group.id} defaultOpen={index === 0} className={styles.category}>
            {(() => {
              const groupKeys = group.items.map(item => item.key);
              const on = groupKeys.filter(key => !selection || selection.has(key)).length;
              return <div className={styles.categoryHead}>
                <label className={styles.categoryCheck}>
                  <FilterCheck checked={on === groupKeys.length} indeterminate={on > 0 && on < groupKeys.length} onChange={value => toggleGroup(groupKeys, value)} />
                  <span>{group.name}</span>
                </label>
                <CollapsibleTrigger type="button" className={styles.categoryTrigger} aria-label={`${group.name} 메뉴 펼치기`}>
                  <CaretDown size={18} />
                </CollapsibleTrigger>
              </div>;
            })()}
            <CollapsibleContent className={styles.categoryItems}>
              {group.items.map(item => (
                <label key={item.key} className={styles.option}>
                  <FilterCheck checked={!selection || selection.has(item.key)} onChange={value => toggleItem(item.key, value)} />
                  <span>{item.name}</span>
                </label>
              ))}
            </CollapsibleContent>
          </Collapsible>
        ))}
      </PopoverContent>
    </Popover>
  );
}

/** Native checkbox for the kitchen filter popups (portalled, so it carries its own look from the module CSS). */
export function FilterCheck({ checked, indeterminate = false, onChange }: { checked: boolean; indeterminate?: boolean; onChange: (checked: boolean) => void }) {
  return <input type="checkbox" checked={checked} aria-checked={indeterminate && !checked ? "mixed" : checked}
    ref={node => { if (node) node.indeterminate = indeterminate && !checked; }} onChange={event => onChange(event.target.checked)} />;
}
