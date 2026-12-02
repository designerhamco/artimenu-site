"use client";

import { FontSelect } from "@/app/components/ui/font-select";
import { KOREAN_FONT_OPTIONS, getAvailableEnglishFontsForTemplate, getEnglishFontOption, getKoreanFontOption } from "@/lib/font-options";
import { DISPLAY_FONT_SIZE_SCALE_OPTIONS } from "@/lib/template-typography-presets";
import type { PreviewDesign, PreviewDesignDefaults } from "@/lib/menu-preview-design";
import PreviewColorPicker from "./PreviewColorPicker";
import styles from "./PreviewDesignOptions.module.css";

/**
 * Display design options. Catalog previews keep the text size in the URL (`scale` / `onScaleChange`).
 * `editor` (saved Display 디자인 편집, 2026-12-03): background colour, fonts and text size all live in the draft
 * and are saved together from the editor toolbar.
 */
export default function DisplayPreviewOptions({ value, defaults, scale, pending, onChange, onScaleChange, onReset, editor = false }: {
  value: PreviewDesign;
  defaults: PreviewDesignDefaults;
  scale: string;
  pending: boolean;
  onChange: (value: PreviewDesign) => void;
  onScaleChange: (scale?: string) => void;
  onReset: () => void;
  editor?: boolean;
}) {
  const currentScale = editor ? value.fontSizeScale ?? defaults.fontSizeScale ?? "m" : scale;
  const untouched = editor ? Object.keys(value).length === 0 : !value.fontFamily && scale === "m";
  return <div className={styles.panel} data-preview-design-options data-display-design-options="">
    <div className={styles.intro}><button type="button" className="site-button site-button-outline site-button-compact" disabled={pending || untouched} onClick={onReset}>{editor ? "편집 내용 되돌리기" : "디자인 초기화"}</button></div>
    {editor && <fieldset><legend className={styles.legend}>배경색</legend><div className={styles.backgrounds}>
      <PreviewColorPicker savedFallback label="화면 배경색" value={value.pageBackground} defaultColor={defaults.colors.page} onChange={pageBackground => onChange({ ...value, pageBackground })} disabled={pending} />
    </div></fieldset>}
    <fieldset><legend className={styles.legend}>공통 서체</legend><div className={styles.backgrounds}>
      <div className={styles.option}><span>한글 서체</span><FontSelect label="공통 한글 서체" script="ko" options={KOREAN_FONT_OPTIONS} defaultOption={getKoreanFontOption(defaults.fontFamily.ko)!} value={value.fontFamily?.ko ?? ""} disabled={pending} className={styles.select} size="sm" defaultLabel="기본값" onChange={ko => onChange({ ...(editor ? value : {}), fontFamily: { ...value.fontFamily, ko: ko || undefined } })} /></div>
      <div className={styles.option}><span>영문 서체</span><FontSelect label="공통 영문 서체" script="en" options={getAvailableEnglishFontsForTemplate("display_menu_a")} defaultOption={getEnglishFontOption(defaults.fontFamily.en)!} value={value.fontFamily?.en ?? ""} disabled={pending} className={styles.select} size="sm" defaultLabel="기본값" onChange={en => onChange({ ...(editor ? value : {}), fontFamily: { ...value.fontFamily, en: en || undefined } })} /></div>
    </div></fieldset>
    <label className={styles.option}><span>글자 크기</span><select aria-label="디스플레이 글자 크기" className={styles.select} value={currentScale} disabled={pending}
      onChange={event => editor ? onChange({ ...value, fontSizeScale: event.target.value as PreviewDesign["fontSizeScale"] }) : onScaleChange(event.target.value)}>
      {DISPLAY_FONT_SIZE_SCALE_OPTIONS.map(option => <option key={option.key} value={option.key}>{option.label} · {option.description}</option>)}
    </select></label>
  </div>;
}
