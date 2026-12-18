"use client";

import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { SERVICE_MODE_LABEL, type OrderServiceMode } from "@/lib/order-service-mode";
import { Minus, Plus, Search, Trash2 } from "@/app/components/ui/site-icon";
import AmDialog from "@/components/renewal/AmDialog";
import { amButtonClass } from "@/components/renewal";
import type { PostpayOrderCatalogItem } from "@/components/public-menu/order-call/types";
import { manualItemNeedsOptions, type ManualOrderActions, type ManualOrderCategory, type ManualOrderPayNow } from "@/lib/manual-order";
import { getApplicableOrderCustomization, getApplicableOrderOptionGroups, isOrderCustomizationValid, resolveOrderOptionChoices, ORDER_LINE_REQUEST_LIMIT } from "@/lib/menu-order-customization";
import { normalizeOrderPhone } from "@/lib/order-session-policy";
import { useNativeCardTerminal } from "@/components/mypage/useNativeCardTerminal";
import { CardInstallmentSelect, canChooseCardInstallment } from "@/components/mypage/CardInstallmentSelect";
import { payWithNativeCardTerminal, rememberCardApproval, type NativeCardApproval, withRoParticle } from "@/lib/native-app";
import { initialOrderManagementActionState } from "./action-state";
import type { PointOrderMutation } from "./OrderPointOperationDialog";
import { POSTPAY_ORDER_MAX_LINES, POSTPAY_ORDER_MAX_LINE_UNITS, POSTPAY_ORDER_MAX_REQUEST_LENGTH, POSTPAY_ORDER_MAX_TOTAL_UNITS, type PostpayOrderLineInput } from "@/lib/postpay-order-payload";

type CartLine = { id: string; itemId: string; name: string; unitPrice: number; labels: string[]; input: PostpayOrderLineInput };
type Point = { id: string; label: string };
type Pay = "later" | ManualOrderPayNow;
/** 지금 받음 · 카드 through the payment app: the order is already in, then the card is charged and recorded. */
type CardStage = { orderId: string; label: string; amount: number; installment: number; charging: boolean; approval?: NativeCardApproval; error?: string };

const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;
const plus = (value: number) => value > 0 ? `+${value.toLocaleString("ko-KR")}` : value < 0 ? value.toLocaleString("ko-KR") : "";

function Stepper({ name, value, maximum, change, removable = false }: { name: string; value: number; maximum: number; change: (value: number) => void; removable?: boolean }) {
  return <span className="am-pps-stepper" role="group" aria-label={`${name} 수량`}>
    <button type="button" aria-label={removable && value <= 1 ? `${name} 빼기` : `${name} 수량 줄이기`} disabled={!removable && value <= 1} onClick={() => change(value - 1)}>
      {removable && value <= 1 ? <Trash2 aria-hidden="true" /> : <Minus aria-hidden="true" />}
    </button>
    <output>{value}</output>
    <button type="button" aria-label={`${name} 수량 늘리기`} disabled={value >= maximum} onClick={() => change(value + 1)}><Plus aria-hidden="true" /></button>
  </span>;
}

function Chip({ type, name, checked, disabled, onChange, children }: { type: "radio" | "checkbox"; name: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void; children: React.ReactNode }) {
  return <label className="am-pps-chip" data-checked={checked || undefined} data-disabled={disabled || undefined}>
    <input type={type} name={name} className="sr-only" checked={checked} disabled={disabled} onChange={event => onChange(event.target.checked)} />
    {children}
  </label>;
}

