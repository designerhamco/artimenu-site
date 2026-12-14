"use client";
import { useEffect, useRef, useState, useTransition, type CSSProperties } from "react";
import { AmNotice, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { useStepUp } from "@/components/renewal/AmStepUp";
import { AmTermsList } from "@/components/renewal/AmTerms";
import { AmBalance, AmKv, AmOption, AmPill, AmPoints, AmSectionTitle, AmStat } from "@/components/renewal/account";
import * as PortOne from "@portone/browser-sdk/v2";
import { ContentPanel } from "@/app/components/ui/content-panel";
import { Button } from "@/app/components/ui/button";
import { FieldMessage } from "@/app/components/ui/field-message";
import { Checkbox } from "@/app/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/app/components/ui/dialog";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/app/components/ui/table";
import InfoTooltip from "@/components/ui/InfoTooltip";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import { ChevronLeft, ChevronRight, RefreshCw } from "@/app/components/ui/site-arrow";
import { AmOpsCard } from "@/components/renewal/AmOps";
import { formatKoreanDateTime, formatKoreanShortDateTime } from "@/lib/korean-date-time";
import { ALIMTALK_TOPUP_AMOUNTS, ALIMTALK_ENTRY_LABELS, ALIMTALK_REFUND_LABELS, type AlimtalkWalletAction, type AlimtalkWalletInput, type AlimtalkWalletView } from "@/lib/alimtalk-wallet";
import { ALIMTALK_BILLING_TERMS_VERSION, ALIMTALK_BILLING_TERMS, ALIMTALK_BILLING_TERMS_TITLE } from "@/lib/alimtalk-billing-policy";

const won = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;
export default function AlimtalkWalletSettings({ initial, action, menuId,allowCheckout=true, appearance, foldHistory = false, compact = false }: { initial: AlimtalkWalletView; action?: AlimtalkWalletAction; menuId: string;allowCheckout?:boolean; /** 마이페이지 구독/결제 (2026-12-04 renewal). Same state and actions, renewal markup. */ appearance?: "renewal"; /** Store-operations settings: 충전·이용 내역 starts folded (2026-12-14). */ foldHistory?: boolean; /** Store-operations settings: the canvas 충전금 box, one row of amount · count · 미사용 잔액 환불 · 충전하기 (2026-12-14). */ compact?: boolean }) {
  const [wallet, setWallet] = useState(initial), [busy, start] = useTransition();
  const [amount, setAmount] = useState<number>(10000), [error, setError] = useState<string>();
  const [notice, setNotice] = useState<{ text: string; event: number }>();
  const [checkoutOpen,setCheckoutOpen] = useState(false), [agreed,setAgreed] = useState(false), [guideOpen,setGuideOpen] = useState(false);
  const [refundQuote,setRefundQuote] = useState<{id:string;amount:number}>();
  // 충전·이용 내역 10건씩 (2026-12-14, user: "길어지면 페이지네이션").
  const [historyPage, setHistoryPage] = useState(1);
  const activeRefund = wallet.refunds?.find(row=>["requested","processing","review"].includes(row.state));
  const returnedPayment = useRef(false), pendingCheckout = useRef(false);
  const stepUp = useStepUp();
  // 보안 3단계 (2026-12-10): 잔액 환불 신청 전 본인 확인. 서버도 같은 확인을 다시 본다.
  async function requestRefund() {
    if (!refundQuote) return;
    const quote = refundQuote;
    if (!(await stepUp.ensure("알림톡 잔액 환불 신청"))) return;
    perform({intent:"refund-request",requestId:quote.id,amount:quote.amount,termsVersion:ALIMTALK_BILLING_TERMS_VERSION});
  }
  async function run(input: AlimtalkWalletInput) {
    if (!action) return;
    setError(undefined);
    const result = await action(input);
    if (result.error) { setError(result.error); return; }
    if (result.wallet) setWallet(result.wallet);
    if (input.intent==="topup" && result.wallet) {setCheckoutOpen(false);setAgreed(false);}
    if (result.notice) setNotice({ text: result.notice, event: Date.now() });
    if (input.intent==="refund-request" || input.intent==="refund-cancel") setRefundQuote(undefined);
    if (!result.checkout) return;
    setCheckoutOpen(false); setAgreed(false);
    const c = result.checkout;
    // Persist the intent before opening the external payment UI; interruptions
    // recover through the result button or the provider webhook.
    setWallet(current => ({ ...current, pendingTopups: [{ paymentId: c.paymentId, amount: c.amount, createdAt: new Date().toISOString() }, ...current.pendingTopups].slice(0, 5) }));
    const redirect = new URL(`/mypage/menus/${menuId}/orders/settings`, window.location.origin);
    redirect.searchParams.set("tab", "ready"); redirect.searchParams.set("alimtalkPaymentId", c.paymentId);
    const payment = await PortOne.requestPayment({
      storeId: c.storeId, channelKey: c.channelKey, paymentId: c.paymentId,
      orderName: `아티메뉴 알림톡 ${won(c.amount)} 충전`, totalAmount: c.amount,
      currency: "KRW", payMethod: "CARD", customer: { customerId: c.ownerId },
      customData: { purpose: "alimtalk_topup", owner_id: c.ownerId, menu_site_id: menuId },
      redirectUrl: redirect.toString(), noticeUrls: [new URL("/api/alimtalk/wallet/webhook", window.location.origin).toString()],
    } as unknown as Parameters<typeof PortOne.requestPayment>[0]);
    if (payment?.code) { setError(payment.message ?? "결제가 취소되었거나 실패했어요."); return; }
    await run({ intent: "complete", paymentId: c.paymentId });
  }
  function perform(input: AlimtalkWalletInput) {
    if (busy || pendingCheckout.current || !action) return;
    pendingCheckout.current = true;
    start(async () => {
      try { await run(input); }
      catch { setError("처리를 마치지 못했어요. 결제를 반복하지 말고 결제 결과를 확인해 주세요."); }
      finally { pendingCheckout.current = false; }
    });
  }
  useEffect(() => {
    if (returnedPayment.current || !action) return;
    const paymentId = new URL(window.location.href).searchParams.get("alimtalkPaymentId");
    if (!paymentId) return;
    returnedPayment.current = true;
    perform({ intent: "complete", paymentId });
  });
  if (appearance === "renewal") {
    const refundDisabled = busy || !action || wallet.frozen || wallet.reserved>0 || wallet.balance<=0 || Boolean(activeRefund);
    const entryAmount = (entry: AlimtalkWalletView["entries"][number]) => `${entry.kind === "topup" ? "+" : entry.kind === "charge" || entry.kind === "refund" ? "−" : ""}${won(entry.amount)}${entry.kind === "hold" || entry.kind === "refund_hold" ? " 보류" : entry.kind === "release" || entry.kind === "refund_release" ? " 반환" : ""}`;
    return <>
      {stepUp.dialog}
      <ActionFeedbackToast message={notice?.text} eventKey={notice?.event} />
      {compact ? (() => {
        const available = wallet.balance - wallet.reserved, empty = available <= 0;
        const count = wallet.unitPrice ? Math.max(0, Math.floor(available / wallet.unitPrice)) : 0;
        return <div className="am-ops-walletcard" data-wallet-empty={empty ? "" : undefined}><AmOpsCard flush title="충전금"
          help={<InfoTooltip label="알림톡 요금과 잔액 안내"><p>이 계정에서 관리하는 모든 메뉴판이 함께 쓰는 잔액이에요. 성공한 발송만 빠지고, 다시 보내도 성공하면 1건으로 세요.</p><p>발송 결과 확인·환불 처리 중인 금액은 쓸 수 있는 잔액에서 먼저 빼 둬요. 발송 실패나 환불 신청 취소가 확인되면 다시 쓸 수 있어요. 충전금은 따로 사라지지 않아요.</p><p>미사용 잔액은 수수료 없이 원래 결제수단으로 환불 신청할 수 있어요. 결과 확인 중인 발송이 있거나 이미 환불 신청 중이면 새로 신청할 수 없어요.</p></InfoTooltip>}
          tools={<><button type="button" className="am-text-link" aria-haspopup="dialog" onClick={()=>setGuideOpen(true)}>충전·환불 안내</button>
            <button type="button" className={amButtonClass({ size: "icon" })} disabled={busy || !action} aria-label="충전금 새로고침" title="새로고침" onClick={() => perform({ intent: "refresh" })}><RefreshCw aria-hidden="true" /></button></>}>
          <div className="am-ops-srow am-ops-wallet">
            <div className="am-ops-wl"><b className="am-num">{available.toLocaleString("ko-KR")}원</b>
              <span>{wallet.unitPrice === null ? "요금 설정 전" : `1건 ${won(wallet.unitPrice)} · ${empty ? "보낼 수 있는 건 0건" : `약 ${count.toLocaleString("ko-KR")}건`}`}{wallet.reserved > 0 ? ` · 확인 중 ${won(wallet.reserved)}` : ""}</span></div>
            {!empty && <button type="button" className={amButtonClass({ size: "sm" })} disabled={refundDisabled} onClick={()=>{setError(undefined);setRefundQuote({id:crypto.randomUUID(),amount:wallet.balance});}}>미사용 잔액 환불</button>}
            {allowCheckout && <button type="button" className={amButtonClass({ variant: "primary", size: "sm" })} disabled={busy || !action || !wallet.checkoutEnabled} onClick={() => {setError(undefined);setAgreed(false);setCheckoutOpen(true);}}>충전하기</button>}
          </div>
          {wallet.frozen && <div className="am-ops-srow-note"><AmNotice tone="error" role="alert">취소된 충전 결제 확인이 필요해 잔액 사용을 멈췄어요. 고객지원에 문의해 주세요.</AmNotice></div>}
          {allowCheckout && !wallet.checkoutEnabled && <div className="am-ops-srow-note"><AmNotice tone="info">{wallet.message ?? "충전 결제와 요금 안내를 검수하고 있어요. 실제 카드 결제는 아직 열리지 않았어요."}</AmNotice></div>}
          {error && !checkoutOpen && !refundQuote && <div className="am-ops-srow-note"><AmNotice tone="error" role="alert">{error}</AmNotice></div>}
        </AmOpsCard></div>;
      })() : <section className="am-card" aria-label="알림톡 잔액" data-wallet-empty={wallet.balance - wallet.reserved <= 0 ? "" : undefined}>
        <div className="am-row-between">
          <AmBalance
            label={<>사용 가능 잔액<InfoTooltip label="알림톡 요금과 잔액 안내"><p>이 계정에서 관리하는 모든 메뉴판이 함께 사용하는 잔액이에요. 성공한 발송만 차감하며, 재발송도 성공하면 1건으로 계산해요.</p><p>발송 결과 확인·환불 처리 중인 금액은 사용 가능 잔액에서 먼저 제외해요. 발송 실패나 환불 신청 취소가 확인되면 다시 사용할 수 있어요. 충전금은 별도 소멸 없이 유지돼요.</p></InfoTooltip></>}
            value={(wallet.balance - wallet.reserved).toLocaleString("ko-KR")}
            unit="원"
          />
          <div className="am-row-actions">
            <button type="button" className={amButtonClass()} disabled={busy || !action} onClick={() => perform({ intent: "refresh" })}>새로고침</button>
            {allowCheckout && <button type="button" className={amButtonClass({ variant: "primary" })} disabled={busy || !action || !wallet.checkoutEnabled} onClick={() => {setError(undefined);setAgreed(false);setCheckoutOpen(true);}}>충전하기</button>}
          </div>
        </div>
        <div className="am-stats">
          <AmStat label="보류 금액" value={wallet.reserved.toLocaleString("ko-KR")} unit="원" />
          <AmStat label="전체 잔액" value={wallet.balance.toLocaleString("ko-KR")} unit="원" />
          <AmStat label="성공 1건 · 부가세 포함" value={wallet.unitPrice === null ? "요금 설정 전" : wallet.unitPrice.toLocaleString("ko-KR")} unit={wallet.unitPrice === null ? undefined : "원"} />
        </div>
        {wallet.frozen && <AmNotice tone="error" role="alert">취소된 충전 결제 확인이 필요해 잔액 사용을 중지했어요. 고객지원에 문의해 주세요.</AmNotice>}
        {allowCheckout && !wallet.checkoutEnabled && <AmNotice tone="info">{wallet.message ?? "충전 결제와 요금 안내를 검수하고 있어요. 실제 카드 결제는 아직 열리지 않았어요."}</AmNotice>}
        {error && !checkoutOpen && !refundQuote && <AmNotice tone="error" role="alert">{error}</AmNotice>}
        <div className="am-row-between">
          <span className="am-inline">
            <button type="button" className="am-text-link" disabled={refundDisabled} onClick={()=>{setError(undefined);setRefundQuote({id:crypto.randomUUID(),amount:wallet.balance});}}>잔액 환불 신청</button>
            <InfoTooltip label="충전금 환불 안내"><p>미사용 유상 잔액 전체를 수수료 없이 원래 결제수단으로 환불 신청할 수 있어요. 결과 확인 중인 발송은 먼저 정산해야 하며, 진행 중인 환불 신청이나 결제 확인 문제가 있으면 새 신청을 받지 않아요.</p></InfoTooltip>
          </span>
          <button type="button" className="am-text-link" data-tone="muted" aria-haspopup="dialog" onClick={()=>setGuideOpen(true)}>충전·환불 안내</button>
        </div>
      </section>}

      {((wallet.refunds?.length??0)>0 || wallet.pendingTopups.length>0) && <section className="am-card" aria-label="처리 중인 내역">
        {(wallet.refunds?.length??0)>0 && <div className="am-group">
          <AmSectionTitle>환불 신청 내역</AmSectionTitle>
          {wallet.refunds!.map(refund=><div key={refund.id} className="am-line">
            <AmPill tone={refund.state==="requested"||refund.state==="processing"||refund.state==="review"?"warning":"neutral"}>{ALIMTALK_REFUND_LABELS[refund.state]}</AmPill>
            <b className="am-num">{won(refund.amount)}</b>
            <span className="am-date">{formatKoreanShortDateTime(refund.createdAt)}{refund.refundedAmount>0?` · 환불 확인 ${won(refund.refundedAmount)}`:""}</span>
            {refund.state==="requested" && <button type="button" className={`${amButtonClass({ size: "sm" })} am-push`} disabled={busy || !action} onClick={()=>perform({intent:"refund-cancel",requestId:refund.id})}>신청 취소</button>}
          </div>)}
        </div>}
        {wallet.pendingTopups.length > 0 && <div className="am-group">
          <AmSectionTitle>결제 결과 확인</AmSectionTitle>
          {wallet.pendingTopups.map(topup => <div key={topup.paymentId} className="am-line">
            <b className="am-num">{won(topup.amount)}</b>
            <span className="am-date">{formatKoreanShortDateTime(topup.createdAt)}</span>
            <button type="button" className={`${amButtonClass({ size: "sm" })} am-push`} disabled={busy || !action} onClick={() => perform({ intent: "complete", paymentId: topup.paymentId })}>결제 결과 확인</button>
          </div>)}
        </div>}
      </section>}

      {(() => {
        const perPage = 10, pages = Math.max(1, Math.ceil(wallet.entries.length / perPage)), page = Math.min(historyPage, pages);
        const pageEntries = wallet.entries.slice((page - 1) * perPage, page * perPage);
        const list = <>
        {wallet.entries.length === 0 ? <div className="am-blank"><b>충전·이용 내역이 없어요</b></div> : <div className="am-rows" style={{ "--am-rows-columns": "210px minmax(0, 1.4fr) 110px 130px 130px" } as CSSProperties}>
          <div className="am-rows-head" aria-hidden="true"><span>일시</span><span>매장 · 주문</span><span>구분</span><span data-align="end">금액</span><span data-align="end">사용 가능 잔액</span></div>
          {pageEntries.map(entry => <div key={entry.id} className="am-rows-item">
            <span className="am-date" data-cell="wide">{formatKoreanShortDateTime(entry.createdAt)}</span>
            <span data-cell="wide">{entry.menuName}{entry.orderNumber !== null ? ` · #${entry.orderNumber}` : ""}</span>
            <span>{ALIMTALK_ENTRY_LABELS[entry.kind]}</span>
            <span className={`am-num ${entry.kind === "topup" ? "am-plus" : "am-minus"}`} data-align="end">{entryAmount(entry)}</span>
            <span className="am-num" data-align="end" data-cell="wide" data-label="사용 가능 잔액">{won(entry.balance - entry.reserved)}</span>
          </div>)}
        </div>}
        {pages > 1 ? <nav className="am-pager" aria-label="충전·이용 내역 페이지">
          <button type="button" className={amButtonClass({ size: "icon" })} disabled={page <= 1} aria-label="이전 페이지" onClick={() => setHistoryPage(page - 1)}><ChevronLeft aria-hidden="true" /></button>
          <span className="am-num">{page} / {pages}</span>
          <button type="button" className={amButtonClass({ size: "icon" })} disabled={page >= pages} aria-label="다음 페이지" onClick={() => setHistoryPage(page + 1)}><ChevronRight aria-hidden="true" /></button>
        </nav> : null}
        </>;
        const count = <span className="am-count">모든 메뉴판 함께 · 최근 50건</span>;
        return foldHistory ? <details className="am-ops-fold" aria-label="알림톡 충전 및 이용 내역">
          <summary><b>충전·이용 내역</b>{count}</summary>
          <div className="am-card" data-flush="">{list}</div>
        </details> : <section className="am-card" data-flush="" aria-label="알림톡 충전 및 이용 내역">
          <div className="am-row-between am-card-bar"><AmSectionTitle>충전·이용 내역</AmSectionTitle>{count}</div>
          {list}
        </section>;
      })()}

      <AmDialog open={checkoutOpen} onOpenChange={setCheckoutOpen} busy={busy} title="알림톡 충전" subtitle="이 계정의 모든 메뉴판에서 함께 사용하는 잔액이에요."
        footer={<><button type="button" className={amButtonClass()} disabled={busy} onClick={()=>setCheckoutOpen(false)}>취소</button>
          <button type="button" className={amButtonClass({ variant: "primary" })} disabled={busy || !agreed || wallet.unitPrice===null || !wallet.checkoutEnabled} onClick={()=>perform({intent:"topup",amount,termsVersion:ALIMTALK_BILLING_TERMS_VERSION,unitPrice:wallet.unitPrice!})}>{won(amount)} 결제하기</button></>}>
        <div className="am-options" role="group" aria-label="충전 금액">
          {ALIMTALK_TOPUP_AMOUNTS.map(value => <AmOption key={value} selected={amount===value} disabled={busy} onSelect={()=>setAmount(value)} title="충전 금액" price={won(value)}
            description={wallet.unitPrice ? `약 ${Math.floor(value / wallet.unitPrice).toLocaleString("ko-KR")}건 발송` : undefined} />)}
        </div>
        <AmKv rows={[{ label: "발송 성공 1건 · 부가세 포함", value: wallet.unitPrice===null?"요금 확인 필요":won(wallet.unitPrice) }]} total={{ label: "충전·결제 금액", value: won(amount) }} />
        <AmPoints>{ALIMTALK_BILLING_TERMS.slice(1).map(text=><li key={text}>{text}</li>)}</AmPoints>
        <label className="am-agree"><input type="checkbox" checked={agreed} disabled={busy} onChange={event=>setAgreed(event.target.checked)} /><span>요금과 충전·환불 조건을 확인했어요.</span></label>
        {error && <AmNotice tone="error" role="alert">{error}</AmNotice>}
      </AmDialog>
      <AmDialog open={guideOpen} onOpenChange={setGuideOpen} size="lg" title={ALIMTALK_BILLING_TERMS_TITLE} subtitle={`2026년 11월 25일 기준 · ${ALIMTALK_BILLING_TERMS.length}개 항목`}
        footer={<><a href="/mypage/inquiries" className={amButtonClass()}>고객지원 문의</a>
          <button type="button" className={amButtonClass({ variant: "primary" })} onClick={()=>setGuideOpen(false)}>확인</button></>}>
        <AmTermsList items={ALIMTALK_BILLING_TERMS} />
      </AmDialog>
      <AmDialog open={Boolean(refundQuote)} onOpenChange={open=>{if(!open)setRefundQuote(undefined);}} busy={busy} size="sm" title="미사용 잔액 환불 신청" subtitle="이 계정의 모든 메뉴판에서 함께 쓰는 미사용 잔액 전체를 환불 신청해요."
        footer={<><button type="button" className={amButtonClass()} disabled={busy} onClick={()=>setRefundQuote(undefined)}>돌아가기</button>
          <button type="button" className={amButtonClass({ variant: "primary" })} disabled={busy || !refundQuote} onClick={()=>void requestRefund()}>환불 신청</button></>}>
        <AmKv rows={[{ label: "신청 잔액", value: won(refundQuote?.amount??0) }, { label: "환불 수수료", value: "0원" }]} total={{ label: "환불 예정 금액", value: won(refundQuote?.amount??0) }} />
        <AmNotice tone="info">신청 금액은 처리 중 사용할 수 없어요. 원래 결제수단으로 환불하며, 관리자가 처리를 시작하기 전까지 신청을 취소할 수 있어요.</AmNotice>
        {error && <AmNotice tone="error" role="alert">{error}</AmNotice>}
      </AmDialog>
    </>;
  }
  return <ContentPanel aria-label="알림톡 잔액과 이용 내역">
    {stepUp.dialog}
    <ActionFeedbackToast message={notice?.text} eventKey={notice?.event} />
    <div className="site-content-heading-row">
      <div className="site-action-row" data-wrap="nowrap"><h3 className="type-content-title">알림톡 잔액</h3>
        <InfoTooltip label="알림톡 요금과 잔액 안내"><p>이 계정에서 관리하는 모든 메뉴판이 함께 사용하는 잔액이에요. 성공한 발송만 차감하며, 재발송도 성공하면 1건으로 계산해요.</p><p>발송 결과 확인·환불 처리 중인 금액은 사용 가능 잔액에서 먼저 제외해요. 발송 실패나 환불 신청 취소가 확인되면 다시 사용할 수 있어요. 충전금은 별도 소멸 없이 유지돼요.</p></InfoTooltip>
      </div>
      <Button type="button" variant="outline" size="compact" disabled={busy || !action} onClick={() => perform({ intent: "refresh" })}>새로고침</Button>
    </div>
    <dl className="site-field-grid" data-columns="4">
      <div className="site-stack-copy"><dt className="type-label site-copy-muted">사용 가능 잔액</dt><dd className="type-content-title">{won(wallet.balance - wallet.reserved)}</dd></div>
      <div className="site-stack-copy"><dt className="type-label site-copy-muted">보류 금액</dt><dd className="type-item-title">{won(wallet.reserved)}</dd></div>
      <div className="site-stack-copy"><dt className="type-label site-copy-muted">전체 잔액</dt><dd className="type-item-title">{won(wallet.balance)}</dd></div>
      <div className="site-stack-copy"><dt className="type-label site-copy-muted">성공 1건 · 부가세 포함</dt><dd className="type-item-title">{wallet.unitPrice === null ? "요금 설정 전" : won(wallet.unitPrice)}</dd></div>
    </dl>
    {wallet.frozen && <FieldMessage role="alert">취소된 충전 결제 확인이 필요해 잔액 사용을 중지했어요. 고객지원에 문의해 주세요.</FieldMessage>}
    <div className="site-field-stack">
      {allowCheckout && <>
      <label htmlFor={`alimtalk-topup-${menuId}`} className="type-label">충전 금액</label>
      <div className="site-form-row" data-alignment="center">
        <select id={`alimtalk-topup-${menuId}`} className="site-field" value={amount} disabled={busy} onChange={event => setAmount(Number(event.target.value))}>
          {ALIMTALK_TOPUP_AMOUNTS.map(value => <option key={value} value={value}>{won(value)}</option>)}
        </select>
        <Button type="button" disabled={busy || !action || !wallet.checkoutEnabled} onClick={() => {setError(undefined);setAgreed(false);setCheckoutOpen(true);}}>충전하기</Button>
        {!wallet.checkoutEnabled && <InfoTooltip label="충전 준비 상태"><p>{wallet.message ?? "충전 결제와 요금 안내를 검수하고 있어요. 실제 카드 결제는 아직 열리지 않았어요."}</p></InfoTooltip>}
      </div>
      </>}
      <div className="site-action-row"><Button type="button" variant="outline" size="compact" disabled={busy || !action || wallet.frozen || wallet.reserved>0 || wallet.balance<=0 || Boolean(activeRefund)}
        onClick={()=>{setError(undefined);setRefundQuote({id:crypto.randomUUID(),amount:wallet.balance});}}>잔액 환불 신청</Button>
        <InfoTooltip label="충전금 환불 안내"><p>미사용 유상 잔액 전체를 수수료 없이 원래 결제수단으로 환불 신청할 수 있어요. 결과 확인 중인 발송은 먼저 정산해야 하며, 진행 중인 환불 신청이나 결제 확인 문제가 있으면 새 신청을 받지 않아요.</p></InfoTooltip>
        <a href="/policies/alimtalk" className="site-button site-button-link" target="_blank" rel="noopener noreferrer">충전·환불 안내<span className="sr-only"> (새 창)</span></a>
      </div>
    </div>
    {error && !checkoutOpen && !refundQuote && <FieldMessage role="alert">{error}</FieldMessage>}
    {(wallet.refunds?.length??0)>0 && <div className="site-stack-block site-content-divider">
      <h4 className="type-item-title">환불 신청 내역</h4>
      {wallet.refunds!.map(refund=><div key={refund.id} className="site-content-heading-row">
        <div className="site-stack-copy"><p className="type-body-sm">{ALIMTALK_REFUND_LABELS[refund.state]} · {won(refund.amount)}</p>
          <p className="type-caption site-copy-muted">{formatKoreanShortDateTime(refund.createdAt)}{refund.refundedAmount>0?` · 환불 확인 ${won(refund.refundedAmount)}`:""}</p></div>
        {refund.state==="requested" && <Button type="button" size="compact" variant="outline" disabled={busy || !action} onClick={()=>perform({intent:"refund-cancel",requestId:refund.id})}>신청 취소</Button>}
      </div>)}
    </div>}
    {wallet.pendingTopups.length > 0 && <div className="site-stack-block site-content-divider">
      <h4 className="type-item-title">결제 결과 확인</h4>
      {wallet.pendingTopups.map(topup => <div key={topup.paymentId} className="site-action-row" data-distribution="between">
        <p className="type-body-sm">{won(topup.amount)} <span className="type-caption site-copy-muted">{formatKoreanShortDateTime(topup.createdAt)}</span></p>
        <Button type="button" variant="outline" size="compact" disabled={busy || !action} onClick={() => perform({ intent: "complete", paymentId: topup.paymentId })}>결제 결과 확인</Button>
      </div>)}
    </div>}
    <div className="site-stack-block site-content-divider">
      <div className="site-content-heading-row"><h4 className="type-item-title">충전·이용 내역</h4><span className="type-caption site-copy-muted">최근 50건</span></div>
      {wallet.entries.length === 0 ? <p className="type-body-sm site-copy-muted">충전·이용 내역이 없어요.</p> : <Table variant="management" label="알림톡 충전 및 이용 내역">
        <TableHeader><TableRow><TableHead>일시</TableHead><TableHead>매장 · 주문</TableHead><TableHead>구분</TableHead><TableHead align="end">금액</TableHead><TableHead align="end">사용 가능 잔액</TableHead></TableRow></TableHeader>
        <TableBody>{wallet.entries.map(entry => <TableRow key={entry.id}>
          <TableCell nowrap><span className="type-caption">{formatKoreanDateTime(entry.createdAt)}</span></TableCell>
          <TableCell>{entry.menuName}{entry.orderNumber !== null ? ` · #${entry.orderNumber}` : ""}</TableCell>
          <TableCell nowrap>{ALIMTALK_ENTRY_LABELS[entry.kind]}</TableCell>
          <TableCell nowrap align="end">{entry.kind === "topup" ? "+" : entry.kind === "charge" || entry.kind === "refund" ? "−" : ""}{won(entry.amount)}{entry.kind === "hold" || entry.kind === "refund_hold" ? " 보류" : entry.kind === "release" || entry.kind === "refund_release" ? " 반환" : ""}</TableCell>
          <TableCell nowrap align="end">{won(entry.balance - entry.reserved)}</TableCell>
        </TableRow>)}</TableBody>
      </Table>}
    </div>
    <Dialog open={checkoutOpen} onOpenChange={open=>{if(!busy)setCheckoutOpen(open);}}>
      <DialogContent scrollable><DialogHeader reserveCloseButton><DialogTitle>알림톡 충전 확인</DialogTitle>
        <DialogDescription>이 계정의 모든 메뉴판에서 함께 사용하는 잔액이에요.</DialogDescription></DialogHeader>
        <dl className="site-field-grid"><div className="site-stack-copy"><dt className="type-label">충전·결제 금액</dt><dd className="type-content-title">{won(amount)}</dd></div>
          <div className="site-stack-copy"><dt className="type-label">발송 성공 1건 · 부가세 포함</dt><dd className="type-item-title">{wallet.unitPrice===null?"요금 확인 필요":won(wallet.unitPrice)}</dd></div></dl>
        <div className="site-stack-copy">{ALIMTALK_BILLING_TERMS.slice(1).map(text=><p key={text} className="type-body-sm">{text}</p>)}</div>
        <label className="site-action-row type-label" data-wrap="nowrap"><Checkbox checked={agreed} disabled={busy} onCheckedChange={value=>setAgreed(value===true)} />요금과 충전·환불 조건을 확인했어요.</label>
        {error && <FieldMessage role="alert">{error}</FieldMessage>}
        <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={()=>setCheckoutOpen(false)}>취소</Button>
          <Button type="button" disabled={busy || !agreed || wallet.unitPrice===null || !wallet.checkoutEnabled} onClick={()=>perform({intent:"topup",amount,termsVersion:ALIMTALK_BILLING_TERMS_VERSION,unitPrice:wallet.unitPrice!})}>{won(amount)} 결제하기</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    <Dialog open={Boolean(refundQuote)} onOpenChange={open=>{if(!busy&&!open)setRefundQuote(undefined);}}>
      <DialogContent scrollable><DialogHeader reserveCloseButton><DialogTitle>미사용 잔액 환불 신청</DialogTitle>
        <DialogDescription>이 계정의 모든 메뉴판에서 함께 쓰는 미사용 잔액 전체를 환불 신청해요.</DialogDescription></DialogHeader>
        <dl className="site-stack-block"><div className="site-content-heading-row"><dt className="type-label">신청 잔액</dt><dd className="type-item-title">{won(refundQuote?.amount??0)}</dd></div>
          <div className="site-content-heading-row"><dt className="type-label">환불 수수료</dt><dd className="type-body">0원</dd></div>
          <div className="site-content-heading-row"><dt className="type-label">환불 예정 금액</dt><dd className="type-content-title">{won(refundQuote?.amount??0)}</dd></div></dl>
        <p className="type-body-sm">신청 금액은 처리 중 사용할 수 없어요. 원래 결제수단으로 환불하며, 관리자가 처리를 시작하기 전까지 신청을 취소할 수 있어요.</p>
        {error && <FieldMessage role="alert">{error}</FieldMessage>}
        <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={()=>setRefundQuote(undefined)}>돌아가기</Button>
          <Button type="button" disabled={busy || !refundQuote} onClick={()=>void requestRefund()}>환불 신청</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </ContentPanel>;
}
