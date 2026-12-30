"use client";

import { useState } from "react";
import { ContentPanel } from "@/app/components/ui/content-panel";
import { Switch } from "@/app/components/ui/switch";
import {
  MENU_PATTERN_BAND_THICKNESSES,
  MENU_PATTERN_DEFAULT_THICKNESS,
  type MenuPatternBands,
} from "@/lib/menu-pattern-bands";
import ImageUploadField from "./ImageUploadField";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { AmCard } from "@/components/renewal";

export default function MenuPatternBandsForm({ menuId, initial, nativeLabel, disabled, basic = false }: {
  menuId: string;
  initial: MenuPatternBands;
  /** Name of the template's own band; a template without one needs an uploaded image. */
  nativeLabel?: string;
  disabled: boolean;
  basic?: boolean;
}) {
  const hasDefault = Boolean(nativeLabel);
  const [enabled, setEnabled] = useState(initial.enabled);
  const [enabledChanged, setEnabledChanged] = useState(false);
  const [uploadPending, setUploadPending] = useState(false);
  const [thickness, setThickness] = useState<string>(initial.thickness == null ? "" : String(initial.thickness));
  // Image-backed toggle (2026-12-02): the switch stays usable; without an image it explains right away, and
  // uploading an image turns the band on. Saving still refuses an enabled band without an image.
  const [hasImage, setHasImage] = useState(Boolean(initial.image?.imageUrl));
  if (basic) return (
    <AmCard title="상·하단 패턴 띠" collapsible help="메뉴판 위아래에 반복해서 표시할 정사각형 패턴 이미지예요." data-menu-pattern-editor=""
      tools={<SwitchPrimitive.Root aria-label="상·하단 패턴 띠 사용" className="am-switch" checked={enabled} disabled={disabled} onCheckedChange={value => { setEnabled(value); setEnabledChanged(true); }}><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root>}>
      <fieldset disabled={disabled} className="am-fieldset">
        <input type="hidden" name="pattern_bands_present" value="1" />
        <input type="hidden" name="pattern_bands_enabled" value={enabled ? "1" : "0"} />
        <input type="hidden" name="pattern_bands_enabled_changed" value={enabledChanged ? "1" : "0"} />
        <input type="hidden" name="pattern_bands_upload_pending" value={uploadPending ? "1" : "0"} />
        <input type="hidden" name="pattern_bands_thickness" value={thickness} />
        <ImageUploadField
          label="패턴 이미지"
          appearance="renewal"
          menuId={menuId}
          target="menu-pattern-band-draft"
          currentUrl={initial.image?.imageUrl}
          deferredDeleteName="pattern_bands_remove_image"
          draftImagePathInputName="pattern_bands_image_path"
          fileGuidance="정사각형(1:1) · 200×200px 이상 권장 · 최대 2MB · PNG, JPG, WebP"
          onUploadPendingChange={setUploadPending}
          onDraftImageChange={({ imageAction }) => {
            if (imageAction === "replace") {
              setHasImage(true);
              if (!enabled) { setEnabled(true); setEnabledChanged(true); }
            } else {
              setHasImage(false);
              if (!hasDefault) { setEnabled(false); setEnabledChanged(true); }
            }
          }}
        />
        {enabled && !hasImage && !hasDefault && <p className="am-warn" role="status">패턴 이미지를 등록해야 메뉴판에 띠가 보여요.</p>}
        <div className="am-field">
          <div className="am-label-row"><span className="am-label"><span id="menu-pattern-thickness-label">띠 두께</span></span></div>
          <div className="am-chip-row" role="radiogroup" aria-labelledby="menu-pattern-thickness-label">
            <button type="button" role="radio" aria-checked={thickness === ""} className="am-chip" onClick={() => setThickness("")}>{hasDefault ? "템플릿 기본" : `기본 · ${MENU_PATTERN_DEFAULT_THICKNESS}px`}</button>
            {MENU_PATTERN_BAND_THICKNESSES.map(value => <button key={value} type="button" role="radio" aria-checked={thickness === String(value)} className="am-chip" onClick={() => setThickness(String(value))}>{value}px</button>)}
          </div>
        </div>
      </fieldset>
    </AmCard>
  );
  const usage = (
    <div className="site-action-row" data-wrap="nowrap">
      <label htmlFor="menu-pattern-bands-enabled" className="type-label">{basic ? "사용 여부" : "패턴 띠 사용"}</label>
      <Switch id="menu-pattern-bands-enabled" size="sm" checked={enabled} disabled={disabled} onCheckedChange={value => { setEnabled(value); setEnabledChanged(true); }} />
    </div>
  );
  const fields = (
    <fieldset disabled={disabled} className={basic ? "site-basic-editor-fields site-content-divider site-editor-section-rule" : "site-field-stack"}>
      <input type="hidden" name="pattern_bands_present" value="1" />
      <input type="hidden" name="pattern_bands_enabled" value={enabled ? "1" : "0"} />
      <input type="hidden" name="pattern_bands_enabled_changed" value={enabledChanged ? "1" : "0"} />
      <input type="hidden" name="pattern_bands_upload_pending" value={uploadPending ? "1" : "0"} />
      {!basic && usage}
      <ImageUploadField
        label={basic ? "패턴 띠 이미지" : "패턴 이미지"}
        editorLayout={basic}
        labelAction={basic ? usage : undefined}
        menuId={menuId}
        target="menu-pattern-band-draft"
        currentUrl={initial.image?.imageUrl}
        deferredDeleteName="pattern_bands_remove_image"
        draftImagePathInputName="pattern_bands_image_path"
        description={basic ? "메뉴판 위아래에 반복해서 표시할 패턴 이미지입니다." : undefined}
        optimizationGuidance={basic ? undefined : ""}
        emptyPreview={hasDefault ? <span className="type-label">{nativeLabel}</span> : undefined}
        onUploadPendingChange={setUploadPending}
        onDraftImageChange={({ imageAction }) => { if (imageAction === "delete" && !hasDefault) { setEnabled(false); setEnabledChanged(true); } }}
      />
      <label className="site-field-stack type-label">
        <span className={basic ? "site-basic-editor-label-row" : undefined}>띠 두께</span>
        <select name="pattern_bands_thickness" className="site-field" defaultValue={initial.thickness ?? ""}>
          <option value="">{hasDefault ? "템플릿 기본값" : `기본값 · ${MENU_PATTERN_DEFAULT_THICKNESS}px`}</option>
          {MENU_PATTERN_BAND_THICKNESSES.map(thickness => <option key={thickness} value={thickness}>{thickness}px</option>)}
        </select>
      </label>
    </fieldset>
  );
  return basic ? (
    <section className="site-stack-copy" data-menu-pattern-editor aria-labelledby="menu-pattern-bands-title">
      <h3 id="menu-pattern-bands-title" className="type-subsection-title">상·하단 패턴 띠</h3>
      {fields}
    </section>
  ) : (
    <ContentPanel surface="muted" aria-labelledby="menu-pattern-bands-title" data-menu-pattern-editor>
      <h3 id="menu-pattern-bands-title" className="type-content-title">상·하단 패턴 띠</h3>
      {fields}
    </ContentPanel>
  );
}
