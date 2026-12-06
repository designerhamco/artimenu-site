"use client";
import {useId,useState,useTransition,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {amButtonClass} from "@/components/renewal";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import {ORDER_STATUSES} from "@/lib/order-management";
import {CUSTOMER_ORDER_STATUS_LABELS} from "@/lib/customer-order-history";
import {ORDER_PAYMENT_STATUSES,orderHistoryDates,orderHistoryHref,type OrderHistoryFilters as Filters} from "@/lib/order-history-query";
const payments:Record<string,string>={unpaid:"미결제",manual_paid:"외부 결제 완료",paid:"PG 결제 완료",cancelled:"결제 취소",refunded:"환불 완료"};
/** History filter card (renewal B, OpsSubB frame 08): period select + dates + status selects + order number on one wrapping row. */
export default function OrderHistoryFilters({path,filters,tables,error,onApply}:{path:string;filters:Filters;tables:{id:string;label:string;archived:boolean}[];error?:string;onApply?:(filters:Filters)=>void}){
  const router=useRouter(),id=useId();const [values,setValues]=useState(filters),[period,setPeriod]=useState(()=>["today","yesterday","week","month"].find(period=>{const dates=orderHistoryDates(period);return dates.from===filters.from&&dates.to===filters.to;})??"custom"),[pending,start]=useTransition();
  const invalid=values.from>values.to;
  function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();if(invalid||pending)return;start(()=>{if(onApply)onApply(values);else router.push(orderHistoryHref(path,values));});}
  const update=(key:keyof Filters,value:string)=>setValues(previous=>({...previous,[key]:value}));
  return <section className="am-ops-card"><form action={path} method="get" onSubmit={submit} aria-label="주문 이력 조회 조건" aria-busy={pending}>
    <input type="hidden" name="tab" value="history"/>
    <fieldset disabled={pending} className="am-ops-hfilter"><legend className="sr-only">기간과 주문 조건</legend>
      <label className="am-ops-hfield" htmlFor={`${id}-period`}>조회 기간<select id={`${id}-period`} className="am-select" value={period} onChange={e=>{setPeriod(e.target.value);if(e.target.value!=="custom")setValues(previous=>({...previous,...orderHistoryDates(e.target.value)}));}}><option value="today">오늘</option><option value="yesterday">어제</option><option value="week">최근 7일</option><option value="month">이번 달</option><option value="custom">직접 선택</option></select></label>
      <label className="am-ops-hfield" htmlFor={`${id}-from`}>시작일<input id={`${id}-from`} className="am-input" name="from" type="date" required value={values.from} onChange={e=>{setPeriod("custom");update("from",e.target.value);}} aria-invalid={invalid} aria-describedby={invalid?`${id}-error`:undefined}/></label>
      <label className="am-ops-hfield" htmlFor={`${id}-to`}>종료일<input id={`${id}-to`} className="am-input" name="to" type="date" required value={values.to} onChange={e=>{setPeriod("custom");update("to",e.target.value);}} aria-invalid={invalid} aria-describedby={invalid?`${id}-error`:undefined}/></label>
      <label className="am-ops-hfield" htmlFor={`${id}-status`}>주문 상태<select id={`${id}-status`} className="am-select" name="status" value={values.status} onChange={e=>update("status",e.target.value)}><option value="all">전체</option>{ORDER_STATUSES.map(status=><option key={status} value={status}>{CUSTOMER_ORDER_STATUS_LABELS[status]}</option>)}</select></label>
      <label className="am-ops-hfield" htmlFor={`${id}-payment`}>결제 상태<select id={`${id}-payment`} className="am-select" name="paymentStatus" value={values.paymentStatus} onChange={e=>update("paymentStatus",e.target.value)}><option value="all">전체</option>{ORDER_PAYMENT_STATUSES.map(status=><option key={status} value={status}>{payments[status]}</option>)}</select></label>
      <label className="am-ops-hfield" htmlFor={`${id}-table`}>테이블·키오스크<select id={`${id}-table`} className="am-select" name="tableId" value={values.tableId} onChange={e=>update("tableId",e.target.value)}><option value="">전체</option>{tables.map(table=><option key={table.id} value={table.id}>{table.label}{table.archived?" (보관)":""}</option>)}</select></label>
      <label className="am-ops-hfield" data-grow htmlFor={`${id}-number`}>주문번호<input id={`${id}-number`} className="am-input" name="orderNumber" inputMode="numeric" placeholder="예: 1042" value={values.orderNumber} onChange={e=>update("orderNumber",e.target.value)} maxLength={17}/></label>
      <button type="submit" className={amButtonClass({variant:"primary"})} disabled={pending||invalid}>{pending?<LoadingSpinner/>:null}{pending?"조회 중":"조회"}</button>
      {invalid||error?<p id={`${id}-error`} className="am-ops-alert" role="alert">{invalid?"종료일은 시작일보다 빠를 수 없습니다.":error}</p>:null}
    </fieldset>
  </form></section>;
}
