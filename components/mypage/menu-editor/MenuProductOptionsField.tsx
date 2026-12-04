"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import { useId, useState } from "react";
import { AmCard } from "@/components/renewal";
import { Plus, X } from "@/app/components/ui/site-icon";
import { Button } from "@/app/components/ui/button";
import { Checkbox } from "@/app/components/ui/checkbox";
import { ContentPanel } from "@/app/components/ui/content-panel";
import { Input } from "@/app/components/ui/input";
import { Switch } from "@/app/components/ui/switch";
import { ArrowUp, ArrowDown, ChevronDown, ChevronUp } from "@/app/components/ui/site-arrow";
import {
  ORDER_OPTION_CHOICE_LIMIT, ORDER_OPTION_GROUP_LIMIT, ORDER_OPTION_PRICE_LIMIT, PRODUCT_OPTION_LIMIT, PRODUCT_OPTION_NAME_LIMIT,
  type MenuOrderCustomization, type MenuOrderOptionGroup,
} from "@/lib/menu-order-customization";

export function OrderRequestSwitch({ label, checked, onCheckedChange }: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="site-action-row">
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
      <label htmlFor={id} className="type-label">{label}</label>
    </div>
  );
}

export default function MenuProductOptionsField({ value, onChange, error, priceColumns = [], canScopeToPrices = false, basicEditor = false }: {
  value: MenuOrderCustomization;
  onChange: (value: MenuOrderCustomization) => void;
  error: string;
  priceColumns?: { id: string; label: string }[];
  canScopeToPrices?: boolean;
  basicEditor?: boolean;
  onEditingChange?: (editing: boolean) => void;
}) {
  const headingId = useId();
  if (basicEditor) return (
    <OrderOptionGroupsCard value={value} onChange={onChange} error={error} priceColumns={canScopeToPrices ? priceColumns : []} />
  );
  return (
    <ContentPanel surface="muted" aria-labelledby={headingId}>
      <h4 id={headingId} className="type-content-title">상품 옵션</h4>
      {value.choices.length > 0 && (
        <label className="site-field-stack">
          <span className="type-label">옵션 제목 (선택)</span>
          <Input value={value.title} maxLength={PRODUCT_OPTION_NAME_LIMIT} placeholder="예: 맵기"
            onChange={event => onChange({ ...value, title: event.target.value })} />
        </label>
      )}
      {value.choices.map((choice, index) => (
        <div key={index} className="site-form-row" data-alignment="center">
          <Input aria-label={`선택지 ${index + 1}`} value={choice} maxLength={PRODUCT_OPTION_NAME_LIMIT} placeholder={index === 0 ? "예: 덜 맵게" : undefined}
            onChange={event => onChange({ ...value, choices: value.choices.map((name, choiceIndex) => choiceIndex === index ? event.target.value : name) })} />
          <Button type="button" variant="outline" aria-label={`선택지 ${index + 1} 삭제`}
            onClick={() => onChange({ ...value, choices: value.choices.filter((_, choiceIndex) => choiceIndex !== index) })}>삭제</Button>
        </div>
      ))}
      <div className="site-action-row">
        <Button type="button" variant="outline" disabled={value.choices.length >= PRODUCT_OPTION_LIMIT}
          onClick={() => onChange({ ...value, choices: [...value.choices, ""] })}>선택지 추가</Button>
      </div>
      <OrderRequestSwitch label="고객 직접 입력 허용" checked={value.allowRequest}
        onCheckedChange={allowRequest => onChange({ ...value, allowRequest })} />
      {canScopeToPrices && (value.choices.length > 0 || value.allowRequest) && (
        <>
          <label className="site-field-stack">
            <span className="type-label">상품 옵션 적용 범위</span>
            <select className="site-field" data-field-size="md" value={value.priceColumnIds ? "selected" : "all"}
              onChange={event => onChange({ ...value, priceColumnIds: event.target.value === "selected" ? [] : undefined })}>
              <option value="all">모든 가격에 적용</option>
              <option value="selected">선택한 가격 옵션에만 적용</option>
            </select>
          </label>
          {value.priceColumnIds && (
            <fieldset className="site-field-stack">
              <legend className="type-label">적용할 가격 옵션</legend>
              <div className="site-action-row">
                {priceColumns.map(column => {
                  const checkedIds = value.priceColumnIds ?? [];
                  const id = headingId + "-" + column.id;
                  return (
                    <div key={column.id} className="site-action-row" data-wrap="nowrap">
                      <Checkbox id={id} checked={checkedIds.includes(column.id)}
                        onCheckedChange={checked => onChange({ ...value, priceColumnIds: checked === true
                          ? [...checkedIds, column.id]
                          : checkedIds.filter(columnId => columnId !== column.id) })} />
                      <label htmlFor={id} className="type-label">{column.label}</label>
                    </div>
                  );
                })}
              </div>
            </fieldset>
          )}
        </>
      )}
      {error && <p role="alert" className="type-body-sm text-red-700">{error}</p>}
    </ContentPanel>
  );
}

