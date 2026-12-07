import Link from "next/link";
import type { ReactNode } from "react";

export type AmOpsSettingsLink = { key: string; label: string; icon: ReactNode; href: string; active?: boolean; meta?: string; disabledReason?: string };

/**
 * Store-operations settings, renewal C (OpsSubC2 section 08): a 220px list of settings on the left from 1024px
 * (a scrolling row above the content below that) beside the chosen settings. Only the frame; each page keeps its
 * own cards, forms and save bar.
 */
export function AmOpsSettingsLayout({ nav, children }: { nav: ReactNode; children: ReactNode }) {
  return <div className="am-ops-setlayout">
    <aside className="am-ops-setnav">{nav}</aside>
    <div className="am-ops-setmain">{children}</div>
  </div>;
}

/** One row of the settings list: icon, name and a quiet note on the right. */
export function AmOpsSettingsItemBody({ icon, label, meta }: { icon: ReactNode; label: string; meta?: string }) {
  return <>
    <span className="am-ops-setnav-icon" aria-hidden="true">{icon}</span>
    <span className="am-ops-setnav-label">{label}</span>
    {meta ? <small>{meta}</small> : null}
  </>;
}

/** Settings that live on another page: plain links, or a disabled row with the reason. */
export function AmOpsSettingsLinks({ label, items }: { label: string; items: AmOpsSettingsLink[] }) {
  if (!items.length) return null;
  return <nav aria-label={label}>
    <ul className="am-ops-setnav-list">
      {items.map(item => <li key={item.key}>
        {item.disabledReason
          ? <span className="am-ops-setnav-item" aria-disabled="true" title={item.disabledReason}><AmOpsSettingsItemBody icon={item.icon} label={item.label} meta={item.meta} /><span className="sr-only"> · {item.disabledReason}</span></span>
          : <Link href={item.href} className="am-ops-setnav-item" aria-current={item.active ? "page" : undefined}><AmOpsSettingsItemBody icon={item.icon} label={item.label} meta={item.meta} /></Link>}
      </li>)}
    </ul>
  </nav>;
}
