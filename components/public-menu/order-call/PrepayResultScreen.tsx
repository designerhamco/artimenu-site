"use client";
/*
 * 선결제 결과 화면 (2026-12-14, 시안 CustPrepay 11-2 ③ · 11-3). 결제창에서 돌아온 뒤 메뉴판 위에 한 번 보여 준다.
 * paid = 주문 완료, pending = 아직 확인 중, cancelled = 결제는 됐지만 주문을 못 넣어 자동 취소.
 */
import { useEffect, useRef, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";
import { useMenuLocale, useMenuText } from "@/components/menu-templates/shared/MenuLocaleScope";
import { formatMenuMoney } from "@/lib/menu-ui-copy";
import { PREPAY_CANCEL_REASONS, type PrepayReturn } from "@/lib/order-prepay-checkout";
import ui from "./MenuInteractionUI.module.css";

type Shown = Extract<PrepayReturn, { outcome: "paid" | "pending" | "cancelled" }>;

export default function PrepayResultScreen({ result, tableLabel, style, onHistory, onCart, onClose }: {
  result: Shown; tableLabel?: string; style?: CSSProperties;
  onHistory: () => void; onCart: () => void; onClose: () => void;
}) {
  const t = useMenuText();
  const locale = useMenuLocale();
  const money = (value: number) => formatMenuMoney(value, locale);
  const primary = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    primary.current?.focus();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = old; };
  }, []);

  const title = result.outcome === "paid" ? t("주문 {0}번이 접수됐어요", result.orderNumber)
    : result.outcome === "pending" ? t("결제를 확인하고 있어요") : t("주문을 넣지 못해 결제를 취소했어요");
  const rows: Array<[string, string]> = result.outcome === "paid"
    ? [[t("결제 금액"), money(result.amount)], ...(result.method ? [[t("결제 수단"), t(result.method)] as [string, string]] : []), ...(tableLabel ? [[t("테이블"), tableLabel] as [string, string]] : [])]
    : result.outcome === "cancelled" && result.amount > 0 ? [[t("취소 금액"), money(result.amount)], [t("돌아오는 때"), t("카드사에 따라 3~5일")]] : [];

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} style={style} data-prepay-result={result.outcome}
      className={`${ui.typography} fixed inset-0 z-[120] flex flex-col items-center justify-center gap-4 overflow-y-auto bg-white px-8 py-10 text-center text-zinc-950`}>
      {result.outcome === "paid" ? <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#0A8A4A] text-white"><Check className="h-8 w-8" strokeWidth={2.6} aria-hidden="true" /></span>
        : result.outcome === "cancelled" ? <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FDEEEE] text-[28px] font-bold text-[#E00000]" aria-hidden="true">!</span>
        : <span className="h-11 w-11 animate-spin rounded-full border-4 border-zinc-200 border-t-zinc-900 motion-reduce:animate-none" aria-hidden="true" />}
      <h2 className="text-[22px] font-bold tracking-[-0.02em]">{title}</h2>
      <p className="max-w-sm text-sm leading-relaxed text-zinc-600">
        {result.outcome === "paid" ? t("결제가 끝났어요. 메뉴가 준비되면 알려 드릴게요.")
          : result.outcome === "pending" ? t("결제 결과를 확인하는 중이에요. 잠시 뒤 주문내역에서 확인해 주세요.")
          : <>{t(PREPAY_CANCEL_REASONS[result.code] ?? PREPAY_CANCEL_REASONS.ORDER_FAILED)}{result.amount > 0 ? <><br />{t("결제한 {0}은 바로 취소했어요.", money(result.amount))}</> : null}</>}
      </p>
      {rows.length ? <dl className="flex w-full max-w-sm flex-col gap-2 rounded-xl bg-zinc-100 px-4 py-3.5 text-left text-sm">
        {rows.map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-zinc-500">{label}</dt><dd className="font-semibold">{value}</dd></div>)}
      </dl> : null}
      <div className="mt-1.5 flex w-full max-w-sm flex-col gap-2">
        {result.outcome === "cancelled"
          ? <button ref={primary} type="button" className={`${ui.primary} w-full px-5 py-3.5 text-sm`} onClick={onCart}>{t("장바구니 다시 보기")}</button>
          : <>
            <button ref={primary} type="button" className={`${ui.primary} w-full px-5 py-3.5 text-sm`} onClick={onHistory}>{t("주문내역 보기")}</button>
            <button type="button" className={`${ui.secondary} w-full px-5 py-3.5 text-sm`} onClick={onClose}>{t("메뉴판으로")}</button>
          </>}
      </div>
    </div>,
    document.body,
  );
}
