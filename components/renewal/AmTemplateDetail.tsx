import "./renewal.css";
import "./template-detail.css";

import Link from "next/link";
import type { ReactNode } from "react";

import { CheckCircle2, Info } from "@/app/components/ui/site-icon";

/*
 * Template detail page (2026-12-04, TplDetail / TplDetailMobile canvas). PC: one large gallery on the left and a white
 * buy card on the right that stays in view; below the gallery come the highlights, the feature viewer and, full width,
 * other templates. Phones read name → gallery → price → the rest, with a fixed bottom bar for the two actions.
 * Only the look lives here; data, links and the favourite/share logic come from the page.
 */

export function AmDetailPage({ crumbs, gallery, buy, children, wide }: { crumbs: readonly { label: string; href?: string }[]; gallery: ReactNode; buy: ReactNode; children: ReactNode; /** Full-width rows under the two columns. */ wide?: ReactNode }) {
  return (
    <div className="am am-detail">
      <nav aria-label="현재 위치" className="am-detail-crumbs"><ol className="am-crumbs">{crumbs.map((item, index) => <li key={item.label} aria-current={index === crumbs.length - 1 ? "page" : undefined}>{item.href && index < crumbs.length - 1 ? <Link href={item.href}>{item.label}</Link> : item.label}</li>)}</ol></nav>
      <div className="am-detail-layout">
        <div className="am-detail-main">
          <div className="am-detail-gallery">{gallery}</div>
          <div className="am-detail-rest">{children}</div>
        </div>
        <aside className="am-detail-aside" aria-label="템플릿 정보 및 시작">{buy}</aside>
      </div>
      {wide}
    </div>
  );
}

export function AmDetailBuy({ meta, tools, name, description, chips, plan, planNote, price, regularPrice, notice, noticeTone = "trial", actions, fine }: {
  meta: ReactNode;
  tools: ReactNode;
  name: string;
  description: string;
  chips?: readonly string[];
  /** Price block; omitted when the template cannot be started. */
  plan?: string;
  planNote?: string;
  price?: string;
  regularPrice?: string;
  notice?: ReactNode;
  noticeTone?: "trial" | "info";
  actions: ReactNode;
  fine?: ReactNode;
}) {
  return (
    <div className="am-detail-buy">
      <div className="am-detail-head">
        <div className="am-detail-top"><span>{meta}</span>{tools}</div>
        <h1 className="am-detail-name">{name}</h1>
        <p className="am-detail-desc">{description}</p>
        {chips?.length ? <div className="am-detail-chips">{chips.map(chip => <span key={chip} className="am-detail-chip">{chip}</span>)}</div> : null}
      </div>
      <hr className="am-detail-rule" />
      <div className="am-detail-pay">
        {plan && price ? (
          <div className="am-detail-price">
            <div className="am-detail-plan"><b>{plan}</b>{planNote ? <span>{planNote}</span> : null}</div>
            <p className="am-detail-amount">얼리버드 <strong>월 {price}</strong>{regularPrice ? <del>{regularPrice}</del> : null}</p>
          </div>
        ) : null}
        {notice ? <p className="am-detail-trial" data-tone={noticeTone}>{noticeTone === "trial" ? <CheckCircle2 aria-hidden="true" /> : <Info aria-hidden="true" />}<span>{notice}</span></p> : null}
        <div className="am-detail-actions">{actions}</div>
        {fine ? <p className="am-detail-fine">{fine}</p> : null}
      </div>
    </div>
  );
}

export function AmDetailSection({ title, titleId, action, children }: { title: string; titleId: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="am-detail-sec" aria-labelledby={titleId}>
      <div className="am-detail-sech"><h2 id={titleId}>{title}</h2>{action}</div>
      {children}
    </section>
  );
}

export function AmDetailFacts({ items }: { items: readonly { key: string; icon: ReactNode; label: string; value: string }[] }) {
  return (
    <ul className="am-detail-facts">
      {items.map(item => <li key={item.key} className="am-detail-fact">{item.icon}<span>{item.label}</span><b>{item.value}</b></li>)}
    </ul>
  );
}

/** Phones only: price and the two actions, fixed to the bottom. `AmDetailBarSpace` after the footer keeps it clear. */
export function AmDetailBar({ price, children }: { price?: string; children: ReactNode }) {
  return (
    <div className="am am-detail-bar" role="group" aria-label="템플릿 시작">
      {price ? <p>얼리버드<b>월 {price}</b></p> : <p />}
      {children}
    </div>
  );
}

export function AmDetailBarSpace() {
  return <div className="am-detail-bar-space" aria-hidden="true" />;
}
