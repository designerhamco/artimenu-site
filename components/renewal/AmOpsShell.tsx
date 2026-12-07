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
  icon?: ReactNode;
  group?: "live" | "manage";
  href: string | null;
  active?: boolean;
  /** Unavailable: shown faint with a lock; `reason` is read out and shown on hover. */
  reason?: string;
  /** Only the settings page is open (the feature itself is off). */
  settingsOnly?: boolean;
  /** Draws the row itself (e.g. a menu picker for 전체 메뉴판); receives the label content. */
  render?: (content: ReactNode) => ReactNode;
};

/** Store mark beside the menu select: the menu's own logo (메뉴판 편집 › 기본 정보), else its first letter. */
export function AmOpsBrandMark({ name, logoUrl }: { name: string; logoUrl?: string | null }) {
  const initial = Array.from(name.trim())[0] ?? "A";
  return logoUrl
    // eslint-disable-next-line @next/next/no-img-element -- the merchant's uploaded logo, any host and ratio
    ? <span className="am-ops-mark" data-logo="true"><img src={logoUrl} alt="" /></span>
    : <span className="am-ops-mark" aria-hidden="true">{initial}</span>;
}

/**
 * Store operations work screen, renewal C (2026-12-07, OpsSubC / OpsDashC canvas): one white bar on top — store mark
 * and menu select, the pages as pill links (실시간 | 관리), then the status slot (live refresh, reception switches,
 * clock) — above the page title row. Rounded, neutral three-step gray (screen → work area → white card); the values
 * live in ops.css under `.am-ops-shell` only. Below 1024px the pills move to their own scrolling row.
 */
export function AmOpsShell({ brand, selector, items, title, tools, status, canvas, children }: {
  brand?: ReactNode;
  selector?: ReactNode;
  items: AmOpsNavItem[];
  title: string;
  tools?: ReactNode;
  status?: ReactNode;
  canvas?: "muted";
  children: ReactNode;
}) {
  return <div className="am am-ops-shell" data-canvas={canvas ?? "plain"}>
    <header className="am-ops-top">
      <div className="am-ops-brand">{brand}{selector}</div>
      <nav className="am-ops-nav" aria-label="매장 운영 메뉴" data-ops-nav>
        {items.map((item, index) => {
          const separator = index > 0 && item.group && items[index - 1].group && items[index - 1].group !== item.group
            ? <span className="am-ops-nav-sep" aria-hidden="true" /> : null;
          const body = <><span className="am-ops-nav-label">{item.label}</span>
            {item.reason ? <Lock className="am-ops-nav-end" aria-hidden="true" /> : item.settingsOnly ? <Settings className="am-ops-nav-end" aria-hidden="true" /> : null}</>;
          return <span key={item.key} className="am-ops-nav-slot">{separator}
            {item.render ? item.render(body) : item.href
              ? <Link href={item.href} className="am-ops-nav-item" data-active={item.active ? "true" : undefined} data-locked={item.reason ? "true" : undefined} aria-current={item.active ? "page" : undefined}
                  aria-label={item.reason ? `${item.label}: ${item.reason}` : item.settingsOnly ? `${item.label} 설정` : undefined} title={item.reason ?? (item.settingsOnly ? `${item.label} 설정` : undefined)}>{body}</Link>
              : <span className="am-ops-nav-item" data-locked="true" aria-disabled="true" aria-label={`${item.label}: ${item.reason ?? "이용할 수 없어요"}`} title={item.reason}>{body}</span>}
          </span>;
        })}
      </nav>
      {status ? <div className="am-ops-status">{status}</div> : null}
      <AmOpsNavScroll />
    </header>
    <div className="am-ops-main">
      <div className="am-ops-titlebar"><h1>{title}</h1>{tools}</div>
      {children}
    </div>
  </div>;
}
