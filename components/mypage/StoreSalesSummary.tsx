import Link from "next/link";
import { CreditCard, ShoppingBag } from "@/app/components/ui/site-icon";
import { ChevronLeft, ChevronRight } from "@/app/components/ui/site-arrow";
import { amButtonClass } from "@/components/renewal";
import { AmOpsCard, AmOpsGrid, AmOpsKpi, AmOpsEmpty } from "@/components/renewal/AmOps";
import type { SalesMonthSummary } from "@/lib/sales-summary";

export const formatSalesAmount = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;
const count = (value: number) => value.toLocaleString("ko-KR");
const METHODS = { manual_card: "외부 카드 단말기", manual_cash: "현금", pg: "PG", other: "기타" } as const;

export type SalesMonthNavigation = { label: string; previousHref: string | null; nextHref: string | null; current: boolean };

/** Daily collected amount as bars; today (current month) in the accent colour. Same values as the old daily list. */
function DailyBars({ days, todayDate }: { days: SalesMonthSummary["days"]; todayDate: string | null }) {
  // Days after today stay as empty slots so the month keeps one axis.
  const max = Math.max(1, ...days.map(day => day.collectedAmount));
  return <div className="am-ops-bars" role="img" aria-label={`일별 결제 완료액 ${days.length}일`}>
    {days.map(day => {
      const height = Math.round(day.collectedAmount / max * 100);
      const label = `${Number(day.date.slice(-2))}일`;
      const future = todayDate !== null && day.date > todayDate;
      return <div key={day.date} className="am-ops-day" data-today={day.date === todayDate ? "" : undefined} data-future={future ? "" : undefined}
        title={`${label} · ${formatSalesAmount(day.collectedAmount)} · 접수 ${count(day.orderCount)}건 · 결제 완료 ${count(day.paidOrderCount)}건`}>
        {future ? <span /> : <span className="am-ops-day-fill" style={{ height: `${height}%` }} />}
        <span className="am-ops-day-label">{Number(day.date.slice(-2))}</span>
      </div>;
    })}
  </div>;
}

/**
 * 매출, store-operations renewal B (OpsSubB canvas frame 12): month ‹ › navigation, four numbers, daily bars,
 * Top 10 · payment methods · cancelled/unpaid. Values are the existing monthly summary; nothing new is computed.
 */
