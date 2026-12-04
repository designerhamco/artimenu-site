'use client';
import { useEffect, useState } from 'react';
import { AmNotice, amButtonClass } from '@/components/renewal';
import { AmKv, AmPill, AmSummary } from '@/components/renewal/account';
type Pending = { id: string; state: 'pending' | 'processing'; canCancel: boolean; designId: string; amount: number; effectiveAt: string };
type Detail = { options: { id: string; name: string }[]; pending: Pending | null };
const money = (amount: number) => new Intl.NumberFormat('ko-KR').format(amount) + '원';
const date = (value: string) => new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' }).format(new Date(value));

/** Previously consented reservations remain reviewable/cancellable. Template
 * switching now belongs to the editor and never creates a new paid reservation. */
export default function MenuPlanChangePanel({ subscriptionId }: { subscriptionId: string }) {
  const [detail, setDetail] = useState<Detail | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const endpoint = `/api/business-subscriptions/${encodeURIComponent(subscriptionId)}/plan-change`;
  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { cache: 'no-store', signal: controller.signal }).then(async response => {
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.message || '변경 예약을 불러오지 못했습니다.');
      setDetail(result.detail ?? { options: [], pending: null });
    }).catch(error => { if (error.name !== 'AbortError') setError(error.message); });
    return () => controller.abort();
  }, [endpoint]);
  async function cancel() {
    if (!detail?.pending?.canCancel || busy) return;
    setBusy(true); setError('');
    try {
      const response = await fetch(endpoint, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ changeId: detail.pending.id }) });
      const result = await response.json();
      if (!response.ok || !result.ok || !result.detail) throw new Error(result.message || '변경 예약을 취소하지 못했습니다.');
      setDetail(result.detail); setNotice('변경 예약을 취소했습니다.');
    } catch (error) { setError(error instanceof Error ? error.message : '변경 예약을 취소하지 못했습니다.'); }
    finally { setBusy(false); }
  }
  if (!detail && !error) return <p className="am-fine" role="status">변경 예약을 불러오고 있습니다.</p>;
  const pending = detail?.pending;
  return <>
    {pending ? <>
      <AmSummary
        title={detail.options.find(design => design.id === pending.designId)?.name ?? "변경 예약"}
        chip={<AmPill tone={pending.state === 'processing' ? 'warning' : 'info'}>{pending.state === 'processing' ? '기존 예약 결제 처리 중' : '기존 변경 예약'}</AmPill>}
        amount={money(pending.amount)}
        unit="/ 월"
      />
      <AmKv rows={[{ label: '적용 시작일', value: date(pending.effectiveAt) }]} />
      {pending.canCancel && pending.state !== 'processing' ? <div className="am-row-actions"><button type="button" className={amButtonClass({ variant: 'danger' })} disabled={busy} onClick={() => void cancel()}>변경 예약 취소</button></div> : null}
    </> : detail && !notice ? <p className="am-fine">등록된 변경 예약이 없습니다.</p> : null}
    {notice && <AmNotice tone="success" role="status">{notice}</AmNotice>}{error && <AmNotice tone="error" role="alert">{error}</AmNotice>}
  </>;
}
