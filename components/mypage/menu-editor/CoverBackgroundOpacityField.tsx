"use client";

import { useCallback, useEffect, useState } from "react";

import HexColorField from "@/components/mypage/menu-editor/HexColorField";
import AmSwitchField from "@/components/renewal/AmSwitchField";
import { COVER_DRAFT_RESET_EVENT } from "@/lib/menu-editor-events";

import { normalizeAubeTableCoverBackgroundOpacity } from "@/lib/aube-table";

type CoverBackgroundOpacityFieldProps = {
  defaultValue: number | undefined;
  /** Renewal editor: only the slider + value; AmField supplies the label and hint. */
  renewal?: boolean;
  id?: string;
};

type CoverResetDetail = { formId?: string; draft?: { coverBackgroundColor?: string; coverBackgroundOpacity?: number; coverImageVisible?: boolean; coverTextVisible?: boolean } };

/** Calls back when "샘플로 되돌리기" applies the template sample to this cover form. */
function useCoverSampleReset(apply: (draft: NonNullable<CoverResetDetail["draft"]>) => void) {
  useEffect(() => {
    const handle = (event: Event) => {
      const detail = (event as CustomEvent<CoverResetDetail>).detail;
      if (detail?.formId && detail.formId !== "menu-cover-form") return;
      if (detail?.draft) apply(detail.draft);
    };
    window.addEventListener(COVER_DRAFT_RESET_EVENT, handle);
    return () => window.removeEventListener(COVER_DRAFT_RESET_EVENT, handle);
  }, [apply]);
}

/** Renewal colour control for the Dining cover: HEX-first picker + code. Same field name as before. */
export function CoverBackgroundColorField({ defaultValue }: { defaultValue: string | undefined }) {
  const initial = defaultValue ?? "#000000";
  const [value, setValue] = useState(initial);
  useCoverSampleReset(useCallback((draft) => { if (draft.coverBackgroundColor) setValue(draft.coverBackgroundColor); }, []));
  return <HexColorField label="커버 배경색" name="multi_page_cover_background_color" value={value} restoreColor={initial} onChange={setValue} />;
}

/** 이미지 표시 switch that also follows the sample reset. */
export function CoverImageVisibleSwitch({ defaultChecked }: { defaultChecked: boolean }) {
  const [state, setState] = useState({ checked: defaultChecked, version: 0 });
  useCoverSampleReset(useCallback((draft) => { if (typeof draft.coverImageVisible === "boolean") setState((current) => ({ checked: draft.coverImageVisible as boolean, version: current.version + 1 })); }, []));
  return <AmSwitchField key={state.version} name="cover_image_visible" size="sm" label="이미지 표시" defaultChecked={state.checked} />;
}

/** 글자 표시 switch: off leaves only the cover picture (title, description and logo hidden). */
export function CoverTextVisibleSwitch({ defaultChecked }: { defaultChecked: boolean }) {
  const [state, setState] = useState({ checked: defaultChecked, version: 0 });
  useCoverSampleReset(useCallback((draft) => { if (typeof draft.coverTextVisible === "boolean") setState((current) => ({ checked: draft.coverTextVisible as boolean, version: current.version + 1 })); }, []));
  return <>
    <input type="hidden" name="cover_text_visible_present" value="on" />
    <AmSwitchField key={state.version} name="cover_text_visible" size="sm" label="커버 글자 표시" defaultChecked={state.checked} />
  </>;
}

export default function CoverBackgroundOpacityField({ defaultValue, renewal = false, id }: CoverBackgroundOpacityFieldProps) {
  const [value, setValue] = useState(() => normalizeAubeTableCoverBackgroundOpacity(defaultValue));
  useCoverSampleReset(useCallback((draft) => { if (typeof draft.coverBackgroundOpacity === "number") setValue(normalizeAubeTableCoverBackgroundOpacity(draft.coverBackgroundOpacity)); }, []));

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
        이미지 위에 배경색이 겹쳐지는 정도예요. 0%는 이미지만, 100%는 배경색만 표시해요.
      </p>
    </div>
  );
}
