type SavedPriceOption = { id: string; label: string; price_label: string | null };
type PriceOptionDraft = { id?: string | null; label: string; priceLabel: string };

const sameCopy = (saved: SavedPriceOption, draft: PriceOptionDraft) =>
  saved.label === draft.label && (saved.price_label ?? "") === draft.priceLabel;

/**
 * Splits an item's price options into rows to update, insert and delete when the menu is saved.
 * A row whose words did not change keeps its id, because its translations hang on that id; deleting and
 * re-inserting every row on each save erased them (2026-12-30). A row whose words changed becomes a new row,
 * so an old translation never stays on a new name.
 */
export function planPriceOptionSave<Draft extends PriceOptionDraft>(saved: readonly SavedPriceOption[], drafts: readonly Draft[]) {
  const left = new Map(saved.map((option) => [option.id, option]));
  const keptIds = new Map<Draft, string>();
  const keep = (draft: Draft, option: SavedPriceOption | undefined) => {
    if (!option) return;
    keptIds.set(draft, option.id);
    left.delete(option.id);
  };

  for (const draft of drafts) {
    const option = draft.id ? left.get(draft.id) : undefined;
    if (option && sameCopy(option, draft)) keep(draft, option);
  }
  // A page opened before an earlier save may still send old ids: match those by their words.
  for (const draft of drafts) {
    if (!keptIds.has(draft)) keep(draft, [...left.values()].find((option) => sameCopy(option, draft)));
  }

  return {
    updates: drafts.flatMap((draft) => { const id = keptIds.get(draft); return id ? [{ id, draft }] : []; }),
    inserts: drafts.filter((draft) => !keptIds.has(draft)),
    deleteIds: [...left.keys()],
  };
}
