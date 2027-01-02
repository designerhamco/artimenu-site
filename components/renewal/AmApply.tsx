import "./renewal.css";
import "./apply.css";

import Image from "next/image";
import type { ReactNode } from "react";

import { ChevronDown } from "@/app/components/ui/site-arrow";
import { AlertCircle, Check, CheckCircle2, Info, Lock, Minus } from "@/app/components/ui/site-icon";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

/*
 * Purchase page (2026-12-04, Apply / ApplyMobile canvas). The visitor arrives with a template already chosen, so the
 * page shows that template once and asks only for ① 메뉴판 정보 and ② 구매자 정보. The order summary stays in view on
 * PC; below 1024px everything stacks and the start action moves to a fixed bottom bar.
 * Only the look lives here: values, validation, verification and payment come from ApplyOrderForm.
 */

export function AmApplyPage({ title, lead, main, aside }: { title: string; lead: string; main: ReactNode; aside: ReactNode }) {
  return (
    <div className="am am-apply">
      <div className="am-apply-top"><h1>{title}</h1><p>{lead}</p></div>
      <div className="am-apply-grid">
        <div className="am-apply-main">{main}</div>
        <aside className="am-apply-aside" aria-label="주문 요약 및 시작">{aside}</aside>
      </div>
    </div>
  );
}

export function AmApplyPicked({ image, name, meta, priceLabel, price, regularPrice }: { image: string; name: string; meta: string; priceLabel?: string; price?: string; regularPrice?: string }) {
  return (
    <section className="am-apply-picked" aria-label="선택한 템플릿">
      <div className="am-apply-picked-media"><Image src={image} alt="" fill sizes="168px" /></div>
      <div className="am-apply-picked-copy"><span>선택한 템플릿</span><b>{name}</b><p>{meta}</p></div>
      {price ? <div className="am-apply-picked-price">{priceLabel ? <span>{priceLabel}</span> : null}<strong>월 {price}</strong>{regularPrice ? <del>{regularPrice}</del> : null}</div> : null}
    </section>
  );
}

export function AmApplyStep({ number, title, titleId, note, children }: { number: number; title: string; titleId: string; note?: string; children: ReactNode }) {
  return (
    <section className="am-apply-step" aria-labelledby={titleId}>
      <div className="am-apply-step-head"><i aria-hidden="true">{number}</i><h2 id={titleId}>{title}</h2><span>{note ?? <><b aria-hidden="true">*</b> 필수 입력</>}</span></div>
      {children}
    </section>
  );
}

export type AmApplyTierOption<K extends string> = {
  key: K;
  mark: string;
  name: string;
  description: string;
  price: string;
  regularPrice?: string;
  priceNote?: string;
  items: readonly { text: string; kind: "yes" | "plus" | "no" }[];
};

/** ① 이용 범위 (2026-12-10, PlanApply). Three cards side by side; below 768px one row each, with the list only under the chosen row. */
export function AmApplyTiers<K extends string>({ name, value, options, onChange, note }: { name: string; value: K; options: readonly AmApplyTierOption<K>[]; onChange: (key: K) => void; note: ReactNode }) {
  return (
    <>
      <div className="am-apply-tiers" role="radiogroup" aria-label="이용 범위">
        {options.map((option) => {
          const on = option.key === value;
          return (
            <label key={option.key} className="am-apply-tier" data-on={on || undefined}>
              <input type="radio" data-early="serviceTier" name={name} value={option.key} checked={on} onChange={() => onChange(option.key)} />
              {on ? <span className="am-apply-tier-mark" aria-hidden="true"><Check /></span> : null}
              <span className="am-apply-tier-head">
                <span className="am-apply-tier-radio" aria-hidden="true" />
                <span className="am-apply-tier-copy">
                  <span className="am-apply-tier-lv">{option.mark}</span>
                  <b>{option.name}</b>
                  <span className="am-apply-tier-desc">{option.description}</span>
                </span>
                <span className="am-apply-tier-price">
                  <strong>{option.price}<small>원<span className="am-apply-tier-per"> / 월</span></small></strong>
                  {option.regularPrice ? <span><del>정가 {option.regularPrice}원</del>{option.priceNote ? <em>{option.priceNote}</em> : null}</span> : null}
                </span>
              </span>
              <ul className="am-apply-tier-items">
                {option.items.map((item) => (
                  <li key={item.text} data-kind={item.kind}>{item.kind === "no" ? <Minus aria-hidden="true" /> : <Check aria-hidden="true" />}<span>{item.kind === "no" ? <span className="sr-only">없음: </span> : null}{item.text}</span></li>
                ))}
              </ul>
            </label>
          );
        })}
      </div>
      <p className="am-apply-tier-note"><Info aria-hidden="true" /><span>{note}</span></p>
    </>
  );
}

export function AmApplyFields({ children }: { children: ReactNode }) {
  return <div className="am-apply-fields">{children}</div>;
}

export function AmApplySub({ title, chip }: { title: string; chip?: string }) {
  return <h3 className="am-apply-sub">{title}{chip ? <span>{chip}</span> : null}</h3>;
}

export type AmApplyHint = { tone?: "ok" | "warn" | "error" | "busy"; text: ReactNode };

function HintIcon({ tone }: { tone: AmApplyHint["tone"] }) {
  if (tone === "ok") return <Check aria-hidden="true" />;
  if (tone === "warn") return <Info aria-hidden="true" />;
  if (tone === "error") return <AlertCircle aria-hidden="true" />;
  if (tone === "busy") return <LoadingSpinner className="h-4 w-4" />;
  return null;
}

