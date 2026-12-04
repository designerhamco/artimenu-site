import type { CatalogDesign } from "@/lib/catalog-designs";
import { SERVICE_CATEGORY_LABELS } from "@/lib/service-categories";

const LAYOUT_LABELS: Record<CatalogDesign["itemLayout"], string> = { list: "리스트형", album: "앨범형" };

/** Meta line of the common template card: "베이직 · 카페베이커리", or "베이직 · 기본 디자인" for standard designs. */
export function templateCardMeta(design: CatalogDesign) {
  const service = SERVICE_CATEGORY_LABELS[design.service];
  return design.kind === "designer" ? `${service} · ${design.categoryLabel}` : `${service} · 기본 디자인`;
}

/** Chips of the common template card: structure + 리스트형/앨범형 (Display: structure only). Standard designs show their description instead. */
export function templateCardChips(design: CatalogDesign) {
  if (design.kind !== "designer") return undefined;
  return design.service === "display" ? [design.structureLabel] : [design.structureLabel, LAYOUT_LABELS[design.itemLayout]];
}
