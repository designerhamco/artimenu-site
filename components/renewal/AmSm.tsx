// ops-dash.css still holds rules other screens share (the 전체 메뉴판 picker); the summary itself uses ops-summary.css.
import "./ops-dash.css";
import Link from "next/link";
import type { ReactNode } from "react";
import { Check, Clock, Lock } from "@/app/components/ui/site-icon";

/*
 * 요약 editorial (2026-12-17, canvas SummaryE / SummaryE2). The summary pages (one menu and 전체 메뉴판) render only these
 * parts, with their own `am-sm-*` classes styled in ops-summary.css, so no rounded C rule (ops-dash.css) reaches them.
 * Only the look: every value, link and permission comes from the page.
 */

/** White row under the page head: the numbers side by side, split by 1px lines. */
export function SmStrip({ label, children }: { label: string; children: ReactNode }) {
  return <section className="am-sm-strip" aria-label={label}>{children}</section>;
}

export function SmNum({ label, value, unit, sub, href, hot = false, off = false }: {
  label: string; value: ReactNode; unit?: string; sub?: ReactNode; href?: string | null; hot?: boolean; off?: boolean;
}) {
  const zero = value === "0" || undefined;
  const body = <>
    <span className="am-sm-num-label">{hot ? <i aria-hidden="true" /> : null}{label}</span>
    <b className="am-sm-num-value">{value}{unit ? <small>{unit}</small> : null}</b>
    {sub ? <span className="am-sm-num-sub">{sub}</span> : null}
  </>;
  return href
    ? <Link href={href} className="am-sm-num" data-off={off || undefined} data-hot={hot || undefined} data-zero={zero}>{body}</Link>
    : <div className="am-sm-num" data-off={off || undefined} data-hot={hot || undefined} data-zero={zero}>{body}</div>;
}

/** Gray work area: 지금 할 일 on the left, a 440px column on the right. */
export function SmWork({ children, single = false }: { children: ReactNode; single?: boolean }) {
  return <div className="am-sm-work" data-single={single || undefined}>{children}</div>;
}
export function SmSide({ children }: { children: ReactNode }) {
  return <div className="am-sm-side">{children}</div>;
}

export function SmBox({ title, count, tools, children }: { title: string; count?: number; tools?: ReactNode; children: ReactNode }) {
  return <section className="am-sm-box" aria-label={title}>
    <div className="am-sm-box-head"><h2>{title}</h2>
      {count !== undefined ? <small data-zero={count ? undefined : "true"}>{count.toLocaleString("ko-KR")}</small> : null}
      {tools ? <span className="am-sm-box-tools">{tools}</span> : null}</div>
    {children}
  </section>;
}

export function SmEmpty({ children }: { children: ReactNode }) {
  return <p className="am-sm-empty" role="status">{children}</p>;
}

export type SmTodoItem = {
  key: string;
  tone: "accent" | "danger" | "neutral";
  title: ReactNode;
  late?: string;
  detail?: ReactNode;
  action?: { href: string; label: string };
};

/** 지금 할 일: most urgent first; only the first line's button is black (canvas SummaryE 01). */
export function SmTodo({ items, empty }: { items: SmTodoItem[]; empty: string }) {
  if (!items.length) return <SmEmpty>{empty}</SmEmpty>;
  return <ul className="am-sm-todo">
    {items.map((item, index) => <li key={item.key} data-tone={item.tone}>
      <i aria-hidden="true" />
      <span className="am-sm-todo-copy">
        <b>{item.title}{item.late ? <span className="am-sm-late"><Clock aria-hidden="true" />{item.late}</span> : null}</b>
        {item.detail ? <span>{item.detail}</span> : null}
      </span>
      {item.action ? <Link href={item.action.href} className="am-sm-btn" data-primary={index === 0 ? "true" : undefined}>{item.action.label}</Link> : null}
    </li>)}
  </ul>;
}

