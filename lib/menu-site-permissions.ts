export const MENU_SITE_PERMISSIONS = [
  "menu.read",
  "menu.edit",
  "menu.publish",
  "ai.use",
  "qr.manage",
  "table.manage",
  "order.read",
  "order.manage",
  "kitchen.manage",
  "order.cancel_unpaid",
  "payment.manual",
  "call.manage",
  "pickup.manage",
  "sales.read",
  "staff.manage",
  "billing.read",
  "billing.manage",
  "menu.archive",
] as const;

export type MenuSitePermission = (typeof MENU_SITE_PERMISSIONS)[number];

export const MENU_SITE_OWNER_ONLY_PERMISSIONS = [
  "staff.manage",
  "billing.read",
  "billing.manage",
  "menu.archive",
] as const satisfies readonly MenuSitePermission[];

export const MENU_SITE_DELEGABLE_PERMISSIONS = MENU_SITE_PERMISSIONS.filter(
  (permission) => !(MENU_SITE_OWNER_ONLY_PERMISSIONS as readonly MenuSitePermission[]).includes(permission),
);

/**
 * 권한 설정 체크 목록 (2026-12-07): every permission a role can carry is shown here, so the
 * count ("권한 n / 12") matches what the staff member can really do. `payment.manual` is one
 * checkbox that also carries `order.cancel_unpaid` (결제·주문 취소).
 */
export const MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS = [
  "menu.edit",
  "menu.publish",
  "ai.use",
  "qr.manage",
  "table.manage",
  "order.read",
  "order.manage",
  "kitchen.manage",
  "payment.manual",
  "sales.read",
  "call.manage",
  "pickup.manage",
] as const satisfies readonly MenuSitePermission[];

export type MenuSiteStaffCustomizablePermission = (typeof MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS)[number];

export const MENU_SITE_STAFF_PERMISSION_LABELS = {
  "menu.edit": "메뉴·디자인 편집",
  "menu.publish": "공개 상태 변경",
  "ai.use": "AI 기능 사용",
  "qr.manage": "QR 관리",
  "table.manage": "테이블 관리",
  "order.read": "주문 보기",
  "order.manage": "주문 처리",
  "kitchen.manage": "조리 단계 변경",
  "payment.manual": "결제·주문 취소",
  "sales.read": "매출 보기",
  "call.manage": "호출 관리",
  "pickup.manage": "대기번호 관리",
} as const satisfies Readonly<Record<MenuSiteStaffCustomizablePermission, string>>;

export const MENU_SITE_STAFF_PERMISSION_HINTS: Partial<Record<MenuSiteStaffCustomizablePermission, string>> = {
  "order.read": "주문·주방 화면 열기",
  "order.manage": "접수·서빙, 주문 받기, 테이블 이동·결합",
  "kitchen.manage": "주방 화면에서 조리전·조리중·조리완료",
  "payment.manual": "결제 완료 기록, 미결제 주문 취소",
};

export const MENU_SITE_STAFF_PERMISSION_GROUPS = [
  { label: "메뉴", permissions: ["menu.edit", "menu.publish", "ai.use"] },
  {
    label: "매장 운영",
    permissions: [
      "qr.manage",
      "table.manage",
      "order.read",
      "order.manage",
      "kitchen.manage",
      "payment.manual",
      "sales.read",
      "call.manage",
      "pickup.manage",
    ],
  },
] as const satisfies readonly { label: string; permissions: readonly MenuSiteStaffCustomizablePermission[] }[];

/**
 * 세부 조정 (2026-12-07, user: "4개로 진행"): the owner picks a role by job and only adjusts what touches
 * money or what customers see. The other customizable permissions follow the role and are submitted unchanged.
 */
export const MENU_SITE_STAFF_ADJUSTABLE_PERMISSIONS = [
  "sales.read",
  "payment.manual",
  "menu.publish",
  "ai.use",
] as const satisfies readonly MenuSiteStaffCustomizablePermission[];

export const MENU_SITE_STAFF_ADJUSTABLE_HINTS: Readonly<Record<(typeof MENU_SITE_STAFF_ADJUSTABLE_PERMISSIONS)[number], string>> = {
  "sales.read": "매출 화면과 대시보드의 금액",
  "payment.manual": "결제 완료 기록, 미결제 주문 취소",
  "menu.publish": "메뉴판 공개·비공개 전환",
  "ai.use": "사장님 AI 크레딧으로 번역·설명 쓰기",
};

/** Permissions saved together with a checkbox (the checkbox value is the key). */
export const MENU_SITE_STAFF_PERMISSION_BUNDLES: Partial<Record<MenuSiteStaffCustomizablePermission, readonly MenuSitePermission[]>> = {
  "payment.manual": ["order.cancel_unpaid"],
};

