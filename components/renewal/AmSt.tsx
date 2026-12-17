import type { ReactNode } from "react";

/**
 * 설정 editorial parts (2026-12-17, user: "옛날 css 덮어 쓰지 말라고"): the same API as AmOpsCard / AmOpsSettingRow /
 * AmOpsSummary / AmOpsChip, with their own `am-st-*` classes styled only in ops-settings.css, so no rounded C rule
 * (ops.css, ops-work.css, ops-live.css) reaches the settings screens.
 */
export function StCard({ title, titleId, meta, help, tools, children, flush = false }: {
  title: ReactNode; titleId?: string; meta?: ReactNode; help?: ReactNode; tools?: ReactNode; children: ReactNode; flush?: boolean;
}) {
  return <article className="am-st-card" data-flush={flush}>
    <div className="am-st-card-head"><h2 id={titleId}>{title}</h2>{help}{meta ? <span className="am-st-card-meta">{meta}</span> : null}{tools ? <div className="am-st-card-tools">{tools}</div> : null}</div>
    <div className="am-st-card-body">{children}</div>
  </article>;
}

export function StChip({ tone = "neutral", children }: { tone?: "accent" | "info" | "success" | "danger" | "neutral"; children: ReactNode }) {
  return <span className="am-st-chip" data-tone={tone}>{children}</span>;
}

/** Setting row inside a card: name + description on the left, its control on the right. */
export function StRow({ label, description, htmlFor, children }: { label: ReactNode; description?: ReactNode; htmlFor?: string; children: ReactNode }) {
  const Label = htmlFor ? "label" : "div";
  return <div className="am-st-srow">
    <Label className="am-st-srow-copy" {...(htmlFor ? { htmlFor } : {})}><b>{label}</b>{description ? <span>{description}</span> : null}</Label>
    <div className="am-st-srow-control">{children}</div>
  </div>;
}

/** 지금 적용 중: saved values, one per line. */
export function StSummary({ title = "지금 적용 중", rows }: { title?: string; rows: Array<[string, ReactNode]> }) {
  return <StCard title={title} flush>
    <dl className="am-st-summary">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </StCard>;
}
