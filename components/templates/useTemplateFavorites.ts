'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
/**
 * Template hearts. `undoUnlike` (좋아요한 템플릿, 2026-12-04) adds a 되돌리기 action to the "좋아요 취소" toast that
 * likes the template again; every other screen keeps the plain toast.
 */
export default function useTemplateFavorites(initial?:readonly string[], {undoUnlike=false}:{undoUnlike?:boolean}={}) {
  const router=useRouter();
  const [favorites,setFavorites]=useState<string[]>(()=>[...(initial??[])]);
  const [authenticated,setAuthenticated]=useState(initial!==undefined);
  const [ready,setReady]=useState(initial!==undefined);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  // The undo action runs after later renders, so it reads the latest list and flags instead of its closure's.
  const latest=useRef({favorites,authenticated,ready,busy});
  useEffect(()=>{latest.current={favorites,authenticated,ready,busy};});
  const reload=useCallback(async()=>{
    try{const response=await fetch('/api/template-favorites',{cache:'no-store'});if(!response.ok)throw new Error();
      const data=await response.json();setFavorites(data.favorites??[]);setAuthenticated(data.authenticated===true);setReady(true);
    }catch{setMessage('좋아요 목록을 불러오지 못했습니다. 새로고침해 주세요.');}
  },[]);
  useEffect(()=>{const timer=window.setTimeout(()=>{void reload();},0);const refresh=()=>{void reload();};window.addEventListener('focus',refresh);return()=>{window.clearTimeout(timer);window.removeEventListener('focus',refresh);};},[reload]);
  async function save(id:string,liked:boolean) {
    const current=latest.current;
    if(current.busy||!current.ready)return;
    if(!current.authenticated){router.push(`/sign-in?next=${encodeURIComponent(location.pathname+location.search)}`);return;}
    const previous=current.favorites;
    if(previous.includes(id)===liked)return;
    const next=liked?[id,...previous]:previous.filter(key=>key!==id);
    latest.current={...current,busy:true,favorites:next};
    setBusy(true);setMessage('');setFavorites(next);
    try{
      const response=await fetch('/api/template-favorites',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,liked})});
      const data=await response.json();if(!response.ok)throw new Error(data.message||'좋아요를 저장하지 못했습니다.');
      if(!Array.isArray(data.favorites)||data.favorites.some((value:unknown)=>typeof value!=='string'))throw new Error('좋아요 저장 결과를 확인하지 못했습니다. 다시 시도해 주세요.');
      setFavorites(data.favorites);
      if(data.favorites.includes(id))toast.success('템플릿을 좋아요 목록에 등록했습니다.');
      else if(undoUnlike)toast.success('템플릿 좋아요를 취소했어요.',{action:{label:'되돌리기',onClick:()=>{void save(id,true);}}});
      else toast.success('템플릿 좋아요를 취소했습니다.');
      router.refresh();
    }catch(error){setFavorites(previous);setMessage(error instanceof Error?error.message:'좋아요를 저장하지 못했습니다.');}
    finally{latest.current={...latest.current,busy:false};setBusy(false);}
  }
  function toggle(id:string) {
    void save(id,!latest.current.favorites.includes(id));
  }
  return {favorites,toggle,busy:busy||!ready,message};
}
