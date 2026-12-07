import assert from "node:assert/strict";
import test from "node:test";

import {
  assertMenuSitePermission,
  buildMenuSitePermissionOverridesForSelection,
  getPermissionsForAccessRole,
  hasMenuSitePermission,
  expandMenuSiteStaffPermissionSelection,
  MENU_SITE_ORDER_READ_DEPENDENT_PERMISSIONS,
  MENU_SITE_OWNER_ONLY_PERMISSIONS,
  MENU_SITE_PERMISSIONS,
  MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS,
  MENU_SITE_STAFF_PERMISSION_BUNDLES,
  MENU_SITE_STAFF_PERMISSION_GROUPS,
  MenuSiteAccessError,
  normalizeMenuSitePermissionOverrides,
  resolvePermissionsForAccessRole,
  type MenuSiteAccessContext,
  type MenuSiteAccessRole,
  type MenuSitePermission,
} from "./menu-site-permissions";
import {
  isMenuSiteStaffAccessAllowed,
  resolveAccessibleMenuSiteIdsForActor,
  resolveAccessibleMenuSiteListAccessForActor,
  resolveMenuSiteAccessContextForActor,
  type MenuSiteAccessLoaders,
  type MenuSiteLifecycleSnapshot,
  type MenuSiteMembershipCandidate,
} from "./menu-site-access-resolver";
import { canAccessMenuSitePreview } from "./menu-site-preview-access";

const ROLE_EXPECTATIONS: Record<MenuSiteAccessRole, readonly MenuSitePermission[]> = {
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
  editor: ["menu.read", "menu.edit", "ai.use"],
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
  kitchen_staff: ["menu.read", "order.read", "kitchen.manage"],
  viewer: ["menu.read"],
};

const ACTIVE_LIFECYCLE: MenuSiteLifecycleSnapshot = {
  menuSiteId: "menu-a",
  menuSiteStatus: "published",
  lifecycleState: "active",
  reason: "active",
  canPreview: true,
};

const INACTIVE_LIFECYCLE: MenuSiteLifecycleSnapshot = {
  menuSiteId: "menu-a",
  menuSiteStatus: "archived",
  lifecycleState: "expired_holding",
  reason: "archived_menu_site",
  canPreview: true,
};

function sortedPermissions(role: unknown) {
  return [...getPermissionsForAccessRole(role)].sort();
}

function activeMembership(overrides: Partial<MenuSiteMembershipCandidate> = {}): MenuSiteMembershipCandidate {
  return {
    id: "member-a",
    menuSiteId: "menu-a",
    userId: "user-a",
    role: "editor",
    status: "active",
    ...overrides,
  };
}

function loaders(overrides: Partial<MenuSiteAccessLoaders> = {}): MenuSiteAccessLoaders {
  return {
    findOwnedMenuSite: async () => null,
    findActiveMembership: async () => activeMembership(),
    loadLifecycleAccess: async () => ACTIVE_LIFECYCLE,
    ...overrides,
  };
}

function context(role: MenuSiteAccessRole, staffAccessAllowed = true): MenuSiteAccessContext {
  const isOwner = role === "owner";
  return {
    menuSiteId: "menu-a",
    actorUserId: "user-a",
    accessRole: role,
    isOwner,
    memberRole: isOwner ? null : role,
    membershipId: isOwner ? null : "member-a",
    permissions: getPermissionsForAccessRole(role),
    menuSiteStatus: "published",
    lifecycleState: staffAccessAllowed ? "active" : "expired_holding",
    staffAccessAllowed,
  };
}

for (const role of Object.keys(ROLE_EXPECTATIONS) as MenuSiteAccessRole[]) {
  test(`${role} permission matrix matches the approved contract`, () => {
    assert.deepEqual(sortedPermissions(role), [...ROLE_EXPECTATIONS[role]].sort());
  });
}

test("unknown roles fail closed", () => {
  assert.deepEqual(sortedPermissions("administrator"), []);
  assert.equal(hasMenuSitePermission("administrator", "menu.read"), false);
});

