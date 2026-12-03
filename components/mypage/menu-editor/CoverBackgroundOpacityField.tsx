"use client";

import { useState } from "react";

import { normalizeAubeTableCoverBackgroundOpacity } from "@/lib/aube-table";

type CoverBackgroundOpacityFieldProps = {
  defaultValue: number | undefined;
  /** Renewal editor: only the slider + value; AmField supplies the label and hint. */
  renewal?: boolean;
  id?: string;
};

/** Renewal colour control for the Dining cover: native colour input + its code. Same field name as before. */
export function CoverBackgroundColorField({ id, defaultValue }: { id?: string; defaultValue: string | undefined }) {
  const [value, setValue] = useState(defaultValue ?? "#000000");
  return (
    <div className="am-color-row">
      <input id={id} type="color" name="multi_page_cover_background_color" value={value} onChange={(event) => setValue(event.target.value)} className="am-color" />
      <output className="am-color-code">{value.toUpperCase()}</output>
    </div>
  );
}

export default function CoverBackgroundOpacityField({ defaultValue, renewal = false, id }: CoverBackgroundOpacityFieldProps) {
  const [value, setValue] = useState(() => normalizeAubeTableCoverBackgroundOpacity(defaultValue));

  if (renewal) return (
    <div className="am-range-row">
      <input id={id} type="range" name="multi_page_cover_background_opacity" min={0} max={100} step={5} value={value}
        onChange={(event) => setValue(normalizeAubeTableCoverBackgroundOpacity(event.target.value))} className="am-range" />
      <output className="am-range-value">{value}%</output>
    </div>
  );

  return (
    <div className="mt-2">
      <div className="flex items-center gap-4">
        <input
          type="range"
          name="multi_page_cover_background_opacity"
          min={0}
          max={100}
          step={5}
          value={value}
          onChange={(event) => setValue(normalizeAubeTableCoverBackgroundOpacity(event.target.value))}
          className="h-2 min-w-0 flex-1 cursor-pointer accent-zinc-900"
          aria-label="커버 배경색 불투명도"
        />
        <output className="w-14 shrink-0 text-right text-copy font-medium tabular-nums text-zinc-700">
          {value}%
        </output>
      </div>
      <p className="mt-3 break-keep text-support font-medium leading-relaxed text-zinc-600">
        이미지 위에 배경색이 겹쳐지는 정도입니다. 0%는 이미지만, 100%는 배경색만 표시합니다.
      </p>
    </div>
  );
}
