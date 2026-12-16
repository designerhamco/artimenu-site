"use client";

import { useActionState, useId, useState } from "react";

import { Plus } from "@/app/components/ui/site-icon";
import { AmInput, AmNotice, amButtonClass } from "@/components/renewal";
import { useStepUp } from "@/components/renewal/AmStepUp";
import AmDialog from "@/components/renewal/AmDialog";
import { AmOption } from "@/components/renewal/account";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import StaffAddMenuDialog, { type StaffAddMenuPerson } from "./StaffAddMenuDialog";
import {
  createStaffInvitationAction,
  type StaffInvitationActionState,
} from "./actions";
import {
  STAFF_INVITATION_ROLE_DESCRIPTIONS,
  STAFF_INVITATION_ROLE_LABELS,
  STAFF_SELECTABLE_ROLES,
} from "@/lib/staff-invitations";
import type { MenuSiteMemberRole } from "@/lib/menu-site-permissions";
import { STAFF_NICKNAME_MAX_LENGTH } from "@/lib/staff-nickname";

type OwnedMenuSiteOption = {
  id: string;
  name: string;
  slug: string;
};

const initialStaffInvitationActionState: StaffInvitationActionState = {
  status: "idle",
  message: "",
};

/** 직원 초대 (2026-12-04 renewal, Staff canvas): a "+ 직원 초대" button that opens the invitation dialog. */
export default function StaffInvitationForm({
  menuSites,
  enabled,
  existingStaff = [],
}: {
  menuSites: OwnedMenuSiteOption[];
  enabled: boolean;
  /** People already on one of the owner's menus; typing their e-mail offers 메뉴판 추가 instead (2026-12-16). */
  existingStaff?: StaffAddMenuPerson[];
}) {
  const formId = useId();
  const [state, formAction, pending] = useActionState(
    createStaffInvitationAction,
    initialStaffInvitationActionState,
  );
  const [open, setOpen] = useState(false);
  const stepUp = useStepUp();
  const [selectedRole, setSelectedRole] = useState<MenuSiteMemberRole>("editor");
  const unavailable = !enabled || menuSites.length === 0;
  const [typedEmail, setTypedEmail] = useState("");
  const known = existingStaff.find(person => person.email && person.email.toLowerCase() === typedEmail.trim().toLowerCase());
  const [addPerson, setAddPerson] = useState<StaffAddMenuPerson | null>(null);

  // A sent invitation closes the dialog; the toast reports it.
  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    if (state.status === "success") setOpen(false);
  }

  return (
    <span className="am am-inline-scope">
      <ActionFeedbackToast message={state.message} tone={state.status === "success" ? "success" : "error"} eventKey={state} />
      <button type="button" className={amButtonClass({ variant: "primary" })} aria-haspopup="dialog" onClick={async () => { if (await stepUp.ensure("직원 초대", "staff")) setOpen(true); }}>
        <Plus aria-hidden="true" />직원 초대
      </button>
      {stepUp.dialog}

      <AmDialog
        open={open}
        onOpenChange={setOpen}
        title="직원 초대"
        subtitle="초대 메일의 링크로 가입·로그인하면 바로 함께 관리할 수 있어요."
        size="lg"
        busy={pending}
        footer={<>
          <button type="button" className={amButtonClass()} disabled={pending} onClick={() => setOpen(false)}>취소</button>
          <button type="submit" form={formId} className={amButtonClass({ variant: "primary" })} disabled={unavailable || pending}>{pending ? "초대 처리 중..." : "초대 이메일 보내기"}</button>
        </>}
      >
        <form id={formId} action={formAction} aria-busy={pending} style={{ display: "contents" }}>
          {!enabled ? (
            <AmNotice tone="info">초대 수락 화면과 이메일 운영 환경을 검증한 뒤 발송 기능이 활성화됩니다. 지금은 실제 이메일을 보내지 않습니다.</AmNotice>
          ) : null}
          <div className="am-field">
            <span className="am-label"><label htmlFor={`${formId}-email`}>직원 이메일</label></span>
            <AmInput id={`${formId}-email`} type="email" name="email" autoComplete="email" required disabled={unavailable || pending} placeholder="staff@example.com"
              value={typedEmail} onChange={event => setTypedEmail(event.target.value)} aria-describedby={known ? `${formId}-known` : undefined} />
            {known ? (
              <div className="am-staff-known" id={`${formId}-known`} role="status">
                <span><b>이미 함께 일하는 직원이에요</b>{known.name} · 메뉴판 {known.current.length}곳. 메일 없이 바로 메뉴판을 추가할 수 있어요.</span>
                <button type="button" className={amButtonClass({ size: "sm" })} onClick={() => { setAddPerson(known); setOpen(false); }}>메뉴판 추가로 바꾸기</button>
              </div>
            ) : null}
          </div>
          <div className="am-field">
            <span className="am-label"><label htmlFor={`${formId}-name`}>별명</label><span className="am-optional">선택</span></span>
            <AmInput id={`${formId}-name`} name="displayName" maxLength={STAFF_NICKNAME_MAX_LENGTH} autoComplete="off" disabled={unavailable || pending} placeholder="예: 홀 민지" />
          </div>
          <div className="am-field">
            <span className="am-label" id={`${formId}-role`}>역할</span>
            <input type="hidden" name="role" value={selectedRole} />
            <div className="am-roles" role="group" aria-labelledby={`${formId}-role`}>
              {STAFF_SELECTABLE_ROLES.map(role => (
                <AmOption key={role} selected={selectedRole === role} disabled={unavailable || pending} onSelect={() => setSelectedRole(role)}
                  title={STAFF_INVITATION_ROLE_LABELS[role]} description={STAFF_INVITATION_ROLE_DESCRIPTIONS[role]} />
              ))}
            </div>
          </div>
          <div className="am-field">
            <span className="am-label" id={`${formId}-menus`}>초대할 메뉴판</span>
            {menuSites.length ? (
              <fieldset className="am-picks" disabled={unavailable || pending} aria-labelledby={`${formId}-menus`}>
                {menuSites.map((menuSite, index) => (
                  <label key={menuSite.id} className="am-pick">
                    <input type="checkbox" name="menuSiteIds" value={menuSite.id} defaultChecked={index === 0} />
                    <span>{menuSite.name}<small>{"/menu/" + menuSite.slug}</small></span>
                  </label>
                ))}
              </fieldset>
            ) : (
              <p className="am-fine">직원을 초대할 활성 메뉴판이 없습니다.</p>
            )}
          </div>
          {state.status === "error" && state.message ? (
            <AmNotice tone="error" role="alert">{state.message}</AmNotice>
          ) : null}
          <p className="am-fine">역할은 선택한 메뉴판에 똑같이 적용돼요. 세부 권한은 수락한 뒤 직원별로 바꿀 수 있어요. 초대는 7일 동안 유효합니다.</p>
        </form>
      </AmDialog>
      {addPerson ? (
        <StaffAddMenuDialog key={addPerson.userId} person={addPerson} menuSites={menuSites} trigger={false} open
          onOpenChange={next => { if (!next) setAddPerson(null); }} />
      ) : null}
    </span>
  );
}
