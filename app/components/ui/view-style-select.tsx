"use client";
import {List,Map} from "@/app/components/ui/site-icon";
import {ToggleGroup,ToggleGroupItem} from "./toggle-group";
import type {Ref} from "react";

/** Map/list view switch. Sheet ⑦ top row (2026-12-06): a box segment "배치도 | 목록" instead of a dropdown; same two values. */
export function ViewStyleSelect({value,onValueChange,ref,label="보기 유형"}:{value:string;onValueChange:(value:string)=>void;ref?:Ref<HTMLButtonElement>;label?:string}){
 return <ToggleGroup type="single" appearance="segmented" aria-label={label} value={value} onValueChange={next=>{if(next)onValueChange(next);}} data-view-style="">
  <ToggleGroupItem ref={value==="map"?ref:undefined} value="map" aria-label="배치도 보기"><Map aria-hidden="true"/>배치도</ToggleGroupItem>
  <ToggleGroupItem ref={value==="list"?ref:undefined} value="list" aria-label="목록 보기"><List aria-hidden="true"/>목록</ToggleGroupItem>
 </ToggleGroup>;
}
