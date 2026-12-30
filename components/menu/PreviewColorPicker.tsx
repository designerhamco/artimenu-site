"use client";

import { useId, useRef, useState, type PointerEvent } from "react";
import * as Popover from "@radix-ui/react-popover";
import { X } from "@/app/components/ui/site-icon";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/app/components/ui/alert-dialog";
import { RotateCcw } from "@/app/components/ui/site-arrow";
import { hexToHsv, hsvToHex, type HSV } from "@/lib/color-picker";
import styles from "./PreviewColorPicker.module.css";

export default function PreviewColorPicker({ label, accessibleLabel = label, value, defaultColor = "#FFFFFF", onChange, disabled, loading = false, savedFallback = false, resetTarget: resetTargetOverride }: {
  label: string;
  accessibleLabel?: string;
  value?: string;
  defaultColor?: string | null;
  onChange: (value?: string) => void;
  disabled: boolean;
  loading?: boolean;
  savedFallback?: boolean;
  resetTarget?: string;
}) {
  const id = useId(), current = value ?? defaultColor;
  const [draftEmpty, setDraftEmpty] = useState(current === null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(current ?? "");
  const [hsv, setHsv] = useState(() => hexToHsv(current ?? "#FFFFFF"));
  const colorRef = useRef(hsv);
  const [invalid, setInvalid] = useState(false);
  const startDraft = (color: string | null) => {
    const nextHsv = hexToHsv(color ?? "#FFFFFF");
    setDraftEmpty(color === null);
    colorRef.current = nextHsv;
    setHsv(nextHsv);
    setDraft(color ?? "");
    setInvalid(false);
    setOpen(true);
  };
  const update = (next: HSV) => {
    setDraftEmpty(false);
    colorRef.current = next;
    setHsv(next);
    const hex = hsvToHex(next);
    setDraft(hex);
    setInvalid(false);
  };
  const validateHex = () => {
    if (draftEmpty) return;
    if (!/^#[\da-f]{6}$/i.test(draft)) { setInvalid(true); return; }
    const hex = draft.toUpperCase();
    const nextHsv = hexToHsv(hex);
    colorRef.current = nextHsv;
    setHsv(nextHsv);
    setDraft(hex);
    setInvalid(false);
    return hex;
  };
  const apply = () => {
    if (draftEmpty) { setOpen(false); if (value !== undefined) onChange(undefined); return; }
    const hex = validateHex();
    if (!hex) return;
    setOpen(false);
    if (hex !== current?.toUpperCase()) onChange(hex);
  };
  const point = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    update({ ...colorRef.current, s: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), v: 1 - Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) });
  };
  const resetTarget = resetTargetOverride ?? (savedFallback ? "저장된 색상" : "템플릿 기본색");
  return <div className={styles.field} data-preview-color-field aria-busy={loading || undefined}>
    <span className={styles.fieldLabel}>{label}</span>
    <Popover.Root open={open} onOpenChange={next => {
      if (next) startDraft(current); else setOpen(false);
    }}>
      <Popover.Trigger asChild><button type="button" aria-label={`${accessibleLabel} 선택`} title={loading ? "템플릿 색상 확인 중" : current === null ? "색상 없음" : current} data-color-empty={current === null ? "true" : undefined} disabled={disabled || loading} className="site-color-swatch"><span className={loading ? styles.loadingColor : current === null ? styles.noColor : undefined} style={{ backgroundColor: loading ? undefined : current ?? undefined }} /></button></Popover.Trigger>
      <Popover.Portal><Popover.Content className={styles.popover} align="start" sideOffset={6} collisionPadding={12} aria-label={`${accessibleLabel} 컬러피커`} data-preview-color-picker>
        <div className={styles.heading}><span>{accessibleLabel}</span><Popover.Close asChild><button type="button" aria-label="컬러피커 닫기" className="site-button site-button-ghost site-button-icon site-button-compact"><X size={16} aria-hidden="true" /></button></Popover.Close></div>
        {draftEmpty ? <p className={styles.emptyStatus}><span className={styles.noColor} aria-hidden="true" />색상 없음</p> : null}
        <div className={styles.spectrum} style={{ backgroundColor: hsvToHex({ h: hsv.h, s: 1, v: 1 }) }} role="slider" tabIndex={0}
          aria-label={`${accessibleLabel} 채도와 밝기`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(hsv.s * 100)} aria-valuetext={`채도 ${Math.round(hsv.s * 100)}%, 밝기 ${Math.round(hsv.v * 100)}%`} aria-describedby={`${id}-hint`}
          onPointerDown={event => { event.currentTarget.focus(); event.currentTarget.setPointerCapture(event.pointerId); point(event); }}
          onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) point(event); }}
          onPointerUp={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) { point(event); event.currentTarget.releasePointerCapture(event.pointerId); } }}
          onPointerCancel={() => { update(hexToHsv(current ?? "#FFFFFF")); }}
          onKeyDown={event => {
            if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
            event.preventDefault();
            const step = event.shiftKey ? .1 : .01, next = { ...colorRef.current };
            if (event.key === "ArrowLeft") next.s = Math.max(0, next.s - step);
            if (event.key === "ArrowRight") next.s = Math.min(1, next.s + step);
            if (event.key === "ArrowUp") next.v = Math.min(1, next.v + step);
            if (event.key === "ArrowDown") next.v = Math.max(0, next.v - step);
            if (event.key === "Home") next.s = 0;
            if (event.key === "End") next.s = 1;
            update(next);
          }}><span className={styles.cursor} style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }} /></div>
        <span id={`${id}-hint`} className={styles.hint}>좌우 방향키로 채도, 위아래 방향키로 밝기를 조절해요.</span>
        <input className={styles.hue} aria-label={`${accessibleLabel} 색조`} type="range" min={0} max={359} value={Math.round(hsv.h)}
          onChange={event => update({ ...colorRef.current, h: Number(event.target.value) })} />
        <label className={styles.hexRow}><span>HEX</span><input className={styles.hex} aria-label={`${accessibleLabel} 색상값`} value={draft} placeholder={draftEmpty ? "색상 없음" : undefined} maxLength={7} autoComplete="off" spellCheck={false} aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined}
          onChange={event => { setDraftEmpty(false); setDraft(event.target.value); setInvalid(false); }} onBlur={validateHex} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); validateHex(); } }} /></label>
        {invalid ? <p id={`${id}-error`} className={styles.error}>#과 여섯 자리 색상값을 입력해 주세요.</p> : null}
        <div className={styles.actions}>
          <Popover.Close asChild><button type="button" className="site-button site-button-outline">취소</button></Popover.Close>
          <button type="button" className="site-button site-button-primary" onClick={apply} disabled={disabled}>적용</button>
        </div>
      </Popover.Content></Popover.Portal>
    </Popover.Root>
    <AlertDialog>
      <AlertDialogTrigger asChild><button type="button" className="site-button site-button-ghost site-button-icon site-button-compact" aria-label={`${accessibleLabel} ${savedFallback ? "저장된 색상" : "기본색"} 복원`} title={`${resetTarget} 복원`} disabled={disabled || loading || !value}><RotateCcw size={15} aria-hidden="true" /></button></AlertDialogTrigger>
      <AlertDialogContent layer="preview" data-preview-color-reset>
        <AlertDialogHeader>
          <AlertDialogTitle>{resetTarget}으로 되돌릴까요?</AlertDialogTitle>
          <AlertDialogDescription>{accessibleLabel}을 {resetTarget}으로 되돌려요.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>취소</AlertDialogCancel>
          <AlertDialogAction onClick={() => { setOpen(false); onChange(undefined); }}>되돌리기</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}
