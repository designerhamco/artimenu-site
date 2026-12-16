"use client";

import { useId, useRef, useState, useTransition } from "react";

import { ChevronDown } from "@/app/components/ui/site-arrow";
import { AmNotice, amButtonClass } from "@/components/renewal";
import { useStepUp } from "@/components/renewal/AmStepUp";
import AmDialog from "@/components/renewal/AmDialog";
import { AmOption } from "@/components/renewal/account";
import {
  MENU_SITE_STAFF_ADJUSTABLE_HINTS,
  MENU_SITE_STAFF_ADJUSTABLE_PERMISSIONS,
  MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS,
  MENU_SITE_STAFF_PERMISSION_LABELS,
  type MenuSiteMemberRole,
} from "@/lib/menu-site-permissions";
import {
  STAFF_INVITATION_ROLE_DESCRIPTIONS,
  STAFF_INVITATION_ROLE_LABELS,
  STAFF_SELECTABLE_ROLES,
} from "@/lib/staff-invitations";

type AdjustablePermission = (typeof MENU_SITE_STAFF_ADJUSTABLE_PERMISSIONS)[number];
const ADJUSTABLE: readonly string[] = MENU_SITE_STAFF_ADJUSTABLE_PERMISSIONS;
/** Permissions the role decides; they are not shown and are submitted as they are now. */
const ROLE_DECIDED = MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS.filter(permission => !ADJUSTABLE.includes(permission));

/**
 * 권한 설정 (2026-12-07, user: "홀 직원으로 바꾸고 4개로 진행"): pick a role by job, then optionally adjust the four
 * permissions that touch money or what customers see (세부 조정, folded). Everything else follows the role and is
 * submitted unchanged, so a person whose hidden permissions were set by hand before keeps them ("직접 설정함").
 * The two saved actions stay separate: 권한 저장 submits `permissionsAction`; picking another role submits
 * `roleAction`, which resets everything to that role's defaults, so the boxes are shown locked.
 */
export default function StaffPermissionDialog({ membershipId, subject, role, effectivePermissions, roleDefaults, roleAction, permissionsAction }: {
  membershipId: string;
  /** "name · 메뉴판" */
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
  const roleOptions: readonly string[] = (STAFF_SELECTABLE_ROLES as readonly string[]).includes(role) ? STAFF_SELECTABLE_ROLES : [...STAFF_SELECTABLE_ROLES, role];
  const preset = new Set(roleDefaults[role as MenuSiteMemberRole] ?? []);
  const handSet = ROLE_DECIDED.filter(permission => preset.has(permission) !== checked.has(permission));
  // Counted against the saved role only; while another role is picked the boxes show that role's defaults.
  const adjusted = roleChanged ? 0 : MENU_SITE_STAFF_ADJUSTABLE_PERMISSIONS.filter(permission => preset.has(permission) !== shown.has(permission)).length;
  // 결제·주문 취소 needs 주문 보기, which the role decides; the server drops it otherwise, so it is locked here.
  const canPay = shown.has("order.read");

  const stepUp = useStepUp();

  async function openDialog() {
    // 보안 3단계 (2026-12-10): 역할·권한 변경 전 본인 확인.
    if (!(await stepUp.ensure("직원 권한 변경", "staff"))) return;
    setSelectedRole(role);
    setChecked(new Set(effectivePermissions));
    setOpen(true);
  }

  function toggle(permission: AdjustablePermission, on: boolean) {
    setChecked(current => {
      const next = new Set(current);
      if (on) next.add(permission); else next.delete(permission);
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
      <button type="button" className={amButtonClass({ size: "sm" })} aria-haspopup="dialog" onClick={() => void openDialog()}>권한 설정</button>
      {stepUp.dialog}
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
          {roleChanged ? null : ROLE_DECIDED.filter(permission => checked.has(permission)).map(permission => (
            <input key={permission} type="hidden" name="permissions" value={permission} />
          ))}
          <div className="am-field">
            <span className="am-label" id={`${formId}-role`}>역할</span>
            <div className="am-roles" role="group" aria-labelledby={`${formId}-role`}>
              {roleOptions.map(option => (
                <AmOption key={option} selected={selectedRole === option} disabled={pending} onSelect={() => setSelectedRole(option)}
                  title={STAFF_INVITATION_ROLE_LABELS[option as MenuSiteMemberRole] ?? option}
                  description={STAFF_INVITATION_ROLE_DESCRIPTIONS[option as MenuSiteMemberRole] ?? ""} />
              ))}
            </div>
          </div>
          {roleChanged ? (
            <AmNotice tone="warning">역할을 바꾸면 이 직원의 권한이 <strong>{STAFF_INVITATION_ROLE_LABELS[selectedRole as MenuSiteMemberRole]} 기본값</strong>으로 다시 맞춰져요. 세부 조정은 변경한 뒤 할 수 있어요.</AmNotice>
          ) : handSet.length ? (
            <AmNotice tone="info">
              직접 설정함: {handSet.map(permission => `${MENU_SITE_STAFF_PERMISSION_LABELS[permission]} ${checked.has(permission) ? "더함" : "뺌"}`).join(" · ")}. 저장해도 그대로 유지되고, 역할을 다시 고르면 기본값으로 맞춰져요.
            </AmNotice>
          ) : null}
          <details className="am-staff-fold" open={adjusted > 0 || undefined}>
            <summary>
              <span>세부 조정{adjusted ? <span className="am-count">{adjusted}개 바꿈</span> : null}</span>
              <ChevronDown aria-hidden="true" />
            </summary>
            <fieldset className="am-checks" disabled={roleChanged || pending} aria-label="세부 조정">
              {MENU_SITE_STAFF_ADJUSTABLE_PERMISSIONS.map(permission => {
                const locked = permission === "payment.manual" && !canPay;
                return (
                  <label key={permission} className="am-agree">
                    <input type="checkbox" name="permissions" value={permission} checked={shown.has(permission) && !locked} disabled={locked} onChange={event => toggle(permission, event.target.checked)} />
                    <span>
                      {MENU_SITE_STAFF_PERMISSION_LABELS[permission]}
                      <small className="am-agree-hint">{locked ? "주문을 보는 역할에서만 켤 수 있어요" : MENU_SITE_STAFF_ADJUSTABLE_HINTS[permission]}</small>
                    </span>
                  </label>
                );
              })}
            </fieldset>
          </details>
          <p className="am-fine">그 밖의 권한은 역할에 따라 정해져요. 결제·구독, 직원 관리, 메뉴판 보관·삭제는 사장만 할 수 있어요.</p>
        </form>
      </AmDialog>
    </>
  );
}
