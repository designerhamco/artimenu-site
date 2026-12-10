"use client";
import {cloneElement,useId,useState,type RefObject} from "react";
import type React from "react";
import {Trash2} from "@/app/components/ui/site-icon";
import {AmButton,AmNotice,AmSelect} from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import type {FloorPoint,FloorRoom,FloorRoomRemoval} from "@/lib/menu-floor-plan";

// Store-operations C look (2026-12-10): the same choices (모두 이동 후 삭제 / 모두 보관 후 룸 삭제 / 룸 삭제) in the rounded ops dialog.
export default function RoomRemovalDialog({open,onOpenChange,room,rooms,points,pending,disabled,dirty,error,saved,onSave,onRemove,returnFocusRef,trigger}:{
 trigger?:React.ReactElement<React.ButtonHTMLAttributes<HTMLButtonElement>>;
 open:boolean;onOpenChange:(open:boolean)=>void;room?:FloorRoom;rooms:FloorRoom[];points:FloorPoint[];pending:boolean;disabled:boolean;dirty:boolean;error:string|null;saved:boolean;onSave:()=>void;onRemove:(mode:FloorRoomRemoval["mode"],target?:string)=>void;returnFocusRef:RefObject<HTMLButtonElement|null>;
}) {
 const [target,setTarget]=useState("");const id=useId();const other=rooms.filter(item=>item.id!==room?.id);const selected=other.find(item=>item.id===target)?.id??other[0]?.id;
 const lead=points.length?`테이블·키오스크 ${points.length}개를 ${other.length?"다른 룸으로 모두 옮기거나 보관한 뒤":"모두 보관한 뒤"} 룸을 삭제해요. 바로 저장되고 주문·호출 기록은 그대로예요.`:saved?"비어 있는 룸을 삭제하고 바로 저장해요.":"아직 저장하지 않은 빈 룸을 삭제해요.";
 const openButton=trigger?cloneElement(trigger,{disabled,onClick:()=>onOpenChange(true)}):<button type="button" className="am-ops-iconbtn" disabled={disabled} aria-label="선택한 룸 삭제" title="선택한 룸 삭제" onClick={()=>onOpenChange(true)}><Trash2 aria-hidden="true"/></button>;
 return <>{openButton}
  <AmDialog open={open} onOpenChange={onOpenChange} surface="ops" title={`‘${room?.name??""}’ 룸 삭제`} subtitle={lead} busy={pending}
   onCloseAutoFocus={e=>{e.preventDefault();returnFocusRef.current?.focus();}}
   footer={<><AmButton disabled={pending} onClick={()=>onOpenChange(false)}>돌아가기</AmButton>{dirty?<AmButton variant="primary" disabled={pending} onClick={onSave}>변경 저장</AmButton>:!points.length?<AmButton variant="danger-fill" disabled={pending} onClick={()=>onRemove("archive")}>룸 삭제</AmButton>:null}</>}>
   <div className="am-ops-roomdel" aria-busy={pending}>
    {points.length?<ul>{points.map(point=><li key={point.id}>{point.kind==="kiosk"?"키오스크":"테이블"} · {point.label}</li>)}</ul>:null}
    {dirty?<AmNotice tone="warning">저장하지 않은 배치 변경이 있어요. 먼저 저장한 뒤 룸을 정리해 주세요.</AmNotice>:points.length?<>
     {other.length?<div className="am-ops-roomdel-opt"><label htmlFor={id}>모두 옮길 룸</label><div><AmSelect id={id} value={selected} disabled={pending} onChange={e=>setTarget(e.target.value)}>{other.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</AmSelect><AmButton variant="primary" disabled={pending||!selected} onClick={()=>onRemove("move",selected)}>모두 옮기고 삭제</AmButton></div></div>:<p className="am-ops-roomdel-note">마지막 룸이라 다른 룸으로 옮길 수 없어요. 모두 보관하면 룸을 삭제할 수 있어요.</p>}
     <div className="am-ops-roomdel-opt"><AmButton variant="danger" disabled={pending} onClick={()=>onRemove("archive")}>모두 보관하고 룸 삭제</AmButton><p className="am-ops-roomdel-note">보관한 항목은 복원할 수 있고, 연결된 기기·방문 세션은 끝나요.</p></div>
    </>:null}
    {error?<AmNotice tone="error" role="alert">{error}</AmNotice>:null}
    {pending?<p className="am-ops-roomdel-note" role="status">룸의 항목을 정리하고 있어요…</p>:null}
   </div>
  </AmDialog></>;
}
