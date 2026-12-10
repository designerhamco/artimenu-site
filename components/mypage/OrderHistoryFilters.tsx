"use client";
import {useId,useState,useTransition,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {Search} from "@/app/components/ui/site-icon";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import {ORDER_STATUSES} from "@/lib/order-management";
import {CUSTOMER_ORDER_STATUS_LABELS} from "@/lib/customer-order-history";
import {ORDER_PAYMENT_STATUSES,orderHistoryDates,orderHistoryHref,type OrderHistoryFilters as Filters} from "@/lib/order-history-query";
const payments:Record<string,string>={unpaid:"미결제",manual_paid:"외부 결제 완료",paid:"PG 결제 완료",cancelled:"결제 취소",refunded:"환불 완료"};
/**
 * History filter row (renewal C, OpsSubC 02-2): pill selects that apply as soon as they change (기간 · 주문 상태 · 결제 ·
 * 테이블), the two dates only for 직접 선택, and an order-number search on the right (Enter). Same query fields.
 */
export default function OrderHistoryFilters({path,filters,tables,error,onApply}:{path:string;filters:Filters;tables:{id:string;label:string;archived:boolean}[];error?:string;onApply?:(filters:Filters)=>void}){
  const router=useRouter(),id=useId();const [values,setValues]=useState(filters),[period,setPeriod]=useState(()=>["today","yesterday","week","month"].find(period=>{const dates=orderHistoryDates(period);return dates.from===filters.from&&dates.to===filters.to;})??"custom"),[pending,start]=useTransition();
  const invalid=values.from>values.to;
  const apply=(next:Filters)=>{if(next.from>next.to||pending)return;start(()=>{if(onApply)onApply(next);else router.push(orderHistoryHref(path,next));});};
  function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();apply(values);}
  /** A pill choice applies at once; typing (dates, order number) waits for Enter or 조회. */
  const choose=(patch:Partial<Filters>)=>{const next={...values,...patch};setValues(next);apply(next);};
  const update=(key:keyof Filters,value:string)=>setValues(previous=>({...previous,[key]:value}));
  return <form className="am-ops-hbar" action={path} method="get" onSubmit={submit} aria-label="주문 이력 조회 조건" aria-busy={pending}>
    <input type="hidden" name="tab" value="history"/>
    <fieldset disabled={pending} className="am-ops-hfilter"><legend className="sr-only">기간과 주문 조건</legend>
      <select id={`${id}-period`} className="am-ops-fsel" aria-label="조회 기간" value={period} onChange={e=>{setPeriod(e.target.value);if(e.target.value!=="custom")choose(orderHistoryDates(e.target.value));}}><option value="today">오늘</option><option value="yesterday">어제</option><option value="week">최근 7일</option><option value="month">이번 달</option><option value="custom">직접 선택</option></select>
      {period==="custom"?<>
        <input id={`${id}-from`} className="am-ops-fsel" name="from" type="date" required aria-label="시작일" value={values.from} onChange={e=>update("from",e.target.value)} aria-invalid={invalid} aria-describedby={invalid?`${id}-error`:undefined}/>
        <input id={`${id}-to`} className="am-ops-fsel" name="to" type="date" required aria-label="종료일" value={values.to} onChange={e=>update("to",e.target.value)} aria-invalid={invalid} aria-describedby={invalid?`${id}-error`:undefined}/>
        <button type="submit" className="am-ops-fsel" data-on="" disabled={pending||invalid}>{pending?"조회 중":"조회"}</button>
      </>:<><input type="hidden" name="from" value={values.from}/><input type="hidden" name="to" value={values.to}/></>}
      <select id={`${id}-status`} className="am-ops-fsel" data-on={values.status!=="all"?"":undefined} name="status" aria-label="주문 상태" value={values.status} onChange={e=>choose({status:e.target.value})}><option value="all">상태</option>{ORDER_STATUSES.map(status=><option key={status} value={status}>{CUSTOMER_ORDER_STATUS_LABELS[status]}</option>)}</select>
      <select id={`${id}-payment`} className="am-ops-fsel" data-on={values.paymentStatus!=="all"?"":undefined} name="paymentStatus" aria-label="결제 상태" value={values.paymentStatus} onChange={e=>choose({paymentStatus:e.target.value})}><option value="all">결제</option>{ORDER_PAYMENT_STATUSES.map(status=><option key={status} value={status}>{payments[status]}</option>)}</select>
      <select id={`${id}-table`} className="am-ops-fsel" data-on={values.tableId?"":undefined} name="tableId" aria-label="테이블·키오스크" value={values.tableId} onChange={e=>choose({tableId:e.target.value})}><option value="">테이블</option>{tables.map(table=><option key={table.id} value={table.id}>{table.label}{table.archived?" (보관)":""}</option>)}</select>
      {pending?<LoadingSpinner/>:null}
      <span className="am-ops-bar-spacer" aria-hidden="true"/>
      <label className="am-ops-hsearch" htmlFor={`${id}-number`}><Search aria-hidden="true"/><span className="sr-only">주문번호</span>
        <input id={`${id}-number`} name="orderNumber" inputMode="numeric" placeholder="주문 번호" value={values.orderNumber} onChange={e=>update("orderNumber",e.target.value)} maxLength={17} enterKeyHint="search"/></label>
      {period==="custom"?null:<button type="submit" className="sr-only" disabled={pending||invalid}>조회</button>}
      {invalid||error?<p id={`${id}-error`} className="am-ops-alert" role="alert">{invalid?"종료일은 시작일보다 빠를 수 없습니다.":error}</p>:null}
    </fieldset>
  </form>;
}