test("staff overrides can add a delegable permission", () => {
  const permissions = resolvePermissionsForAccessRole("editor", {
    allow: ["call.manage"],
    deny: [],
  });

  assert.equal(permissions.has("menu.edit"), true);
  assert.equal(permissions.has("call.manage"), true);
});

test("deny overrides win over role defaults and explicit allows", () => {
  const permissions = resolvePermissionsForAccessRole("manager", {
    allow: ["menu.publish"],
    deny: ["menu.publish"],
  });

  assert.equal(permissions.has("menu.publish"), false);
});

test("owner-only permissions cannot be delegated through overrides", () => {
  const permissions = resolvePermissionsForAccessRole("viewer", {
    allow: MENU_SITE_OWNER_ONLY_PERMISSIONS,
    deny: [],
  });

  for (const permission of MENU_SITE_OWNER_ONLY_PERMISSIONS) {
    assert.equal(permissions.has(permission), false, permission);
  }
});

test("staff always retain menu.read so restricted controls can remain visible", () => {
  const permissions = resolvePermissionsForAccessRole("viewer", {
    allow: [],
    deny: ["menu.read"],
  });

  assert.equal(permissions.has("menu.read"), true);
});

test("invalid override values normalize fail closed", () => {
  assert.deepEqual(
    normalizeMenuSitePermissionOverrides({
      allow: ["call.manage", "call.manage", "root.manage", "billing.manage"],
      deny: "menu.edit",
    }),
    { allow: ["call.manage"], deny: [] },
  );
});

test("context permission checks honor the resolved permission set", () => {
  const overriddenContext = context("editor");
  overriddenContext.permissions = resolvePermissionsForAccessRole("editor", {
    allow: ["call.manage"],
    deny: ["menu.edit"],
  });

  assert.equal(hasMenuSitePermission(overriddenContext, "call.manage"), true);
  assert.equal(hasMenuSitePermission(overriddenContext, "menu.edit"), false);
});

test("effective checkbox selections become minimal allow and deny differences", () => {
  assert.deepEqual(
    buildMenuSitePermissionOverridesForSelection(
      "manager",
      { allow: [], deny: [] },
      ["menu.edit", "ai.use", "qr.manage", "call.manage"],
    ),
    {
      allow: [],
      deny: [
        "menu.publish",
        "table.manage",
        "order.read",
        "order.manage",
        "kitchen.manage",
        "payment.manual",
        "sales.read",
        "pickup.manage",
        "order.cancel_unpaid",
      ],
    },
  );

  // Order permissions are on the checklist now, so a new save replaces older hidden differences.
  assert.deepEqual(
    buildMenuSitePermissionOverridesForSelection(
      "viewer",
      { allow: ["sales.read"], deny: ["order.manage"] },
      ["call.manage"],
    ),
    { allow: ["call.manage"], deny: [] },
  );
});

test("the checklist shows every permission a staff role can carry", () => {
  const listed = new Set<MenuSitePermission>([
    ...MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS,
    ...Object.values(MENU_SITE_STAFF_PERMISSION_BUNDLES).flat(),
    "menu.read",
  ]);
  for (const role of ["manager", "editor", "order_staff", "kitchen_staff", "viewer"] as const) {
    for (const permission of getPermissionsForAccessRole(role)) {
      assert.equal(listed.has(permission), true, `${role} ${permission}`);
    }
  }
  assert.equal(MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS.length, 12);
  assert.deepEqual(
    MENU_SITE_STAFF_PERMISSION_GROUPS.flatMap(group => [...group.permissions]).sort(),
    [...MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS].sort(),
  );
});

test("kitchen staff cook without payments, cancellations, calls or pickup", () => {
  const kitchen = context("kitchen_staff");
  assert.equal(hasMenuSitePermission(kitchen, "order.read"), true);
  assert.equal(hasMenuSitePermission(kitchen, "kitchen.manage"), true);
  for (const permission of ["order.manage", "payment.manual", "order.cancel_unpaid", "call.manage", "pickup.manage", "sales.read"] as const) {
    assert.equal(hasMenuSitePermission(kitchen, permission), false, permission);
  }
  assert.throws(() => assertMenuSitePermission(kitchen, "payment.manual"), MenuSiteAccessError);
});

