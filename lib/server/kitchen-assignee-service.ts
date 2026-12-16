import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadMenuSiteStaff } from "@/lib/server/menu-site-people";
import { requireMenuSitePermission, requireMenuSiteWriteAccess } from "@/lib/server/menu-site-access-service";
import { OrderManagementError, updateKitchenOrder } from "@/lib/server/order-management-service";
import { readKitchenSettings, type KitchenAssignee, type KitchenItemSplit, type KitchenSettings, KITCHEN_SPLIT_LABELS } from "@/lib/kitchen-assignee";

/*
 * 주방 조리 담당 배정 (2026-12-16, canvas OpsKitchenE 02 · 02-2 · 03, OpsKitchenE2 07; migration
 * 20261216120000_kitchen_cook_assignees.sql). Rules (category / menu → person) decide who makes a line; a line is
 * stamped once, the first time the kitchen reads it, so later rule changes never move lines already in the kitchen.
 * Everything here fails soft: before the migration (or on a read error) the kitchen simply shows no assignees.
 */

// The new tables are not in the generated types yet; an untyped client keeps the queries plain.
function db() {
  return createAdminClient() as unknown as SupabaseClient;
}

type ItemRef = { id: string; orderId: string; quantity: number; menuItemId: string | null; categoryId: string | null };
type RuleRow = { menu_category_id: string | null; menu_item_id: string | null; assignee_user_id: string };

export type KitchenAssignmentRead = {
  people: KitchenAssignee[];
  byItem: Map<string, { assignee: string | null; manual: boolean; splits: KitchenItemSplit[] }>;
};

/** Owner first, then active staff who may do kitchen work (kitchen.manage). */
export async function loadKitchenPeople(menuSiteId: string): Promise<KitchenAssignee[]> {
  const supabase = createAdminClient();
  const site = await supabase.from("menu_sites").select("user_id").eq("id", menuSiteId).maybeSingle();
  if (site.error || !site.data) return [];
  const staff = await loadMenuSiteStaff(supabase, [menuSiteId]).catch(() => new Map());
  const people: KitchenAssignee[] = [{ userId: site.data.user_id, name: "사장님", owner: true }];
  for (const person of staff.get(menuSiteId) ?? []) {
    if (person.userId === site.data.user_id || !person.permissions.has("kitchen.manage")) continue;
    people.push({ userId: person.userId, name: person.name ?? person.email ?? "직원", owner: false, roleLabel: person.roleLabel });
  }
  return people;
}

async function loadRules(menuSiteId: string): Promise<RuleRow[] | null> {
  const result = await db().from("menu_kitchen_assignment_rules").select("menu_category_id, menu_item_id, assignee_user_id").eq("menu_site_id", menuSiteId);
  return result.error ? null : (result.data as RuleRow[]);
}

function ruleAssignee(rules: RuleRow[], item: { menuItemId: string | null; categoryId: string | null }) {
  return (item.menuItemId ? rules.find(rule => rule.menu_item_id === item.menuItemId) : undefined)?.assignee_user_id
    ?? (item.categoryId ? rules.find(rule => rule.menu_category_id === item.categoryId) : undefined)?.assignee_user_id
    ?? null;
}

/**
 * Reads (and on first sight stamps) the assignee of each kitchen line. Returns null when the feature is off, there is
 * nobody to assign to but the owner, or the new columns/tables are missing.
 */