/** Label (+ red * or a "선택" mark), the control, then any number of hint lines. */
export function AmApplyField({ label, htmlFor, required = false, wide = false, hints, children }: { label: string; htmlFor?: string; required?: boolean; wide?: boolean; hints?: readonly (AmApplyHint | null | undefined | false)[]; children: ReactNode }) {
  const text = <>{label}{required ? <b aria-hidden="true">*</b> : <i>선택</i>}</>;
  return (
    <div className="am-apply-field" data-wide={wide ? "" : undefined}>
      {htmlFor ? <label className="am-apply-label" htmlFor={htmlFor}>{text}</label> : <span className="am-apply-label">{text}</span>}
      {children}
      {hints?.map((hint, index) => hint ? <p key={index} className="am-apply-hint" data-tone={hint.tone === "busy" ? undefined : hint.tone} role={hint.tone === "error" ? "alert" : undefined}><HintIcon tone={hint.tone} /><span>{hint.text}</span></p> : null)}
    </div>
  );
}

/** Business verification: a tinted box with the one black button; green once verified. */
export function AmApplyVerify({ state, title, message, action }: { state: "idle" | "checking" | "verified" | "failed"; title: string; message: ReactNode; action: ReactNode }) {
  return (
    <div className="am-apply-verify" data-state={state}>
      <div className="am-apply-verify-copy">
        {state === "verified" ? <CheckCircle2 aria-hidden="true" /> : state === "failed" ? <AlertCircle aria-hidden="true" /> : null}
        <div role="status"><b>{title}{state === "verified" ? null : <b aria-hidden="true"> *</b>}</b><span>{message}</span></div>
      </div>
      {action}
    </div>
  );
}

export function AmApplyFold({ title, children }: { title: string; children: ReactNode }) {
  return <details className="am-apply-fold"><summary>{title}<ChevronDown aria-hidden="true" /></summary><div>{children}</div></details>;
}

export function AmApplySummary({ children }: { children: ReactNode }) {
  return <section className="am-apply-sum" aria-labelledby="am-apply-sum-title"><h2 id="am-apply-sum-title">주문 요약</h2>{children}</section>;
}

export function AmApplyPick({ image, name, meta }: { image: string; name: string; meta: string }) {
  return <div className="am-apply-pick"><div><Image src={image} alt="" fill sizes="84px" /></div><div><b>{name}</b><span>{meta}</span></div></div>;
}

export function AmApplyRows({ rows }: { rows: readonly ({ label: string; value: ReactNode; tone?: "save" | "strong" } | null | false)[] }) {
  return <dl className="am-apply-rows">{rows.map(row => row ? <div key={row.label}><dt>{row.label}</dt><dd data-tone={row.tone}>{row.value}</dd></div> : null)}</dl>;
}

export function AmApplyToday({ label, amount }: { label: string; amount: string }) {
  return <p className="am-apply-today"><span>{label}</span><strong>{amount}</strong></p>;
}

export function AmApplyTrial({ title, children }: { title: string; children: ReactNode }) {
  return <p className="am-apply-trial"><CheckCircle2 aria-hidden="true" /><span><b>{title}</b>{children}</span></p>;
}

/** Splits a leading "[필수]" / "[선택]" off a consent sentence so it can be shown as a quiet mark. */
function consentParts(label: string) {
  const match = /^\[(필수|선택)\]\s*/.exec(label);
  return match ? { mark: match[1], text: label.slice(match[0].length) } : { mark: null, text: label };
}

export function AmApplyAgreements<K extends string>({ allChecked, onToggleAll, items, onToggle, onOpen }: { allChecked: boolean; onToggleAll: (checked: boolean) => void; items: readonly { key: K; label: string; checked: boolean }[]; onToggle: (key: K) => void; onOpen: (key: K) => void }) {
  return (
    <div className="am-apply-agree" role="group" aria-label="약관 동의">
      <div className="am-apply-check" data-all=""><label><input type="checkbox" data-early="all" checked={allChecked} onChange={event => onToggleAll(event.target.checked)} /><span>전체 동의</span></label></div>
      {items.map(item => {
        const { mark, text } = consentParts(item.label);
        return (
          <div key={item.key} className="am-apply-check">
            <label><input type="checkbox" data-early={item.key} checked={item.checked} onChange={() => onToggle(item.key)} /><span>{mark ? <em>{mark}</em> : null}{text}</span></label>
            <button type="button" onClick={() => onOpen(item.key)} aria-label={`${text} 자세히 보기`}>보기</button>
          </div>
        );
      })}
    </div>
  );
}

export function AmApplyCta({ children, note }: { children: ReactNode; note?: string }) {
  return <div className="am-apply-cta">{children}{note ? <p className="am-apply-safe"><Lock aria-hidden="true" />{note}</p> : null}</div>;
}

/** Below 1024px: today's amount and the start action, fixed to the bottom. `AmApplyBarSpace` after the footer keeps it clear. */
export function AmApplyBar({ caption, amount, children }: { caption: string; amount: string; children: ReactNode }) {
  return <div className="am am-apply-bar" role="group" aria-label="결제 시작"><p>{caption}<b>{amount}</b></p>{children}</div>;
}

export function AmApplyBarSpace() {
  return <div className="am-apply-bar-space" aria-hidden="true" />;
}
