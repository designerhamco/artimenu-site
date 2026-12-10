import "./ops-dash.css";

import Link from "next/link";
import type { ReactNode } from "react";
import { Clock } from "@/app/components/ui/site-icon";

/**
 * Store operations dashboard, renewal C (2026-12-07, OpsDashC canvas D1/D2): number cards, 지금 할 일, recent orders and
 * calls on the light gray screen. Only the look; every value, link and permission comes from the page.
 */
export function AmOpsDashKpi({ label, dot, value, unit, sub, href, hot = false, off = false }: {
  label: string; dot?: string; value: ReactNode; unit?: string; sub?: ReactNode; href?: string | null; hot?: boolean; off?: boolean;
}) {
  const body = <>
    <span className="am-ops-dk-label">{dot ? <i style={{ background: dot }} aria-hidden="true" /> : null}{label}</span>
    <b className="am-ops-dk-value">{value}{unit ? <small>{unit}</small> : null}</b>
    {sub ? <span className="am-ops-dk-sub">{sub}</span> : null}
  </>;
  return href
    ? <Link href={href} className="am-ops-dk" data-hot={hot || undefined} data-off={off || undefined}>{body}</Link>
    : <div className="am-ops-dk" data-hot={hot || undefined} data-off={off || undefined}>{body}</div>;
}

export function AmOpsDashCard({ title, count, tools, children, className }: { title: string; count?: ReactNode; tools?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`am-ops-dc${className ? ` ${className}` : ""}`} aria-label={title}>
    <div className="am-ops-dc-head"><h2>{title}</h2>{count !== undefined ? <small>{count}</small> : null}{tools ? <span className="am-ops-dc-tools">{tools}</span> : null}</div>
    {children}
  </section>;
}

export type AmOpsTodo = {
  key: string;
  tone: "accent" | "danger" | "neutral";
  title: ReactNode;
  late?: string;
  detail?: ReactNode;
  action?: { href: string; label: string; primary?: boolean };
};

/** 지금 할 일: one line per thing to handle, most urgent first; empty when everything is done. */
export function AmOpsTodoList({ items, empty }: { items: AmOpsTodo[]; empty: string }) {
  if (!items.length) return <p className="am-ops-todo-empty">{empty}</p>;
  return <><ul className="am-ops-todo">
    {items.map(item => <li key={item.key} data-tone={item.tone}>
      <i aria-hidden="true" />
      <span className="am-ops-todo-copy">
        <b>{item.title}{item.late ? <span className="am-ops-late"><Clock aria-hidden="true" />{item.late}</span> : null}</b>
        {item.detail ? <span>{item.detail}</span> : null}
      </span>
      {item.action ? <Link href={item.action.href} className={`am-btn am-btn-sm${item.action.primary ? " am-ops-btn-accent" : ""}`}>{item.action.label}</Link> : null}
    </li>)}
  </ul>
    <p className="am-ops-todo-rest">다 처리하면 여기가 비어요</p>
  </>;
}

export function AmOpsRows({ label, kind, children }: { label: string; kind: "orders" | "calls"; children: ReactNode }) {
  return <ul className="am-ops-rows" data-kind={kind} aria-label={label}>{children}</ul>;
}