test("existing order staff keep kitchen work and payments through the preset", () => {
  const permissions = resolvePermissionsForAccessRole("order_staff", { allow: [], deny: [] });
  for (const permission of ["kitchen.manage", "order.manage", "payment.manual", "order.cancel_unpaid"] as const) {
    assert.equal(permissions.has(permission), true, permission);
  }
});

test("결제·주문 취소 is one checkbox that saves both permissions", () => {
  assert.deepEqual(
    [...expandMenuSiteStaffPermissionSelection(["order.read", "payment.manual"])].sort(),
    ["order.cancel_unpaid", "order.read", "payment.manual"],
  );
  assert.deepEqual(
    buildMenuSitePermissionOverridesForSelection("kitchen_staff", { allow: [], deny: [] }, ["order.read", "kitchen.manage", "payment.manual"]),
    { allow: ["payment.manual", "order.cancel_unpaid"], deny: [] },
  );
  assert.deepEqual(
    buildMenuSitePermissionOverridesForSelection("order_staff", { allow: [], deny: [] }, ["order.read", "order.manage", "kitchen.manage", "call.manage", "pickup.manage"]),
    { allow: [], deny: ["payment.manual", "order.cancel_unpaid"] },
  );
});

test("order work without 주문 보기 is dropped when saving and when resolving (fail closed)", () => {
  assert.deepEqual(
    [...expandMenuSiteStaffPermissionSelection(["kitchen.manage", "payment.manual", "order.manage", "call.manage"])],
    ["call.manage"],
  );
  const resolved = resolvePermissionsForAccessRole("order_staff", { allow: [], deny: ["order.read"] });
  for (const permission of MENU_SITE_ORDER_READ_DEPENDENT_PERMISSIONS) {
    assert.equal(resolved.has(permission), false, permission);
  }
  assert.equal(resolved.has("call.manage"), true);
});

test("inactive staff contexts cannot use otherwise granted permissions", () => {
  assert.equal(hasMenuSitePermission(context("manager", false), "menu.read"), false);
});

test("menu editor actions follow the approved edit, publish, and AI role gates", () => {
  const expectations: Record<MenuSiteAccessRole, readonly [boolean, boolean, boolean]> = {
    owner: [true, true, true],
    manager: [true, true, true],
    editor: [true, false, true],
    order_staff: [false, false, false],
    kitchen_staff: [false, false, false],
    viewer: [false, false, false],
  };

  for (const [role, [canEdit, canPublish, canUseAi]] of Object.entries(expectations) as Array<
    [MenuSiteAccessRole, readonly [boolean, boolean, boolean]]
  >) {
    const activeContext = context(role);
    assert.equal(hasMenuSitePermission(activeContext, "menu.edit"), canEdit, `${role}: menu.edit`);
    assert.equal(hasMenuSitePermission(activeContext, "menu.publish"), canPublish, `${role}: menu.publish`);
    assert.equal(hasMenuSitePermission(activeContext, "ai.use"), canUseAi, `${role}: ai.use`);
  }
});

test("inactive manager and editor contexts fail closed for every editor write gate", () => {
  for (const role of ["manager", "editor"] as const) {
    const inactiveContext = context(role, false);
    assert.equal(hasMenuSitePermission(inactiveContext, "menu.edit"), false, `${role}: menu.edit`);
    assert.equal(hasMenuSitePermission(inactiveContext, "menu.publish"), false, `${role}: menu.publish`);
    assert.equal(hasMenuSitePermission(inactiveContext, "ai.use"), false, `${role}: ai.use`);
  }
});

test("active owners and every staff role with menu.read can preview an active menu", () => {
  const accessState = { canOwnerPreview: true, canPreview: true };

  for (const role of Object.keys(ROLE_EXPECTATIONS) as MenuSiteAccessRole[]) {
    assert.equal(canAccessMenuSitePreview(context(role), accessState), true, role);
  }
});

