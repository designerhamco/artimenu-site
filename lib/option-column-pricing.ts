/**
 * 옵션 컬럼(HOT / ICE)을 쓰는 카테고리의 가격 규칙 (2026-12-29).
 * 기본 가격 칸은 없고, 컬럼 가격을 하나 이상 넣는다. 예전에 기본 가격만 넣어 둔 메뉴는 채울 때까지 그대로 보인다.
 */
type ColumnPrice = { priceColumnId: string; price?: number | string | null };

const hasPrice = (value: ColumnPrice) => value.price != null && String(value.price).trim() !== "";

export function getOptionColumnPriceState({ values, savedValues = [], basePrice, basePriceLabel }: {
  /** Current prices, one entry per column the category shows. */
  values: readonly ColumnPrice[];
  /** Prices stored before this edit. */
  savedValues?: readonly ColumnPrice[];
  basePrice: number | string | null | undefined;
  basePriceLabel?: string | null;
}): "priced" | "base-only" | "missing" {
  if (values.some(hasPrice)) return "priced";
  const columnIds = new Set(values.map(value => value.priceColumnId));
  // A menu that already had column prices cannot silently fall back to its hidden base price.
  if (savedValues.some(value => columnIds.has(value.priceColumnId) && hasPrice(value))) return "missing";
  return Number(basePrice) > 0 || basePriceLabel?.trim() ? "base-only" : "missing";
}

/** '모든 옵션에 같은 가격 넣기'가 채울 가격: 먼저 적은 옵션 가격, 없으면 예전 기본 가격. */
export function getOptionColumnFillPrice(values: readonly ColumnPrice[], basePrice: number | string | null | undefined) {
  const first = values.find(value => Number(value.price) > 0)?.price;
  const price = Number(first ?? basePrice);
  return Number.isFinite(price) && price > 0 ? price : null;
}
