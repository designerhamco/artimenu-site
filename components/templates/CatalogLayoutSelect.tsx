"use client";

import type { MultiSelectOption } from "@/app/components/ui/multi-select";
import type { CatalogLayoutFilter } from "@/lib/catalog-designs";
import CatalogFilterSelect from "./CatalogFilterSelect";
import CatalogLayoutIcon from "./CatalogLayoutIcon";

/** The options are the structures of the open tab (getCatalogLayoutOptions). */
export default function CatalogLayoutSelect({ options, value, onValueChange, presentation }: {
  options: readonly MultiSelectOption<Exclude<CatalogLayoutFilter, "all">>[];
  presentation?: "popover" | "accordion";
  value: readonly Exclude<CatalogLayoutFilter, "all">[];
  onValueChange: (value: Exclude<CatalogLayoutFilter, "all">[]) => void;
}) {
  return <CatalogFilterSelect label="레이아웃" icon={<CatalogLayoutIcon layout="all" />}
    value={value} onValueChange={onValueChange} presentation={presentation}
    options={options} />;
}