test("staff preview access fails closed when lifecycle access is inactive", () => {
  const accessState = { canOwnerPreview: true, canPreview: true };

  assert.equal(canAccessMenuSitePreview(context("manager", false), accessState), false);
  assert.equal(canAccessMenuSitePreview(context("viewer", false), accessState), false);
});

test("owner preview follows owner retention access while staff follows active preview access", () => {
  assert.equal(
    canAccessMenuSitePreview(context("owner"), { canOwnerPreview: true, canPreview: false }),
    true,
  );
  assert.equal(
    canAccessMenuSitePreview(context("owner"), { canOwnerPreview: false, canPreview: true }),
    false,
  );
  assert.equal(
    canAccessMenuSitePreview(context("editor"), { canOwnerPreview: false, canPreview: true }),
    true,
  );
  assert.equal(
    canAccessMenuSitePreview(context("editor"), { canOwnerPreview: true, canPreview: false }),
    false,
  );
});

test("preview access denies missing lifecycle state", () => {
  assert.equal(canAccessMenuSitePreview(context("owner"), null), false);
  assert.equal(canAccessMenuSitePreview(context("viewer"), null), false);
});

test("permission assertion returns an authorized context", () => {
  const authorized = context("editor");
  assert.equal(assertMenuSitePermission(authorized, "menu.edit"), authorized);
});

test("permission assertion throws a typed denial", () => {
  assert.throws(
    () => assertMenuSitePermission(context("viewer"), "menu.edit"),
    (error) => error instanceof MenuSiteAccessError
      && error.code === "MENU_SITE_PERMISSION_DENIED"
      && error.status === 403,
  );
});

test("owner identity takes priority over a membership row", async () => {
  let membershipCalls = 0;
  const resolved = await resolveMenuSiteAccessContextForActor({
    menuSiteId: "menu-a",
    actorUserId: "user-a",
    loaders: loaders({
      findOwnedMenuSite: async () => ({ id: "menu-a", userId: "user-a" }),
      findActiveMembership: async () => {
        membershipCalls += 1;
        return activeMembership({ role: "viewer" });
      },
    }),
  });

  assert.equal(resolved.accessRole, "owner");
  assert.equal(resolved.membershipId, null);
  assert.equal(membershipCalls, 0);
});

test("an active valid membership resolves its exact role", async () => {
  const resolved = await resolveMenuSiteAccessContextForActor({
    menuSiteId: "menu-a",
    actorUserId: "user-a",
    loaders: loaders({
      findActiveMembership: async () => activeMembership({ role: "order_staff" }),
    }),
  });

  assert.equal(resolved.accessRole, "order_staff");
  assert.equal(resolved.memberRole, "order_staff");
  assert.equal(resolved.membershipId, "member-a");
});

test("an active membership resolves its per-member permission overrides", async () => {
  const resolved = await resolveMenuSiteAccessContextForActor({
    menuSiteId: "menu-a",
    actorUserId: "user-a",
    loaders: loaders({
      findActiveMembership: async () => activeMembership({
        role: "editor",
        permissionOverrides: {
          allow: ["call.manage"],
          deny: ["menu.edit"],
        },
      }),
    }),
  });

  assert.equal(resolved.permissions.has("call.manage"), true);
  assert.equal(resolved.permissions.has("menu.edit"), false);
  assert.equal(resolved.permissions.has("menu.read"), true);
});

test("revoked memberships are denied before lifecycle lookup", async () => {
  let lifecycleCalls = 0;
  await assert.rejects(
    resolveMenuSiteAccessContextForActor({
      menuSiteId: "menu-a",
      actorUserId: "user-a",
      loaders: loaders({
        findActiveMembership: async () => activeMembership({ status: "revoked" }),
        loadLifecycleAccess: async () => {
          lifecycleCalls += 1;
          return ACTIVE_LIFECYCLE;
        },
      }),
    }),
    (error) => error instanceof MenuSiteAccessError && error.code === "MENU_SITE_ACCESS_DENIED",
  );
  assert.equal(lifecycleCalls, 0);
});

