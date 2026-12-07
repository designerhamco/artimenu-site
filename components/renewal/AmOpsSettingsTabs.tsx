"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AmOpsSettingsItemBody, AmOpsSettingsLayout } from "./AmOpsSettingsNav";

export type AmOpsSettingsTab<K extends string> = { value: K; label: string; icon: ReactNode; meta?: string; panel: ReactNode };

/**
 * Settings list as vertical tabs (store-operations renewal C, OpsSubC2 section 08): the list on the left, one panel
 * on the right. Every panel stays mounted (hidden when not chosen), so unsaved edits survive switching. Arrow keys,
 * Home and End move between tabs. `after` renders below the tabs inside the same list card (for links to other pages).
 */
export default function AmOpsSettingsTabs<K extends string>({ label, tabs, initial, after }: {
  label: string; tabs: AmOpsSettingsTab<K>[]; initial: K; after?: ReactNode;
}) {
  const [current, setCurrent] = useState<K>(initial);
  const id = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = tabs.length - 1;
    const next = event.key === "ArrowDown" || event.key === "ArrowRight" ? (index === last ? 0 : index + 1)
      : event.key === "ArrowUp" || event.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
        : event.key === "Home" ? 0 : event.key === "End" ? last : null;
    if (next === null) return;
    event.preventDefault();
    setCurrent(tabs[next].value);
    refs.current[next]?.focus();
  };
  return <AmOpsSettingsLayout nav={<>
    <div role="tablist" aria-label={label} aria-orientation="vertical" className="am-ops-setnav-list">
      {tabs.map((tab, index) => <button key={tab.value} ref={element => { refs.current[index] = element; }} type="button" role="tab"
        id={`${id}-tab-${tab.value}`} aria-controls={`${id}-panel-${tab.value}`} aria-selected={current === tab.value} tabIndex={current === tab.value ? 0 : -1}
        className="am-ops-setnav-item" onClick={() => setCurrent(tab.value)} onKeyDown={event => onKeyDown(event, index)}>
        <AmOpsSettingsItemBody icon={tab.icon} label={tab.label} meta={tab.meta} />
      </button>)}
    </div>
    {after}
  </>}>
    {tabs.map(tab => <div key={tab.value} id={`${id}-panel-${tab.value}`} role="tabpanel" aria-labelledby={`${id}-tab-${tab.value}`} hidden={current !== tab.value}>
      {tab.panel}
    </div>)}
  </AmOpsSettingsLayout>;
}
