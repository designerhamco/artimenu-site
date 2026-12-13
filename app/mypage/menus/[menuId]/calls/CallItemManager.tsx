"use client";

import { Plus, Trash2 } from "@/app/components/ui/site-icon";
import { ArrowDown, ArrowUp } from "@/app/components/ui/site-arrow";
import { useActionState, useState } from "react";

import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import {
  createCustomStaffCallItemKey,
  getServiceStaffCallItems,
  type StaffCallService,
  MAX_STAFF_CALL_ITEMS,
  MAX_STAFF_CALL_ITEM_LABEL_LENGTH,
  type StaffCallItem,
} from "@/lib/call-items";

import { initialCallItemActionState } from "./action-state";
import { saveCallItemsAction } from "./actions";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { amButtonClass, AmNotice } from "@/components/renewal";
import { AmOpsCard } from "@/components/renewal/AmOps";

export default function CallItemManager({
  menuSiteId,
  items,
  service = "basic",
}: {
  menuSiteId: string;
  items: StaffCallItem[];
  service?: StaffCallService;
}) {
  const [draft, setDraft] = useState<StaffCallItem[]>(items);
  const [state, action, pending] = useActionState(saveCallItemsAction, initialCallItemActionState);

  function updateItem(index: number, update: Partial<StaffCallItem>) {
    setDraft((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...update } : item));
  }

  function moveItem(index: number, direction: -1 | 1) {
    const destination = index + direction;
    if (destination < 0 || destination >= draft.length) return;
    setDraft((current) => {
      const next = [...current];
      [next[index], next[destination]] = [next[destination], next[index]];
      return next.map((item, sortOrder) => ({ ...item, sortOrder }));
    });
  }

  function removeItem(index: number) {
    if (draft.length <= 1) return;
    setDraft((current) => current.filter((_, itemIndex) => itemIndex !== index).map((item, sortOrder) => ({ ...item, sortOrder })));
  }

  function addItem() {
    if (draft.length >= MAX_STAFF_CALL_ITEMS) return;
    setDraft((current) => [...current, {
      key: createCustomStaffCallItemKey(),
      label: "새 호출 항목",
      sortOrder: current.length,
      active: true,
    }]);
  }

  const serializedItems = JSON.stringify(draft.map((item, sortOrder) => ({ ...item, sortOrder })));

  // Store-operations C (2026-12-13): ops card and rows without the old site parts; the same draft, limits and save action.
  return (
    <AmOpsCard title="호출 항목 설정" meta={`${draft.length} / ${MAX_STAFF_CALL_ITEMS}`}
      tools={<>
        <button type="button" disabled={pending} onClick={() => setDraft(getServiceStaffCallItems(service))} className={amButtonClass({ size: "sm" })}>
          기본 항목 불러오기
        </button>
        <button type="button" onClick={addItem} disabled={pending || draft.length >= MAX_STAFF_CALL_ITEMS} className={amButtonClass({ size: "sm" })}>
          <Plus aria-hidden="true" />
          항목 추가
        </button>
      </>}>
      <ActionFeedbackToast
        message={state.message}
        tone={state.status === "success" ? "success" : "error"}
        eventKey={state}
      />
      <p className="am-ops-citems-lead">
        손님이 한 번에 선택할 요청 항목을 최대 {MAX_STAFF_CALL_ITEMS}개까지 정합니다. 기본 항목을 불러와도 저장하기 전에는 반영되지 않습니다. 이전 호출 이력의 항목명은 그대로 보존됩니다.
      </p>
      {draft.length > MAX_STAFF_CALL_ITEMS ? (
        <AmNotice tone="warning">기존 항목을 {MAX_STAFF_CALL_ITEMS}개 이하로 줄인 뒤 저장해 주세요.</AmNotice>
      ) : null}

      <form action={action}>
        <fieldset disabled={pending} className="am-ops-citems">
        <input type="hidden" name="menuSiteId" value={menuSiteId} />
        <input type="hidden" name="itemsJson" value={serializedItems} />
        <ol>
        {draft.map((item, index) => (
          <li key={item.key} className="am-ops-citem">
            <span className="am-ops-citem-no" aria-hidden="true">{index + 1}</span>
            <input
              aria-label={`${index + 1}번 항목 이름`}
              value={item.label}
              onChange={(event) => updateItem(index, { label: event.target.value })}
              required
              maxLength={MAX_STAFF_CALL_ITEM_LABEL_LENGTH}
              className="am-input"
            />
            <label className="am-ops-citem-use">
              <SwitchPrimitive.Root checked={item.active} onCheckedChange={active => updateItem(index, { active })}
                className="am-switch am-switch-sm" aria-label={`${item.label} 사용`}>
                <SwitchPrimitive.Thumb className="am-switch-thumb" />
              </SwitchPrimitive.Root>
              사용
            </label>
            <div className="am-ops-citem-tools">
              <button type="button" onClick={() => moveItem(index, -1)} disabled={index === 0} className="am-ops-iconbtn" aria-label={`${item.label} 위로 이동`}>
                <ArrowUp aria-hidden="true" />
              </button>
              <button type="button" onClick={() => moveItem(index, 1)} disabled={index === draft.length - 1} className="am-ops-iconbtn" aria-label={`${item.label} 아래로 이동`}>
                <ArrowDown aria-hidden="true" />
              </button>
              <button type="button" onClick={() => removeItem(index)} disabled={draft.length <= 1} className="am-ops-iconbtn" data-tone="danger" aria-label={`${item.label} 제거`}>
                <Trash2 aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
        </ol>

        {state.status === "error" && state.message ? <AmNotice tone="error" role="alert">{state.message}</AmNotice> : null}

        <div className="am-ops-citems-foot">
          <button type="submit" disabled={pending} className={amButtonClass({ variant: "primary" })}>
            {pending ? "저장 중" : "호출 항목 저장"}
          </button>
        </div>
        </fieldset>
      </form>
    </AmOpsCard>
  );
}