/** Recent orders / calls: one 48px line each. */
export function SmRows({ label, kind, children }: { label: string; kind: "orders" | "calls"; children: ReactNode }) {
  return <ul className="am-sm-rows" data-kind={kind} aria-label={label}>{children}</ul>;
}

export type SmTone = "accent" | "info" | "success" | "neutral" | "danger";
/** State as a dot + words (the counter and kitchen do the same). */
export function SmStatus({ tone, children }: { tone: SmTone; children: ReactNode }) {
  return <span className="am-sm-status" data-tone={tone}>{children}</span>;
}

/** The menu's name with its colour mark (전체 메뉴판). */
export function SmMenuTag({ mark, name }: { mark?: ReactNode; name: string }) {
  return <span className="am-sm-mtag" title={name}>{mark}<span>{name}</span></span>;
}

export type SmSetupStep = {
  label: string; detail?: ReactNode; state: "done" | "now" | "todo";
  /** Where to do this step; every unfinished step has one (2026-12-18). */
  action?: { href: string; label: string };
  /** A button of its own instead of a link (매장 유형 opens a popup). */
  button?: ReactNode;
  /** Not counted in "n단계 중 n단계 완료" (알림 · 프린터). */
  optional?: boolean;
};

/**
 * 운영 시작하기: title, progress (black), the steps joined in one box. Every unfinished step has its own button; the
 * current step's is the screen's one orange action, the others white (2026-12-18, canvas StoreTypeE 04).
 */
export function SmSetup({ steps }: { steps: SmSetupStep[] }) {
  const counted = steps.filter(step => !step.optional);
  const done = counted.filter(step => step.state === "done").length;
  return <section className="am-sm-setup" aria-labelledby="am-sm-setup-title">
    <div className="am-sm-setup-head"><h2 id="am-sm-setup-title">운영 시작하기</h2><span>{counted.length}단계 중 {done}단계 완료</span></div>
    <div className="am-sm-setup-bar" role="progressbar" aria-valuemin={0} aria-valuemax={counted.length} aria-valuenow={done} aria-label="운영 준비"><i style={{ width: `${(done / Math.max(1, counted.length)) * 100}%` }} /></div>
    <ol className="am-sm-steps" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((step, index) => <li key={step.label} data-state={step.state}>
        <span className="am-sm-step-no" aria-hidden="true">{step.state === "done" ? <Check /> : index + 1}</span>
        <b>{step.label}</b>
        {step.detail ? <span className="am-sm-step-detail">{step.detail}</span> : null}
        <span className="sr-only">{step.state === "done" ? "완료" : step.state === "now" ? "지금 할 단계" : step.optional ? "선택 단계" : "다음 단계"}</span>
        {step.state !== "done" ? step.button ?? (step.action ? <Link href={step.action.href} className="am-sm-btn" data-primary={step.state === "now" || undefined} data-accent={step.state === "now" || undefined}>{step.action.label}</Link> : null) : null}
      </li>)}
    </ol>
  </section>;
}

/** 아직 쓸 수 없는 기능: one white row, a lock, the name and one line. */
export function SmLocked({ items }: { items: Array<{ key: string; label: string; copy: string }> }) {
  if (!items.length) return null;
  return <section className="am-sm-locked" aria-labelledby="am-sm-locked-title">
    <h2 id="am-sm-locked-title" className="am-sm-caption">아직 쓸 수 없는 기능</h2>
    <ul>{items.map(item => <li key={item.key} aria-label={`${item.label}: 아직 쓸 수 없어요`}>
      <span aria-hidden="true"><Lock /></span><p><b>{item.label}</b>{item.copy}</p>
    </li>)}</ul>
  </section>;
}

/** 경과 like the counter and kitchen (n분 · H:MM · n일), for the 늦은 주문 line. */
export function smElapsed(minutes: number) {
  if (minutes < 60) return `${minutes}분`;
  if (minutes >= 24 * 60) return `${Math.floor(minutes / (24 * 60))}일`;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}