test("a membership for another menu site is denied", async () => {
  await assert.rejects(
    resolveMenuSiteAccessContextForActor({
      menuSiteId: "menu-a",
      actorUserId: "user-a",
      loaders: loaders({
        findActiveMembership: async () => activeMembership({ menuSiteId: "menu-b" }),
      }),
    }),
    (error) => error instanceof MenuSiteAccessError && error.code === "MENU_SITE_ACCESS_DENIED",
  );
});

test("a membership for another actor is denied", async () => {
  await assert.rejects(
    resolveMenuSiteAccessContextForActor({
      menuSiteId: "menu-a",
      actorUserId: "user-a",
      loaders: loaders({
        findActiveMembership: async () => activeMembership({ userId: "user-b" }),
      }),
    }),
    (error) => error instanceof MenuSiteAccessError && error.code === "MENU_SITE_ACCESS_DENIED",
  );
});

test("staff access is blocked for archived or retention lifecycle states", async () => {
  await assert.rejects(
    resolveMenuSiteAccessContextForActor({
      menuSiteId: "menu-a",
      actorUserId: "user-a",
      loaders: loaders({ loadLifecycleAccess: async () => INACTIVE_LIFECYCLE }),
    }),
    (error) => error instanceof MenuSiteAccessError && error.code === "MENU_SITE_STAFF_ACCESS_INACTIVE",
  );
});

test("the staff lifecycle gate requires every active signal", () => {
  assert.equal(isMenuSiteStaffAccessAllowed(ACTIVE_LIFECYCLE), true);
  assert.equal(isMenuSiteStaffAccessAllowed({ ...ACTIVE_LIFECYCLE, canPreview: false }), false);
  assert.equal(isMenuSiteStaffAccessAllowed({ ...ACTIVE_LIFECYCLE, reason: "inactive_entitlement" }), false);
  assert.equal(isMenuSiteStaffAccessAllowed({ ...ACTIVE_LIFECYCLE, menuSiteStatus: "archived" }), false);
});

test("accessible IDs merge ownership and active staff membership without duplicates", async () => {
  const resolved = await resolveAccessibleMenuSiteIdsForActor({
    actorUserId: "user-a",
    loaders: {
      listOwnedMenuSiteIds: async () => ["menu-owned", "menu-shared", "menu-owned"],
      listActiveMemberships: async () => [
        activeMembership({ id: "member-shared", menuSiteId: "menu-shared", role: "viewer" }),
        activeMembership({ id: "member-active", menuSiteId: "menu-active", role: "manager" }),
        activeMembership({ id: "member-duplicate", menuSiteId: "menu-active", role: "editor" }),
      ],
      loadLifecycleAccess: async (menuSiteId) => ({ ...ACTIVE_LIFECYCLE, menuSiteId }),
    },
  });

  assert.deepEqual(resolved.ownedMenuSiteIds, ["menu-owned", "menu-shared"]);
  assert.deepEqual(resolved.memberMenuSiteIds, ["menu-active"]);
  assert.deepEqual(resolved.allMenuSiteIds, ["menu-active", "menu-owned", "menu-shared"]);
});

test("accessible IDs retain inactive owned sites but hide inactive staff sites", async () => {
  const resolved = await resolveAccessibleMenuSiteIdsForActor({
    actorUserId: "user-a",
    loaders: {
      listOwnedMenuSiteIds: async () => ["menu-owned-archived"],
      listActiveMemberships: async () => [
        activeMembership({ menuSiteId: "menu-staff-archived" }),
        activeMembership({ id: "member-active", menuSiteId: "menu-staff-active" }),
      ],
      loadLifecycleAccess: async (menuSiteId) => menuSiteId === "menu-staff-active"
        ? { ...ACTIVE_LIFECYCLE, menuSiteId }
        : { ...INACTIVE_LIFECYCLE, menuSiteId },
    },
  });

  assert.deepEqual(resolved.ownedMenuSiteIds, ["menu-owned-archived"]);
  assert.deepEqual(resolved.memberMenuSiteIds, ["menu-staff-active"]);
});

