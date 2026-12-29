import { getDisplayCategoryWeight, splitDisplayColumns } from "@/lib/display-menu-columns";

/**
 * 디스플레이 메뉴 페이지의 '메뉴가 많아요' 안내 (2026-12-29). 한 열에 실제로 들어가는 수로 판단한다.
 * "many" = 한 열 13–16개 또는 카테고리 3개, "tooMany" = 한 열 17개 이상.
 */
export const DISPLAY_COLUMN_LIMITS = { readableItems: 12, manyItems: 13, tooManyItems: 17, manyCategories: 3 } as const;

export type DisplayMenuPageQuality = { level: "ok" | "many" | "tooMany"; itemCount: number; categoryCount: number };

export function getDisplayMenuPageQuality({ layoutType, categories, items }: {
  layoutType: "full_menu" | "split_image_menu";
  categories: readonly { id: string; visible?: boolean | null }[];
  items: readonly { category_id: string | null; visible?: boolean | null; set_name?: string | null }[];
}): DisplayMenuPageQuality {
  const visibleItems = items.filter((item) => item.visible !== false);
  const blocks = categories.filter((category) => category.visible !== false).flatMap((category) => {
    const own = visibleItems.filter((item) => item.category_id === category.id);
    return own.length ? [{
      itemCount: own.length,
      weight: getDisplayCategoryWeight({ itemCount: own.length, extraRows: own.filter((item) => item.set_name).length * 0.06, categoryGapWeight: 0.12 }),
    }] : [];
  });
  const columns = layoutType === "full_menu" ? splitDisplayColumns(blocks) : [blocks];
  // The fullest column decides, since every column on the page shares one text size.
  const itemCount = Math.max(0, ...columns.map((column) => column.reduce((total, block) => total + block.itemCount, 0)));
  const categoryCount = Math.max(0, ...columns.map((column) => column.length));
  const level = itemCount >= DISPLAY_COLUMN_LIMITS.tooManyItems ? "tooMany"
    : itemCount >= DISPLAY_COLUMN_LIMITS.manyItems || categoryCount >= DISPLAY_COLUMN_LIMITS.manyCategories ? "many" : "ok";
  return { level, itemCount, categoryCount };
}

export function getDisplayMenuQualityCopy({ level, itemCount, categoryCount }: DisplayMenuPageQuality) {
  if (level === "ok") return null;
  if (level === "tooMany") return {
    title: "글자가 작아져서 멀리서 읽기 어려워요",
    body: `한 열에 메뉴가 ${itemCount}개예요. 카테고리나 메뉴 일부를 다른 페이지로 옮겨 주세요.`,
  };
  if (itemCount >= DISPLAY_COLUMN_LIMITS.manyItems) return {
    title: "메뉴가 조금 많아요",
    body: `한 열에 ${DISPLAY_COLUMN_LIMITS.readableItems}개까지가 읽기 좋아요. 지금 가장 많은 열은 ${itemCount}개예요.`,
  };
  return { title: "카테고리가 조금 많아요", body: `한 열에 카테고리 2개까지가 읽기 좋아요. 지금 가장 많은 열은 ${categoryCount}개예요.` };
}