export default function StoreSalesSummary({ summary, menuId, ordersAvailable, navigation }: {
  summary: SalesMonthSummary; menuId: string; ordersAvailable: boolean; navigation: SalesMonthNavigation;
}) {
  const month = `${summary.month}월`;
  const visibleDays = navigation.current ? summary.days.slice(0, Number(summary.today.date.slice(-2))) : summary.days;
  const paidDays = visibleDays.filter(day => day.paidOrderCount > 0).length;
  return <div className="am-ops-page">
    <div className="am-ops-bar-row">
      <nav className="am-ops-month" aria-label="조회 월">
        {navigation.previousHref ? <Link href={navigation.previousHref} className="am-ops-iconbtn" aria-label="이전 달"><ChevronLeft aria-hidden="true" /></Link>
          : <span className="am-ops-iconbtn" aria-disabled="true"><ChevronLeft aria-hidden="true" /></span>}
        <b aria-current="date">{navigation.label}</b>
        {navigation.nextHref ? <Link href={navigation.nextHref} className="am-ops-iconbtn" aria-label="다음 달"><ChevronRight aria-hidden="true" /></Link>
          : <span className="am-ops-iconbtn" aria-disabled="true"><ChevronRight aria-hidden="true" /></span>}
      </nav>
      <span className="am-ops-spacer" />
      {ordersAvailable ? <Link href={`/mypage/menus/${menuId}/orders`} className={amButtonClass({ variant: "outline", size: "sm" })}>주문 내역 보기</Link> : null}
    </div>
    <AmOpsGrid columns="kpi" label="매출 요약">
      {navigation.current ? <>
        <AmOpsKpi icon={<CreditCard />} label="오늘 결제 완료액" value={count(summary.today.collectedAmount)} unit="원" foot={`결제 완료 ${count(summary.today.paidOrderCount)}건`} />
        <AmOpsKpi icon={<ShoppingBag />} label="오늘 접수 주문" value={count(summary.today.orderCount)} unit="건" foot="취소 포함" />
      </> : <>
        <AmOpsKpi icon={<CreditCard />} label={`${month} 결제 완료 건수`} value={count(summary.monthTotals.paidOrderCount)} unit="건" foot={`결제가 있던 날 ${count(paidDays)}일`} />
        <AmOpsKpi icon={<ShoppingBag />} label={`${month} 취소 주문`} value={count(summary.orderStates.cancelledOrderCount)} unit="건" foot={formatSalesAmount(summary.orderStates.cancelledOrderAmount)} />
      </>}
      <AmOpsKpi icon={<CreditCard />} label={`${month} 결제 완료액`} value={count(summary.monthTotals.collectedAmount)} unit="원" foot={`결제 완료 ${count(summary.monthTotals.paidOrderCount)}건`} />
      <AmOpsKpi icon={<ShoppingBag />} label={`${month} 접수 주문`} value={count(summary.monthTotals.orderCount)} unit="건" foot="취소 포함" />
    </AmOpsGrid>
    <AmOpsCard title="일별 결제 완료액" meta="한국 시간 · 결제 완료일 기준">
      <DailyBars days={summary.days} todayDate={navigation.current ? summary.today.date : null} />
    </AmOpsCard>
    <AmOpsGrid columns="main">
      <AmOpsCard flush title="메뉴별 판매량 Top 10" meta={`${month} 결제 완료 기준`}>
        {!summary.topItems.length ? <AmOpsEmpty>결제 완료된 메뉴가 없습니다.</AmOpsEmpty> : <ol className="am-ops-rank">
          {summary.topItems.map((item, index) => <li key={item.name}>
            <span className="am-ops-rank-no">{index + 1}</span><b>{item.name}</b><span className="am-ops-muted">{count(item.quantity)}개</span>
            <span className="am-ops-spacer" /><b className="tabular-nums">{formatSalesAmount(item.collectedAmount)}</b>
          </li>)}
        </ol>}
      </AmOpsCard>
      <div className="am-ops-page">
        <AmOpsCard flush title="결제수단별 완료액">
          {!summary.paymentMethods.length ? <AmOpsEmpty>결제 완료 내역이 없습니다.</AmOpsEmpty> : <ul className="am-ops-rank">
            {summary.paymentMethods.map(method => <li key={method.method}>
              <b>{METHODS[method.method]}</b><span className="am-ops-muted">{count(method.orderCount)}건</span>
              <span className="am-ops-spacer" /><b className="tabular-nums">{formatSalesAmount(method.collectedAmount)}</b>
            </li>)}
          </ul>}
        </AmOpsCard>
        <AmOpsGrid columns="half">
          <AmOpsKpi icon={<ShoppingBag />} label="취소 주문" value={count(summary.orderStates.cancelledOrderCount)} unit="건" foot={formatSalesAmount(summary.orderStates.cancelledOrderAmount)} />
          <AmOpsKpi icon={<CreditCard />} label={navigation.current ? "현재 미결제" : "미결제로 남은 주문"} value={count(summary.orderStates.unpaidOrderCount)} unit="건" foot={formatSalesAmount(summary.orderStates.unpaidOrderAmount)} />
        </AmOpsGrid>
      </div>
    </AmOpsGrid>
    <p className="am-ops-muted am-ops-foot-note">결제 완료액에는 매장에서 결제 완료 처리한 카드·현금 및 PG 결제 완료 주문을 포함합니다. 취소·환불·미결제는 제외하며, 정산 금액과 수수료는 반영하지 않습니다. 주문은 접수일, 결제 완료액은 결제 완료일을 기준으로 집계합니다.</p>
  </div>;
}