test("accessible list entries expose the exact staff role while preserving owner precedence", async () => {
  const resolved = await resolveAccessibleMenuSiteListAccessForActor({
    actorUserId: "user-a",
    loaders: {
      listOwnedMenuSiteIds: async () => ["menu-owned", "menu-shared"],
      listActiveMemberships: async () => [
        activeMembership({ id: "member-shared", menuSiteId: "menu-shared", role: "viewer" }),
        activeMembership({ id: "member-manager", menuSiteId: "menu-manager", role: "manager" }),
        activeMembership({ id: "member-editor", menuSiteId: "menu-editor", role: "editor" }),
      ],
      loadLifecycleAccess: async (menuSiteId) => ({ ...ACTIVE_LIFECYCLE, menuSiteId }),
    },
  });

  assert.deepEqual(resolved, [
    {
      menuSiteId: "menu-owned",
      accessRole: "owner",
      isOwner: true,
      memberRole: null,
      membershipId: null,
      permissions: [...ROLE_EXPECTATIONS.owner],
    },
    {
      menuSiteId: "menu-shared",
      accessRole: "owner",
      isOwner: true,
      memberRole: null,
      membershipId: null,
      permissions: [...ROLE_EXPECTATIONS.owner],
    },
    {
      menuSiteId: "menu-editor",
      accessRole: "editor",
      isOwner: false,
      memberRole: "editor",
      membershipId: "member-editor",
      permissions: [...ROLE_EXPECTATIONS.editor],
    },
    {
      menuSiteId: "menu-manager",
      accessRole: "manager",
      isOwner: false,
      memberRole: "manager",
      membershipId: "member-manager",
      permissions: [...ROLE_EXPECTATIONS.manager],
    },
  ]);
});

test("invalid membership candidates never reach privileged lifecycle loaders", async () => {
  const requestedLifecycleIds: string[] = [];
  const resolved = await resolveAccessibleMenuSiteIdsForActor({
    actorUserId: "user-a",
    loaders: {
      listOwnedMenuSiteIds: async () => [],
      listActiveMemberships: async () => [
        activeMembership({ menuSiteId: "menu-revoked", status: "revoked" }),
        activeMembership({ menuSiteId: "menu-other-user", userId: "user-b" }),
        activeMembership({ menuSiteId: "menu-unknown-role", role: "administrator" }),
        activeMembership({ menuSiteId: "menu-valid", role: "viewer" }),
      ],
      loadLifecycleAccess: async (menuSiteId) => {
        requestedLifecycleIds.push(menuSiteId);
        return { ...ACTIVE_LIFECYCLE, menuSiteId };
      },
    },
  });

  assert.deepEqual(requestedLifecycleIds, ["menu-valid"]);
  assert.deepEqual(resolved.memberMenuSiteIds, ["menu-valid"]);
});

test("authentication is required before any access loader runs", async () => {
  let loaderCalls = 0;
  await assert.rejects(
    resolveMenuSiteAccessContextForActor({
      menuSiteId: "menu-a",
      actorUserId: "",
      loaders: loaders({
        findOwnedMenuSite: async () => {
          loaderCalls += 1;
          return null;
        },
      }),
    }),
    (error) => error instanceof MenuSiteAccessError && error.code === "AUTH_REQUIRED",
  );
  assert.equal(loaderCalls, 0);
});

test("세부 조정 lists only the four money/visibility permissions, all customizable", async () => {
  const { MENU_SITE_STAFF_ADJUSTABLE_PERMISSIONS, MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS: customizable } = await import("./menu-site-permissions");
  assert.deepEqual([...MENU_SITE_STAFF_ADJUSTABLE_PERMISSIONS], ["sales.read", "payment.manual", "menu.publish", "ai.use"]);
  for (const permission of MENU_SITE_STAFF_ADJUSTABLE_PERMISSIONS) assert.equal((customizable as readonly string[]).includes(permission), true);
});