/** 옵션 카드 (OpsSubC4 13): rises over the menu buttons; 필수 / 선택 · 최대 n개, added price, quantity, 담기. */
function OptionSheet({ item, remaining, close, add }: { item: PostpayOrderCatalogItem; remaining: number; close: () => void; add: (line: CartLine) => void }) {
  const [quantity, setQuantity] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [productOption, setProductOption] = useState("");
  const [request, setRequest] = useState("");
  const [choiceIds, setChoiceIds] = useState<string[]>([]);
  const fieldId = useId();
  const groupsValid = item.optionGroups.every(group => {
    const count = group.values.filter(value => selected.includes(value.id)).length;
    return count <= group.maxSelections && (count >= group.minSelections || (!group.isRequired && count === 0));
  });
  const chosen = item.optionGroups.flatMap(group => group.values.filter(value => selected.includes(value.id)));
  const priceColumn = chosen.find(value => value.priceColumnId)?.priceColumnId;
  const config = getApplicableOrderCustomization(item.customization, priceColumn);
  const choiceGroups = getApplicableOrderOptionGroups(item.customization, priceColumn);
  const applicableChoiceIds = choiceIds.filter(id => choiceGroups.some(group => group.choices.some(choice => choice.id === id)));
  const picked = resolveOrderOptionChoices(choiceGroups, applicableChoiceIds);
  const unitPrice = item.price + chosen.reduce((sum, value) => sum + value.priceDelta, 0) + (picked?.price ?? 0);
  const trimmed = request.trim();
  const valid = groupsValid && Boolean(picked) && isOrderCustomizationValid(config, productOption || null, trimmed || null);

  function pickSingle(groupIds: string[], current: string) {
    const newPriceColumn = item.optionGroups.flatMap(group => group.values).find(value => value.id === current)?.priceColumnId;
    if (item.customization?.priceColumnIds && newPriceColumn && newPriceColumn !== priceColumn) { setProductOption(""); setRequest(""); }
    setSelected(previous => [...previous.filter(id => !groupIds.includes(id)), ...(current ? [current] : [])]);
  }

  return <form className="am-pps-sheet" aria-label={`${item.name} 옵션`} onSubmit={event => {
    event.preventDefault();
    if (!valid || remaining < quantity) return;
    add({
      id: crypto.randomUUID(), itemId: item.id, name: item.name, unitPrice,
      labels: [...chosen.map(option => option.name), ...(picked?.lines ?? []).map(line => line.choice), `${productOption}${trimmed ? `${productOption ? " " : ""}(${trimmed})` : ""}`].filter(Boolean),
      input: {
        ...(item.id.startsWith("course:") ? { menuCategoryId: item.id.slice(7) } : { menuItemId: item.id }),
        quantity, optionValueIds: selected, productOption: productOption || null, lineRequest: trimmed || null,
        ...(applicableChoiceIds.length ? { optionChoiceIds: applicableChoiceIds } : {}),
      },
    });
  }}>
    <div className="am-pps-sheet-head"><b>{item.name}</b><span>{won(item.price)}</span><span className="am-ops-muted">고르면 오른쪽에 담겨요</span></div>
    <div className="am-pps-sheet-body">
      {item.optionGroups.map(group => {
        const ids = group.values.map(value => value.id);
        const chosenIds = ids.filter(id => selected.includes(id));
        const single = group.maxSelections === 1;
        const optional = !group.isRequired || group.minSelections === 0;
        return <fieldset key={group.id} className="am-pps-group">
          <legend>{group.name} <span>{optional ? (single ? "선택" : `선택 · 최대 ${group.maxSelections}개`) : single ? "1개 선택" : `최대 ${group.maxSelections}개`}</span></legend>
          <div>{group.values.map(value => <Chip key={value.id} type={single ? "radio" : "checkbox"} name={fieldId + group.id} checked={selected.includes(value.id)}
            disabled={!single && !selected.includes(value.id) && chosenIds.length >= group.maxSelections}
            onChange={checked => single ? pickSingle(ids, checked ? value.id : "") : setSelected(previous => checked ? [...previous, value.id] : previous.filter(id => id !== value.id))}>
            {value.name}{value.priceDelta ? <small>{plus(value.priceDelta)}</small> : null}
          </Chip>)}
            {single && optional && chosenIds.length ? <button type="button" className="am-pps-clear" onClick={() => pickSingle(ids, "")}>선택 안 함</button> : null}
          </div>
        </fieldset>;
      })}
      {choiceGroups.map(group => {
        const ids = group.choices.map(choice => choice.id);
        const chosenIds = applicableChoiceIds.filter(id => ids.includes(id));
        const single = group.max === 1;
        return <fieldset key={group.id} className="am-pps-group">
          <legend>{group.name} <span>{group.required ? (single ? "1개 선택" : `최대 ${group.max}개`) : `선택 · 최대 ${group.max}개`}</span></legend>
          <div>{group.choices.map(choice => <Chip key={choice.id} type={single ? "radio" : "checkbox"} name={fieldId + group.id} checked={chosenIds.includes(choice.id)}
            disabled={!single && !chosenIds.includes(choice.id) && chosenIds.length >= group.max}
            onChange={checked => setChoiceIds(previous => single
              ? [...previous.filter(id => !ids.includes(id)), ...(checked ? [choice.id] : [])]
              : checked ? [...previous, choice.id] : previous.filter(id => id !== choice.id))}>
            {choice.name}{choice.price > 0 ? <small>{plus(choice.price)}</small> : null}
          </Chip>)}
            {single && !group.required && chosenIds.length ? <button type="button" className="am-pps-clear" onClick={() => setChoiceIds(previous => previous.filter(id => !ids.includes(id)))}>선택 안 함</button> : null}
          </div>
        </fieldset>;
      })}
      {config.choices.length > 0 && <fieldset className="am-pps-group">
        <legend>{config.title || "상품 옵션"} <span>{!config.allowRequest || config.priceColumnIds ? "1개 선택" : "선택"}</span></legend>
        <div>{config.choices.map(choice => <Chip key={choice} type="radio" name={fieldId + "-option"} checked={productOption === choice} onChange={checked => setProductOption(checked ? choice : "")}>{choice}</Chip>)}</div>
      </fieldset>}
      {config.allowRequest && <label className="am-pps-field">
        <span>{item.id.startsWith("course:") ? "코스 요청사항" : "상품 옵션 직접 입력"}</span>
        <input className="am-input" value={request} maxLength={ORDER_LINE_REQUEST_LIMIT} onChange={event => setRequest(event.target.value)} />
      </label>}
    </div>
    <div className="am-pps-sheet-foot">
      <Stepper name={item.name} value={quantity} maximum={Math.min(POSTPAY_ORDER_MAX_LINE_UNITS, remaining)} change={setQuantity} />
      <button type="button" className={amButtonClass({ variant: "outline" })} onClick={close}>닫기</button>
      <button type="submit" className={amButtonClass({ variant: "primary" })} disabled={!valid || remaining < quantity}>담기 · {won(unitPrice * quantity)}</button>
    </div>
  </form>;
}

