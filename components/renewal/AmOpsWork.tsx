"use client";

import { RefreshCw } from "@/app/components/ui/site-arrow";
import "./tokens.css";
import "./renewal.css";
import "./ops.css";
import "./ops-work.css";

import { useEffect, useId, useRef, useSyncExternalStore, type ButtonHTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "@/app/components/ui/site-icon";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

/**
 * Store operations work screens, renewal B (2026-12-06, OpsSubB canvas frames 06–14): room tabs, view switch,
 * one-line filter bar, checkboxes and the right-hand detail panel. Only the look; callers keep their data and actions.
 */

/** True from the given width up; false on the server and before the first client render. */
export function useAmMinWidth(px: number) {
  return useSyncExternalStore(
    notify => {
      const query = window.matchMedia(`(min-width: ${px}px)`);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => window.matchMedia(`(min-width: ${px}px)`).matches,
    () => false,
  );
}

export type AmRoom = { id: string; name: string; emoji?: string; /** Number shown after the name (renewal C: tables in the room). */ count?: number;
  /** New customer orders nobody opened yet in this room: an orange badge (2026-12-14, user: "룸 이름 옆에 새 주문 개수"). */ fresh?: number };

/** Room selector (8px rounded rectangles, the add action fixed at the start) with its panel. */
export function AmRoomTabs({ label, rooms, value, onValueChange, action, after, trailing, includeAll, allLabel = "모든 룸", allFresh, disabled, busyRoomId, children }: {
  /** Badge on the "all" tab: the sum of the rooms' new orders. */
  allFresh?: number;
  /** Words of the first "all" tab (QR: 전체, OpsSubC6 16). */
  allLabel?: string;
  label: string;
  /** Tools on the right of the room row (e.g. 자세히 / 간단히, OpsSubC 01). */
  trailing?: ReactNode;
  rooms: readonly AmRoom[];
  value: string;
  onValueChange: (value: string) => void;
  action?: ReactNode;
  /** Buttons right after the room list (OpsSubC2 06: + 룸 · 이름 바꾸기 · 룸 삭제). */
  after?: ReactNode;
  includeAll?: boolean;
  disabled?: boolean;
  busyRoomId?: string;
  children: ReactNode;
}) {
  const base = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const tabs: AmRoom[] = [...(includeAll ? [{ id: "all", name: allLabel, fresh: allFresh }] : []), ...rooms];
  const tabId = (id: string) => `${base}-tab-${id}`;

  useEffect(() => {
    const active = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    active?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [value, rooms.length, includeAll]);

  if (!rooms.length && !action && !after) return <>{children}</>;

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const index = Math.max(0, tabs.findIndex(tab => tab.id === value));
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1
      : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    const target = tabs[next];
    if (!target) return;
    onValueChange(target.id);
    listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(tabId(target.id))}`)?.focus();
  }

  return (
    <div className="am-ops-rooms-wrap">
      <div className="am-ops-rooms">
        {action}
        {/* No rooms yet: an empty joined box would show as a stray dot before the + button. */}
        {tabs.length ? <div ref={listRef} role="tablist" aria-label={label} className="am-ops-roomlist" onKeyDown={move}>
          {tabs.map(tab => {
            const selected = tab.id === value;
            return (
              <button key={tab.id} id={tabId(tab.id)} type="button" role="tab" className="am-ops-room"
                aria-selected={selected} aria-controls={`${base}-panel`} tabIndex={selected ? 0 : -1}
                disabled={disabled} aria-busy={busyRoomId === tab.id || undefined} onClick={() => onValueChange(tab.id)}>
                {tab.emoji ? <span aria-hidden="true">{tab.emoji}</span> : null}
                <span>{tab.name || "이름 없는 룸"}</span>
                {tab.count !== undefined ? <small className="am-ops-room-count" aria-label={`${tab.count}곳`}>{tab.count}</small> : null}
                {tab.fresh ? <i className="am-ops-room-new" aria-label={`새 주문 ${tab.fresh}건`}>{tab.fresh}</i> : null}
                {busyRoomId === tab.id ? <LoadingSpinner /> : null}
              </button>
            );
          })}
        </div> : null}
        {after}
        {trailing ? <><span className="am-ops-spacer" aria-hidden="true" />{trailing}</> : null}
      </div>
      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={tabs.some(tab => tab.id === value) ? tabId(value) : undefined} className="am-ops-roompanel">
        {children}
      </div>
    </div>
  );
}

/** Square add action for the room row. */
export function AmRoomAdd(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className="am-ops-room am-ops-room-add" {...props} />;
}

/** Two or three ways to look at the same list (카드 · 리스트). */
export function AmViewSwitch<T extends string>({ label, value, onChange, items }: {
  label: string; value: T; onChange: (value: T) => void; items: readonly { value: T; label: string; icon?: ReactNode }[];
}) {
  return (
    <div className="am-segment am-ops-view" role="group" aria-label={label}>
      {items.map(item => (
        <button key={item.value} type="button" aria-pressed={item.value === value} onClick={() => onChange(item.value)}>
          {item.icon}{item.label}
        </button>
      ))}
    </div>
  );
}

/** One-line filter and tool row above a list. */
export function AmOpsBar({ children, label }: { children: ReactNode; label?: string }) {
  return <div className="am-ops-bar" role={label ? "group" : undefined} aria-label={label}>{children}</div>;
}

export function AmOpsSpacer() {
  return <span className="am-ops-bar-spacer" aria-hidden="true" />;
}

/** Counts on the left of the filter row: "처리할 주문 6 · 새 주문 1". */
export function AmOpsCounts({ items }: { items: readonly { label: string; value: ReactNode; accent?: boolean }[] }) {
  return <p className="am-ops-counts">{items.map(item => <span key={item.label}>{item.label} <b data-accent={item.accent || undefined}>{item.value}</b></span>)}</p>;
}

/** Native checkbox in the renewal look; supports the mixed state. */
export function AmCheck({ checked, indeterminate = false, onChange, disabled, label, children }: {
  checked: boolean; indeterminate?: boolean; onChange: (checked: boolean) => void; disabled?: boolean;
  /** Accessible name when there is no visible text. */
  label?: string; children?: ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = indeterminate && !checked; }, [indeterminate, checked]);
  return (
    <label className="am-ops-check" data-disabled={disabled || undefined}>
      <input ref={ref} type="checkbox" checked={checked} disabled={disabled} aria-label={children ? undefined : label}
        aria-checked={indeterminate && !checked ? "mixed" : checked} onChange={event => onChange(event.target.checked)} />
      {children ? <span>{children}</span> : null}
    </label>
  );
}

/** Right-hand detail panel beside a list (PC); callers use a dialog below 1280px. */
export function AmOpsSidePanel({ title, onClose, children, bare }: { title: string; onClose: () => void; children: ReactNode; bare?: boolean }) {
  const headingId = useId();
  // bare: the content draws its own head and close button (주문 서랍, OpsSubC 01).
  if (bare) return <aside className="am-ops-card am-ops-sidepanel" data-bare aria-label={title}><div className="am-ops-sidepanel-body">{children}</div></aside>;
  return (
    <aside className="am-ops-card am-ops-sidepanel" aria-labelledby={headingId}>
      <div className="am-ops-card-head">
        <h2 id={headingId}>{title}</h2>
        <button type="button" className="am-ops-iconbtn" aria-label={`${title} 닫기`} onClick={onClose}><X aria-hidden="true" /></button>
      </div>
      <div className="am-ops-sidepanel-body">{children}</div>
    </aside>
  );
}

export type AmOpsStage = { value: string; label: string; count: number; tone?: "accent" | "info" | "success" | "neutral"; /** Shown on hover (why a stage looks empty). */ hint?: string };

/**
 * Stage buttons above the orders (renewal C, OpsSubC frame 01 / 02): 전체 · 접수 전 · 조리 중 · 서빙 대기 · 미결제 with
 * their counts. Pressing one only changes what this screen shows; the dot colour matches the stage chip.
 */
export function AmOpsStageFilter({ label, value, onChange, items }: {
  label: string; value: string; onChange: (value: string) => void; items: readonly AmOpsStage[];
}) {
  return (
    <div className="am-ops-stages" role="group" aria-label={label}>
      {items.map(item => (
        <button key={item.value} type="button" className="am-ops-stage" aria-pressed={item.value === value} data-tone={item.tone}
          title={item.hint} onClick={() => onChange(item.value)}>
          {item.tone ? <i aria-hidden="true" /> : null}{item.label}<small>{item.count.toLocaleString("ko-KR")}</small>
        </button>
      ))}
    </div>
  );
}

const noSubscribe = () => () => {};
/**
 * Puts a client screen's tools into the shell's one-row work bar (renewal C: title · tabs · … · tools). Renders
 * nothing until the work bar is found (server render and outside the store-operations shell).
 */
export function AmOpsTitlebarTools({ children }: { children: ReactNode }) {
  const slot = useSyncExternalStore(noSubscribe,
    () => document.querySelector<HTMLElement>("[data-am-ops-titlebar-slot]"), () => null);
  return slot ? createPortal(children, slot) : null;
}

/** 새로고침 in the work bar (OpsSubC `.ibtn`): a 40px outline icon button, the words kept for screen readers. */
export function AmOpsRefresh({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <button type="button" className="am-ops-ibtn" disabled={busy} aria-busy={busy} aria-label={busy ? "새로고침 중" : "새로고침"} title="새로고침" onClick={onClick}>
      <RefreshCw aria-hidden="true" />
    </button>
  );
}
