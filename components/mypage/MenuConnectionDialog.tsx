"use client";

import { useActionState, useId, useState } from "react";
import { manageCardMenuConnectionAction } from "@/app/mypage/menus/[menuId]/import/actions";
import { Button } from "@/app/components/ui/button";
import { Link as LinkIcon } from "@/app/components/ui/site-icon";
import { AmInput, AmNotice, AmSelect, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { AmKv } from "@/components/renewal/account";
import { MENU_CATALOG_CONFIRMATION, MENU_CATALOG_DISCONNECT_CONFIRMATION } from "@/lib/menu-catalog";

type MenuChoice = { id: string; name: string };
export type MenuConnection = { source: MenuChoice; target: MenuChoice };
type ConnectionProps = {
  menu: MenuChoice;
  connections: MenuConnection[];
  sourceOptions: MenuChoice[];
  canConnect: boolean;
};

/** 메뉴판 연결 popup (2026-12-04 renewal dialog). Same action, fields and typed confirmation as before. */
function ConnectionDialog({ menu, connections, sourceOptions, canConnect, onClose }: ConnectionProps & { onClose: () => void }) {
  const [result, action, pending] = useActionState(manageCardMenuConnectionAction.bind(null, menu.id), null);
  const [selectionId, setSelectionId] = useState("");
  const formId = useId();
  const fieldId = useId();
  const confirmationId = useId();

  const isLinked = connections.length > 0;
  const connection = connections.find(({ target }) => target.id === selectionId) ?? connections[0];
  const source = sourceOptions.find(({ id }) => id === selectionId);
  const hasForm = isLinked || (canConnect && sourceOptions.length > 0);
  const confirmationPhrase = isLinked ? MENU_CATALOG_DISCONNECT_CONFIRMATION : MENU_CATALOG_CONFIRMATION;

  return (
    <AmDialog open onOpenChange={next => { if (!next) onClose(); }} title="메뉴판 연결" subtitle={menu.name} busy={pending} footer={<>
      <button type="button" className={amButtonClass()} disabled={pending} onClick={onClose}>{hasForm ? "취소" : "닫기"}</button>
      {hasForm ? (
        <button type="submit" form={formId} className={amButtonClass({ variant: isLinked ? "danger" : "primary" })} disabled={pending || !(isLinked ? connection : source)}>
          {pending ? (isLinked ? "해제 중…" : "연결 중…") : isLinked ? "연결 해제" : "연결하기"}
        </button>
      ) : null}
    </>}>
      <form id={formId} action={action} aria-busy={pending} style={{ display: "contents" }}>
        {hasForm ? <>
          <input type="hidden" name="intent" value={isLinked ? "disconnect" : "connect"} />
          {!isLinked || connections.length > 1 ? (
            <div className="am-field">
              <label className="am-label" htmlFor={fieldId}>{isLinked ? "해제할 연결" : "원본 메뉴판"}</label>
              <AmSelect id={fieldId} name={isLinked ? undefined : "sourceMenuSiteId"} value={isLinked ? connection?.target.id ?? "" : source?.id ?? ""} onChange={event => setSelectionId(event.target.value)} disabled={pending}>
                {isLinked ? null : <option value="" disabled>메뉴판 선택</option>}
                {isLinked ? connections.map(({ source, target }) => (
                  <option key={target.id} value={target.id}>{source.name} → {target.name}</option>
                )) : sourceOptions.map(option => (
                  <option key={option.id} value={option.id}>{option.name}</option>
                ))}
              </AmSelect>
            </div>
          ) : null}
          {connection ? <>
            <input type="hidden" name="connectionSourceId" value={connection.source.id} />
            <input type="hidden" name="connectionTargetId" value={connection.target.id} />
            <AmKv rows={[{ label: "원본 메뉴판", value: connection.source.name }, { label: "연결된 메뉴판", value: connection.target.name }]} />
          </> : null}
          <AmNotice tone={isLinked ? "info" : "warning"}>{isLinked
            ? "현재 메뉴 내용은 유지되며, 해제한 메뉴판은 이후 공통 메뉴 정보가 따로 변경됩니다."
            : "연결하면 이 메뉴판의 기존 메뉴 구성이 선택한 원본의 메뉴 구성으로 교체됩니다. 이후 가져온 메뉴의 이름·가격·품절 상태 등 공통 정보가 함께 바뀝니다."}</AmNotice>
          <div className="am-field">
            <label className="am-label am-acc-type-label" htmlFor={confirmationId}>확인을 위해 <b>{confirmationPhrase}</b>를 입력해 주세요</label>
            <AmInput key={`${confirmationPhrase}-${connection?.target.id ?? source?.id ?? ""}`} id={confirmationId} name="confirmation" type="text" autoComplete="off" required disabled={pending} placeholder={confirmationPhrase} />
          </div>
        </> : !result ? (
          <p className="am-dialog-text">원본으로 선택할 수 있는 다른 메뉴판이 없어요.</p>
        ) : null}
        {result ? <AmNotice tone={result.status === "success" ? "success" : "error"} role={result.status === "success" ? "status" : "alert"}>{result.message}</AmNotice> : null}
      </form>
    </AmDialog>
  );
}

export default function MenuConnectionDialog(props: ConnectionProps) {
  const [open, setOpen] = useState(false);
  const linked = props.connections.length > 0;

  if (!open && !linked && !props.canConnect) return null;

  return (
    <>
      <Button type="button" size="icon" iconSize="compact" iconAppearance="framed" variant="outline" className="site-menu-card-connection"
        data-menu-linked={linked} aria-haspopup="dialog" onClick={() => setOpen(true)}
        aria-label={`${props.menu.name} 메뉴판 연결${linked ? ` (${props.connections.length}개 연결됨)` : ""}`}
        title={linked ? `메뉴판 ${props.connections.length}개 연결됨` : "메뉴판 연결"}>
        <LinkIcon aria-hidden="true" />
      </Button>
      {open ? <ConnectionDialog {...props} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