export async function readKitchenAssignments(menuSiteId: string, settings: unknown, items: ItemRef[]): Promise<KitchenAssignmentRead | null> {
  try {
    if (!readKitchenSettings(settings).assign) return null;
    const people = await loadKitchenPeople(menuSiteId);
    if (people.length < 2) return null;
    const known = new Set(people.map(person => person.userId));
    const byItem: KitchenAssignmentRead["byItem"] = new Map();
    if (!items.length) return { people, byItem };
    const client = db();
    const ids = items.map(item => item.id);
    const [rows, splits, rules] = await Promise.all([
      client.from("menu_customer_order_items").select("id, kitchen_assignee_user_id, kitchen_assigned_at, kitchen_assignee_manual").eq("menu_site_id", menuSiteId).in("id", ids),
      client.from("menu_kitchen_item_splits").select("id, order_item_id, label, quantity, assignee_user_id, cooking_completed_at").eq("menu_site_id", menuSiteId).in("order_item_id", ids).order("label"),
      loadRules(menuSiteId),
    ]);
    if (rows.error || splits.error || !rules) return null;
    const stamped = new Map((rows.data as { id: string; kitchen_assignee_user_id: string | null; kitchen_assigned_at: string | null; kitchen_assignee_manual: boolean }[]).map(row => [row.id, row]));
    // Stamp lines the kitchen sees for the first time, grouped by person (best effort; a failure shows the rule).
    const toStamp = new Map<string | null, string[]>();
    for (const item of items) {
      const row = stamped.get(item.id);
      if (!row || row.kitchen_assigned_at) continue;
      const who = ruleAssignee(rules, item);
      toStamp.set(who, [...(toStamp.get(who) ?? []), item.id]);
      row.kitchen_assignee_user_id = who;
      row.kitchen_assigned_at = new Date().toISOString();
    }
    await Promise.all([...toStamp].map(([who, itemIds]) => client.from("menu_customer_order_items")
      .update({ kitchen_assignee_user_id: who, kitchen_assigned_at: new Date().toISOString() })
      .eq("menu_site_id", menuSiteId).in("id", itemIds).is("kitchen_assigned_at", null)));
    const splitRows = splits.data as { id: string; order_item_id: string; label: string; quantity: number; assignee_user_id: string | null; cooking_completed_at: string | null }[];
    const person = (userId: string | null) => userId && known.has(userId) ? userId : null;
    for (const item of items) {
      const row = stamped.get(item.id);
      byItem.set(item.id, {
        assignee: person(row?.kitchen_assignee_user_id ?? null),
        manual: row?.kitchen_assignee_manual === true,
        splits: splitRows.filter(split => split.order_item_id === item.id).map(split => ({
          id: split.id, label: split.label, quantity: split.quantity, assignee: person(split.assignee_user_id), done: Boolean(split.cooking_completed_at),
        })),
      });
    }
    return { people, byItem };
  } catch {
    return null;
  }
}

async function requireKitchenWork(menuSiteId: string) {
  return requireMenuSiteWriteAccess(menuSiteId, "kitchen.manage", "kitchen_status_management");
}

async function readLine(menuSiteId: string, itemId: string) {
  const supabase = createAdminClient();
  const item = await supabase.from("menu_customer_order_items")
    .select("id, order_id, quantity, menu_item:menu_items!menu_customer_order_items_menu_item_id_fkey(id, category_id)")
    .eq("menu_site_id", menuSiteId).eq("id", itemId).maybeSingle();
  if (item.error || !item.data) throw new OrderManagementError("ORDER_NOT_FOUND", "주문 또는 메뉴를 찾을 수 없어요.", 404);
  const order = await supabase.from("menu_customer_orders").select("status").eq("menu_site_id", menuSiteId).eq("id", item.data.order_id).maybeSingle();
  if (order.error || !order.data) throw new OrderManagementError("ORDER_NOT_FOUND", "주문을 찾을 수 없어요.", 404);
  if (!["received", "accepted", "cooking"].includes(order.data.status)) {
    throw new OrderManagementError("ORDER_CONFLICT", "조리가 끝난 주문은 담당을 바꿀 수 없어요.", 409);
  }
  const source = item.data.menu_item as { id: string; category_id: string | null } | null;
  return { orderId: item.data.order_id, status: order.data.status, quantity: item.data.quantity, menuItemId: source?.id ?? null, categoryId: source?.category_id ?? null };
}

