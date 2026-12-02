import "./renewal.css";

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, Ref, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

import InfoTooltip from "@/components/ui/InfoTooltip";
import LiveCharacterCounter from "@/components/mypage/menu-editor/LiveCharacterCounter";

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

export function AmStatus({ tone, children }: { tone: "live" | "draft" | "neutral"; children: ReactNode }) {
  return <span className="am-status" data-tone={tone}>{children}</span>;
}

/** White 16px card: title (+ count / help), who-sees-this tag and optional tools. */
export function AmCard({ title, audience, help, count, tools, children, ...data }: {
  title: string;
  audience?: AmAudience;
  help?: ReactNode;
  count?: ReactNode;
  tools?: ReactNode;
  children: ReactNode;
} & DataAttributes) {
  return <section className="am-card" {...data}>
    <div className="am-card-head">
      <div className="am-card-title">
        <h2>{title}</h2>
        {count != null && <span className="am-card-count">{count}</span>}
        {help && <InfoTooltip label={`${title} 안내`}>{help}</InfoTooltip>}
      </div>
      {(audience || tools) && <div className="am-card-tools">
        {audience && <AmAudienceTag audience={audience} />}
        {tools}
      </div>}
    </div>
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

export function amButtonClass({ variant = "outline", size = "md", block = false }: { variant?: "outline" | "primary" | "danger"; size?: "md" | "sm" | "icon" | "lg"; block?: boolean } = {}) {
  return ["am-btn", variant === "primary" && "am-btn-primary", variant === "danger" && "am-btn-danger", size === "sm" && "am-btn-sm", size === "icon" && "am-btn-icon", size === "lg" && "am-btn-lg", block && "am-btn-block"].filter(Boolean).join(" ");
}

export function AmButton({ variant, size, block, type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & Parameters<typeof amButtonClass>[0]) {
  return <button type={type} {...props} className={amButtonClass({ variant, size, block })} />;
}

/**
 * Title row of a 메뉴판 구성 edit pane: location kicker ("MATCHA SIGNATURE › 메뉴") + name, copy/delete on the right.
 * Below 1024px the pane is a full-screen layer, so an icon-only back button leads the row.
 */
export function AmEditHead({ kicker, title, onBack, backLabel = "구조로 돌아가기", backRef, actions }: {
  kicker: ReactNode;
  title: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  backRef?: Ref<HTMLButtonElement>;
  actions?: ReactNode;
}) {
  return <div className="am-edit-head">
    {onBack && <button ref={backRef} type="button" className="am-edit-back" aria-label={backLabel} onClick={onBack}>
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m10.828 12l4.95 4.95l-1.414 1.415L8 12l6.364-6.364l1.414 1.414z" /></svg>
    </button>}
    <div className="am-edit-title"><p>{kicker}</p><h2>{title}</h2></div>
    {actions && <div className="am-edit-actions">{actions}</div>}
  </div>;
}

/** Step position + tab title shown inside a tab's own first card (메뉴판 구성 structure card). */
export function AmStepTitle({ step, title }: { step: string; title: string }) {
  return <div className="am-tree-title"><p>{step}</p><h1>{title}</h1></div>;
}
