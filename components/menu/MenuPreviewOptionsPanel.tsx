"use client";

import { useRef, type ReactNode } from "react";
import { Link2, SlidersHorizontal } from "@/app/components/ui/site-icon";
import { ChevronLeft, RefreshCw } from "@/app/components/ui/site-arrow";
import { getTemplatePreviewOptionGroups } from "@/lib/template-preview-options";
import { getChainedPreviewOptions, type DefaultDesignOptionKey, type DefaultDesignOptions } from "@/lib/default-design-options";
import type { PreviewDesign, PreviewDesignDefaults } from "@/lib/menu-preview-design";
import type { PreviewRenderedDesign } from "@/lib/menu-preview-rendered-design";
import InfoTooltip from "@/components/ui/InfoTooltip";
import PreviewDesignOptions from "./PreviewDesignOptions";
import PreviewDecorationOptions from "./PreviewDecorationOptions";
import { isDiningDecorationTemplate, isDisplayDecorationTemplate } from "@/lib/menu-decorations";
import type { MenuPreviewDevice } from "@/lib/menu-preview-devices";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/app/components/ui/tabs";
import styles from "./MenuPreviewOptionsPanel.module.css";
import designStyles from "./PreviewDesignOptions.module.css";

export default function MenuPreviewOptionsPanel({ open, onToggle, tab, onTabChange, groups, values, onFeatureChange, onFeatureReset, canResetFeatures, pending, templateKey, defaults, renderedDesign, design, onDesignChange, album, device, patternBandsAvailable, alignmentDisabled = false, featureContent, designOnly = false }: {
  open: boolean;
  onToggle: () => void;
  tab: string;
  onTabChange: (tab: string) => void;
  groups: ReturnType<typeof getTemplatePreviewOptionGroups>;
  values: DefaultDesignOptions;
  onFeatureChange: (key: DefaultDesignOptionKey, enabled: boolean) => void;
  onFeatureReset: () => void;
  canResetFeatures: boolean;
  pending: boolean;
  templateKey: string;
  defaults?: PreviewDesignDefaults;
  renderedDesign?: PreviewRenderedDesign;
  design: PreviewDesign;
  onDesignChange: (value: PreviewDesign) => void;
  album: boolean;
  device?: MenuPreviewDevice;
  patternBandsAvailable?: boolean;
  alignmentDisabled?: boolean;
  featureContent?: ReactNode;
  designOnly?: boolean;
}) {
  const toggle = useRef<HTMLButtonElement>(null);
  const choices = groups.flatMap(group => group.choices);
  const chained = getChainedPreviewOptions("coverPreview", true, choices.map(([key]) => key)).length > 1;
  const count = choices.filter(([key]) => values[key]).length;
  const decorationsAvailable = Boolean(defaults?.decorations);
  const patternOption = !decorationsAvailable && patternBandsAvailable ? <fieldset data-preview-pattern-bands>
    <legend className={designStyles.legend}>상·하단 패턴 띠<InfoTooltip layer="preview" label="패턴 띠 도움말">패턴 이미지와 띠 두께는 메뉴판 관리의 디자인 설정에서 바꿀 수 있어요.</InfoTooltip></legend>
    <div className={styles.choices}>
      <label className={`${styles.choice} ${designStyles.choice}`}>
        <input type="checkbox" aria-label="패턴 띠 표시" checked={!design.hidePatternBands} disabled={pending} onChange={event => onDesignChange({ ...design, hidePatternBands: event.target.checked ? undefined : true })} />표시
      </label>
    </div>
  </fieldset> : null;
  const designPanel = open && defaults ? (
    <PreviewDesignOptions templateKey={templateKey} defaults={defaults} renderedDesign={renderedDesign} value={design}
      album={album} dining={templateKey.startsWith("dining_")} display={isDisplayDecorationTemplate(templateKey)} disabled={pending} alignmentDisabled={alignmentDisabled}
      onChange={onDesignChange} savedFallback={designOnly} chipColorOptions={!designOnly} coverOpacity resetLabel={designOnly ? "편집 내용 되돌리기" : undefined}>
      {patternOption}
    </PreviewDesignOptions>
  ) : null;

  return <aside className={styles.panel} aria-label="보기 옵션" data-preview-options-panel data-options-open={open ? "true" : "false"}
    onKeyDown={event => {
      if (event.key === "Escape" && open && !event.defaultPrevented && !(event.target as Element).closest("[data-preview-color-picker], [data-preview-color-reset]")) {
        event.preventDefault(); onToggle(); toggle.current?.focus();
      }
    }}>
    <button ref={toggle} type="button" className={styles.toggle} title={open ? "보기 옵션 닫기" : "보기 옵션 열기"} aria-label={open ? "보기 옵션 닫기" : "보기 옵션 열기"} aria-expanded={open} aria-controls="preview-display-options" data-preview-options-toggle onClick={onToggle}>
      <SlidersHorizontal className={styles.palette} size={18} aria-hidden="true" /><span className={styles.label}>보기 옵션</span>{groups.length && tab === "features" ? <span className={`${styles.count} tabular-nums`}>{count} / {choices.length}</span> : null}<ChevronLeft className={styles.chevron} size={20} aria-hidden="true" />
    </button>
    <div id="preview-display-options" className={styles.body} hidden={!open}>
      {designOnly && !decorationsAvailable ? designPanel : !groups.length && !decorationsAvailable ? <div className={designStyles.panel}>{patternOption}</div> : <Tabs purpose="category" value={tab} onValueChange={onTabChange}>
        <TabsList size="sm" aria-label="미리보기 옵션 종류" className={styles.tabs}>
          {!designOnly && groups.length > 0 ? <TabsTrigger value="features" id="preview-features-tab" aria-controls="preview-features-panel" aria-label="기능 옵션">기능</TabsTrigger> : null}
          <TabsTrigger value="design" id="preview-design-tab" aria-controls="preview-design-panel" aria-label="디자인 옵션">디자인</TabsTrigger>
          {decorationsAvailable ? <TabsTrigger value="decorations" id="preview-decorations-tab" aria-controls="preview-decorations-panel" aria-label="장식 기능">장식</TabsTrigger> : null}
        </TabsList>
        {!designOnly && groups.length > 0 ? <TabsContent value="features" id="preview-features-panel" aria-labelledby="preview-features-tab" data-preview-display-options>
        <div className="site-stack-block">
        <div className={styles.groups}>{groups.map(group => <fieldset key={group.label} className={styles.group}>
          <legend>{group.label}</legend><div className={styles.choices}>{group.choices.map(([key, label]) => <label key={key} className={styles.choice}>
            <input type="checkbox" aria-label={`${label} 보기`} checked={values[key]} disabled={pending || ((key === "featuredPreview" || key === "coverImagesPreview") && !values.coverPreview)} onChange={event => onFeatureChange(key, event.target.checked)} />{label}
            {key === "coverPreview" && chained ? <span className={styles.chain} title="켜면 대표 상품도 같이 켜져요"><Link2 size={14} aria-hidden="true" /><span className="sr-only">켜면 대표 상품도 같이 켜져요</span></span> : null}
          </label>)}</div>
        </fieldset>)}</div>
        {featureContent}
        <div className={styles.resetRow}><span>저장되지 않는 보기 설정이에요</span><button type="button" className={styles.resetLink} onClick={onFeatureReset} disabled={pending || !canResetFeatures} data-preview-feature-reset><RefreshCw size={14} aria-hidden="true" />기능 초기화</button></div>
        </div>
        </TabsContent> : null}
        <TabsContent value="design" id="preview-design-panel" aria-labelledby="preview-design-tab">
        {designPanel}
        </TabsContent>
        {decorationsAvailable && defaults ? <TabsContent value="decorations" id="preview-decorations-panel" aria-labelledby="preview-decorations-tab">
          <PreviewDecorationOptions value={design} defaults={defaults} renderedDesign={renderedDesign} album={album} device={device} disabled={pending} savedFallback={designOnly} dining={isDiningDecorationTemplate(templateKey)} display={isDisplayDecorationTemplate(templateKey)} onChange={onDesignChange} />
        </TabsContent> : null}
      </Tabs>}
    </div>
  </aside>;
}
