"use client";
import {useId,useState,useTransition,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {Search} from "@/app/components/ui/site-icon";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import {ORDER_HISTORY_GROUPS,ORDER_HISTORY_GROUP_LABELS,ORDER_PAYMENT_STATUSES,orderHistoryDates,orderHistoryHref,type OrderHistoryFilters as Filters} from "@/lib/order-history-query";
const payments:Record<string,string>={unpaid:"미결제",manual_paid:"외부 결제 완료",paid:"온라인 결제 완료",cancelled:"결제 취소",refunded:"환불 완료"};
/**
 * History filter row (renewal C, OpsSubC 02-2): state chips with counts (전체 · 완료 · 진행 중 · 취소 · 환불), then pill
 * selects that apply as soon as they change (기간 · 룸 · 결제 · 처리한 사람 · 테이블), the two dates only for 직접 선택, and
 * an order-number search on the right (Enter). A chip clears an older detailed `status` from the address.
 */
const GROUP_DOTS:Record<string,string>={done:"#0a7a40",open:"#1e48b5",cancelled:"#6b6b6b",refunded:"var(--ds-error)"};
export default function OrderHistoryFilters({path,filters,tables,rooms=[],handlers=[],groupCounts,error,onApply}:{path:string;filters:Filters;tables:{id:string;label:string;archived:boolean}[];rooms?:{id:string;name:string}[];handlers?:{id:string;name:string}[];groupCounts?:Record<string,number>;error?:string;onApply?:(filters:Filters)=>void}){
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
      <div className="am-ops-stf" role="group" aria-label="상태별로 보기">
        {(["all",...ORDER_HISTORY_GROUPS] as const).map(group=><button key={group} type="button" className="am-ops-stage" aria-pressed={values.group===group} onClick={()=>choose({group,status:"all"})}>
          {group==="all"?null:<i aria-hidden="true" style={{background:GROUP_DOTS[group]}}/>}{group==="all"?"전체":ORDER_HISTORY_GROUP_LABELS[group]}
          {groupCounts?<small>{groupCounts[group]}</small>:null}
        </button>)}
      </div>
      <input type="hidden" name="group" value={values.group}/>
      {values.status!=="all"?<input type="hidden" name="status" value={values.status}/>:null}
      <select id={`${id}-period`} className="am-ops-fsel" aria-label="조회 기간" value={period} onChange={e=>{setPeriod(e.target.value);if(e.target.value!=="custom")choose(orderHistoryDates(e.target.value));}}><option value="today">오늘</option><option value="yesterday">어제</option><option value="week">최근 7일</option><option value="month">이번 달</option><option value="custom">직접 선택</option></select>
      {period==="custom"?<>
        <input id={`${id}-from`} className="am-ops-fsel" name="from" type="date" required aria-label="시작일" value={values.from} onChange={e=>update("from",e.target.value)} aria-invalid={invalid} aria-describedby={invalid?`${id}-error`:undefined}/>
        <input id={`${id}-to`} className="am-ops-fsel" name="to" type="date" required aria-label="종료일" value={values.to} onChange={e=>update("to",e.target.value)} aria-invalid={invalid} aria-describedby={invalid?`${id}-error`:undefined}/>
        <button type="submit" className="am-ops-fsel" data-on="" disabled={pending||invalid}>{pending?"조회 중":"조회"}</button>
      </>:<><input type="hidden" name="from" value={values.from}/><input type="hidden" name="to" value={values.to}/></>}
      {rooms.length>1?<select id={`${id}-room`} className="am-ops-fsel" data-on={values.roomId?"":undefined} name="roomId" aria-label="룸" value={values.roomId} onChange={e=>choose({roomId:e.target.value})}><option value="">룸</option>{rooms.map(room=><option key={room.id} value={room.id}>{room.name}</option>)}</select>:null}
      <select id={`${id}-payment`} className="am-ops-fsel" data-on={values.paymentStatus!=="all"?"":undefined} name="paymentStatus" aria-label="결제 상태" value={values.paymentStatus} onChange={e=>choose({paymentStatus:e.target.value})}><option value="all">결제</option>{ORDER_PAYMENT_STATUSES.map(status=><option key={status} value={status}>{payments[status]}</option>)}</select>
      {handlers.length>1?<select id={`${id}-handler`} className="am-ops-fsel" data-on={values.handlerId?"":undefined} name="handlerId" aria-label="처리한 사람" value={values.handlerId} onChange={e=>choose({handlerId:e.target.value})}><option value="">처리한 사람</option>{handlers.map(person=><option key={person.id} value={person.id}>{person.name}</option>)}</select>:null}
      <select id={`${id}-table`} className="am-ops-fsel" data-on={values.tableId?"":undefined} name="tableId" aria-label="테이블·키오스크" value={values.tableId} onChange={e=>choose({tableId:e.target.value})}><option value="">테이블</option>{tables.map(table=><option key={table.id} value={table.id}>{table.label}{table.archived?" (보관)":""}</option>)}</select>
      {pending?<LoadingSpinner/>:null}
      <span className="am-ops-bar-spacer" aria-hidden="true"/>
      <label className="am-ops-hsearch" htmlFor={`${id}-number`}><Search aria-hidden="true"/><span className="sr-only">주문번호</span>
        <input id={`${id}-number`} name="orderNumber" inputMode="numeric" placeholder="주문 번호" value={values.orderNumber} onChange={e=>update("orderNumber",e.target.value)} maxLength={17} enterKeyHint="search"/></label>
      {period==="custom"?null:<button type="submit" className="sr-only" disabled={pending||invalid}>조회</button>}
      {invalid||error?<p id={`${id}-error`} className="am-ops-alert" role="alert">{invalid?"종료일은 시작일보다 빠를 수 없어요.":error}</p>:null}
    </fieldset>
  </form>;
}
