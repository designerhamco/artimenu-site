"use client";

import { useState, type ReactNode } from "react";
import { ALBUM_IMAGE_RATIOS, withUnifiedAppearanceRadius } from "@/lib/menu-appearance";
import type { PreviewRenderedDesign } from "@/lib/menu-preview-rendered-design";
import { KOREAN_FONT_OPTIONS, getAvailableEnglishFontsForTemplate, getEnglishFontOption, getKoreanFontOption } from "@/lib/font-options";
import { type PreviewDesign, type PreviewDesignDefaults } from "@/lib/menu-preview-design";
import { resolvePreviewChipColors, type PreviewChipColors } from "@/lib/menu-preview-chip-colors";
import { REPRESENTATIVE_ALIGNMENTS } from "@/lib/menu-design-surfaces";
import { getMenuTextColorGroups, getMenuTextColorLabel, resolvedMenuTextColors, type MenuTextColorGroup } from "@/lib/menu-text-colors";
import { DISPLAY_TEXT_COLOR_GROUPS } from "@/lib/display-menu-design";
import { FontSelect } from "@/app/components/ui/font-select";
import InfoTooltip from "@/components/ui/InfoTooltip";
import ImageRadiusSelect from "./ImageRadiusSelect";
import PreviewColorPicker from "./PreviewColorPicker";
import styles from "./PreviewDesignOptions.module.css";
import optionStyles from "./MenuPreviewOptionsPanel.module.css";
import { RefreshCw } from "@/app/components/ui/site-arrow";

