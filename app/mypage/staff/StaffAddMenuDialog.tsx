"use client";

import { useActionState, useId, useState } from "react";

import { Plus } from "@/app/components/ui/site-icon";
import { AmNotice, amButtonClass } from "@/components/renewal";
import { useStepUp } from "@/components/renewal/AmStepUp";
import AmDialog from "@/components/renewal/AmDialog";
import { AmOption } from "@/components/renewal/account";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import { STAFF_INVITATION_ROLE_DESCRIPTIONS, STAFF_INVITATION_ROLE_LABELS, STAFF_SELECTABLE_ROLES } from "@/lib/staff-invitations";
import type { MenuSiteMemberRole } from "@/lib/menu-site-permissions";
import { addStaffMenusAction, type StaffAddMenuActionState } from "./actions";

export type StaffAddMenuPerson = {
  userId: string;
  name: string;
  email: string | null;
  /** The person's current menus of this owner, with the role label shown on locked rows. */
  current: { menuSiteId: string; roleLabel: string }[];
  defaultRole: string;
};

const initial: StaffAddMenuActionState = { status: "idle", message: "" };

/**
 * 메뉴판 추가 (2026-12-16, canvas StaffAddMenu 01; user: "추천대로 만들기"): puts an existing staff person on more of
 * the owner's menus with one role and no e-mail. The trigger sits under the person's name; the invitation dialog can
 * also open it (`open` / `onOpenChange`, no trigger) when the typed e-mail already belongs to a staff person.
 */
export default function StaffAddMenuDialog({ person, menuSites, open: controlledOpen, onOpenChange, trigger = true, initialRole }: {
  person: StaffAddMenuPerson;
  menuSites: { id: string; name: string }[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: boolean;
  initialRole?: string;
}) {
  const formId = useId();
  const stepUp = useStepUp();
  const [ownOpen, setOwnOpen] = useState(false);
  const open = controlledOpen ?? ownOpen;
  const setOpen = (next: boolean) => { if (onOpenChange) onOpenChange(next); else setOwnOpen(next); };
  const [state, formAction, pending] = useActionState(addStaffMenusAction, initial);
  const startRole = (initialRole ?? person.defaultRole) as MenuSiteMemberRole;
  const [role, setRole] = useState<MenuSiteMemberRole>((STAFF_SELECTABLE_ROLES as readonly string[]).includes(startRole) ? startRole : "order_staff");
  const currentBySite = new Map(person.current.map(row => [row.menuSiteId, row.roleLabel]));
  const free = menuSites.filter(site => !currentBySite.has(site.id));
  const [picked, setPicked] = useState<ReadonlySet<string>>(() => new Set(free.slice(0, 1).map(site => site.id)));

  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state.status === "success") setOpen(false);
  }

  if (!free.length && trigger) return null;

  async function openDialog() {
    if (!(await stepUp.ensure("직원 메뉴판 추가", "staff"))) return;
    setPicked(new Set(free.slice(0, 1).map(site => site.id)));
    setOpen(true);
  }

  return (
    <>
      <ActionFeedbackToast message={state.message} tone={state.status === "success" ? "success" : "error"} eventKey={state} />
      {trigger ? <button type="button" className={`${amButtonClass({ size: "sm" })} am-staff-addm`} aria-haspopup="dialog" onClick={() => void openDialog()}>
        <Plus aria-hidden="true" />메뉴판 추가
      </button> : null}
      {stepUp.dialog}
      <AmDialog open={open} onOpenChange={setOpen} title="메뉴판 추가" subtitle="이미 함께 일하는 직원이라 메일 없이 바로 추가돼요" size="lg" busy={pending}
        footer={<>
          <button type="button" className={amButtonClass()} disabled={pending} onClick={() => setOpen(false)}>취소</button>
          <button type="submit" form={formId} className={amButtonClass({ variant: "primary" })} disabled={pending || picked.size === 0}>
            {pending ? "추가하는 중..." : picked.size ? `${picked.size}곳에 추가` : "메뉴판을 골라 주세요"}
          </button>
        </>}>
        <form id={formId} action={formAction} aria-busy={pending} style={{ display: "contents" }}>
          <input type="hidden" name="staffUserId" value={person.userId} />
          <input type="hidden" name="role" value={role} />
          <div className="am-staff-person">
            <b>{person.name}</b>
            <span>{[person.email && person.email !== person.name ? person.email : null, `지금 메뉴판 ${person.current.length}곳`].filter(Boolean).join(" · ")}</span>
          </div>
          <div className="am-field">
            <span className="am-label" id={`${formId}-menus`}>추가할 메뉴판<span className="am-optional">{picked.size}곳 고름</span></span>
            <fieldset className="am-picks" disabled={pending} aria-labelledby={`${formId}-menus`}>
              {menuSites.map(site => {
                const has = currentBySite.get(site.id);
                return (
                  <label key={site.id} className="am-pick" data-locked={has ? "" : undefined}>
                    <input type="checkbox" name={has ? undefined : "menuSiteIds"} value={site.id} disabled={Boolean(has)} checked={has ? true : picked.has(site.id)}
                      onChange={event => setPicked(current => { const next = new Set(current); if (event.target.checked) next.add(site.id); else next.delete(site.id); return next; })} />
                    <span>{site.name}{has ? <small>이미 {has}</small> : null}</span>
                  </label>
                );
              })}
            </fieldset>
          </div>
          <div className="am-field">
            <span className="am-label" id={`${formId}-role`}>역할<span className="am-optional">고른 메뉴판 모두에 같은 역할로 들어가요</span></span>
            <div className="am-roles" role="group" aria-labelledby={`${formId}-role`}>
              {STAFF_SELECTABLE_ROLES.map(option => (
                <AmOption key={option} selected={role === option} disabled={pending} onSelect={() => setRole(option)}
                  title={STAFF_INVITATION_ROLE_LABELS[option]} description={STAFF_INVITATION_ROLE_DESCRIPTIONS[option]} />
              ))}
            </div>
          </div>
          {state.status === "error" && state.message ? <AmNotice tone="error" role="alert">{state.message}</AmNotice> : null}
          <AmNotice tone="info">추가하면 직원에게 알림으로 알려 줘요. 메뉴판마다 역할이나 세부 권한을 다르게 하려면 추가한 뒤 그 줄의 &lsquo;권한 설정&rsquo;에서 바꿔요.</AmNotice>
        </form>
      </AmDialog>
    </>
  );
}
