import "./tokens.css";
import "./renewal.css";
import "./ops.css";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "@/app/components/ui/site-arrow";

/**
 * Store operations dashboard, renewal B "대시보드형" (2026-12-06, OpsDashB canvas): white cards on the gray work
 * canvas. Only the look; every value, link, switch and permission comes from the page as before.
 */
export function AmOpsBoard({ children }: { children: ReactNode }) {
  return <div className="am am-ops">{children}</div>;
}

export function AmOpsToolbar({ children }: { children: ReactNode }) {
  return <div className="am-ops-toolbar">{children}</div>;
}

/** Reception state shown as text with a dot: "주문 받는 중" / "주문 꺼짐". */
export function AmOpsState({ on, children }: { on: boolean; children: ReactNode }) {
  return <span className="am-ops-state" data-on={on}>{children}</span>;
}

export function AmOpsGrid({ columns, children, label }: { columns: "kpi" | "main" | "half"; children: ReactNode; label?: string }) {
  return <section className="am-ops-grid" data-columns={columns} aria-label={label}>{children}</section>;
}

export function AmOpsKpi({ icon, label, value, unit, foot, href, dim = false }: {
  icon: ReactNode; label: string; value: ReactNode; unit?: string; foot?: ReactNode; href?: string | null; dim?: boolean;
}) {
  return <article className="am-ops-card am-ops-kpi" data-dim={dim}>
    <div className="am-ops-kpi-label">
      <span className="am-ops-kpi-icon" aria-hidden="true">{icon}</span>
      <span>{label}</span>
      {href ? <Link href={href} className="am-ops-kpi-link" aria-label={`${label} 보기`}><ArrowRight aria-hidden="true" /></Link> : null}
    </div>
    <p className="am-ops-kpi-value">{value}{unit ? <small>{unit}</small> : null}</p>
    {foot ? <div className="am-ops-kpi-foot">{foot}</div> : null}
  </article>;
}

export function AmOpsCard({ title, tools, help, children, flush = false }: {
  title: string; tools?: ReactNode; help?: ReactNode; children: ReactNode; flush?: boolean;
}) {
  return <article className="am-ops-card" data-flush={flush}>
    <div className="am-ops-card-head"><h2>{title}</h2>{help}{tools ? <div className="am-ops-card-tools">{tools}</div> : null}</div>
    <div className="am-ops-card-body">{children}</div>
  </article>;
}

export function AmOpsMore({ href, children = "전체 보기" }: { href: string; children?: ReactNode }) {
  return <Link href={href} className="am-ops-more">{children}<ArrowRight aria-hidden="true" /></Link>;
}

/** "지금 할 일" row: a count, what it is, and where to handle it. */
export function AmOpsQueueRow({ count, label, detail, href, action, urgent = false }: {
  count: number; label: string; detail?: ReactNode; href?: string | null; action?: string; urgent?: boolean;
}) {
  return <li className="am-ops-queue-row">
    <span className="am-ops-queue-count" data-urgent={urgent && count > 0}>{count.toLocaleString("ko-KR")}</span>
    <span className="am-ops-queue-copy"><b>{label}</b>{detail ? <span>{detail}</span> : null}</span>
    {href && action ? <Link href={href} className={`am-btn am-btn-sm${urgent && count > 0 ? " am-btn-primary" : ""}`}>{action}</Link> : null}
  </li>;
}

export function AmOpsEmpty({ children }: { children: ReactNode }) {
  return <p className="am-ops-empty">{children}</p>;
}