const newOptionId = (prefix: string) => prefix + crypto.randomUUID().replace(/-/g, "").slice(0, 10);

/** Saved single-list options ("맵기: 순한맛 / 매운맛") open as one required group. */
export function readOrderOptionGroups(value: MenuOrderCustomization): MenuOrderOptionGroup[] {
  if (value.groups) return value.groups;
  if (value.choices.length === 0) return [];
  return [{
    id: "legacy", name: value.title || "상품 옵션", required: true, max: 1,
    ...(value.priceColumnIds ? { priceColumnIds: value.priceColumnIds } : {}),
    choices: value.choices.map((name, index) => ({ id: "legacy-" + index, name, price: 0 })),
  }];
}

/** Order options of a Dining 코스: the same groups card as a menu item, without price-column scope. */
export function CourseOrderOptionsCard({ groups, allowRequest, onChange, error }: {
  groups: MenuOrderOptionGroup[];
  allowRequest: boolean;
  onChange: (groups: MenuOrderOptionGroup[], allowRequest: boolean) => void;
  error: string;
}) {
  return <OrderOptionGroupsCard course error={error} priceColumns={[]}
    value={{ title: "", choices: [], allowRequest, ...(groups.length > 0 ? { groups } : {}) }}
    onChange={next => onChange(next.groups ?? [], next.allowRequest)} />;
}