/** Order work only makes sense with 주문 보기; without it these are removed (fail closed). */
export const MENU_SITE_ORDER_READ_DEPENDENT_PERMISSIONS = [
  "order.manage",
  "kitchen.manage",
  "payment.manual",
  "order.cancel_unpaid",
] as const satisfies readonly MenuSitePermission[];

/**
 * Staff hover card (2026-12-07): only what differs from the role's preset, e.g. "결제·주문 취소 빼고 · 매출 보기 더함".
 * Null when the person has exactly the preset (the role name says it all).
 */
export function describeMenuSiteStaffPermissionChanges(role: unknown, permissions: ReadonlySet<MenuSitePermission>): string | null {
  const preset = resolvePermissionsForAccessRole(role);
  const label = (permission: MenuSiteStaffCustomizablePermission) => MENU_SITE_STAFF_PERMISSION_LABELS[permission];
  const removed = MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS.filter(permission => preset.has(permission) && !permissions.has(permission)).map(label);
  const added = MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS.filter(permission => !preset.has(permission) && permissions.has(permission)).map(label);
  const parts = [removed.length ? `${removed.join(", ")} 빼고` : null, added.length ? `${added.join(", ")} 더함` : null].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

export type MenuSitePermissionOverrides = {
  allow: readonly MenuSitePermission[];
  deny: readonly MenuSitePermission[];
};

export const MENU_SITE_MEMBER_ROLES = [
  "manager",
  "editor",
  "order_staff",
  "kitchen_staff",
  "viewer",
] as const;

export type MenuSiteMemberRole = (typeof MENU_SITE_MEMBER_ROLES)[number];
export type MenuSiteAccessRole = "owner" | MenuSiteMemberRole;

export const MENU_SITE_PERMISSION_MATRIX = {
  owner: MENU_SITE_PERMISSIONS,
  manager: [
    "menu.read",
    "menu.edit",
    "menu.publish",
    "ai.use",
    "qr.manage",
    "table.manage",
    "order.read",
    "order.manage",
    "kitchen.manage",
    "order.cancel_unpaid",
    "payment.manual",
    "call.manage",
    "pickup.manage",
    "sales.read",
  ],
  editor: [
    "menu.read",
    "menu.edit",
    "ai.use",
  ],
  order_staff: [
    "menu.read",
    "order.read",
    "order.manage",
    "kitchen.manage",
    "order.cancel_unpaid",
    "payment.manual",
    "call.manage",
    "pickup.manage",
  ],
  kitchen_staff: [
    "menu.read",
    "order.read",
    "kitchen.manage",
  ],
  viewer: ["menu.read"],
} as const satisfies Readonly<Record<MenuSiteAccessRole, readonly MenuSitePermission[]>>;

export type MenuSiteAccessContext = {
  menuSiteId: string;
  actorUserId: string;
  accessRole: MenuSiteAccessRole;
  isOwner: boolean;
  memberRole: MenuSiteMemberRole | null;
  membershipId: string | null;
  permissions: ReadonlySet<MenuSitePermission>;
  menuSiteStatus: string | null;
  lifecycleState: string | null;
  staffAccessAllowed: boolean;
};

export type MenuSiteAccessErrorCode =
  | "AUTH_REQUIRED"
  | "MENU_SITE_ACCESS_DENIED"
  | "MENU_SITE_PERMISSION_DENIED"
  | "MENU_SITE_STAFF_ACCESS_INACTIVE"
  | "MENU_SITE_NOT_FOUND"
  | "MENU_SITE_ACCESS_CHECK_FAILED";

export class MenuSiteAccessError extends Error {
  constructor(
    public readonly code: MenuSiteAccessErrorCode,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "MenuSiteAccessError";
  }
}

export function isMenuSiteMemberRole(value: unknown): value is MenuSiteMemberRole {
  return typeof value === "string" && (MENU_SITE_MEMBER_ROLES as readonly string[]).includes(value);
}

export function isMenuSiteAccessRole(value: unknown): value is MenuSiteAccessRole {
  return value === "owner" || isMenuSiteMemberRole(value);
}

export function isMenuSitePermission(value: unknown): value is MenuSitePermission {
  return typeof value === "string" && (MENU_SITE_PERMISSIONS as readonly string[]).includes(value);
}

export function isMenuSiteStaffCustomizablePermission(
  value: unknown,
): value is MenuSiteStaffCustomizablePermission {
  return isMenuSitePermission(value)
    && (MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS as readonly MenuSitePermission[]).includes(value);
}

export function normalizeMenuSitePermissionOverrides(value: unknown): MenuSitePermissionOverrides {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { allow: [], deny: [] };
  }

  const candidate = value as { allow?: unknown; deny?: unknown };
  const delegable = new Set<MenuSitePermission>(MENU_SITE_DELEGABLE_PERMISSIONS);
  const normalize = (entries: unknown) => [...new Set(
    (Array.isArray(entries) ? entries : [])
      .filter(isMenuSitePermission)
      .filter((permission) => permission !== "menu.read" && delegable.has(permission)),
  )];

  return {
    allow: normalize(candidate.allow),
    deny: normalize(candidate.deny),
  };
}

