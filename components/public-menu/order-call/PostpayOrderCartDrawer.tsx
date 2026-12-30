"use client";
import { formatMenuMoney } from "@/lib/menu-ui-copy";
import { translateOrderOption, translateOrderOptionLine } from "@/lib/order-option-copy";
import { useMenuLocale, useMenuText } from "@/components/menu-templates/shared/MenuLocaleScope";

import {
  ArrowLeft,
  Check,
  Minus,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  toggleOrderOption,
  getInitialOrderOptionIds,
  isOrderOptionSelectionValid,
} from "@/lib/order-cart-options";
import { createPortal } from "react-dom";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";

import type {
  OrderCheckoutMode,
  PostpayOrderCatalogItem,
  PostpayOrderCatalogOptionGroup,
} from "./types";

import CustomerOrderHistory from "./CustomerOrderHistory";
import { useCustomerOrderHistory } from "./useCustomerOrderHistory";
import { canCustomerCancelOrder, parsePreviewOrderHistory, type CustomerOrderSnapshot } from "@/lib/customer-order-history";
import type { MenuPreviewDevice } from "@/lib/menu-preview-devices";
import styles from "./PostpayOrderCartDrawer.module.css";
import ui from "./MenuInteractionUI.module.css";
import { MenuOrderIcon, type MenuOrderIconVariant } from "./MenuActionIcons";
import {normalizeOrderPhone,orderCartSignature,TERMINAL_CART_IDLE_MS,TERMINAL_CART_WARNING_MS,type OrderChannel} from "@/lib/order-session-policy";
import {useCustomerOrderAccess} from "./useCustomerOrderAccess";
import OrderPolicyDialog from "./OrderPolicyDialog";
import PrepayResultScreen from "./PrepayResultScreen";
import { openPrepayWindow, type PreparedPrepayWindow } from "./prepay-window";
import type { PrepayReturn } from "@/lib/order-prepay-checkout";
import { getApplicableOrderCustomization, getApplicableOrderOptionGroups, resolveOrderOptionChoices, ORDER_LINE_REQUEST_LIMIT, PRODUCT_OPTION_NAME_LIMIT, isOrderCustomizationValid, readOrderLineText } from "@/lib/menu-order-customization";

type StoredCartLine = {
  menuItemId: string;
  quantity: number;
  optionValueIds: string[];
  productOption?: string | null;
  lineRequest?: string | null;
  optionChoiceIds?: string[];
};

type CartLine = StoredCartLine & {
  key: string;
  name: string;
  unitPrice: number;
  optionNames: string[];
  canEditOptions: boolean;
};

type PostpayOrderCartDrawerProps = {
  optionCopy?: Record<string, string>;
  pointKind?: "table" | "kiosk";
  channel?: OrderChannel;
  orderExpiresAt?: string | null;
  customerPhone?: "required" | "optional" | "hidden";
  iconVariant?: MenuOrderIconVariant;
  open: boolean;
  onClose: () => void;
  menuSiteId: string;
  cartScope: string;
  catalog: PostpayOrderCatalogItem[];
  checkoutMode?: OrderCheckoutMode;
  checkoutModes?: OrderCheckoutMode[];
  prepayReady?: boolean;
  prepayResult?: PrepayReturn | null;
  /** 결과 화면에서 장바구니 · 주문내역을 열 때. */
  onOpen?: () => void;
  previewOnly?: boolean;
  typographyStyle?: CSSProperties;
  interactionStyle?: CSSProperties;
  tableLabel?: string;
  device?: MenuPreviewDevice;
  selectedMenuItemId?: string | null;
  onCountChange: (count: number) => void;
  onItemAdded: (itemName: string) => void;
};


function getLineKey(line: StoredCartLine) {
  return JSON.stringify([line.menuItemId, [...line.optionValueIds].sort(), line.productOption, line.lineRequest,
    ...(line.optionChoiceIds?.length ? [[...line.optionChoiceIds].sort()] : [])]);
}

function selectionHint(t: (key: string, ...values: Array<string | number>) => string, required: boolean, min: number, max: number) {
  if (!required || min < 1) return t("선택 사항 · 최대 {0}개", max);
  if (max <= 1) return t("1개 선택");
  return min === max ? t("{0}개 선택", max) : t("최대 {0}개 선택", max);
}

function getSelectedItemOptionGroups(item: PostpayOrderCatalogItem, selectedIds: ReadonlySet<string>) {
  const column = item.optionGroups.flatMap(group => group.values)
    .find(value => value.priceColumnId && selectedIds.has(value.id));
  return getApplicableOrderOptionGroups(item.customization, column?.priceColumnId);
}

function getSelectedItemCustomization(item: PostpayOrderCatalogItem, selectedIds: ReadonlySet<string>) {
  const column = item.optionGroups.flatMap(group => group.values)
    .find(value => value.priceColumnId && selectedIds.has(value.id));
  return getApplicableOrderCustomization(item.customization, column?.priceColumnId);
}

function hydrateCartLine(
  line: StoredCartLine,
  catalog: PostpayOrderCatalogItem[],
): CartLine | null {
  const item = catalog.find((candidate) => candidate.id === line.menuItemId);
  if (
    !item ||
    !Number.isInteger(line.quantity) ||
    line.quantity < 1 ||
    line.quantity > 20
  )
    return null;
  if (
    !Array.isArray(line.optionValueIds) ||
    new Set(line.optionValueIds).size !== line.optionValueIds.length ||
    item.optionGroups.some(
      (group) =>
        !isOrderOptionSelectionValid(group, new Set(line.optionValueIds)),
    )
  )
    return null;
  const values = item.optionGroups.flatMap((group) => group.values);
  const selected = line.optionValueIds.map((id) =>
    values.find((value) => value.id === id),
  );
  if (selected.some((value) => !value)) return null;
  const customization = getSelectedItemCustomization(item, new Set(line.optionValueIds));
  const priceOption = selected.find(value => value?.priceColumnId);
  let productOption: string | null;
  let lineRequest: string | null;
  try {
    productOption = readOrderLineText(line.productOption, PRODUCT_OPTION_NAME_LIMIT);
    lineRequest = readOrderLineText(line.lineRequest, ORDER_LINE_REQUEST_LIMIT);
  } catch {
    return null;
  }
  if (!isOrderCustomizationValid(customization, productOption, lineRequest)) return null;
  const optionChoiceIds = Array.isArray(line.optionChoiceIds) ? line.optionChoiceIds.filter(id => typeof id === "string") : [];
  const picked = resolveOrderOptionChoices(getSelectedItemOptionGroups(item, new Set(line.optionValueIds)), optionChoiceIds);
  if (!picked) return null;
  return {
    ...line,
    productOption,
    lineRequest,
    optionChoiceIds,
    key: getLineKey({ ...line, productOption, lineRequest, optionChoiceIds }),
    name: item.name,
    unitPrice:
      item.price +
      selected.reduce((sum, value) => sum + (value?.priceDelta ?? 0), 0) + picked.price,
    canEditOptions: Boolean(item.optionGroups.length || customization.choices.length || customization.allowRequest || customization.groups?.length),
    optionNames: [
      ...(priceOption ? [priceOption.name] : []),
      ...selected.flatMap((value) => value && !value.priceColumnId ? [value.name] : []),
      ...picked.lines.map(entry => `${entry.group}: ${entry.choice}${entry.price > 0 ? ` (+${entry.price.toLocaleString("ko-KR")}원)` : ""}`),
      ...(productOption ? [`${customization.title}: ${productOption}`] : []),
      ...(lineRequest ? [`요청사항: ${lineRequest}`] : []),
    ],
  };
}

