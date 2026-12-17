"use client";

import { useEffect } from "react";
import { AmField, AmSelect } from "@/components/renewal";
import { CARD_INSTALLMENT_MIN_AMOUNT, CARD_INSTALLMENT_MONTHS, type NativeCardTerminalInfo } from "@/lib/native-app";

/** Whether 할부 can be offered: the app passes months to the payment app (0.3.1+) and the amount is 50,000원 or more. */
export function canChooseCardInstallment(terminal: NativeCardTerminalInfo | null, amount: number) {
  return Boolean(terminal?.installment) && amount >= CARD_INSTALLMENT_MIN_AMOUNT;
}

/**
 * 할부 (2026-12-17, user: "할부 선택 진행해줘"): 일시불 or 2–12개월 for a card payment through the payment app. Shown only
 * when `canChooseCardInstallment`; when it stops applying (amount under 50,000원, 현금 picked) the value goes back to
 * 일시불, so a hidden choice is never sent.
 */
export function CardInstallmentSelect({ id, value, onChange, show, disabled, variant = "dialog" }: {
  id: string;
  value: number;
  onChange: (months: number) => void;
  show: boolean;
  disabled?: boolean;
  /** "pos": the 직접 주문 받기 cart field look. */
  variant?: "dialog" | "pos";
}) {
  useEffect(() => { if (!show && value !== 0) onChange(0); }, [show, value, onChange]);
  if (!show) return null;
  const options = <>
    <option value={0}>일시불</option>
    {CARD_INSTALLMENT_MONTHS.map(months => <option key={months} value={months}>{months}개월</option>)}
  </>;
  if (variant === "pos") return <label className="am-pps-field">
    <span>할부</span>
    <select id={id} className="am-input" value={value} disabled={disabled} onChange={event => onChange(Number(event.target.value))}>{options}</select>
  </label>;
  return <AmField htmlFor={id} label="할부">
    <AmSelect id={id} value={value} disabled={disabled} onChange={event => onChange(Number(event.target.value))}>{options}</AmSelect>
  </AmField>;
}

export function cardInstallmentLabel(months: number) {
  return months ? `할부 ${months}개월` : "일시불";
}
