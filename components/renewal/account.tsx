import "./renewal.css";
import "./account.css";

import Link from "next/link";
import type { KeyboardEvent, ReactNode } from "react";

/*
 * Renewal parts for account pages and their dialogs (2026-12-04, 구독/결제 canvas).
 * Markup + `am-*` classes only, like ./index.tsx. Wrap a page region in <AmScope> to use them.
 */

export type AmPillTone = "neutral" | "success" | "warning" | "danger" | "info";

/** `.am` scope for an account page region rendered inside the shared account layout. */
export function AmScope({ children, ...data }: { children: ReactNode; [key: `data-${string}`]: string | undefined }) {
  return <div className="am am-account" {...data}>{children}</div>;
}

/** Soft 8px text chip. At most two per row or card. */
export function AmPill({ tone = "neutral", children, title }: { tone?: AmPillTone; children: ReactNode; title?: string }) {
  return <span className="am-pill" data-tone={tone} title={title}>{children}</span>;
}

/** Section heading inside a card or above a list (18px). */
export function AmSectionTitle({ id, children }: { id?: string; children: ReactNode }) {
  return <h2 id={id} className="am-section-title">{children}</h2>;
}

/** Segment navigation: sub pages of one screen (links, not buttons). */
export function AmSegTabs({ label, items }: { label: string; items: { label: string; href: string; active: boolean; disabledReason?: string }[] }) {
  return (
    <nav className="am-segtabs" aria-label={label}>
      {items.map(item => item.disabledReason
        ? <span key={item.href} className="am-segtab" aria-disabled="true" title={item.disabledReason}>{item.label}</span>
        : <Link key={item.href} href={item.href} className="am-segtab" aria-current={item.active ? "page" : undefined}>{item.label}</Link>)}
    </nav>
  );
}

/**
 * Underline tabs switching panels in place (알림 내역, the header notification popover's look). Tab ids are
 * `${idBase}-tab-${value}`; the one panel is `${idBase}-panel`. Arrow/Home/End move between tabs.
 */
export function AmUnderlineTabs<T extends string>({ label, idBase, value, onChange, items }: {
  label: string;
  idBase: string;
  value: T;
  onChange: (value: T) => void;
  items: { value: T; label: string; count?: number }[];
}) {
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = items.findIndex(item => item.value === value);
    const last = items.length - 1;
    const next = event.key === "ArrowRight" ? (index + 1) % items.length
      : event.key === "ArrowLeft" ? (index - 1 + items.length) % items.length
      : event.key === "Home" ? 0 : event.key === "End" ? last : -1;
    if (next < 0) return;
    event.preventDefault();
    onChange(items[next].value);
    document.getElementById(`${idBase}-tab-${items[next].value}`)?.focus();
  };
  return (
    <div className="am-noti-tabs" role="tablist" aria-label={label}>
      {items.map(item => (
        <button key={item.value} type="button" role="tab" id={`${idBase}-tab-${item.value}`} aria-selected={value === item.value}
          aria-controls={`${idBase}-panel`} tabIndex={value === item.value ? 0 : -1} className="am-noti-tab"
          onClick={() => onChange(item.value)} onKeyDown={onKeyDown}>
          {item.label}
          {item.count !== undefined ? <span className="am-noti-tab-count">{item.count.toLocaleString("ko-KR")}</span> : null}
        </button>
      ))}
    </div>
  );
}

/** Bold day heading above a day's rows in a feed (알림 내역). */
export function AmFeedDay({ children }: { children: ReactNode }) {
  return <h3 className="am-noti-day">{children}</h3>;
}

/** "name — value" rows. `total` draws the strong last row of a calculation. */
export function AmKv({ rows, total }: { rows: { label: ReactNode; value: ReactNode }[]; total?: { label: ReactNode; value: ReactNode } }) {
  return (
    <dl className="am-kv">
      {rows.map((row, index) => <div key={index}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}
      {total ? <div className="am-kv-total"><dt>{total.label}</dt><dd>{total.value}</dd></div> : null}
    </dl>
  );
}

/** Summary box at the top of a dialog: what, state and the amount. */
export function AmSummary({ title, chip, amount, unit }: { title: ReactNode; chip?: ReactNode; amount: ReactNode; unit?: ReactNode }) {
  return (
    <div className="am-summary">
      <div className="am-summary-top"><span>{title}</span>{chip}</div>
      <p className="am-summary-amount">{amount}{unit ? <small>{unit}</small> : null}</p>
    </div>
  );
}

/** Small gray figure tile. */
export function AmStat({ label, value, unit }: { label: ReactNode; value: ReactNode; unit?: ReactNode }) {
  return <div className="am-stat"><span>{label}</span><strong>{value}{unit ? <small>{unit}</small> : null}</strong></div>;
}

/** Large balance figure with its label above. */
export function AmBalance({ label, value, unit }: { label: ReactNode; value: ReactNode; unit: string }) {
  return <div className="am-balance"><span className="am-balance-label">{label}</span><strong>{value}<small>{unit}</small></strong></div>;
}

/** Checked points: short facts a person should read before deciding. */
export function AmPoints({ children }: { children: ReactNode }) {
  return <ul className="am-points">{children}</ul>;
}

/** Selectable option card (radio look). */
export function AmOption({ selected, disabled, onSelect, title, price, description }: { selected: boolean; disabled?: boolean; onSelect: () => void; title: ReactNode; price?: ReactNode; description?: ReactNode }) {
  return (
    <button type="button" className="am-option" aria-pressed={selected} disabled={disabled} onClick={onSelect}>
      <span className="am-option-top"><span>{title}</span><span className="am-option-radio" aria-hidden="true" /></span>
      {price != null ? <span className="am-option-price">{price}</span> : null}
      {description ? <span className="am-option-desc">{description}</span> : null}
    </button>
  );
}
