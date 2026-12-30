import { getSelectableCatalogDesign } from "./catalog-designs";

/** Which Display design a new menu starts with. Every Display design has one price, so this never touches the amount.
 * Missing means the template itself; an unknown or other-service design is refused with null. */
export function getDisplayStarterDesignId(designId: unknown, templateKey: string | undefined) {
  if (designId === undefined || designId === null || designId === "") return templateKey ?? null;
  const design = getSelectableCatalogDesign(designId);
  return design?.service === "display" && design.templateKey === templateKey ? design.id : null;
}
