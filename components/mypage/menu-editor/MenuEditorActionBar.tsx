"use client";

import { EDITOR_SAVED_EVENT } from "@/lib/menu-editor-events";
import { unsavedChanges } from "@/lib/unsaved-changes";
import { useUnsavedChanges } from "@/components/ui/useUnsavedChanges";
import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import AmDialog from "@/components/renewal/AmDialog";
import { ChevronUp } from "@/app/components/ui/site-arrow";

export const MenuEditorDirtyContext = createContext(false);
export const MenuEditorWorkspaceActionsContext = createContext<ReactNode>(null);

/** One unsaved entity in the Basic 메뉴판 구성 tab, listed from the renewal save bar ("변경 n개 ⌃"). */
export type MenuEditorChange = { key: string; id: string; kind: string; status: "추가" | "수정" | "삭제"; label: string; target?: { type: "item" | "category" | "widget" | "page"; pageId?: string; categoryId?: string } };
export const MenuEditorChangesContext = createContext<{ changes: MenuEditorChange[]; onSelect: (change: MenuEditorChange) => void } | null>(null);

/** Keep the original buttons inside their form, including native validation and Server Actions. */
/** Groups paired draft inputs (draft_x_url/draft_x_path/delete_x) into one user-facing change. */
export function getChangedFieldCount(baseline: Array<[string, string]>, current: Array<[string, string]>) {
  const group = (key: string) => key.replace(/^(draft_|delete_)/, "").replace(/_(url|path|present)$/, "");
  const collect = (entries: Array<[string, string]>) => {
    const map = new Map<string, string[]>();
    for (const [key, value] of entries) {
      const name = group(key);
      map.set(name, [...(map.get(name) ?? []), `${key}=${value}`]);
    }
    return map;
  };
  const before = collect(baseline);
  const after = collect(current);
  let count = 0;
  for (const name of new Set([...before.keys(), ...after.keys()])) {
    if (JSON.stringify((before.get(name) ?? []).sort()) !== JSON.stringify((after.get(name) ?? []).sort())) count += 1;
  }
  return count;
}

/** Leaving unmounts the tab, so its form needs no clearing. */
function keepChangesOnLeave() {}
/** Mounted only inside the menu editor (it needs the app router). */
function EditorLeaveGuard({ dirty, pending }: { dirty: boolean; pending: boolean }) {
  useUnsavedChanges({ dirty, pending, discard: keepChangesOnLeave });
  return null;
}

