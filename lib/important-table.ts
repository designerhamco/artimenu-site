/** 중요 테이블 (store-operations renewal C, 2026-12-07): ★ + an optional one-line memo on a table or kiosk. */
export const IMPORTANT_MEMO_MAX = 20;

export type ImportantTableMark = { memo: string | null };

/** Trims the memo and counts characters as the user sees them; empty → null, too long → error. */
export function normalizeImportantMemo(value: unknown): { memo: string | null } | { error: string } {
  const text = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  if (!text) return { memo: null };
  if ([...text].length > IMPORTANT_MEMO_MAX) return { error: `메모는 ${IMPORTANT_MEMO_MAX}자까지 쓸 수 있어요.` };
  return { memo: text };
}

/** Reads the two stored columns into the mark shown on screens (null = not important). */
export function importantMark(row: { important_at?: string | null; important_memo?: string | null }): ImportantTableMark | null {
  return row.important_at ? { memo: row.important_memo ?? null } : null;
}

/** Point ids whose mark should be cleared: marked, but no current order shown on that point any more. */
export function finishedImportantIds(markedIds: string[], openOrders: Array<{ menu_table_id: string; service_table_id: string | null }>) {
  const busy = new Set(openOrders.map(order => order.service_table_id ?? order.menu_table_id));
  return markedIds.filter(id => !busy.has(id));
}