/**
 * 주문 받기, store-operations renewal C (OpsSubC4 13): a POS-style two-column popup. Left: table select, category
 * buttons, name search and big menu buttons (count in a black circle, 품절 dimmed); a menu with options opens the
 * option card, a plain menu goes straight into the cart. Right: the cart with − +, phone number, 결제 방식
 * (나중에 결제 / 지금 받음) and "{table}에 주문 넣기". Staff orders skip 접수 and go to the kitchen's 조리 전. Menu,
 * option and price checks and the 20-line / 50-unit limits are unchanged (server RPC).
 */
const MODE_OPTIONS: Array<[OrderServiceMode, string]> = [["table", "테이블"], ["here", "매장 · 자리 미정"], ["takeout", "포장"]];
const modeKey = (menuSiteId: string) => `artimenu:pos-mode:${menuSiteId}`;
function readSavedMode(menuSiteId?: string): OrderServiceMode | undefined {
  if (!menuSiteId) return;
  try { const value = window.localStorage.getItem(modeKey(menuSiteId)); return value === "table" || value === "here" || value === "takeout" ? value : undefined; } catch { return; }
}

export default function ManualOrderDialog({ actions, points, initialPointId, canPayNow = false, cardPayment, close, onSuccess, onCloseAutoFocus, counter }: {
  actions: ManualOrderActions;
  /**
   * 테이블 없는 주문 (2026-12-18, canvas TakeoutE): 어디서 먹나요 [테이블 | 매장 · 자리 미정 | 포장] beside the title. Opened
   * from a table it starts on 테이블; otherwise on the mode last used on this device, else the store type's default.
   */
  counter?: { menuSiteId: string; defaultMode: OrderServiceMode };
  points: Point[];
  initialPointId?: string;
  canPayNow?: boolean;
  /** 지금 받음 · 카드 inside the ArtiMenu app (2026-12-17): records the payment app's approval on the new order. */
  cardPayment?: { menuSiteId: string; record: PointOrderMutation };
  close: () => void;
  onSuccess: (result: { orderId: string; label: string; paid: boolean; paymentError?: string }) => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const [catalog, setCatalog] = useState<ManualOrderCategory[]>();
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [pointId, setPointId] = useState(initialPointId ?? "");
  const [mode, setModeState] = useState<OrderServiceMode>(() => counter && !initialPointId ? readSavedMode(counter.menuSiteId) ?? counter.defaultMode : "table");
  const [activeItem, setActiveItem] = useState<PostpayOrderCatalogItem>();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [phone, setPhone] = useState("");
  const [orderRequest, setOrderRequest] = useState("");
  const [pay, setPay] = useState<Pay>("later");
  const [error, setError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [catalogVersion, reloadCatalog] = useState(0);
  const [catalogStale, setCatalogStale] = useState(false);
  const [pending, startTransition] = useTransition();
  const requestId = useRef("");
  const setMode = (next: OrderServiceMode) => {
    setModeState(next); setError(""); requestId.current = "";
    if (counter) try { window.localStorage.setItem(modeKey(counter.menuSiteId), next); } catch { /* this dialog only */ }
  };
  const noTable = mode !== "table";
  const id = useId();
  // 지금 받음 · 카드 with a payment app connected (2026-12-17): the order goes in first (unpaid), then the payment app
  // charges the total, then the approval is recorded on that order. A declined card leaves the order unpaid and never
  // charges without an order; a failed record keeps the approval here, so the retry records without charging again.
  const { terminal } = useNativeCardTerminal();
  const [card, setCard] = useState<CardStage>();
  const [installment, setInstallment] = useState(0);
  const viaTerminal = pay === "manual_card" && terminal !== null && Boolean(cardPayment);
  const busy = pending || Boolean(card);
  const point = points.find(candidate => candidate.id === pointId);
  const total = lines.reduce((sum, line) => sum + line.unitPrice * line.input.quantity, 0);
  const units = lines.reduce((sum, line) => sum + line.input.quantity, 0);
  const remaining = POSTPAY_ORDER_MAX_TOTAL_UNITS - units;
  const full = lines.length >= POSTPAY_ORDER_MAX_LINES || remaining < 1;
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const line of lines) map.set(line.itemId, (map.get(line.itemId) ?? 0) + line.input.quantity);
    return map;
  }, [lines]);

  const load = actions.load;
  useEffect(() => {
    let active = true;
    void load().then(result => {
      if (!active) return;
      if ("error" in result) setError(result.error);
      else { setCatalog(result.catalog); setCategory(old => old || result.catalog[0]?.id || ""); }
    }).catch(() => { if (active) setError("메뉴 목록을 불러오지 못했어요."); });
    return () => { active = false; };
  }, [load, catalogVersion]);

  function changeLines(next: CartLine[]) { requestId.current = ""; setLines(next); }
  function refreshCatalog() {
    changeLines([]); setCatalog(undefined); setCatalogStale(false); setError(""); setActiveItem(undefined);
    reloadCatalog(version => version + 1);
  }
  function pressItem(item: PostpayOrderCatalogItem) {
    if (manualItemNeedsOptions(item)) { setActiveItem(item); return; }
    setActiveItem(undefined);
    // A plain menu: one more of the same line, or a new line.
    const same = lines.find(line => line.itemId === item.id && !line.labels.length);
    if (same) {
      if (same.input.quantity < POSTPAY_ORDER_MAX_LINE_UNITS) changeLines(lines.map(line => line === same ? { ...line, input: { ...line.input, quantity: line.input.quantity + 1 } } : line));
      return;
    }
    changeLines([...lines, {
      id: crypto.randomUUID(), itemId: item.id, name: item.name, unitPrice: item.price, labels: [],
      input: { ...(item.id.startsWith("course:") ? { menuCategoryId: item.id.slice(7) } : { menuItemId: item.id }), quantity: 1, optionValueIds: [], productOption: null, lineRequest: null },
    }]);
  }
  function charge(stage: CardStage) {
    setError("");
    setCard({ ...stage, charging: true, error: undefined });
    payWithNativeCardTerminal(stage.amount, stage.installment).then(approval => {
      const approved = { ...stage, charging: false, approval, error: undefined };
      setCard(approved);
      record(approved);
    }, (cause: unknown) => {
      setCard({ ...stage, charging: false, error: cause instanceof Error ? cause.message : "카드 결제를 하지 못했어요." });
    });
  }
  function record(stage: CardStage) {
    const approval = stage.approval;
    if (!cardPayment || !approval) return;
    const form = new FormData();
    form.set("intent", "manual-payment");
    form.set("menuSiteId", cardPayment.menuSiteId);
    form.set("orderId", stage.orderId);
    form.set("method", "manual_card");
    form.set("cardApprovalNo", approval.approvalNo);
    form.set("cardApprovalDate", approval.approvalDate);
    form.set("cardApprovalAmount", String(approval.amount));
    startTransition(async () => {
      let message = "결제 완료를 기록하지 못했어요.";
      try {
        const result = await cardPayment.record(initialOrderManagementActionState, form);
        if (result.status === "success") {
          rememberCardApproval([stage.orderId], approval);
          onSuccess({ orderId: stage.orderId, label: stage.label, paid: true });
          return;
        }
        message = result.message;
      } catch { /* the message above */ }
      setCard({ ...stage, error: message });
    });
  }
  /** Closing in the card step leaves the order in, unpaid unless it was recorded; the counter says so. */
  function finishCard(stage: CardStage) {
    onSuccess({ orderId: stage.orderId, label: stage.label, paid: false, paymentError: stage.approval
      ? `카드는 승인됐어요(승인번호 ${stage.approval.approvalNo}). 다시 결제하지 말고 결제 기록만 남겨 주세요.`
      : "카드 결제를 하지 않았어요. 카운터에서 결제해 주세요." });
  }
  function submit() {
    if (card) { if (!card.charging && !pending) { if (card.approval) record(card); else charge(card); } return; }
    if (!noTable && !point) { setError("주문을 넣을 테이블을 골라 주세요."); return; }
    try { normalizeOrderPhone(phone.trim()); } catch { setPhoneError("휴대폰 번호를 확인해 주세요."); return; }
    setError("");
    requestId.current ||= crypto.randomUUID();
    const clientRequestId = requestId.current, label = noTable ? SERVICE_MODE_LABEL[mode] : point!.label, amount = total, viaCard = viaTerminal, months = installment;
    startTransition(async () => {
      try {
        const result = await actions.submit({ tableId: noTable ? "" : point!.id, serviceMode: mode, clientRequestId, lines: lines.map(line => line.input), notificationPhone: phone, requestText: orderRequest.trim() || undefined, expectedTotal: total, payNow: pay === "later" || viaCard ? null : pay });
        if ("error" in result) { setError(result.error); setCatalogStale(Boolean(result.refreshCatalog)); }
        else if (viaCard) charge({ orderId: result.orderId, label, amount, installment: months, charging: true })
        else onSuccess({ orderId: result.orderId, label, paid: Boolean(result.paid), paymentError: result.paymentError });
      } catch {
        setError("주문 저장 결과를 확인하지 못했어요. 같은 내용으로 다시 시도해 주세요.");
      }
    });
  }

  const needle = query.trim().toLowerCase();
  const shown = catalog ? (needle
    ? catalog.map(group => ({ ...group, items: group.items.filter(item => item.name.toLowerCase().includes(needle)), soldOut: group.soldOut?.filter(item => item.name.toLowerCase().includes(needle)) }))
    : catalog.filter(group => group.id === category)) : [];
  const shownItems = shown.flatMap(group => group.items);
  const shownSoldOut = shown.flatMap(group => group.soldOut ?? []);

  return <AmDialog open onOpenChange={open => { if (open || pending || card?.charging) return; if (card) finishCard(card); else close(); }} title="직접 주문 받기" size="pos" surface="ops" busy={pending || card?.charging} onCloseAutoFocus={onCloseAutoFocus}
    subtitle={<>
      {counter ? <span className="am-pps-mode" role="radiogroup" aria-label="어디서 먹나요">
        {MODE_OPTIONS.map(([value, text]) => <button key={value} type="button" role="radio" aria-checked={mode === value} disabled={busy} onClick={() => setMode(value)}>{text}</button>)}
      </span> : null}
      {noTable ? <span className="am-pps-callnum">주문 번호로 불러요</span>
        : <select className="am-pps-tsel" aria-label="주문을 넣을 테이블" value={pointId} disabled={busy} onChange={event => { setPointId(event.target.value); setError(""); }}>
          {!pointId ? <option value="">테이블 고르기</option> : null}
          {points.map(candidate => <option key={candidate.id} value={candidate.id}>{candidate.label}</option>)}
        </select>}
      <span>접수 없이 바로 주방 ‘조리 전’에 들어가요</span>
    </>}>
    <div className="am-pps" data-manual-order aria-busy={pending}>
      <section className="am-pps-menu" aria-label="메뉴 고르기">
        {catalog && catalog.length > 1 && !needle ? <div className="am-pps-cats" role="group" aria-label="카테고리">
          {catalog.map(group => <button key={group.id} type="button" aria-pressed={group.id === category} onClick={() => { setCategory(group.id); setActiveItem(undefined); }}>{group.name}</button>)}
        </div> : null}
        <label className="am-pps-search">
          <Search aria-hidden="true" />
          <span className="sr-only">메뉴 이름으로 찾기</span>
          <input type="search" className="am-input" placeholder="메뉴 이름" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <div className="am-pps-grid-wrap">
          {catalog === undefined && !error ? <div className="am-pps-loading" role="status"><span className="am-pps-loading-bar" aria-hidden="true"><span /></span><span>메뉴를 불러오는 중이에요</span></div> : null}
          {catalog?.length === 0 ? <p className="am-ops-muted" role="status">지금 주문할 수 있는 메뉴가 없어요.</p> : null}
          {catalog && needle && !shownItems.length && !shownSoldOut.length ? <p className="am-ops-muted" role="status">‘{query.trim()}’ 메뉴가 없어요.</p> : null}
          <div className="am-pps-grid">
            {shownItems.map(item => {
              const count = counts.get(item.id) ?? 0;
              return <button key={item.id} type="button" className="am-pps-item" data-active={activeItem?.id === item.id || undefined}
                aria-label={`${item.name} ${won(item.price)}${count ? `, ${count}개 담김` : ""}`}
                disabled={busy || catalogStale || full} onClick={() => pressItem(item)}>
                <b>{item.name}</b><span>{won(item.price)}</span>
                {count ? <i aria-hidden="true">{count}</i> : null}
              </button>;
            })}
            {shownSoldOut.map(item => <button key={item.id} type="button" className="am-pps-item" data-soldout disabled aria-label={`${item.name} 품절`}>
              <b>{item.name}</b><span>품절</span>
            </button>)}
          </div>
        </div>
        {activeItem ? <OptionSheet key={activeItem.id} item={activeItem} remaining={remaining} close={() => setActiveItem(undefined)}
          add={line => { changeLines([...lines, line]); setActiveItem(undefined); }} /> : null}
      </section>

      <section className="am-pps-cart" aria-label="담긴 메뉴">
        <div className="am-pps-cart-scroll">
        <div className="am-pps-cart-head"><b>담긴 메뉴</b><span className="am-ops-muted">{lines.length}개 · {units}개</span></div>
        <ul className="am-pps-lines">
          {!lines.length ? <li className="am-pps-empty am-ops-muted">메뉴를 누르면 여기에 담겨요</li> : null}
          {lines.map(line => <li key={line.id}>
            <div><b>{line.name}</b>{line.labels.length ? <span>{line.labels.join(" · ")}</span> : null}</div>
            <Stepper name={line.name} value={line.input.quantity} removable
              maximum={busy ? line.input.quantity : Math.min(POSTPAY_ORDER_MAX_LINE_UNITS, line.input.quantity + remaining)}
              change={quantity => { if (busy) return; changeLines(quantity < 1 ? lines.filter(row => row.id !== line.id) : lines.map(row => row.id === line.id ? { ...row, input: { ...row.input, quantity } } : row)); }} />
            <strong>{won(line.unitPrice * line.input.quantity)}</strong>
          </li>)}
        </ul>
        {full ? <p className="am-ops-muted am-pps-note">한 주문에 최대 20개 항목, 모두 50개까지 담을 수 있어요.</p> : null}
        {/* 요청사항 · 휴대폰 번호 fold under 추가 정보 so the cart shows more lines (2026-12-17, canvas PopupE2 04). */}
        <details className="am-pps-more" open={Boolean(orderRequest || phone || phoneError) || undefined}>
        <summary>추가 정보 <small>요청사항 · 휴대폰 번호</small></summary>
        <label className="am-pps-field">
          <span>주문 요청사항 <small>(선택)</small></span>
          <textarea className="am-input am-pps-request" rows={2} maxLength={POSTPAY_ORDER_MAX_REQUEST_LENGTH} disabled={busy} value={orderRequest}
            placeholder="예: 소스는 따로 담아 주세요" onChange={event => { setOrderRequest(event.target.value); requestId.current = ""; }} />
        </label>
        <label className="am-pps-field">
          <span>휴대폰 번호 <small>(선택)</small></span>
          <input id={id + "-phone"} type="tel" className="am-input" maxLength={30} disabled={busy} value={phone} placeholder="010-0000-0000"
            aria-invalid={Boolean(phoneError)} aria-describedby={id + "-phone-note"}
            onChange={event => { setPhone(event.target.value); setPhoneError(""); requestId.current = ""; }} />
          <small id={id + "-phone-note"} className={phoneError ? "am-pps-error" : "am-ops-muted"} role={phoneError ? "alert" : undefined}>
            {phoneError || "번호를 남기면 ‘조리 완료’ 알림톡을 보낼 수 있어요. 번호는 30일 뒤 지워져요."}
          </small>
        </label>
        </details>
        </div>
        <div className="am-pps-foot">
        <div className="am-pps-pay" role="radiogroup" aria-label="결제 방식">
          {([["later", "나중에 결제"], ...(canPayNow ? [["manual_cash", "지금 받음 · 현금"], ["manual_card", "지금 받음 · 카드"]] as const : [])] as Array<[Pay, string]>).map(([value, label]) =>
            <button key={value} type="button" role="radio" aria-checked={pay === value} disabled={busy} onClick={() => setPay(value)}>{label}</button>)}
        </div>
        <CardInstallmentSelect id={id + "-installment"} variant="pos" value={card ? card.installment : installment} onChange={setInstallment}
          show={viaTerminal && canChooseCardInstallment(terminal, total)} disabled={busy} />
        {viaTerminal && terminal && !card ? <p className="am-ops-muted am-pps-note">주문을 넣은 뒤 {withRoParticle(terminal.name)} 결제해요{terminal.testMode ? " (시험 서버)" : ""}.</p> : null}
        {card ? <p className={card.error ? "am-pps-error" : "am-ops-muted am-pps-note"} role={card.error ? "alert" : "status"}>
          {card.label}에 주문을 넣었어요. {card.charging ? "결제 앱에서 결제하고 있어요."
            : card.approval ? `카드 승인 완료 · 승인번호 ${card.approval.approvalNo}${card.error ? `. 결제 기록을 남기지 못했어요: ${card.error}` : ""}`
            : `카드 결제를 하지 못했어요${card.error ? `: ${card.error}` : ""}. 닫으면 미결제로 남아요.`}
        </p> : null}
        {error ? <p className="am-pps-error" role="alert">{error}</p> : null}
        {catalogStale || (!catalog && error) ? <button type="button" className={amButtonClass({ variant: "outline" })} onClick={refreshCatalog}>{catalogStale ? "담긴 메뉴 비우고 메뉴 다시 불러오기" : "메뉴 다시 불러오기"}</button> : null}
        <div className="am-pps-total"><span>합계</span><strong>{won(total)}</strong></div>
        <button type="button" className={amButtonClass({ variant: "primary" })} data-pos-submit disabled={card ? pending || card.charging : !lines.length || pending || catalogStale || (!noTable && !point)} onClick={submit}>
          {card ? (card.charging ? "결제 앱에서 결제 중…" : pending ? "결제 기록하는 중…" : card.approval ? "결제 기록 다시 하기" : "카드 단말기로 다시 결제")
            : pending ? "주문 넣는 중…" : noTable ? `${mode === "takeout" ? "포장" : "매장"} 주문 넣기${viaTerminal ? "고 카드 결제" : ""}` : !point ? "테이블을 골라 주세요" : viaTerminal ? `${point.label}에 주문 넣고 카드 결제` : `${point.label}에 주문 넣기`}
        </button>
        </div>
      </section>
    </div>
  </AmDialog>;
}