function getCheckoutModeLabel(mode: OrderCheckoutMode) {
  return mode === "prepay" ? "지금 결제" : "후불 결제";
}

export default function PostpayOrderCartDrawer({
  pointKind = "table",
  channel = "customer",
  orderExpiresAt,
  customerPhone = "required",
  iconVariant = "cart",
  open,
  onClose: closeDrawer,
  menuSiteId,
  cartScope,
  catalog,
  checkoutMode = "postpay",
  checkoutModes,
  prepayReady = false,
  prepayResult = null,
  onOpen,
  previewOnly = false,
  typographyStyle,
  interactionStyle,
  tableLabel = "현재 테이블",
  device,
  selectedMenuItemId = null,
  onCountChange,
  onItemAdded,
  optionCopy,
}: PostpayOrderCartDrawerProps) {
  const t = useMenuText();
  const locale = useMenuLocale();
  const formatPrice = (value: number) => formatMenuMoney(value, locale);
  const optionText = (name: string) => translateOrderOption(name, locale, optionCopy);
  const dialogRef = useRef<HTMLDivElement>(null);
  const tabId = useId();
  const [activeTab, setActiveTab] = useState<"cart" | "history">("cart");
  const [historySurface, setHistorySurface] = useState(false);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [historyState, setHistoryState] = useState<{ scope: string; orders: CustomerOrderSnapshot[] }>({ scope: "", orders: [] });
  const historyKey = `artimenu-preview-order-history:${menuSiteId}:${cartScope}`;
  const liveHistory = useCustomerOrderHistory(menuSiteId, cartScope, open && !previewOnly && historySurface && activeTab === "history", pointKind === "kiosk" ? receiptId : undefined);
  const history = previewOnly ? (historyState.scope === historyKey ? historyState.orders : []) : liveHistory.orders;
  // Saved orders carry the stored Korean names; show the ones still on the menu in the menu language.
  const storedNames = new Map(catalog.flatMap(item => item.sourceName ? [[item.sourceName, item.name] as const] : []));
  const localizedHistory = storedNames.size
    ? history.map(order => ({ ...order, lines: order.lines.map(line => ({ ...line, name: storedNames.get(line.name) ?? line.name })) }))
    : history;
  useEffect(() => {
    if (pointKind !== "kiosk" || !open || !receiptId) return;
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => { clearTimeout(timer); timer = setTimeout(() => {
      setReceiptId(null); setHistorySurface(false); setActiveTab("cart"); closeDrawer();
    }, TERMINAL_CART_IDLE_MS); };
    reset(); window.addEventListener("pointerdown", reset); window.addEventListener("keydown", reset);
    return () => { clearTimeout(timer); window.removeEventListener("pointerdown", reset); window.removeEventListener("keydown", reset); };
  }, [pointKind, open, receiptId, closeDrawer]);

  useEffect(() => {
    if (!previewOnly) return;
    let cancelled = false;
    let orders: CustomerOrderSnapshot[] = [];
    try { orders = parsePreviewOrderHistory(window.sessionStorage.getItem(historyKey)); } catch {}
    queueMicrotask(() => { if (!cancelled) setHistoryState({ scope: historyKey, orders }); });
    return () => { cancelled = true; };
  }, [historyKey, previewOnly]);
  useEffect(() => {
    if (!previewOnly || historyState.scope !== historyKey) return;
    try { window.sessionStorage.setItem(historyKey, JSON.stringify(historyState.orders)); } catch {}
  }, [historyState, historyKey, previewOnly]);

  useEffect(() => {
    if (!open || !historySurface) return;
    const frame = requestAnimationFrame(() => {
      const panel = document.getElementById(`${tabId}-panel`);
      if (panel) panel.scrollTop = 0;
      document.getElementById(`${tabId}-${activeTab}`)?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open, historySurface, activeTab, tabId]);

  function openHistory() {
    setActiveTab("history");
    setHistorySurface(true);
    setMessage("");
  }
  function cancelPreviewOrder(id: string) {
    if (!previewOnly) return;
    setHistoryState(current => current.scope !== historyKey ? current : ({ ...current,
      orders: current.orders.map(order => order.id === id && canCustomerCancelOrder(order.status, order.paymentStatus)
        ? { ...order, status: "cancelled" } : order),
    }));
    setMessage(t("미리보기 주문이 취소되었습니다."));
  }
  async function cancelOrder(id: string) {
    if (previewOnly) { cancelPreviewOrder(id); return; }
    setMessage("");
    const message = await liveHistory.cancel(id);
    if (message) setMessage(t(message));
  }
  function showHistoryExamples() {
    if (!previewOnly || !catalog.length || history.length) return;
    const orders: CustomerOrderSnapshot[] = (["received", "cooking", "served"] as const).map((status, index) => {
      const item = catalog[index % catalog.length];
      return { id: crypto.randomUUID(), orderNumber: 3-index, tableLabel, status,
        createdAt: new Date(Date.now() - index * 600000).toISOString(),
        paymentStatus: status === "served" ? "manual_paid" : "unpaid", example: true,
        totalAmount: item.price, lines: [{ name: item.name, quantity: 1, options: [], unitPrice: item.price }] };
    });
    setHistoryState({ scope: historyKey, orders });
  }
  const storageKey = `${previewOnly ? "artimenu-preview-cart" : "menulink-postpay-cart"}:${menuSiteId}:${cartScope}`;
  const availableCheckoutModes = useMemo(() => {
    const allowed = checkoutModes?.filter(
      (mode, index, modes) => modes.indexOf(mode) === index,
    ) ?? [checkoutMode];
    return allowed.length ? allowed : [checkoutMode];
  }, [checkoutMode, checkoutModes]);
  // 선결제를 실제로 받는 매장(손님 휴대폰): 처음 값은 '지금 결제' (2026-12-14, 시안 CustPrepay 11).
  const prepayOn = prepayReady && !previewOnly && channel === "customer" && availableCheckoutModes.includes("prepay");
  const postpayOn = availableCheckoutModes.includes("postpay");
  const [selectedCheckoutMode, setSelectedCheckoutMode] =
    useState<OrderCheckoutMode>(prepayOn ? "prepay" : "postpay");
  const checkoutChoice: OrderCheckoutMode = prepayOn && (!postpayOn || selectedCheckoutMode === "prepay") ? "prepay" : "postpay";
  const [prepayScreen, setPrepayScreen] = useState(prepayResult && prepayResult.outcome !== "failed" ? prepayResult : null);
  const [prepayDeclined, setPrepayDeclined] = useState(prepayResult?.outcome === "failed" && prepayResult.code !== "CANCELED"
    ? (locale === "ko" && prepayResult.message ? prepayResult.message : t("다른 카드로 다시 결제해 주세요.")) : null);
  const clearPaidCart = useRef(prepayResult?.outcome === "paid");
  useEffect(() => {
    if (!prepayResult) return;
    // 결과는 한 번만 보여 준다: 새로고침해도 다시 뜨지 않게 주소에서 지운다.
    try {
      const url = new URL(window.location.href);
      for (const key of ["prepay", "order", "amount", "method", "code", "message"]) url.searchParams.delete(key);
      window.history.replaceState(window.history.state, "", url);
    } catch {}
    if (prepayResult.outcome === "failed") onOpen?.();
    // 처음 한 번만.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [hydratedScope, setHydratedScope] = useState<string | null>(null);
  const [activeItem, setActiveItem] = useState<PostpayOrderCatalogItem | null>(
    null,
  );
  const [editingLineKey, setEditingLineKey] = useState<string | null>(null);
  const [productOption, setProductOption] = useState<string | null>(null);
  const [lineRequest, setLineRequest] = useState("");
  const [choiceIds, setChoiceIds] = useState<string[]>([]);
  const [selectedOptionIds, setSelectedOptionIds] = useState<Set<string>>(
    new Set(),
  );
  const activeCustomization = activeItem
    ? getSelectedItemCustomization(activeItem, selectedOptionIds)
    : null;
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState(() => prepayResult?.outcome === "failed" && prepayResult.code === "CANCELED" ? t("결제를 취소했어요. 장바구니는 그대로 있어요.") : "");
  const [submitting, setSubmitting] = useState(false);
  const [pendingRequestId, setPendingRequestId] = useState<string | null>(null);
  const [phone,setPhone]=useState("");
  const [repeatOrderId,setRepeatOrderId]=useState<string|null>(null);
  const [idleWarning,setIdleWarning]=useState(false),[cartCleared,setCartCleared]=useState(false);
  const [idleRemainingSeconds,setIdleRemainingSeconds]=useState(TERMINAL_CART_WARNING_MS/1000);
  const access=useCustomerOrderAccess(menuSiteId,channel==="customer",orderExpiresAt,previewOnly);
  const activityKey=`${storageKey}:activity`;
  const lastActivity=useRef(0);
  function touchCart(){lastActivity.current=Date.now();try{(previewOnly?window.sessionStorage:window.localStorage).setItem(activityKey,String(lastActivity.current));}catch{}setIdleWarning(false);}
  useEffect(()=>{
    let value="";if(channel==="customer")try{value=window.sessionStorage.getItem(`${storageKey}:phone`)??"";}catch{}
    const frame=requestAnimationFrame(()=>setPhone(value));return()=>cancelAnimationFrame(frame);
  },[storageKey,channel]);
  useEffect(()=>{
    if(channel!=="terminal"||hydratedScope!==storageKey||!cart.length)return;
    const storage=previewOnly?window.sessionStorage:window.localStorage;
    try{const stored=Number(storage.getItem(activityKey));lastActivity.current=stored>0?Math.min(stored,Date.now()):Date.now();storage.setItem(activityKey,String(lastActivity.current));}catch{lastActivity.current=Date.now();}
    function interact(){if(!idleWarning){lastActivity.current=Date.now();try{storage.setItem(activityKey,String(lastActivity.current));}catch{}}}
    function tick(){if(submitting||pendingRequestId)return;const idle=Date.now()-lastActivity.current;
      if(idle>=TERMINAL_CART_IDLE_MS){setCart([]);setPhone("");setActiveItem(null);setIdleWarning(false);setCartCleared(true);setPendingRequestId(null);try{storage.setItem(storageKey,"[]");storage.removeItem(activityKey);}catch{}onCountChange(0);}
      else if(idle>=TERMINAL_CART_IDLE_MS-TERMINAL_CART_WARNING_MS){
        setIdleRemainingSeconds(Math.max(0,Math.ceil((TERMINAL_CART_IDLE_MS-idle)/1000)));
        setIdleWarning(true);
      }
    }
    const timer=setInterval(tick,1000);tick();
    for(const name of ["pointerdown","keydown","scroll"])document.addEventListener(name,interact,{passive:true,capture:true});
    document.addEventListener("visibilitychange",tick);
    return()=>{clearInterval(timer);for(const name of ["pointerdown","keydown","scroll"])document.removeEventListener(name,interact,true);document.removeEventListener("visibilitychange",tick);};
    // UI callbacks are intentionally excluded; idle duration follows the stored draft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[channel,cart.length,hydratedScope,storageKey,activityKey,previewOnly,submitting,pendingRequestId,idleWarning]);

  useEffect(() => {
    let cancelled = false;
    let nextCart: CartLine[] = [];
    let nextRequestId: string | null = null;
    {
      try {
        const parsed = JSON.parse(
          (previewOnly ? window.sessionStorage : window.localStorage).getItem(
            storageKey,
          ) ?? "[]",
        ) as StoredCartLine[];
        nextCart = Array.isArray(parsed)
          ? parsed.flatMap((line) => hydrateCartLine(line, catalog) ?? [])
          : [];
        const pending=JSON.parse((previewOnly?window.sessionStorage:window.localStorage).getItem(`${storageKey}:pending`)??"null");
        if(pending&&typeof pending.id==="string"&&/^[0-9a-f-]{36}$/i.test(pending.id)&&pending.signature===orderCartSignature(nextCart))nextRequestId=pending.id;
      } catch {}
    }
    queueMicrotask(() => {
      if (cancelled) return;
      setCart(clearPaidCart.current ? [] : nextCart);
      setPendingRequestId(clearPaidCart.current ? null : nextRequestId);
      clearPaidCart.current = false;
      setHydratedScope(storageKey);
    });
    return () => {
      cancelled = true;
    };
  }, [catalog, previewOnly, storageKey]);

  useEffect(() => {
    if (hydratedScope !== storageKey) return;
    const stored = cart.map(
      ({ menuItemId, quantity: lineQuantity, optionValueIds, productOption, lineRequest, optionChoiceIds }) => ({
        menuItemId,
        quantity: lineQuantity,
        optionValueIds,
        productOption,
        lineRequest,
        ...(optionChoiceIds?.length ? { optionChoiceIds } : {}),
      }),
    );
    {
      try {
        (previewOnly ? window.sessionStorage : window.localStorage).setItem(
          storageKey,
          JSON.stringify(stored),
        );
      } catch {}
    }
    onCountChange(cart.reduce((sum, line) => sum + line.quantity, 0));
  }, [cart, hydratedScope, onCountChange, previewOnly, storageKey]);

  useEffect(()=>{
    if(hydratedScope!==storageKey)return;
    try{const storage=previewOnly?window.sessionStorage:window.localStorage;
      if(pendingRequestId)storage.setItem(`${storageKey}:pending`,JSON.stringify({id:pendingRequestId,signature:orderCartSignature(cart)}));
      else storage.removeItem(`${storageKey}:pending`);
    }catch{}
  },[pendingRequestId,cart,hydratedScope,storageKey,previewOnly]);

  useEffect(() => {
    if (!open) {
      queueMicrotask(() => {
        setActiveItem(null);
        setEditingLineKey(null);
        setActiveTab("cart");
        setHistorySurface(false);
      });
      return;
    }
    if (!selectedMenuItemId) return;
    const item = catalog.find(
      (candidate) => candidate.id === selectedMenuItemId,
    );
    if (!item) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setActiveItem(item);
      setEditingLineKey(null);
      setSelectedOptionIds(getInitialOrderOptionIds(item.optionGroups));
      setProductOption(null);
      setLineRequest("");
      setChoiceIds([]);
      setQuantity(1);
      setMessage("");
    });
    return () => {
      cancelled = true;
    };
  }, [catalog, open, selectedMenuItemId]);

  const totalAmount = useMemo(
    () => cart.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0),
    [cart],
  );
  const totalUnits = useMemo(
    () => cart.reduce((sum, line) => sum + line.quantity, 0),
    [cart],
  );
  const activeItemUnitPrice = useMemo(() => {
    if (!activeItem) return 0;
    const selectedValues = activeItem.optionGroups
      .flatMap((group) => group.values)
      .filter((value) => selectedOptionIds.has(value.id));
    const picked = new Set(choiceIds);
    return (
      activeItem.price +
      selectedValues.reduce((sum, value) => sum + value.priceDelta, 0) +
      getSelectedItemOptionGroups(activeItem, selectedOptionIds)
        .flatMap(group => group.choices)
        .reduce((sum, choice) => sum + (picked.has(choice.id) ? choice.price : 0), 0)
    );
  }, [activeItem, selectedOptionIds, choiceIds]);
  const activeChoiceGroups = activeItem ? getSelectedItemOptionGroups(activeItem, selectedOptionIds) : [];

  function toggleChoice(group: (typeof activeChoiceGroups)[number], choiceId: string) {
    const inGroup = group.choices.map(choice => choice.id);
    const selectedInGroup = choiceIds.filter(id => inGroup.includes(id));
    setMessage("");
    if (selectedInGroup.includes(choiceId)) {
      setChoiceIds(choiceIds.filter(id => id !== choiceId));
    } else if (group.max === 1) {
      setChoiceIds([...choiceIds.filter(id => !inGroup.includes(id)), choiceId]);
    } else if (selectedInGroup.length < group.max) {
      setChoiceIds([...choiceIds, choiceId]);
    } else {
      setMessage(t("{0}: 최대 {1}개까지 고를 수 있어요.", optionText(group.name), group.max));
    }
  }

  function resetPendingRequest() {
    touchCart();
    setRepeatOrderId(null);
    setPendingRequestId(null);
    setMessage("");
  }

  function toggleOption(
    group: PostpayOrderCatalogOptionGroup,
    optionId: string,
  ) {
    const next = toggleOrderOption(group, selectedOptionIds, optionId);
    setSelectedOptionIds(next);
    if (activeItem?.customization?.groups?.length) {
      const allowed = new Set(getSelectedItemOptionGroups(activeItem, next).flatMap(entry => entry.choices.map(choice => choice.id)));
      setChoiceIds(current => current.filter(id => allowed.has(id)));
    }
    if (activeItem?.customization?.priceColumnIds) {
      const customization = getSelectedItemCustomization(activeItem, next);
      if (productOption && !customization.choices.includes(productOption)) setProductOption(null);
      if (lineRequest && !customization.allowRequest) setLineRequest("");
      setMessage("");
    }
  }

  function addActiveItem() {
    if (
      !activeItem ||
      activeItem.optionGroups.some(
        (group) => !isOrderOptionSelectionValid(group, selectedOptionIds),
      )
    ) {
      setMessage(t("필수 옵션과 선택 개수를 확인해 주세요."));
      return;
    }
    const customization = getSelectedItemCustomization(activeItem, selectedOptionIds);
    if (!isOrderCustomizationValid(customization, productOption, lineRequest.trim() || null)) {
      setMessage(customization.allowRequest && !customization.priceColumnIds
        ? t("상품 옵션을 선택하거나 요청사항을 입력해 주세요.")
        : t("상품 옵션을 선택해 주세요."));
      return;
    }
    const choiceGroups = getSelectedItemOptionGroups(activeItem, selectedOptionIds);
    const allowedChoiceIds = new Set(choiceGroups.flatMap(group => group.choices.map(choice => choice.id)));
    const optionChoiceIds = choiceIds.filter(id => allowedChoiceIds.has(id));
    const missingGroup = choiceGroups.find(group => group.required && !group.choices.some(choice => optionChoiceIds.includes(choice.id)));
    if (missingGroup) {
      setMessage(t("{0}: 필수 옵션을 골라 주세요.", optionText(missingGroup.name)));
      return;
    }
    const optionValueIds = [...selectedOptionIds].sort();
    const hydrated = hydrateCartLine(
      { menuItemId: activeItem.id, quantity, optionValueIds, productOption, lineRequest, optionChoiceIds },
      catalog,
    );
    if (!hydrated) {
      setMessage(t("메뉴 정보를 다시 확인해 주세요."));
      return;
    }
    const itemName = activeItem.name;
    const workingCart = editingLineKey
      ? cart.filter((line) => line.key !== editingLineKey)
      : cart;
    const existing = workingCart.find((line) => line.key === hydrated.key);
    let nextCart: CartLine[];
    if (existing) {
      const nextQuantity = existing.quantity + quantity;
      const nextUnitCount =
        workingCart.reduce((sum, line) => sum + line.quantity, 0) -
        existing.quantity +
        nextQuantity;
      if (nextQuantity > 20 || nextUnitCount > 50) {
        setMessage(t("한 메뉴는 20개, 장바구니 전체는 50개까지 담을 수 있어요."));
        return;
      }
      nextCart = workingCart.map((line) =>
        line.key === hydrated.key ? { ...line, quantity: nextQuantity } : line,
      );
    } else {
      const nextUnitCount =
        workingCart.reduce((sum, line) => sum + line.quantity, 0) + quantity;
      if (workingCart.length >= 20 || nextUnitCount > 50) {
        setMessage(t("장바구니에는 메뉴 20종, 전체 50개까지 담을 수 있어요."));
        return;
      }
      nextCart = [...workingCart, hydrated];
    }
    setCart(nextCart);
    resetPendingRequest();
    setActiveItem(null);
    setSelectedOptionIds(new Set());
    setChoiceIds([]);
    setQuantity(1);
    if (editingLineKey) {
      setEditingLineKey(null);
      setMessage(t("{0}의 옵션과 수량을 변경했어요.", itemName));
    } else {
      onItemAdded(itemName);
    }
  }

  function changeLineQuantity(key: string, delta: number) {
    setCart((current) =>
      current.flatMap((line) => {
        if (line.key !== key) return line;
        const nextQuantity = line.quantity + delta;
        if (nextQuantity < 1) return line;
        if (nextQuantity > 20 || totalUnits + delta > 50) return line;
        return { ...line, quantity: nextQuantity };
      }),
    );
    resetPendingRequest();
  }

  function removeLine(key: string) {
    setCart((current) => current.filter((line) => line.key !== key));
    resetPendingRequest();
  }

  function beginEditLine(line: CartLine) {
    const item = catalog.find((candidate) => candidate.id === line.menuItemId);
    if (!item) return;
    setActiveItem(item);
    setEditingLineKey(line.key);
    setSelectedOptionIds(new Set(line.optionValueIds));
    setProductOption(line.productOption ?? null);
    setLineRequest(line.lineRequest ?? "");
    setChoiceIds(line.optionChoiceIds ?? []);
    setQuantity(line.quantity);
    setMessage("");
  }

  function onClose() {
    if (pointKind === "kiosk" && cart.length === 0 && !submitting) {
      setReceiptId(null); setHistorySurface(false); setActiveTab("cart"); setMessage("");
    }
    closeDrawer();
  }

  async function submitOrder(confirmedRepeatId: string | null = null) {
    if (cart.length < 1 || submitting) return;
    if(checkoutChoice!=="prepay"&&!availableCheckoutModes.includes("postpay")){setMessage(t("선결제는 준비 중입니다."));return;}
    if(access.expired){setMessage(t("주문 이용 시간이 만료되었습니다. 테이블 QR을 다시 스캔해 주세요."));return;}
    let notificationPhone:string|null=null;
    if(customerPhone!=="hidden"){
      try{notificationPhone=normalizeOrderPhone(phone);}catch{setMessage(t("휴대폰 번호를 확인해 주세요."));return;}
      if(customerPhone==="required"&&!notificationPhone){setMessage(t("휴대폰 번호를 입력해 주세요."));return;}
    }
    if (checkoutChoice === "prepay") { await startPrepay(notificationPhone); return; }
    const signature=orderCartSignature(cart);
    if (previewOnly) {
      const previous=history.find(order=>order.status!=="cancelled");
      if(previous?.cartSignature===signature&&confirmedRepeatId!==previous.id){setRepeatOrderId(previous.id);return;}
      const order: CustomerOrderSnapshot = {
        cartSignature:signature,
        id: crypto.randomUUID(), orderNumber: Math.max(0, ...history.map(order => order.orderNumber)) + 1,
        tableLabel, createdAt: new Date().toISOString(), status: "received", paymentStatus: "unpaid", totalAmount,
        lines: cart.map(line => ({ name: line.name, quantity: line.quantity, options: line.optionNames, unitPrice: line.unitPrice })),
      };
      setHistoryState(current => ({ scope: historyKey, orders: [order, ...(current.scope === historyKey ? current.orders : [])] }));
      if (window.parent !== window) window.parent.postMessage({ type: "artimenu-preview-order", order }, window.location.origin);
      setCart([]);
      setActiveTab("history");
      setHistorySurface(true);
      setMessage(t("미리보기 주문이 접수되었습니다. 실제 매장에는 전송되지 않습니다."));
      if(channel==="customer")try{window.sessionStorage.setItem(`${storageKey}:phone`,phone);}catch{}
      return;
    }
    const requestId = pendingRequestId ?? crypto.randomUUID();
    setPendingRequestId(requestId);
    setSubmitting(true);
    setMessage("");
    try {
      const result = await fetch("/api/public-menu/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          menuSiteId,
          clientRequestId: requestId,
          requestText: "",
          notificationPhone,
          repeatOrderId:confirmedRepeatId,
          lines: cart.map(
            ({ menuItemId, quantity: lineQuantity, optionValueIds, productOption, lineRequest, optionChoiceIds }) => ({
              ...(menuItemId.startsWith("course:")
                ? { menuCategoryId: menuItemId.slice(7) }
                : { menuItemId }),
              quantity: lineQuantity,
              optionValueIds,
              productOption,
              lineRequest,
              ...(optionChoiceIds?.length ? { optionChoiceIds } : {}),
            }),
          ),
        }),
      });
      const body = (await result.json()) as {
        ok?: boolean;
        message?: string;
        code?: string;
        repeatOrderId?: string;
        order?: { orderId?: string; orderNumber?: number };
      };
      if(body.code==="ORDER_REPEAT_CONFIRM"&&body.repeatOrderId){setPendingRequestId(null);setRepeatOrderId(body.repeatOrderId);return;}
      if(body.code==="ORDER_ACCESS_EXPIRED")access.expire();
      if (!result.ok || !body.ok) {
        if (result.status < 500) setPendingRequestId(null);
        throw new Error(body.message || t("주문을 전송하지 못했습니다."));
      }
      if (pointKind === "kiosk") setReceiptId(body.order?.orderId ?? null);
      setCart([]);
      setPendingRequestId(null);
      setActiveTab("history");
      setHistorySurface(true);
      liveHistory.refresh();
      setMessage(t("주문 {0}번이 접수되었습니다.", body.order?.orderNumber ?? ""));
      // Shared tablets/kiosks never keep a number for the next customer (2026-12-14).
      if(channel==="customer")try{window.sessionStorage.setItem(`${storageKey}:phone`,phone);}catch{}
      else setPhone("");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : t("주문을 전송하지 못했습니다."),
      );
    } finally {
      setSubmitting(false);
    }
  }

  /** 지금 결제: 서버가 금액을 정해 결제 시도를 만들고, 토스 결제창을 연다. 결과는 메뉴판 주소로 돌아온다. */
  async function startPrepay(notificationPhone: string | null) {
    setSubmitting(true);
    setMessage("");
    setPrepayDeclined(null);
    try {
      // 누를 때마다 새 요청 번호: 장바구니가 바뀌어도 예전 금액의 결제 시도를 다시 쓰지 않는다.
      const result = await fetch("/api/public-menu/orders/prepay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          menuSiteId, clientRequestId: crypto.randomUUID(), requestText: "", notificationPhone,
          lines: cart.map(({ menuItemId, quantity: lineQuantity, optionValueIds, productOption, lineRequest, optionChoiceIds }) => ({
            ...(menuItemId.startsWith("course:") ? { menuCategoryId: menuItemId.slice(7) } : { menuItemId }),
            quantity: lineQuantity, optionValueIds, productOption, lineRequest,
            ...(optionChoiceIds?.length ? { optionChoiceIds } : {}),
          })),
        }),
      });
      const body = (await result.json().catch(() => ({}))) as { ok?: boolean; code?: string; message?: string; payment?: PreparedPrepayWindow };
      if (body.code === "ORDER_ACCESS_EXPIRED") access.expire();
      if (!result.ok || !body.ok || !body.payment) throw new Error(body.message || t("결제창을 열지 못했어요. 다시 시도해 주세요."));
      try { window.sessionStorage.setItem(`${storageKey}:phone`, phone); } catch {}
      setMessage(t("결제창을 여는 중…"));
      const opened = await openPrepayWindow(body.payment);
      if (opened === "closed") setMessage(t("결제를 취소했어요. 장바구니는 그대로 있어요."));
      else if (opened === "error") setMessage(t("결제창을 열지 못했어요. 다시 시도해 주세요."));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("결제창을 열지 못했어요. 다시 시도해 주세요."));
    } finally {
      setSubmitting(false);
    }
  }

  function closeItemSheet() {
    setActiveItem(null);
    setEditingLineKey(null);
    setSelectedOptionIds(new Set());
    setChoiceIds([]);
    setQuantity(1);
    if (!editingLineKey) onClose();
  }

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() =>
      dialogRef.current
        ?.querySelector<HTMLElement>(
          "button:not([disabled]),input:not([disabled])",
        )
        ?.focus(),
    );
    const onKey = (event: KeyboardEvent) => {
      // Native policy dialogs own focus and Escape while they are in the top layer.
      if (document.querySelector("dialog[open]")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const nodes = [
        ...(dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex="0"]',
        ) ?? []),
      ].filter((el) => el.getClientRects().length);
      const first = nodes[0],
        last = nodes.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = old;
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
    // The parent supplies a fresh close callback; dialog lifetime follows selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeItem?.id]);

  const policyDialogs=<>
    {prepayScreen ? <PrepayResultScreen result={prepayScreen} tableLabel={tableLabel} style={interactionStyle}
      onHistory={() => { setPrepayScreen(null); onOpen?.(); openHistory(); }}
      onCart={() => { setPrepayScreen(null); setActiveTab("cart"); onOpen?.(); }}
      onClose={() => setPrepayScreen(null)} /> : null}
    <OrderPolicyDialog open={access.warning||access.showExpired} title={t(access.expired?"주문 이용 시간 만료":"주문 이용 시간 연장")} style={interactionStyle} onDismiss={access.dismiss}>
      <p>{t(access.expired?"추가 주문을 하시려면 테이블 QR을 다시 스캔해 주세요. 기존 주문내역은 계속 확인할 수 있습니다.":"주문 이용 시간이 곧 만료됩니다. 1시간 연장하시겠습니까?")}</p>
      {access.error?<p role="status">{t(access.error)}</p>:null}
      {!access.expired?<button type="button" className={`${ui.primary} w-full px-4 py-3`} disabled={access.renewing} onClick={access.renew}>{t(access.renewing?"연장 중…":"1시간 연장")}</button>:null}
      <button type="button" className={`${ui.secondary} w-full px-4 py-3`} onClick={access.dismiss}>{t("메뉴판 계속 보기")}</button>
    </OrderPolicyDialog>
    <OrderPolicyDialog open={idleWarning||cartCleared} title={t(cartCleared?"장바구니를 비웠습니다":"장바구니 자동 초기화 안내")} style={interactionStyle} onDismiss={()=>{if(cartCleared)setCartCleared(false);else touchCart();}}>
      <p>{t(cartCleared?"오랫동안 조작하지 않아 미주문 상품을 비웠습니다. 이미 접수된 주문은 유지됩니다.":"미주문 상품이 곧 비워집니다. 계속 이용하시겠습니까?")}</p>
      {!cartCleared?<div role="timer" aria-label={t("초기화까지 남은 시간")} aria-live="off" className="text-center">
        <p className="text-xs text-zinc-500">{t("초기화까지 남은 시간")}</p>
        <p className="mt-1 text-4xl font-semibold leading-none tabular-nums tracking-tight">{String(Math.floor(idleRemainingSeconds/60)).padStart(2,"0")}:{String(idleRemainingSeconds%60).padStart(2,"0")}</p>
      </div>:null}
      <button type="button" className={`${ui.primary} w-full px-4 py-3`} onClick={()=>{if(cartCleared)setCartCleared(false);else touchCart();}}>{t(cartCleared?"확인":"계속 이용하기")}</button>
    </OrderPolicyDialog>
    <OrderPolicyDialog open={Boolean(repeatOrderId)} title={t("동일한 주문 확인")} style={interactionStyle} onDismiss={()=>setRepeatOrderId(null)}>
      <p>{t("동일한 메뉴와 수량으로 주문하셨습니다. 다시 주문하시겠습니까?")}</p>
      <button type="button" className={`${ui.primary} w-full px-4 py-3`} onClick={()=>{const id=repeatOrderId;setRepeatOrderId(null);void submitOrder(id);}}>{t("다시 주문하기")}</button>
      <button type="button" className={`${ui.secondary} w-full px-4 py-3`} onClick={()=>setRepeatOrderId(null)}>{t("돌아가기")}</button>
    </OrderPolicyDialog>
  </>;
  if (!open) return policyDialogs;

  if (activeItem) {
    return <>{policyDialogs}{createPortal(
      <div
        ref={dialogRef}
        style={{ ...typographyStyle, ...interactionStyle }}
        className={`${ui.typography} fixed inset-0 z-[1200] flex items-end justify-center bg-zinc-950/35 text-zinc-950`}
        role="dialog"
        aria-modal="true"
        aria-label={t("{0} 담기", activeItem.name)}
      >
        <button
          type="button"
          className="absolute inset-0 cursor-default"
          aria-label={t("메뉴 담기 닫기")}
          onClick={closeItemSheet}
        />
        <section className="relative z-10 mx-auto max-h-[72dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-3 shadow-none">
          <div
            className={ui.handle}
            aria-hidden="true"
          />
          <div className="mt-4 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold">{activeItem.name}</p>
              <p className="mt-1 text-sm font-medium text-zinc-500">
                {formatPrice(activeItemUnitPrice)}
              </p>
            </div>
            <button
              type="button"
              className={ui.close}
              aria-label={t("메뉴 담기 닫기")}
              onClick={closeItemSheet}
            >
              <X aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5 space-y-4">
            {activeItem.optionGroups.map((group) => (
              <fieldset
                key={group.id}
                className="border-0 border-b border-zinc-200 px-0 pb-4"
              >
                <legend className="px-1 text-sm font-semibold">
                  {optionText(group.name)}{" "}
                  {group.isRequired ? (
                    <span className="text-zinc-500">{t("필수")}</span>
                  ) : null}
                </legend>
                <p className="mb-3 text-xs font-medium text-zinc-400">
                  {selectionHint(t, group.isRequired, group.minSelections, group.maxSelections)}</p>
                <div className="space-y-2">
                  {group.values.map((value) => {
                    const selected = selectedOptionIds.has(value.id);
                    return (
                      <button
                        key={value.id}
                        type="button"
                        className={`flex w-full items-center justify-between rounded-lg border px-3 py-3 text-left text-sm font-medium ${selected ? ui.primary : "border-zinc-200"}`}
                        aria-pressed={selected}
                        onClick={() => toggleOption(group, value.id)}
                      >
                        <span>{optionText(value.name)}</span>
                        <span>
                          {value.priceColumnId ? (
                            formatPrice(activeItem.price + value.priceDelta)
                          ) : value.priceDelta > 0 ? (
                            `+${formatPrice(value.priceDelta)}`
                          ) : selected ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            ""
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
            {activeCustomization && activeCustomization.choices.length > 0 && (
              <fieldset className="space-y-2 border-0 border-b border-zinc-200 pb-4">
                <legend className="mb-2 px-1 text-sm font-semibold">
                  {optionText(activeCustomization.title)}
                  {activeCustomization.priceColumnIds && <span className="ml-2 text-zinc-500">{t("필수")}</span>}
                </legend>
                {activeCustomization.choices.map(choice => (
                  <button key={choice} type="button" aria-pressed={productOption === choice}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-3 text-left text-sm font-medium ${productOption === choice ? ui.primary : "border-zinc-200"}`}
                    onClick={() => { setProductOption(productOption === choice ? null : choice); setMessage(""); }}>
                    {optionText(choice)}
                    {productOption === choice && <Check aria-hidden="true" className="h-4 w-4" />}
                  </button>
                ))}
              </fieldset>
            )}
            {activeChoiceGroups.map(group => (
              <fieldset key={group.id} className="border-0 border-b border-zinc-200 px-0 pb-4" data-order-option-group>
                <legend className="px-1 text-sm font-semibold">
                  {optionText(group.name)}{" "}
                  {group.required ? <span className="text-zinc-500">{t("필수")}</span> : null}
                </legend>
                <p className="mb-3 text-xs font-medium text-zinc-400">
                  {selectionHint(t, group.required, group.required ? 1 : 0, group.max)}</p>
                <div className="space-y-2">
                  {group.choices.map(choice => {
                    const selected = choiceIds.includes(choice.id);
                    return (
                      <button key={choice.id} type="button" aria-pressed={selected}
                        className={`flex w-full items-center justify-between rounded-lg border px-3 py-3 text-left text-sm font-medium ${selected ? ui.primary : "border-zinc-200"}`}
                        onClick={() => toggleChoice(group, choice.id)}>
                        <span>{optionText(choice.name)}</span>
                        <span>{choice.price > 0 ? `+${formatPrice(choice.price)}` : selected ? <Check aria-hidden="true" className="h-4 w-4" /> : ""}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
            {activeCustomization?.allowRequest && (
              <label className="grid gap-2 text-sm font-semibold">
                {t("요청사항")}
                <input value={lineRequest} maxLength={ORDER_LINE_REQUEST_LIMIT}
                  className="w-full min-w-0 rounded-lg border border-zinc-200 px-3 py-3"
                  onChange={event => { setLineRequest(event.target.value); setMessage(""); }} />
              </label>
            )}
            <div className="flex items-center justify-between border-y border-zinc-100 py-4">
              <span className="text-sm font-semibold">{t("수량")}</span>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  className={`${ui.quantity} border border-zinc-200 p-2`}
                  aria-label={t("수량 줄이기")}
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-5 text-center font-semibold">
                  {quantity}
                </span>
                <button
                  type="button"
                  className={`${ui.quantity} border border-zinc-200 p-2`}
                  aria-label={t("수량 늘리기")}
                  onClick={() => setQuantity(Math.min(20, quantity + 1))}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
            <button
              type="button"
              className={`${ui.primary} w-full px-5 py-3.5 text-sm`}
              onClick={addActiveItem}
            >
              {editingLineKey
                ? t("변경사항 저장")
                : t("{0} · 장바구니 담기", formatPrice(activeItemUnitPrice * quantity))}
            </button>
            {message ? (
              <p
                className="rounded-lg bg-zinc-100 p-4 text-sm font-medium"
                role="status"
              >
                {message}
              </p>
            ) : null}
          </div>
        </section>
      </div>,
      document.body,
    )}</>;
  }

  return <>{policyDialogs}{createPortal(
    <div
      className={styles.backdrop}
      style={interactionStyle}
      data-device={device ?? "auto"}
      data-empty={cart.length || historySurface ? "false" : "true"}
      data-menu-cart=""
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div ref={dialogRef} className={`${styles.panel} ${ui.typography}`} role="dialog" aria-modal="true" aria-label={activeTab === "history" ? t("주문내역") : t("장바구니")}>
        {cart.length > 0 || historySurface ? <header className={styles.header}>
          <button type="button" className={styles.back} onClick={onClose} aria-label={t("메뉴판으로 돌아가기")} data-cart-back>
            <ArrowLeft aria-hidden="true" strokeWidth={1.7} />
          </button>
          <div className={styles.heading}>
            <h2>{activeTab === "history" ? t("주문내역") : t("장바구니")}</h2>
            <p data-cart-table>{tableLabel}</p>
          </div>
          <span className={styles.count}>{activeTab === "history" ? t("{0}건", history.length) : `${totalUnits}/50`}</span>
        </header> : null}

        {(cart.length > 0 || historySurface) ? <div className={styles.tabs} role="tablist" aria-label={t("주문 메뉴")}
          onKeyDown={event => {
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
            event.preventDefault();
            const next = event.key === "Home" ? "cart" : event.key === "End" ? "history" : activeTab === "cart" ? "history" : "cart";
            setActiveTab(next); setHistorySurface(true); setMessage("");
            event.currentTarget.querySelector<HTMLButtonElement>(`[data-tab="${next}"]`)?.focus();
          }}>
          {(["cart", "history"] as const).map(tab => <button key={tab} type="button" role="tab" data-tab={tab}
            id={`${tabId}-${tab}`} aria-selected={activeTab === tab} aria-controls={`${tabId}-panel`} tabIndex={activeTab === tab ? 0 : -1}
            onClick={() => { setActiveTab(tab); setHistorySurface(true); setMessage(""); }}>
            {tab === "cart" ? t("장바구니{0}", totalUnits ? ` (${totalUnits})` : "") : t("주문내역")}
          </button>)}
        </div> : null}
        <div className={styles.body} id={`${tabId}-panel`}
          role={(cart.length > 0 || historySurface) ? "tabpanel" : undefined}
          aria-labelledby={(cart.length > 0 || historySurface) ? `${tabId}-${activeTab}` : undefined}>

          <div className="space-y-6">
            {pointKind === "kiosk" && activeTab === "history" && !cart.length ? <button type="button" className={styles.historyLink} onClick={onClose}>{t("처음으로 · 새 주문 시작")}</button> : null}
            {activeTab === "history" ? <CustomerOrderHistory optionCopy={optionCopy} orders={localizedHistory} onCancel={cancelOrder} onExamples={previewOnly ? showHistoryExamples : undefined}
              previewOnly={previewOnly} loading={!previewOnly && liveHistory.loading} error={previewOnly ? "" : liveHistory.error}
              pendingId={liveHistory.pendingId} hasMore={!previewOnly && liveHistory.hasMore} onRefresh={liveHistory.refresh} /> : cart.length ? (
              <>
                <section>
                  <div className="divide-y divide-zinc-200">
                    {cart.map((line) => (
                      <div key={line.key} className="py-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold">{line.name}</p>
                            {line.optionNames.length ? (
                              <p className="mt-1 text-xs font-medium text-zinc-400">
                                {line.optionNames.map(option => translateOrderOptionLine(option, locale, optionCopy)).join(", ")}
                              </p>
                            ) : null}
                          </div>
                          <p className="text-sm font-semibold">
                            {formatPrice(line.unitPrice * line.quantity)}
                          </p>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-1">
                            {line.canEditOptions ? (
                              <button
                                type="button"
                                className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100"
                                onClick={() => beginEditLine(line)}
                              >
                                <Pencil
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />{" "}
                                {t("옵션 변경")}</button>
                            ) : null}
                            <button
                              type="button"
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950"
                              aria-label={t("{0} 삭제", line.name)}
                              onClick={() => removeLine(line.key)}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              className={`${ui.quantity} border border-zinc-200 p-2 disabled:cursor-not-allowed disabled:opacity-35`}
                              aria-label={t("{0} 수량 줄이기", line.name)}
                              disabled={line.quantity <= 1}
                              onClick={() => changeLineQuantity(line.key, -1)}
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="text-sm font-semibold">
                              {line.quantity}
                            </span>
                            <button
                              type="button"
                              className={`${ui.quantity} border border-zinc-200 p-2`}
                              aria-label={t("{0} 수량 늘리기", line.name)}
                              onClick={() => changeLineQuantity(line.key, 1)}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
                <button
                  type="button"
                  className={`${ui.secondary} flex w-full items-center justify-center gap-2 px-5 py-3.5 text-sm`}
                  onClick={onClose}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" /> {t("메뉴 더 담기")}</button>
                <div className="flex items-center justify-between text-lg font-semibold">
                  <span>{t("최종 주문 금액")}</span>
                  <span>{formatPrice(totalAmount)}</span>
                </div>
                {prepayDeclined ? <div role="alert" className="rounded-xl bg-[#FDEEEE] p-4 text-sm leading-relaxed text-[#B00020]">
                  <b className="block">{t("결제가 되지 않았어요")}</b>{prepayDeclined}
                </div> : null}
                {prepayOn ? <section>
                  <h3 className="text-sm font-semibold">{t("결제 방식")}</h3>
                  {postpayOn ? (
                    <div className="mt-3 grid grid-cols-2 rounded-lg bg-zinc-100 p-1" role="group" aria-label={t("결제 방식 선택")}>
                      {(["prepay", "postpay"] as const).map((mode) => (
                        <button key={mode} type="button" aria-pressed={checkoutChoice === mode}
                          className={`rounded-lg px-3 py-3 text-sm font-semibold transition-colors ${checkoutChoice === mode ? "bg-white text-zinc-950" : "text-zinc-500"}`}
                          onClick={() => { setSelectedCheckoutMode(mode); setMessage(""); setPrepayDeclined(null); }}>
                          {t(mode === "prepay" ? "지금 결제" : "매장에서 결제")}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center justify-between border-y border-zinc-200 py-3 text-sm font-normal">
                      <span>{t("지금 결제")}</span>
                      <span className="text-zinc-500">{t("카드 · 간편결제")}</span>
                    </div>
                  )}
                  <p className="mt-2 text-xs font-medium leading-relaxed text-zinc-500">
                    {t(checkoutChoice === "prepay" ? "휴대폰에서 결제를 마치면 주문이 들어가요." : "지금 주문하고 매장에서 나중에 결제해요.")}
                  </p>
                </section> : <section>
                  <h3 className="text-sm font-semibold">{t("결제 방식")}</h3>
                  {availableCheckoutModes.length > 1 ? (
                    <div
                      className="mt-3 grid grid-cols-2 rounded-lg bg-zinc-100 p-1"
                      role="group"
                      aria-label={t("결제 방식 선택")}
                    >
                      {availableCheckoutModes.map((mode) => {
                        const selected = mode === selectedCheckoutMode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            aria-pressed={selected}
                            disabled={mode === "prepay"}
                            className={`rounded-lg px-3 py-3 text-sm font-semibold transition-colors ${selected ? "bg-white text-zinc-950" : "text-zinc-500"}`}
                            onClick={() => {
                              setSelectedCheckoutMode(mode);
                              setMessage("");
                            }}
                          >
                            {mode === "prepay"
                              ? t("선결제 · 준비 중")
                              : t(getCheckoutModeLabel(mode))}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center justify-between border-y border-zinc-200 py-3 text-sm font-normal">
                      <span>{t(availableCheckoutModes.includes("postpay")?"매장에서 결제":"선결제 · 준비 중")}</span>
                      <span className="text-zinc-500">{t(availableCheckoutModes.includes("postpay")?"후불 결제":"실제 결제는 아직 제공하지 않습니다.")}</span>
                    </div>
                  )}
                  <p className="mt-2 text-xs font-medium leading-relaxed text-zinc-500">
                    {!availableCheckoutModes.includes("postpay")
                      ? t("선결제는 준비 중입니다.") : selectedCheckoutMode === "prepay"
                      ? t("휴대폰에서 바로 결제한 뒤 주문을 전송합니다.")
                      : t("지금 주문하고 매장에서 나중에 결제합니다.")}
                  </p>
                </section>}
                {customerPhone!=="hidden"?<label className="block space-y-2 text-sm font-medium">
                  <span>{t("휴대폰 번호")} {customerPhone==="required"?t("필수"):t("선택")}</span>
                  <input type="tel" inputMode="tel" autoComplete="tel" maxLength={30} value={phone} aria-required={customerPhone==="required"}
                    className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-base" placeholder="010-0000-0000"
                    onChange={event=>{
                      // Keep an uncertain submission's request ID when the contact is edited.
                      setPhone(event.target.value);touchCart();setRepeatOrderId(null);setMessage("");
                    }}/>
                  <span className="block text-xs font-normal leading-relaxed text-zinc-500">{t("이 주문의 확인과 조리 완료 알림(카카오 알림톡)에만 쓰는 번호입니다. 주문일로부터 30일이 지나면 지웁니다.")}</span>
                </label>:null}
                {access.expired?<p role="status" className="rounded-xl bg-zinc-100 p-4 text-sm">{t("주문 이용 시간이 만료되었습니다. 테이블 QR을 다시 스캔해 주세요.")}</p>:null}
                <button
                  type="button"
                  className={`${ui.primary} w-full px-5 py-3.5 text-sm disabled:opacity-50`}
                  disabled={submitting||access.expired||(!prepayOn&&!availableCheckoutModes.includes("postpay"))}
                  onClick={()=>void submitOrder()}
                >
                  {prepayOn
                    ? (checkoutChoice === "prepay"
                      ? (submitting ? t("결제창을 여는 중…") : prepayDeclined ? t("다시 결제하기") : t("{0} 결제하고 주문하기", formatPrice(totalAmount)))
                      : (submitting ? t("주문 전송 중…") : t("주문하기")))
                  : submitting
                    ? t("주문 전송 중…")
                    : !availableCheckoutModes.includes("postpay")
                      ? t("선결제 · 준비 중")
                    : selectedCheckoutMode === "prepay"
                      ? t("{0} 결제하기", formatPrice(totalAmount))
                      : t("후불로 주문하기")}
                </button>
                {prepayOn && postpayOn && prepayDeclined && checkoutChoice === "prepay" ? <button type="button" className={`${ui.secondary} w-full px-5 py-3.5 text-sm`}
                  onClick={() => { setSelectedCheckoutMode("postpay"); setPrepayDeclined(null); setMessage(""); }}>{t("매장에서 결제로 바꾸기")}</button> : null}
              </>
            ) : (
              <div className={styles.empty}>
                <MenuOrderIcon variant={iconVariant} purpose="view" className="h-8 w-8 text-zinc-400" strokeWidth={1.5} />
                <h3 className="mt-5 text-xl font-semibold">
                  {t("장바구니가 비어 있어요")}</h3>
                <p className="mt-2 text-sm font-medium text-zinc-500">
                  {t("메뉴판에서 원하는 메뉴를 담아보세요.")}</p>
                <button
                  type="button"
                  className={`${ui.primary} mt-6 px-6 py-3 text-sm`}
                  onClick={onClose}
                >
                  {t("메뉴 보러 가기")}</button>
                {!historySurface ? <button type="button" className={styles.historyLink} onClick={openHistory}>{t("주문내역 보기")}</button> : null}
              </div>
            )}
            {message ? (
              <p
                className="rounded-lg bg-zinc-100 p-4 text-sm font-medium"
                role="status"
              >
                {message}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )}</>;
}
