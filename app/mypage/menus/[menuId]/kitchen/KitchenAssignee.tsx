"use client";

import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/app/components/ui/popover";
import { Undo2 } from "@/app/components/ui/site-arrow";
import { Check, Users } from "@/app/components/ui/site-icon";
import { amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { getAccountAvatarColor } from "@/lib/account-profile";
import { kitchenAssigneeInitial, KITCHEN_SPLIT_LABELS, type KitchenAssignee, type KitchenItemSplit } from "@/lib/kitchen-assignee";

/** The round mark of a person (profile colour + first letter); dashed + when nobody makes it. */
export function KitchenAvatar({ person, size = 28 }: { person: KitchenAssignee | null; size?: number }) {
  if (!person) return <span className="am-kt-av" data-none="" style={{ width: size, height: size }} aria-hidden="true">+</span>;
  return <span className="am-kt-av" data-color={getAccountAvatarColor(person.userId, person.owner)} style={{ width: size, height: size }}
    title={person.name} aria-hidden="true">{kitchenAssigneeInitial(person.name)}</span>;
}

export type KitchenLineAssign = {
  people: KitchenAssignee[];
  pick: (userId: string | null) => void;
  reset?: () => void;
  split?: () => void;
};

/** 조리 담당 on one line (or one split part): press the circle, pick a person; 원래 담당으로 되돌리기 · 나눠서 배정 below. */
export function KitchenAssigneeMark({ title, assignee, manual, canManage, busy, assign, size = 28 }: {
  title: string;
  size?: number;
  assignee: string | null;
  manual?: boolean;
  canManage: boolean;
  busy: boolean;
  assign: KitchenLineAssign;
}) {
  const [open, setOpen] = useState(false);
  const current = assign.people.find(person => person.userId === assignee) ?? null;
  const label = current ? `담당 ${current.name}` : "담당 없음";
  if (!canManage) return <span className="am-kt-avwrap" role="img" aria-label={label}><KitchenAvatar person={current} size={size} /></span>;
  const choose = (action: () => void) => { setOpen(false); action(); };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className="am-kt-avwrap" aria-label={`${title} · ${label} · 담당 바꾸기`} disabled={busy}><KitchenAvatar person={current} size={size} /></button>
      </PopoverTrigger>
      <PopoverContent className="am-kt-pick" side="bottom" align="end" collisionPadding={12}>
        <div className="am-kt-pick-h"><b>{title}</b><small>이 주문의 이 메뉴만 바꿔요</small></div>
        <ul role="list">
          {[...assign.people.map(person => ({ key: person.userId, person, sub: person.owner ? "사장" : person.roleLabel ?? "직원" })), { key: "none", person: null, sub: "" }].map(({ key, person, sub }) => {
            const on = (person?.userId ?? null) === assignee;
            return <li key={key}><button type="button" data-on={on || undefined} onClick={() => choose(() => assign.pick(person?.userId ?? null))}>
              <KitchenAvatar person={person} /><span>{person ? person.name : "담당 없음"}{sub ? <small>{sub}</small> : null}</span>
              {on ? <Check aria-hidden="true" /> : null}
            </button></li>;
          })}
        </ul>
        {(assign.reset && manual) || assign.split ? <div className="am-kt-pick-f">
          {assign.reset && manual ? <button type="button" onClick={() => choose(assign.reset!)}><Undo2 aria-hidden="true" />원래 담당으로 되돌리기</button> : null}
          {assign.split ? <button type="button" onClick={() => choose(assign.split!)}><Users aria-hidden="true" />나눠서 배정</button> : null}
        </div> : null}
      </PopoverContent>
    </Popover>
  );
}

/** 나눠서 배정: split a line of quantity n into 2–4 parts, each with its own person (kitchen only). */
export function KitchenSplitDialog({ open, name, quantity, people, splits, busy, onClose, onSave }: {
  open: boolean;
  name: string;
  quantity: number;
  people: KitchenAssignee[];
  splits: KitchenItemSplit[] | undefined;
  busy: boolean;
  onClose: () => void;
  onSave: (parts: Array<{ quantity: number; userId: string | null }>) => void;
}) {
  const initial = () => splits?.length
    ? splits.map(split => ({ quantity: split.quantity, userId: split.assignee }))
    : [{ quantity: Math.ceil(quantity / 2), userId: null }, { quantity: Math.floor(quantity / 2), userId: null }];
  const [parts, setParts] = useState(initial);
  const total = parts.reduce((sum, part) => sum + part.quantity, 0);
  const update = (index: number, patch: Partial<{ quantity: number; userId: string | null }>) =>
    setParts(current => current.map((part, at) => at === index ? { ...part, ...patch } : part));
  const valid = total === quantity && parts.every(part => part.quantity >= 1);
  return (
    <AmDialog open={open} onOpenChange={next => { if (!next) onClose(); }} size="sm" surface="ops"
      title={`${name} × ${quantity} 나누기`} subtitle="주방 화면만 나눠요 · 영수증과 주문 내역은 그대로예요"
      footer={<>
        {splits?.length ? <button type="button" className={`${amButtonClass()} am-kt-split-join`} disabled={busy} onClick={() => onSave([])}>한 줄로 합치기</button> : null}
        <button type="button" className={amButtonClass()} onClick={onClose}>취소</button>
        <button type="button" className={amButtonClass({ variant: "primary" })} disabled={busy || !valid} onClick={() => onSave(parts)}>나누기</button>
      </>}>
      <div className="am-kt-split">
        {parts.map((part, index) => (
          <div key={index} className="am-kt-split-row">
            <span className="am-kt-split-tag">{KITCHEN_SPLIT_LABELS[index]}</span>
            <span className="am-kt-stepper" role="group" aria-label={`${KITCHEN_SPLIT_LABELS[index]} 수량`}>
              <button type="button" aria-label="하나 빼기" disabled={part.quantity <= 1} onClick={() => update(index, { quantity: part.quantity - 1 })}>−</button>
              <b>{part.quantity}</b>
              <button type="button" aria-label="하나 더하기" disabled={total >= quantity} onClick={() => update(index, { quantity: part.quantity + 1 })}>+</button>
            </span>
            <select className="am-select am-kt-split-who" aria-label={`${KITCHEN_SPLIT_LABELS[index]} 담당`} value={part.userId ?? ""}
              onChange={event => update(index, { userId: event.target.value || null })}>
              <option value="">담당 없음</option>
              {people.map(person => <option key={person.userId} value={person.userId}>{person.name}</option>)}
            </select>
            {parts.length > 2 ? <button type="button" className="am-kt-split-x" aria-label={`${KITCHEN_SPLIT_LABELS[index]} 줄 빼기`}
              onClick={() => setParts(current => current.filter((_, at) => at !== index))}>×</button> : null}
          </div>
        ))}
        {parts.length < KITCHEN_SPLIT_LABELS.length && parts.length < quantity ? (
          <button type="button" className="am-kt-split-more" onClick={() => setParts(current => [...current, { quantity: 1, userId: null }])}>+ 한 줄 더 나누기</button>
        ) : null}
        <p className="am-kt-split-sum" data-off={!valid || undefined} role="status">합계 {total} / {quantity}개{total !== quantity ? ` · ${quantity}개가 되게 맞춰 주세요` : ""}</p>
      </div>
    </AmDialog>
  );
}
