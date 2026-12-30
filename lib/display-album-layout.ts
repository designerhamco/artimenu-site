/**
 * 디스플레이 앨범형의 카드 배치. 화면은 스크롤되지 않으므로 줄 높이를 먼저 정하고, 사진이 남는 자리를 채운다.
 * 카테고리는 언제나 새 줄에서 시작하고, 사진이 가장 크게 보이는 열 수를 고른다.
 * 모든 값은 메뉴 영역 높이에 대한 비율(cqh)이라 4K 화면에서도 같은 비율로 커진다.
 */
export const DISPLAY_ALBUM_MAX_COLUMNS = 6;
/** 사진 비율이 이 범위를 벗어나면 넓어져도 더 커 보이지 않는다. */
const PHOTO_ASPECT = { min: 1, max: 1.5 } as const;

export type DisplayAlbumLayout = {
  columns: number;
  rows: number;
  /** cqh */
  rowGap: number;
  columnGap: number;
  headingSize: number;
  nameSize: number;
};

/** aspect = 메뉴 영역의 가로 ÷ 세로. */
export function getDisplayAlbumLayout(categoryItemCounts: readonly number[], aspect: number): DisplayAlbumLayout {
  const counts = categoryItemCounts.filter(count => count > 0);
  const maxColumns = Math.min(DISPLAY_ALBUM_MAX_COLUMNS, Math.max(1, ...counts));
  const width = Math.max(aspect, 0.2) * 100;
  let best: DisplayAlbumLayout | undefined, bestScore = -1;
  for (let columns = 1; columns <= maxColumns; columns += 1) {
    const rows = Math.max(1, counts.reduce((sum, count) => sum + Math.ceil(count / columns), 0));
    const columnGap = Math.min(3, width * 0.03);
    const cellWidth = (width - columnGap * (columns - 1)) / columns;
    const rowGap = Math.min(4, 9 / rows);
    const headingSize = Math.min(4.4, 7.5 / Math.sqrt(rows));
    const headings = counts.length * headingSize * 1.75;
    const rowHeight = Math.max(1, (100 - headings - rowGap * (rows - 1)) / rows);
    // On crowded pages the name keeps a larger share of the card, so it stays readable before the photo does.
    const nameSize = Math.min(3.5, Math.max(rowHeight * 0.088, Math.min(1.9, rowHeight * 0.12)), Math.max(cellWidth * 0.078, Math.min(1.9, cellWidth * 0.1)));
    // Name row, secondary name and one price-option line.
    const photoHeight = Math.max(0.1, rowHeight - nameSize * 3);
    const photoWidth = Math.min(cellWidth, photoHeight * PHOTO_ASPECT.max);
    const score = photoWidth * Math.min(photoHeight, photoWidth / PHOTO_ASPECT.min) * Math.min(1, nameSize / 1.9);
    if (score > bestScore + 0.001) {
      bestScore = score;
      best = { columns, rows, rowGap, columnGap, headingSize, nameSize };
    }
  }
  return best!;
}
