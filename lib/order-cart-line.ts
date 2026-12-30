/*
 * 장바구니 한 줄의 검사와 금액 (2026-12-30). 손님 화면과 서버의 금액 확인이 같은 계산을 쓴다.
 */
import type { PostpayOrderCatalogItem } from "@/components/public-menu/order-call/types";
import { isOrderOptionSelectionValid } from "./order-cart-options";
import { getApplicableOrderCustomization, getApplicableOrderOptionGroups, isOrderCustomizationValid, ORDER_LINE_REQUEST_LIMIT, PRODUCT_OPTION_NAME_LIMIT, readOrderLineText, resolveOrderOptionChoices } from "./menu-order-customization";
import type { PostpayOrderLineInput } from "./postpay-order-payload";

export type StoredCartLine = {
  menuItemId: string;
  quantity: number;
  optionValueIds: string[];
  productOption?: string | null;
  lineRequest?: string | null;
  optionChoiceIds?: string[];
};

export type CartLine = StoredCartLine & {
  key: string;
  name: string;
  unitPrice: number;
  optionNames: string[];
  canEditOptions: boolean;
};

function getLineKey(line: StoredCartLine) {
  return JSON.stringify([line.menuItemId, [...line.optionValueIds].sort(), line.productOption, line.lineRequest,
    ...(line.optionChoiceIds?.length ? [[...line.optionChoiceIds].sort()] : [])]);
}

export function getSelectedItemOptionGroups(item: PostpayOrderCatalogItem, selectedIds: ReadonlySet<string>) {
  const column = item.optionGroups.flatMap(group => group.values)
    .find(value => value.priceColumnId && selectedIds.has(value.id));
  return getApplicableOrderOptionGroups(item.customization, column?.priceColumnId);
}

export function getSelectedItemCustomization(item: PostpayOrderCatalogItem, selectedIds: ReadonlySet<string>) {
  const column = item.optionGroups.flatMap(group => group.values)
    .find(value => value.priceColumnId && selectedIds.has(value.id));
  return getApplicableOrderCustomization(item.customization, column?.priceColumnId);
}

export function hydrateCartLine(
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

/** 주문으로 받은 줄들의 지금 금액. 목록에 없거나 고를 수 없게 된 줄이 있으면 null. */
export function quoteOrderLines(lines: PostpayOrderLineInput[], catalog: PostpayOrderCatalogItem[]): number | null {
  let total = 0;
  for (const { menuItemId, menuCategoryId, ...line } of lines) {
    const hydrated = hydrateCartLine({ ...line, menuItemId: menuItemId ?? `course:${menuCategoryId}` }, catalog);
    if (!hydrated) return null;
    total += hydrated.unitPrice * hydrated.quantity;
  }
  return total;
}