async function assertPerson(menuSiteId: string, userId: string | null) {
  if (userId === null) return;
  const people = await loadKitchenPeople(menuSiteId);
  if (!people.some(person => person.userId === userId)) {
    throw new OrderManagementError("INVALID_INPUT", "이 메뉴판의 주방 직원만 담당으로 정할 수 있어요.", 400);
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function id(value: unknown) {
  if (typeof value !== "string" || !UUID.test(value)) throw new OrderManagementError("INVALID_INPUT", "올바르지 않은 요청이에요.", 400);
  return value.toLowerCase();
}
function personId(value: unknown) {
  return value === null ? null : id(value);
}

/** 주문마다 담당 바꾸기: one line (or one split part). `reset` goes back to the rule's person. */
export async function setKitchenLineAssignee(input: { menuSiteId: unknown; itemId: unknown; splitId?: unknown; userId?: unknown; reset?: boolean }) {
  const menuSiteId = id(input.menuSiteId);
  const itemId = id(input.itemId);
  await requireKitchenWork(menuSiteId);
  const line = await readLine(menuSiteId, itemId);
  const client = db();
  if (input.splitId !== undefined) {
    const userId = personId(input.userId ?? null);
    await assertPerson(menuSiteId, userId);
    const result = await client.from("menu_kitchen_item_splits").update({ assignee_user_id: userId })
      .eq("menu_site_id", menuSiteId).eq("order_item_id", itemId).eq("id", id(input.splitId));
    if (result.error) throw new OrderManagementError("ORDER_UPDATE_FAILED", "담당을 저장하지 못했어요.", 500);
    return;
  }
  let userId: string | null;
  if (input.reset) {
    const rules = await loadRules(menuSiteId);
    if (!rules) throw new OrderManagementError("ORDER_UPDATE_FAILED", "담당 규칙을 읽지 못했어요.", 500);
    userId = ruleAssignee(rules, line);
  } else {
    userId = personId(input.userId ?? null);
    await assertPerson(menuSiteId, userId);
  }
  const result = await client.from("menu_customer_order_items")
    .update({ kitchen_assignee_user_id: userId, kitchen_assigned_at: new Date().toISOString(), kitchen_assignee_manual: !input.reset })
    .eq("menu_site_id", menuSiteId).eq("id", itemId);
  if (result.error) throw new OrderManagementError("ORDER_UPDATE_FAILED", "담당을 저장하지 못했어요.", 500);
}

/** 나눠서 배정: 2–4 parts adding up to the line's quantity; an empty list joins the line back into one. */
export async function splitKitchenLine(input: { menuSiteId: unknown; itemId: unknown; parts: unknown }) {
  const menuSiteId = id(input.menuSiteId);
  const itemId = id(input.itemId);
  await requireKitchenWork(menuSiteId);
  const line = await readLine(menuSiteId, itemId);
  if (!Array.isArray(input.parts) || input.parts.length === 1 || input.parts.length > KITCHEN_SPLIT_LABELS.length) {
    throw new OrderManagementError("INVALID_INPUT", "2줄에서 4줄까지 나눌 수 있어요.", 400);
  }
  const parts = input.parts.map(part => {
    const value = part as { quantity?: unknown; userId?: unknown };
    if (!Number.isInteger(value.quantity) || (value.quantity as number) < 1) throw new OrderManagementError("INVALID_INPUT", "줄마다 1개 이상이어야 해요.", 400);
    return { quantity: value.quantity as number, userId: personId(value.userId ?? null) };
  });
  if (parts.length && parts.reduce((sum, part) => sum + part.quantity, 0) !== line.quantity) {
    throw new OrderManagementError("INVALID_INPUT", `나눈 수량의 합이 ${line.quantity}개여야 해요.`, 400);
  }
  for (const part of parts) await assertPerson(menuSiteId, part.userId);
  const client = db();
  const removed = await client.from("menu_kitchen_item_splits").delete().eq("menu_site_id", menuSiteId).eq("order_item_id", itemId);
  if (removed.error) throw new OrderManagementError("ORDER_UPDATE_FAILED", "나누기를 저장하지 못했어요.", 500);
  if (!parts.length) return;
  const inserted = await client.from("menu_kitchen_item_splits").insert(parts.map((part, index) => ({
    menu_site_id: menuSiteId, order_item_id: itemId, label: KITCHEN_SPLIT_LABELS[index], quantity: part.quantity, assignee_user_id: part.userId,
  })));
  if (inserted.error) throw new OrderManagementError("ORDER_UPDATE_FAILED", "나누기를 저장하지 못했어요.", 500);
}

/** A split part's flag; the order line is done (through the usual kitchen path) once every part is done. */
export async function checkKitchenSplit(input: { menuSiteId: unknown; itemId: unknown; splitId: unknown; checked: unknown }) {
  const menuSiteId = id(input.menuSiteId);
  const itemId = id(input.itemId);
  if (typeof input.checked !== "boolean") throw new OrderManagementError("INVALID_INPUT", "올바르지 않은 요청이에요.", 400);
  await requireKitchenWork(menuSiteId);
  const line = await readLine(menuSiteId, itemId);
  if (line.status !== "cooking") throw new OrderManagementError("ORDER_CONFLICT", "조리 중인 주문만 완료 표시할 수 있어요.", 409);
  const client = db();
  const result = await client.from("menu_kitchen_item_splits").update({ cooking_completed_at: input.checked ? new Date().toISOString() : null })
    .eq("menu_site_id", menuSiteId).eq("order_item_id", itemId).eq("id", id(input.splitId));
  if (result.error) throw new OrderManagementError("ORDER_UPDATE_FAILED", "완료 표시를 저장하지 못했어요.", 500);
  const parts = await client.from("menu_kitchen_item_splits").select("cooking_completed_at").eq("menu_site_id", menuSiteId).eq("order_item_id", itemId);
  if (parts.error) throw new OrderManagementError("ORDER_UPDATE_FAILED", "완료 표시를 저장하지 못했어요.", 500);
  const allDone = (parts.data as { cooking_completed_at: string | null }[]).every(part => part.cooking_completed_at);
  await updateKitchenOrder({ menuSiteId, orderIds: [line.orderId], action: "check", itemId, checked: allDone });
}

export type KitchenAssignmentSetup = {
  people: KitchenAssignee[];
  categories: { id: string; name: string; assignee: string | null; items: { id: string; name: string; assignee: string | null }[] }[];
  settings: KitchenSettings;
  canEdit: boolean;
  /** false until the 조리 담당 tables exist (migration not applied). */
  available: boolean;
};

/** For the 조리 담당 정하기 dialog and 설정 › 주방: every category and menu with its fixed person. */
export async function loadKitchenAssignmentSetup(menuSiteIdValue: unknown): Promise<KitchenAssignmentSetup> {
  const menuSiteId = id(menuSiteIdValue);
  const context = await requireMenuSitePermission(menuSiteId, "order.read");
  const supabase = createAdminClient();
  const [site, categories, items, people, rules] = await Promise.all([
    supabase.from("menu_sites").select("settings").eq("id", menuSiteId).maybeSingle(),
    supabase.from("menu_categories").select("id, name, sort_order").eq("menu_site_id", menuSiteId).order("sort_order"),
    supabase.from("menu_items").select("id, name, category_id, sort_order").eq("menu_site_id", menuSiteId).order("sort_order"),
    loadKitchenPeople(menuSiteId),
    loadRules(menuSiteId),
  ]);
  if (categories.error || items.error) throw new OrderManagementError("ORDER_READ_FAILED", "메뉴를 불러오지 못했어요.", 500);
  const list = rules ?? [];
  return {
    people,
    settings: readKitchenSettings(site.data?.settings),
    available: rules !== null,
    canEdit: rules !== null && (context.isOwner || context.memberRole === "manager"),
    categories: (categories.data ?? []).map(category => ({
      id: category.id,
      name: category.name,
      assignee: list.find(rule => rule.menu_category_id === category.id)?.assignee_user_id ?? null,
      items: (items.data ?? []).filter(item => item.category_id === category.id).map(item => ({
        id: item.id, name: item.name, assignee: list.find(rule => rule.menu_item_id === item.id)?.assignee_user_id ?? null,
      })),
    })),
  };
}

/** Saves every rule at once (owner / manager). `items` lists only menus that differ from their category. */
export async function saveKitchenAssignmentRules(input: {
  menuSiteId: unknown;
  categories: unknown;
  items: unknown;
  settings?: unknown;
}) {
  const menuSiteId = id(input.menuSiteId);
  const { context } = await requireKitchenWork(menuSiteId);
  if (!context.isOwner && context.memberRole !== "manager") {
    throw new OrderManagementError("ORDER_CONFLICT", "사장님이나 매니저만 조리 담당을 정할 수 있어요.", 403);
  }
  const people = new Set((await loadKitchenPeople(menuSiteId)).map(person => person.userId));
  const read = (value: unknown) => (Array.isArray(value) ? value : []).slice(0, 500).flatMap(entry => {
    const row = entry as { id?: unknown; userId?: unknown };
    const userId = personId(row.userId ?? null);
    if (userId !== null && !people.has(userId)) throw new OrderManagementError("INVALID_INPUT", "이 메뉴판의 주방 직원만 담당으로 정할 수 있어요.", 400);
    return userId ? [{ id: id(row.id), userId }] : [];
  });
  const categories = read(input.categories);
  const items = read(input.items);
  const client = db();
  const removed = await client.from("menu_kitchen_assignment_rules").delete().eq("menu_site_id", menuSiteId);
  if (removed.error) throw new OrderManagementError("ORDER_UPDATE_FAILED", "조리 담당을 저장하지 못했어요.", 500);
  const rows = [
    ...categories.map(row => ({ menu_site_id: menuSiteId, menu_category_id: row.id, assignee_user_id: row.userId, updated_by: context.actorUserId })),
    ...items.map(row => ({ menu_site_id: menuSiteId, menu_item_id: row.id, assignee_user_id: row.userId, updated_by: context.actorUserId })),
  ];
  if (rows.length) {
    const inserted = await client.from("menu_kitchen_assignment_rules").insert(rows);
    if (inserted.error) throw new OrderManagementError("ORDER_UPDATE_FAILED", "조리 담당을 저장하지 못했어요. 메뉴가 바뀌었다면 새로고침해 주세요.", 500);
  }
  if (input.settings !== undefined) {
    const next = readKitchenSettings({ kitchen: input.settings });
    const supabase = createAdminClient();
    const site = await supabase.from("menu_sites").select("settings").eq("id", menuSiteId).maybeSingle();
    if (site.error || !site.data) throw new OrderManagementError("ORDER_UPDATE_FAILED", "설정을 저장하지 못했어요.", 500);
    const current = (site.data.settings && typeof site.data.settings === "object" ? site.data.settings : {}) as Record<string, unknown>;
    const saved = await supabase.from("menu_sites").update({ settings: { ...current, kitchen: next } as never }).eq("id", menuSiteId);
    if (saved.error) throw new OrderManagementError("ORDER_UPDATE_FAILED", "설정을 저장하지 못했어요.", 500);
  }
}