export default function PreviewDesignOptions({ value, defaults, renderedDesign, templateKey, album, dining, disabled, alignmentDisabled = false, onChange, children, resetLabel = "디자인 초기화", savedFallback = false, coverOpacity = false, display = false, chipColorOptions = true }: {
  value: PreviewDesign;
  defaults: PreviewDesignDefaults;
  renderedDesign?: PreviewRenderedDesign;
  templateKey: string;
  album: boolean;
  dining: boolean;
  disabled: boolean;
  alignmentDisabled?: boolean;
  onChange: (value: PreviewDesign) => void;
  children?: ReactNode;
  resetLabel?: string;
  savedFallback?: boolean;
  /** Saved Dining design editor only: 커버 배경색 진하기 lives here instead of the 커버 페이지 tab. */
  coverOpacity?: boolean;
  /** Display (썸머블루, 2026-12-29): the same panel without the parts a TV menu does not have. */
  display?: boolean;
  /** Off in the saved design editor (2026-12-29): there chip colours belong to 메뉴판 구성 › 배지. */
  chipColorOptions?: boolean;
}) {
  const set = (patch: Partial<PreviewDesign>) => onChange({ ...value, ...patch });
  const textColor = (group: MenuTextColorGroup, color?: string) => set({
    textColorGroupsVersion: 2,
    ...(dining ? { diningTextColorGroupsVersion: 3 as const } : {}),
    textColors: { ...(dining ? resolvedMenuTextColors({design:{...value,textColors:{...defaults.textColors,...value.textColors}}},true) : {}), ...value.textColors,
      ...(value.textColorGroupsVersion !== 2 && value.textColors?.supporting && !value.textColors?.information ? { information: value.textColors.supporting } : {}),
      [group]: color },
  });
  const colorDefault = (group: MenuTextColorGroup) => (group === "information" && value.textColorGroupsVersion !== 2 ? value.textColors?.supporting : undefined) ?? defaults.textColors[group]
    ?? renderedDesign?.nativeTextColors[group]
    ?? (group === "pageTitle" || group === "sectionDescription" || group === "price" ? undefined : value.fonts?.[group === "brand" || group === "category" ? group : "other"]?.color)
    ?? (dining && group === "representative" ? value.coverDescriptionColor ?? defaults.colors.coverDescription : defaults.textColorDefaults[group]);
  const appearance = { ...defaults.appearance, imageRadii: { ...defaults.appearance.imageRadii, ...value.imageRadii }, chipShape: value.chipShape ?? defaults.appearance.chipShape };
  const chipColors = resolvePreviewChipColors(value.chipColors ?? {});
  const setChipColor = (key: keyof PreviewChipColors, color?: string) => {
    const next = { ...value.chipColors, [key]: color };
    set({ chipColors: Object.values(next).some(Boolean) ? next : undefined });
  };
  return <div className={styles.panel} data-preview-design-options>
    <div className={styles.intro}><button type="button" onClick={() => onChange(value.decorations === undefined ? {} : { decorations: value.decorations })} disabled={disabled || !Object.keys(value).some(key => key !== "decorations")} className={optionStyles.resetLink}><RefreshCw size={14} aria-hidden="true" />{resetLabel}</button></div>
    <fieldset><legend className={styles.legend}>배경색</legend><div className={styles.colorGrid} data-preview-backgrounds>
      <PreviewColorPicker savedFallback={savedFallback} label={dining ? "본문 페이지 배경색" : "페이지 배경색"} value={value.pageBackground} defaultColor={defaults.colors.page} onChange={pageBackground => set({ pageBackground })} disabled={disabled} />
      {dining ? <>
        <PreviewColorPicker savedFallback={savedFallback} label="커버 배경색" value={value.coverBackground} defaultColor={defaults.colors.cover} onChange={coverBackground => set({ coverBackground })} disabled={disabled} />
      </> : display ? null : <PreviewColorPicker savedFallback={savedFallback} label="보조 배경색" value={value.auxiliaryBackground} defaultColor={defaults.colors.auxiliary} onChange={auxiliaryBackground => set({ auxiliaryBackground })} disabled={disabled} />}
    </div>
      {dining && coverOpacity ? <CoverOpacityRange key={value.coverBackgroundOpacity ?? defaults.colors.coverOpacity} value={value.coverBackgroundOpacity ?? defaults.colors.coverOpacity} disabled={disabled}
        onCommit={coverBackgroundOpacity => set({ coverBackgroundOpacity })} /> : null}
    </fieldset>
    {dining && templateKey.endsWith("_b") ? <fieldset data-preview-sidebar-colors><legend className={styles.legend}>좌측 메뉴열<InfoTooltip layer="preview" label="좌측 메뉴열 색 적용 범위">메뉴 버튼 색은 지금 보고 있는 페이지 버튼의 배경색이에요. 모바일에서는 상단 페이지 탭에 같은 색이 적용되고, 메뉴 버튼 색은 탭 아래 선의 색이 돼요.</InfoTooltip></legend><div className={styles.colorGrid}>
      <PreviewColorPicker savedFallback={savedFallback} label="배경색" accessibleLabel="좌측 메뉴열 배경색" value={value.sidebarBackground} defaultColor={defaults.colors.sidebar} onChange={sidebarBackground => set({ sidebarBackground })} disabled={disabled} />
      <PreviewColorPicker savedFallback={savedFallback} label="메뉴 버튼 색" accessibleLabel="좌측 메뉴열 메뉴 버튼 색" value={value.sidebarActive} defaultColor={defaults.colors.sidebarActive} onChange={sidebarActive => set({ sidebarActive })} disabled={disabled} />
      <PreviewColorPicker savedFallback={savedFallback} label="글자색" accessibleLabel="좌측 메뉴열 글자색" value={value.sidebarText} defaultColor={defaults.colors.sidebarText} onChange={sidebarText => set({ sidebarText })} disabled={disabled} />
    </div></fieldset> : null}
    <fieldset data-preview-common-fonts><legend className={styles.legend}>공통 서체</legend><div className={styles.backgrounds}>
      <div className={styles.option}><span>한글 서체</span><FontSelect label="공통 한글 서체" script="ko" options={KOREAN_FONT_OPTIONS} defaultOption={getKoreanFontOption(defaults.fontFamily.ko)!} value={value.fontFamily?.ko ?? ""} disabled={disabled} className={styles.select} size="sm" defaultLabel="기본값" onChange={ko => set({fontFamily:{...value.fontFamily,ko:ko || undefined}})} /></div>
      <div className={styles.option}><span>영문 서체</span><FontSelect label="공통 영문 서체" script="en" options={getAvailableEnglishFontsForTemplate(templateKey)} defaultOption={getEnglishFontOption(defaults.fontFamily.en)!} value={value.fontFamily?.en ?? ""} disabled={disabled} className={styles.select} size="sm" defaultLabel="기본값" onChange={en => set({fontFamily:{...value.fontFamily,en:en || undefined}})} /></div>
    </div></fieldset>
    <fieldset><legend className={styles.legend}>글자색</legend><div className={styles.colorGrid} data-preview-font-groups>{(display ? DISPLAY_TEXT_COLOR_GROUPS : getMenuTextColorGroups(dining)).map(group => {
      const label = display && group === "supporting" ? "보조 언어명" : getMenuTextColorLabel(group, dining);
      return <PreviewColorPicker savedFallback={savedFallback} key={group} label={label} accessibleLabel={`${label} 글자색`} value={value.textColors?.[group]} defaultColor={colorDefault(group)} onChange={color => textColor(group, color)} disabled={disabled} loading={!renderedDesign} />;
    })}</div></fieldset>
    {album && !display ? <fieldset className={styles.albumRatio}><legend className={styles.legend}>앨범형 상품 이미지</legend><label className={styles.option}>상품 이미지 비율<select aria-label="앨범형 상품 이미지 비율" value={value.albumImageRatio ?? defaults.appearance.albumImageRatio} onChange={event => set({ albumImageRatio: event.target.value as PreviewDesign["albumImageRatio"] })} disabled={disabled} className={styles.select}>{ALBUM_IMAGE_RATIOS.map(ratio => <option key={ratio} value={ratio}>{ratio}</option>)}</select></label></fieldset> : null}
    {dining && chipColorOptions ? <fieldset data-preview-chip-colors><legend className={styles.legend}>텍스트칩 색상<InfoTooltip layer="preview" label="텍스트칩 색상 적용 범위">메뉴 이름 옆의 추천·시즌 같은 모든 텍스트칩에 적용돼요. 메뉴판을 만든 뒤에는 메뉴판 구성에서 칩마다 다른 색을 고를 수 있어요. 품절 칩은 바뀌지 않아요.</InfoTooltip></legend><div className={styles.colorGrid}>
      <PreviewColorPicker savedFallback={savedFallback} label="배경색" accessibleLabel="텍스트칩 배경색" value={value.chipColors?.generalBackground} defaultColor={defaults.colors.page} onChange={color => setChipColor("generalBackground", color)} disabled={disabled}/>
      <PreviewColorPicker savedFallback={savedFallback} label="테두리색" accessibleLabel="텍스트칩 테두리색" value={value.chipColors?.generalBorder} defaultColor={value.chipColors?.generalBackground ?? chipColors.generalText ?? colorDefault("supporting")} onChange={color => setChipColor("generalBorder", color)} disabled={disabled} loading={!renderedDesign}/>
      <PreviewColorPicker savedFallback={savedFallback} label="글자색" accessibleLabel="텍스트칩 글자색" value={value.chipColors?.generalText} defaultColor={chipColors.generalText ?? colorDefault("supporting")} onChange={color => setChipColor("generalText", color)} disabled={disabled} loading={!renderedDesign}/>
    </div></fieldset> : null}
    {!dining && chipColorOptions ? <fieldset data-preview-chip-colors><legend className={styles.legend}>텍스트칩 색상</legend>
      <div className={styles.chipColors}>
        <fieldset><legend>일반 텍스트칩<InfoTooltip layer="preview" label="일반 텍스트칩 색상 적용 범위">BEST·NEW 같은 모든 텍스트칩에 적용돼요. 메뉴판을 만든 뒤에는 메뉴판 구성에서 칩마다 다른 색을 고를 수 있어요.</InfoTooltip></legend><div className={styles.colorGrid}>
          <PreviewColorPicker savedFallback={savedFallback} label="배경색" accessibleLabel="일반 텍스트칩 배경색" value={value.chipColors?.generalBackground} defaultColor={defaults.chipColors.generalBackground} onChange={color => setChipColor("generalBackground", color)} disabled={disabled}/>
          <PreviewColorPicker savedFallback={savedFallback} label="글자색" accessibleLabel="일반 텍스트칩 글자색" value={value.chipColors?.generalText} defaultColor={chipColors.generalText ?? defaults.chipColors.generalText} onChange={color => setChipColor("generalText", color)} disabled={disabled}/>
        </div></fieldset>
        <fieldset><legend>기간할인 텍스트칩<InfoTooltip layer="preview" label="기간할인 색상 적용 범위">배경색은 할인 안내와 남은 시간 문구에도 함께 적용됩니다.</InfoTooltip></legend><div className={styles.colorGrid}>
          <PreviewColorPicker savedFallback={savedFallback} label="배경색" accessibleLabel="기간할인 텍스트칩 배경색" value={value.chipColors?.saleBackground} defaultColor={defaults.chipColors.saleBackground} onChange={color => setChipColor("saleBackground", color)} disabled={disabled}/>
          <PreviewColorPicker savedFallback={savedFallback} label="글자색" accessibleLabel="기간할인 텍스트칩 글자색" value={value.chipColors?.saleText} defaultColor={chipColors.saleText ?? defaults.chipColors.saleText} onChange={color => setChipColor("saleText", color)} disabled={disabled}/>
        </div></fieldset>
      </div>
    </fieldset> : null}
    {!dining && !display ? <fieldset data-preview-representative-alignment><legend className={styles.legend}>가게명·가게 설명 정렬{alignmentDisabled ? <InfoTooltip layer="preview" label="정렬 변경 제한">상단행 고정형의 PC·태블릿에서는 템플릿에 정해진 정렬을 유지합니다.</InfoTooltip> : null}</legend>
      <label className={styles.option}><select aria-label="가게명·가게 설명 정렬" value={renderedDesign?.alignment.value ?? "current"} disabled={disabled || alignmentDisabled || !renderedDesign} className={styles.select} onChange={event => { if (REPRESENTATIVE_ALIGNMENTS.includes(event.target.value as PreviewDesign["representativeAlignment"] & string)) set({ representativeAlignment: event.target.value as PreviewDesign["representativeAlignment"] }); }}>
        {REPRESENTATIVE_ALIGNMENTS.map(align => <option key={align} value={align}>{{ left: "왼쪽 정렬", center: "가운데 정렬", right: "오른쪽 정렬" }[align]}</option>)}
        {(!renderedDesign || renderedDesign.alignment.value === "current") ? <option value="current">{renderedDesign?.alignment.label ?? "설정 확인 중"}</option> : null}
      </select></label>
    </fieldset> : null}
    {display ? <fieldset data-preview-image-radii><legend className={styles.legend}>텍스트칩 라운드</legend>
      <label className={styles.option}><ImageRadiusSelect label="텍스트칩" selection={renderedDesign?.radius ?? { value: "current", label: "설정 확인 중" }} showTemplateOption={false} disabled={disabled || !renderedDesign} className={styles.select}
        onChange={next => set({ chipShape: next === undefined ? undefined : withUnifiedAppearanceRadius(appearance, next, false).chipShape })} /></label>
    </fieldset> : <fieldset data-preview-image-radii><legend className={styles.legend}>이미지·텍스트칩 라운드</legend>
      <label className={styles.option}><span>광고·{!dining ? "대표·" : ""}위젯·상품 이미지·텍스트칩</span><ImageRadiusSelect label="이미지·텍스트칩" selection={renderedDesign?.radius ?? {value:"current",label:"설정 확인 중"}} showTemplateOption={false} disabled={disabled || !renderedDesign} className={styles.select}
        onChange={next => {
          const unified = withUnifiedAppearanceRadius(appearance, next, !dining);
          set({ imageRadii: next === undefined ? undefined : unified.imageRadii, chipShape: next === undefined ? undefined : unified.chipShape });
        }}/></label>
    </fieldset>}
    {children}
  </div>;
}

/** Dining 커버 배경색 진하기 (2026-12-03, moved from the 커버 페이지 tab). The frame reloads on each draft change,
 * so the value is committed when the drag or key press ends, not on every step. */
function CoverOpacityRange({ value, disabled, onCommit }: { value: number; disabled: boolean; onCommit: (value: number) => void }) {
  const [current, setCurrent] = useState(value);
  const commit = () => { if (current !== value) onCommit(current); };
  return <label className={`${styles.option} ${styles.range}`} data-preview-cover-opacity>
    <span>커버 배경색 진하기<InfoTooltip layer="preview" label="커버 배경색 진하기 안내">커버 이미지 위에 배경색이 겹쳐지는 정도예요. 0%는 이미지만, 100%는 배경색만 보여요.</InfoTooltip></span>
    <span className={styles.rangeRow}>
      <input type="range" min={0} max={100} step={1} value={current} disabled={disabled} aria-label="커버 배경색 진하기"
        onChange={event => setCurrent(Number(event.target.value))} onPointerUp={commit} onKeyUp={commit} onBlur={commit} />
      <output className="tabular-nums">{current}%</output>
    </span>
  </label>;
}
