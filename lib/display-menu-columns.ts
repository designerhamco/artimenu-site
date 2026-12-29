/**
 * 디스플레이 전체 메뉴형의 두 열 나누기. 손님 화면(DisplayMenuA)과 편집기의 '메뉴가 많아요' 안내가 같은 계산을 쓴다.
 * 카테고리는 쪼개지 않고, 두 열의 높이가 가장 비슷해지는 조합을 고른다.
 */
export function getDisplayCategoryWeight({ itemCount, extraRows = 0, categoryGapWeight, fontSizeScale = 1 }: {
  itemCount: number;
  extraRows?: number;
  categoryGapWeight: number;
  fontSizeScale?: number;
}) {
  const fontWeightScale = 1 + (Math.min(Math.max(fontSizeScale, 0.88), 1.16) - 1) * 0.45;
  return 0.86 * fontWeightScale + itemCount * 0.82 * fontWeightScale + extraRows
    + Math.max(0, itemCount - 1) * 0.14 + Math.max(0, itemCount - 8) * 0.18 + categoryGapWeight;
}

export function splitDisplayColumns<T extends { itemCount: number; weight: number }>(blocks: readonly T[]): [T[], T[]] {
  if (blocks.length <= 1) return [[...blocks], []];

  const maxMask = 1 << blocks.length;
  let best: [T[], T[]] = [[...blocks], []];
  let bestScore = Number.POSITIVE_INFINITY;
  const sum = (column: T[], key: "itemCount" | "weight") => column.reduce((total, block) => total + block[key], 0);

  for (let mask = 1; mask < maxMask - 1; mask += 1) {
    const left = blocks.filter((_, index) => (mask & (1 << index)) !== 0);
    const right = blocks.filter((_, index) => (mask & (1 << index)) === 0);
    const leftWeight = sum(left, "weight");
    const rightWeight = sum(right, "weight");
    const score =
      Math.max(leftWeight, rightWeight) * 10 +
      Math.abs(leftWeight - rightWeight) * 1.35 +
      Math.abs(sum(left, "itemCount") - sum(right, "itemCount")) * 0.28 +
      Math.abs(left.length - right.length) * 0.12;

    if (score < bestScore) {
      bestScore = score;
      best = [left, right];
    }
  }

  return best;
}
