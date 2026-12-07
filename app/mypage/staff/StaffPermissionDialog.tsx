"use client";

import { useId, useRef, useState, useTransition } from "react";

import { AmNotice, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { AmOption } from "@/components/renewal/account";
import {
  MENU_SITE_ORDER_READ_DEPENDENT_PERMISSIONS,
  MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS,
  MENU_SITE_STAFF_PERMISSION_GROUPS,
  MENU_SITE_STAFF_PERMISSION_HINTS,
  MENU_SITE_STAFF_PERMISSION_LABELS,
  type MenuSiteMemberRole,
  type MenuSiteStaffCustomizablePermission,
} from "@/lib/menu-site-permissions";
import {
  STAFF_INVITATION_ROLE_DESCRIPTIONS,
  STAFF_INVITATION_ROLE_LABELS,
  STAFF_INVITATION_ROLES,
} from "@/lib/staff-invitations";

type StaffPermission = MenuSiteStaffCustomizablePermission;
const ORDER_READ_DEPENDENTS: readonly string[] = MENU_SITE_ORDER_READ_DEPENDENT_PERMISSIONS;

/**
 * 권한 설정 (2026-12-04 renewal, Staff canvas ②③): one dialog for the role preset and the per-staff permissions.
 * The two saved actions stay separate: ticking boxes submits `permissionsAction` ("권한 저장"); picking another role
 * submits `roleAction` ("역할 변경"), which resets the boxes to that role's defaults, so they are shown locked.
 */
export default function StaffPermissionDialog({ membershipId, subject, role, effectivePermissions, roleDefaults, roleAction, permissionsAction }: {
  membershipId: string;
  /** "email · 메뉴판" */
  subject: string;
  role: string;
  effectivePermissions: readonly string[];
  roleDefaults: Readonly<Record<MenuSiteMemberRole, readonly string[]>>;
  roleAction: (formData: FormData) => Promise<void>;
  permissionsAction: (formData: FormData) => Promise<void>;
}) {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState(role);
  const [checked, setChecked] = useState<ReadonlySet<string>>(() => new Set(effectivePermissions));
  const [pending, startTransition] = useTransition();
  const roleChanged = selectedRole !== role;
  const shown = roleChanged ? new Set(roleDefaults[selectedRole as MenuSiteMemberRole] ?? []) : checked;
  const total = MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS.length;
  const shownCount = MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS.filter(permission => shown.has(permission)).length;

  function openDialog() {
    setSelectedRole(role);
    setChecked(new Set(effectivePermissions));
    setOpen(true);
  }

  function toggle(permission: StaffPermission, on: boolean) {
    setChecked(current => {
      const next = new Set(current);
      if (on) next.add(permission); else next.delete(permission);
      // 주문 처리 · 조리 단계 변경 · 결제는 주문 보기가 있어야 해요: turning one on adds 주문 보기, turning 주문 보기 off removes them.
      if (on && ORDER_READ_DEPENDENTS.includes(permission)) next.add("order.read");
      if (!on && permission === "order.read") for (const dependent of ORDER_READ_DEPENDENTS) next.delete(dependent);
      return next;
    });
  }

  function submit() {
    if (!formRef.current || pending) return;
    const formData = new FormData(formRef.current);
    // The action redirects back to the page; close either way so its result notice is visible.
    startTransition(async () => { try { await (roleChanged ? roleAction(formData) : permissionsAction(formData)); } finally { setOpen(false); } });
  }

  return (
    <>
      <button type="button" className={amButtonClass({ size: "sm" })} aria-haspopup="dialog" onClick={openDialog}>권한 설정</button>
      <AmDialog
        open={open}
        onOpenChange={setOpen}
        title="권한 설정"
        subtitle={subject}
        size="lg"
        busy={pending}
        footer={<>
          <button type="button" className={amButtonClass()} disabled={pending} onClick={() => setOpen(false)}>취소</button>
          <button type="button" className={amButtonClass({ variant: "primary" })} disabled={pending} onClick={submit}>
            {pending ? "저장 중..." : roleChanged ? "역할 변경" : "권한 저장"}
          </button>
        </>}
      >
        <form ref={formRef} id={formId} onSubmit={event => { event.preventDefault(); submit(); }} aria-busy={pending} style={{ display: "contents" }}>
          <input type="hidden" name="membershipId" value={membershipId} />
          <input type="hidden" name="role" value={selectedRole} />
          <div className="am-field">
            <span className="am-label" id={`${formId}-role`}>역할</span>
            <div className="am-roles" role="group" aria-labelledby={`${formId}-role`}>
              {STAFF_INVITATION_ROLES.map(option => (
                <AmOption key={option} selected={selectedRole === option} disabled={pending} onSelect={() => setSelectedRole(option)}
                  title={STAFF_INVITATION_ROLE_LABELS[option]} description={STAFF_INVITATION_ROLE_DESCRIPTIONS[option]} />
              ))}
            </div>
          </div>
          {roleChanged ? (
            <AmNotice tone="warning">역할을 바꾸면 이 직원의 권한이 <strong>{STAFF_INVITATION_ROLE_LABELS[selectedRole as MenuSiteMemberRole]} 기본값</strong>으로 다시 맞춰져요. 세부 권한은 변경한 뒤 조정할 수 있어요.</AmNotice>
          ) : null}
          <div className="am-field">
            <div className="am-label-row">
              <span className="am-label" id={`${formId}-permissions`}>{roleChanged ? "변경 후 권한" : "이 직원의 권한"}</span>
              <span className="am-counter">{shownCount} / {total}</span>
            </div>
            <fieldset className="am-check-groups" disabled={roleChanged || pending} aria-labelledby={`${formId}-permissions`}>
              {MENU_SITE_STAFF_PERMISSION_GROUPS.map(group => (
                <div key={group.label} className="am-check-group" role="group" aria-labelledby={`${formId}-group-${group.label}`}>
                  <span className="am-check-group-title" id={`${formId}-group-${group.label}`}>{group.label}</span>
                  <div className="am-checks">
                    {group.permissions.map((permission: StaffPermission) => (
                      <label key={permission} className="am-agree">
                        <input type="checkbox" name="permissions" value={permission} checked={shown.has(permission)} onChange={event => toggle(permission, event.target.checked)} />
                        <span>
                          {MENU_SITE_STAFF_PERMISSION_LABELS[permission]}
                          {MENU_SITE_STAFF_PERMISSION_HINTS[permission] ? <small className="am-agree-hint">{MENU_SITE_STAFF_PERMISSION_HINTS[permission]}</small> : null}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </fieldset>
          </div>
          <p className="am-fine">결제·구독, 직원 관리, 메뉴판 보관·삭제는 사장만 할 수 있어요.</p>
        </form>
      </AmDialog>
    </>
  );
}
