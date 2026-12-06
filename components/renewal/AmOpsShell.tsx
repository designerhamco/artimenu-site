import "./tokens.css";
import "./renewal.css";
import "./ops.css";

import Link from "next/link";
import type { ReactNode } from "react";
import { Lock, Settings } from "@/app/components/ui/site-icon";
import AmOpsNavScroll from "./AmOpsNavScroll";

export type AmOpsNavItem = {
  key: string;
  label: string;
  icon: ReactNode;
  group?: "live" | "manage";
  href: string | null;
  active?: boolean;
  /** Unavailable: shown faint with a lock; `reason` is read out and shown on hover. */
  reason?: string;
  /** Only the settings page is open (the feature itself is off). */
  settingsOnly?: boolean;
  /** Draws the row itself (e.g. a menu picker for 전체 메뉴판); receives the icon + label content. */
  render?: (content: ReactNode) => ReactNode;
};

const groupLabels = { live: "실시간", manage: "관리" } as const;

/**
 * Store operations work screen, renewal B "대시보드형" (2026-12-06, OpsDashB canvas): white side menu (store select,
 * 실시간 / 관리 groups, lock on unavailable rows) beside the work area with one title row. Phones: the menu becomes one
 * scrolling tab row above the title.
 */
export function AmOpsShell({ selector, items, title, tools, canvas, children }: {
  selector?: ReactNode;
  items: AmOpsNavItem[];
  title: string;
  tools?: ReactNode;
  canvas?: "muted";
  children: ReactNode;
}) {
  const groupStarts = new Set(items.flatMap((item, index) => item.group && items.slice(0, index).every(prev => prev.group !== item.group) ? [item.key] : []));
  return <div className="am am-ops-shell" data-canvas={canvas ?? "plain"}>
    <aside className="am-ops-side">
      {selector ? <div className="am-ops-side-select">{selector}</div> : null}
      <nav className="am-ops-nav" aria-label="매장 운영 메뉴" data-ops-nav>
        {items.map(item => {
          const heading = item.group && groupStarts.has(item.key) ? <span className="am-ops-nav-group" aria-hidden="true">{groupLabels[item.group]}</span> : null;
          const body = <><span className="am-ops-nav-icon" aria-hidden="true">{item.icon}</span><span className="am-ops-nav-label">{item.label}</span>
            {item.reason ? <Lock className="am-ops-nav-end" aria-hidden="true" /> : item.settingsOnly ? <Settings className="am-ops-nav-end" aria-hidden="true" /> : null}</>;
          return <span key={item.key} className="am-ops-nav-slot">{heading}
            {item.render ? item.render(body) : item.href
              ? <Link href={item.href} className="am-ops-nav-item" data-active={item.active ? "true" : undefined} data-locked={item.reason ? "true" : undefined} aria-current={item.active ? "page" : undefined}
                  aria-label={item.reason ? `${item.label}: ${item.reason}` : item.settingsOnly ? `${item.label} 설정` : undefined} title={item.reason ?? (item.settingsOnly ? `${item.label} 설정` : undefined)}>{body}</Link>
              : <span className="am-ops-nav-item" data-locked="true" aria-disabled="true" aria-label={`${item.label}: ${item.reason ?? "이용할 수 없어요"}`} title={item.reason}>{body}</span>}
          </span>;
        })}
      </nav>
      <AmOpsNavScroll />
    </aside>
    <div className="am-ops-main">
      <div className="am-ops-titlebar"><h1>{title}</h1>{tools}</div>
      {children}
    </div>
  </div>;
}
