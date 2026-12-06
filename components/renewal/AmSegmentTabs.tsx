"use client";
import type { KeyboardEvent, ReactNode } from "react";

/**
 * Box segment (sheet ⑦) that switches panels in place. Tab ids are `${idBase}-tab-${value}`, panels are
 * `${idBase}-panel-${value}` (the caller renders them with role="tabpanel"). Arrow keys move between tabs.
 */
export default function AmSegmentTabs<T extends string>({ label, idBase, value, onChange, items, className }: {
  label: string;
  idBase: string;
  value: T;
  onChange: (value: T) => void;
  items: Array<{ value: T; label: string; icon?: ReactNode }>;
  className?: string;
}) {
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = items.findIndex(item => item.value === value);
    const next = event.key === "ArrowRight" ? (index + 1) % items.length : event.key === "ArrowLeft" ? (index - 1 + items.length) % items.length : -1;
    if (next < 0) return;
    event.preventDefault();
    onChange(items[next].value);
    document.getElementById(`${idBase}-tab-${items[next].value}`)?.focus();
  };
  return <div className={`am-segment${className ? ` ${className}` : ""}`} role="tablist" aria-label={label}>
    {items.map(item => <button key={item.value} id={`${idBase}-tab-${item.value}`} type="button" role="tab" aria-selected={value === item.value} aria-controls={`${idBase}-panel-${item.value}`} tabIndex={value === item.value ? 0 : -1}
      onKeyDown={onKeyDown} onClick={() => onChange(item.value)}>{item.icon}{item.label}</button>)}
  </div>;
}
