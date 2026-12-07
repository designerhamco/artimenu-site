"use client";

import "@/components/renewal/menu-import.css";

import Link from "next/link";
import { useActionState, useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { manageCardMenuConnectionAction, type MenuImportMutationResult } from "@/app/mypage/menus/[menuId]/import/actions";
import { ArrowRight, ChevronDown } from "@/app/components/ui/site-arrow";
import { Check, FileText, Link as LinkIcon } from "@/app/components/ui/site-icon";
import { AmInput, AmNotice, AmSelect, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import {
  MENU_CATALOG_CONFIRMATION,
  MENU_CATALOG_DISCONNECT_CONFIRMATION,
  MENU_CATALOG_LINKED_SHARED_FIELDS,
  MENU_CATALOG_MENU_SPECIFIC_FIELDS,
  type MenuCatalogImportMode,
} from "@/lib/menu-catalog";

/** A menu shown in the dialog: name plus one meta line such as "베이직 · 공개중". */
export type MenuImportChoice = { id: string; name: string; meta: string; itemCount?: number | null };
export type MenuLinkedChoice = MenuImportChoice & { since: string | null };

/**
 * What the dialog shows for one menu (2026-12-07, MenuImport canvas):
 * - import: pick a source and a mode (① / ②), or the empty state (⑦) without sources;
 * - published: importing is locked while customers see the menu (③);
 * - linked-target: this menu receives a source's menu data (④) — view and disconnect only;
 * - linked-source: this menu is the source of other menus (⑤) — one row per menu with its own 해제.
 */
export type MenuImportState =
  | { kind: "import"; sources: MenuImportChoice[] }
  | { kind: "published"; publishHref: string }
  | { kind: "linked-target"; source: MenuLinkedChoice }
  | { kind: "linked-source"; targets: MenuLinkedChoice[] };

export type MenuImportDialogProps = {
  menu: MenuImportChoice;
  state: MenuImportState;
  /** 메뉴판 구성 tab of this menu (⑥ 메뉴판 구성 보기). */
  menuHref: string;
  /** From a My Menu card: "메뉴판 편집으로 가기" in the linked view. */
  editHref?: string;
  /** Where 새 메뉴판 만들기 goes in the empty state. */
  newMenuHref?: string;
};

export const MENU_IMPORT_OPEN_EVENT = "artimenu:menu-import-open";

/** Korean particle after a name: "썸머 블루와" / "오브 커피와" / "한강과". */
export function withParticle(name: string, vowel: string, consonant: string) {
  const code = name.trim().charCodeAt(name.trim().length - 1);
  const hasFinal = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0;
  return `${name}${hasFinal ? consonant : vowel}`;
}

function sourceMeta(choice: MenuImportChoice) {
  return typeof choice.itemCount === "number" ? `${choice.meta} · 메뉴 ${choice.itemCount}개` : choice.meta;
}

function DirectionStrip({ from, fromLabel, to, linked = false }: { from: MenuImportChoice | null; fromLabel: string; to: MenuImportChoice; linked?: boolean }) {
  return (
    <div className="am-imp-dir">
      <div className="am-imp-box" data-role={from ? "from" : "empty"}>
        <small>{fromLabel}</small>
        <b>{from ? from.name : "메뉴판을 골라 주세요"}</b>
        <span>{from ? sourceMeta(from) : " "}</span>
      </div>
      <div className="am-imp-arrow" data-linked={linked || undefined} data-empty={!from || undefined} aria-hidden="true">
        {linked ? <LinkIcon /> : <ArrowRight />}
      </div>
      <div className="am-imp-box" data-role="me">
        <small>이 메뉴판</small>
        <b>{to.name}</b>
        <span>{to.meta}</span>
      </div>
    </div>
  );
}

function SharedFieldsFold() {
  return (
    <details className="am-imp-fold">
      <summary>함께 바뀌는 것 · 따로 관리하는 것<ChevronDown aria-hidden="true" /></summary>
      <div className="am-imp-lists">
        <div>
          <p>함께 바뀌어요</p>
          <ul>{MENU_CATALOG_LINKED_SHARED_FIELDS.map(field => <li key={field}><Check aria-hidden="true" />{field}</li>)}</ul>
        </div>
        <div data-kind="separate">
          <p>메뉴판마다 따로예요</p>
          <ul>{MENU_CATALOG_MENU_SPECIFIC_FIELDS.map(field => <li key={field}>{field}</li>)}</ul>
        </div>
      </div>
    </details>
  );
}

function ConfirmField({ id, phrase, value, onChange, disabled, verb = "확인을 위해" }: { id: string; phrase: string; value: string; onChange: (value: string) => void; disabled: boolean; verb?: string }) {
  return (
    <div className="am-field">
      <label className="am-label am-imp-confirm" htmlFor={id}>{verb} <b>{phrase}</b>를 입력해 주세요</label>
      <AmInput id={id} name="confirmation" type="text" autoComplete="off" required disabled={disabled} placeholder={phrase}
        value={value} onChange={event => onChange(event.target.value)} data-typed={value.trim() === phrase || undefined} />
    </div>
  );
}

type Done = { title: string; detail: string; showMenu: boolean };
type Shared = { menu: MenuImportChoice; onClose: () => void; onBusy: (busy: boolean) => void; onDone: (done: Done) => void };

function useReportBusy(pending: boolean, onBusy: (busy: boolean) => void) {
  useEffect(() => { onBusy(pending); }, [pending, onBusy]);
}

/** ① / ② — pick the source and the mode, type the phrase, import. */
function ImportForm({ menu, sources, onClose, onBusy, onDone, footer }: Shared & { sources: MenuImportChoice[]; footer: HTMLElement | null }) {
  const [result, action, pending] = useActionState<MenuImportMutationResult | null, FormData>(manageCardMenuConnectionAction.bind(null, menu.id), null);
  const [sourceId, setSourceId] = useState(sources.length === 1 ? sources[0].id : "");
  const [mode, setMode] = useState<MenuCatalogImportMode>("linked");
  const [confirmation, setConfirmation] = useState("");
  const formId = useId();
  const sourceFieldId = useId();
  const confirmationId = useId();
  const source = sources.find(({ id }) => id === sourceId) ?? null;
  useReportBusy(pending, onBusy);

  useEffect(() => {
    if (result?.status !== "success" || !result.imported || !source) return;
    onDone({
      title: `${source.name}의 메뉴 ${result.imported.itemCount}개를 가져왔어요.`,
      detail: result.imported.mode === "linked" ? `이제 ${withParticle(source.name, "와", "과")} 메뉴 정보가 함께 바뀌어요.` : "이후에는 따로 관리해요.",
      showMenu: true,
    });
    // Only a new result may finish the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  const ready = Boolean(source) && confirmation.trim() === MENU_CATALOG_CONFIRMATION;
  return (
    <>
      <form id={formId} action={action} aria-busy={pending} className="am-imp-form">
        <input type="hidden" name="intent" value="import" />
        <DirectionStrip from={source} fromLabel="가져올 메뉴판" to={menu} />
        {source ? (
          <p className="am-imp-note"><em>{menu.name}</em>의 메뉴가 <em>{source.name}</em> 내용으로 바뀌어요. {source.name}{" "}메뉴판은 그대로예요.</p>
        ) : null}
        <div className="am-field">
          <label className="am-label" htmlFor={sourceFieldId}>가져올 메뉴판</label>
          <AmSelect id={sourceFieldId} name="sourceMenuSiteId" value={sourceId} required disabled={pending} onChange={event => setSourceId(event.target.value)}>
            <option value="" disabled>메뉴판 선택</option>
            {sources.map(option => <option key={option.id} value={option.id}>{option.name} · {option.meta}</option>)}
          </AmSelect>
        </div>
        <fieldset className="am-imp-modes" disabled={pending}>
          <legend className="am-label">가져온 뒤에는</legend>
          <label className="am-imp-mode">
            <input type="radio" name="mode" value="linked" checked={mode === "linked"} onChange={() => setMode("linked")} />
            <b>원본과 함께 바뀌기</b>
            <span>{source ? `${source.name}에서` : "원본에서"} 이름·가격·품절을 고치면 여기도 같이 바뀌어요.</span>
          </label>
          <label className="am-imp-mode">
            <input type="radio" name="mode" value="independent" checked={mode === "independent"} onChange={() => setMode("independent")} />
            <b>한 번만 복사하기</b>
            <span>지금 내용만 복사해요. 이후에는 따로 관리해요.</span>
          </label>
        </fieldset>
        {mode === "linked" ? <SharedFieldsFold /> : null}
        <AmNotice tone="warning">{menu.name}에 있던 <b>페이지·카테고리·메뉴·타임세일·위젯은 지워져요.</b> 디자인은 그대로예요.</AmNotice>
        <ConfirmField id={confirmationId} phrase={MENU_CATALOG_CONFIRMATION} value={confirmation} onChange={setConfirmation} disabled={pending} />
        {result && result.status !== "success" ? <AmNotice tone="error" role="alert">{result.message}</AmNotice> : null}
      </form>
      {footer ? createPortal(<>
        <button type="button" className={amButtonClass()} disabled={pending} onClick={onClose}>취소</button>
        <button type="submit" form={formId} className={amButtonClass({ variant: "primary" })} disabled={pending || !ready}>{pending ? "가져오는 중…" : "가져오기"}</button>
      </>, footer) : null}
    </>
  );
}

/** ④ — this menu receives the source's menu data: view the connection and end it. */
function LinkedTargetForm({ menu, source, editHref, onClose, onBusy, onDone, footer }: Shared & { source: MenuLinkedChoice; editHref?: string; footer: HTMLElement | null }) {
  const [result, action, pending] = useActionState<MenuImportMutationResult | null, FormData>(manageCardMenuConnectionAction.bind(null, menu.id), null);
  const [confirmation, setConfirmation] = useState("");
  const formId = useId();
  const confirmationId = useId();
  useReportBusy(pending, onBusy);

  useEffect(() => {
    if (result?.status !== "success") return;
    onDone({ title: `${withParticle(source.name, "와", "과")} 연결을 해제했어요.`, detail: "지금 메뉴는 그대로 남고, 이제부터 따로 바뀌어요.", showMenu: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  const ready = confirmation.trim() === MENU_CATALOG_DISCONNECT_CONFIRMATION;
  return (
    <>
      <form id={formId} action={action} aria-busy={pending} className="am-imp-form">
        <input type="hidden" name="intent" value="disconnect" />
        <input type="hidden" name="connectionSourceId" value={source.id} />
        <input type="hidden" name="connectionTargetId" value={menu.id} />
        <DirectionStrip from={source} fromLabel="원본" to={menu} linked />
        <p className="am-imp-note"><span className="am-imp-chip">연결됨</span> · {source.since ? `${source.since}부터 ` : ""}{withParticle(source.name, "와", "과")} 메뉴 정보가 함께 바뀌어요.</p>
        <SharedFieldsFold />
        <AmNotice tone="info">해제해도 지금 메뉴는 그대로 남아요. 그 뒤로는 메뉴판마다 따로 바뀌어요.</AmNotice>
        <ConfirmField id={confirmationId} verb="해제하려면" phrase={MENU_CATALOG_DISCONNECT_CONFIRMATION} value={confirmation} onChange={setConfirmation} disabled={pending} />
        {result && result.status !== "success" ? <AmNotice tone="error" role="alert">{result.message}</AmNotice> : null}
      </form>
      {footer ? createPortal(<>
        {editHref ? <Link href={editHref} className="am-imp-link am-push-start">메뉴판 편집으로 가기</Link> : null}
        <button type="button" className={amButtonClass()} disabled={pending} onClick={onClose}>닫기</button>
        <button type="submit" form={formId} className={amButtonClass({ variant: "danger-fill" })} disabled={pending || !ready}>{pending ? "해제 중…" : "연결 해제"}</button>
      </>, footer) : null}
    </>
  );
}

/** ⑤ — one row of the source's linked menus; 해제 opens its own confirmation under the row. */
function LinkedSourceRow({ menu, target, open, onToggle, onBusy, onDisconnected }: {
  menu: MenuImportChoice; target: MenuLinkedChoice; open: boolean; onToggle: (open: boolean) => void;
  onBusy: (busy: boolean) => void; onDisconnected: (message: string) => void;
}) {
  const [result, action, pending] = useActionState<MenuImportMutationResult | null, FormData>(manageCardMenuConnectionAction.bind(null, menu.id), null);
  const [confirmation, setConfirmation] = useState("");
  const confirmationId = useId();
  useReportBusy(pending, onBusy);

  useEffect(() => {
    if (result?.status === "success") onDisconnected(`${withParticle(target.name, "와", "과")} 연결을 해제했어요. ${target.name}의 지금 메뉴는 그대로 남아요.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  return (
    <li data-open={open || undefined}>
      <div className="am-imp-row">
        <span><b>{target.name}</b><em>{target.meta}{target.since ? ` · ${target.since} 연결` : ""}</em></span>
        <button type="button" className={amButtonClass({ size: "sm" })} aria-expanded={open} disabled={pending} onClick={() => { setConfirmation(""); onToggle(!open); }}>해제</button>
      </div>
      {open ? (
        <form action={action} aria-busy={pending} className="am-imp-row-confirm">
          <input type="hidden" name="intent" value="disconnect" />
          <input type="hidden" name="connectionSourceId" value={menu.id} />
          <input type="hidden" name="connectionTargetId" value={target.id} />
          <AmNotice tone="info">{target.name}의 지금 메뉴는 그대로 남고, 그 뒤로는 따로 바뀌어요.</AmNotice>
          <ConfirmField id={confirmationId} verb="해제하려면" phrase={MENU_CATALOG_DISCONNECT_CONFIRMATION} value={confirmation} onChange={setConfirmation} disabled={pending} />
          {result && result.status !== "success" ? <AmNotice tone="error" role="alert">{result.message}</AmNotice> : null}
          <div className="am-imp-row-actions">
            <button type="button" className={amButtonClass({ size: "sm" })} disabled={pending} onClick={() => onToggle(false)}>취소</button>
            <button type="submit" className={amButtonClass({ variant: "danger-fill", size: "sm" })} disabled={pending || confirmation.trim() !== MENU_CATALOG_DISCONNECT_CONFIRMATION}>
              {pending ? "해제 중…" : `${target.name} 연결 해제`}
            </button>
          </div>
        </form>
      ) : null}
    </li>
  );
}

/**
 * One dialog for 메뉴 가져오기 and its connection (2026-12-07, MenuImport canvas). The editor's store bar opens it for
 * every state; a My Menu card opens it only for linked menus (view + disconnect). Same server action, typed phrases
 * and checks as before; connecting happens only by importing in the editor.
 */
export function MenuImportDialog(props: MenuImportDialogProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  // Each opening starts fresh: a new session remounts the content and forgets the last result.
  const [session, setSession] = useState(0);
  const [wasOpen, setWasOpen] = useState(props.open);
  if (props.open !== wasOpen) {
    setWasOpen(props.open);
    if (props.open) setSession(value => value + 1);
  }
  return <MenuImportDialogContent key={session} {...props} />;
}

function MenuImportDialogContent({ open, onOpenChange, menu, state: liveState, menuHref, editHref, newMenuHref = "/templates" }: MenuImportDialogProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [openRow, setOpenRow] = useState<string | null>(null);
  // A server action returns its result together with the refreshed page, which already shows the new state
  // (an import makes this menu linked). Hold the view that sent the request until it has read its result.
  const [frozen, setFrozen] = useState<MenuImportState | null>(null);
  const liveRef = useRef(liveState);
  useEffect(() => { liveRef.current = liveState; }, [liveState]);
  const state = frozen ?? liveState;
  const close = () => onOpenChange(false);
  const reportBusy = useCallback((next: boolean) => {
    setBusy(next);
    if (next) setFrozen(current => current ?? liveRef.current);
  }, []);
  const finish = useCallback((next: Done) => { setDone(next); setFrozen(null); }, []);

  const linked = state.kind === "linked-target" || state.kind === "linked-source";
  const title = done ? (done.showMenu ? "메뉴 가져오기" : "메뉴 연결") : linked || flash ? "메뉴 연결" : "메뉴 가져오기";
  const shared: Shared = { menu, onClose: close, onBusy: reportBusy, onDone: finish };
  // Forms render their own buttons into the dialog's footer, so the dialog stays mounted while the view changes.
  const [footerSlot, setFooterSlot] = useState<HTMLElement | null>(null);
  let body: ReactNode;
  let footer: ReactNode = null;

  if (done) {
    body = <AmNotice tone="success" role="status"><b>{done.title}</b><br />{done.detail}</AmNotice>;
    footer = <>
      <button type="button" className={amButtonClass({ variant: done.showMenu ? "outline" : "primary" })} onClick={close}>닫기</button>
      {done.showMenu ? <Link href={menuHref} className={amButtonClass({ variant: "primary" })} onClick={close}>메뉴판 구성 보기</Link> : null}
    </>;
  } else if (state.kind === "linked-target") {
    body = <LinkedTargetForm {...shared} source={state.source} editHref={editHref} footer={footerSlot} />;
  } else if (state.kind === "linked-source" || flash) {
    const targets = state.kind === "linked-source" ? state.targets : [];
    body = <>
      {flash ? <AmNotice tone="success" role="status">{flash}</AmNotice> : null}
      {targets.length ? <>
        <p className="am-imp-note" data-flush>이 메뉴판은 <em>원본</em>이에요. 여기서 고친 메뉴 정보가 아래 <em>{targets.length}곳</em>에 함께 바뀌어요.</p>
        <ul className="am-imp-links">
          {targets.map(target => (
            <LinkedSourceRow key={target.id} menu={menu} target={target} open={openRow === target.id}
              onToggle={next => setOpenRow(next ? target.id : null)} onBusy={reportBusy}
              onDisconnected={message => { setOpenRow(null); setFlash(message); setFrozen(null); }} />
          ))}
        </ul>
      </> : null}
    </>;
    footer = <button type="button" className={amButtonClass()} disabled={busy} onClick={close}>닫기</button>;
  } else if (state.kind === "published") {
    body = <>
      <DirectionStrip from={null} fromLabel="가져올 메뉴판" to={menu} />
      <AmNotice tone="info"><b>공개 중인 메뉴판에는 가져올 수 없어요.</b><br />손님이 보고 있는 메뉴가 갑자기 바뀌지 않도록 막아 두었어요. 비공개로 바꾸면 가져올 수 있어요.</AmNotice>
    </>;
    footer = <>
      <button type="button" className={amButtonClass()} onClick={close}>닫기</button>
      <Link href={state.publishHref} className={amButtonClass()} onClick={close}>공개 설정으로 가기</Link>
    </>;
  } else if (!state.sources.length) {
    body = <div className="am-imp-empty"><FileText aria-hidden="true" /><b>가져올 다른 메뉴판이 없어요</b><p>메뉴판이 두 개 이상 있을 때 쓸 수 있어요.</p></div>;
    footer = <>
      <button type="button" className={amButtonClass()} onClick={close}>닫기</button>
      <Link href={newMenuHref} className={amButtonClass()}>새 메뉴판 만들기</Link>
    </>;
  } else {
    body = <ImportForm {...shared} sources={state.sources} footer={footerSlot} />;
  }

  return (
    <AmDialog open={open} onOpenChange={onOpenChange} title={title} subtitle={menu.name} busy={busy} footer={<>{footer}<span ref={setFooterSlot} className="am-imp-foot-slot" /></>}>
      {body}
    </AmDialog>
  );
}

/** Button that opens the editor's single 메뉴 가져오기 dialog (store bar, side card and the phone ⋯ menu share it). */
export function MenuImportTrigger({ className, children, label }: { className: string; children: ReactNode; label?: string }) {
  return (
    <button type="button" className={className} aria-haspopup="dialog" aria-label={label}
      onClick={() => window.dispatchEvent(new Event(MENU_IMPORT_OPEN_EVENT))}>
      {children}
    </button>
  );
}

/** Mounted once in the editor: opens on a trigger or on `?import=1` (old import page links). */
export function MenuImportDialogHost(props: MenuImportDialogProps) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(MENU_IMPORT_OPEN_EVENT, show);
    const url = new URL(window.location.href);
    if (url.searchParams.get("import") === "1") {
      url.searchParams.delete("import");
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
      show();
    }
    return () => window.removeEventListener(MENU_IMPORT_OPEN_EVENT, show);
  }, []);
  return <MenuImportDialog {...props} open={open} onOpenChange={setOpen} />;
}
