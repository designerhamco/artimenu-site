import { createHash } from "node:crypto";

import { getDefaultStaffCallItems } from "./call-items";
import { readCourseOrderGroups, readMenuOrderCustomization, type MenuOrderOptionGroup } from "./menu-order-customization";
import type { CustomTranslationKind } from "./menu-custom-translations";

/** One owner-made name to translate. `block` groups rows of the 다국어 tab; a repeated name appears once. */
export type CustomPhrase = {
  id: string;
  kind: CustomTranslationKind;
  name: string;
  label: string;
  section: string;
  block: string;
  blockKey: string;
};

export const CUSTOM_PHRASE_ID_PATTERN = /^(option|priceColumn|callItem)-[0-9a-f]{20}$/;

/** Stable ASCII id, so an AI answer never has to repeat a Korean name to say which row it belongs to. */
export function getCustomPhraseId(kind: CustomTranslationKind, name: string) {
  return `${kind}-${createHash("sha256").update(name).digest("hex").slice(0, 20)}`;
}

const HANGUL = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;

/** Names with no Korean in them ("HOT", "1L") read the same in every language and are left out. */
export function buildCustomPhrases(input: {
  categories: readonly { id: string; name: string; course_price?: number | null; course_order_groups?: unknown }[];
  items: readonly { order_customization?: unknown }[];
  priceColumns: readonly { category_id: string; label: string }[];
  callItems: readonly { label: string; active: boolean }[];
  includeOptions: boolean;
  includeCallItems: boolean;
}): CustomPhrase[] {
  const phrases = new Map<string, CustomPhrase>();
  const add = (kind: CustomTranslationKind, rawName: string, rest: Pick<CustomPhrase, "label" | "section" | "block" | "blockKey">) => {
    const name = rawName.trim();
    if (!HANGUL.test(name)) return;
    const id = getCustomPhraseId(kind, name);
    if (!phrases.has(id)) phrases.set(id, { id, kind, name, ...rest });
  };
  const addSet = (group: string, choices: readonly string[]) => {
    const rest = { section: "주문 옵션", block: group || "선택지", blockKey: `option:${group}` };
    add("option", group, { ...rest, label: "옵션 묶음" });
    for (const choice of choices) add("option", choice, { ...rest, label: "선택지" });
  };
  const addGroups = (groups: readonly MenuOrderOptionGroup[]) => groups.forEach(group => addSet(group.name, group.choices.map(choice => choice.name)));

  if (input.includeOptions) {
    for (const item of input.items) {
      const config = readMenuOrderCustomization(item.order_customization);
      if (config.choices.length > 0) addSet(config.title, config.choices);
      addGroups(config.groups ?? []);
    }
    for (const category of input.categories) {
      if (category.course_price != null && category.course_price > 0) addGroups(readCourseOrderGroups(category.course_order_groups));
    }
  }
  const categoryNames = new Map(input.categories.map(category => [category.id, category.name]));
  for (const column of input.priceColumns) {
    const block = categoryNames.get(column.category_id);
    if (block) add("priceColumn", column.label, { label: "가격 옵션 컬럼", section: "가격 옵션 컬럼", block, blockKey: `priceColumn:${column.category_id}` });
  }
  if (input.includeCallItems) {
    const defaults = new Set(getDefaultStaffCallItems().map(item => item.label));
    for (const item of input.callItems) {
      if (item.active && !defaults.has(item.label)) add("callItem", item.label, { label: "호출 항목", section: "호출", block: "직원 호출 창", blockKey: "callItem" });
    }
  }
  return [...phrases.values()];
}
