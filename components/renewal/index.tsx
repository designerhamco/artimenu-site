import "./tokens.css";
import "./renewal.css";

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

import InfoTooltip from "@/components/ui/InfoTooltip";
import LiveCharacterCounter from "@/components/mypage/menu-editor/LiveCharacterCounter";
import AmCollapsibleCard from "./AmCollapsibleCard";

/*
 * ArtiMenu renewal components (2026-12-01). Markup + `am-*` classes only; styles live in renewal.css and
 * reproduce the approved 시안 A canvas. Do not mix shared `site-*` / `type-*` classes into these parts.
 */

type DataAttributes = { [key: `data-${string}`]: string | undefined };

export type AmAudience = "customer" | "owner";

export function AmTag({ tone = "neutral", children }: { tone?: "customer" | "owner" | "neutral" | "link"; children: ReactNode }) {
  return <span className="am-tag" data-tone={tone}>{children}</span>;
}

export function AmAudienceTag({ audience }: { audience: AmAudience }) {
  return <AmTag tone={audience}>{audience === "customer" ? "손님에게 보여요" : "나만 보여요"}</AmTag>;
}

/** Notice box (2026-12-03, NoticeSystem canvas A): faint state tint + matching icon; same look as the site's `site-notice`. */
export function AmNotice({ tone = "info", children, role }: { tone?: "info" | "warning" | "error" | "success"; children: ReactNode; role?: "status" | "alert" | "note" }) {
  return <div className="am-notice" data-tone={tone} role={role}>{children}</div>;
}

export function AmStatus({ tone, children }: { tone: "live" | "draft" | "neutral"; children: ReactNode }) {
  return <span className="am-status" data-tone={tone}>{children}</span>;
}

/**
 * White 16px card: title (+ count / help) and optional tools.
 * Visibility rule (2026-12-02): almost everything in the editor is shown to customers, so only owner-only cards carry
 * a tag ("나만 보여요"). Show/hide is expressed by a bare switch in the card head or label row, never by a tag.
 * `collapsible`: optional cards start folded on phones.
 */
export function AmCard({ title, audience, help, count, tools, collapsible = false, children, ...data }: {
  title: string;
  audience?: AmAudience;
  help?: ReactNode;
  count?: ReactNode;
  tools?: ReactNode;
  collapsible?: boolean;
  children: ReactNode;
} & DataAttributes) {
  const ownerOnly = audience === "owner";
  const head = <>
    <div className="am-card-title">
      <h2>{title}</h2>
      {count != null && <span className="am-card-count">{count}</span>}
      {help && <InfoTooltip label={`${title} 안내`}>{help}</InfoTooltip>}
    </div>
    {(ownerOnly || tools) && <div className="am-card-tools">
      {ownerOnly && <AmAudienceTag audience="owner" />}
      {tools}
    </div>}
  </>;
  if (collapsible) return <AmCollapsibleCard head={head} {...data}>{children}</AmCollapsibleCard>;
  return <section className="am-card" {...data}>
    <div className="am-card-head">{head}</div>
    {children}
  </section>;
}

/** Label row: label (+ required mark, help) on the left, live counter or an action on the right. */
export function AmLabelRow({ htmlFor, label, required = false, help, counter, action }: {
  htmlFor?: string;
  label: string;
  required?: boolean;
  help?: ReactNode;
  counter?: { name: string; initialLength: number; maxLength: number };
  action?: ReactNode;
}) {
  const text = <>{label}{required && <b aria-hidden="true"> *</b>}</>;
  return <div className="am-label-row">
    <span className="am-label">
      {htmlFor ? <label htmlFor={htmlFor}>{text}</label> : <span>{text}</span>}
      {help && <InfoTooltip label={`${label} 안내`}>{help}</InfoTooltip>}
    </span>
    {counter ? <span className="am-counter"><LiveCharacterCounter fieldName={counter.name} initialLength={counter.initialLength} maxLength={counter.maxLength} /></span>
      : action ? <span className="am-label-action">{action}</span> : null}
  </div>;
}

/** Field stack: label row, control, optional hint and error. */
export function AmField({ children, hint, hintId, error, errorId, span, ...label }: Parameters<typeof AmLabelRow>[0] & {
  children: ReactNode;
  hint?: ReactNode;
  hintId?: string;
  error?: ReactNode;
  errorId?: string;
  span?: "full";
}) {
  return <div className={`am-field${span === "full" ? " am-span-full" : ""}`}>
    <AmLabelRow {...label} />
    {children}
    {hint && <p id={hintId} className="am-caption">{hint}</p>}
    {error && <p id={errorId} className="am-error" role="alert">{error}</p>}
  </div>;
}

export function AmInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className="am-input" />;
}

export function AmTextarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className="am-textarea" />;
}

export function AmSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className="am-select" />;
}

export function amButtonClass({ variant = "outline", size = "md", block = false }: { variant?: "outline" | "primary" | "danger" | "danger-fill"; size?: "md" | "sm" | "icon" | "lg"; block?: boolean } = {}) {
  return ["am-btn", variant === "primary" && "am-btn-primary", variant === "danger" && "am-btn-danger", variant === "danger-fill" && "am-btn-danger-fill", size === "sm" && "am-btn-sm", size === "icon" && "am-btn-icon", size === "lg" && "am-btn-lg", block && "am-btn-block"].filter(Boolean).join(" ");
}

export function AmButton({ variant, size, block, type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & Parameters<typeof amButtonClass>[0]) {
  return <button type={type} {...props} className={amButtonClass({ variant, size, block })} />;
}

export { default as AmEditHead } from "./AmEditHead";

/** 메뉴판 구성 structure card heading: tab title + step + help in one row (2026-12-04). Below 1024px only the short label shows. */
export function AmTreeHeading({ title, shortTitle, step, help }: { title: string; shortTitle: string; step?: string; help?: ReactNode }) {
  return (
    <div className="am-tree-heading">
      <h1>{title}</h1>
      <span className="am-tree-heading-sm">{shortTitle}</span>
      {step && <span className="am-tree-step">{step}</span>}
      {help}
    </div>
  );
}

