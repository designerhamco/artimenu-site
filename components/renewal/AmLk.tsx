import "./ops-lock.css";
import Link from "next/link";
import type { ReactNode } from "react";
import { Check, Lock, Package } from "@/app/components/ui/site-icon";

/** One fact of '지금 상태' on a lock screen: done (green check) or still to do (orange dot). */
export type LkFact = { label: string; done: boolean };
export type LkAction = { href: string; label: string; primary?: boolean };

/**
 * Store-operations lock screen, editorial (2026-12-17, canvas RestE 01; user: "추천대로 만들기"): one white box on the
 * gray work area — a 48px icon tile, the title (26px), the reason, 48px actions (only the next step black) and, for
 * owners and managers, a '지금 상태' line saying what is still missing. Styled only in ops-lock.css.
 */
export function LkPage({ title, children, actions, facts, icon = "lock", notice }: {
  title: string; children: ReactNode; actions: LkAction[]; facts?: LkFact[]; icon?: "lock" | "box"; notice?: ReactNode;
}) {
  return <div className="am-lk">
    {notice ? <div className="am-lk-notice">{notice}</div> : null}
    <section className="am-lk-box" aria-label={title}>
      <span className="am-lk-icon" aria-hidden="true">{icon === "box" ? <Package /> : <Lock />}</span>
      <h2 className="am-lk-title">{title}</h2>
      <p className="am-lk-copy">{children}</p>
      <LkActions actions={actions} />
      {facts?.length ? <dl className="am-lk-facts">
        <dt>지금 상태</dt>
        {facts.map(fact => <dd key={fact.label} data-done={fact.done ? "" : undefined}>
          {fact.done ? <Check aria-hidden="true" /> : <i aria-hidden="true" />}{fact.label}<span className="sr-only">{fact.done ? " · 됨" : " · 아직"}</span>
        </dd>)}
      </dl> : null}
    </section>
  </div>;
}

function LkActions({ actions }: { actions: LkAction[] }) {
  return actions.length ? <div className="am-lk-actions">
    {actions.map(action => <Link key={`${action.href}:${action.label}`} href={action.href} className="am-lk-btn" data-primary={action.primary ? "" : undefined}>{action.label}</Link>)}
  </div> : null;
}

export type LkTierOption = { mark: string; name: string; monthlyIncrease: string; highlights: readonly string[]; href: string; recommended?: boolean };

/**
 * 이용 범위 때문에 잠긴 기능, editorial (canvas RestE 02): the title and reason, then the ranges side by side (the
 * recommended one with a 2px black edge, an orange '추천' and the one black button). Staff see no cards.
 */
export function LkTierPage({ title, children, options, footnote, actions = [] }: {
  title: string; children: ReactNode; options: LkTierOption[]; footnote?: ReactNode; actions?: LkAction[];
}) {
  return <div className="am-lk" data-tier="">
    <section className="am-lk-tier" aria-label={title}>
      <span className="am-lk-icon" aria-hidden="true"><Lock /></span>
      <h2 className="am-lk-title">{title}</h2>
      <p className="am-lk-copy">{children}</p>
      {options.length ? <div className="am-lk-ranges" data-count={options.length}>
        {options.map(option => <div key={option.mark} className="am-lk-range" data-recommended={option.recommended ? "" : undefined}>
          <p className="am-lk-range-h"><span>{option.mark} {option.name}</span>{option.recommended ? <em>추천</em> : null}</p>
          <p className="am-lk-range-p">{option.monthlyIncrease}<small>/ 월</small></p>
          <ul>{option.highlights.map(line => <li key={line}><Check aria-hidden="true" />{line}</li>)}</ul>
          <Link href={option.href} className="am-lk-btn" data-primary={option.recommended ? "" : undefined}>{option.mark}{option.mark === "③" ? "으로" : "로"} 올리기</Link>
        </div>)}
      </div> : <LkActions actions={actions} />}
      {footnote ? <p className="am-lk-foot">{footnote}</p> : null}
    </section>
  </div>;
}