export function resolvePermissionsForAccessRole(
  role: unknown,
  overrides?: unknown,
): ReadonlySet<MenuSitePermission> {
  if (!isMenuSiteAccessRole(role)) {
    return new Set<MenuSitePermission>();
  }

  const permissions = new Set<MenuSitePermission>(MENU_SITE_PERMISSION_MATRIX[role]);
  if (role === "owner") return permissions;

  const normalizedOverrides = normalizeMenuSitePermissionOverrides(overrides);
  for (const permission of normalizedOverrides.allow) permissions.add(permission);
  for (const permission of normalizedOverrides.deny) permissions.delete(permission);
  if (!permissions.has("order.read")) {
    for (const permission of MENU_SITE_ORDER_READ_DEPENDENT_PERMISSIONS) permissions.delete(permission);
  }

  // Active staff must retain read access so restricted menu items can remain
  // visible with an explanatory disabled state instead of disappearing.
  permissions.add("menu.read");
  return permissions;
}

/** Expands the ticked checkboxes into saved permissions: bundles are added and order work without 주문 보기 is dropped. */
export function expandMenuSiteStaffPermissionSelection(
  selectedPermissions: readonly MenuSitePermission[],
): ReadonlySet<MenuSitePermission> {
  const selected = new Set<MenuSitePermission>();
  for (const permission of selectedPermissions.filter(isMenuSiteStaffCustomizablePermission)) {
    selected.add(permission);
    for (const bundled of MENU_SITE_STAFF_PERMISSION_BUNDLES[permission] ?? []) selected.add(bundled);
  }
  if (!selected.has("order.read")) {
    for (const permission of MENU_SITE_ORDER_READ_DEPENDENT_PERMISSIONS) selected.delete(permission);
  }
  return selected;
}

const MENU_SITE_STAFF_MANAGED_PERMISSIONS: readonly MenuSitePermission[] = [
  ...MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS,
  ...Object.values(MENU_SITE_STAFF_PERMISSION_BUNDLES).flat(),
];

export function buildMenuSitePermissionOverridesForSelection(
  role: MenuSiteMemberRole,
  currentOverrides: unknown,
  selectedPermissions: readonly MenuSitePermission[],
): MenuSitePermissionOverrides {
  const managed = new Set<MenuSitePermission>(MENU_SITE_STAFF_MANAGED_PERMISSIONS);
  const selected = expandMenuSiteStaffPermissionSelection(selectedPermissions);
  const basePermissions = getPermissionsForAccessRole(role);
  const current = normalizeMenuSitePermissionOverrides(currentOverrides);
  const preserve = (permission: MenuSitePermission) => !managed.has(permission);

  return normalizeMenuSitePermissionOverrides({
    allow: [
      ...current.allow.filter(preserve),
      ...MENU_SITE_STAFF_MANAGED_PERMISSIONS.filter(
        (permission) => selected.has(permission) && !basePermissions.has(permission),
      ),
    ],
    deny: [
      ...current.deny.filter(preserve),
      ...MENU_SITE_STAFF_MANAGED_PERMISSIONS.filter(
        (permission) => !selected.has(permission) && basePermissions.has(permission),
      ),
    ],
  });
}

export function getPermissionsForAccessRole(role: unknown): ReadonlySet<MenuSitePermission> {
  return resolvePermissionsForAccessRole(role);
}

function isMenuSiteAccessContext(value: unknown): value is MenuSiteAccessContext {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<MenuSiteAccessContext>;
  return typeof candidate.menuSiteId === "string"
    && typeof candidate.actorUserId === "string"
    && isMenuSiteAccessRole(candidate.accessRole)
    && typeof candidate.staffAccessAllowed === "boolean"
    && typeof candidate.permissions?.has === "function";
}

export function hasMenuSitePermission(
  contextOrRole: MenuSiteAccessContext | MenuSiteAccessRole | unknown,
  permission: MenuSitePermission,
) {
  if (isMenuSiteAccessContext(contextOrRole)) {
    if (!contextOrRole.isOwner && !contextOrRole.staffAccessAllowed) {
      return false;
    }

    return contextOrRole.permissions.has(permission);
  }

  return getPermissionsForAccessRole(contextOrRole).has(permission);
}

export function assertMenuSitePermission(
  context: MenuSiteAccessContext,
  permission: MenuSitePermission,
): MenuSiteAccessContext {
  if (!hasMenuSitePermission(context, permission)) {
    throw new MenuSiteAccessError(
      "MENU_SITE_PERMISSION_DENIED",
      "이 작업을 수행할 권한이 없습니다.",
      403,
    );
  }

  return context;
}
