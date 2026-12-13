"use client";
import {useId,useRef,useState} from "react";
import {useUnsavedChanges} from "@/components/ui/useUnsavedChanges";
import {getOrderPointNameError,orderPointNameKey,type OrderPointLabelError} from "@/lib/order-point-name";
import type {FloorRoom} from "@/lib/menu-floor-plan";
import type {ArchivedMenuTableListItem} from "@/lib/menu-table-management";

export default function OrderPointRestoreForm({point,menuSiteId,operatingPoints,action,pending=false,disabled=false,serverError,roomId,rooms=[]}:{
  point: Pick<ArchivedMenuTableListItem,"id"|"label"|"kind">;menuSiteId:string;
  operatingPoints:readonly Pick<ArchivedMenuTableListItem,"id"|"label"|"kind">[];
  roomId?:string;rooms?:readonly Pick<FloorRoom,"id"|"name">[];
  action:(data:FormData)=>void|Promise<void>;pending?:boolean;disabled?:boolean;serverError?:OrderPointLabelError;
}){
  const [name,setName]=useState(point.label), id=useId(), input=useRef<HTMLInputElement>(null);
  const [chosenRoomId,setChosenRoomId]=useState("");
  const targetRoomId=rooms.some(room=>room.id===chosenRoomId)?chosenRoomId:rooms.find(room=>room.id===roomId)?.id??rooms[0]?.id??"";
  const error=getOrderPointNameError({...point,label:name},operatingPoints) ?? (serverError && orderPointNameKey(serverError.value)===orderPointNameKey(name)?serverError.message:undefined);
  useUnsavedChanges({dirty:name!==point.label||Boolean(chosenRoomId&&targetRoomId===chosenRoomId&&chosenRoomId!==(roomId??rooms[0]?.id)),pending,discard:()=>{setName(point.label);setChosenRoomId("");}});
  // Store-operations C (2026-12-13): renewal fields; 복원할 룸 → 복원할 이름 + 복원 on one row, the same names and checks.
  return <form data-unsaved-commit action={action} onSubmit={event=>{if(disabled||error||!targetRoomId){event.preventDefault();if(error)input.current?.focus();}}} className="am-ops-restore" aria-busy={pending}>
    <input type="hidden" name="menuSiteId" value={menuSiteId}/><input type="hidden" name="tableId" value={point.id}/>
    <div className="am-field"><label className="am-label" htmlFor={`${id}-room`}>복원할 룸</label>
      <select id={`${id}-room`} name="roomId" className="am-select" value={targetRoomId} required disabled={disabled||pending||!rooms.length} onChange={event=>setChosenRoomId(event.target.value)}>
        {!rooms.length?<option value="">복원할 룸 없음</option>:rooms.map(room=><option key={room.id} value={room.id}>{room.name}</option>)}
      </select>
    </div>
    <div className="am-field"><label className="am-label" htmlFor={id}>복원할 이름</label>
      <div className="am-ops-restore-row">
        <input ref={input} id={id} name="label" required maxLength={80} value={name} readOnly={disabled||pending} onChange={event=>setName(event.target.value)} className="am-input" aria-invalid={Boolean(error)} aria-describedby={error?`${id}-error`:undefined}/>
        <button name="intent" value="restore" disabled={disabled||pending||Boolean(error)||!targetRoomId} className="am-btn am-btn-primary">{pending?"복원 중":`${point.kind==="kiosk"?"키오스크":"테이블"} 복원`}</button>
      </div>
      {!targetRoomId?<p className="am-caption">복원할 룸을 먼저 추가하고 선택해 주세요.</p>:null}
      {error?<p id={`${id}-error`} className="am-error" role="alert">{error}</p>:null}
    </div>
  </form>;
}
