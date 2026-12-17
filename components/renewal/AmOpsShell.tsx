import "./tokens.css";
import "./renewal.css";
import "./ops.css";
import "./ops-editorial.css";
import "./ops-kitchen.css";
import "./ops-pickup.css";
import "./ops-calls.css";
import "./ops-sales.css";
import "./ops-tables.css";
import "./ops-settings.css";
import "./ops-summary.css";
import "./ops-combine.css";

import Link from "next/link";
import type { ReactNode } from "react";
import { Lock, Settings } from "@/app/components/ui/site-icon";
import AmOpsNavScroll from "./AmOpsNavScroll";
import { getAccountAvatarColor, getAccountInitial } from "@/lib/account-profile";

export type AmOpsNavItem = {
  key: string;
  label: string;
  icon?: ReactNode;
  group?: "home" | "live" | "manage";
  href: string | null;
  active?: boolean;
  /** Unavailable: shown faint with a lock; `reason` is read out and shown on hover. */
  reason?: string;
  /** Work waiting there (new orders, waiting calls…); shown as an orange number, hidden at 0. */
  count?: number;
  /** Only the settings page is open (the feature itself is off). */
  settingsOnly?: boolean;
  /** Draws the row itself (e.g. a menu picker for 전체 메뉴판); receives the label content. */
  render?: (content: ReactNode) => ReactNode;
};

/**
 * Store mark beside the menu select (2026-12-13, user: "프로필처럼 색상 + 메뉴판 맨 앞글자"): the menu name's first
 * letter on a colour picked from the menu id (the ten profile hues, so the same menu always keeps its colour);
 * 전체 메뉴판 uses the ArtiMenu orange.
 */
export function AmOpsBrandMark({ name, colorKey }: { name: string; colorKey: string | null }) {
  const initial = getAccountInitial(name, null);
  return <span className="am-ops-mark" data-color={colorKey ? getAccountAvatarColor(colorKey) : "orange"} aria-hidden="true">{initial}</span>;
}

/**
 * Store operations work screen, renewal C (2026-12-07, OpsSubC / OpsDashC canvas): one white bar on top — store mark
 * and menu select, the pages as pill links (실시간 | 관리), then the status slot (live refresh, reception switches,
 * clock) — above the page title row. Rounded, neutral three-step gray (screen → work area → white card); the values
 * live in ops.css under `.am-ops-shell` only. Below 1024px the pills move to their own scrolling row.
 */
export function AmOpsShell({ brand, selector, items, title, tabs, meta, tools, titlebar = true, status, account, canvas, look, children }: {
  brand?: ReactNode;
  selector?: ReactNode;
  items: AmOpsNavItem[];
  title: string;
  /** Sub-page tabs placed right after the title (OpsSubC work bar: 현재 주문 [처리할 주문 · 주문 이력 · 주문 설정]). */
  tabs?: ReactNode;
  /** A short gray line after the title or tabs (e.g. "오늘 준비 중 4 · 픽업 요청 2"). */
  meta?: ReactNode;
  tools?: ReactNode;
  /** false: the page draws its own work bar with AmOpsTitlebar (its tools need client state). */
  titlebar?: boolean;
  status?: ReactNode;
  /** Profile button at the far right (the work screen has no site header). */
  account?: ReactNode;
  canvas?: "muted";
  /**
   * Editorial look (2026-12-15, OpsCounterE canvas): the page uses the same parts and values as My Page and the menu
   * editor (ops-editorial.css). Screens move over one by one; the rest keep the rounded C look until their turn.
   */
  look?: "editorial";
  children: ReactNode;
}) {
  return <div className="am am-ops-shell" data-canvas={canvas ?? "plain"} data-look={look}>
    <header className="am-ops-top">
      <div className="am-ops-brand">{brand}{selector}</div>
      <nav className="am-ops-nav" aria-label="매장 운영 메뉴" data-ops-nav>
        {items.map((item, index) => {
          const separator = index > 0 && item.group && items[index - 1].group && items[index - 1].group !== item.group
            ? <span className="am-ops-nav-sep" aria-hidden="true" /> : null;
          const body = <><span className="am-ops-nav-label">{item.label}</span>
            {item.count ? <i className="am-ops-nav-count" aria-label={`${item.count}건`}>{item.count > 99 ? "99+" : item.count}</i> : null}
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
      {account}
      <AmOpsNavScroll />
    </header>
    <div className="am-ops-main">
      {titlebar ? <AmOpsTitlebar title={title} tabs={tabs} meta={meta}>{tools}</AmOpsTitlebar> : null}
      {children}
    </div>
  </div>;
}

/**
 * The work bar under the top bar (OpsSubC `.wb`, 68px): page title, its sub-page tabs and a short gray line on the
 * left, the page's own tools on the right. Pages whose tools need client state render it themselves.
 */
export function AmOpsTitlebar({ title, tabs, meta, children }: { title: string; tabs?: ReactNode; meta?: ReactNode; children?: ReactNode }) {
  return <div className="am-ops-titlebar">
    <h1>{title}</h1>
    {tabs}
    {meta ? <span className="am-ops-titlebar-meta">{meta}</span> : null}
    {children ? <><span className="am-ops-spacer" aria-hidden="true" />{children}</> : null}
    {/* Client screens put their own work-bar tools here (AmOpsTitlebarTools). */}
    <div className="am-ops-titlebar-slot" data-am-ops-titlebar-slot />
  </div>;
}