function OrderOptionGroupsCard({ value, onChange, error, priceColumns, course = false }: {
  value: MenuOrderCustomization;
  onChange: (value: MenuOrderCustomization) => void;
  error: string;
  priceColumns: { id: string; label: string }[];
  course?: boolean;
}) {
  const baseId = useId();
  const groups = readOrderOptionGroups(value);
  const [openId, setOpenId] = useState<string | null>(null);
  const commit = (next: MenuOrderOptionGroup[]) => onChange(next.length > 0
    ? { title: "", choices: [], allowRequest: value.allowRequest, groups: next }
    : { title: "", choices: [], allowRequest: value.allowRequest });
  const patch = (id: string, change: Partial<MenuOrderOptionGroup>) => commit(groups.map(group => group.id === id ? { ...group, ...change } : group));
  const move = (index: number, direction: -1 | 1) => {
    const next = [...groups];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    commit(next);
  };
  return (
    <AmCard title="주문 옵션" count={`묶음 ${groups.length}/${ORDER_OPTION_GROUP_LIMIT}`} audience="customer"
      help={course ? "손님이 코스를 장바구니에 담을 때 고르는 항목입니다. 예: 와인 페어링 +120,000원. 메뉴판에는 보이지 않아요." : "손님이 장바구니에 담을 때 고르는 항목입니다. 메뉴판에는 보이지 않아요."}
      {...(course ? { "data-am-course-order": "" } : { "data-editor-product-options": "" })}>
      {groups.length > 0 && <ol className="am-optgroup-list">
        {groups.map((group, index) => {
          const open = openId === group.id;
          const scoped = group.priceColumnIds?.flatMap(id => priceColumns.find(column => column.id === id)?.label ?? []) ?? [];
          return (
            <li key={group.id} className="am-optgroup" data-open={open ? "true" : undefined}>
              <div className="am-optgroup-head">
                <span className="am-option-order">
                  <button type="button" className="am-btn am-btn-icon am-btn-sm" aria-label={`${group.name} 위로 이동`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={16} aria-hidden /></button>
                  <button type="button" className="am-btn am-btn-icon am-btn-sm" aria-label={`${group.name} 아래로 이동`} disabled={index === groups.length - 1} onClick={() => move(index, 1)}><ArrowDown size={16} aria-hidden /></button>
                </span>
                <button type="button" className="am-optgroup-toggle" aria-expanded={open} onClick={() => setOpenId(open ? null : group.id)}>
                  <span className="am-optgroup-name">{group.name || "이름 없는 묶음"}</span>
                  <span className="am-optgroup-meta">
                    <span className="am-tag" data-tone={group.required ? "sold" : "neutral"}>{group.required ? "필수" : "선택"}</span>
                    <span className="am-tag" data-tone="neutral">{group.max === 1 ? "1개만" : `최대 ${group.max}개`}</span>
                    {scoped.length > 0 && <span className="am-tag" data-tone="neutral">{scoped.join("·")}만</span>}
                    <span className="am-optgroup-count">{group.choices.length}개</span>
                    {open ? <ChevronUp size={18} aria-hidden /> : <ChevronDown size={18} aria-hidden />}
                  </span>
                </button>
              </div>
              {open && (
                <div className="am-optgroup-body">
                  <div className="am-field">
                    <div className="am-label-row"><span className="am-label"><label htmlFor={baseId + group.id + "-name"}>묶음 이름</label></span><span className="am-counter">{group.name.length}/{PRODUCT_OPTION_NAME_LIMIT}</span></div>
                    <input id={baseId + group.id + "-name"} className="am-input" value={group.name} maxLength={PRODUCT_OPTION_NAME_LIMIT} placeholder={course ? "예: 페어링" : "예: 토핑 추가"}
                      onChange={event => patch(group.id, { name: event.target.value })} />
                  </div>
                  <div className="am-optgroup-rules">
                    <div className="am-field">
                      <div className="am-label-row"><span className="am-label">선택 방식</span></div>
                      <div className="am-segment" role="group" aria-label="선택 방식">
                        <button type="button" aria-pressed={group.max === 1} onClick={() => patch(group.id, { max: 1 })}>1개만</button>
                        <button type="button" aria-pressed={group.max > 1} disabled={group.choices.length < 2}
                          onClick={() => patch(group.id, { max: group.choices.length })}>여러 개</button>
                      </div>
                    </div>
                    {group.max > 1 && (
                      <div className="am-field">
                        <div className="am-label-row"><span className="am-label"><label htmlFor={baseId + group.id + "-max"}>최대 개수</label></span></div>
                        <select id={baseId + group.id + "-max"} className="am-select" value={group.max} onChange={event => patch(group.id, { max: Number(event.target.value) })}>
                          {group.choices.slice(1).map((_, choiceIndex) => <option key={choiceIndex} value={choiceIndex + 2}>{choiceIndex + 2}개</option>)}
                        </select>
                      </div>
                    )}
                  </div>
                  <label className="am-switch-row" data-variant="muted" htmlFor={baseId + group.id + "-required"}>
                    <span className="am-switch-copy"><span className="am-switch-label">꼭 골라야 주문 가능 (필수)</span></span>
                    <SwitchPrimitive.Root id={baseId + group.id + "-required"} className="am-switch" checked={group.required} onCheckedChange={required => patch(group.id, { required })}><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root>
                  </label>
                  {priceColumns.length > 0 && (
                    <div className="am-field">
                      <div className="am-label-row"><span className="am-label"><label htmlFor={baseId + group.id + "-scope"}>적용 범위</label></span></div>
                      <select id={baseId + group.id + "-scope"} className="am-select" value={group.priceColumnIds ? "selected" : "all"}
                        onChange={event => patch(group.id, { priceColumnIds: event.target.value === "selected" ? priceColumns.map(column => column.id) : undefined })}>
                        <option value="all">모든 가격에 적용</option><option value="selected">선택한 가격 옵션에만 적용</option>
                      </select>
                      {group.priceColumnIds && <div className="am-chip-row">{priceColumns.map(column => (
                        <label key={column.id} className="am-check"><Checkbox checked={group.priceColumnIds?.includes(column.id)}
                          onCheckedChange={checked => {
                            const ids = checked === true ? [...(group.priceColumnIds ?? []), column.id] : (group.priceColumnIds ?? []).filter(id => id !== column.id);
                            patch(group.id, { priceColumnIds: ids });
                          }} /><span>{column.label}</span></label>
                      ))}</div>}
                    </div>
                  )}
                  <div className="am-field">
                    <div className="am-label-row"><span className="am-label">선택지 · 추가 금액</span><span className="am-counter">{group.choices.length}/{ORDER_OPTION_CHOICE_LIMIT}</span></div>
                    <ol className="am-option-list">
                      {group.choices.map((choice, choiceIndex) => (
                        <li key={choice.id} className="am-optchoice-row">
                          <input className="am-input" aria-label={`선택지 ${choiceIndex + 1} 이름`} value={choice.name} maxLength={PRODUCT_OPTION_NAME_LIMIT} placeholder={course ? "예: 와인 페어링" : "예: 펄"}
                            onChange={event => patch(group.id, { choices: group.choices.map(entry => entry.id === choice.id ? { ...entry, name: event.target.value } : entry) })} />
                          <span className="am-optchoice-price">
                            <span aria-hidden>+</span>
                            <input className="am-input" inputMode="numeric" aria-label={`선택지 ${choiceIndex + 1} 추가 금액`} value={choice.price === 0 ? "" : String(choice.price)} placeholder="0"
                              onChange={event => {
                                const price = Math.min(ORDER_OPTION_PRICE_LIMIT, Number(event.target.value.replace(/[^0-9]/g, "").slice(0, 8)) || 0);
                                patch(group.id, { choices: group.choices.map(entry => entry.id === choice.id ? { ...entry, price } : entry) });
                              }} />
                            <span aria-hidden>원</span>
                          </span>
                          <button type="button" className="am-btn am-btn-icon am-btn-sm" aria-label={`${choice.name || "선택지"} 삭제`} disabled={group.choices.length <= 1}
                            onClick={() => {
                              const choices = group.choices.filter(entry => entry.id !== choice.id);
                              patch(group.id, { choices, max: Math.min(group.max, choices.length) });
                            }}><X size={16} aria-hidden /></button>
                        </li>
                      ))}
                    </ol>
                    <div className="am-optgroup-actions">
                      <button type="button" className="am-btn am-btn-sm" disabled={group.choices.length >= ORDER_OPTION_CHOICE_LIMIT}
                        onClick={() => patch(group.id, { choices: [...group.choices, { id: newOptionId("c"), name: "", price: 0 }] })}><Plus size={16} aria-hidden /> 선택지 추가</button>
                      <button type="button" className="am-btn am-btn-sm" data-tone="danger" onClick={() => { commit(groups.filter(entry => entry.id !== group.id)); setOpenId(null); }}>묶음 삭제</button>
                    </div>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>}
      <button type="button" className="am-btn am-optgroup-add" disabled={groups.length >= ORDER_OPTION_GROUP_LIMIT} onClick={() => {
        const id = newOptionId("g");
        commit([...groups, { id, name: `옵션 묶음 ${groups.length + 1}`, required: false, max: 1, choices: [{ id: newOptionId("c"), name: "", price: 0 }] }]);
        setOpenId(id);
      }}><Plus size={16} aria-hidden /> 옵션 묶음 추가</button>
      <label className="am-switch-row" data-variant="muted" htmlFor={baseId + "-request"}>
        <span className="am-switch-copy"><span className="am-switch-label">{course ? "코스 요청사항 받기" : "고객 요청사항 받기"}</span></span>
        <SwitchPrimitive.Root id={baseId + "-request"} className="am-switch" checked={value.allowRequest}
          onCheckedChange={allowRequest => onChange(value.groups || value.choices.length === 0 ? { ...value, allowRequest } : { title: "", choices: [], allowRequest, groups })}><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root>
      </label>
      {error && <p role="alert" className="am-error">{error}</p>}
    </AmCard>
  );
}