export default function MenuEditorActionBar({ children, pending: externalPending = false, dirty: externalDirty, formId, onCancel, countChanges = false, cancelLabel = "미저장 수정 취소", cancelDescription, layout, appearance, leading, surface }: {
  /** "settings": the store-operations 설정 save band with its own `am-st-save` class (ops-settings.css). */
  surface?: "settings";
  /** Body of the cancel confirmation; defaults to the editor wording. */
  cancelDescription?: string;
  /** Renewal bar: tab-level actions on the left, next to the status (템플릿 샘플로 되돌리기). */
  leading?: ReactNode;
  children: ReactNode;
  pending?: boolean;
  dirty?: boolean;
  formId?: string;
  onCancel?: () => void;
  /** Show "저장하지 않은 변경 N개" from the owning form's field differences. */
  countChanges?: boolean;
  cancelLabel?: string;
  /** "split": mobile shows status above an equal-height cancel/save row (Basic 기본 정보). */
  layout?: "split";
  /** "renewal": the 2026-12 renewal bar (components/renewal/renewal.css), with no shared site-* paint. */
  appearance?: "renewal";
}) {
  const workspaceDirty = useContext(MenuEditorDirtyContext);
  const workspaceActions = useContext(MenuEditorWorkspaceActionsContext);
  const changesContext = useContext(MenuEditorChangesContext);
  const changes = changesContext?.changes;
  const [changesOpen, setChangesOpen] = useState(false);
  const changesRef = useRef<HTMLDivElement>(null);
  const changesListId = useId();
  useEffect(() => {
    if (!changesOpen) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !changesRef.current?.contains(event.target as Node)) setChangesOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [changesOpen]);
  const ref = useRef<HTMLDivElement>(null);
  const { pending: formPending } = useFormStatus();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [edited, setEdited] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [changeCount, setChangeCount] = useState(0);
  const pending = externalPending || formPending;

  useEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    const workspace = bar.closest<HTMLElement>("[data-basic-item-editor], .site-editor-workspace");
    const measure = () => {
      const height = `${bar.getBoundingClientRect().height}px`;
      workspace?.style.setProperty("--menu-editor-action-bar-height", height);
      document.documentElement.style.setProperty("--menu-editor-action-bar-height", height);
    };
    const resize = new ResizeObserver(measure);
    resize.observe(bar);
    measure();
    const form = formId ? document.getElementById(formId) : bar.closest("form");
    const scope = bar.closest("[data-basic-editor-management]") ?? bar.closest("[data-basic-item-form]") ?? form ?? bar.parentElement;
    if (!scope) return;
    let frame = 0;
    const entries = (): Array<[string, string]> => form instanceof HTMLFormElement ? Array.from(new FormData(form).entries()).filter(([key]) => !key.startsWith("$ACTION_")).map(([key, value]) => [key, typeof value === "string" ? value : value.name]) : [];
    const signature = () => form instanceof HTMLFormElement ? JSON.stringify(entries()) : "";
    let baseline = signature();
    let baselineEntries = entries();
    const refresh = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setEdited(scope.getAttribute("data-editor-dirty") === "true" || signature() !== baseline);
        if (countChanges) setChangeCount(getChangedFieldCount(baselineEntries, entries()));
        setHasError(Boolean(bar.querySelector('.site-editor-save-feedback:not([hidden])')));
      });
    };
    const reset = () => { baseline = signature(); baselineEntries = entries(); refresh(); };
    const observer = new MutationObserver(refresh);
    observer.observe(scope, { subtree: true, childList: true, attributes: true, attributeFilter: ["value", "checked", "hidden", "data-editor-dirty", "disabled"] });
    scope.addEventListener("input", refresh);
    scope.addEventListener("change", refresh);
    scope.addEventListener("reset", reset);
    window.addEventListener(EDITOR_SAVED_EVENT, reset);
    refresh();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      workspace?.style.removeProperty("--menu-editor-action-bar-height");
      document.documentElement.style.removeProperty("--menu-editor-action-bar-height");
      scope.removeEventListener("input", refresh);
      scope.removeEventListener("change", refresh);
      scope.removeEventListener("reset", reset);
      window.removeEventListener(EDITOR_SAVED_EVENT, reset);
    };
  }, [formId, countChanges]);

  const dirty = Boolean(workspaceDirty || externalDirty || edited || (changes && changes.length > 0));
  // Inside the menu editor, leaving a tab with unsaved changes asks first. Store-operations settings use this
  // bar too, but their pages are not marked [data-unsaved-commit], so their own saves must stay unguarded.
  const [inMenuEditor, setInMenuEditor] = useState(false);
  useEffect(() => { setInMenuEditor(Boolean(ref.current?.closest('[data-editor-layout="workspace"][data-unsaved-commit]'))); }, []);
  const state =pending ? "pending" : hasError ? "error" : dirty ? "dirty" : "saved";
  function cancelChanges() {
    if (pending || !dirty) return;
    setCancelOpen(false);
    if (onCancel) onCancel();
    else {
      const url = new URL(window.location.href);
      url.searchParams.delete("message");
      url.searchParams.delete("error");
      url.searchParams.delete("designDraft");
      url.searchParams.delete("designReset");
      unsavedChanges.forgetChanges();
      window.location.assign(url.toString());
    }
  }

  const dirtyLabel = countChanges && changeCount > 0 ? `저장하지 않은 변경 ${changeCount}개` : "저장하지 않은 변경사항";
  const renewal = appearance === "renewal";
  const statusLabel = pending ? "저장 중…" : hasError ? "입력값과 저장 결과를 확인해 주세요" : dirty ? dirtyLabel : "모든 변경사항이 저장됨";
  // The save bar sits inside a transformed/sticky area, so this one uses the portal dialog.
  const cancelDialog = dirty && <>
    <button type="button" className={renewal ? "am-btn" : "site-button site-button-outline"} data-editor-cancel disabled={!dirty || pending} aria-haspopup="dialog" onClick={() => setCancelOpen(true)}>{cancelLabel}</button>
    <AmDialog open={cancelOpen} onOpenChange={setCancelOpen} size="sm" title="저장하지 않은 수정을 취소할까요?" footer={<>
      <button type="button" className="am-btn" onClick={() => setCancelOpen(false)}>계속 편집</button>
      <button type="button" className="am-btn am-btn-primary" disabled={pending} onClick={cancelChanges}>수정 취소</button>
    </>}>
      <p className="am-dialog-text">{cancelDescription ?? "이 탭에서 저장하지 않은 수정만 버리고 마지막 저장 상태로 돌아가요. 템플릿 샘플로 되돌리기와는 달라요."}</p>
    </AmDialog>
  </>;
  if (renewal) {
    const listedChanges = !pending && !hasError && changes && changes.length > 0 ? changes : null;
    return <div ref={ref} className={surface === "settings" ? "am-st-save" : "am-savebar"} data-state={state} aria-label="편집 작업">
      {inMenuEditor && <EditorLeaveGuard dirty={dirty} pending={pending} />}
      <div className="site-container">
        <div className="am-savebar-inner">
          <div className="am-savebar-leading">
            {listedChanges ? (
              <div ref={changesRef} className="am-changes">
                <button type="button" className="am-savebar-status am-changes-toggle" aria-expanded={changesOpen} aria-controls={changesListId} onClick={() => setChangesOpen(open => !open)}>
                  <span role="status" aria-live="polite">저장하지 않은 변경 {listedChanges.length}개</span>
                  <ChevronUp size={16} aria-hidden="true" />
                </button>
                {changesOpen && <div id={changesListId} className="am-changes-panel" role="dialog" aria-label="저장하지 않은 변경">
                  <p className="am-changes-title">저장하지 않은 변경 {listedChanges.length}개</p>
                  <ul className="am-changes-list">
                    {listedChanges.map(change => <li key={change.key}>
                      {change.target ? <button type="button" className="am-changes-row" onClick={() => { setChangesOpen(false); changesContext?.onSelect(change); }}>
                        <span className="am-changes-status" data-status={change.status}>{change.status}</span><span className="am-changes-kind">{change.kind}</span><span className="am-changes-label">{change.label}</span>
                      </button> : <span className="am-changes-row">
                        <span className="am-changes-status" data-status={change.status}>{change.status}</span><span className="am-changes-kind">{change.kind}</span><span className="am-changes-label">{change.label}</span>
                      </span>}
                    </li>)}
                  </ul>
                </div>}
              </div>
            ) : !hasError && <p className="am-savebar-status" role="status" aria-live="polite">{statusLabel}</p>}
            <div className="am-savebar-issues" />
            {(leading ?? workspaceActions) && <fieldset className="am-savebar-tools" disabled={pending} aria-label="탭 공통 작업">{leading ?? workspaceActions}</fieldset>}
          </div>
          <div className="am-savebar-controls">
            {cancelDialog}
            {children}
          </div>
        </div>
      </div>
    </div>;
  }
  return <div ref={ref} className="site-editor-action-bar" data-state={state} data-layout={layout} aria-label="편집 작업">
    {inMenuEditor && <EditorLeaveGuard dirty={dirty} pending={pending} />}
    <div className="site-container">
      <div className="site-editor-action-bar-inner">
        <div className="site-editor-action-bar-leading">
          <p className="site-editor-save-status type-body-sm" role="status" aria-live="polite">
            <span aria-hidden="true" />
            {statusLabel}
          </p>
          {workspaceActions && <fieldset className="site-action-row" disabled={pending} aria-label="메뉴판 구성 공통 작업">{workspaceActions}</fieldset>}
        </div>
        <div className="site-editor-action-bar-controls">
          {children}
          {cancelDialog}
        </div>
      </div>
    </div>
  </div>;
}
