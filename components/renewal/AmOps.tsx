import "./tokens.css";
import "./renewal.css";
import "./ops.css";
import "./ops-floor.css";
import "./ops-work.css";
import "./ops-live.css";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "@/app/components/ui/site-arrow";
import { Check, Lock } from "@/app/components/ui/site-icon";

/**
 * Store operations dashboard, renewal B "대시보드형" (2026-12-06, OpsDashB canvas): white cards on the gray work
 * canvas. Only the look; every value, link, switch and permission comes from the page as before.
 */
export function AmOpsBoard({ children }: { children: ReactNode }) {
  return <div className="am am-ops">{children}</div>;
}

/** Reception state in the store operations bar: "주문 받기 [switch]", or "● 주문 받는 중" / "주문 꺼짐" as words. */
export function AmOpsState({ on, control = false, children }: { on: boolean; control?: boolean; children: ReactNode }) {
  return <span className="am-ops-state" data-on={on} data-control={control || undefined}>{children}</span>;
}

export function AmOpsGrid({ columns, children, label }: { columns: "kpi" | "main" | "half" | "three"; children: ReactNode; label?: string }) {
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

export function AmOpsCard({ title, titleId, meta, help, tools, children, flush = false }: {
  title: string; titleId?: string; meta?: ReactNode; help?: ReactNode; tools?: ReactNode; children: ReactNode; flush?: boolean;
}) {
  return <article className="am-ops-card" data-flush={flush}>
    <div className="am-ops-card-head"><h2 id={titleId}>{title}</h2>{help}{meta ? <span className="am-ops-card-meta">{meta}</span> : null}{tools ? <div className="am-ops-card-tools">{tools}</div> : null}</div>
    <div className="am-ops-card-body">{children}</div>
  </article>;
}

export function AmOpsMore({ href, children = "전체 보기" }: { href: string; children?: ReactNode }) {
  return <Link href={href} className="am-ops-more">{children}<ArrowRight aria-hidden="true" /></Link>;
}

/** Tinted state chip: accent = new / waiting for action, info = in progress, success = done, danger = late / problem, neutral = the rest. */
export function AmOpsChip({ tone = "neutral", children }: { tone?: "accent" | "info" | "success" | "danger" | "neutral"; children: ReactNode }) {
  return <span className="am-ops-chip" data-tone={tone}>{children}</span>;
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

export type AmOpsSetupStep = { label: string; detail?: ReactNode; state: "done" | "now" | "todo"; action?: { href: string; label: string } };

/** 운영 시작하기: progress + numbered steps; only the current step carries an action. */
export function AmOpsSetup({ steps, note }: { steps: AmOpsSetupStep[]; note?: ReactNode }) {
  const done = steps.filter(step => step.state === "done").length;
  // Canvas OpsDashC D2: copy and progress on the left, the steps as boxes side by side; only the current step has a button.
  return <section className="am-ops-su" aria-labelledby="am-ops-su-title">
    <div className="am-ops-su-copy">
      <h4 id="am-ops-su-title" className="type-content-title">운영 시작하기</h4>
      <p>{note ?? "세 단계만 하면 손님이 QR로 주문 · 호출할 수 있어요."}</p>
      <div className="am-ops-su-bar" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={done} aria-label="운영 준비"><i style={{ width: `${(done / steps.length) * 100}%` }} /></div>
      <small>{steps.length}단계 중 {done}단계 완료</small>
    </div>
    <ol className="am-ops-sus" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((step, index) => <li key={step.label} data-state={step.state}>
        <span className="am-ops-sus-no" aria-hidden="true">{step.state === "done" ? <Check /> : index + 1}</span>
        <b>{step.label}</b>
        {step.detail ? <span>{step.detail}</span> : null}
        <span className="sr-only">{step.state === "done" ? "완료" : step.state === "now" ? "지금 할 단계" : "다음 단계"}</span>
        {step.state === "done" ? <span className="am-ops-chip am-ops-sus-end" data-tone="success" aria-hidden="true">완료</span> : null}
        {step.action ? <Link href={step.action.href} className="am-btn am-btn-sm am-btn-primary am-ops-sus-end">{step.action.label}<ArrowRight aria-hidden="true" /></Link> : null}
      </li>)}
    </ol>
  </section>;
}

export function AmOpsLocked({ label, children }: { icon?: ReactNode; label: string; children: ReactNode }) {
  return <article className="am-ops-lockc" aria-label={`${label}: 아직 쓸 수 없어요`}>
    <span aria-hidden="true"><Lock /></span>
    <p><b>{label}</b>{children}</p>
  </article>;
}

/** Sub pages of one feature (현재 주문 · 주문 이력 · 주문 설정): underline links under the title row. */
export function AmOpsTabs({ label, items }: { label: string; items: { label: string; href: string; active: boolean; count?: number; disabledReason?: string; disabledLabel?: string }[] }) {
  return <nav className="am-ops-tabs" aria-label={label}>
    {items.map(item => item.disabledReason
      ? <span key={item.href} className="am-ops-tab" aria-disabled="true" title={item.disabledReason} aria-label={`${item.label}: ${item.disabledReason}`}>{item.label}{item.disabledLabel ? <small>{item.disabledLabel}</small> : null}</span>
      : <Link key={item.href} href={item.href} className="am-ops-tab" aria-current={item.active ? "page" : undefined}>{item.label}
        {typeof item.count === "number" ? <small className="am-ops-tab-count">{item.count}</small> : null}</Link>)}
  </nav>;
}

/** Setting row inside a card: name + description on the left, its control on the right. */
export function AmOpsSettingRow({ label, description, htmlFor, children }: { label: ReactNode; description?: ReactNode; htmlFor?: string; children: ReactNode }) {
  const Label = htmlFor ? "label" : "div";
  return <div className="am-ops-srow">
    <Label className="am-ops-srow-copy" {...(htmlFor ? { htmlFor } : {})}><b>{label}</b>{description ? <span>{description}</span> : null}</Label>
    <div className="am-ops-srow-control">{children}</div>
  </div>;
}

/** 지금 적용 중: saved values, one per line. */
export function AmOpsSummary({ title = "지금 적용 중", rows }: { title?: string; rows: Array<[string, ReactNode]> }) {
  return <AmOpsCard title={title} flush>
    <dl className="am-ops-summary">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </AmOpsCard>;
}

/** Whole-page lock (frame 04): what is locked, why, and the next step. */
export function AmOpsLockPage({ title, children, actions }: { title: string; children: ReactNode; actions: Array<{ href: string; label: string; primary?: boolean }> }) {
  return <section className="am-ops-card am-ops-lockpage" aria-label={title}>
    <span className="am-ops-lockpage-icon" aria-hidden="true"><Lock /></span>
    <b>{title}</b>
    <p>{children}</p>
    <div className="am-ops-lockpage-actions">{actions.map(action => <Link key={action.href} href={action.href} className={`am-btn am-btn-sm${action.primary ? " am-btn-primary" : ""}`}>{action.label}</Link>)}</div>
    <div className="am-ops-lockpage-preview" aria-hidden="true"><i /><i /><i /></div>
  </section>;
}

export type AmOpsTierOption = { mark: string; name: string; monthlyIncrease: string; highlights: readonly string[]; href: string; recommended?: boolean };

/**
 * 이용 범위 때문에 잠긴 매장 운영 기능(2026-12-10 시안 05): 쓸 수 있는 범위를 나란히 두고
 * 월 추가 금액을 크게 보여 준다. 직원(options 없음)은 사장님이 올리면 쓸 수 있다는 말만.
 */
export function AmOpsTierLockPage({ title, children, options, footnote }: { title: string; children: ReactNode; options: AmOpsTierOption[]; footnote?: ReactNode }) {
  return <section className="am-ops-card am-ops-lockpage am-ops-tierlock" aria-label={title}>
    <span className="am-ops-lockpage-icon" aria-hidden="true"><Lock /></span>
    <b>{title}</b>
    <p>{children}</p>
    {options.length ? <div className="am-ops-tierlock-options" data-count={options.length}>
      {options.map(option => <div key={option.mark} className="am-ops-tierlock-option" data-recommended={option.recommended ? "true" : undefined}>
        <span className="am-ops-tierlock-mark">{option.mark}</span>
        <strong>{option.name}</strong>
        <span className="am-ops-tierlock-price">{option.monthlyIncrease}<small>/ 월</small></span>
        <ul>{option.highlights.map(line => <li key={line}>{line}</li>)}</ul>
        <Link href={option.href} className={`am-btn am-btn-sm${option.recommended ? " am-btn-primary" : ""}`}>{option.mark}{option.mark === "③" ? "으로" : "로"} 올리기</Link>
      </div>)}
    </div> : null}
    {footnote ? <p className="am-ops-tierlock-foot">{footnote}</p> : null}
  </section>;
}

export function AmOpsEmpty({ children }: { children: ReactNode }) {
  return <p className="am-ops-empty">{children}</p>;
}

// OpsSubC 02 (2026-12-13): 접수 전 alone is orange (OrderStage passes it), 조리 전 grey, 주문 취소 red.
const STAGE_TONES: Record<string, "accent" | "info" | "success" | "danger" | "neutral"> = {
  before: "neutral", cooking: "info", ready: "success", served: "success", cancelled: "danger",
};

/** Order stage as a tinted chip: 조리 전 = accent, 조리 중 = info, 조리 완료 / 픽업·서빙 완료 = success. */
export function amStageTone(status: string) {
  const stage = status === "received" || status === "accepted" ? "before" : status;
  return STAGE_TONES[stage] ?? "neutral";
}
